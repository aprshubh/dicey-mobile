import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Canvas,
  Circle,
  Group,
  ImageSVG,
  Line,
  LinearGradient,
  Oval,
  Path,
  RadialGradient,
  RoundedRect,
  Skia,
  vec,
  type SkSVG,
} from '@shopify/react-native-skia';

const BRAND_BADGE_SVG_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
  <defs>
    <linearGradient id="bgGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="88" y2="88">
      <stop offset="0%" stop-color="#1d5b0d"/>
      <stop offset="55%" stop-color="#2c7615"/>
      <stop offset="100%" stop-color="#143c08"/>
    </linearGradient>
    <linearGradient id="dieFace" gradientUnits="userSpaceOnUse" x1="-22" y1="-22" x2="22" y2="22">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="65%" stop-color="#f6f3e8"/>
      <stop offset="100%" stop-color="#e3dcc6"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="80" height="80" rx="22" fill="url(#bgGrad)"/>
  <rect x="5.5" y="5.5" width="77" height="77" rx="20.5" fill="none" stroke="#9be024" stroke-width="4.5"/>
  <g transform="translate(44,44) rotate(-8)">
    <rect x="-22" y="-19" width="44" height="44" rx="11" fill="#0d2b05" fill-opacity="0.34"/>
    <rect x="-22" y="-22" width="44" height="44" rx="11" fill="url(#dieFace)" stroke="#ffffff" stroke-width="1.5"/>
    <circle cx="-10.5" cy="-10.5" r="4.2" fill="#1e560e"/>
    <circle cx="10.5" cy="-10.5" r="4.2" fill="#1e560e"/>
    <circle cx="0" cy="0" r="4.4" fill="#2e7e14"/>
    <circle cx="-10.5" cy="10.5" r="4.2" fill="#1e560e"/>
    <circle cx="10.5" cy="10.5" r="4.2" fill="#1e560e"/>
  </g>
</svg>`;

const FLOATING_DIE_SVG_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="dieBody" gradientUnits="userSpaceOnUse" x1="-36" y1="-36" x2="36" y2="36">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#f7f4ea"/>
      <stop offset="100%" stop-color="#dfd7c0"/>
    </linearGradient>
    <linearGradient id="dieEdge" gradientUnits="userSpaceOnUse" x1="-36" y1="-32" x2="36" y2="40">
      <stop offset="0%" stop-color="#e5dec9"/>
      <stop offset="100%" stop-color="#bfb496"/>
    </linearGradient>
  </defs>
  <g transform="translate(60,58) rotate(11)">
    <rect x="-35" y="-29" width="70" height="70" rx="17" fill="#0b2806" fill-opacity="0.26"/>
    <rect x="-36" y="-32" width="72" height="72" rx="18" fill="url(#dieEdge)"/>
    <rect x="-36" y="-36" width="72" height="72" rx="18" fill="url(#dieBody)" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="-16.5" cy="-16.5" r="6.2" fill="#1c4f0e"/>
    <circle cx="16.5" cy="-16.5" r="6.2" fill="#1c4f0e"/>
    <circle cx="0" cy="0" r="6.5" fill="#2e8214"/>
    <circle cx="-16.5" cy="16.5" r="6.2" fill="#1c4f0e"/>
    <circle cx="16.5" cy="16.5" r="6.2" fill="#1c4f0e"/>
  </g>
</svg>`;

let cachedBrandBadgeSvg: SkSVG | null = null;
let cachedFloatingDieSvg: SkSVG | null = null;

function getBrandBadgeSvg(): SkSVG | null {
  if (!cachedBrandBadgeSvg) {
    cachedBrandBadgeSvg = Skia.SVG.MakeFromString(BRAND_BADGE_SVG_MARKUP);
  }
  return cachedBrandBadgeSvg;
}

function getFloatingDieSvg(): SkSVG | null {
  if (!cachedFloatingDieSvg) {
    cachedFloatingDieSvg = Skia.SVG.MakeFromString(FLOATING_DIE_SVG_MARKUP);
  }
  return cachedFloatingDieSvg;
}

type PawnColor = 'red' | 'blue' | 'green' | 'yellow';

const PAWN_PALETTE: Record<
  PawnColor,
  { light: string; mid: string; dark: string; rim: string; headHi: string }
> = {
  red: {
    light: '#ff5f52',
    mid: '#e0231b',
    dark: '#8d0e0a',
    rim: '#ff968a',
    headHi: '#ffb3a8',
  },
  blue: {
    light: '#4da8ff',
    mid: '#1570e6',
    dark: '#093c8a',
    rim: '#92ccff',
    headHi: '#b5dcff',
  },
  green: {
    light: '#7be02c',
    mid: '#3ea411',
    dark: '#195a06',
    rim: '#b8f478',
    headHi: '#d4fa9e',
  },
  yellow: {
    light: '#ffe459',
    mid: '#f2b10c',
    dark: '#9e6200',
    rim: '#fff09c',
    headHi: '#fff6be',
  },
};

/**
 * Glossy 3D Ludo pawn drawn purely with Skia vector primitives & gradients.
 * Anchor (x, y) is the center of the pawn's circular base.
 */
