import { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authApi } from '../features/account/api';
import { vault, sessionEvents } from '../shared/network/client';
import { dismissRoomInvite, receiveRoomInvite, refreshFriends } from '../features/friends/refresh-friends';
import type { RoomInviteEntry } from '../features/friends/api';
import { realtimeClient } from '../shared/network/realtime';
import { useStatusGate } from '../shared/app-config/status-gate-store';
import { setTelemetryUser } from '../shared/observability/telemetry';
import { useAccount } from '../features/account/account-store';
import { Btn, Card, Label } from '../shared/ui/primitives';
import { lime, row } from '../shared/ui/theme';
import { useAction } from '../shared/hooks/useAction';

export function Session() {
  const userId = useAccount((s) => s.user?.id),
    onlineBlocked = useStatusGate((s) => s.onlineBlocked),
    [invite, setInvite] = useState<RoomInviteEntry | null>(null),
    inviteStillValid = useAccount(
      (s) => !invite || !s.friends || s.friends.roomInvites.some((item) => item.id === invite.id),
    ),
    inset = useSafeAreaInsets(),
    path = usePathname(),
    action = useAction();
  useEffect(() => {
    let active = true,
      restoring = false;
    const expired = () => useAccount.setState({ user: null, friends: null });
    sessionEvents.add(expired);
    const restore = async () => {
      if (restoring || useAccount.getState().user) return;
      restoring = true;
      try {
        if (Platform.OS === 'web') {
          const profile = await authApi.getSession();
          if (active && profile && !useAccount.getState().user) useAccount.setState({ user: profile });
        } else if (await vault.read()) {
          const profile = await authApi.getProfile();
          if (active && (await vault.read()) && !useAccount.getState().user) useAccount.setState({ user: profile });
        }
      } catch {
        /* Keep offline play available and retry when connectivity returns. */
      } finally {
        restoring = false;
        if (active) useAccount.setState({ ready: true });
      }
    };
    void restore();
    const net = NetInfo.addEventListener((state) => {
      if (state.isConnected) void restore();
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') void restore();
    });
    const statusGate = useStatusGate.subscribe((state, prev) => {
      if (prev.onlineBlocked && !state.onlineBlocked) void restore();
    });
    return () => {
      active = false;
      net();
      app.remove();
      statusGate();
      sessionEvents.delete(expired);
    };
  }, []);
  useEffect(() => {
    setTelemetryUser(userId ? { id: userId } : null);
    if (!userId || onlineBlocked) return;
    let lastRefreshAt = Date.now();
    const refresh = () => {
      lastRefreshAt = Date.now();
      void refreshFriends().catch(() => undefined);
    };
    refresh();
    let connected = false;
    const off = realtimeClient.addListener((e) => {
      if (e.type === 'connection:status') {
        const nowConnected = e.connectionStatus === 'connected';
        if (nowConnected && !connected) refresh();
        connected = nowConnected;
      }
      if (e.type === 'friends:updated') refresh();
      if (e.type === 'room:invite' && e.invite) {
        receiveRoomInvite(e.invite);
        setInvite(e.invite);
        refresh();
      }
    });
    void realtimeClient.connect();
    let previousState = AppState.currentState;
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (previousState === 'background') realtimeClient.reconnectNow();
        refresh();
      }
      previousState = s;
    });
    // Poll every 30s when disconnected as a fallback; back off to 120s when socket is healthy.
    const poll = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      const interval = connected ? 120_000 : 30_000;
      if (Date.now() - lastRefreshAt >= interval) refresh();
    }, 30_000);
    let network: string | undefined;
    const net = NetInfo.addEventListener((s) => {
      const next = s.isConnected ? s.type : 'offline';
      if (network && next !== network && s.isConnected) realtimeClient.reconnectNow();
      network = next;
    });
    return () => {
      setInvite(null);
      clearInterval(poll);
      app.remove();
      net();
      off();
      realtimeClient.disconnect();
    };
  }, [userId, onlineBlocked]);
  if (!invite || !userId || path.startsWith('/room/') || path.startsWith('/join/')) return null;
  if (!inviteStillValid) return null;
  return (
    <View style={{ position: 'absolute', top: inset.top + 5, left: 10, right: 10 }}>
      <Card>
        <Label bold>
          {invite.fromName} invited you to room {invite.roomCode}
        </Label>
        <View style={row}>
          <Btn
            title="Join"
            accent={lime}
            disabled={action.busy}
            onPress={() => {
              router.push({ pathname: '/join/[code]', params: { code: invite.roomCode, inviteId: invite.id } });
              setInvite((current) => current?.id === invite.id ? null : current);
            }}
          />
          <Btn
            title="Dismiss"
            disabled={action.busy}
            onPress={() =>
              action.run(async () => {
                await dismissRoomInvite(invite.id);
                setInvite((current) => current?.id === invite.id ? null : current);
              })
            }
          />
        </View>
        {!!action.message && <Label accessibilityLiveRegion="polite">{action.message}</Label>}
      </Card>
    </View>
  );
}
