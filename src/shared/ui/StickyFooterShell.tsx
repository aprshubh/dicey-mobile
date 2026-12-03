import type { ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { SPACING } from './tokens';

/**
 * Unified sticky bottom footer surface shared across Home/Tabs and In-Game tables.
 * Clean neutral surface with 1dp top border and subtle elevation.
 */
export function StickyFooterShell({
  children,
  testID,
  onLayout,
  bottomInset,
  style,
  contentStyle,
}: {
  children: ReactNode;
  testID?: string;
  onLayout?: (e: LayoutChangeEvent) => void;
  bottomInset?: number;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const padBottom = Math.max(bottomInset ?? insets.bottom, SPACING.sm + 2);

  return (
    <View
      testID={testID}
      onLayout={onLayout}
      style={[
        styles.shell,
        {
          backgroundColor: t.surface,
          borderTopColor: t.line,
          paddingBottom: padBottom,
          shadowOpacity: t.dark ? 0.24 : 0.06,
        },
        style,
      ]}
    >
      <View style={[styles.inner, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    width: '100%',
    borderTopWidth: 1,
    paddingTop: SPACING.sm + 2,
    paddingHorizontal: SPACING.lg,
    shadowColor: '#111315',
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 8,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 480,
    gap: SPACING.sm,
  },
});
