import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { RaisedButton, type HapticKind } from './RaisedButton';
import { hapticSelect } from './haptics';
import { ink, lime, limeBorder, useTheme } from './theme';
import { BUTTON_HEIGHT, minTouchSlop, RADIUS, SPACING } from './tokens';

const COMPACT_HIT_SLOP = minTouchSlop(44, BUTTON_HEIGHT.small);
const ICON_BTN_HIT_SLOP = minTouchSlop(44, 44);

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'large' | 'regular' | 'small';

export function Label({
  children,
  size = 15,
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
  style?: StyleProp<TextStyle>;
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
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderColor: borderColor ?? t.line,
          borderWidth: 1,
          borderRadius: RADIUS.card,
          padding: SPACING.lg,
          gap: SPACING.md,
          backgroundColor: fill ?? t.surface,
          shadowColor: '#111315',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: t.dark ? 0.16 : 0.04,
          shadowRadius: 8,
          elevation: t.dark ? 1 : 2,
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
  variant,
  size,
  accent,
  disabled,
  loading = false,
  danger = false,
  style,
  label,
  selected,
  compact = false,
  haptic,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  accent?: string;
  disabled?: boolean;
  loading?: boolean;
  danger?: boolean;
  style?: ViewStyle;
  label?: string;
  selected?: boolean;
  compact?: boolean;
  haptic?: HapticKind;
}) {
  const t = useTheme();
  const resolvedVariant: ButtonVariant =
    variant ??
    (danger ? 'destructive' : accent === lime ? 'primary' : 'outline');
  const resolvedSize: ButtonSize = size ?? (compact ? 'small' : 'regular');

  const isPrimary = resolvedVariant === 'primary';
  const isDestructive = resolvedVariant === 'destructive';
  const isSecondary = resolvedVariant === 'secondary';
  const isGhost = resolvedVariant === 'ghost';
  const isSelected = !!selected && !accent && !isPrimary && !isDestructive;

  const fill = isDestructive
    ? t.danger
    : isPrimary
      ? t.primary
      : isSelected
        ? t.softGreen
        : isSecondary
          ? t.muted
          : isGhost
            ? 'transparent'
            : (accent ?? t.surface);

  const edge = isDestructive
    ? t.dangerEdge
    : isPrimary
      ? limeBorder
      : isSelected
        ? t.softGreenBorder
        : isGhost
          ? 'transparent'
          : accent
            ? 'rgba(0,0,0,0.14)'
            : t.line;

  const textColor = isDestructive
    ? '#FFFFFF'
    : isPrimary
      ? t.primaryInk
      : isSelected
        ? t.softGreenInk
        : isGhost
          ? t.softGreenInk
          : accent
            ? ink
            : t.ink;

  const height =
    resolvedSize === 'large'
      ? BUTTON_HEIGHT.large
      : resolvedSize === 'small'
        ? BUTTON_HEIGHT.small
        : BUTTON_HEIGHT.regular;

  const radius = resolvedSize === 'small' ? RADIUS.iconButton : RADIUS.button;
  const fontSize = resolvedSize === 'small' ? 13.5 : resolvedSize === 'large' ? 16 : 15;
  const paddingHorizontal = resolvedSize === 'small' ? SPACING.md : SPACING.lg;
  const isDisabled = !!disabled || loading;

  return (
    <RaisedButton
      accessibilityLabel={label ?? title}
      accessibilityRole={selected === undefined ? 'button' : 'radio'}
      accessibilityState={{ disabled: isDisabled, busy: loading, checked: selected }}
      disabled={isDisabled}
      hitSlop={resolvedSize === 'small' ? COMPACT_HIT_SLOP : undefined}
      haptic={haptic ?? (isPrimary ? 'primary' : undefined)}
      onPress={onPress}
      fill={fill}
      edge={edge}
      radius={radius}
      depth={isGhost || isSecondary ? 0 : isPrimary || isDestructive ? 2 : 1}
      style={style}
      faceStyle={{
        minWidth: 44,
        minHeight: height,
        flexDirection: 'row',
        gap: SPACING.sm,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal,
        paddingVertical: resolvedSize === 'small' ? 6 : 10,
      }}
    >
      {loading && <ActivityIndicator size="small" color={textColor} />}
      <Label bold size={fontSize} color={textColor} numberOfLines={1}>
        {title}
      </Label>
    </RaisedButton>
  );
}

export function IconButton({
  children,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size = 44,
  disabled = false,
  debounceMs = 0,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'surface' | 'muted' | 'ghost';
  size?: number;
  disabled?: boolean;
  debounceMs?: number;
  style?: ViewStyle;
}) {
  const t = useTheme();
  const fill =
    variant === 'ghost' ? 'transparent' : variant === 'muted' ? t.muted : t.surface;
  const edge = variant === 'ghost' ? 'transparent' : t.line;

  return (
    <RaisedButton
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={size < 48 ? ICON_BTN_HIT_SLOP : undefined}
      fill={fill}
      edge={edge}
      radius={RADIUS.iconButton}
      depth={variant === 'surface' ? 1 : 0}
      debounceMs={debounceMs}
      onPress={onPress}
      style={style}
      faceStyle={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </RaisedButton>
  );
}

export function SegmentedControl<T extends string | number>({
  values,
  value,
  onChange,
  format = String,
  accessibilityLabel,
  counts,
  compact = false,
}: {
  values: readonly T[];
  value: T;
  onChange: (next: T) => void;
  format?: (v: T) => string;
  accessibilityLabel?: string;
  counts?: Partial<Record<string, number>>;
  compact?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[
        segStyles.track,
        {
          backgroundColor: t.muted,
          borderColor: t.line,
        },
      ]}
    >
      {values.map((item) => {
        const selected = item === value;
        const count = counts?.[String(item)] ?? 0;
        const text = count > 0 ? `${format(item)} (${count})` : format(item);
        return (
          <Pressable
            key={String(item)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            onPress={() => {
              if (!selected) {
                hapticSelect();
                onChange(item);
              }
            }}
            style={({ pressed }) => [
              segStyles.segment,
              compact && segStyles.segmentCompact,
              selected && [
                segStyles.segmentActive,
                {
                  backgroundColor: t.surface,
                  borderColor: t.line,
                  shadowOpacity: t.dark ? 0.18 : 0.06,
                },
              ],
              pressed && !selected && { opacity: 0.72 },
            ]}
          >
            <Label
              bold={selected}
              size={compact ? 13 : 13.5}
              color={selected ? t.ink : t.soft}
              numberOfLines={1}
            >
              {text}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

const segStyles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.sm + 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentCompact: {
    minHeight: 34,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  segmentActive: {
    shadowColor: '#111315',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 1,
  },
});

const AVATAR_COLORS = ['#EF4444', '#22C55E', '#2196F3', '#F5B82E', '#8B5CF6', '#14B8A6'];

export function AvatarCircle({
  name,
  size = 40,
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
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Label bold size={Math.round(size * 0.44)} color="#FFFFFF">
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
      accessibilityLabel={`${label}: ${value}`}
      style={{
        flex: 1,
        minWidth: 88,
        backgroundColor: bg,
        borderColor: border,
        borderWidth: 1,
        borderRadius: RADIUS.lg,
        paddingVertical: SPACING.md,
        paddingHorizontal: SPACING.md,
        gap: 2,
      }}
    >
      <Label bold size={20}>
        {value}
      </Label>
      <Label size={12} color={t.soft}>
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
        borderRadius: RADIUS.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Label bold size={11.5} color={t.softGreenInk}>
        {text}
      </Label>
    </View>
  );
}
