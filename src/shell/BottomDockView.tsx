import React, { memo, useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useAccount } from '../features/account/account-store';
import { hapticSelect } from '../shared/ui/haptics';
import { useTheme } from '../shared/ui/theme';
import { FooterWaveArt } from '../shared/ui/skia/BackdropArt';
import { VectorIcon, type VectorIconName } from '../shared/ui/skia/VectorIcons';

type TabName = 'index' | 'friends' | 'rules' | 'profile';

const TABS: { name: TabName; label: string; icon: VectorIconName }[] = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'friends', label: 'Friends', icon: 'friends' },
  { name: 'rules', label: 'Rules', icon: 'book' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

const DOCK_PAD = 6;
const TAB_GAP = 4;
const PILL_SPRING = {
  damping: 22,
  stiffness: 320,
  mass: 0.7,
};
const ICON_SPRING = {
  damping: 18,
  stiffness: 300,
  mass: 0.7,
};

const DockTabButton = memo(function DockTabButton({
  tab,
  active,
  showBadge,
  badge,
  activeColor,
  idleColor,
  reduced,
  onPress,
}: {
  tab: (typeof TABS)[number];
  active: boolean;
  showBadge: boolean;
  badge: number;
  activeColor: string;
  idleColor: string;
  reduced: boolean;
  onPress: () => void;
}) {
  const focus = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    focus.value = reduced ? (active ? 1 : 0) : withSpring(active ? 1 : 0, ICON_SPRING);
  }, [active, reduced, focus]);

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
          size={22}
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
  const badge = useAccount(
    (s) => (s.friends?.incomingRequests.length ?? 0) + (s.friends?.roomInvites.length ?? 0),
  );

  const [dockWidth, setDockWidth] = useState(() => Math.min(winWidth - 32, 408));

  const activeRouteName = state.routes[state.index]?.name;
  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.name === activeRouteName),
  );

  const sliderIndex = useSharedValue(activeIndex);

  useEffect(() => {
    sliderIndex.value = reduced ? activeIndex : withSpring(activeIndex, PILL_SPRING);
  }, [activeIndex, reduced, sliderIndex]);

  const innerWidth = Math.max(0, dockWidth - DOCK_PAD * 2);
  const tabWidth = (innerWidth - TAB_GAP * (TABS.length - 1)) / TABS.length;

  const pillAnimStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    transform: [
      {
        translateX: sliderIndex.value * (tabWidth + TAB_GAP),
      },
    ],
  }));

  const pillBg = t.dark ? '#1c221d' : '#ffffff';
  const pillBorder = t.dark ? '#2d372f' : '#e4ead9';
  const activeTabBg = t.dark ? 'rgba(142, 224, 36, 0.18)' : '#e2f2ca';
  const activeTabColor = t.dark ? '#a8eb34' : '#2c6812';
  const idleTabColor = t.dark ? '#98a39a' : '#646c65';
  const bottomPad = Math.max(insets.bottom, 12);

  const onDockLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setDockWidth((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.outer, { paddingBottom: bottomPad }]}>
      {/* Soft two-layer pastel-green footer hills extending through bottom gesture area */}
      <FooterWaveArt width={winWidth} height={108 + bottomPad} dark={t.dark} />

      <View
        onLayout={onDockLayout}
        style={[styles.dock, { backgroundColor: pillBg, borderColor: pillBorder }]}
      >
        {/* Sliding spring active pill indicator */}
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
              active={idx === activeIndex}
              showBadge={tab.name === 'friends' && badge > 0}
              badge={badge}
              activeColor={activeTabColor}
              idleColor={idleTabColor}
              reduced={reduced}
              onPress={() => {
                if (!route) return;
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (idx !== activeIndex && !event.defaultPrevented) {
                  // Start spring on the exact touch frame before React commits
                  sliderIndex.value = reduced ? idx : withSpring(idx, PILL_SPRING);
                  hapticSelect();
                  navigateToTab(route.key);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  dock: {
    width: '100%',
    maxWidth: 408,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 30,
    borderWidth: 1,
    padding: DOCK_PAD,
    gap: TAB_GAP,
    shadowColor: '#23341b',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.11,
    shadowRadius: 12,
    elevation: 5,
  },
  slidingPill: {
    position: 'absolute',
    left: DOCK_PAD,
    top: DOCK_PAD,
    bottom: DOCK_PAD,
    borderRadius: 24,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 24,
    gap: 3,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 12,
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
    opacity: 0.8,
  },
});
