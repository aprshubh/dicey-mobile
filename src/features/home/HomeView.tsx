import React, { memo, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AppState,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useIsFocused } from 'expo-router';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useMatch } from '../offline/match-store';
import { usePrefs } from '../settings/preferences';
import { openSettingsFrom } from '../settings/settings-morph';
import { OfflineSetup } from '../offline/OfflineSetup';
import { gameName } from '../game/game-name';
import type { GameType, OfflineMode } from '../../shared/domain/types';
import { AnimatedPressable } from '../../shared/ui/AnimatedPressable';
import { hapticPrimary, hapticSelect, hapticTap } from '../../shared/ui/haptics';
import { ink, lime, limeBorder, useTheme } from '../../shared/ui/theme';
import { minTouchSlop, MOTION, RADIUS, SCREEN_PADDING, SPACING } from '../../shared/ui/tokens';
import { HOME_GAME_CARD, HomeGameCardGradient } from './HomeGameCardGradient';
import {
  AnimatedOnlineDieArt,
  BrandBadgeArt,
  BrandSparklesArt,
  FriendsUnderlineArt,
  HeroLudoSceneArt,
  HeroSnlSceneArt,
  HomeIcon,
  MiniLudoArt,
  PassAndPlayArt,
  PlayOnlineBackdropArt,
  SnakeLadderArt,
  TopBackdropArt,
  VsComputerArt,
} from './HomeArtwork';

const SETTINGS_HIT_SLOP = minTouchSlop(40);

const GamePickerCard = memo(function GamePickerCard({
  choice,
  selected,
  onPress,
}: {
  choice: GameType;
  selected: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const activeProgress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    activeProgress.value = reduced
      ? selected
        ? 1
        : 0
      : withTiming(selected ? 1 : 0, {
          duration: MOTION.duration.crossfade,
          easing: MOTION.easing.out,
        });
    return () => cancelAnimation(activeProgress);
  }, [selected, reduced, activeProgress]);

  const activeBgStyle = useAnimatedStyle(() => ({
    opacity: activeProgress.value,
  }));

  const t = useTheme();
  const isLudo = choice === 'ludo';
  const title = isLudo ? 'Ludo' : 'Snakes &\nLadders';
  const detail = isLudo ? 'Race your pawns' : 'Climb to 100';

  return (
    <AnimatedPressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={gameName(choice)}
      accessibilityState={{ checked: selected }}
      style={[
        styles.gameCard,
        {
          backgroundColor: t.surface,
          borderColor: selected ? HOME_GAME_CARD.border : t.line,
        },
        selected ? styles.gameCardSelectedShadow : styles.gameCardIdleShadow,
      ]}
    >
      {/* Always mounted to prevent Canvas mount flicker; crossfades smoothly */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, activeBgStyle]}
      >
        <HomeGameCardGradient />
      </Animated.View>

      <View style={styles.gameCardArt}>
        {isLudo ? <MiniLudoArt size={46} /> : <SnakeLadderArt size={46} />}
      </View>
      <View style={styles.gameCardText}>
        <Text
          numberOfLines={2}
          style={[
            styles.gameCardTitle,
            { color: selected ? HOME_GAME_CARD.title : t.ink },
          ]}
        >
          {title}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.gameCardDetail,
            { color: selected ? HOME_GAME_CARD.detail : t.soft },
          ]}
        >
          {detail}
        </Text>
      </View>
      <HomeIcon
        name="chevron"
        size={14}
        color={selected ? 'rgba(255,255,255,0.85)' : t.soft}
      />
    </AnimatedPressable>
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
    <AnimatedPressable
      onPress={onPress}
      onLayout={onLayout}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.offlineCard,
        { height: cardHeight },
        isBot ? styles.offlineCardBotShadow : styles.offlineCardLocalShadow,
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
    </AnimatedPressable>
  );
});

/**
 * Isolated floating 3D die + orbiting lime energy ring so focus, background, or
 * modal state changes only pause/resume this animation without re-rendering HomeView.
 */
