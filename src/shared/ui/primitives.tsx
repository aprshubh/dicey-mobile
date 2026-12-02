import type { ReactNode } from 'react';
import { Text, View, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { RaisedButton } from './RaisedButton';
import { forest, forestLime, ink, lime, limeBorder, useTheme } from './theme';

export function Label({
  children,
  size = 16,
  color,
  bold = false,
  mono = false,
  style,
  numberOfLines,
  accessibilityRole,
  accessibilityLiveRegion,
}: {
  numberOfLines?: number;
  children: ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  mono?: boolean;
  style?: TextStyle;
  accessibilityRole?: TextProps['accessibilityRole'];
  accessibilityLiveRegion?: TextProps['accessibilityLiveRegion'];
}) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion={accessibilityLiveRegion}
      numberOfLines={numberOfLines}
      style={[
        {
          fontSize: size,
          color: color ?? t.ink,
          fontFamily: mono
            ? 'JetBrainsMono_600SemiBold'
            : bold
              ? 'SpaceGrotesk_700Bold'
              : 'SpaceGrotesk_500Medium',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({
  children,
  fill,
  borderColor,
  style,
}: {
  children: ReactNode;
  fill?: string;
  borderColor?: string;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderColor: borderColor ?? t.line,
          borderWidth: 1.2,
          borderRadius: 20,
          padding: 15,
          gap: 10,
          backgroundColor: fill ?? t.surface,
          shadowColor: '#1b2c15',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: t.dark ? 0.22 : 0.07,
          shadowRadius: 10,
          elevation: 3,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Btn({
  title,
  onPress,
  accent,
  disabled,
  style,
  label,
  selected,
  compact = false,
}: {
  title: string;
  onPress: () => void;
  accent?: string;
  disabled?: boolean;
  style?: ViewStyle;
  label?: string;
  selected?: boolean;
  compact?: boolean;
}) {
  const t = useTheme();
  const isLime = accent === lime;
  const isForestSelected = selected && !accent;
  const fill = isForestSelected ? forest : (accent ?? t.surface);
  const edge = isLime
    ? forestLime
    : isForestSelected
      ? limeBorder
      : accent
        ? 'rgba(0,0,0,0.16)'
        : t.line;
  const textColor = isLime
    ? '#111a08'
    : isForestSelected
      ? '#ffffff'
      : accent
        ? ink
        : t.ink;

  return (
    <RaisedButton
      accessibilityLabel={label ?? title}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={{ disabled: !!disabled, checked: selected }}
      disabled={disabled}
      onPress={onPress}
      fill={fill}
      edge={edge}
      radius={compact ? 12 : 14}
      depth={isLime || isForestSelected ? 2 : 1}
      style={style}
      faceStyle={{
        minWidth: 42,
        minHeight: compact ? 38 : 46,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: compact ? 12 : 16,
        paddingVertical: compact ? 6 : 10,
      }}
    >
      <Label bold size={compact ? 13.5 : 15} color={textColor}>
        {title}
      </Label>
    </RaisedButton>
  );
}

const AVATAR_COLORS = ['#ea536b', '#2e8814', '#1d76e8', '#e59a0e', '#8b52e0', '#189a87'];

export function AvatarCircle({
  name,
  size = 38,
  color,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  const trimmed = name.trim();
  const initial = (trimmed[0] ?? '?').toUpperCase();
  const hash = trimmed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bg = color ?? AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Label bold size={Math.round(size * 0.44)} color="#ffffff">
        {initial}
      </Label>
    </View>
  );
}

export function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: 'peach' | 'mint' | 'sky';
}) {
  const t = useTheme();
  const bg = tone === 'peach' ? t.peachBg : tone === 'mint' ? t.mintBg : t.skyBg;
  const border =
    tone === 'peach' ? t.peachBorder : tone === 'mint' ? t.mintBorder : t.skyBorder;
  return (
    <View
      style={{
        flex: 1,
        minWidth: 90,
        backgroundColor: bg,
        borderColor: border,
        borderWidth: 1.2,
        borderRadius: 16,
        paddingVertical: 11,
        paddingHorizontal: 12,
        gap: 2,
      }}
    >
      <Label bold size={20}>
        {value}
      </Label>
      <Label size={11.5} color={t.soft}>
        {label}
      </Label>
    </View>
  );
}

export function PillBadge({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.softGreen,
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 3,
      }}
    >
      <Label bold size={11.5} color={t.softGreenInk}>
        {text}
      </Label>
    </View>
  );
}
