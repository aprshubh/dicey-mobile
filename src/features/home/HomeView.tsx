import React, { memo, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useIsFocused } from 'expo-router';
import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useMatch } from '../offline/match-store';
import { usePrefs } from '../settings/preferences';
import { OfflineSetup } from '../offline/OfflineSetup';
import { gameName } from '../game/game-name';
import type { GameType, OfflineMode } from '../../shared/domain/types';
import { hapticPrimary, hapticSelect, hapticTap } from '../../shared/ui/haptics';
import { useTheme } from '../../shared/ui/theme';
import {
  BrandBadgeArt,
  BrandSparklesArt,
  FriendsUnderlineArt,
  HeroLudoSceneArt,
  HeroSnlSceneArt,
  HomeIcon,
  MiniLudoArt,
  OnlineFloatingDieArt,
  PassAndPlayArt,
  PlayOnlineBackdropArt,
  SnakeLadderArt,
  TopBackdropArt,
  VsComputerArt,
} from './HomeArtwork';

const GamePickerCard = memo(function GamePickerCard({
  choice,
  selected,
  dark,
  initialWidth,
  onPress,
}: {
  choice: GameType;
  selected: boolean;
  dark: boolean;
  initialWidth: number;
  onPress: () => void;
}) {
  const [size, setSize] = useState({ width: initialWidth, height: 68 });
  const reduced = useReducedMotion();
  const activeProgress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    activeProgress.value = reduced
      ? selected
        ? 1
        : 0
      : withTiming(selected ? 1 : 0, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
        });
  }, [selected, reduced, activeProgress]);

  const activeBgStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
  }));

  const isLudo = choice === 'ludo';
  const title = isLudo ? 'Ludo' : 'Snakes &\nLadders';
  const detail = isLudo ? 'Race your pawns' : 'Climb to 100';

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize((prev) =>
        Math.abs(prev.width - width) > 0.5 || Math.abs(prev.height - height) > 0.5
          ? { width, height }
          : prev,
      );
    }
  };

  return (
    <Pressable
      onPress={onPress}
      onLayout={onLayout}
      accessibilityRole="radio"
      accessibilityLabel={gameName(choice)}
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [
        styles.gameCard,
        {
          backgroundColor: dark ? '#1d221e' : '#ffffff',
          borderColor: selected ? '#8ee024' : dark ? '#2f3a31' : '#e4e5dc',
        },
        selected ? styles.gameCardSelectedShadow : styles.gameCardIdleShadow,
        pressed && styles.pressedScale,
      ]}
    >
      {/* Always mounted to prevent Canvas mount flicker; crossfades smoothly */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, activeBgStyle]}
      >
        <Canvas style={{ width: size.width, height: size.height }}>
          <RoundedRect x={0} y={0} width={size.width} height={size.height} r={15}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(size.width, size.height)}
              colors={['#2f7812', '#1d5b0d', '#164a0a']}
            />
          </RoundedRect>
        </Canvas>
      </Animated.View>

      <View style={styles.gameCardArt}>
        {isLudo ? <MiniLudoArt size={46} /> : <SnakeLadderArt size={46} />}
      </View>
      <View style={styles.gameCardText}>
        <Text
          numberOfLines={2}
          style={[
            styles.gameCardTitle,
            { color: selected ? '#ffffff' : dark ? '#f3f5f1' : '#141916' },
          ]}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.gameCardDetail,
            { color: selected ? '#d6f0b6' : dark ? '#9ca89e' : '#5f6860' },
          ]}
        >
          {detail}
        </Text>
      </View>
      <HomeIcon
        name="chevron"
        size={14}
        color={selected ? 'rgba(255,255,255,0.85)' : dark ? '#9aa69c' : '#586259'}
      />
    </Pressable>
  );
});