const FloatingOnlineDie = memo(function FloatingOnlineDie({
  top,
  reduced,
  paused,
}: {
  top: number;
  reduced: boolean;
  paused: boolean;
}) {
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(() => AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  return (
    <View pointerEvents="none" style={[styles.floatingDieWrap, { top, right: 15 }]}>
      <AnimatedOnlineDieArt size={102} active={isFocused && appActive && !paused} reduced={reduced} />
    </View>
  );
});

export default function HomeView() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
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

  const compact = winWidth < 375 || winHeight < 760;
  const tight = winHeight < 700;
  const settingsBtnRef = useRef<ComponentRef<typeof View>>(null);
  const offlineCardHeight = tight ? 124 : compact ? 136 : 148;
  const heroArtW = compact ? 154 : 176;
  const heroArtH = compact ? 126 : 142;

  const bgColor = t.bg;
  const inkColor = t.ink;
  const softColor = t.soft;
  const pillBg = t.surface;
  const pillBorder = t.line;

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

      <View testID="home-header" style={[styles.header, tight && styles.headerTight]}>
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

        <View ref={settingsBtnRef} collapsable={false}>
          <AnimatedPressable
            onPress={() => {
              hapticTap();
              openSettingsFrom(settingsBtnRef);
            }}
            hitSlop={SETTINGS_HIT_SLOP}
            pressScale={0.9}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            style={[
              styles.circleBtn,
              { backgroundColor: pillBg, borderColor: pillBorder },
            ]}
          >
            <HomeIcon name="settings" size={20} color={inkColor} />
          </AnimatedPressable>
        </View>
      </View>

      <ScrollView
        testID="home-scroll"
        style={styles.scroll}
        contentContainerStyle={[
          styles.screenBody,
          { paddingBottom: Math.max(insets.bottom, 12) + 168 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={[styles.container, tight && styles.containerTight]}>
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
            <AnimatedPressable
              onPress={() => {
                hapticTap();
                router.push('/game/offline');
              }}
              accessibilityRole="button"
              accessibilityLabel={`Resume offline match, ${gameName(savedGame)}`}
              style={[
                styles.resumePill,
                { backgroundColor: pillBg, borderColor: pillBorder },
              ]}
            >
              <Text style={[styles.resumeTitle, { color: inkColor }]}>
                Resume {gameName(savedGame)}
              </Text>
              <HomeIcon name="chevron" size={14} color={inkColor} />
            </AnimatedPressable>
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

            {/* Auto-floating 3D die + orbiting lime ring above the pedestal */}
            <FloatingOnlineDie
              top={Math.max(4, onlineBox.height * 0.52 - 50)}
              reduced={reduced}
              paused={mode !== null}
            />

            <View style={styles.onlineContent}>
              <View style={styles.onlineHeader}>
                <HomeIcon name="bolt" size={21} />
                <Text style={styles.onlineTitle}>Play Online</Text>
              </View>
              <Text style={styles.onlineSubtitle}>
                Create a room or join with a code
              </Text>
              <View style={styles.onlineActions}>
                <AnimatedPressable
                  onPress={() => {
                    hapticPrimary();
                    router.push('/lobby?action=create');
                  }}
                  pressScale={0.96}
                  accessibilityRole="button"
                  accessibilityLabel="Create Room"
                  style={styles.createRoomBtn}
                >
                  <HomeIcon name="plus" size={14} color="#121a09" />
                  <Text style={styles.createRoomText}>Create Room</Text>
                </AnimatedPressable>

                <AnimatedPressable
                  onPress={() => {
                    hapticPrimary();
                    router.push('/lobby?action=join');
                  }}
                  pressScale={0.96}
                  accessibilityRole="button"
                  accessibilityLabel="Join Room"
                  style={styles.joinRoomBtn}
                >
                  <HomeIcon name="qr" size={14} color="#ffffff" />
                  <Text style={styles.joinRoomText}>Join Room</Text>
                </AnimatedPressable>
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
    maxWidth: SCREEN_PADDING.homeMaxWidth,
    paddingHorizontal: SCREEN_PADDING.horizontal,
    gap: SPACING.md,
  },
  containerTight: {
    gap: SPACING.sm,
  },
  header: {
    width: '100%',
    maxWidth: SCREEN_PADDING.homeMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: SCREEN_PADDING.horizontal,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTight: { paddingBottom: SPACING.sm },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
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
    borderRadius: RADIUS.iconButton,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#111315',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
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
    borderRadius: HOME_GAME_CARD.radius,
    borderWidth: HOME_GAME_CARD.borderWidth,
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
    width: 102,
    height: 102,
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
    backgroundColor: lime,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.iconButton,
    borderWidth: 1,
    borderColor: limeBorder,
  },
  createRoomText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12.5,
    color: ink,
  },
  joinRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(17, 19, 21, 0.42)',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.iconButton,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  joinRoomText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12.5,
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
});
