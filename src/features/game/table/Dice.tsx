import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable } from 'react-native';
import {
  Box,
  BoxShadow,
  Canvas,
  Circle,
  Group,
  LinearGradient,
  RadialGradient,
  RoundedRect,
  rect,
  rrect,
  vec,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type DerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import type { PlayerColor } from '../../../shared/domain/types';
import { minTouchSlop } from '../../../shared/ui/tokens';
import { COLOR_HEX } from '../board/colors';
import { DICE_MIN_LANDING_MS, DICE_ROLL_MS } from '../motion';

const COMPACT_DICE_SLOP = minTouchSlop(44);

const PERSPECTIVE = 260;
const RIM = 0.75;
const FACE_RADIUS = 7.5;
const TURN = Math.PI * 2;
const DEG = Math.PI / 180;

// Exact Web PIP_COORDS normalized to [-1, 1] space (64x64 viewBox -> (c - 32) / 32)
const PIP_COORDS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-0.4375, -0.4375],
    [0.4375, 0.4375],
  ],
  3: [
    [-0.4375, -0.4375],
    [0, 0],
    [0.4375, 0.4375],
  ],
  4: [
    [-0.4375, -0.4375],
    [0.4375, -0.4375],
    [-0.4375, 0.4375],
    [0.4375, 0.4375],
  ],
  5: [
    [-0.4375, -0.4375],
    [0.4375, -0.4375],
    [0, 0],
    [-0.4375, 0.4375],
    [0.4375, 0.4375],
  ],
  6: [
    [-0.4375, -0.5],
    [0.4375, -0.5],
    [-0.4375, 0],
    [0.4375, 0],
    [-0.4375, 0.5],
    [0.4375, 0.5],
  ],
};

// Matches Web FACE_ANGLES exactly. Opposite faces sum to 7.
const FACES = [
  { num: 1, u: 1, v: 2, normal: 3, x: 0, y: 0 },
  { num: 2, u: -3, v: 2, normal: 1, x: 0, y: -90 * DEG },
  { num: 3, u: 1, v: 3, normal: -2, x: -90 * DEG, y: 0 },
  { num: 4, u: 1, v: -3, normal: 2, x: 90 * DEG, y: 0 },
  { num: 5, u: 3, v: 2, normal: -1, x: 0, y: 90 * DEG },
  { num: 6, u: -1, v: 2, normal: -3, x: 0, y: 180 * DEG },
] as const;

type Basis = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

function nextSpinRad(current: number, targetBase: number, extraTurns: number, dir: 1 | -1): number {
  const curMod = ((current % TURN) + TURN) % TURN;
  const tgtMod = ((targetBase % TURN) + TURN) % TURN;
  let delta = tgtMod - curMod;
  if (dir === 1) {
    if (delta <= 0.0001) delta += TURN;
    return current + delta + TURN * extraTurns;
  }
  if (delta >= -0.0001) delta -= TURN;
  return current + delta - TURN * extraTurns;
}

function axisVec(basis: Basis, axis: number): [number, number, number] {
  'worklet';
  const row = basis[Math.abs(axis) - 1];
  const s = axis < 0 ? -1 : 1;
  return [s * row[0], s * row[1], s * row[2]];
}