const OfflineCard = memo(function OfflineCard({
  mode,
  dark,
  cardHeight,
  initialWidth,
  onPress,
}: {
  mode: OfflineMode;
  dark: boolean;
  cardHeight: number;
  initialWidth: number;
  onPress: () => void;
}) {
  const [size, setSize] = useState({ width: initialWidth, height: cardHeight });
  const isBot = mode === 'vs-computer';
  const title = isBot ? 'Vs. Computer' : 'Pass & Play';
  const detail = isBot ? 'Play against bots' : 'Share this device';

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize((prev) =>
        Math.abs(prev.width - width) > 0.5 || Math.abs(prev.height - height) > 0.5
          ? { width, height }
          : prev,
      );
    }
  };

  return (
    <Pressable
      onPress={onPress}
      onLayout={onLayout}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.offlineCard,
        { height: cardHeight },
        isBot ? styles.offlineCardBotShadow : styles.offlineCardLocalShadow,
        pressed && styles.pressedScale,
      ]}
    >
      {isBot ? (
        <VsComputerArt width={size.width} height={size.height} dark={dark} />
      ) : (
        <PassAndPlayArt width={size.width} height={size.height} dark={dark} />
      )}
      <View style={styles.offlineCardFooter}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={[
              styles.offlineTitle,
              { color: dark ? '#f5f6f2' : '#121714' },
            ]}
          >
            {title}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.offlineDetail,
              { color: dark ? '#b8c0b8' : '#57605a' },
            ]}
          >
            {detail}
          </Text>
        </View>
        <View
          style={[
            styles.offlineChevronCircle,
            {
              backgroundColor: isBot
                ? dark
                  ? 'rgba(244, 210, 160, 0.2)'
                  : '#f5d9b2'
                : dark
                  ? 'rgba(155, 200, 255, 0.2)'
                  : '#bddaff',
            },
          ]}
        >
          <HomeIcon
            name="chevron"
            size={13}
            color={dark ? '#f3f5f2' : '#1d2620'}
          />
        </View>
      </View>
    </Pressable>
  );
});

