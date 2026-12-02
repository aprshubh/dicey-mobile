import { Easing } from 'react-native-reanimated';

export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  pill: 999,
} as const;

export const FONT_SIZE = {
  micro: 10,
  caption: 11.5,
  footnote: 12.5,
  subhead: 14,
  body: 15.5,
  title3: 17.5,
  title2: 20,
  title1: 24,
  display: 29,
} as const;

export const TOUCH_TARGET = {
  min: 48,
  compact: 38,
  icon: 40,
} as const;

export const OPACITY = {
  disabled: 0.48,
  pressed: 0.78,
  muted: 0.65,
  backdropLight: 0.52,
  backdropDark: 0.76,
} as const;

export const Z_INDEX = {
  base: 0,
  board: 5,
  tray: 10,
  activeTray: 20,
  bubble: 30,
  notice: 40,
  toast: 60,
  overlay: 100,
} as const;

export const SCREEN_PADDING = {
  horizontal: 16,
  top: 16,
  maxWidth: 620,
  homeMaxWidth: 440,
  tableMaxWidth: 560,
} as const;

export const MOTION = {
  duration: {
    pressIn: 90,
    pressOut: 180,
    toggle: 175,
    screen: 260,
    modal: 220,
    toast: 200,
    expand: 200,
    crossfade: 260,
    skeleton: 1100,
  },
  spring: {
    pressIn: { damping: 18, stiffness: 380, mass: 0.55 },
    pressOut: { damping: 16, stiffness: 280, mass: 0.65 },
    cardIn: { damping: 20, stiffness: 340, mass: 0.6 },
    cardOut: { damping: 17, stiffness: 260, mass: 0.7 },
    sheet: { damping: 26, stiffness: 300, mass: 0.8 },
  },
  easing: {
    out: Easing.out(Easing.cubic),
    inOut: Easing.bezier(0.42, 0, 0.58, 1),
    smooth: Easing.bezier(0.42, 0, 0.22, 1),
  },
} as const;

/**
 * Computes symmetric hitSlop to guarantee at least a 48dp touch target
 * without inflating visual dimensions of compact controls.
 */
export function minTouchSlop(width: number, height: number = width) {
  const horizontal = Math.max(0, Math.ceil((TOUCH_TARGET.min - width) / 2));
  const vertical = Math.max(0, Math.ceil((TOUCH_TARGET.min - height) / 2));
  if (horizontal === 0 && vertical === 0) return undefined;
  return { top: vertical, bottom: vertical, left: horizontal, right: horizontal };
}
