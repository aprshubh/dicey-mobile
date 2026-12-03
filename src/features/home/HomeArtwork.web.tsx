import React, { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';

export { BrandBadgeArt, AnimatedOnlineDieArt } from './DiceyLogoArt';
export { TopBackdropArt } from '../../shared/ui/skia/BackdropArt';
export { VectorIcon as HomeIcon, type VectorIconName as HomeIconName } from '../../shared/ui/skia/VectorIcons';

type PawnColor = 'red' | 'blue' | 'green' | 'yellow';

const PAWN_PALETTE: Record<
  PawnColor,
  { light: string; mid: string; dark: string; rim: string; headHi: string }
> = {
  red: { light: '#ff5f52', mid: '#e0231b', dark: '#8d0e0a', rim: '#ff968a', headHi: '#ffb3a8' },
  blue: { light: '#4da8ff', mid: '#1570e6', dark: '#093c8a', rim: '#92ccff', headHi: '#b5dcff' },
  green: { light: '#7be02c', mid: '#3ea411', dark: '#195a06', rim: '#b8f478', headHi: '#d4fa9e' },
  yellow: { light: '#ffe459', mid: '#f2b10c', dark: '#9e6200', rim: '#fff09c', headHi: '#fff6be' },
};

function PawnDefs({ uid }: { uid: string }) {
  return (
    <>
      {(['red', 'blue', 'green', 'yellow'] as const).map((color) => {
        const p = PAWN_PALETTE[color];
        return (
          <React.Fragment key={color}>
            <linearGradient id={`${uid}-pb-${color}`} gradientUnits="userSpaceOnUse" x1="-14" y1="-2" x2="14" y2="2">
              <stop offset="0%" stopColor={p.dark} />
              <stop offset="50%" stopColor={p.mid} />
              <stop offset="100%" stopColor={p.dark} />
            </linearGradient>
            <linearGradient id={`${uid}-ps-${color}`} gradientUnits="userSpaceOnUse" x1="-12" y1="-20" x2="13" y2="-4">
              <stop offset="0%" stopColor={p.light} />
              <stop offset="50%" stopColor={p.mid} />
              <stop offset="100%" stopColor={p.dark} />
            </linearGradient>
            <radialGradient id={`${uid}-ph-${color}`} gradientUnits="userSpaceOnUse" cx="-3.8" cy="-37.2" r="15">
              <stop offset="0%" stopColor={p.headHi} />
              <stop offset="25%" stopColor={p.light} />
              <stop offset="65%" stopColor={p.mid} />
              <stop offset="100%" stopColor={p.dark} />
            </radialGradient>
          </React.Fragment>
        );
      })}
    </>
  );
}

function Pawn3D({
  uid,
  x,
  y,
  scale = 1,
  color,
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  color: PawnColor;
}) {
  const p = PAWN_PALETTE[color];
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <ellipse cx={0} cy={2.5} rx={16} ry={5.5} fill="rgba(12, 24, 10, 0.28)" />
      <ellipse cx={0} cy={-1.5} rx={14} ry={5.5} fill={`url(#${uid}-pb-${color})`} />
      <path
        d="M -13.5 -3 C -13.5 -10, -8.5 -16, -6.2 -25 L 6.2 -25 C 8.5 -16, 13.5 -10, 13.5 -3 C 10 2.5, -10 2.5, -13.5 -3 Z"
        fill={`url(#${uid}-ps-${color})`}
      />
      <path
        d="M -7.5 -4 C -7 -10, -4.5 -16, -3.5 -23 L -0.5 -23 C -1.5 -16, -3.2 -10, -3.4 -4 Z"
        fill={p.rim}
        fillOpacity={0.48}
      />
      <ellipse cx={0} cy={-25} rx={7.5} ry={2.5} fill={p.dark} fillOpacity={0.55} />
      <circle cx={0} cy={-33} r={10.8} fill={`url(#${uid}-ph-${color})`} />
      <ellipse cx={-3.6} cy={-38.3} rx={2.8} ry={1.9} fill="rgba(255,255,255,0.72)" />
    </g>
  );
}

function Die3DDefs({ uid }: { uid: string }) {
  return (
    <>
      <linearGradient id={`${uid}-dtop`} gradientUnits="userSpaceOnUse" x1="-18" y1="-22" x2="18" y2="-2">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#f7f4ea" />
        <stop offset="100%" stopColor="#ebe5d4" />
      </linearGradient>
      <linearGradient id={`${uid}-dleft`} gradientUnits="userSpaceOnUse" x1="-22" y1="-10" x2="0" y2="22">
        <stop offset="0%" stopColor="#ede7d7" />
        <stop offset="50%" stopColor="#ded6c1" />
        <stop offset="100%" stopColor="#cfc5ac" />
      </linearGradient>
      <linearGradient id={`${uid}-dright`} gradientUnits="userSpaceOnUse" x1="2" y1="0" x2="22" y2="18">
        <stop offset="0%" stopColor="#f4efe2" />
        <stop offset="50%" stopColor="#e0d8c4" />
        <stop offset="100%" stopColor="#c5baa0" />
      </linearGradient>
    </>
  );
}