const Face = memo(function Face({
  face,
  basis,
  half,
  originX,
  originY,
  tossX,
  tossY,
  tossScale,
  sixHighlight,
}: {
  face: (typeof FACES)[number];
  basis: DerivedValue<Basis>;
  half: number;
  originX: number;
  originY: number;
  tossX: SharedValue<number>;
  tossY: SharedValue<number>;
  tossScale: SharedValue<number>;
  sixHighlight: boolean;
}) {
  const pips = PIP_COORDS[face.num];
  const isRedPip = face.num === 1 || face.num === 6;
  const pipColor = isRedPip ? '#ff4458' : '#141418';
  const svgUnit = (half - RIM) / 32;
  const pipRadius = (face.num === 1 ? 8 : 5.3) * svgUnit;
  const pipHighlightRadius = (face.num === 1 ? 8.2 : 5.5) * svgUnit;
  const depth = half - 0.35;

  const matrix = useDerivedValue(() => {
    const b = basis.value;
    const [ux, uy, uz] = axisVec(b, face.u);
    const [vx, vy, vz] = axisVec(b, face.v);
    const [nx, ny, nz] = axisVec(b, face.normal);
    const s = tossScale.value;
    const cx = originX + tossX.value;
    const cy = originY + tossY.value;
    // The scene is scaled after the CSS perspective projection.
    const p0 = -uz / PERSPECTIVE;
    const p1 = -vz / PERSPECTIVE;
    const p2 = 1 - depth * nz / PERSPECTIVE;
    return [
      s * ux + cx * p0,
      s * vx + cx * p1,
      s * depth * nx + cx * p2,
      s * uy + cy * p0,
      s * vy + cy * p1,
      s * depth * ny + cy * p2,
      p0,
      p1,
      p2,
    ];
  });

  const visible = useDerivedValue(() => {
    const [, , nz] = axisVec(basis.value, face.normal);
    return nz > depth / PERSPECTIVE ? 1 : 0;
  });

  const bounds = useMemo(
    () => rrect(rect(-half, -half, half * 2, half * 2), FACE_RADIUS, FACE_RADIUS),
    [half],
  );
  const gradStart = useMemo(() => vec(-half * 0.8, -half * 1.14), [half]);
  const gradEnd = useMemo(() => vec(half * 0.8, half * 1.14), [half]);
  const isGold = face.num === 6 && sixHighlight;

  return (
    <Group matrix={matrix} opacity={visible}>
      <Box box={bounds}>
        <LinearGradient
          start={gradStart}
          end={gradEnd}
          colors={isGold ? ['#fffdf0', '#ffe97d'] : ['#ffffff', '#ede6d8']}
        />
        {isGold ? (
          <BoxShadow blur={6} color="rgba(255,201,51,0.52)" />
        ) : (
          <BoxShadow dy={3} blur={4} color="rgba(17,17,20,0.2)" />
        )}
        <BoxShadow inner dy={1.5} blur={0.5} color="rgba(255,255,255,0.96)" />
        <BoxShadow
          inner
          dx={isGold ? 0 : -1.5}
          dy={isGold ? -2 : -3}
          blur={isGold ? 1.5 : 2.5}
          color="rgba(17,17,20,0.15)"
        />
      </Box>
      <RoundedRect
        x={-half + RIM / 2}
        y={-half + RIM / 2}
        width={half * 2 - RIM}
        height={half * 2 - RIM}
        r={FACE_RADIUS - RIM / 2}
        color="rgba(17,17,20,0.1)"
        style="stroke"
        strokeWidth={RIM}
      />
      {pips.map(([px, py], i) => {
        const cx = px * (half - RIM);
        const cy = py * (half - RIM);
        return (
          <Group key={i}>
            <Circle
              cx={cx}
              cy={cy + 0.8 * svgUnit}
              r={pipHighlightRadius}
              color="rgba(255,255,255,0.65)"
            />
            <Circle cx={cx} cy={cy} r={pipRadius} color={pipColor} />
          </Group>
        );
      })}
    </Group>
  );
});

