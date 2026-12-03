import React, { memo, useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const DIE_SILHOUETTE_PATH =
  'M 46.2 21.0 Q 50 18.8 53.8 21.0 L 70.8 30.8 Q 73.6 32.5 73.6 35.8 L 73.6 58.2 Q 73.6 61.4 70.8 63.0 L 53.6 73.0 Q 50 75.0 46.4 73.0 L 29.2 63.0 Q 26.4 61.4 26.4 58.2 L 26.4 35.8 Q 26.4 32.5 29.2 30.8 Z';
const DIE_TOP_PATH =
  'M 46.6 21.2 Q 50 19.2 53.4 21.2 L 71.2 31.5 Q 73.6 33.0 71.2 34.6 L 52.8 45.4 Q 50 47.0 47.2 45.4 L 28.8 34.6 Q 26.4 33.0 28.8 31.5 Z';
const DIE_LEFT_PATH =
  'M 26.8 34.6 Q 26.8 33.4 28.8 34.6 L 48.2 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 47.8 73.2 L 29.2 62.4 Q 26.8 61.0 26.8 58.0 Z';
const DIE_RIGHT_PATH =
  'M 73.2 34.6 Q 73.2 33.4 71.2 34.6 L 51.8 46.0 Q 50 47.0 50 49.0 L 50 73.2 Q 50 74.4 52.2 73.2 L 70.8 62.4 Q 73.2 61.0 73.2 58.0 Z';
const DIE_RIDGE_PATH = 'M 28.6 34.4 L 47.8 45.7 Q 50 47.0 52.2 45.7 L 71.4 34.4';

function DieVector({ idPrefix }: { idPrefix: string }) {
  return (
    <g>
      <path d={DIE_SILHOUETTE_PATH} fill="#e5e8e0" />
      <path d={DIE_TOP_PATH} fill={`url(#${idPrefix}-dieTop)`} />
      <path d={DIE_LEFT_PATH} fill={`url(#${idPrefix}-dieLeft)`} />
      <path d={DIE_RIGHT_PATH} fill={`url(#${idPrefix}-dieRight)`} />
      <path
        d={DIE_RIDGE_PATH}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.92}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <line
        x1={50}
        y1={47.2}
        x2={50}
        y2={72.6}
        stroke="#ffffff"
        strokeOpacity={0.42}
        strokeWidth={1.2}
        strokeLinecap="round"
      />
      {/* Top face pips (4) */}
      <ellipse cx={50} cy={26.6} rx={3.4} ry={2.0} fill="#101e12" />
      <ellipse cx={39.2} cy={33.2} rx={3.4} ry={2.0} fill="#101e12" />
      <ellipse cx={60.8} cy={33.2} rx={3.4} ry={2.0} fill="#101e12" />
      <ellipse cx={50} cy={39.8} rx={3.4} ry={2.0} fill="#101e12" />
      {/* Left face pips (5) */}
      <ellipse cx={32.8} cy={43.8} rx={2.2} ry={3.1} transform="rotate(-24 32.8 43.8)" fill="#122114" />
      <ellipse cx={43.8} cy={50.2} rx={2.2} ry={3.1} transform="rotate(-24 43.8 50.2)" fill="#122114" />
      <ellipse cx={38.3} cy={53.6} rx={2.2} ry={3.1} transform="rotate(-24 38.3 53.6)" fill="#122114" />
      <ellipse cx={32.8} cy={57.0} rx={2.2} ry={3.1} transform="rotate(-24 32.8 57.0)" fill="#122114" />
      <ellipse cx={43.8} cy={63.4} rx={2.2} ry={3.1} transform="rotate(-24 43.8 63.4)" fill="#122114" />
      {/* Right face pips (2) */}
      <ellipse cx={66.4} cy={46.2} rx={2.4} ry={3.4} transform="rotate(24 66.4 46.2)" fill="#101c12" />
      <ellipse cx={57.2} cy={61.2} rx={2.4} ry={3.4} transform="rotate(24 57.2 61.2)" fill="#101c12" />
    </g>
  );
}

/**
 * CanvasKit-independent SVG Dicey brand logo for Expo Web.
 */