function Pawn3D({
  x,
  y,
  scale = 1,
  color,
}: {
  x: number;
  y: number;
  scale?: number;
  color: PawnColor;
}) {
  const p = PAWN_PALETTE[color];
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale }]}>
      {/* Ground contact shadow */}
      <Oval x={-16} y={-3} width={32} height={11} color="rgba(12, 24, 10, 0.28)" />
      {/* Base rim */}
      <Oval x={-14} y={-7} width={28} height={11}>
        <LinearGradient start={vec(-14, -2)} end={vec(14, 2)} colors={[p.dark, p.mid, p.dark]} />
      </Oval>
      {/* Flared body skirt */}
      <Path
        path="M -13.5 -3 C -13.5 -10, -8.5 -16, -6.2 -25 L 6.2 -25 C 8.5 -16, 13.5 -10, 13.5 -3 C 10 2.5, -10 2.5, -13.5 -3 Z"
      >
        <LinearGradient
          start={vec(-12, -20)}
          end={vec(13, -4)}
          colors={[p.light, p.mid, p.dark]}
        />
      </Path>
      {/* Body glossy specular stripe */}
      <Path
        path="M -7.5 -4 C -7 -10, -4.5 -16, -3.5 -23 L -0.5 -23 C -1.5 -16, -3.2 -10, -3.4 -4 Z"
        color={p.rim}
        opacity={0.48}
      />
      {/* Collar ring under head */}
      <Oval x={-7.5} y={-27.5} width={15} height={5} color={p.dark} opacity={0.55} />
      {/* Spherical glossy head */}
      <Circle cx={0} cy={-33} r={10.8}>
        <RadialGradient
          c={vec(-3.8, -37.2)}
          r={15}
          colors={[p.headHi, p.light, p.mid, p.dark]}
          positions={[0, 0.25, 0.65, 1]}
        />
      </Circle>
      {/* Crisp head specular dot */}
      <Oval x={-6.4} y={-40.2} width={5.6} height={3.8} color="rgba(255,255,255,0.72)" />
    </Group>
  );
}

/**
 * 3D isometric cream die with shaded faces and recessed dark-green pips.
 * Origin (x, y) is the center of the die.
 */
function Die3D({
  x,
  y,
  scale = 1,
  rotate = 0,
  pipColor = '#214c12',
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  pipColor?: string;
}) {
  return (
    <Group
      transform={[
        { translateX: x },
        { translateY: y },
        { rotate },
        { scale },
      ]}
    >
      {/* Soft drop shadow */}
      <Oval x={-22} y={14} width={44} height={13} color="rgba(16, 36, 12, 0.22)" />

      {/* Top face */}
      <Path path="M 0 -24 L 22 -12 L 0 0 L -22 -12 Z">
        <LinearGradient
          start={vec(-18, -22)}
          end={vec(18, -2)}
          colors={['#ffffff', '#f7f4ea', '#ebe5d4']}
        />
      </Path>

      {/* Left face */}
      <Path path="M -22 -12 L 0 0 L 0 24 L -22 12 Z">
        <LinearGradient
          start={vec(-22, -10)}
          end={vec(0, 22)}
          colors={['#ede7d7', '#ded6c1', '#cfc5ac']}
        />
      </Path>

      {/* Right face */}
      <Path path="M 22 -12 L 0 0 L 0 24 L 22 12 Z">
        <LinearGradient
          start={vec(2, 0)}
          end={vec(22, 18)}
          colors={['#f4efe2', '#e0d8c4', '#c5baa0']}
        />
      </Path>

      {/* Subtle rounded corner sheen & crisp edges */}
      <Path
        path="M 0 -24 L 22 -12 L 22 12 L 0 24 L -22 12 L -22 -12 Z"
        style="stroke"
        strokeWidth={1.6}
        strokeJoin="round"
        color="rgba(255,255,255,0.6)"
      />
      <Path
        path="M -21 -11.5 L 0 0 L 21 -11.5 M 0 0 L 0 23"
        style="stroke"
        strokeWidth={1}
        color="rgba(120, 110, 88, 0.22)"
      />

      {/* Top face pips (4) */}
      <Oval x={-10.5} y={-14.2} width={5.2} height={3.2} color={pipColor} />
      <Oval x={5.2} y={-14.2} width={5.2} height={3.2} color={pipColor} />
      <Oval x={-2.6} y={-18.8} width={5.2} height={3.2} color={pipColor} />
      <Oval x={-2.6} y={-9.5} width={5.2} height={3.2} color={pipColor} />

      {/* Left face pips (3 diagonal) */}
      <Circle cx={-15.5} cy={-2.5} r={2.3} color={pipColor} />
      <Circle cx={-11} cy={6.2} r={2.3} color={pipColor} />
      <Circle cx={-6.5} cy={14.5} r={2.3} color={pipColor} />

      {/* Right face pips (5) */}
      <Circle cx={6.2} cy={4.5} r={2.2} color={pipColor} />
      <Circle cx={15.8} cy={-0.6} r={2.2} color={pipColor} />
      <Circle cx={11} cy={6.4} r={2.2} color={pipColor} />
      <Circle cx={6.2} cy={13.4} r={2.2} color={pipColor} />
      <Circle cx={15.8} cy={8.2} r={2.2} color={pipColor} />
    </Group>
  );
}

/**
 * 3D isometric Ludo board drawn with perspective projection math in Skia.
 * Projection maps board grid (u, v) in [0..15, 0..15] to isometric 2D points.
 */