function Die3D({
  uid,
  x,
  y,
  scale = 1,
  rotateDeg = 0,
  pipColor = '#214c12',
}: {
  uid: string;
  x: number;
  y: number;
  scale?: number;
  rotateDeg?: number;
  pipColor?: string;
}) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rotateDeg}) scale(${scale})`}>
      <ellipse cx={0} cy={20.5} rx={22} ry={6.5} fill="rgba(16, 36, 12, 0.22)" />
      <path d="M 0 -24 L 22 -12 L 0 0 L -22 -12 Z" fill={`url(#${uid}-dtop)`} />
      <path d="M -22 -12 L 0 0 L 0 24 L -22 12 Z" fill={`url(#${uid}-dleft)`} />
      <path d="M 22 -12 L 0 0 L 0 24 L 22 12 Z" fill={`url(#${uid}-dright)`} />
      <path
        d="M 0 -24 L 22 -12 L 22 12 L 0 24 L -22 12 L -22 -12 Z"
        fill="none"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <path
        d="M -21 -11.5 L 0 0 L 21 -11.5 M 0 0 L 0 23"
        fill="none"
        stroke="rgba(120, 110, 88, 0.22)"
        strokeWidth={1}
      />
      <ellipse cx={-7.9} cy={-12.6} rx={2.6} ry={1.6} fill={pipColor} />
      <ellipse cx={7.8} cy={-12.6} rx={2.6} ry={1.6} fill={pipColor} />
      <ellipse cx={0} cy={-17.2} rx={2.6} ry={1.6} fill={pipColor} />
      <ellipse cx={0} cy={-7.9} rx={2.6} ry={1.6} fill={pipColor} />
      <circle cx={-15.5} cy={-2.5} r={2.3} fill={pipColor} />
      <circle cx={-11} cy={6.2} r={2.3} fill={pipColor} />
      <circle cx={-6.5} cy={14.5} r={2.3} fill={pipColor} />
      <circle cx={6.2} cy={4.5} r={2.2} fill={pipColor} />
      <circle cx={15.8} cy={-0.6} r={2.2} fill={pipColor} />
      <circle cx={11} cy={6.4} r={2.2} fill={pipColor} />
      <circle cx={6.2} cy={13.4} r={2.2} fill={pipColor} />
      <circle cx={15.8} cy={8.2} r={2.2} fill={pipColor} />
    </g>
  );
}

function ludoIso(u: number, v: number) {
  const du = u - 7.5;
  const dv = v - 7.5;
  return { x: (du - dv) * 6.8, y: (du + dv) * 3.7 };
}

function ludoQuad(u0: number, v0: number, u1: number, v1: number) {
  const a = ludoIso(u0, v0);
  const b = ludoIso(u1, v0);
  const c = ludoIso(u1, v1);
  const d = ludoIso(u0, v1);
  return `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y} L ${d.x} ${d.y} Z`;
}

const LUDO_P_TOP = ludoIso(0, 0);
const LUDO_P_RIGHT = ludoIso(15, 0);
const LUDO_P_BOTTOM = ludoIso(15, 15);
const LUDO_P_LEFT = ludoIso(0, 15);
const LUDO_THICK = 9;
const LUDO_BOARD_TOP = `M ${LUDO_P_TOP.x} ${LUDO_P_TOP.y} L ${LUDO_P_RIGHT.x} ${LUDO_P_RIGHT.y} L ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y} L ${LUDO_P_LEFT.x} ${LUDO_P_LEFT.y} Z`;
const LUDO_LEFT_EDGE = `M ${LUDO_P_LEFT.x} ${LUDO_P_LEFT.y} L ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y} L ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y + LUDO_THICK} L ${LUDO_P_LEFT.x} ${LUDO_P_LEFT.y + LUDO_THICK} Z`;
const LUDO_RIGHT_EDGE = `M ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y} L ${LUDO_P_RIGHT.x} ${LUDO_P_RIGHT.y} L ${LUDO_P_RIGHT.x} ${LUDO_P_RIGHT.y + LUDO_THICK} L ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y + LUDO_THICK} Z`;
const LUDO_C_TL = ludoIso(6, 6);
const LUDO_C_TR = ludoIso(9, 6);
const LUDO_C_BR = ludoIso(9, 9);
const LUDO_C_BL = ludoIso(6, 9);
const LUDO_C_MID = ludoIso(7.5, 7.5);
const LUDO_GRID_LINES = [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14].map((i) => ({
  i,
  h1: ludoIso(6, i),
  h2: ludoIso(9, i),
  v1: ludoIso(i, 6),
  v2: ludoIso(i, 9),
}));

function IsometricLudoBoardDefs({ uid }: { uid: string }) {
  return (
    <>
      <linearGradient id={`${uid}-bleft`} gradientUnits="userSpaceOnUse" x1={LUDO_P_LEFT.x} y1={LUDO_P_LEFT.y} x2={LUDO_P_BOTTOM.x} y2={LUDO_P_BOTTOM.y + LUDO_THICK}>
        <stop offset="0%" stopColor="#7c4688" />
        <stop offset="100%" stopColor="#52295c" />
      </linearGradient>
      <linearGradient id={`${uid}-bright`} gradientUnits="userSpaceOnUse" x1={LUDO_P_BOTTOM.x} y1={LUDO_P_BOTTOM.y} x2={LUDO_P_RIGHT.x} y2={LUDO_P_RIGHT.y + LUDO_THICK}>
        <stop offset="0%" stopColor="#3a7a22" />
        <stop offset="100%" stopColor="#204f10" />
      </linearGradient>
      <linearGradient id={`${uid}-btop`} gradientUnits="userSpaceOnUse" x1={LUDO_P_TOP.x} y1={LUDO_P_TOP.y} x2={LUDO_P_BOTTOM.x} y2={LUDO_P_BOTTOM.y}>
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#f5f4ee" />
        <stop offset="100%" stopColor="#e8e6db" />
      </linearGradient>
    </>
  );
}

