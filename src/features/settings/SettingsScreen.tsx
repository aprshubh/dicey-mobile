import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Slider from '@react-native-community/slider';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePrefs } from './preferences';
import { getSettingsMorphOrigin } from './settings-morph';
import { useAccount } from '../account/account-store';
import { noBlockedPlayers, toggleBlockedPlayer, useBlockedPlayers } from '../rooms/blocked-players';
import { getAppInfo } from '../../shared/app-config/app-info';
import { getLegalLinks } from '../../shared/app-config/legal';
import { AmbientGreenGlow } from '../../shared/ui/AmbientGreenGlow';
import { AnimatedPressable } from '../../shared/ui/AnimatedPressable';
import { Btn, Card, Label, PillBadge } from '../../shared/ui/primitives';
import { Choices } from '../../shared/ui/fields';
import { StatusBanner } from '../../shared/ui/FeedbackStates';
import { VectorIcon, type VectorIconName } from '../../shared/ui/skia/VectorIcons';
import { forestMid, lime, row, useTheme } from '../../shared/ui/theme';
import { hapticSelect, hapticTap, hapticToggle } from '../../shared/ui/haptics';
import { minTouchSlop, RADIUS, SPACING } from '../../shared/ui/tokens';
import { useAction } from '../../shared/hooks/useAction';

const CLOSE_HIT_SLOP = minTouchSlop(40);
const MORPH_SPRING = { damping: 23, stiffness: 255, mass: 0.85 };

const TOGGLE_LABELS = {
  sound: 'Master sound',
  sfx: 'Sound effects',
  music: 'Background music',
  haptics: 'Haptic feedback',
} as const;

const SLIDER_LABELS = {
  sfxVolume: 'Effects',
  musicVolume: 'Music',
  voiceVolume: 'Voice chat',
} as const;

function SectionHeader({
  icon,
  title,
  subtitle,
  tone = 'lime',
}: {
  icon: VectorIconName;
  title: string;
  subtitle?: string;
  tone?: 'lime' | 'muted' | 'danger';
}) {
  const t = useTheme();
  const badgeBg =
    tone === 'lime'
      ? t.dark
        ? 'rgba(184, 240, 62, 0.14)'
        : 'rgba(184, 240, 62, 0.28)'
      : tone === 'danger'
        ? t.dark
          ? 'rgba(239, 98, 98, 0.16)'
          : 'rgba(209, 54, 54, 0.10)'
        : t.muted;
  const iconColor =
    tone === 'lime' ? (t.dark ? lime : forestMid) : tone === 'danger' ? t.danger : t.ink;

  return (
    <View style={[row, { gap: 10, flexWrap: 'nowrap' }]}>
      <View style={[styles.sectionIconBadge, { backgroundColor: badgeBg, borderColor: t.line }]}>
        <VectorIcon name={icon} size={17} color={iconColor} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Label bold size={16.5} style={{ letterSpacing: -0.3 }}>
          {title}
        </Label>
        {!!subtitle && (
          <Label size={12} color={t.soft} numberOfLines={1}>
            {subtitle}
          </Label>
        )}
      </View>
    </View>
  );
}

function MorphSection({
  progress,
  index,
  reduced,
  children,
}: {
  progress: SharedValue<number>;
  index: number;
  reduced: boolean;
  children: ReactNode;
}) {
  const start = Math.min(0.16 + index * 0.08, 0.52);
  const end = Math.min(start + 0.46, 1);

  const animatedStyle = useAnimatedStyle(() => {
    if (reduced) {
      return { opacity: progress.value };
    }
    const opacity = interpolate(progress.value, [start, end], [0, 1], Extrapolation.CLAMP);
    const translateY = interpolate(progress.value, [start, end], [16, 0], Extrapolation.CLAMP);
    const scale = interpolate(progress.value, [start, end], [0.97, 1], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateY }, { scale }],
    };
  }, [start, end, reduced]);

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