function IsometricLudoBoard3D({
  cx,
  cy,
  scale = 1,
}: {
  cx: number;
  cy: number;
  scale?: number;
}) {
  // Isometric projection helper: u along bottom-right, v along bottom-left
  const iso = (u: number, v: number) => {
    const du = u - 7.5;
    const dv = v - 7.5;
    return {
      x: (du - dv) * 6.8,
      y: (du + dv) * 3.7,
    };
  };

  const quad = (u0: number, v0: number, u1: number, v1: number) => {
    const a = iso(u0, v0);
    const b = iso(u1, v0);
    const c = iso(u1, v1);
    const d = iso(u0, v1);
    return `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y} L ${d.x} ${d.y} Z`;
  };

  const pTop = iso(0, 0);
  const pRight = iso(15, 0);
  const pBottom = iso(15, 15);
  const pLeft = iso(0, 15);
  const thick = 9;

  const boardTop = `M ${pTop.x} ${pTop.y} L ${pRight.x} ${pRight.y} L ${pBottom.x} ${pBottom.y} L ${pLeft.x} ${pLeft.y} Z`;
  const leftEdge = `M ${pLeft.x} ${pLeft.y} L ${pBottom.x} ${pBottom.y} L ${pBottom.x} ${pBottom.y + thick} L ${pLeft.x} ${pLeft.y + thick} Z`;
  const rightEdge = `M ${pBottom.x} ${pBottom.y} L ${pRight.x} ${pRight.y} L ${pRight.x} ${pRight.y + thick} L ${pBottom.x} ${pBottom.y + thick} Z`;

  const cTL = iso(6, 6);
  const cTR = iso(9, 6);
  const cBR = iso(9, 9);
  const cBL = iso(6, 9);
  const cMid = iso(7.5, 7.5);

  return (
    <Group transform={[{ translateX: cx }, { translateY: cy }, { scale }]}>
      {/* Soft cast shadow underneath board */}
      <Path
        path={`M ${pTop.x} ${pTop.y + 16} L ${pRight.x + 6} ${pRight.y + 15} L ${pBottom.x} ${pBottom.y + 17} L ${pLeft.x - 6} ${pLeft.y + 15} Z`}
        color="rgba(22, 46, 16, 0.22)"
      />

      {/* 3D extruded board rim (left & right bevel sides) */}
      <Path path={leftEdge}>
        <LinearGradient
          start={vec(pLeft.x, pLeft.y)}
          end={vec(pBottom.x, pBottom.y + thick)}
          colors={['#7c4688', '#52295c']}
        />
      </Path>
      <Path path={rightEdge}>
        <LinearGradient
          start={vec(pBottom.x, pBottom.y)}
          end={vec(pRight.x, pRight.y + thick)}
          colors={['#3a7a22', '#204f10']}
        />
      </Path>

      {/* Main white board surface */}
      <Path path={boardTop}>
        <LinearGradient
          start={vec(pTop.x, pTop.y)}
          end={vec(pBottom.x, pBottom.y)}
          colors={['#ffffff', '#f5f4ee', '#e8e6db']}
        />
      </Path>

      {/* 4 Colored Home Bases (Blue top, Yellow right, Green bottom, Red left) */}
      <Path path={quad(0.3, 0.3, 5.7, 5.7)} color="#2080f0" />
      <Path path={quad(1.1, 1.1, 4.9, 4.9)} color="#ffffff" />
      <Path path={quad(9.3, 0.3, 14.7, 5.7)} color="#f4b914" />
      <Path path={quad(10.1, 1.1, 13.9, 4.9)} color="#ffffff" />
      <Path path={quad(9.3, 9.3, 14.7, 14.7)} color="#3da818" />
      <Path path={quad(10.1, 10.1, 13.9, 13.9)} color="#ffffff" />
      <Path path={quad(0.3, 9.3, 5.7, 14.7)} color="#e32920" />
      <Path path={quad(1.1, 10.1, 4.9, 13.9)} color="#ffffff" />

      {/* Colored home lanes */}
      <Path path={quad(7, 1, 8, 6)} color="#2080f0" />
      <Path path={quad(9, 7, 14, 8)} color="#f4b914" />
      <Path path={quad(7, 9, 8, 14)} color="#3da818" />
      <Path path={quad(1, 7, 6, 8)} color="#e32920" />

      {/* Start safe squares */}
      <Path path={quad(8, 1, 9, 2)} color="#2080f0" />
      <Path path={quad(13, 8, 14, 9)} color="#f4b914" />
      <Path path={quad(6, 13, 7, 14)} color="#3da818" />
      <Path path={quad(1, 6, 2, 7)} color="#e32920" />

      {/* Center 4 finish triangles */}
      <Path path={`M ${cTL.x} ${cTL.y} L ${cTR.x} ${cTR.y} L ${cMid.x} ${cMid.y} Z`} color="#2080f0" />
      <Path path={`M ${cTR.x} ${cTR.y} L ${cBR.x} ${cBR.y} L ${cMid.x} ${cMid.y} Z`} color="#f4b914" />
      <Path path={`M ${cBR.x} ${cBR.y} L ${cBL.x} ${cBL.y} L ${cMid.x} ${cMid.y} Z`} color="#3da818" />
      <Path path={`M ${cBL.x} ${cBL.y} L ${cTL.x} ${cTL.y} L ${cMid.x} ${cMid.y} Z`} color="#e32920" />

      {/* Subtle track grid lines */}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => {
        const h1 = iso(6, i);
        const h2 = iso(9, i);
        const v1 = iso(i, 6);
        const v2 = iso(i, 9);
        return (
          <Group key={i}>
            {i !== 7 && i !== 8 ? (
              <Line
                p1={vec(h1.x, h1.y)}
                p2={vec(h2.x, h2.y)}
                color="rgba(20, 30, 20, 0.14)"
                strokeWidth={0.7}
              />
            ) : null}
            {i !== 7 && i !== 8 ? (
              <Line
                p1={vec(v1.x, v1.y)}
                p2={vec(v2.x, v2.y)}
                color="rgba(20, 30, 20, 0.14)"
                strokeWidth={0.7}
              />
            ) : null}
          </Group>
        );
      })}

      {/* Outer crisp white border */}
      <Path
        path={boardTop}
        style="stroke"
        strokeWidth={2.2}
        strokeJoin="round"
        color="rgba(255,255,255,0.85)"
      />
    </Group>
  );
}

