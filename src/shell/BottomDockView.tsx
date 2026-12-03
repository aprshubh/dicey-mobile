import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  withSpring,
} from 'react-native-reanimated';
import { useAccount } from '../features/account/account-store';
import { gameName } from '../features/game/game-name';
import { HOME_GAME_CARD, HomeGameCardGradient } from '../features/home/HomeGameCardGradient';
import { useMatch } from '../features/offline/match-store';
import { OfflineSetup } from '../features/offline/OfflineSetup';
import { usePrefs } from '../features/settings/preferences';
import type { OfflineMode } from '../shared/domain/types';
import { hapticSelect } from '../shared/ui/haptics';
import { Btn, Label } from '../shared/ui/primitives';
import { RaisedButton } from '../shared/ui/RaisedButton';
import { Sheet } from '../shared/ui/Sheet';
import { StickyFooterShell } from '../shared/ui/StickyFooterShell';
import { VectorIcon, type VectorIconName } from '../shared/ui/skia/VectorIcons';
import { lime, useTheme } from '../shared/ui/theme';
import { MOTION, RADIUS } from '../shared/ui/tokens';

type TabName = 'index' | 'friends' | 'rules' | 'profile';

const TABS: { name: TabName; label: string; icon: VectorIconName }[] = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'friends', label: 'Friends', icon: 'friends' },
  { name: 'rules', label: 'Rules', icon: 'book' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

const TAB_GAP = 4;
const PILL_SPRING = { damping: 27, stiffness: 330, mass: 0.65 };
const PILL_TRAIL_SPRING = { damping: 25, stiffness: 230, mass: 0.65 };
const PLAY_SPRING = { ...MOTION.spring.sheet, overshootClamping: true };

function DockTabButton({
  tab,
  active,
  reduced,
  showBadge,
  badge,
  activeColor,
  idleColor,
  onPress,
}: {
  tab: (typeof TABS)[number];
  active: boolean;
  reduced: boolean;
  showBadge: boolean;
  badge: number;
  activeColor: string;
  idleColor: string;
  onPress: () => void;
}) {
  const focus = useDerivedValue(() => {
    const target = active ? 1 : 0;
    return reduced ? target : withSpring(target, MOTION.spring.cardOut);
  });
  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -1.5 * focus.value },
      { scale: 1 + 0.08 * focus.value },
    ],
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={showBadge ? `${tab.label}, ${badge} pending` : tab.label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.tab, pressed && !active && styles.pressed]}
    >
      <Animated.View style={iconAnimStyle}>
        <VectorIcon
          name={tab.icon}
          size={21}
          color={active ? activeColor : idleColor}
        />
        {showBadge && <View style={styles.badgeDot} />}
      </Animated.View>
      <Text style={[styles.tabLabel, { color: active ? activeColor : idleColor }]}>
        {tab.label}
      </Text>
    </Pressable>
  );
}