function IsometricLudoBoard3D({ uid, cx, cy, scale = 1 }: { uid: string; cx: number; cy: number; scale?: number }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${scale})`}>
      <path
        d={`M ${LUDO_P_TOP.x} ${LUDO_P_TOP.y + 16} L ${LUDO_P_RIGHT.x + 6} ${LUDO_P_RIGHT.y + 15} L ${LUDO_P_BOTTOM.x} ${LUDO_P_BOTTOM.y + 17} L ${LUDO_P_LEFT.x - 6} ${LUDO_P_LEFT.y + 15} Z`}
        fill="rgba(22, 46, 16, 0.22)"
      />
      <path d={LUDO_LEFT_EDGE} fill={`url(#${uid}-bleft)`} />
      <path d={LUDO_RIGHT_EDGE} fill={`url(#${uid}-bright)`} />
      <path d={LUDO_BOARD_TOP} fill={`url(#${uid}-btop)`} />
      <path d={ludoQuad(0.3, 0.3, 5.7, 5.7)} fill="#2080f0" />
      <path d={ludoQuad(1.1, 1.1, 4.9, 4.9)} fill="#ffffff" />
      <path d={ludoQuad(9.3, 0.3, 14.7, 5.7)} fill="#f4b914" />
      <path d={ludoQuad(10.1, 1.1, 13.9, 4.9)} fill="#ffffff" />
      <path d={ludoQuad(9.3, 9.3, 14.7, 14.7)} fill="#3da818" />
      <path d={ludoQuad(10.1, 10.1, 13.9, 13.9)} fill="#ffffff" />
      <path d={ludoQuad(0.3, 9.3, 5.7, 14.7)} fill="#e32920" />
      <path d={ludoQuad(1.1, 10.1, 4.9, 13.9)} fill="#ffffff" />
      <path d={ludoQuad(7, 1, 8, 6)} fill="#2080f0" />
      <path d={ludoQuad(9, 7, 14, 8)} fill="#f4b914" />
      <path d={ludoQuad(7, 9, 8, 14)} fill="#3da818" />
      <path d={ludoQuad(1, 7, 6, 8)} fill="#e32920" />
      <path d={ludoQuad(8, 1, 9, 2)} fill="#2080f0" />
      <path d={ludoQuad(13, 8, 14, 9)} fill="#f4b914" />
      <path d={ludoQuad(6, 13, 7, 14)} fill="#3da818" />
      <path d={ludoQuad(1, 6, 2, 7)} fill="#e32920" />
      <path d={`M ${LUDO_C_TL.x} ${LUDO_C_TL.y} L ${LUDO_C_TR.x} ${LUDO_C_TR.y} L ${LUDO_C_MID.x} ${LUDO_C_MID.y} Z`} fill="#2080f0" />
      <path d={`M ${LUDO_C_TR.x} ${LUDO_C_TR.y} L ${LUDO_C_BR.x} ${LUDO_C_BR.y} L ${LUDO_C_MID.x} ${LUDO_C_MID.y} Z`} fill="#f4b914" />
      <path d={`M ${LUDO_C_BR.x} ${LUDO_C_BR.y} L ${LUDO_C_BL.x} ${LUDO_C_BL.y} L ${LUDO_C_MID.x} ${LUDO_C_MID.y} Z`} fill="#3da818" />
      <path d={`M ${LUDO_C_BL.x} ${LUDO_C_BL.y} L ${LUDO_C_TL.x} ${LUDO_C_TL.y} L ${LUDO_C_MID.x} ${LUDO_C_MID.y} Z`} fill="#e32920" />
      {LUDO_GRID_LINES.map(({ i, h1, h2, v1, v2 }) => (
        <g key={i}>
          <line x1={h1.x} y1={h1.y} x2={h2.x} y2={h2.y} stroke="rgba(20, 30, 20, 0.14)" strokeWidth={0.7} />
          <line x1={v1.x} y1={v1.y} x2={v2.x} y2={v2.y} stroke="rgba(20, 30, 20, 0.14)" strokeWidth={0.7} />
        </g>
      ))}
      <path d={LUDO_BOARD_TOP} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={2.2} strokeLinejoin="round" />
    </g>
  );
}

export const BrandSparklesArt = memo(function BrandSparklesArt() {
  return (
    <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true" style={{ display: 'block' }}>
      <line x1={3} y1={10} x2={7} y2={2} stroke="#7ec922" strokeWidth={2.4} strokeLinecap="round" />
      <line x1={8} y1={13} x2={16} y2={6} stroke="#9be024" strokeWidth={2.4} strokeLinecap="round" />
      <line x1={10} y1={17} x2={19} y2={15} stroke="#6eb91e" strokeWidth={2.3} strokeLinecap="round" />
    </svg>
  );
});

export const FriendsUnderlineArt = memo(function FriendsUnderlineArt({ width = 104 }: { width?: number }) {
  return (
    <svg width={width} height={10} viewBox={`0 0 ${width} 10`} aria-hidden="true" style={{ display: 'block' }}>
      <path
        d={`M 2 7 Q ${width * 0.48} 1.5 ${width - 3} 5.5`}
        fill="none"
        stroke="#97dc24"
        strokeWidth={3.4}
        strokeLinecap="round"
      />
    </svg>
  );
});

