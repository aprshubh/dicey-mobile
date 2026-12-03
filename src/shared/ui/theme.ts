import { useColorScheme, type ViewStyle } from 'react-native';
import { usePrefs } from '../../features/settings/preferences';

/**
 * Refined Dicey brand accent tokens.
 * Primary CTA uses controlled lime (#C4F238) on neutral surfaces.
 */
export const lime = '#C4F238';
export const limePressed = '#AFD92D';
export const limeBorder = '#A8D826';
export const ink = '#19211B';
export const forest = '#1F5D10';
export const forestMid = '#2C6812';
export const forestLime = '#D2FF62';

export interface AppTheme {
  readonly dark: boolean;
  readonly bg: string;
  readonly surface: string;
  readonly muted: string;
  readonly primary: string;
  readonly primaryPressed: string;
  readonly primaryInk: string;
  readonly softGreen: string;
  readonly softGreenInk: string;
  readonly softGreenBorder: string;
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
  readonly success: string;
  readonly info: string;
  readonly infoBg: string;
  readonly infoBorder: string;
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

/**
 * Light theme — Warm neutral.
 */
export const LIGHT_THEME: AppTheme = Object.freeze({
  dark: false,
  bg: '#F6F5F0',
  surface: '#FFFFFF',
  muted: '#ECEEE8',
  primary: lime,
  primaryPressed: limePressed,
  primaryInk: ink,
  softGreen: '#EAF5D0',
  softGreenInk: '#285C12',
  softGreenBorder: '#CBE396',
  peachBg: '#FFF1DC',
  peachBorder: '#EED6B0',
  skyBg: '#EAF3FF',
  skyBorder: '#C0D8FA',
  mintBg: '#EAF5D0',
  mintBorder: '#C7E393',
  ink,
  soft: '#646B63',
  line: '#DDE1D8',
  divider: '#E5E8E0',
  success: '#16A34A',
  info: '#2563EB',
  infoBg: '#EFF6FF',
  infoBorder: '#BFDBFE',
  danger: '#DC2626',
  dangerEdge: '#B91C1C',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  overlay: 'rgba(17, 19, 21, 0.48)',
  skeleton: '#E6E8E2',
  skeletonHighlight: '#F0F1EC',
});

/**
 * Dark theme — Soft graphite.
 */
export const DARK_THEME: AppTheme = Object.freeze({
  dark: true,
  bg: '#111315',
  surface: '#1B1E21',
  muted: '#25292D',
  primary: lime,
  primaryPressed: limePressed,
  primaryInk: ink,
  softGreen: '#2B3820',
  softGreenInk: '#C4F238',
  softGreenBorder: '#43592E',
  peachBg: '#27211A',
  peachBorder: '#463A2B',
  skyBg: '#182332',
  skyBorder: '#2A3F5B',
  mintBg: '#1F2C19',
  mintBorder: '#39522B',
  ink: '#F4F5F0',
  soft: '#A1A8A0',
  line: '#34393D',
  divider: '#2A2F33',
  success: '#22C55E',
  info: '#3B82F6',
  infoBg: 'rgba(37, 99, 235, 0.16)',
  infoBorder: 'rgba(59, 130, 246, 0.32)',
  danger: '#EF4444',
  dangerEdge: '#DC2626',
  dangerBg: 'rgba(220, 38, 38, 0.16)',
  dangerBorder: 'rgba(239, 68, 68, 0.34)',
  warning: '#F59E0B',
  warningBg: 'rgba(217, 119, 6, 0.16)',
  warningBorder: 'rgba(245, 158, 11, 0.32)',
  overlay: 'rgba(5, 7, 9, 0.74)',
  skeleton: '#23272B',
  skeletonHighlight: '#2E3338',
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