export default function BottomDockView({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const t = useTheme();
  const { width: winWidth } = useWindowDimensions();
  const reduced = useReducedMotion();
  const game = usePrefs((s) => s.gameType);
  const savedGame = useMatch((s) => (s.game?.phase === 'finished' ? undefined : s.game?.gameType));
  const badge = useAccount(
    (s) => (s.friends?.incomingRequests.length ?? 0) + (s.friends?.roomInvites.length ?? 0),
  );

  const [playSheetOpen, setPlaySheetOpen] = useState(false);
  const [offlineMode, setOfflineMode] = useState<OfflineMode | null>(null);
  const [rowWidth, setRowWidth] = useState(() => Math.min(winWidth - 28, 460));
  const [playHeight, setPlayHeight] = useState<number | null>(null);

  const activeRouteName = state.routes[state.index]?.name;
  const isHome = activeRouteName === 'index';
  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.name === activeRouteName),
  );

  const tabWidth = Math.max(0, (rowWidth - TAB_GAP * (TABS.length - 1)) / TABS.length);

  const pillPosition = useDerivedValue(() =>
    reduced ? activeIndex : withSpring(activeIndex, PILL_SPRING),
  );
  const pillTrail = useDerivedValue(() =>
    reduced ? activeIndex : withSpring(activeIndex, PILL_TRAIL_SPRING),
  );
  const pillAnimStyle = useAnimatedStyle(() => {
    // The trailing spring adds stretch while the pill moves and catches up at rest.
    const stretch = Math.min(Math.abs(pillPosition.value - pillTrail.value) * 0.45, 0.26);
    const extraWidth = tabWidth * stretch;
    const center = (pillPosition.value + pillTrail.value) / 2;
    const offset = center * (tabWidth + TAB_GAP);
    const maxOffset = (TABS.length - 1) * (tabWidth + TAB_GAP);
    const translateX = Math.max(extraWidth / 2, Math.min(offset, maxOffset - extraWidth / 2));
    return { transform: [{ translateX }, { scaleX: 1 + stretch }] };
  });

  const playProgress = useDerivedValue(() => {
    const target = isHome ? 1 : 0;
    return reduced ? target : withSpring(target, PLAY_SPRING);
  });
  const playSlotStyle = useAnimatedStyle(() => ({
    height: playHeight === null ? (isHome ? undefined : 0) : playHeight * playProgress.value,
    opacity: playProgress.value,
  }));

  const activeTabBg = t.softGreen;
  const activeTabColor = t.softGreenInk;
  const idleTabColor = t.soft;

  const onTabRowLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setRowWidth((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
    }
  };

  return (
    <>
      <View pointerEvents="box-none" style={styles.outer}>
        <StickyFooterShell bottomInset={insets.bottom} contentStyle={styles.dockContent}>
          <Animated.View
            style={[styles.ctaSlot, playSlotStyle]}
            pointerEvents={isHome ? 'auto' : 'none'}
            accessibilityElementsHidden={!isHome}
            importantForAccessibility={isHome ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!isHome}
          >
            <View onLayout={(event) => setPlayHeight(event.nativeEvent.layout.height)} style={styles.ctaWrap}>
              <RaisedButton
                fill={HOME_GAME_CARD.fill}
                edge={HOME_GAME_CARD.border}
                radius={HOME_GAME_CARD.radius}
                depth={2}
                haptic="primary"
                debounceMs={250}
                accessibilityLabel={`Play ${gameName(game)}`}
                onPress={() => setPlaySheetOpen(true)}
                faceStyle={styles.playBtnFace}
              >
                <HomeGameCardGradient />
                <View style={styles.playBtnInner}>
                  <View style={styles.playIconBadge}>
                    <VectorIcon name="play" size={14} color={HOME_GAME_CARD.title} />
                  </View>
                  <Text style={styles.playBtnTitle}>
                    Play {gameName(game)}
                  </Text>
                  {savedGame && (
                    <View style={styles.resumeTag}>
                      <Text style={styles.resumeTagText}>Resume</Text>
                    </View>
                  )}
                </View>
              </RaisedButton>
            </View>
          </Animated.View>

          <View onLayout={onTabRowLayout} style={styles.tabRow}>
            {tabWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slidingPill,
                  { backgroundColor: activeTabBg, width: tabWidth },
                  pillAnimStyle,
                ]}
              />
            )}

            {TABS.map((tab, idx) => {
              const route = state.routes.find((r) => r.name === tab.name);
              return (
                <DockTabButton
                  key={tab.name}
                  tab={tab}
                  active={idx === activeIndex}
                  reduced={reduced}
                  showBadge={tab.name === 'friends' && badge > 0}
                  badge={badge}
                  activeColor={activeTabColor}
                  idleColor={idleTabColor}
                  onPress={() => {
                    if (!route) return;
                    const event = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (idx !== activeIndex && !event.defaultPrevented) {
                      hapticSelect();
                      navigateToTab(route.key);
                    }
                  }}
                />
              );
            })}
          </View>
        </StickyFooterShell>
      </View>

      {playSheetOpen && (
        <Sheet
          compact
          title={`Play ${gameName(game)}`}
          onClose={() => setPlaySheetOpen(false)}
        >
          {savedGame && (
            <View
              style={[
                styles.sheetGroup,
                { backgroundColor: t.softGreen, borderColor: t.mintBorder },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Label bold size={15} color={t.softGreenInk}>
                  Match in progress
                </Label>
                <Label size={12.5} color={t.soft}>
                  Continue your saved {gameName(savedGame)} table
                </Label>
              </View>
              <Btn
                compact
                accent={lime}
                title="Resume"
                onPress={() => {
                  setPlaySheetOpen(false);
                  router.push('/game/offline');
                }}
              />
            </View>
          )}

          <View style={styles.sheetSection}>
            <Label bold size={13} color={t.soft} style={styles.sheetSectionLabel}>
              ONLINE MULTIPLAYER
            </Label>
            <View style={styles.sheetActionRow}>
              <View style={{ flex: 1 }}>
                <Btn
                  title="Create Room"
                  accent={lime}
                  onPress={() => {
                    setPlaySheetOpen(false);
                    router.push('/lobby?action=create');
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Btn
                  title="Join Code"
                  onPress={() => {
                    setPlaySheetOpen(false);
                    router.push('/lobby?action=join');
                  }}
                />
              </View>
            </View>
          </View>

          <View style={styles.sheetSection}>
            <Label bold size={13} color={t.soft} style={styles.sheetSectionLabel}>
              OFFLINE MODES
            </Label>
            <View style={styles.sheetActionRow}>
              <View style={{ flex: 1 }}>
                <Btn
                  title="Vs. Computer"
                  onPress={() => {
                    setPlaySheetOpen(false);
                    setOfflineMode('vs-computer');
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Btn
                  title="Pass & Play"
                  onPress={() => {
                    setPlaySheetOpen(false);
                    setOfflineMode('pass-and-play');
                  }}
                />
              </View>
            </View>
          </View>
        </Sheet>
      )}

      {offlineMode && (
        <OfflineSetup mode={offlineMode} onClose={() => setOfflineMode(null)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  dockContent: {
    gap: 0,
  },
  ctaSlot: {
    overflow: 'hidden',
  },
  ctaWrap: {
    width: '100%',
    paddingBottom: 10,
  },
  playBtnFace: {
    width: '100%',
    borderWidth: HOME_GAME_CARD.borderWidth,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  playIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 16.5,
    letterSpacing: -0.3,
    color: HOME_GAME_CARD.title,
  },
  resumeTag: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 25, 22, 0.12)',
  },
  resumeTagText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 11,
    color: HOME_GAME_CARD.detail,
  },
  tabRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TAB_GAP,
  },
  slidingPill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: RADIUS.iconButton,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: RADIUS.iconButton,
    gap: 3,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11.5,
  },
  badgeDot: {
    position: 'absolute',
    right: -3,
    top: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.78,
  },
  sheetGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  sheetSection: {
    gap: 8,
  },
  sheetSectionLabel: {
    letterSpacing: 0.6,
  },
  sheetActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