export const HeroLudoSceneArt = memo(function HeroLudoSceneArt({
  width = 195,
  height = 162,
}: {
  width?: number;
  height?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const sc = Math.min(width / 210, height / 172);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <IsometricLudoBoardDefs uid={uid} />
        <PawnDefs uid={uid} />
        <Die3DDefs uid={uid} />
      </defs>
      <g transform={`scale(${sc})`}>
        <IsometricLudoBoard3D uid={uid} cx={112} cy={112} scale={0.94} />
        <Pawn3D uid={uid} x={115} y={88} scale={0.94} color="blue" />
        <Pawn3D uid={uid} x={156} y={102} scale={0.96} color="yellow" />
        <Pawn3D uid={uid} x={78} y={106} scale={1.06} color="red" />
        <Pawn3D uid={uid} x={128} y={120} scale={1.08} color="green" />
        <Die3D uid={uid} x={42} y={42} scale={0.96} rotateDeg={-20.6} />
        <line x1={14} y1={24} x2={6} y2={17} stroke="#f4b41a" strokeWidth={3} strokeLinecap="round" />
        <line x1={11} y1={34} x2={2} y2={32} stroke="#f4b41a" strokeWidth={2.8} strokeLinecap="round" />
        <line x1={16} y1={45} x2={8} y2={49} stroke="#f4b41a" strokeWidth={2.6} strokeLinecap="round" />
      </g>
    </svg>
  );
});

function snlIso(u: number, v: number) {
  const du = u - 2.5;
  const dv = v - 2.5;
  return { x: (du - dv) * 19.2, y: (du + dv) * 10.4 };
}

function snlTilePath(u: number, v: number) {
  const a = snlIso(u, v);
  const b = snlIso(u + 1, v);
  const c = snlIso(u + 1, v + 1);
  const d = snlIso(u, v + 1);
  return `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y} L ${d.x} ${d.y} Z`;
}

const SNL_TOP = snlIso(0, 0);
const SNL_RIGHT = snlIso(5, 0);
const SNL_BOTTOM = snlIso(5, 5);
const SNL_LEFT = snlIso(0, 5);
const SNL_THICK = 9;
const SNL_BOARD_TOP = `M ${SNL_TOP.x} ${SNL_TOP.y} L ${SNL_RIGHT.x} ${SNL_RIGHT.y} L ${SNL_BOTTOM.x} ${SNL_BOTTOM.y} L ${SNL_LEFT.x} ${SNL_LEFT.y} Z`;
const SNL_LEFT_EDGE = `M ${SNL_LEFT.x} ${SNL_LEFT.y} L ${SNL_BOTTOM.x} ${SNL_BOTTOM.y} L ${SNL_BOTTOM.x} ${SNL_BOTTOM.y + SNL_THICK} L ${SNL_LEFT.x} ${SNL_LEFT.y + SNL_THICK} Z`;
const SNL_RIGHT_EDGE = `M ${SNL_BOTTOM.x} ${SNL_BOTTOM.y} L ${SNL_RIGHT.x} ${SNL_RIGHT.y} L ${SNL_RIGHT.x} ${SNL_RIGHT.y + SNL_THICK} L ${SNL_BOTTOM.x} ${SNL_BOTTOM.y + SNL_THICK} Z`;
const SNL_TILE_COLORS = ['#fff5d6', '#dcfce7', '#e0f2fe', '#fef08a', '#fee2e2'];
const SNL_TILES: { key: string; path: string; color: string }[] = [];
for (let row = 0; row < 5; row++) {
  for (let col = 0; col < 5; col++) {
    SNL_TILES.push({
      key: `${row}-${col}`,
      path: snlTilePath(col, row),
      color: SNL_TILE_COLORS[(row * 3 + col * 2) % SNL_TILE_COLORS.length],
    });
  }
}
const LAD_A1 = snlIso(1.2, 4.1);
const LAD_A2 = snlIso(3.4, 1.3);
const LAD_B1 = snlIso(3.7, 4.2);
const LAD_B2 = snlIso(4.4, 2.2);

