import { memo, useEffect, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Canvas, DashPathEffect, Image as SkiaImage, Oval, Picture, RoundedRect } from '@shopify/react-native-skia';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useDerivedValue, useReducedMotion,
  useSharedValue, withRepeat, withTiming, type SharedValue,
} from 'react-native-reanimated';
import type { GameState } from '../../../shared/domain/types';
import { BOARD_BASES } from '../ludo/board.constants';
import { useTheme } from '../../../shared/ui/theme';
import { hapticTokenPick } from '../../../shared/ui/haptics';
import { COLOR_HEX } from './colors';
import { getPieceScale, rotate, type Pose } from './positions';
import { sampleMotion, type BoardMotion } from './board-motion';
import { useBoardTexture } from './useBoardTexture';

export const pawnImages = {
  red: require('../../../../assets/images/pawn-red.png'),
  green: require('../../../../assets/images/pawn-green.png'),
  yellow: require('../../../../assets/images/pawn-yellow.png'),
  blue: require('../../../../assets/images/pawn-blue.png'),
};
const pawnBodies = {
  red: require('../../../../assets/images/pawn-body-red.png'),
  green: require('../../../../assets/images/pawn-body-green.png'),
  yellow: require('../../../../assets/images/pawn-body-yellow.png'),
  blue: require('../../../../assets/images/pawn-body-blue.png'),
};
const pawnShadow = require('../../../../assets/images/pawn-shadow.png');
const layer = { position: 'absolute', width: '100%', height: '100%' } as const;
const smooth = Easing.bezier(0.42, 0, 0.22, 1);
const shiftEase = Easing.bezierFn(0.42, 0, 0.22, 1);
const easeOut = Easing.bezierFn(0, 0, 0.58, 1);
const easeInOut = Easing.bezier(0.42, 0, 0.58, 1);
const shiftDuration = 260;