export default function HomeView() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const game = usePrefs((s) => s.gameType);
  const savedGame = useMatch((s) => s.game?.phase === 'finished' ? undefined : s.game?.gameType);
  const [mode, setMode] = useState<OfflineMode | null>(null);
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const contentWidth = Math.max(240, Math.min(winWidth, 440) - 32);
  const halfCardWidth = (contentWidth - 10) / 2;
  const [onlineBox, setOnlineBox] = useState(() => ({ width: contentWidth, height: 132 }));
  const reduced = useReducedMotion();

  // Smooth hero board crossfade (0 = Ludo, 1 = Snakes & Ladders)
  const gameMix = useSharedValue(game === 'snakes_and_ladders' ? 1 : 0);
  useEffect(() => {
    gameMix.value = reduced
      ? game === 'snakes_and_ladders'
        ? 1
        : 0
      : withTiming(game === 'snakes_and_ladders' ? 1 : 0, {
          duration: 300,
          easing: Easing.out(Easing.cubic),
        });
  }, [game, reduced, gameMix]);

  const ludoHeroStyle = useAnimatedStyle(() => ({
    opacity: 1 - gameMix.value,
    transform: [
      { scale: 1 - 0.06 * gameMix.value },
      { translateY: 6 * gameMix.value },
    ],
  }));

  const snlHeroStyle = useAnimatedStyle(() => ({
    opacity: gameMix.value,
    transform: [
      { scale: 0.94 + 0.06 * gameMix.value },
      { translateY: 6 * (1 - gameMix.value) },
    ],
  }));

  // Continuous up-and-down floating animation loop for Play Online die (paused when tab is unfocused)
  const floatWave = useSharedValue(0);
  useEffect(() => {
    if (reduced || !isFocused) {
      cancelAnimation(floatWave);
      floatWave.value = 0;
      return;
    }
    floatWave.value = withRepeat(
      withTiming(1, {
        duration: 1800,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    return () => cancelAnimation(floatWave);
  }, [reduced, isFocused, floatWave]);

  const floatingDieStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: 2 - 5 * floatWave.value }],
  }));

  const compact = winWidth < 375 || winHeight < 760;
  const tight = winHeight < 700;
  const offlineCardHeight = tight ? 124 : compact ? 136 : 148;
  const heroArtW = compact ? 154 : 176;
  const heroArtH = compact ? 126 : 142;

  const bgColor = t.dark ? '#121613' : '#faf7ef';
  const inkColor = t.dark ? '#f4f6f2' : '#141916';
  const softColor = t.dark ? '#a5b0a6' : '#555e57';
  const pillBg = t.dark ? '#1c221d' : '#ffffff';
  const pillBorder = t.dark ? '#2d372f' : '#e6e5dc';

  return (
    <View
      style={[
        styles.safe,
        {
          backgroundColor: bgColor,
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <TopBackdropArt width={winWidth} dark={t.dark} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.screenBody,
          { paddingBottom: Math.max(insets.bottom, 12) + 168 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={[styles.container, tight && styles.containerTight, { maxWidth: 440 }]}>
          {/* Header: Brand Logo + Wordmark on left, Settings only on right */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <BrandBadgeArt size={compact ? 40 : 44} />
              <View style={styles.brandTitleWrap}>
                <Text style={[styles.brandText, compact && styles.brandTextCompact, { color: inkColor }]}>
                  Dicey
                </Text>
                <View style={styles.sparklesPos}>
                  <BrandSparklesArt />
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => {
                hapticTap();
                router.push('/settings');
              }}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={({ pressed }) => [
                styles.circleBtn,
                { backgroundColor: pillBg, borderColor: pillBorder },
                pressed && styles.pressedScale,
              ]}
            >
              <HomeIcon name="settings" size={20} color={inkColor} />
            </Pressable>
          </View>

          {/* Hero Section with smooth Ludo <-> Snakes & Ladders 3D board transition */}
          <View style={[styles.heroRow, { minHeight: heroArtH - 6 }]}>
            <View style={styles.heroLeft}>
              <Text
                style={[
                  styles.heroHeadline,
                  compact && styles.heroHeadlineCompact,
                  { color: inkColor },
                ]}
              >
                {game === 'snakes_and_ladders' ? 'Play Snakes' : 'Play Ludo'}
              </Text>
              <View style={styles.heroLineTwo}>
                <Text
                  style={[
                    styles.heroHeadline,
                    compact && styles.heroHeadlineCompact,
                    { color: inkColor },
                  ]}
                >
                  with{' '}
                </Text>
                <View>
                  <Text
                    style={[
                      styles.heroHeadline,
                      compact && styles.heroHeadlineCompact,
                      styles.heroFriends,
                    ]}
                  >
                    Friends
                  </Text>
                  <View style={styles.friendsUnderlineWrap}>
                    <FriendsUnderlineArt width={compact ? 92 : 108} />
                  </View>
                </View>
              </View>

              <View style={styles.featureRow}>
                <View style={styles.featureItem}>
                  <HomeIcon name="globe" size={12.5} color={softColor} />
                  <Text style={[styles.featureText, { color: softColor }]}>Online</Text>
                </View>
                <View style={styles.featureDot} />
                <View style={styles.featureItem}>
                  <HomeIcon name="offline" size={12.5} color={softColor} />
                  <Text style={[styles.featureText, { color: softColor }]}>Offline</Text>
                </View>
                <View style={styles.featureDot} />
                <View style={styles.featureItem}>
                  <HomeIcon name="sparkle" size={12.5} color={softColor} />
                  <Text style={[styles.featureText, { color: softColor }]}>With AI</Text>
                </View>
              </View>
            </View>

            <View style={[styles.heroRight, { width: heroArtW, height: heroArtH }]}>
              <Animated.View style={[StyleSheet.absoluteFill, ludoHeroStyle]}>
                <HeroLudoSceneArt width={heroArtW} height={heroArtH} />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, snlHeroStyle]}>
                <HeroSnlSceneArt width={heroArtW} height={heroArtH} />
              </Animated.View>
            </View>
          </View>

          {/* Pick a game Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <HomeIcon name="gamepad" size={19} color={inkColor} />
              <Text style={[styles.sectionTitle, { color: inkColor }]}>Pick a game</Text>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="Pick a game" style={styles.gameRow}>
              <GamePickerCard
                choice="ludo"
                selected={game === 'ludo'}
                dark={t.dark}
                initialWidth={halfCardWidth}
                onPress={() => {
                  if (game !== 'ludo') {
                    hapticSelect();
                    usePrefs.setState({ gameType: 'ludo' });
                  }
                }}
              />
              <GamePickerCard
                choice="snakes_and_ladders"
                selected={game === 'snakes_and_ladders'}
                dark={t.dark}
                initialWidth={halfCardWidth}
                onPress={() => {
                  if (game !== 'snakes_and_ladders') {
                    hapticSelect();
                    usePrefs.setState({ gameType: 'snakes_and_ladders' });
                  }
                }}
              />
            </View>
          </View>

          {/* Compact Resume Offline Match pill if a match is saved */}
          {savedGame && (
            <Pressable
              onPress={() => {
                hapticTap();
                router.push('/game/offline');
              }}
              accessibilityRole="button"
              accessibilityLabel={`Resume offline match, ${gameName(savedGame)}`}
              style={({ pressed }) => [
                styles.resumePill,
                { backgroundColor: pillBg, borderColor: pillBorder },
                pressed && styles.pressedScale,
              ]}
            >
              <Text style={[styles.resumeTitle, { color: inkColor }]}>
                Resume {gameName(savedGame)}
              </Text>
              <HomeIcon name="chevron" size={14} color={inkColor} />
            </Pressable>
          )}

          {/* Play Online Banner Card (crown removed, die floats smoothly up & down in loop) */}
          <View
            style={styles.onlineCard}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && height > 0) {
                setOnlineBox((prev) =>
                  Math.abs(prev.width - width) > 0.5 || Math.abs(prev.height - height) > 0.5
                    ? { width, height }
                    : prev,
                );
              }
            }}
          >
            <PlayOnlineBackdropArt width={onlineBox.width} height={onlineBox.height} />

            {/* Auto-floating 3D die loop above the pedestal */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.floatingDieWrap,
                {
                  top: Math.max(8, onlineBox.height * 0.56 - 40),
                  right: 25,
                },
                floatingDieStyle,
              ]}
            >
              <OnlineFloatingDieArt size={82} />
            </Animated.View>

            <View style={styles.onlineContent}>
              <View style={styles.onlineHeader}>
                <HomeIcon name="bolt" size={21} />
                <Text style={styles.onlineTitle}>Play Online</Text>
              </View>
              <Text style={styles.onlineSubtitle}>
                Create a room or join with a code
              </Text>
              <View style={styles.onlineActions}>
                <Pressable
                  onPress={() => {
                    hapticPrimary();
                    router.push('/lobby?action=create');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Create Room"
                  style={({ pressed }) => [
                    styles.createRoomBtn,
                    pressed && styles.pressedScale,
                  ]}
                >
                  <HomeIcon name="plus" size={14} color="#121a09" />
                  <Text style={styles.createRoomText}>Create Room</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    hapticPrimary();
                    router.push('/lobby?action=join');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Join Room"
                  style={({ pressed }) => [
                    styles.joinRoomBtn,
                    pressed && styles.pressedScale,
                  ]}
                >
                  <HomeIcon name="qr" size={14} color="#ffffff" />
                  <Text style={styles.joinRoomText}>Join Room</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Play Offline Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <HomeIcon name="gamepad" size={19} color={inkColor} />
              <Text style={[styles.sectionTitle, { color: inkColor }]}>Play Offline</Text>
              <View
                style={[
                  styles.sectionDivider,
                  { backgroundColor: t.dark ? '#283029' : '#e3e0d5' },
                ]}
              />
            </View>
            <View style={styles.offlineRow}>
              <OfflineCard
                mode="vs-computer"
                dark={t.dark}
                cardHeight={offlineCardHeight}
                initialWidth={halfCardWidth}
                onPress={() => {
                  hapticPrimary();
                  setMode('vs-computer');
                }}
              />
              <OfflineCard
                mode="pass-and-play"
                dark={t.dark}
                cardHeight={offlineCardHeight}
                initialWidth={halfCardWidth}
                onPress={() => {
                  hapticPrimary();
                  setMode('pass-and-play');
                }}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      {mode && <OfflineSetup mode={mode} onClose={() => setMode(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  screenBody: {
    flexGrow: 1,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 11,
  },
  containerTight: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitleWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  brandText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 27,
    letterSpacing: -1.1,
    lineHeight: 30,
  },
  brandTextCompact: {
    fontSize: 24,
    lineHeight: 28,
  },
  sparklesPos: {
    marginLeft: -2,
    marginTop: -6,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1b2b16',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: -4,
  },
  heroLeft: {
    flex: 1,
    zIndex: 2,
    paddingRight: 2,
  },
  heroHeadline: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 29,
    lineHeight: 33,
    letterSpacing: -1.1,
  },
  heroHeadlineCompact: {
    fontSize: 25,
    lineHeight: 29,
  },
  heroLineTwo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'nowrap',
  },
  heroFriends: {
    color: '#347412',
    fontStyle: 'italic',
  },
  friendsUnderlineWrap: {
    marginTop: -2,
    marginLeft: -2,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    flexWrap: 'nowrap',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  featureText: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11,
  },
  featureDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#7dc726',
  },
  heroRight: {
    marginRight: -10,
    marginLeft: -12,
  },
  section: {
    gap: 7,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 17.5,
    letterSpacing: -0.4,
  },
  sectionDivider: {
    flex: 1,
    height: 1,
    marginLeft: 6,
  },
  gameRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gameCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: 2,
    paddingVertical: 8,
    paddingHorizontal: 9,
    gap: 6,
    height: 68,
    overflow: 'hidden',
  },
  gameCardSelectedShadow: {
    shadowColor: '#2a7810',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 9,
    elevation: 5,
  },
  gameCardIdleShadow: {
    shadowColor: '#1a2815',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  gameCardArt: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameCardText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  gameCardTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 14,
    lineHeight: 16,
    letterSpacing: -0.3,
  },
  gameCardDetail: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 10.5,
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 13,
    borderWidth: 1.2,
  },
  resumeTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 13,
  },
  onlineCard: {
    borderRadius: 21,
    minHeight: 128,
    overflow: 'hidden',
    shadowColor: '#0e3c10',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 5,
  },
  floatingDieWrap: {
    position: 'absolute',
    width: 82,
    height: 82,
    zIndex: 2,
  },
  onlineContent: {
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 112,
    gap: 4,
    zIndex: 3,
  },
  onlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  onlineTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 21.5,
    color: '#ffffff',
    letterSpacing: -0.6,
  },
  onlineSubtitle: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 12,
    color: '#d5edd1',
    marginBottom: 6,
  },
  onlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  createRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#b3f218',
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#d2ff62',
    shadowColor: '#081d08',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  createRoomText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12,
    color: '#111a08',
  },
  joinRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(10, 38, 14, 0.52)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  joinRoomText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12,
    color: '#ffffff',
  },
  offlineRow: {
    flexDirection: 'row',
    gap: 11,
  },
  offlineCard: {
    flex: 1,
    borderRadius: 19,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  offlineCardBotShadow: {
    shadowColor: '#a67638',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  offlineCardLocalShadow: {
    shadowColor: '#3d7cc9',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  offlineCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingBottom: 10,
    gap: 5,
  },
  offlineTitle: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.3,
  },
  offlineDetail: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11,
  },
  offlineChevronCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedScale: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
});