export const Dice = memo(function Dice({
  value,
  rollId,
  ready,
  rolling,
  landingMs,
  color = 'blue',
  onPress,
  compact,
}: {
  value: number;
  rollId: number;
  ready: boolean;
  rolling: boolean;
  landingMs?: number;
  color?: PlayerColor;
  onPress: () => void;
  compact: boolean;
}) {
  const size = compact ? 44 : 50;
  const half = compact ? 18 : 20;
  const target = FACES[value - 1] ?? FACES[5];
  const rx = useSharedValue<number>(target.x);
  const ry = useSharedValue<number>(target.y);
  const rz = useSharedValue<number>(0);

  const tossX = useSharedValue(0);
  const tossY = useSharedValue(0);
  const tossScale = useSharedValue(1);
  const shadowScale = useSharedValue(1);
  const shadowOpacity = useSharedValue(0.46);
  const readyPulse = useSharedValue(0);

  const previous = useRef({ rollId, rolling: false });
  const spinVariant = useRef(0);
  const [sixLanded, setSixLanded] = useState(false);
  const reduced = useReducedMotion();

  const [tracked, setTracked] = useState({ rollId, rolling });
  if (tracked.rollId !== rollId || tracked.rolling !== rolling) {
    setTracked({ rollId, rolling });
    setSixLanded((reduced || landingMs === 0) && tracked.rollId !== rollId && value === 6);
  }

  useEffect(() => {
    readyPulse.value = 0;
    if (ready && !reduced) {
      readyPulse.value = withRepeat(
        withTiming(1, { duration: 1100, easing: Easing.bezier(0.42, 0, 0.58, 1) }),
        -1,
        true,
      );
    }
    return () => cancelAnimation(readyPulse);
  }, [ready, reduced, readyPulse]);

  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = { rollId, rolling };
    const confirmed = last.rollId !== rollId;

    if (reduced || (confirmed && landingMs === 0)) {
      rx.value = target.x;
      ry.value = target.y;
      rz.value = 0;
      tossX.value = 0;
      tossY.value = 0;
      tossScale.value = 1;
      shadowScale.value = 1;
      shadowOpacity.value = 0.46;
      return;
    }

    if (!confirmed && rolling === last.rolling) return;

    const duration = confirmed ? landingMs ?? DICE_ROLL_MS : DICE_ROLL_MS;
    const spinTiming = {
      duration,
      easing: Easing.bezier(0.28, 0.06, 0.18, 1),
    };
    const popTiming = { duration: 130, easing: Easing.bezier(0.42, 0, 0.22, 1) };
    const pop = () => withSequence(withTiming(1.1, popTiming), withTiming(1, popTiming));
    const celebrating = confirmed && value === 6;

    const celebrateAtLanding = () => {
      if (!celebrating) return;
      const id = setTimeout(() => {
        tossScale.value = pop();
        setSixLanded(true);
      }, duration);
      return () => clearTimeout(id);
    };

    if (last.rolling) {
      const settleTiming = confirmed ? spinTiming : { ...spinTiming, duration: DICE_MIN_LANDING_MS };
      rx.value = withTiming(nextSpinRad(rx.value, target.x, 0, 1), settleTiming);
      ry.value = withTiming(nextSpinRad(ry.value, target.y, 0, -1), settleTiming);
      rz.value = withTiming(nextSpinRad(rz.value, 0, 0, 1), settleTiming);
      if (!confirmed) {
        tossX.value = withTiming(0, settleTiming);
        tossY.value = withTiming(0, settleTiming);
        tossScale.value = withTiming(1, settleTiming);
        shadowScale.value = withTiming(1, settleTiming);
        shadowOpacity.value = withTiming(0.46, settleTiming);
      }
      return celebrateAtLanding();
    }

    const variant = spinVariant.current++;
    const dirX: 1 | -1 = variant % 2 === 0 ? 1 : -1;
    const dirY: 1 | -1 = variant % 3 === 0 ? -1 : 1;
    const dirZ: 1 | -1 = variant % 2 === 0 ? 1 : -1;
    const extraTurnsX = 2 + (variant % 2);
    const extraTurnsY = 2 + ((variant + 1) % 2);
    const sway = variant % 2 === 0 ? 2.2 : -2.2;

    if (rolling && !confirmed) {
      // Whole turns keep the repeating preview seamless until the result arrives.
      const previewTiming = { duration: DICE_ROLL_MS, easing: Easing.linear };
      rx.value = withRepeat(withTiming(rx.value + 2 * TURN, previewTiming), -1, false);
      ry.value = withRepeat(withTiming(ry.value - 2 * TURN, previewTiming), -1, false);
      rz.value = withRepeat(withTiming(rz.value + TURN, previewTiming), -1, false);
    } else {
      rx.value = withTiming(nextSpinRad(rx.value, target.x, extraTurnsX, dirX), spinTiming);
      ry.value = withTiming(nextSpinRad(ry.value, target.y, extraTurnsY, dirY), spinTiming);
      rz.value = withTiming(nextSpinRad(rz.value, 0, 0, dirZ), spinTiming);
    }

    // Toss arc keyframes matching Web DICE_HOP_TIMES [0, 0.36, 0.72, 0.88, 1]
    const t1 = duration * 0.36;
    const t2 = duration * 0.36;
    const t3 = duration * 0.16;
    const t4 = duration - t1 - t2 - t3;
    const easeOut = Easing.bezier(0, 0, 0.58, 1);
    const easeIn = Easing.bezier(0.42, 0, 1, 1);
    const easeInOut = Easing.bezier(0.42, 0, 0.58, 1);

    tossY.value = withSequence(
      withTiming(-15, { duration: t1, easing: easeOut }),
      withTiming(1.2, { duration: t2, easing: easeIn }),
      withTiming(-2.2, { duration: t3, easing: easeOut }),
      withTiming(0, { duration: t4, easing: easeInOut }),
    );
    tossX.value = withSequence(
      withTiming(sway, { duration: t1, easing: easeOut }),
      withTiming(-sway * 0.45, { duration: t2, easing: easeIn }),
      withTiming(0, { duration: t3, easing: easeOut }),
      withTiming(0, { duration: t4, easing: easeInOut }),
    );

    tossScale.value = withSequence(
      withTiming(1.16, { duration: t1, easing: easeOut }),
      withTiming(0.96, { duration: t2, easing: easeIn }),
      withTiming(1.02, { duration: t3, easing: easeOut }),
      withTiming(1, { duration: t4, easing: easeInOut }),
    );
    shadowScale.value = withSequence(
      withTiming(0.62, { duration: t1, easing: easeOut }),
      withTiming(1.08, { duration: t2, easing: easeIn }),
      withTiming(0.92, { duration: t3, easing: easeOut }),
      withTiming(1, { duration: t4, easing: easeInOut }),
    );
    shadowOpacity.value = withSequence(
      withTiming(0.14, { duration: t1, easing: easeOut }),
      withTiming(0.52, { duration: t2, easing: easeIn }),
      withTiming(0.38, { duration: t3, easing: easeOut }),
      withTiming(0.46, { duration: t4, easing: easeInOut }),
    );

    return celebrateAtLanding();
  }, [
    rollId,
    value,
    rolling,
    landingMs,
    reduced,
    target,
    rx,
    ry,
    rz,
    tossX,
    tossY,
    tossScale,
    shadowScale,
    shadowOpacity,
  ]);

  // Rotation matrix R = Rx(rx) * Ry(ry) * Rz(rz), rows are transformed cube axes e1, e2, e3
  const basis = useDerivedValue<Basis>(() => {
    const cx = Math.cos(rx.value),
      sx = Math.sin(rx.value);
    const cy = Math.cos(ry.value),
      sy = Math.sin(ry.value);
    const cz = Math.cos(rz.value),
      sz = Math.sin(rz.value);

    // Rz applied to local axes, then Ry, then Rx
    const r00 = cy * cz;
    const r01 = sx * sy * cz + cx * sz;
    const r02 = -cx * sy * cz + sx * sz;

    const r10 = -cy * sz;
    const r11 = -sx * sy * sz + cx * cz;
    const r12 = cx * sy * sz + sx * cz;

    const r20 = sy;
    const r21 = -sx * cy;
    const r22 = cx * cy;

    return [
      [r00, r01, r02],
      [r10, r11, r12],
      [r20, r21, r22],
    ];
  });

  const padSide = 30;
  const padTop = 46;
  const originX = padSide + size / 2;
  const originY = padTop + size / 2;
  const shadowY = padTop + size - 6;
  const shadowRadius = size / 2 - 3;

  const shadowTransform = useDerivedValue(() => [
    { translateX: originX },
    { translateY: shadowY },
    { scale: ready && !reduced ? 0.96 + 0.12 * readyPulse.value : shadowScale.value },
    { scaleY: 6 / shadowRadius },
  ]);
  const finalShadowOpacity = useDerivedValue(() =>
    ready ? (reduced ? 0.58 : 0.5 + 0.22 * readyPulse.value) : shadowOpacity.value,
  );
  const accentHex = COLOR_HEX[color] ?? '#111114';

  return (
    <Pressable
      accessibilityLabel={ready ? 'Roll dice' : rolling ? 'Rolling dice' : 'Dice showing ' + value}
      accessibilityRole="button"
      accessibilityState={{ disabled: !ready, busy: rolling }}
      hitSlop={compact ? COMPACT_DICE_SLOP : undefined}
      disabled={!ready}
      onPress={onPress}
      style={{ width: size, height: size, overflow: 'visible' }}
    >
      <Canvas
        style={{
          position: 'absolute',
          left: -padSide,
          top: -padTop,
          width: size + padSide * 2,
          height: size + padTop + 20,
        }}
        pointerEvents="none"
      >
        <Group transform={shadowTransform} opacity={finalShadowOpacity}>
          <Circle cx={0} cy={0} r={shadowRadius}>
            <RadialGradient
              c={vec(0, 0)}
              r={shadowRadius}
              colors={
                ready
                  ? ['rgba(17,17,20,0.72)', accentHex, 'rgba(17,17,20,0)']
                  : ['rgba(17,17,20,0.7)', 'rgba(17,17,20,0.24)', 'rgba(17,17,20,0)']
              }
              positions={ready ? [0, 0.55, 0.82] : [0, 0.52, 0.78]}
            />
          </Circle>
        </Group>
        {FACES.map((face) => (
          <Face
            key={face.num}
            face={face}
            basis={basis}
            half={half}
            originX={originX}
            originY={originY}
            tossX={tossX}
            tossY={tossY}
            tossScale={tossScale}
            sixHighlight={sixLanded}
          />
        ))}
      </Canvas>
    </Pressable>
  );
});
