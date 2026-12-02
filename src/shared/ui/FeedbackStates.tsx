import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Btn, Card, Label } from './primitives';
import { lime, useTheme } from './theme';
import { MOTION, RADIUS, SPACING } from './tokens';

/**
 * Shimmering skeleton placeholder that preserves layout dimensions and respects Reduced Motion.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  radius = RADIUS.sm,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: ViewStyle;
}) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0.45);

  useEffect(() => {
    if (reduced) {
      pulse.value = 0.7;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: MOTION.duration.skeleton, easing: MOTION.easing.inOut }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [reduced, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Animated.View
      accessible={false}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: t.skeleton,
        },
        animStyle,
        style,
      ]}
    />
  );
}

/**
 * Row-shaped skeleton matching FriendRow and public room cards.
 */
export function SkeletonListRow() {
  const t = useTheme();
  return (
    <View
      accessible={false}
      style={[
        styles.rowCard,
        { backgroundColor: t.surface, borderColor: t.line },
      ]}
    >
      <Skeleton width={38} height={38} radius={19} />
      <View style={styles.rowText}>
        <Skeleton width="52%" height={14} radius={6} />
        <Skeleton width="76%" height={11} radius={5} />
      </View>
      <Skeleton width={62} height={34} radius={12} />
    </View>
  );
}

/**
 * Reusable empty state with clear explanation and optional next action.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const t = useTheme();
  return (
    <Card style={styles.stateCard}>
      <Label bold size={16} style={styles.centerText}>
        {title}
      </Label>
      {!!description && (
        <Label size={13.5} color={t.soft} style={[styles.centerText, styles.description]}>
          {description}
        </Label>
      )}
      {actionLabel && onAction && (
        <View style={styles.actionWrap}>
          <Btn compact accent={lime} title={actionLabel} onPress={onAction} />
        </View>
      )}
    </Card>
  );
}

/**
 * Reusable non-blocking error banner/card with accessible alert semantics and optional retry.
 */
export function ErrorState({
  message,
  retryLabel = 'Retry',
  onRetry,
  busy = false,
}: {
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  busy?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.alertBox,
        { backgroundColor: t.dangerBg, borderColor: t.dangerBorder },
      ]}
    >
      <Label size={13.5} color={t.danger} style={{ flex: 1, lineHeight: 19 }}>
        {message}
      </Label>
      {onRetry && (
        <Btn compact title={retryLabel} disabled={busy} onPress={onRetry} />
      )}
    </View>
  );
}

/**
 * Subtle inline status/notice banner for info, success, warning, or error feedback.
 */
export function StatusBanner({
  message,
  tone = 'info',
  actionLabel,
  onAction,
}: {
  message: string;
  tone?: 'info' | 'success' | 'warning' | 'danger';
  actionLabel?: string;
  onAction?: () => void;
}) {
  const t = useTheme();
  const palette =
    tone === 'danger'
      ? { bg: t.dangerBg, border: t.dangerBorder, text: t.danger }
      : tone === 'warning'
        ? { bg: t.warningBg, border: t.warningBorder, text: t.warning }
        : tone === 'success'
          ? { bg: t.softGreen, border: t.mintBorder, text: t.softGreenInk }
          : { bg: t.muted, border: t.line, text: t.ink };

  return (
    <View
      accessibilityRole={tone === 'danger' || tone === 'warning' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      style={[
        styles.alertBox,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Label bold size={12.5} color={palette.text} style={{ flex: 1, lineHeight: 18 }}>
        {message}
      </Label>
      {actionLabel && onAction && (
        <Btn compact title={actionLabel} onPress={onAction} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 17,
    borderWidth: 1.2,
  },
  rowText: {
    flex: 1,
    gap: 6,
  },
  stateCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    gap: SPACING.xs + 2,
  },
  centerText: {
    textAlign: 'center',
  },
  description: {
    lineHeight: 20,
    maxWidth: 320,
  },
  actionWrap: {
    marginTop: SPACING.xs,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
});