export { TopBackdropArt, FooterWaveArt } from '../../shared/ui/skia/BackdropArt';
export { VectorIcon as HomeIcon, type VectorIconName as HomeIconName } from '../../shared/ui/skia/VectorIcons';

/**
 * Header brand rounded square icon with lime border & crisp pure SVG die.
 */
export const BrandBadgeArt = memo(function BrandBadgeArt({ size = 44 }: { size?: number }) {
  const svg = useMemo(() => getBrandBadgeSvg(), []);
  if (!svg) return <View style={{ width: size, height: size }} />;
  const scale = size / 88;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale }]}>
        <ImageSVG svg={svg} x={0} y={0} width={88} height={88} />
      </Group>
    </Canvas>
  );
});

/**
 * 3 green sparkle rays next to "Dicey" wordmark.
 */
export function BrandSparklesArt() {
  return (
    <Canvas style={{ width: 22, height: 22 }}>
      <Line p1={vec(3, 10)} p2={vec(7, 2)} color="#7ec922" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(8, 13)} p2={vec(16, 6)} color="#9be024" strokeWidth={2.4} strokeCap="round" />
      <Line p1={vec(10, 17)} p2={vec(19, 15)} color="#6eb91e" strokeWidth={2.3} strokeCap="round" />
    </Canvas>
  );
}

/**
 * Hand-drawn curved lime underline beneath "Friends".
 */
export function FriendsUnderlineArt({ width = 104 }: { width?: number }) {
  return (
    <Canvas style={{ width, height: 10 }}>
      <Path
        path={`M 2 7 Q ${width * 0.48} 1.5 ${width - 3} 5.5`}
        style="stroke"
        strokeWidth={3.4}
        strokeCap="round"
        color="#97dc24"
      />
    </Canvas>
  );
}

/**
 * Hero right-hand artwork: 3D isometric Ludo board + 4 glossy 3D pawns + floating tilted die.
 */
export function HeroLudoSceneArt({ width = 195, height = 162 }: { width?: number; height?: number }) {
  const sx = width / 210;
  const sy = height / 172;
  const sc = Math.min(sx, sy);
  return (
    <Canvas style={{ width, height }}>
      <Group transform={[{ scale: sc }]}>
        {/* Isometric 3D Ludo board */}
        <IsometricLudoBoard3D cx={112} cy={112} scale={0.94} />

        {/* 4 glossy 3D pawns standing on the board (back to front painter's order) */}
        <Pawn3D x={115} y={88} scale={0.94} color="blue" />
        <Pawn3D x={156} y={102} scale={0.96} color="yellow" />
        <Pawn3D x={78} y={106} scale={1.06} color="red" />
        <Pawn3D x={128} y={120} scale={1.08} color="green" />

        {/* Floating tilted 3D die above the board */}
        <Die3D x={42} y={42} scale={0.96} rotate={-0.36} />

        {/* Golden motion burst lines next to floating die */}
        <Line p1={vec(14, 24)} p2={vec(6, 17)} color="#f4b41a" strokeWidth={3} strokeCap="round" />
        <Line p1={vec(11, 34)} p2={vec(2, 32)} color="#f4b41a" strokeWidth={2.8} strokeCap="round" />
        <Line p1={vec(16, 45)} p2={vec(8, 49)} color="#f4b41a" strokeWidth={2.6} strokeCap="round" />
      </Group>
    </Canvas>
  );
}

/**
 * Hero right-hand artwork for Snakes & Ladders:
 * 3D isometric SnL checkered board + 3D wooden ladders + coiled green snake + pawns + floating die.
 */