export const HeroSnlSceneArt = memo(function HeroSnlSceneArt({
  width = 195,
  height = 162,
}: {
  width?: number;
  height?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const sc = Math.min(width / 210, height / 172);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <PawnDefs uid={uid} />
        <Die3DDefs uid={uid} />
        <linearGradient id={`${uid}-sleft`} gradientUnits="userSpaceOnUse" x1={SNL_LEFT.x} y1={SNL_LEFT.y} x2={SNL_BOTTOM.x} y2={SNL_BOTTOM.y + SNL_THICK}>
          <stop offset="0%" stopColor="#b56c24" />
          <stop offset="100%" stopColor="#7a420e" />
        </linearGradient>
        <linearGradient id={`${uid}-sright`} gradientUnits="userSpaceOnUse" x1={SNL_BOTTOM.x} y1={SNL_BOTTOM.y} x2={SNL_RIGHT.x} y2={SNL_RIGHT.y + SNL_THICK}>
          <stop offset="0%" stopColor="#3a7a22" />
          <stop offset="100%" stopColor="#204f10" />
        </linearGradient>
        <linearGradient id={`${uid}-snake`} gradientUnits="userSpaceOnUse" x1="-38" y1="-14" x2="24" y2="34">
          <stop offset="0%" stopColor="#92e634" />
          <stop offset="50%" stopColor="#40a814" />
          <stop offset="100%" stopColor="#1d6108" />
        </linearGradient>
        <radialGradient id={`${uid}-shead`} gradientUnits="userSpaceOnUse" cx="-43" cy="-15" r="12">
          <stop offset="0%" stopColor="#b6f458" />
          <stop offset="50%" stopColor="#5ec41d" />
          <stop offset="100%" stopColor="#29760d" />
        </radialGradient>
      </defs>
      <g transform={`scale(${sc})`}>
        <g transform="translate(112,112) scale(0.94)">
          <path
            d={`M ${SNL_TOP.x} ${SNL_TOP.y + 16} L ${SNL_RIGHT.x + 6} ${SNL_RIGHT.y + 15} L ${SNL_BOTTOM.x} ${SNL_BOTTOM.y + 17} L ${SNL_LEFT.x - 6} ${SNL_LEFT.y + 15} Z`}
            fill="rgba(22, 46, 16, 0.22)"
          />
          <path d={SNL_LEFT_EDGE} fill={`url(#${uid}-sleft)`} />
          <path d={SNL_RIGHT_EDGE} fill={`url(#${uid}-sright)`} />
          {SNL_TILES.map((t) => (
            <path key={t.key} d={t.path} fill={t.color} stroke="rgba(30, 48, 22, 0.16)" strokeWidth={0.9} />
          ))}
          <g>
            <line x1={LAD_A1.x - 5} y1={LAD_A1.y - 2} x2={LAD_A2.x - 5} y2={LAD_A2.y - 2} stroke="#9e5612" strokeWidth={3.8} strokeLinecap="round" />
            <line x1={LAD_A1.x + 6} y1={LAD_A1.y + 3} x2={LAD_A2.x + 6} y2={LAD_A2.y + 3} stroke="#c97822" strokeWidth={3.8} strokeLinecap="round" />
            {[0.2, 0.4, 0.6, 0.8].map((t) => {
              const rx = LAD_A1.x + (LAD_A2.x - LAD_A1.x) * t;
              const ry = LAD_A1.y + (LAD_A2.y - LAD_A1.y) * t;
              return <line key={t} x1={rx - 5} y1={ry - 2} x2={rx + 6} y2={ry + 3} stroke="#e8a446" strokeWidth={2.6} strokeLinecap="round" />;
            })}
          </g>
          <g>
            <line x1={LAD_B1.x - 4} y1={LAD_B1.y - 1} x2={LAD_B2.x - 4} y2={LAD_B2.y - 1} stroke="#9e5612" strokeWidth={3} strokeLinecap="round" />
            <line x1={LAD_B1.x + 4} y1={LAD_B1.y + 2} x2={LAD_B2.x + 4} y2={LAD_B2.y + 2} stroke="#c97822" strokeWidth={3} strokeLinecap="round" />
            {[0.28, 0.56, 0.82].map((t) => {
              const rx = LAD_B1.x + (LAD_B2.x - LAD_B1.x) * t;
              const ry = LAD_B1.y + (LAD_B2.y - LAD_B1.y) * t;
              return <line key={t} x1={rx - 4} y1={ry - 1} x2={rx + 4} y2={ry + 2} stroke="#e8a446" strokeWidth={2.2} strokeLinecap="round" />;
            })}
          </g>
          <path d="M -38 -10 C -12 -24, 16 -2, -4 14 C -24 30, 8 38, 22 24" fill="none" stroke={`url(#${uid}-snake)`} strokeWidth={11} strokeLinecap="round" />
          <path d="M -36 -10 C -12 -22, 13 -2, -4 14 C -21 28, 6 35, 19 24" fill="none" stroke="#d8fc72" strokeOpacity={0.75} strokeWidth={3.5} strokeLinecap="round" />
          <ellipse cx={-41} cy={-12.5} rx={9} ry={6.5} fill={`url(#${uid}-shead)`} />
          <circle cx={-45} cy={-14} r={2.4} fill="#ffffff" />
          <circle cx={-45.5} cy={-14} r={1.2} fill="#121810" />
          <circle cx={-39.5} cy={-13.5} r={2.2} fill="#ffffff" />
          <circle cx={-40} cy={-13.5} r={1.1} fill="#121810" />
          <path d="M -49 -10 L -56 -8 M -53 -9 L -55 -6" fill="none" stroke="#e82b24" strokeWidth={1.3} strokeLinecap="round" />
          <path d={SNL_BOARD_TOP} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={2.2} strokeLinejoin="round" />
        </g>
        <Pawn3D uid={uid} x={144} y={96} scale={0.94} color="blue" />
        <Pawn3D uid={uid} x={96} y={118} scale={1.04} color="red" />
        <Die3D uid={uid} x={42} y={42} scale={0.96} rotateDeg={-20.6} />
        <line x1={14} y1={24} x2={6} y2={17} stroke="#f4b41a" strokeWidth={3} strokeLinecap="round" />
        <line x1={11} y1={34} x2={2} y2={32} stroke="#f4b41a" strokeWidth={2.8} strokeLinecap="round" />
        <line x1={16} y1={45} x2={8} y2={49} stroke="#f4b41a" strokeWidth={2.6} strokeLinecap="round" />
      </g>
    </svg>
  );
});

export const MiniLudoArt = memo(function MiniLudoArt({ size = 56 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const h = size * 0.86;
  const s = size / 64;
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <IsometricLudoBoardDefs uid={uid} />
        <PawnDefs uid={uid} />
      </defs>
      <g transform={`scale(${s})`}>
        <IsometricLudoBoard3D uid={uid} cx={32} cy={32} scale={0.28} />
        <Pawn3D uid={uid} x={31} y={24} scale={0.44} color="blue" />
        <Pawn3D uid={uid} x={34} y={39} scale={0.46} color="green" />
      </g>
    </svg>
  );
});

