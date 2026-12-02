import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAppInfo } from '../shared/app-config/app-info';
import { useStatusGate } from '../shared/app-config/status-gate-store';
import {
  evaluateAppStatus,
  type AppGateDecision,
  type RemoteAppStatus,
} from '../shared/app-config/version-gate';
import { realtimeClient } from '../shared/network/realtime';
import { captureException } from '../shared/observability/telemetry';
import { Btn, Card, Label } from '../shared/ui/primitives';
import { lime, row, useTheme } from '../shared/ui/theme';

const STATUS_REFRESH_INTERVAL_MS = 10 * 60 * 1000;

async function fetchRemoteDecision(): Promise<AppGateDecision | null> {
  const statusUrl = process.env.EXPO_PUBLIC_STATUS_URL?.trim();
  if (!statusUrl) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(statusUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const json = (await response.json()) as RemoteAppStatus;
    const info = getAppInfo();
    return evaluateAppStatus(info.version, json, info.platform);
  } catch {
    /* Fail open when status endpoint is unreachable so offline play keeps working. */
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function AppStatusGate() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const path = usePathname();
  const [offline, setOffline] = useState(false);
  const decision = useStatusGate((state) => state.decision);
  const setDecision = useStatusGate((state) => state.setDecision);
  const [statusUnavailable, setStatusUnavailable] = useState(false);
  const [dismissedSoftVersion, setDismissedSoftVersion] = useState<string | null>(null);
  const lastFetchedAt = useRef(0);
  const requestId = useRef(0);
  const onlineRoute = /^\/(lobby|room|join|friends|auth)(\/|$)/.test(path);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOffline(state.isConnected === false);
    });
    return unsubscribe;
  }, []);

  const refreshStatus = useCallback((force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchedAt.current < STATUS_REFRESH_INTERVAL_MS) return;
    lastFetchedAt.current = now;
    const id = ++requestId.current;
    void fetchRemoteDecision().then((next) => {
      if (id !== requestId.current) return;
      if (next) {
        setDecision(next);
        if (next.kind === 'maintenance' || next.kind === 'force-update') {
          realtimeClient.disconnect();
        }
      }
      setStatusUnavailable(force && !next);
    });
  }, [setDecision]);

  useEffect(() => {
    refreshStatus(false);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshStatus(false);
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refreshStatus(false);
    }, STATUS_REFRESH_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refreshStatus]);

  const openStore = (url?: string) => {
    if (!url) return;
    void Linking.openURL(url).catch((error) => captureException(error, { action: 'openStore' }));
  };

  if (onlineRoute && (decision.kind === 'maintenance' || decision.kind === 'force-update')) {
    const isMaintenance = decision.kind === 'maintenance';
    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: t.bg,
            justifyContent: 'center',
            padding: 20,
            zIndex: 100,
          },
        ]}
        accessibilityViewIsModal
      >
        <Card>
          <Label bold size={22} accessibilityRole="header">
            {isMaintenance ? 'Maintenance in progress' : 'Update required'}
          </Label>
          <Label size={14.5} color={t.soft}>
            {isMaintenance
              ? decision.message
              : `Please update Dicey to version ${decision.minVersion} or newer to continue playing online.`}
          </Label>
          {statusUnavailable && <Label accessibilityLiveRegion="polite">Could not check the current status. Try again or return home to play offline.</Label>}
          <View style={row}>
            {!isMaintenance && decision.storeUrl && (
              <Btn title="Update now" accent={lime} onPress={() => openStore(decision.storeUrl)} />
            )}
            <Btn title="Retry" onPress={() => refreshStatus(true)} />
            <Btn title="Back to Home" onPress={() => router.replace('/')} />
          </View>
        </Card>
      </View>
    );
  }

  const showSoftUpdate =
    !path.startsWith('/game/offline') && decision.kind === 'soft-update' && dismissedSoftVersion !== decision.latestVersion;
  const showOfflineBanner = offline && !path.startsWith('/game/offline');

  if (!showOfflineBanner && !showSoftUpdate) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: inset.top + 6,
        left: 12,
        right: 12,
        gap: 8,
        zIndex: 50,
      }}
    >
      {showOfflineBanner && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: t.peachBg,
            borderColor: t.peachBorder,
            borderWidth: 1,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
          }}
        >
          <Label bold size={13} color={t.ink} style={{ textAlign: 'center' }}>
            You’re offline · Local play is still available
          </Label>
        </View>
      )}
      {showSoftUpdate && decision.kind === 'soft-update' && (
        <Card>
          <Label bold size={14}>
            Dicey v{decision.latestVersion} is available
          </Label>
          <View style={row}>
            {decision.storeUrl && (
              <Btn
                compact
                title="Update"
                accent={lime}
                onPress={() => openStore(decision.storeUrl)}
              />
            )}
            <Btn
              compact
              title="Later"
              onPress={() => setDismissedSoftVersion(decision.latestVersion)}
            />
          </View>
        </Card>
      )}
    </View>
  );
}