export function HeroSnlSceneArt({ width = 195, height = 162 }: { width?: number; height?: number }) {
  const sx = width / 210;
  const sy = height / 172;
  const sc = Math.min(sx, sy);

  const iso = (u: number, v: number) => {
    const du = u - 2.5;
    const dv = v - 2.5;
    return {
      x: (du - dv) * 19.2,
      y: (du + dv) * 10.4,
    };
  };

  const tilePath = (u: number, v: number) => {
    const a = iso(u, v);
    const b = iso(u + 1, v);
    const c = iso(u + 1, v + 1);
    const d = iso(u, v + 1);
    return `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y} L ${d.x} ${d.y} Z`;
  };

  const pTop = iso(0, 0);
  const pRight = iso(5, 0);
  const pBottom = iso(5, 5);
  const pLeft = iso(0, 5);
  const thick = 9;
  const boardTop = `M ${pTop.x} ${pTop.y} L ${pRight.x} ${pRight.y} L ${pBottom.x} ${pBottom.y} L ${pLeft.x} ${pLeft.y} Z`;
  const leftEdge = `M ${pLeft.x} ${pLeft.y} L ${pBottom.x} ${pBottom.y} L ${pBottom.x} ${pBottom.y + thick} L ${pLeft.x} ${pLeft.y + thick} Z`;
  const rightEdge = `M ${pBottom.x} ${pBottom.y} L ${pRight.x} ${pRight.y} L ${pRight.x} ${pRight.y + thick} L ${pBottom.x} ${pBottom.y + thick} Z`;

  const tileColors = ['#fff5d6', '#dcfce7', '#e0f2fe', '#fef08a', '#fee2e2'];

  const tiles: { key: string; path: string; color: string }[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const idx = (row * 3 + col * 2) % tileColors.length;
      tiles.push({
        key: `${row}-${col}`,
        path: tilePath(col, row),
        color: tileColors[idx],
      });
    }
  }

  // Ladder endpoints in isometric coords
  const ladA1 = iso(1.2, 4.1);
  const ladA2 = iso(3.4, 1.3);
  const ladB1 = iso(3.7, 4.2);
  const ladB2 = iso(4.4, 2.2);

  return (
    <Canvas style={{ width, height }}>
      <Group transform={[{ scale: sc }]}>
        <Group transform={[{ translateX: 112 }, { translateY: 112 }, { scale: 0.94 }]}>
          {/* Cast shadow */}
          <Path
            path={`M ${pTop.x} ${pTop.y + 16} L ${pRight.x + 6} ${pRight.y + 15} L ${pBottom.x} ${pBottom.y + 17} L ${pLeft.x - 6} ${pLeft.y + 15} Z`}
            color="rgba(22, 46, 16, 0.22)"
          />
          {/* 3D extruded wooden board rim */}
          <Path path={leftEdge}>
            <LinearGradient start={vec(pLeft.x, pLeft.y)} end={vec(pBottom.x, pBottom.y + thick)} colors={['#b56c24', '#7a420e']} />
          </Path>
          <Path path={rightEdge}>
            <LinearGradient start={vec(pBottom.x, pBottom.y)} end={vec(pRight.x, pRight.y + thick)} colors={['#3a7a22', '#204f10']} />
          </Path>

          {/* Checkered SnL tiles */}
          {tiles.map((t) => (
            <Path key={t.key} path={t.path} color={t.color} />
          ))}
          {tiles.map((t) => (
            <Path
              key={`${t.key}-s`}
              path={t.path}
              style="stroke"
              strokeWidth={0.9}
              color="rgba(30, 48, 22, 0.16)"
            />
          ))}

          {/* Wooden Ladder 1 (long main ladder) */}
          <Group>
            <Line p1={vec(ladA1.x - 5, ladA1.y - 2)} p2={vec(ladA2.x - 5, ladA2.y - 2)} color="#9e5612" strokeWidth={3.8} strokeCap="round" />
            <Line p1={vec(ladA1.x + 6, ladA1.y + 3)} p2={vec(ladA2.x + 6, ladA2.y + 3)} color="#c97822" strokeWidth={3.8} strokeCap="round" />
            {[0.2, 0.4, 0.6, 0.8].map((t) => {
              const rx = ladA1.x + (ladA2.x - ladA1.x) * t;
              const ry = ladA1.y + (ladA2.y - ladA1.y) * t;
              return (
                <Line
                  key={t}
                  p1={vec(rx - 5, ry - 2)}
                  p2={vec(rx + 6, ry + 3)}
                  color="#e8a446"
                  strokeWidth={2.6}
                  strokeCap="round"
                />
              );
            })}
          </Group>

          {/* Wooden Ladder 2 (short side ladder) */}
          <Group>
            <Line p1={vec(ladB1.x - 4, ladB1.y - 1)} p2={vec(ladB2.x - 4, ladB2.y - 1)} color="#9e5612" strokeWidth={3} strokeCap="round" />
            <Line p1={vec(ladB1.x + 4, ladB1.y + 2)} p2={vec(ladB2.x + 4, ladB2.y + 2)} color="#c97822" strokeWidth={3} strokeCap="round" />
            {[0.28, 0.56, 0.82].map((t) => {
              const rx = ladB1.x + (ladB2.x - ladB1.x) * t;
              const ry = ladB1.y + (ladB2.y - ladB1.y) * t;
              return (
                <Line
                  key={t}
                  p1={vec(rx - 4, ry - 1)}
                  p2={vec(rx + 4, ry + 2)}
                  color="#e8a446"
                  strokeWidth={2.2}
                  strokeCap="round"
                />
              );
            })}
          </Group>

          {/* Glossy 3D Green Snake curving across the board */}
          <Path
            path="M -38 -10 C -12 -24, 16 -2, -4 14 C -24 30, 8 38, 22 24"
            style="stroke"
            strokeWidth={11}
            strokeCap="round"
          >
            <LinearGradient start={vec(-38, -14)} end={vec(24, 34)} colors={['#92e634', '#40a814', '#1d6108']} />
          </Path>
          <Path
            path="M -36 -10 C -12 -22, 13 -2, -4 14 C -21 28, 6 35, 19 24"
            style="stroke"
            strokeWidth={3.5}
            strokeCap="round"
            color="#d8fc72"
            opacity={0.75}
          />
          {/* Snake Head */}
          <Oval x={-50} y={-19} width={18} height={13}>
            <RadialGradient c={vec(-43, -15)} r={12} colors={['#b6f458', '#5ec41d', '#29760d']} />
          </Oval>
          <Circle cx={-45} cy={-14} r={2.4} color="#ffffff" />
          <Circle cx={-45.5} cy={-14} r={1.2} color="#121810" />
          <Circle cx={-39.5} cy={-13.5} r={2.2} color="#ffffff" />
          <Circle cx={-40} cy={-13.5} r={1.1} color="#121810" />
          <Path
            path="M -49 -10 L -56 -8 M -53 -9 L -55 -6"
            style="stroke"
            strokeWidth={1.3}
            strokeCap="round"
            color="#e82b24"
          />

          {/* Outer board crisp border */}
          <Path
            path={boardTop}
            style="stroke"
            strokeWidth={2.2}
            strokeJoin="round"
            color="rgba(255,255,255,0.85)"
          />
        </Group>

        {/* Glossy 3D pawns climbing the SnL board */}
        <Pawn3D x={144} y={96} scale={0.94} color="blue" />
        <Pawn3D x={96} y={118} scale={1.04} color="red" />

        {/* Floating tilted 3D die above the board */}
        <Die3D x={42} y={42} scale={0.96} rotate={-0.36} />
        <Line p1={vec(14, 24)} p2={vec(6, 17)} color="#f4b41a" strokeWidth={3} strokeCap="round" />
        <Line p1={vec(11, 34)} p2={vec(2, 32)} color="#f4b41a" strokeWidth={2.8} strokeCap="round" />
        <Line p1={vec(16, 45)} p2={vec(8, 49)} color="#f4b41a" strokeWidth={2.6} strokeCap="round" />
      </Group>
    </Canvas>
  );
}

