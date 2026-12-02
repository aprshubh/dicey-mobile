import { useColorScheme, type ViewStyle } from 'react-native';
import { usePrefs } from '../../features/settings/preferences';

export const lime = '#b3f218';
export const limeBorder = '#8ee024';
export const ink = '#141916';
export const forest = '#1f5d10';
export const forestMid = '#2c6812';
export const forestLime = '#d2ff62';

export function useTheme() {
  const setting = usePrefs((s) => s.theme);
  const system = useColorScheme();
  const dark = setting === 'Dark' || (setting === 'System' && system === 'dark');
  return {
    dark,
    bg: dark ? '#121613' : '#faf7ef',
    surface: dark ? '#1c221d' : '#ffffff',
    muted: dark ? '#242c26' : '#f2efe4',
    softGreen: dark ? 'rgba(142, 224, 36, 0.16)' : '#e4f2d0',
    softGreenInk: dark ? '#a8eb34' : '#2c6812',
    peachBg: dark ? '#2a2218' : '#ffefd6',
    peachBorder: dark ? 'rgba(240, 200, 140, 0.24)' : '#eed0a4',
    skyBg: dark ? '#162234' : '#e8f3ff',
    skyBorder: dark ? 'rgba(140, 190, 255, 0.24)' : '#b8d5fb',
    mintBg: dark ? '#182a1a' : '#e9f7d6',
    mintBorder: dark ? 'rgba(142, 224, 36, 0.26)' : '#c2e68f',
    ink: dark ? '#f4f6f2' : ink,
    soft: dark ? '#a5b0a6' : '#586259',
    line: dark ? '#2d372f' : '#e2e8d7',
    divider: dark ? '#2a342c' : '#e5e3d8',
  };
}

export const row: ViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
};