export const SnakeLadderArt = memo(function SnakeLadderArt({ size = 56 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const h = size * 0.86;
  const s = size / 64;
  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`${uid}-railL`} gradientUnits="userSpaceOnUse" x1="-11" y1="0" x2="-7" y2="0">
          <stop offset="0%" stopColor="#e6a34a" />
          <stop offset="100%" stopColor="#b86c1c" />
        </linearGradient>
        <linearGradient id={`${uid}-railR`} gradientUnits="userSpaceOnUse" x1="7" y1="0" x2="11" y2="0">
          <stop offset="0%" stopColor="#e6a34a" />
          <stop offset="100%" stopColor="#b86c1c" />
        </linearGradient>
        <linearGradient id={`${uid}-coil`} gradientUnits="userSpaceOnUse" x1="10" y1="35" x2="34" y2="48">
          <stop offset="0%" stopColor="#8ce02c" />
          <stop offset="50%" stopColor="#3ea614" />
          <stop offset="100%" stopColor="#216809" />
        </linearGradient>
        <linearGradient id={`${uid}-neck`} gradientUnits="userSpaceOnUse" x1="10" y1="14" x2="24" y2="40">
          <stop offset="0%" stopColor="#98e838" />
          <stop offset="50%" stopColor="#44ae15" />
          <stop offset="100%" stopColor="#25700b" />
        </linearGradient>
        <radialGradient id={`${uid}-head`} gradientUnits="userSpaceOnUse" cx="14" cy="13" r="12">
          <stop offset="0%" stopColor="#b6f458" />
          <stop offset="50%" stopColor="#5ec41d" />
          <stop offset="100%" stopColor="#29760d" />
        </radialGradient>
      </defs>
      <g transform={`scale(${s})`}>
        <ellipse cx={32} cy={49} rx={24} ry={4} fill="rgba(20, 38, 16, 0.16)" />
        <g transform="translate(43,28) rotate(13.75)">
          <rect x={-11} y={-22} width={4.2} height={44} rx={2} fill={`url(#${uid}-railL)`} />
          <rect x={7} y={-22} width={4.2} height={44} rx={2} fill={`url(#${uid}-railR)`} />
          {[-14, -5, 4, 13].map((ry) => (
            <rect key={ry} x={-9} y={ry} width={18} height={3.5} rx={1.6} fill="#e6a34a" />
          ))}
        </g>
        <path d="M 10 42 C 10 35, 32 34, 34 41 C 36 47, 12 49, 10 42 Z" fill={`url(#${uid}-coil)`} />
        <path d="M 14 40 C 12 31, 22 25, 22 18 C 22 14, 14 14, 14 18" fill="none" stroke={`url(#${uid}-neck)`} strokeWidth={10} strokeLinecap="round" />
        <path d="M 16 39 C 16 33, 22 28, 22 22" fill="none" stroke="#d9f976" strokeWidth={3.5} strokeLinecap="round" />
        <ellipse cx={17.5} cy={16} rx={9.5} ry={7} fill={`url(#${uid}-head)`} />
        <circle cx={13} cy={14} r={2.6} fill="#ffffff" />
        <circle cx={12.5} cy={14} r={1.4} fill="#121810" />
        <circle cx={19.5} cy={14.5} r={2.4} fill="#ffffff" />
        <circle cx={19} cy={14.5} r={1.3} fill="#121810" />
        <path d="M 9 18 L 4 20 M 6 19.2 L 4.5 22" fill="none" stroke="#e82b24" strokeWidth={1.3} strokeLinecap="round" />
      </g>
    </svg>
  );
});

