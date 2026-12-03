import React, { memo, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import {
  BlurMask,
  Canvas,
  Circle,
  Group,
  ImageSVG,
  LinearGradient,
  Oval,
  Path,
  RadialGradient,
  Skia,
  vec,
  type SkSVG,
} from '@shopify/react-native-skia';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/**
 * Ultra-lightweight pure-vector Dicey emblem (100x100 viewBox):
 * Deep forest squircle, isometric glossy 3D white die (4/5/2 pips),
 * glowing lime-yellow 3D orbital ring, and 4-point sparkles.
 */
export const DICEY_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="sqBg" gradientUnits="userSpaceOnUse" x1="8" y1="6" x2="92" y2="94">
      <stop offset="0%" stop-color="#17491e"/>
      <stop offset="50%" stop-color="#0b2a10"/>
      <stop offset="100%" stop-color="#041307"/>
    </linearGradient>
    <radialGradient id="sqGlow" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="46">
      <stop offset="0%" stop-color="#7be838" stop-opacity="0.24"/>
      <stop offset="55%" stop-color="#1f6d26" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#041307" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ringBack" gradientUnits="userSpaceOnUse" x1="12" y1="54" x2="88" y2="38">
      <stop offset="0%" stop-color="#3fa32d" stop-opacity="0.15"/>
      <stop offset="45%" stop-color="#69c734" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#b8f03e" stop-opacity="0.95"/>
    </linearGradient>
    <linearGradient id="ringFront" gradientUnits="userSpaceOnUse" x1="14" y1="74" x2="88" y2="42">
      <stop offset="0%" stop-color="#76d62e"/>
      <stop offset="32%" stop-color="#e9ff76"/>
      <stop offset="62%" stop-color="#fcff9e"/>
      <stop offset="86%" stop-color="#c3f444"/>
      <stop offset="100%" stop-color="#58b92e"/>
    </linearGradient>
    <linearGradient id="dieTop" gradientUnits="userSpaceOnUse" x1="28" y1="22" x2="72" y2="46">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="70%" stop-color="#f4f6f0"/>
      <stop offset="100%" stop-color="#e6eae0"/>
    </linearGradient>
    <linearGradient id="dieLeft" gradientUnits="userSpaceOnUse" x1="27" y1="34" x2="50" y2="73">
      <stop offset="0%" stop-color="#e4e7df"/>
      <stop offset="100%" stop-color="#c8cdc0"/>
    </linearGradient>
    <linearGradient id="dieRight" gradientUnits="userSpaceOnUse" x1="50" y1="46" x2="74" y2="68">
      <stop offset="0%" stop-color="#c6cbc0"/>
      <stop offset="100%" stop-color="#a5aca0"/>
    </linearGradient>
    <linearGradient id="sparkleFill" gradientUnits="userSpaceOnUse" x1="0" y1="-8" x2="0" y2="8">
      <stop offset="0%" stop-color="#feffaa"/>
      <stop offset="100%" stop-color="#c4f442"/>
    </linearGradient>
  </defs>

  <!-- Forest squircle background -->
  <rect x="2" y="2" width="96" height="96" rx="24" fill="url(#sqBg)"/>
  <rect x="2" y="2" width="96" height="96" rx="24" fill="url(#sqGlow)"/>
  <rect x="2.8" y="2.8" width="94.4" height="94.4" rx="23.2" fill="none" stroke="#b8f03e" stroke-opacity="0.18" stroke-width="1.2"/>

  <!-- Back arc of tilted 3D orbital ring -->
  <g transform="translate(50,55) rotate(-24)">
    <path d="M -39 0 A 39 14.5 0 0 1 39 0" fill="none" stroke="url(#ringBack)" stroke-width="2.8" stroke-linecap="round"/>
  </g>

  <!-- Soft contact shadow beneath die -->
  <ellipse cx="50" cy="72.5" rx="21" ry="6.2" fill="#031106" fill-opacity="0.48"/>

  <!-- Isometric 3D rounded white die -->
  <g>
    <!-- Solid unified silhouette base so face seams never bleed background -->
    <path d="M 46.2 21.0 Q 50 18.8 53.8 21.0 L 70.8 30.8 Q 73.6 32.5 73.6 35.8 L 73.6 58.2 Q 73.6 61.4 70.8 63.0 L 53.6 73.0 Q 50 75.0 46.4 73.0 L 29.2 63.0 Q 26.4 61.4 26.4 58.2 L 26.4 35.8 Q 26.4 32.5 29.2 30.8 Z" fill="#e5e8e0"/>
    <!-- Top face -->
    <path d="M 46.6 21.2 Q 50 19.2 53.4 21.2 L 71.2 31.5 Q 73.6 33.0 71.2 34.6 L 52.8 45.4 Q 50 47.0 47.2 45.4 L 28.8 34.6 Q 26.4 33.0 28.8 31.5 Z" fill="url(#dieTop)"/>
    <!-- Left face -->
    <path d="M 26.8 34.6 Q 26.8 33.4 28.8 34.6 L 48.2 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 47.8 73.2 L 29.2 62.4 Q 26.8 61.0 26.8 58.0 Z" fill="url(#dieLeft)"/>
    <!-- Right face -->
    <path d="M 73.2 34.6 Q 73.2 33.4 71.2 34.6 L 51.8 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 52.2 73.2 L 70.8 62.4 Q 73.2 61.0 73.2 58.0 Z" fill="url(#dieRight)"/>
    <!-- Smooth glossy ridge highlights -->
    <path d="M 28.6 34.4 L 47.8 45.7 Q 50 47.0 52.2 45.7 L 71.4 34.4" fill="none" stroke="#ffffff" stroke-opacity="0.92" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="50" y1="47.2" x2="50" y2="72.6" stroke="#ffffff" stroke-opacity="0.42" stroke-width="1.2" stroke-linecap="round"/>

    <!-- Top face pips (4) -->
    <ellipse cx="50" cy="26.6" rx="3.4" ry="2.0" fill="#101e12"/>
    <ellipse cx="39.2" cy="33.2" rx="3.4" ry="2.0" fill="#101e12"/>
    <ellipse cx="60.8" cy="33.2" rx="3.4" ry="2.0" fill="#101e12"/>
    <ellipse cx="50" cy="39.8" rx="3.4" ry="2.0" fill="#101e12"/>

    <!-- Left face pips (5) -->
    <ellipse cx="32.8" cy="43.8" rx="2.2" ry="3.1" transform="rotate(-24 32.8 43.8)" fill="#122114"/>
    <ellipse cx="43.8" cy="50.2" rx="2.2" ry="3.1" transform="rotate(-24 43.8 50.2)" fill="#122114"/>
    <ellipse cx="38.3" cy="53.6" rx="2.2" ry="3.1" transform="rotate(-24 38.3 53.6)" fill="#122114"/>
    <ellipse cx="32.8" cy="57.0" rx="2.2" ry="3.1" transform="rotate(-24 32.8 57.0)" fill="#122114"/>
    <ellipse cx="43.8" cy="63.4" rx="2.2" ry="3.1" transform="rotate(-24 43.8 63.4)" fill="#122114"/>

    <!-- Right face pips (2) -->
    <ellipse cx="66.4" cy="46.2" rx="2.4" ry="3.4" transform="rotate(24 66.4 46.2)" fill="#101c12"/>
    <ellipse cx="57.2" cy="61.2" rx="2.4" ry="3.4" transform="rotate(24 57.2 61.2)" fill="#101c12"/>
  </g>

  <!-- Front glowing orbital ribbon -->
  <g transform="translate(50,55) rotate(-24)">
    <!-- Tapered luminous crescent -->
    <path d="M -39 0 A 39 14.5 0 0 0 39 0 A 39 19.6 0 0 1 -39 0 Z" fill="url(#ringFront)"/>
    <!-- Crisp hot specular core -->
    <path d="M -27 11.8 Q 0 20.6 29 10.6" fill="none" stroke="#ffffc8" stroke-opacity="0.92" stroke-width="1.8" stroke-linecap="round"/>
  </g>

  <!-- 4-pointed golden-lime sparkles -->
  <g transform="translate(81,23)">
    <path d="M 0 -7 Q 0.8 -0.8 7 0 Q 0.8 0.8 0 7 Q -0.8 0.8 -7 0 Q -0.8 -0.8 0 -7 Z" fill="url(#sparkleFill)"/>
  </g>
  <g transform="translate(79,71)">
    <path d="M 0 -3 Q 0.35 -0.35 3 0 Q 0.35 0.35 0 3 Q -0.35 0.35 -3 0 Q -0.35 -0.35 0 -3 Z" fill="#ecff84" fill-opacity="0.9"/>
  </g>
</svg>`;

let cachedLogoSvg: SkSVG | null = null;

function getLogoSvg(): SkSVG | null {
  if (!cachedLogoSvg) {
    cachedLogoSvg = Skia.SVG.MakeFromString(DICEY_LOGO_SVG);
  }
  return cachedLogoSvg;
}

/**
 * Lightweight pure Skia vector Dicey brand logo for the Home header.
 */
export const BrandBadgeArt = memo(function BrandBadgeArt({ size = 44 }: { size?: number }) {
  const svg = useMemo(() => getLogoSvg(), []);
  if (!svg) return <View style={{ width: size, height: size }} />;
  const scale = size / 100;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale }]}>
        <ImageSVG svg={svg} x={0} y={0} width={100} height={100} />
      </Group>
    </Canvas>
  );
});

const DIE_SILHOUETTE_PATH =
  'M 46.2 21.0 Q 50 18.8 53.8 21.0 L 70.8 30.8 Q 73.6 32.5 73.6 35.8 L 73.6 58.2 Q 73.6 61.4 70.8 63.0 L 53.6 73.0 Q 50 75.0 46.4 73.0 L 29.2 63.0 Q 26.4 61.4 26.4 58.2 L 26.4 35.8 Q 26.4 32.5 29.2 30.8 Z';
const DIE_TOP_PATH =
  'M 46.6 21.2 Q 50 19.2 53.4 21.2 L 71.2 31.5 Q 73.6 33.0 71.2 34.6 L 52.8 45.4 Q 50 47.0 47.2 45.4 L 28.8 34.6 Q 26.4 33.0 28.8 31.5 Z';
const DIE_LEFT_PATH =
  'M 26.8 34.6 Q 26.8 33.4 28.8 34.6 L 48.2 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 47.8 73.2 L 29.2 62.4 Q 26.8 61.0 26.8 58.0 Z';
const DIE_RIGHT_PATH =
  'M 73.2 34.6 Q 73.2 33.4 71.2 34.6 L 51.8 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 52.2 73.2 L 70.8 62.4 Q 73.2 61.0 73.2 58.0 Z';
const DIE_RIDGE_PATH = 'M 28.6 34.4 L 47.8 45.7 Q 50 47.0 52.2 45.7 L 71.4 34.4';
const RING_BACK_PATH = 'M -41 0 A 41 15 0 0 1 41 0';
const RING_FRONT_GLOW_PATH = 'M -41 0 A 41 15 0 0 0 41 0';
const RING_FRONT_RIBBON_PATH = 'M -41 0 A 41 15 0 0 0 41 0 A 41 18.6 0 0 1 -41 0 Z';
const RING_FRONT_SPECULAR_PATH = 'M -29 10.8 Q 0 19.6 31 9.8';
const SPARKLE_LARGE_PATH =
  'M 0 -7.2 Q 0.9 -0.9 7.2 0 Q 0.9 0.9 0 7.2 Q -0.9 0.9 -7.2 0 Q -0.9 -0.9 0 -7.2 Z';
const SPARKLE_SMALL_PATH =
  'M 0 -3.2 Q 0.4 -0.4 3.2 0 Q 0.4 0.4 0 3.2 Q -0.4 0.4 -3.2 0 Q -0.4 -0.4 0 -3.2 Z';

const ORBIT_RX = 41;
const ORBIT_RY = 15.6;
const RING_TILT_RAD = (-25 * Math.PI) / 180;
const COS_TILT = Math.cos(RING_TILT_RAD);
const SIN_TILT = Math.sin(RING_TILT_RAD);

/**
 * Premium Play Online 3D isometric die with a live orbiting lime-yellow energy ring,
 * traveling luminous comet orb passing behind and in front of the die, and twinkling sparkles.
 * Runs 100% on the UI thread via Reanimated + Skia and pauses automatically when unfocused.
 */
export const AnimatedOnlineDieArt = memo(function AnimatedOnlineDieArt({
  size = 96,
  active = true,
  reduced = false,
}: {
  size?: number;
  active?: boolean;
  reduced?: boolean;
}) {
  const orbit = useSharedValue(0.22);
  const floatWave = useSharedValue(0);

  useEffect(() => {
    if (reduced || !active) {
      cancelAnimation(orbit);
      cancelAnimation(floatWave);
      return;
    }
    orbit.set(
      withRepeat(
        withTiming(orbit.value + 1, {
          duration: 2800,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
    floatWave.set(
      withRepeat(
        withTiming(1, {
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      ),
    );
    return () => {
      cancelAnimation(orbit);
      cancelAnimation(floatWave);
    };
  }, [active, reduced, orbit, floatWave]);

  const scale = size / 100;

  // Gentle die levitation & subtle 3D rock
  const dieTransform = useDerivedValue(() => {
    const dy = 2.4 - 5.2 * floatWave.value;
    const rock = (-2.2 + 4.4 * floatWave.value) * (Math.PI / 180);
    return [{ translateY: dy }, { rotate: rock }];
  });

  // Ring subtly breathes & tilts opposite to the die for 3D parallax
  const ringTransform = useDerivedValue(() => {
    const tilt = (-25 + (floatWave.value - 0.5) * 4.5) * (Math.PI / 180);
    const dy = (floatWave.value - 0.5) * 1.8;
    return [{ translateX: 50 }, { translateY: 56 + dy }, { rotate: tilt }];
  });

  // Orbiting comet head position along the tilted 3D ellipse
  const orbX = useDerivedValue(() => {
    const a = (orbit.value % 1) * Math.PI * 2;
    const lx = Math.cos(a) * ORBIT_RX;
    const ly = Math.sin(a) * ORBIT_RY;
    return 50 + lx * COS_TILT - ly * SIN_TILT;
  });

  const orbY = useDerivedValue(() => {
    const a = (orbit.value % 1) * Math.PI * 2;
    const lx = Math.cos(a) * ORBIT_RX;
    const ly = Math.sin(a) * ORBIT_RY;
    return 56 + lx * SIN_TILT + ly * COS_TILT;
  });

  // Trailing glow particle slightly behind the comet head
  const trailX = useDerivedValue(() => {
    const a = ((orbit.value - 0.055) % 1) * Math.PI * 2;
    const lx = Math.cos(a) * ORBIT_RX;
    const ly = Math.sin(a) * ORBIT_RY;
    return 50 + lx * COS_TILT - ly * SIN_TILT;
  });

  const trailY = useDerivedValue(() => {
    const a = ((orbit.value - 0.055) % 1) * Math.PI * 2;
    const lx = Math.cos(a) * ORBIT_RX;
    const ly = Math.sin(a) * ORBIT_RY;
    return 56 + lx * SIN_TILT + ly * COS_TILT;
  });

  // Depth-sorting: sin(a) < 0 is BEHIND die, sin(a) >= 0 is IN FRONT of die
  const backOrbOpacity = useDerivedValue(() => {
    const s = Math.sin((orbit.value % 1) * Math.PI * 2);
    return s < 0 ? 0.85 : 0;
  });

  const frontOrbOpacity = useDerivedValue(() => {
    const s = Math.sin((orbit.value % 1) * Math.PI * 2);
    return s >= 0 ? 1 : 0;
  });

  const sparkleLargeTransform = useDerivedValue(() => {
    const pulse = 0.84 + 0.24 * floatWave.value;
    return [{ translateX: 84 }, { translateY: 20 }, { scale: pulse }];
  });

  const sparkleSmallTransform = useDerivedValue(() => {
    const pulse = 1.08 - 0.28 * floatWave.value;
    return [{ translateX: 82 }, { translateY: 74 }, { scale: pulse }];
  });

  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale }]}>
        {/* LAYER 1: Back half of tilted 3D ring + back-side orbiting comet */}
        <Group transform={ringTransform}>
          <Path path={RING_BACK_PATH} style="stroke" strokeWidth={3.4} strokeCap="round">
            <LinearGradient
              start={vec(-41, 0)}
              end={vec(41, 0)}
              colors={['rgba(78, 180, 48, 0.22)', 'rgba(130, 224, 54, 0.55)', 'rgba(196, 248, 72, 0.96)']}
            />
          </Path>
        </Group>

        <Group opacity={backOrbOpacity}>
          <Circle cx={orbX} cy={orbY} r={5.2} color="#c9ff5c" opacity={0.45}>
            <BlurMask blur={4} style="normal" />
          </Circle>
          <Circle cx={orbX} cy={orbY} r={2.4} color="#f8ffab" />
        </Group>

        {/* LAYER 2: Levitating 3D Isometric White Die (4 / 5 / 2 pips) */}
        <Group origin={vec(50, 48)} transform={dieTransform}>
          {/* Solid unified silhouette so face seams never bleed */}
          <Path path={DIE_SILHOUETTE_PATH} color="#e5e8e0" />
          {/* Top face */}
          <Path path={DIE_TOP_PATH}>
            <LinearGradient
              start={vec(28, 22)}
              end={vec(72, 46)}
              colors={['#ffffff', '#f4f6f0', '#e5eae0']}
            />
          </Path>
          {/* Left face */}
          <Path path={DIE_LEFT_PATH}>
            <LinearGradient
              start={vec(27, 34)}
              end={vec(50, 73)}
              colors={['#e6e9e1', '#c7ccc0']}
            />
          </Path>
          {/* Right face */}
          <Path path={DIE_RIGHT_PATH}>
            <LinearGradient
              start={vec(50, 46)}
              end={vec(74, 68)}
              colors={['#c5cabf', '#a2aaa0']}
            />
          </Path>
          {/* Specular ridge */}
          <Path
            path={DIE_RIDGE_PATH}
            style="stroke"
            strokeWidth={1.5}
            strokeCap="round"
            color="rgba(255, 255, 255, 0.92)"
          />

          {/* Top pips (4) */}
          <Oval x={46.6} y={24.6} width={6.8} height={4.0} color="#101e12" />
          <Oval x={35.8} y={31.2} width={6.8} height={4.0} color="#101e12" />
          <Oval x={57.4} y={31.2} width={6.8} height={4.0} color="#101e12" />
          <Oval x={46.6} y={37.8} width={6.8} height={4.0} color="#101e12" />

          {/* Left pips (5) */}
          <Group origin={vec(32.8, 43.8)} transform={[{ rotate: -0.42 }]}>
            <Oval x={30.6} y={40.7} width={4.4} height={6.2} color="#122114" />
          </Group>
          <Group origin={vec(43.8, 50.2)} transform={[{ rotate: -0.42 }]}>
            <Oval x={41.6} y={47.1} width={4.4} height={6.2} color="#122114" />
          </Group>
          <Group origin={vec(38.3, 53.6)} transform={[{ rotate: -0.42 }]}>
            <Oval x={36.1} y={50.5} width={4.4} height={6.2} color="#122114" />
          </Group>
          <Group origin={vec(32.8, 57.0)} transform={[{ rotate: -0.42 }]}>
            <Oval x={30.6} y={53.9} width={4.4} height={6.2} color="#122114" />
          </Group>
          <Group origin={vec(43.8, 63.4)} transform={[{ rotate: -0.42 }]}>
            <Oval x={41.6} y={60.3} width={4.4} height={6.2} color="#122114" />
          </Group>

          {/* Right pips (2) */}
          <Group origin={vec(66.4, 46.2)} transform={[{ rotate: 0.42 }]}>
            <Oval x={64.0} y={42.8} width={4.8} height={6.8} color="#101c12" />
          </Group>
          <Group origin={vec(57.2, 61.2)} transform={[{ rotate: 0.42 }]}>
            <Oval x={54.8} y={57.8} width={4.8} height={6.8} color="#101c12" />
          </Group>
        </Group>

        {/* LAYER 3: Front glowing orbital ribbon + front-side orbiting comet + sparkles */}
        <Group transform={ringTransform}>
          {/* Soft neon bloom */}
          <Path
            path={RING_FRONT_GLOW_PATH}
            style="stroke"
            strokeWidth={9}
            strokeCap="round"
            color="rgba(214, 255, 92, 0.36)"
          >
            <BlurMask blur={4} style="normal" />
          </Path>
          {/* Tapered glowing lime-yellow crescent */}
          <Path path={RING_FRONT_RIBBON_PATH}>
            <LinearGradient
              start={vec(-41, 4)}
              end={vec(41, 4)}
              colors={['#6bd22c', '#e6ff6e', '#feffad', '#c5f546', '#56b82c']}
            />
          </Path>
          {/* Crisp hot specular highlight */}
          <Path
            path={RING_FRONT_SPECULAR_PATH}
            style="stroke"
            strokeWidth={1.7}
            strokeCap="round"
            color="rgba(254, 255, 200, 0.9)"
          />
        </Group>

        {/* Orbiting comet orb in front of the die */}
        <Group opacity={frontOrbOpacity}>
          <Circle cx={trailX} cy={trailY} r={4.2} color="#d4ff64" opacity={0.45}>
            <BlurMask blur={3.5} style="normal" />
          </Circle>
          <Circle cx={orbX} cy={orbY} r={7.5} color="#dcff66" opacity={0.55}>
            <BlurMask blur={5.5} style="normal" />
          </Circle>
          <Circle cx={orbX} cy={orbY} r={3.2} color="#ffffff" />
        </Group>

        {/* Twinkling 4-pointed golden-lime sparkles */}
        <Group transform={sparkleLargeTransform}>
          <Path path={SPARKLE_LARGE_PATH}>
            <RadialGradient c={vec(0, 0)} r={7} colors={['#ffffff', '#fbff9c', '#bcf23e']} />
          </Path>
        </Group>
        <Group transform={sparkleSmallTransform}>
          <Path path={SPARKLE_SMALL_PATH} color="#f2ff8e" />
        </Group>
      </Group>
    </Canvas>
  );
});