export const BrandBadgeArt = memo(function BrandBadgeArt({ size = 44 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <View style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`${uid}-sqBg`} gradientUnits="userSpaceOnUse" x1="8" y1="6" x2="92" y2="94">
            <stop offset="0%" stopColor="#17491e" />
            <stop offset="50%" stopColor="#0b2a10" />
            <stop offset="100%" stopColor="#041307" />
          </linearGradient>
          <radialGradient id={`${uid}-sqGlow`} gradientUnits="userSpaceOnUse" cx="50" cy="50" r="46">
            <stop offset="0%" stopColor="#7be838" stopOpacity={0.24} />
            <stop offset="55%" stopColor="#1f6d26" stopOpacity={0.1} />
            <stop offset="100%" stopColor="#041307" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={`${uid}-ringBack`} gradientUnits="userSpaceOnUse" x1="12" y1="54" x2="88" y2="38">
            <stop offset="0%" stopColor="#3fa32d" stopOpacity={0.15} />
            <stop offset="45%" stopColor="#69c734" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#b8f03e" stopOpacity={0.95} />
          </linearGradient>
          <linearGradient id={`${uid}-ringFront`} gradientUnits="userSpaceOnUse" x1="14" y1="74" x2="88" y2="42">
            <stop offset="0%" stopColor="#76d62e" />
            <stop offset="32%" stopColor="#e9ff76" />
            <stop offset="62%" stopColor="#fcff9e" />
            <stop offset="86%" stopColor="#c3f444" />
            <stop offset="100%" stopColor="#58b92e" />
          </linearGradient>
          <linearGradient id={`${uid}-dieTop`} gradientUnits="userSpaceOnUse" x1="28" y1="22" x2="72" y2="46">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#f4f6f0" />
            <stop offset="100%" stopColor="#e6eae0" />
          </linearGradient>
          <linearGradient id={`${uid}-dieLeft`} gradientUnits="userSpaceOnUse" x1="27" y1="34" x2="50" y2="73">
            <stop offset="0%" stopColor="#e4e7df" />
            <stop offset="100%" stopColor="#c8cdc0" />
          </linearGradient>
          <linearGradient id={`${uid}-dieRight`} gradientUnits="userSpaceOnUse" x1="50" y1="46" x2="74" y2="68">
            <stop offset="0%" stopColor="#c6cbc0" />
            <stop offset="100%" stopColor="#a5aca0" />
          </linearGradient>
          <linearGradient id={`${uid}-sparkle`} gradientUnits="userSpaceOnUse" x1="0" y1="-8" x2="0" y2="8">
            <stop offset="0%" stopColor="#feffaa" />
            <stop offset="100%" stopColor="#c4f442" />
          </linearGradient>
        </defs>

        <rect x={2} y={2} width={96} height={96} rx={24} fill={`url(#${uid}-sqBg)`} />
        <rect x={2} y={2} width={96} height={96} rx={24} fill={`url(#${uid}-sqGlow)`} />
        <rect
          x={2.8}
          y={2.8}
          width={94.4}
          height={94.4}
          rx={23.2}
          fill="none"
          stroke="#b8f03e"
          strokeOpacity={0.18}
          strokeWidth={1.2}
        />

        <g transform="translate(50,55) rotate(-24)">
          <path
            d="M -39 0 A 39 14.5 0 0 1 39 0"
            fill="none"
            stroke={`url(#${uid}-ringBack)`}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        </g>

        <ellipse cx={50} cy={72.5} rx={21} ry={6.2} fill="#031106" fillOpacity={0.48} />

        <DieVector idPrefix={uid} />

        <g transform="translate(50,55) rotate(-24)">
          <path d="M -39 0 A 39 14.5 0 0 0 39 0 A 39 19.6 0 0 1 -39 0 Z" fill={`url(#${uid}-ringFront)`} />
          <path
            d="M -27 11.8 Q 0 20.6 29 10.6"
            fill="none"
            stroke="#ffffc8"
            strokeOpacity={0.92}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </g>

        <g transform="translate(81,23)">
          <path
            d="M 0 -7 Q 0.8 -0.8 7 0 Q 0.8 0.8 0 7 Q -0.8 0.8 -7 0 Q -0.8 -0.8 0 -7 Z"
            fill={`url(#${uid}-sparkle)`}
          />
        </g>
        <g transform="translate(79,71)">
          <path
            d="M 0 -3 Q 0.35 -0.35 3 0 Q 0.35 0.35 0 3 Q -0.35 0.35 -3 0 Q -0.35 -0.35 0 -3 Z"
            fill="#ecff84"
            fillOpacity={0.9}
          />
        </g>
      </svg>
    </View>
  );
});