export const PlayOnlineBackdropArt = memo(function PlayOnlineBackdropArt({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const uid = useId().replace(/:/g, '');
  if (width <= 0 || height <= 0) return null;
  const dieCx = width - 66;
  const dieCy = height * 0.56;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`${uid}-bg`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2={height}>
            <stop offset="0%" stopColor="#0b3211" />
            <stop offset="35%" stopColor="#144c19" />
            <stop offset="72%" stopColor="#256e1e" />
            <stop offset="100%" stopColor="#103e14" />
          </linearGradient>
          <radialGradient id={`${uid}-spot`} gradientUnits="userSpaceOnUse" cx={dieCx} cy={dieCy - 4} r="78">
            <stop offset="0%" stopColor="rgba(182, 248, 60, 0.38)" />
            <stop offset="50%" stopColor="rgba(124, 210, 36, 0.12)" />
            <stop offset="100%" stopColor="rgba(20, 76, 25, 0)" />
          </radialGradient>
          <linearGradient id={`${uid}-ped`} gradientUnits="userSpaceOnUse" x1="0" y1="-20" x2="0" y2="4">
            <stop offset="0%" stopColor="#2f8320" />
            <stop offset="50%" stopColor="#164d14" />
            <stop offset="100%" stopColor="#0b2d0d" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} gradientUnits="userSpaceOnUse" x1="-39" y1="-20" x2="39" y2="-20">
            <stop offset="0%" stopColor="#76cf24" />
            <stop offset="50%" stopColor="#d4ff58" />
            <stop offset="100%" stopColor="#76cf24" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} rx={22} fill={`url(#${uid}-bg)`} />
        <circle cx={dieCx} cy={dieCy - 4} r={78} fill={`url(#${uid}-spot)`} />
        <g transform={`translate(${dieCx},${height - 2})`}>
          <path d="M -38 -20 L 38 -20 L 46 4 L -46 4 Z" fill={`url(#${uid}-ped)`} />
          <ellipse cx={0} cy={-20} rx={39} ry={7} fill={`url(#${uid}-rim)`} />
          <ellipse cx={0} cy={-20} rx={32} ry={4.5} fill="#3a8a1e" />
        </g>
        <g transform={`translate(${dieCx - 38},${dieCy - 6})`} opacity={0.85}>
          <path d="M 4 18 Q -4 6 -2 -8" fill="none" stroke="#b4e84c" strokeWidth={1.6} />
          <ellipse cx={-6.5} cy={-4.25} rx={3.5} ry={1.75} fill="#c8f262" />
          <ellipse cx={-7.25} cy={3.9} rx={3.75} ry={1.9} fill="#b4e84c" />
          <ellipse cx={-5.5} cy={11.75} rx={3.5} ry={1.75} fill="#9ad634" />
        </g>
        <g transform={`translate(${dieCx + 38},${dieCy - 6}) scale(-1,1)`} opacity={0.85}>
          <path d="M 4 18 Q -4 6 -2 -8" fill="none" stroke="#b4e84c" strokeWidth={1.6} />
          <ellipse cx={-6.5} cy={-4.25} rx={3.5} ry={1.75} fill="#c8f262" />
          <ellipse cx={-7.25} cy={3.9} rx={3.75} ry={1.9} fill="#b4e84c" />
          <ellipse cx={-5.5} cy={11.75} rx={3.5} ry={1.75} fill="#9ad634" />
        </g>
        {[
          { x: dieCx - 42, y: 24, r: 3.5 },
          { x: dieCx + 36, y: 30, r: 4 },
          { x: dieCx + 46, y: 64, r: 2.5 },
        ].map((sp, idx) => (
          <path
            key={idx}
            d={`M ${sp.x} ${sp.y - sp.r} Q ${sp.x} ${sp.y} ${sp.x + sp.r} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y + sp.r} Q ${sp.x} ${sp.y} ${sp.x - sp.r} ${sp.y} Q ${sp.x} ${sp.y} ${sp.x} ${sp.y - sp.r} Z`}
            fill="#fff6a8"
          />
        ))}
        <rect
          x={1.25}
          y={1.25}
          width={width - 2.5}
          height={height - 2.5}
          rx={20.8}
          fill="none"
          stroke="#76d22a"
          strokeWidth={2.4}
        />
      </svg>
    </View>
  );
});

export const VsComputerArt = memo(function VsComputerArt({
  width,
  height,
  dark,
}: {
  width: number;
  height: number;
  dark: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  if (width <= 0 || height <= 0) return null;
  const cx = width * 0.5;
  const artScale = Math.min(1, Math.max(0.76, (height - 46) / 118));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <IsometricLudoBoardDefs uid={uid} />
          <PawnDefs uid={uid} />
          <linearGradient id={`${uid}-bg`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
            <stop offset="0%" stopColor={dark ? '#2d2419' : '#ffefd6'} />
            <stop offset="50%" stopColor={dark ? '#251d14' : '#fde0b6'} />
            <stop offset="100%" stopColor={dark ? '#1f1811' : '#fcead1'} />
          </linearGradient>
          <radialGradient id={`${uid}-ant`} gradientUnits="userSpaceOnUse" cx="-1" cy="-37.5" r="5">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#88dc2c" />
            <stop offset="100%" stopColor="#3c8612" />
          </radialGradient>
          <linearGradient id={`${uid}-earL`} gradientUnits="userSpaceOnUse" x1="-28" y1="-14" x2="-21" y2="0">
            <stop offset="0%" stopColor="#7cd626" />
            <stop offset="100%" stopColor="#2e7810" />
          </linearGradient>
          <linearGradient id={`${uid}-earR`} gradientUnits="userSpaceOnUse" x1="21" y1="-14" x2="28" y2="0">
            <stop offset="0%" stopColor="#7cd626" />
            <stop offset="100%" stopColor="#2e7810" />
          </linearGradient>
          <linearGradient id={`${uid}-torso`} gradientUnits="userSpaceOnUse" x1="-16" y1="7" x2="16" y2="29">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#e6e4dc" />
            <stop offset="100%" stopColor="#c6c4ba" />
          </linearGradient>
          <linearGradient id={`${uid}-head`} gradientUnits="userSpaceOnUse" x1="-16" y1="-25" x2="18" y2="9">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#f2f0e8" />
            <stop offset="100%" stopColor="#d5d2c7" />
          </linearGradient>
          <linearGradient id={`${uid}-visor`} gradientUnits="userSpaceOnUse" x1="0" y1="-18" x2="0" y2="3">
            <stop offset="0%" stopColor="#1d261c" />
            <stop offset="100%" stopColor="#0e140e" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} rx={20} fill={`url(#${uid}-bg)`} />
        <g transform="translate(22,28) rotate(-10.3)" opacity={dark ? 0.12 : 0.16}>
          <path d="M -11 6 L -14 -5 L -5 0 L 0 -8 L 5 0 L 14 -5 L 11 6 Z" fill="#c48a46" />
        </g>
        <circle cx={width - 24} cy={38} r={2.1} fill="rgba(255,255,255,0.8)" />
        <path
          d={`M ${width - 34} 20 Q ${width - 34} 25 ${width - 29} 25 Q ${width - 34} 25 ${width - 34} 30 Q ${width - 34} 25 ${width - 39} 25 Q ${width - 34} 25 ${width - 34} 20 Z`}
          fill="rgba(255,255,255,0.85)"
        />
        <g transform={`translate(${cx},6) scale(${artScale})`}>
          <g transform="translate(-10,44)">
            <line x1={0} y1={-25} x2={0} y2={-34} stroke="#96a394" strokeWidth={2.4} strokeLinecap="round" />
            <circle cx={0} cy={-36} r={4.2} fill={`url(#${uid}-ant)`} />
            <rect x={-28} y={-14} width={7} height={15} rx={3.5} fill={`url(#${uid}-earL)`} />
            <rect x={21} y={-14} width={7} height={15} rx={3.5} fill={`url(#${uid}-earR)`} />
            <rect x={-16} y={7} width={32} height={22} rx={10} fill={`url(#${uid}-torso)`} />
            <rect x={-23} y={-25} width={46} height={34} rx={16} fill={`url(#${uid}-head)`} />
            <rect x={-17.5} y={-18} width={35} height={21} rx={10} fill={`url(#${uid}-visor)`} />
            <path d="M -11 -8 Q -8 -12.5 -5 -8" fill="none" stroke="#a4f438" strokeWidth={2.4} strokeLinecap="round" />
            <path d="M 5 -8 Q 8 -12.5 11 -8" fill="none" stroke="#a4f438" strokeWidth={2.4} strokeLinecap="round" />
            <path d="M -5 -3 Q 0 1 5 -3" fill="none" stroke="#a4f438" strokeWidth={2} strokeLinecap="round" />
          </g>
          <IsometricLudoBoard3D uid={uid} cx={8} cy={80} scale={0.44} />
          <Pawn3D uid={uid} x={12} y={66} scale={0.42} color="blue" />
          <Pawn3D uid={uid} x={28} y={76} scale={0.44} color="red" />
          <Pawn3D uid={uid} x={-4} y={82} scale={0.44} color="green" />
        </g>
        <rect
          x={0.75}
          y={0.75}
          width={width - 1.5}
          height={height - 1.5}
          rx={19.25}
          fill="none"
          stroke={dark ? 'rgba(240, 200, 140, 0.25)' : '#eed0a4'}
          strokeWidth={1.5}
        />
      </svg>
    </View>
  );
});