/**
 * Mini 3D isometric Ludo board with blue & green pawns for the Ludo card.
 */
export function MiniLudoArt({ size = 56 }: { size?: number }) {
  const s = size / 64;
  return (
    <Canvas style={{ width: size, height: size * 0.86 }}>
      <Group transform={[{ scale: s }]}>
        <IsometricLudoBoard3D cx={32} cy={32} scale={0.28} />
        <Pawn3D x={31} y={24} scale={0.44} color="blue" />
        <Pawn3D x={34} y={39} scale={0.46} color="green" />
      </Group>
    </Canvas>
  );
}

/**
 * Cute 3D coiled green snake + wooden ladder for Snakes & Ladders card.
 */
export function SnakeLadderArt({ size = 56 }: { size?: number }) {
  const s = size / 64;
  return (
    <Canvas style={{ width: size, height: size * 0.86 }}>
      <Group transform={[{ scale: s }]}>
        {/* Ground shadow */}
        <Oval x={8} y={45} width={48} height={8} color="rgba(20, 38, 16, 0.16)" />

        {/* Wooden 3D Ladder tilted on right */}
        <Group transform={[{ translateX: 43 }, { translateY: 28 }, { rotate: 0.24 }]}>
          {/* Left & right rails */}
          <RoundedRect x={-11} y={-22} width={4.2} height={44} r={2}>
            <LinearGradient start={vec(-11, 0)} end={vec(-7, 0)} colors={['#e6a34a', '#b86c1c']} />
          </RoundedRect>
          <RoundedRect x={7} y={-22} width={4.2} height={44} r={2}>
            <LinearGradient start={vec(7, 0)} end={vec(11, 0)} colors={['#e6a34a', '#b86c1c']} />
          </RoundedRect>
          {/* Rungs */}
          {[-14, -5, 4, 13].map((ry) => (
            <RoundedRect key={ry} x={-9} y={ry} width={18} height={3.5} r={1.6}>
              <LinearGradient start={vec(0, ry)} end={vec(0, ry + 3.5)} colors={['#f6be68', '#c67924']} />
            </RoundedRect>
          ))}
        </Group>

        {/* Cute coiled green 3D snake on left */}
        {/* Coiled lower body */}
        <Path
          path="M 10 42 C 10 35, 32 34, 34 41 C 36 47, 12 49, 10 42 Z"
        >
          <LinearGradient start={vec(10, 35)} end={vec(34, 48)} colors={['#8ce02c', '#3ea614', '#216809']} />
        </Path>
        {/* Neck curving up */}
        <Path
          path="M 14 40 C 12 31, 22 25, 22 18 C 22 14, 14 14, 14 18"
          style="stroke"
          strokeWidth={10}
          strokeCap="round"
        >
          <LinearGradient start={vec(10, 14)} end={vec(24, 40)} colors={['#98e838', '#44ae15', '#25700b']} />
        </Path>
        {/* Yellow-green belly stripe */}
        <Path
          path="M 16 39 C 16 33, 22 28, 22 22"
          style="stroke"
          strokeWidth={3.5}
          strokeCap="round"
          color="#d9f976"
        />
        {/* Snake head */}
        <Oval x={8} y={9} width={19} height={14}>
          <RadialGradient
            c={vec(14, 13)}
            r={12}
            colors={['#b6f458', '#5ec41d', '#29760d']}
          />
        </Oval>
        {/* Cute eyes */}
        <Circle cx={13} cy={14} r={2.6} color="#ffffff" />
        <Circle cx={12.5} cy={14} r={1.4} color="#121810" />
        <Circle cx={19.5} cy={14.5} r={2.4} color="#ffffff" />
        <Circle cx={19} cy={14.5} r={1.3} color="#121810" />
        {/* Tiny red forked tongue */}
        <Path
          path="M 9 18 L 4 20 M 6 19.2 L 4.5 22"
          style="stroke"
          strokeWidth={1.3}
          strokeCap="round"
          color="#e82b24"
        />
      </Group>
    </Canvas>
  );
}

/**
 * Play Online full-card Skia backdrop + glowing pedestal + crowned 3D die + laurel leaves.
 */