const Pawn = memo(function Pawn({
  pose, previous, plan, snl, legal, unit, clock, duration, onMove,
}: {
  pose: Pose;
  previous?: Pose;
  plan?: ReturnType<BoardMotion['moves']['get']>;
  snl: boolean;
  legal: boolean;
  unit: number;
  clock: SharedValue<number>;
  duration: number;
  onMove: (id: string) => void;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const starting = snl && (previous?.progress ?? 1) <= 0;
  const box = 48 * unit;
  const desiredScale = getPieceScale(!snl && pose.progress < 0, pose.progress >= (snl ? 100 : 56), pose.count, legal, snl);
  const displayScale = useSharedValue(desiredScale);
  const pulse = useSharedValue(0);
  const ripple = useSharedValue(1);

  useEffect(() => {
    displayScale.value = reduced ? desiredScale : withTiming(desiredScale, { duration: 240, easing: smooth });
  }, [desiredScale, reduced, displayScale]);

  useEffect(() => {
    pulse.value = 0;
    ripple.value = 1;
    if (legal && !reduced) {
      pulse.value = withRepeat(withTiming(1, { duration: 1100, easing: easeInOut }), -1, true);
      ripple.value = 0;
      ripple.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1);
    }
    return () => {
      cancelAnimation(pulse);
      cancelAnimation(ripple);
    };
  }, [legal, reduced, pulse, ripple]);

  const moving = useDerivedValue(() => !!plan && !reduced && clock.value < duration);
  const sample = useDerivedValue(() => {
    if (plan && moving.value) return sampleMotion(plan, clock.value);
    const part = plan || !previous || reduced ? 1 : Math.max(0, Math.min(1, (clock.value - duration) / shiftDuration));
    const eased = shiftEase(part);
    return {
      x: pose.target.x + ((previous?.target.x ?? pose.target.x) - pose.target.x) * (1 - eased),
      y: pose.target.y + ((previous?.target.y ?? pose.target.y) - pose.target.y) * (1 - eased),
      scale: displayScale.value, lift: 0, stretch: 0, shadowScale: 1, opacity: 1,
    };
  });

  const groupStyle = useAnimatedStyle(() => ({
    zIndex: moving.value ? 1000 : Math.round(sample.value.y * 2) + (legal ? 1 : 0),
    opacity: Number(!starting || !moving.value || clock.value >= 0),
    transform: [
      { translateX: sample.value.x * unit - box / 2 },
      { translateY: sample.value.y * unit - box * 2 / 3 },
      { scale: sample.value.scale },
    ],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -(sample.value.lift + (legal ? 1.8 * pulse.value : 0)) * unit },
      { scaleX: 1 - 0.015 * sample.value.stretch + (legal ? 0.01 * pulse.value : 0) },
      { scaleY: 1 + 0.022 * sample.value.stretch + (legal ? 0.02 * pulse.value : 0) },
    ],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: sample.value.opacity,
    transform: [{ scale: sample.value.shadowScale }],
  }));
  const ring = useDerivedValue(() => 0.88 - 0.4 * pulse.value);
  const glow = useDerivedValue(() => reduced ? 0.2 : 0.24 - 0.13 * pulse.value);
  const rippleProgress = useDerivedValue(() => Math.min(1, ripple.value / 0.75));
  const rippleScale = useDerivedValue(() => 0.9 + 0.48 * easeOut(rippleProgress.value));
  const rippleOpacity = useDerivedValue(() => 0.65 * (1 - rippleProgress.value));

  const auraUnit = unit * (pose.count > 1 ? 0.88 : Math.max(1, 0.84 / desiredScale));
  const accent = COLOR_HEX[pose.color];
  const ringX = useDerivedValue(() => 15.4 * auraUnit * (reduced ? 1 : 0.96 + 0.12 * pulse.value));
  const ringY = useDerivedValue(() => 7.1 * auraUnit * (reduced ? 1 : 0.96 + 0.12 * pulse.value));
  const glowX = useDerivedValue(() => 16 * auraUnit * (reduced ? 1 : 0.94 + 0.18 * pulse.value));
  const glowY = useDerivedValue(() => 7.5 * auraUnit * (reduced ? 1 : 0.94 + 0.18 * pulse.value));
  const rippleX = useDerivedValue(() => 16.5 * auraUnit * rippleScale.value);
  const rippleY = useDerivedValue(() => 7.8 * auraUnit * rippleScale.value);
  const centerX = box / 2;
  const centerY = box * 2 / 3 + 5.5 * unit;
  const auraRim = 2.2 * auraUnit;

  return (
    <Animated.View
      pointerEvents={legal ? 'box-none' : 'none'}
      style={[{ position: 'absolute', width: box, height: box, transformOrigin: '50% 66.6667%' }, groupStyle]}
    >
      {legal && (
        <Canvas pointerEvents="none" style={{ position: 'absolute', width: box, height: box }}>
          <AnimatedOval cx={centerX} cy={centerY} rx={rippleX} ry={rippleY} strokeWidth={auraRim} color={accent} opacity={rippleOpacity} />
          <AnimatedOval cx={centerX} cy={centerY} rx={glowX} ry={glowY} color={accent} opacity={glow} />
          <AnimatedOval
            cx={centerX} cy={centerY} rx={ringX} ry={ringY} strokeWidth={auraRim}
            color={theme.dark ? '#f1f5f9' : '#111114'} opacity={reduced ? 1 : ring} dashed={auraUnit}
          />
        </Canvas>
      )}
      <Animated.Image
        source={pawnShadow}
        accessible={false}
        style={[layer, { transformOrigin: '50.625% 79.375%' }, shadowStyle]}
      />
      <Animated.Image
        source={pawnBodies[pose.color]}
        accessible={false}
        style={[layer, { transformOrigin: '50% 77.0833%' }, bodyStyle]}
      />
      {legal && (
        <Pressable
          accessibilityLabel={pose.playerName + ' · ' + pose.color + ' token ' + (pose.index + 1) + (pose.progress < 0 ? ', in yard' : ', ' + pose.progress + ' steps from start')}
          accessibilityRole="button"
          onPress={() => {
            hapticTokenPick();
            onMove(pose.id);
          }}
          hitSlop={Math.max(6, (48 / desiredScale - box) / 2)}
          style={{ flex: 1 }}
        />
      )}
    </Animated.View>
  );
});