export const PassAndPlayArt = memo(function PassAndPlayArt({
  width,
  height,
  dark,
}: {
  width: number;
  height: number;
  dark: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  if (width <= 0 || height <= 0) return null;
  const cx = width * 0.5;
  const artScale = Math.min(1, Math.max(0.76, (height - 46) / 118));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <PawnDefs uid={uid} />
          <linearGradient id={`${uid}-bg`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
            <stop offset="0%" stopColor={dark ? '#162234' : '#eef6ff'} />
            <stop offset="50%" stopColor={dark ? '#131d2d' : '#d4e8ff'} />
            <stop offset="100%" stopColor={dark ? '#111827' : '#e4f0ff'} />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={width} height={height} rx={20} fill={`url(#${uid}-bg)`} />
        <g transform={`translate(${width - 28},24)`} opacity={dark ? 0.14 : 0.18}>
          <circle cx={-5} cy={-4} r={5} fill="#4e80c8" />
          <path d="M -13 10 C -13 4, -9 2, -5 2 C -1 2, 3 4, 3 10 Z" fill="#4e80c8" />
          <circle cx={6} cy={-2} r={4} fill="#4e80c8" />
          <path d="M 1 10 C 1 5, 3.5 3.5, 6 3.5 C 8.5 3.5, 11 5, 11 10 Z" fill="#4e80c8" />
        </g>
        <g transform={`translate(${cx},4) scale(${artScale})`}>
          <path d="M 0 56 L 52 80 L 0 104 L -52 80 Z" fill={dark ? 'rgba(90, 160, 255, 0.14)' : 'rgba(130, 186, 255, 0.28)'} />
          <path d="M 0 64 L 36 80 L 0 96 L -36 80 Z" fill={dark ? 'rgba(140, 195, 255, 0.14)' : 'rgba(255, 255, 255, 0.55)'} />
          <line x1={-10} y1={30} x2={-14} y2={18} stroke="#f4b41a" strokeWidth={2.8} strokeLinecap="round" />
          <line x1={2} y1={27} x2={4} y2={15} stroke="#f4b41a" strokeWidth={2.8} strokeLinecap="round" />
          <line x1={14} y1={31} x2={20} y2={20} stroke="#f4b41a" strokeWidth={2.8} strokeLinecap="round" />
          <line x1={-46} y1={52} x2={-54} y2={45} stroke="#f4b41a" strokeWidth={2.6} strokeLinecap="round" />
          <line x1={-48} y1={61} x2={-57} y2={60} stroke="#f4b41a" strokeWidth={2.6} strokeLinecap="round" />
          <Pawn3D uid={uid} x={-24} y={80} scale={1.15} color="blue" />
          <Pawn3D uid={uid} x={22} y={83} scale={1.15} color="red" />
        </g>
        <rect
          x={0.75}
          y={0.75}
          width={width - 1.5}
          height={height - 1.5}
          rx={19.25}
          fill="none"
          stroke={dark ? 'rgba(140, 190, 255, 0.25)' : '#b5d4fa'}
          strokeWidth={1.5}
        />
      </svg>
    </View>
  );
});