/**
 * CanvasKit-independent floating 3D die + glowing lime orbital ring for Expo Web.
 * Animates via transform-only Reanimated style and pauses when unfocused or reduced-motion.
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
  const uid = useId().replace(/:/g, '');
  const floatWave = useSharedValue(0);

  useEffect(() => {
    if (reduced || !active) {
      cancelAnimation(floatWave);
      return;
    }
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
    return () => cancelAnimation(floatWave);
  }, [active, reduced, floatWave]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: 2.4 - 5.2 * floatWave.value },
      { rotate: `${-2.2 + 4.4 * floatWave.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, animStyle]}>
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`${uid}-ringBack`} gradientUnits="userSpaceOnUse" x1="-41" y1="0" x2="41" y2="0">
            <stop offset="0%" stopColor="rgba(78, 180, 48, 0.22)" />
            <stop offset="50%" stopColor="rgba(130, 224, 54, 0.55)" />
            <stop offset="100%" stopColor="rgba(196, 248, 72, 0.96)" />
          </linearGradient>
          <linearGradient id={`${uid}-ringFront`} gradientUnits="userSpaceOnUse" x1="-41" y1="4" x2="41" y2="4">
            <stop offset="0%" stopColor="#6bd22c" />
            <stop offset="30%" stopColor="#e6ff6e" />
            <stop offset="55%" stopColor="#feffad" />
            <stop offset="80%" stopColor="#c5f546" />
            <stop offset="100%" stopColor="#56b82c" />
          </linearGradient>
          <linearGradient id={`${uid}-dieTop`} gradientUnits="userSpaceOnUse" x1="28" y1="22" x2="72" y2="46">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#f4f6f0" />
            <stop offset="100%" stopColor="#e5eae0" />
          </linearGradient>
          <linearGradient id={`${uid}-dieLeft`} gradientUnits="userSpaceOnUse" x1="27" y1="34" x2="50" y2="73">
            <stop offset="0%" stopColor="#e6e9e1" />
            <stop offset="100%" stopColor="#c7ccc0" />
          </linearGradient>
          <linearGradient id={`${uid}-dieRight`} gradientUnits="userSpaceOnUse" x1="50" y1="46" x2="74" y2="68">
            <stop offset="0%" stopColor="#c5cabf" />
            <stop offset="100%" stopColor="#a2aaa0" />
          </linearGradient>
          <radialGradient id={`${uid}-sparkle`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="7">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#fbff9c" />
            <stop offset="100%" stopColor="#bcf23e" />
          </radialGradient>
        </defs>

        <g transform="translate(50,56) rotate(-25)">
          <path
            d="M -41 0 A 41 15 0 0 1 41 0"
            fill="none"
            stroke={`url(#${uid}-ringBack)`}
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        </g>

        <DieVector idPrefix={uid} />

        <g transform="translate(50,56) rotate(-25)">
          <path
            d="M -41 0 A 41 15 0 0 0 41 0"
            fill="none"
            stroke="rgba(214, 255, 92, 0.34)"
            strokeWidth={8}
            strokeLinecap="round"
          />
          <path
            d="M -41 0 A 41 15 0 0 0 41 0 A 41 18.6 0 0 1 -41 0 Z"
            fill={`url(#${uid}-ringFront)`}
          />
          <path
            d="M -29 10.8 Q 0 19.6 31 9.8"
            fill="none"
            stroke="rgba(254, 255, 200, 0.9)"
            strokeWidth={1.7}
            strokeLinecap="round"
          />
        </g>

        <circle cx={68} cy={62} r={5.5} fill="rgba(220, 255, 102, 0.38)" />
        <circle cx={68} cy={62} r={2.8} fill="#ffffff" />

        <g transform="translate(84,20)">
          <path
            d="M 0 -7.2 Q 0.9 -0.9 7.2 0 Q 0.9 0.9 0 7.2 Q -0.9 0.9 -7.2 0 Q -0.9 -0.9 0 -7.2 Z"
            fill={`url(#${uid}-sparkle)`}
          />
        </g>
        <g transform="translate(82,74)">
          <path
            d="M 0 -3.2 Q 0.4 -0.4 3.2 0 Q 0.4 0.4 0 3.2 Q -0.4 0.4 -3.2 0 Q -0.4 -0.4 0 -3.2 Z"
            fill="#f2ff8e"
          />
        </g>
      </svg>
    </Animated.View>
  );
});