export function PlayOnlineBackdropArt({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const dieCx = width - 66;
  const dieCy = height * 0.56;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={{ width, height }}>
        {/* Rich forest green gradient card body */}
        <RoundedRect x={0} y={0} width={width} height={height} r={22}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(width, height)}
            colors={['#0b3211', '#144c19', '#256e1e', '#103e14']}
            positions={[0, 0.35, 0.72, 1]}
          />
        </RoundedRect>

        {/* Radial warm lime spotlight glow behind the crowned die */}
        <Circle cx={dieCx} cy={dieCy - 4} r={78}>
          <RadialGradient
            c={vec(dieCx, dieCy - 4)}
            r={78}
            colors={['rgba(182, 248, 60, 0.38)', 'rgba(124, 210, 36, 0.12)', 'rgba(20, 76, 25, 0)']}
          />
        </Circle>

        {/* Glowing green pedestal */}
        <Group transform={[{ translateX: dieCx }, { translateY: height - 2 }]}>
          {/* Pedestal body */}
          <Path path="M -38 -20 L 38 -20 L 46 4 L -46 4 Z">
            <LinearGradient
              start={vec(0, -20)}
              end={vec(0, 4)}
              colors={['#2f8320', '#164d14', '#0b2d0d']}
            />
          </Path>
          {/* Glowing bright lime top rim of pedestal */}
          <Oval x={-39} y={-27} width={78} height={14}>
            <LinearGradient
              start={vec(-39, -20)}
              end={vec(39, -20)}
              colors={['#76cf24', '#d4ff58', '#76cf24']}
            />
          </Oval>
          <Oval x={-32} y={-24.5} width={64} height={9} color="#3a8a1e" />
        </Group>

        {/* Subtle laurel leaf sprigs left & right of pedestal */}
        <Group transform={[{ translateX: dieCx - 38 }, { translateY: dieCy - 6 }]} opacity={0.85}>
          <Path path="M 4 18 Q -4 6 -2 -8" style="stroke" strokeWidth={1.6} color="#b4e84c" />
          <Oval x={-10} y={-6} width={7} height={3.5} color="#c8f262" />
          <Oval x={-11} y={2} width={7.5} height={3.8} color="#b4e84c" />
          <Oval x={-9} y={10} width={7} height={3.5} color="#9ad634" />
        </Group>
        <Group
          transform={[
            { translateX: dieCx + 38 },
            { translateY: dieCy - 6 },
            { scaleX: -1 },
          ]}
          opacity={0.85}
        >
          <Path path="M 4 18 Q -4 6 -2 -8" style="stroke" strokeWidth={1.6} color="#b4e84c" />
          <Oval x={-10} y={-6} width={7} height={3.5} color="#c8f262" />
          <Oval x={-11} y={2} width={7.5} height={3.8} color="#b4e84c" />
          <Oval x={-9} y={10} width={7} height={3.5} color="#9ad634" />
        </Group>

        {/* Sparkles */}
        {[
          { x: dieCx - 42, y: 24, r: 3.5 },
          { x: dieCx + 36, y: 30, r: 4 },
          { x: dieCx + 46, y: 64, r: 2.5 },
        ].map((sp, idx) => (
          <Path
            key={idx}
            path={`M ${sp.x} ${sp.y - sp.r} Q ${sp.x} ${sp.y} ${sp.x + sp.r} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y + sp.r} Q ${sp.x} ${sp.y} ${sp.x - sp.r} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y - sp.r} Z`}
            color="#fff6a8"
          />
        ))}

        {/* Crisp bright green outer frame stroke */}
        <RoundedRect
          x={1.25}
          y={1.25}
          width={width - 2.5}
          height={height - 2.5}
          r={20.8}
          style="stroke"
          strokeWidth={2.4}
          color="#76d22a"
        />
      </Canvas>
    </View>
  );
}

/**
 * Crisp pure SVG Ludo die rendered separately so it floats smoothly above the Play Online pedestal.
 */
export const OnlineFloatingDieArt = memo(function OnlineFloatingDieArt({ size = 82 }: { size?: number }) {
  const svg = useMemo(() => getFloatingDieSvg(), []);
  if (!svg) return <View style={{ width: size, height: size }} />;
  const scale = size / 120;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale }]}>
        <ImageSVG svg={svg} x={0} y={0} width={120} height={120} />
      </Group>
    </Canvas>
  );
});

/**
 * Vs. Computer card background + cute AI robot behind a mini 3D Ludo board.
 */
export function VsComputerArt({
  width,
  height,
  dark,
}: {
  width: number;
  height: number;
  dark: boolean;
}) {
  const cx = width * 0.5;
  const artScale = Math.min(1, Math.max(0.76, (height - 46) / 118));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={{ width, height }}>
        {/* Warm peach/cream gradient background */}
        <RoundedRect x={0} y={0} width={width} height={height} r={20}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, height)}
            colors={
              dark
                ? ['#2d2419', '#251d14', '#1f1811']
                : ['#ffefd6', '#fde0b6', '#fcead1']
            }
          />
        </RoundedRect>

        {/* Subtle crown watermark top-left */}
        <Group transform={[{ translateX: 22 }, { translateY: 28 }, { rotate: -0.18 }]} opacity={dark ? 0.12 : 0.16}>
          <Path
            path="M -11 6 L -14 -5 L -5 0 L 0 -8 L 5 0 L 14 -5 L 11 6 Z"
            color="#c48a46"
          />
        </Group>

        {/* Tiny white sparkles */}
        <Circle cx={width - 24} cy={38} r={2.1} color="rgba(255,255,255,0.8)" />
        <Path
          path={`M ${width - 34} 20 Q ${width - 34} 25 ${width - 29} 25 Q ${width - 34} 25 ${width - 34} 30 Q ${width - 34} 25 ${width - 39} 25 Q ${width - 34} 25 ${width - 34} 20 Z`}
          color="rgba(255,255,255,0.85)"
        />

        {/* Scaled Robot + Mini Ludo Board group */}
        <Group transform={[{ translateX: cx }, { translateY: 6 }, { scale: artScale }]}>
          {/* Cute Glossy White & Green AI Robot */}
          <Group transform={[{ translateX: -10 }, { translateY: 44 }]}>
            {/* Antenna */}
            <Line p1={vec(0, -25)} p2={vec(0, -34)} color="#96a394" strokeWidth={2.4} strokeCap="round" />
            <Circle cx={0} cy={-36} r={4.2}>
              <RadialGradient c={vec(-1, -37.5)} r={5} colors={['#ffffff', '#88dc2c', '#3c8612']} />
            </Circle>

            {/* Green headphones / earcups */}
            <RoundedRect x={-28} y={-14} width={7} height={15} r={3.5}>
              <LinearGradient start={vec(-28, -14)} end={vec(-21, 0)} colors={['#7cd626', '#2e7810']} />
            </RoundedRect>
            <RoundedRect x={21} y={-14} width={7} height={15} r={3.5}>
              <LinearGradient start={vec(21, -14)} end={vec(28, 0)} colors={['#7cd626', '#2e7810']} />
            </RoundedRect>

            {/* Robot torso */}
            <RoundedRect x={-16} y={7} width={32} height={22} r={10}>
              <LinearGradient start={vec(-16, 7)} end={vec(16, 29)} colors={['#ffffff', '#e6e4dc', '#c6c4ba']} />
            </RoundedRect>

            {/* Robot rounded head */}
            <RoundedRect x={-23} y={-25} width={46} height={34} r={16}>
              <LinearGradient start={vec(-16, -25)} end={vec(18, 9)} colors={['#ffffff', '#f2f0e8', '#d5d2c7']} />
            </RoundedRect>

            {/* Dark glossy visor */}
            <RoundedRect x={-17.5} y={-18} width={35} height={21} r={10}>
              <LinearGradient start={vec(0, -18)} end={vec(0, 3)} colors={['#1d261c', '#0e140e']} />
            </RoundedRect>

            {/* Glowing lime happy eyes (^ ^) & smile */}
            <Path
              path="M -11 -8 Q -8 -12.5 -5 -8"
              style="stroke"
              strokeWidth={2.4}
              strokeCap="round"
              color="#a4f438"
            />
            <Path
              path="M 5 -8 Q 8 -12.5 11 -8"
              style="stroke"
              strokeWidth={2.4}
              strokeCap="round"
              color="#a4f438"
            />
            <Path
              path="M -5 -3 Q 0 1 5 -3"
              style="stroke"
              strokeWidth={2}
              strokeCap="round"
              color="#a4f438"
            />
          </Group>

          {/* Mini 3D Ludo board in front of the robot */}
          <IsometricLudoBoard3D cx={8} cy={80} scale={0.44} />
          <Pawn3D x={12} y={66} scale={0.42} color="blue" />
          <Pawn3D x={28} y={76} scale={0.44} color="red" />
          <Pawn3D x={-4} y={82} scale={0.44} color="green" />
        </Group>

        {/* Subtle warm card border */}
        <RoundedRect
          x={0.75}
          y={0.75}
          width={width - 1.5}
          height={height - 1.5}
          r={19.25}
          style="stroke"
          strokeWidth={1.5}
          color={dark ? 'rgba(240, 200, 140, 0.25)' : '#eed0a4'}
        />
      </Canvas>
    </View>
  );
}

