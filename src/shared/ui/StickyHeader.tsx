import { Keyboard, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Label } from './primitives';
import { VectorIcon, type VectorIconName } from './skia/VectorIcons';
import { useTheme } from './theme';
import { HEADER_HEIGHT, minTouchSlop, RADIUS, SPACING } from './tokens';

const HEADER_BTN_HIT_SLOP = minTouchSlop(40);

export function stickyHeaderHeight(fontScale: number) {
  return Math.max(HEADER_HEIGHT, Math.ceil(32 * fontScale) + 16);
}

export function StickyHeader({ title, subtitle, testID, onBack, action }: {
  title: string;
  subtitle?: string;
  testID?: string;
  onBack?: () => void;
  action?: { icon: VectorIconName; label: string; onPress: () => void; hasAlert?: boolean; disabled?: boolean };
}) {
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  return (
    <View testID={testID} style={[styles.shell, {
      height: stickyHeaderHeight(fontScale) + top,
      paddingTop: top,
      backgroundColor: t.surface,
      borderBottomColor: t.divider,
    }]}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={HEADER_BTN_HIT_SLOP}
          onPress={() => {
            Keyboard.dismiss();
            if (onBack) onBack();
            else if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: pressed ? t.line : t.muted, borderColor: t.line },
          ]}
        >
          <VectorIcon name="back" size={18} color={t.ink} />
        </Pressable>
        <View style={styles.heading}>
          <Label accessibilityRole="header" bold size={17} numberOfLines={1} style={{ letterSpacing: -0.3 }}>
            {title}
          </Label>
          {!!subtitle && (
            <Label size={11.5} bold color={t.soft} numberOfLines={1}>
              {subtitle}
            </Label>
          )}
        </View>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: !!action.disabled }}
            disabled={action.disabled}
            hitSlop={HEADER_BTN_HIT_SLOP}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.action,
              { backgroundColor: pressed ? t.line : t.muted, borderColor: t.line },
            ]}
          >
            <VectorIcon name={action.icon} size={20} color={action.disabled ? t.soft : t.ink} />
            {action.hasAlert && (
              <View style={[styles.badge, { backgroundColor: t.danger, borderColor: t.surface }]} />
            )}
          </Pressable>
        ) : <View style={styles.spacer} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderBottomWidth: 1,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 25,
  },
  row: {
    width: '100%',
    maxWidth: 620,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heading: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
  },
  action: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.iconButton,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 40,
    height: 40,
  },
  badge: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderWidth: 1.5,
    borderRadius: 4,
  },
});