function AnimatedOval({ cx, cy, rx, ry, color, opacity, strokeWidth, dashed }: {
  cx: number;
  cy: number;
  rx: SharedValue<number>;
  ry: SharedValue<number>;
  color: string;
  opacity: number | SharedValue<number>;
  strokeWidth?: number;
  dashed?: number;
}) {
  const x = useDerivedValue(() => cx - rx.value);
  const y = useDerivedValue(() => cy - ry.value);
  const width = useDerivedValue(() => rx.value * 2);
  const height = useDerivedValue(() => ry.value * 2);
  return (
    <Oval {...{ x, y, width, height, color, opacity, strokeWidth }} style={strokeWidth ? 'stroke' : 'fill'}>
      {dashed && <DashPathEffect intervals={[5 * dashed, 3.5 * dashed]} />}
    </Oval>
  );
}

export const Board = memo(function Board({
  game, size, legal, onMove, angle, rollDelay, motion, heldPawnId,
}: {
  game: GameState;
  size: number;
  legal: Set<string>;
  onMove: (id: string) => void;
  angle: number;
  rollDelay: number;
  motion: BoardMotion;
  heldPawnId?: string;
}) {
  const snl = game.gameType === 'snakes_and_ladders';
  const theme = useTheme();
  const reduced = useReducedMotion();
  const unit = size / 600;
  const { image, picture } = useBoardTexture(snl, theme.dark, angle, size);
  const clock = useSharedValue(motion.duration + shiftDuration);
  const yardGlow = useSharedValue(0.42);
  const activeColor = game.players[game.currentPlayerIndex]?.color;
  const active = !snl && game.phase !== 'finished' ? BOARD_BASES.find((b) => b.color === activeColor) : undefined;
  const yardCenter = active ? rotate({ x: active.x + 120, y: active.y + 120 }, angle) : undefined;
  const showYard = !!yardCenter;
  const previousById = useMemo(
    () => new Map(motion.previous.map((pose) => [pose.id, pose])),
    [motion.previous],
  );

  useEffect(() => {
    const end = motion.duration + shiftDuration;
    cancelAnimation(clock);
    if (reduced || !motion.moves.size) {
      clock.value = end;
    } else {
      clock.value = -rollDelay;
      clock.value = withTiming(end, { duration: end + rollDelay, easing: Easing.linear });
    }
    return () => cancelAnimation(clock);
  }, [motion, rollDelay, reduced, clock]);

  useEffect(() => {
    yardGlow.value = reduced ? 1 : 0.42;
    if (showYard && !reduced) {
      yardGlow.value = withRepeat(withTiming(0.9, { duration: 900, easing: easeInOut }), -1, true);
    }
    return () => cancelAnimation(yardGlow);
  }, [showYard, activeColor, reduced, yardGlow]);

  // The cached Skia vector board is clipped like the web SVG, while pawns may pass over the frame.
  return (
    <View style={{ width: size, height: size }}>
      <Canvas pointerEvents="none" style={{ width: size, height: size, borderRadius: 12 }}>
        {image ? (
          <SkiaImage image={image} x={0} y={0} width={size} height={size} fit="fill" />
        ) : picture ? (
          <Picture picture={picture} />
        ) : null}
        {yardCenter && (
          <RoundedRect
            x={(yardCenter.x - 117) * unit} y={(yardCenter.y - 117) * unit}
            width={234 * unit} height={234 * unit} r={12 * unit}
            color="#fde047" opacity={yardGlow} style="stroke" strokeWidth={5 * unit}
          />
        )}
      </Canvas>
      {motion.current.filter((pose) => (!snl || pose.progress > 0) && (!reduced || pose.id !== heldPawnId)).map((pose) => (
        <Pawn
          key={pose.id} pose={pose} snl={snl} unit={unit}
          previous={previousById.get(pose.id)}
          plan={motion.moves.get(pose.id)} clock={clock} duration={motion.duration}
          legal={legal.has(pose.id)} onMove={onMove}
        />
      ))}
    </View>
  );
});
