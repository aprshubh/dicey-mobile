import type { ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';

/**
 * Unified sticky bottom footer surface shared across Home/Tabs and In-Game tables.
 * Preserves Dicey's organic light/dark palette with an elevated rounded-top dock feel.
 */
export function StickyFooterShell({
  children,
  onLayout,
  bottomInset,
  style,
  contentStyle,
}: {
  children: ReactNode;
  onLayout?: (e: LayoutChangeEvent) => void;
  bottomInset?: number;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const padBottom = Math.max(bottomInset ?? insets.bottom, 10);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.shell,
        {
          backgroundColor: t.surface,
          borderColor: t.line,
          paddingBottom: padBottom,
          shadowColor: t.dark ? '#050805' : '#1b2c15',
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.topHighlight,
          {
            backgroundColor: t.dark
              ? 'rgba(179, 242, 24, 0.14)'
              : 'rgba(179, 242, 24, 0.32)',
          },
        ]}
      />
      <View style={[styles.inner, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1.25,
    borderLeftWidth: 0.75,
    borderRightWidth: 0.75,
    paddingTop: 10,
    paddingHorizontal: 14,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 14,
    alignItems: 'center',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.5,
    borderRadius: 1,
  },
  inner: {
    width: '100%',
    maxWidth: 460,
    gap: 8,
  },
});
