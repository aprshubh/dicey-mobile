import React, { memo, startTransition, useEffect, useRef, useState } from 'react';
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
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useAccount } from '../features/account/account-store';
import { gameName } from '../features/game/game-name';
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
import { forest, forestMid, ink, lime, limeBorder, useTheme } from '../shared/ui/theme';
import { MOTION } from '../shared/ui/tokens';

type TabName = 'index' | 'friends' | 'rules' | 'profile';

const TABS: { name: TabName; label: string; icon: VectorIconName }[] = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'friends', label: 'Friends', icon: 'friends' },
  { name: 'rules', label: 'Rules', icon: 'book' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

const TAB_GAP = 4;
const PILL_TIMING = {
  duration: MOTION.duration.toggle,
  easing: MOTION.easing.out,
};

const DockTabButton = memo(function DockTabButton({
  tab,
  index,
  sliderIndex,
  active,
  showBadge,
  badge,
  activeColor,
  idleColor,
  onPress,
}: {
  tab: (typeof TABS)[number];
  index: number;
  sliderIndex: SharedValue<number>;
  active: boolean;
  showBadge: boolean;
  badge: number;
  activeColor: string;
  idleColor: string;
  onPress: () => void;
}) {
  const iconAnimStyle = useAnimatedStyle(() => {
    const dist = Math.abs(sliderIndex.value - index);
    const focus = dist < 1 ? 1 - dist : 0;
    return {
      transform: [
        { translateY: -1.5 * focus },
        { scale: 1 + 0.08 * focus },
      ],
    };
  });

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
      <Text
        style={[
          styles.tabLabel,
          active && styles.tabLabelActive,
          { color: active ? activeColor : idleColor },
        ]}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
});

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

  const activeRouteName = state.routes[state.index]?.name;
  const isHome = activeRouteName === 'index';
  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.name === activeRouteName),
  );

  const tabWidth = Math.max(0, (rowWidth - TAB_GAP * (TABS.length - 1)) / TABS.length);

  const sliderIndex = useSharedValue(activeIndex);
  const tabWidthSV = useSharedValue(tabWidth);
  const lastTargetIndex = useRef(activeIndex);

  useEffect(() => {
    tabWidthSV.value = tabWidth;
  }, [tabWidth, tabWidthSV]);

  useEffect(() => {
    if (lastTargetIndex.current === activeIndex) return;
    lastTargetIndex.current = activeIndex;
    sliderIndex.value = reduced ? activeIndex : withTiming(activeIndex, PILL_TIMING);
  }, [activeIndex, reduced, sliderIndex]);

  const pillAnimStyle = useAnimatedStyle(() => ({
    width: tabWidthSV.value,
    transform: [
      {
        translateX: sliderIndex.value * (tabWidthSV.value + TAB_GAP),
      },
    ],
  }));

  const activeTabBg = t.dark ? 'rgba(142, 224, 36, 0.16)' : '#e4f3cc';
  const activeTabColor = t.dark ? '#a8eb34' : forestMid;
  const idleTabColor = t.dark ? '#93a095' : '#646d65';

  const onTabRowLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setRowWidth((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
    }
  };

  return (
    <>
      <View pointerEvents="box-none" style={styles.outer}>
        <StickyFooterShell bottomInset={insets.bottom}>
          {isHome && (
            <View style={styles.ctaWrap}>
              <RaisedButton
                fill={lime}
                edge={t.dark ? '#d2ff62' : limeBorder}
                radius={16}
                depth={2}
                haptic="primary"
                debounceMs={250}
                accessibilityLabel={`Play ${gameName(game)}`}
                onPress={() => {
                  setPlaySheetOpen(true);
                }}
                faceStyle={styles.playBtnFace}
              >
                <View style={styles.playBtnInner}>
                  <View style={styles.playIconBadge}>
                    <VectorIcon name="play" size={14} color={lime} />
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
          )}

          <View onLayout={onTabRowLayout} style={styles.tabRow}>
            {tabWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slidingPill,
                  { backgroundColor: activeTabBg },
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
                  index={idx}
                  sliderIndex={sliderIndex}
                  active={idx === activeIndex}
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
                      lastTargetIndex.current = idx;
                      sliderIndex.value = reduced ? idx : withTiming(idx, PILL_TIMING);
                      hapticSelect();
                      startTransition(() => {
                        navigateToTab(route.key);
                      });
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
  ctaWrap: {
    width: '100%',
    paddingBottom: 2,
  },
  playBtnFace: {
    width: '100%',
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
    backgroundColor: forest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 16.5,
    letterSpacing: -0.3,
    color: ink,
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
    color: forest,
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
    borderRadius: 16,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 16,
    gap: 3,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11.5,
  },
  tabLabelActive: {
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  badgeDot: {
    position: 'absolute',
    right: -3,
    top: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e8342a',
    borderWidth: 1.5,
    borderColor: '#ffffff',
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