/**
 * Pass & Play card background + blue & red 3D pawns + golden burst rays.
 */
export function PassAndPlayArt({
  width,
  height,
  dark,
}: {
  width: number;
  height: number;
  dark: boolean;
}) {
  const cx = width * 0.5;
  const artScale = Math.min(1, Math.max(0.76, (height - 46) / 118));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={{ width, height }}>
        {/* Soft sky-blue gradient background */}
        <RoundedRect x={0} y={0} width={width} height={height} r={20}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, height)}
            colors={
              dark
                ? ['#162234', '#131d2d', '#111827']
                : ['#eef6ff', '#d4e8ff', '#e4f0ff']
            }
          />
        </RoundedRect>

        {/* Subtle 2-person silhouette watermark top-right */}
        <Group transform={[{ translateX: width - 28 }, { translateY: 24 }]} opacity={dark ? 0.14 : 0.18}>
          <Circle cx={-5} cy={-4} r={5} color="#4e80c8" />
          <Path path="M -13 10 C -13 4, -9 2, -5 2 C -1 2, 3 4, 3 10 Z" color="#4e80c8" />
          <Circle cx={6} cy={-2} r={4} color="#4e80c8" />
          <Path path="M 1 10 C 1 5, 3.5 3.5, 6 3.5 C 8.5 3.5, 11 5, 11 10 Z" color="#4e80c8" />
        </Group>

        {/* Scaled Platform + Pawns + Burst Rays */}
        <Group transform={[{ translateX: cx }, { translateY: 4 }, { scale: artScale }]}>
          {/* Subtle isometric glowing tile platform under the pawns */}
          <Path
            path="M 0 56 L 52 80 L 0 104 L -52 80 Z"
            color={dark ? 'rgba(90, 160, 255, 0.14)' : 'rgba(130, 186, 255, 0.28)'}
          />
          <Path
            path="M 0 64 L 36 80 L 0 96 L -36 80 Z"
            color={dark ? 'rgba(140, 195, 255, 0.14)' : 'rgba(255, 255, 255, 0.55)'}
          />

          {/* Golden action burst lines above/around the pawns */}
          <Line p1={vec(-10, 30)} p2={vec(-14, 18)} color="#f4b41a" strokeWidth={2.8} strokeCap="round" />
          <Line p1={vec(2, 27)} p2={vec(4, 15)} color="#f4b41a" strokeWidth={2.8} strokeCap="round" />
          <Line p1={vec(14, 31)} p2={vec(20, 20)} color="#f4b41a" strokeWidth={2.8} strokeCap="round" />
          <Line p1={vec(-46, 52)} p2={vec(-54, 45)} color="#f4b41a" strokeWidth={2.6} strokeCap="round" />
          <Line p1={vec(-48, 61)} p2={vec(-57, 60)} color="#f4b41a" strokeWidth={2.6} strokeCap="round" />

          {/* Two glossy 3D pawns facing off: Blue (left) & Red (right) */}
          <Pawn3D x={-24} y={80} scale={1.15} color="blue" />
          <Pawn3D x={22} y={83} scale={1.15} color="red" />
        </Group>

        {/* Subtle blue card border */}
        <RoundedRect
          x={0.75}
          y={0.75}
          width={width - 1.5}
          height={height - 1.5}
          r={19.25}
          style="stroke"
          strokeWidth={1.5}
          color={dark ? 'rgba(140, 190, 255, 0.25)' : '#b5d4fa'}
        />
      </Canvas>
    </View>
  );
}