export default function Settings() {
  const userId = useAccount((state) => state.user?.id);
  const blocked = useBlockedPlayers((state) =>
    userId ? state.byAccount[userId] ?? noBlockedPlayers : noBlockedPlayers,
  );
  const p = usePrefs();
  const t = useTheme();
  const a = useAction();
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [draftVolumes, setDraftVolumes] = useState<
    Partial<Record<keyof typeof SLIDER_LABELS, number>>
  >({});
  const appInfo = getAppInfo();
  const { privacyUrl: privacy, termsUrl: terms, supportUrl: support } = getLegalLinks();

  const progress = useSharedValue(0);
  const closingRef = useRef(false);

  const panelW = Math.min(winWidth - 24, 440);
  const panelMaxH = Math.max(320, winHeight - insets.top - insets.bottom - 24);
  const panelLeft = winWidth > 520 ? winWidth - panelW - 20 : (winWidth - panelW) / 2;
  const panelTop = insets.top + 10;

  const origin = useMemo(() => {
    const captured = getSettingsMorphOrigin();
    if (captured) return captured;
    return {
      cx: winWidth - 36,
      cy: insets.top + 32,
      size: 40,
    };
  }, [winWidth, insets.top]);

  const panelCenterX = panelLeft + panelW / 2;
  const measuredPanelH = useSharedValue(panelMaxH);
  const dx = origin.cx - panelCenterX;
  const originScale = Math.max(0.08, Math.min(0.2, origin.size / Math.max(panelW, 1)));

  const finishClose = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const closeSettings = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    hapticTap();
    if (reduced) {
      progress.set(
        withTiming(0, { duration: 120 }, (finished) => {
          if (finished) runOnJS(finishClose)();
        }),
      );
      return;
    }
    progress.set(
      withTiming(
        0,
        { duration: 240, easing: Easing.inOut(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(finishClose)();
        },
      ),
    );
  }, [finishClose, progress, reduced]);

  useEffect(() => {
    if (reduced) {
      progress.set(withTiming(1, { duration: 140 }));
    } else {
      progress.set(withSpring(1, MORPH_SPRING));
    }
  }, [progress, reduced]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSettings();
      return true;
    });
    return () => sub.remove();
  }, [closeSettings]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.75, 1], [0, 0.92, 1], Extrapolation.CLAMP),
  }));

  const morphCardStyle = useAnimatedStyle(() => {
    const pVal = progress.value;
    if (reduced) {
      return {
        opacity: pVal,
        borderRadius: 28,
      };
    }
    const scale = interpolate(pVal, [0, 1], [originScale, 1], Extrapolation.CLAMP);
    const translateX = dx * (1 - pVal);
    const dy = origin.cy - (panelTop + measuredPanelH.value / 2);
    const translateY = dy * (1 - pVal);
    const borderRadius = interpolate(pVal, [0, 0.35, 1], [180, 44, 28], Extrapolation.CLAMP);
    const opacity = interpolate(pVal, [0, 0.14, 1], [0, 1, 1], Extrapolation.CLAMP);
    return {
      opacity,
      borderRadius,
      transform: [{ translateX }, { translateY }, { scale }],
    };
  }, [dx, origin.cy, panelTop, originScale, reduced]);

  const gearSpinStyle = useAnimatedStyle(() => {
    if (reduced) return {};
    const deg = interpolate(progress.value, [0, 1], [0, 135]);
    return {
      transform: [{ rotate: `${deg}deg` }],
    };
  }, [reduced]);

  const headerGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.15, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const openSupport = () =>
    a.run(async () => {
      if (!support) return;
      const url = support.startsWith('mailto:')
        ? `${support}${support.includes('?') ? '&' : '?'}subject=${encodeURIComponent(
            `Dicey Support (${appInfo.summary} · ${appInfo.platform})`,
          )}`
        : support;
      await Linking.openURL(url);
    });

  return (
    <View style={styles.root} pointerEvents="box-none">
      {/* Dimmed backdrop keeping Home / Profile screen live underneath */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: t.dark ? 'rgba(4, 8, 6, 0.72)' : 'rgba(14, 22, 18, 0.48)' },
          backdropStyle,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close settings"
          onPress={closeSettings}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Morphing floating Settings panel anchored to top-right corner */}
      <Animated.View
        accessibilityViewIsModal
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0) measuredPanelH.value = h;
        }}
        style={[
          styles.panel,
          {
            left: panelLeft,
            top: panelTop,
            width: panelW,
            maxHeight: panelMaxH,
            backgroundColor: t.bg,
            borderColor: t.dark ? 'rgba(184, 240, 62, 0.20)' : 'rgba(20, 24, 22, 0.10)',
            shadowOpacity: t.dark ? 0.52 : 0.24,
          },
          morphCardStyle,
        ]}
      >
        {/* Ambient Skia radial glow emanating from top-right morph origin */}
        <Animated.View
          pointerEvents="none"
          style={[styles.ambientGlow, headerGlowStyle]}
        >
          <AmbientGreenGlow width={panelW} height={150} dark={t.dark} />
        </Animated.View>

        {/* Premium Morph Header */}
        <View style={[styles.header, { borderBottomColor: t.divider }]}>
          <View style={[row, { gap: 12, flex: 1, flexWrap: 'nowrap' }]}>
            <View
              style={[
                styles.heroGearBadge,
                {
                  backgroundColor: t.dark ? 'rgba(184, 240, 62, 0.14)' : 'rgba(184, 240, 62, 0.30)',
                  borderColor: t.dark ? 'rgba(184, 240, 62, 0.32)' : 'rgba(47, 111, 78, 0.22)',
                },
              ]}
            >
              <Animated.View style={gearSpinStyle}>
                <VectorIcon name="settings" size={20} color={t.dark ? lime : forestMid} />
              </Animated.View>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Label bold size={21} accessibilityRole="header" style={{ letterSpacing: -0.5 }}>
                Settings
              </Label>
              <Label size={12} color={t.soft} numberOfLines={1}>
                Theme, sound & table preferences
              </Label>
            </View>
          </View>

          <AnimatedPressable
            onPress={closeSettings}
            hitSlop={CLOSE_HIT_SLOP}
            pressScale={0.88}
            accessibilityRole="button"
            accessibilityLabel="Close settings"
            style={[
              styles.closeBtn,
              {
                backgroundColor: t.surface,
                borderColor: t.line,
              },
            ]}
          >
            <VectorIcon name="close" size={18} color={t.ink} />
          </AnimatedPressable>
        </View>

        {/* Scrollable Settings Sections */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces
        >
          <MorphSection progress={progress} index={0} reduced={reduced}>
            <Card style={styles.sectionCard}>
              <SectionHeader
                icon="sparkle"
                title="Appearance"
                subtitle="Switch between light, dark, or system theme"
              />
              <Choices
                compact
                title="Theme"
                values={['System', 'Light', 'Dark'] as const}
                value={p.theme}
                onPick={(theme) => {
                  hapticSelect();
                  usePrefs.setState({ theme });
                }}
              />
            </Card>
          </MorphSection>

          <MorphSection progress={progress} index={1} reduced={reduced}>
            <Card style={styles.sectionCard}>
              <SectionHeader
                icon="haptics"
                title="Sound & Haptics"
                subtitle="Tactile feedback and audio channels"
              />
              {(['sound', 'sfx', 'music', 'haptics'] as const).map((k, idx) => {
                const enabled = p[k];
                return (
                  <View
                    key={k}
                    style={[
                      row,
                      {
                        flexWrap: 'nowrap',
                        paddingTop: idx === 0 ? 4 : 10,
                        borderTopWidth: idx === 0 ? 0 : 1,
                        borderTopColor: t.divider,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: enabled ? (t.dark ? lime : forestMid) : t.line,
                        },
                      ]}
                    />
                    <Label size={15} style={{ flex: 1 }}>
                      {TOGGLE_LABELS[k]}
                    </Label>
                    <Switch
                      accessibilityLabel={TOGGLE_LABELS[k]}
                      value={enabled}
                      trackColor={{ false: t.line, true: lime }}
                      thumbColor={enabled ? forestMid : t.surface}
                      onValueChange={(v) => {
                        usePrefs.setState({ [k]: v });
                        hapticToggle(v);
                      }}
                    />
                  </View>
                );
              })}
            </Card>
          </MorphSection>

          <MorphSection progress={progress} index={2} reduced={reduced}>
            <Card style={styles.sectionCard}>
              <SectionHeader
                icon="volume"
                title="Volume Mixer"
                subtitle="Fine-tune effects, music, and room voice"
              />
              {(['sfxVolume', 'musicVolume', 'voiceVolume'] as const).map((k) => {
                const isDragging = draftVolumes[k] !== undefined;
                const displayed = draftVolumes[k] ?? p[k];
                return (
                  <View key={k} style={{ gap: 2 }}>
                    <View style={[row, { justifyContent: 'space-between' }]}>
                      <Label bold size={13.5} color={isDragging ? t.ink : t.soft}>
                        {SLIDER_LABELS[k]}
                      </Label>
                      {isDragging ? (
                        <View
                          style={[
                            styles.activeVolumePill,
                            {
                              backgroundColor: t.dark ? 'rgba(184, 240, 62, 0.18)' : 'rgba(184, 240, 62, 0.36)',
                              borderColor: t.dark ? 'rgba(184, 240, 62, 0.42)' : 'rgba(47, 111, 78, 0.28)',
                            },
                          ]}
                        >
                          <Label mono bold size={11.5} color={t.dark ? lime : forestMid}>
                            {`${Math.round(displayed * 100)}%`}
                          </Label>
                        </View>
                      ) : (
                        <PillBadge text={`${Math.round(displayed * 100)}%`} />
                      )}
                    </View>
                    <Slider
                      accessibilityLabel={SLIDER_LABELS[k]}
                      minimumValue={0}
                      maximumValue={1}
                      step={0.05}
                      value={displayed}
                      onValueChange={(v) => {
                        setDraftVolumes((prev) => (prev[k] === v ? prev : { ...prev, [k]: v }));
                      }}
                      onSlidingComplete={(v) => {
                        usePrefs.setState({ [k]: v });
                        setDraftVolumes((prev) => {
                          const next = { ...prev };
                          delete next[k];
                          return next;
                        });
                      }}
                      minimumTrackTintColor={t.dark ? lime : forestMid}
                      maximumTrackTintColor={t.line}
                      thumbTintColor={lime}
                    />
                  </View>
                );
              })}
            </Card>
          </MorphSection>

          <MorphSection progress={progress} index={3} reduced={reduced}>
            <Card style={styles.sectionCard}>
              <SectionHeader
                icon="globe"
                title="About & Support"
                subtitle="App build, help, and legal links"
                tone="muted"
              />
              <View style={[row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Label size={15}>App version</Label>
                  <Label size={13} color={t.soft}>
                    {appInfo.summary}
                  </Label>
                </View>
                <Btn
                  compact
                  title="Copy info"
                  onPress={() =>
                    a.run(async () => {
                      hapticTap();
                      await Clipboard.setStringAsync(`Dicey ${appInfo.summary} · ${appInfo.platform}`);
                      a.setMessage('App version copied.');
                    })
                  }
                />
              </View>
              <View style={[row, { paddingTop: 8, borderTopWidth: 1, borderTopColor: t.divider }]}>
                <Btn compact title="Contact support" onPress={openSupport} />
                <Btn compact title="Privacy policy" onPress={() => a.run(() => Linking.openURL(privacy))} />
                <Btn compact title="Terms of service" onPress={() => a.run(() => Linking.openURL(terms))} />
              </View>
            </Card>
          </MorphSection>

          {!!userId && blocked.length > 0 && (
            <MorphSection progress={progress} index={4} reduced={reduced}>
              <Card style={styles.sectionCard}>
                <SectionHeader
                  icon="user"
                  title="Blocked players"
                  subtitle="Chat and voice are hidden on this device"
                  tone="danger"
                />
                {blocked.map((player) => (
                  <View key={player.id} style={row}>
                    <Label style={{ flex: 1 }}>{player.name}</Label>
                    <Btn
                      compact
                      title="Unblock"
                      label={`Unblock ${player.name}`}
                      onPress={() => toggleBlockedPlayer(userId, player)}
                    />
                  </View>
                ))}
              </Card>
            </MorphSection>
          )}

          <MorphSection progress={progress} index={4} reduced={reduced}>
            <View style={{ gap: SPACING.sm, paddingTop: 2 }}>
              {!!a.message && <StatusBanner tone="success" message={a.message} />}
              <Label size={12.5} color={t.soft} style={{ textAlign: 'center' }}>
                Dicey is a free board game. No real-money wagering.
              </Label>
            </View>
          </MorphSection>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  panel: {
    position: 'absolute',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0A100D',
    shadowOffset: { width: 0, height: 18 },
    shadowRadius: 32,
    elevation: 18,
  },
  ambientGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md + 2,
    borderBottomWidth: 1,
  },
  heroGearBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl + 4,
    gap: SPACING.md + 2,
  },
  sectionCard: {
    borderRadius: RADIUS.card + 2,
    gap: SPACING.md,
  },
  sectionIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 2,
  },
  activeVolumePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
});
