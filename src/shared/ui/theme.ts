import { useColorScheme, type ViewStyle } from 'react-native';
import { usePrefs } from '../../features/settings/preferences';

export const lime = '#b3f218';
export const limeBorder = '#8ee024';
export const ink = '#141916';
export const forest = '#1f5d10';
export const forestMid = '#2c6812';
export const forestLime = '#d2ff62';

export interface AppTheme {
  readonly dark: boolean;
  readonly bg: string;
  readonly surface: string;
  readonly muted: string;
  readonly softGreen: string;
  readonly softGreenInk: string;
  readonly peachBg: string;
  readonly peachBorder: string;
  readonly skyBg: string;
  readonly skyBorder: string;
  readonly mintBg: string;
  readonly mintBorder: string;
  readonly ink: string;
  readonly soft: string;
  readonly line: string;
  readonly divider: string;
  readonly danger: string;
  readonly dangerEdge: string;
  readonly dangerBg: string;
  readonly dangerBorder: string;
  readonly warning: string;
  readonly warningBg: string;
  readonly warningBorder: string;
  readonly overlay: string;
  readonly skeleton: string;
  readonly skeletonHighlight: string;
}

export const LIGHT_THEME: AppTheme = Object.freeze({
  dark: false,
  bg: '#faf7ef',
  surface: '#ffffff',
  muted: '#f2efe4',
  softGreen: '#e4f2d0',
  softGreenInk: '#2c6812',
  peachBg: '#ffefd6',
  peachBorder: '#eed0a4',
  skyBg: '#e8f3ff',
  skyBorder: '#b8d5fb',
  mintBg: '#e9f7d6',
  mintBorder: '#c2e68f',
  ink,
  soft: '#586259',
  line: '#e2e8d7',
  divider: '#e5e3d8',
  danger: '#dc2626',
  dangerEdge: '#991b1b',
  dangerBg: '#fef2f2',
  dangerBorder: '#fecaca',
  warning: '#b45309',
  warningBg: '#fffbeb',
  warningBorder: '#fde68a',
  overlay: 'rgba(14, 24, 12, 0.56)',
  skeleton: '#e9e6db',
  skeletonHighlight: '#f4f1e8',
});

export const DARK_THEME: AppTheme = Object.freeze({
  dark: true,
  bg: '#121613',
  surface: '#1c221d',
  muted: '#242c26',
  softGreen: 'rgba(142, 224, 36, 0.16)',
  softGreenInk: '#a8eb34',
  peachBg: '#2a2218',
  peachBorder: 'rgba(240, 200, 140, 0.24)',
  skyBg: '#162234',
  skyBorder: 'rgba(140, 190, 255, 0.24)',
  mintBg: '#182a1a',
  mintBorder: 'rgba(142, 224, 36, 0.26)',
  ink: '#f4f6f2',
  soft: '#a5b0a6',
  line: '#2d372f',
  divider: '#2a342c',
  danger: '#ef4444',
  dangerEdge: '#b91c1c',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  dangerBorder: 'rgba(239, 68, 68, 0.32)',
  warning: '#fbbf24',
  warningBg: 'rgba(251, 191, 36, 0.14)',
  warningBorder: 'rgba(251, 191, 36, 0.3)',
  overlay: 'rgba(5, 10, 6, 0.78)',
  skeleton: '#232b25',
  skeletonHighlight: '#2d3730',
});

/**
 * Returns a referentially stable theme object for the active color scheme.
 */
export function useTheme(): AppTheme {
  const setting = usePrefs((s) => s.theme);
  const system = useColorScheme();
  const dark = setting === 'Dark' || (setting === 'System' && system === 'dark');
  return dark ? DARK_THEME : LIGHT_THEME;
}

export const row: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
};
