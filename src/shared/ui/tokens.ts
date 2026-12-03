import { Easing } from 'react-native-reanimated';

/**
 * 4-point spacing scale. Avoid arbitrary off-grid numbers (e.g. 13, 17, 19).
 */
export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  giant: 64,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 8,
  input: 12,
  iconButton: 12,
  md: 14,
  button: 14,
  lg: 16,
  card: 20,
  xl: 20,
  xxl: 28,
  sheet: 28,
  pill: 999,
} as const;

export const BUTTON_HEIGHT = {
  small: 36,
  regular: 44,
  large: 52,
} as const;

export const HEADER_HEIGHT = 56;
export const BOTTOM_NAV_HEIGHT = 64;

export const FONT_SIZE = {
  micro: 10,
  caption: 12,
  footnote: 12,
  subhead: 14,
  body: 15,
  cardTitle: 16,
  sectionTitle: 18,
  title3: 18,
  title2: 20,
  title1: 24,
  display: 32,
} as const;

export const TOUCH_TARGET = {
  min: 48,
  compact: 36,
  icon: 44,
} as const;

export const OPACITY = {
  disabled: 0.48,
  pressed: 0.78,
  muted: 0.65,
  backdropLight: 0.48,
  backdropDark: 0.74,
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
  horizontal: 20,
  top: 16,
  maxWidth: 620,
  homeMaxWidth: 440,
  tableMaxWidth: 560,
} as const;

export const MOTION = {
  duration: {
    pressIn: 120,
    pressOut: 160,
    toggle: 180,
    screen: 240,
    sheet: 280,
    modal: 220,
    toast: 200,
    expand: 200,
    crossfade: 240,
    skeleton: 1100,
  },
  spring: {
    pressIn: { damping: 20, stiffness: 400, mass: 0.55 },
    pressOut: { damping: 18, stiffness: 300, mass: 0.65 },
    cardIn: { damping: 22, stiffness: 340, mass: 0.6 },
    cardOut: { damping: 18, stiffness: 280, mass: 0.68 },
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
