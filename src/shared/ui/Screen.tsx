import type { ReactNode } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type RefreshControlProps,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AmbientGreenGlow } from './AmbientGreenGlow';
import { useKeyboardHeight } from './keyboard';
import { IconButton, Label } from './primitives';
import { VectorIcon } from './skia/VectorIcons';
import { row, useTheme } from './theme';
import { HEADER_HEIGHT, SCREEN_PADDING, SPACING } from './tokens';

export function Screen({
  title,
  headerAction,
  header,
  footer,
  children,
  back = true,
  center = false,
  fullWidth = false,
  onBack,
  refreshControl,
}: {
  title?: string;
  headerAction?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  back?: boolean;
  center?: boolean;
  fullWidth?: boolean;
  onBack?: () => void;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const keyboardStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboardHeight.value,
  }));
  const { width, fontScale } = useWindowDimensions();
  const stackedHeader = !!headerAction && width / fontScale < 285;
  const handleBack = () => {
    Keyboard.dismiss();
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const backButton = back && (
    <IconButton
      accessibilityLabel="Go back"
      variant="surface"
      size={40}
      debounceMs={250}
      onPress={handleBack}
    >
      <VectorIcon name="back" size={18} color={t.ink} />
    </IconButton>
  );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        overflow: 'hidden',
        paddingTop: header ? 0 : insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      {!header && <AmbientGreenGlow width={width} height={200} dark={t.dark} />}
      {header}

      <Animated.View style={[styles.viewport, keyboardStyle]}>
        {!!header && <AmbientGreenGlow width={width} height={180} dark={t.dark} />}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          style={styles.viewport}
          contentContainerStyle={[
            styles.scrollContent,
            center && styles.centeredContent,
            { paddingBottom: footer ? SPACING.sm : insets.bottom },
          ]}
        >
          <View style={[
            fullWidth ? styles.fullWidthContent : styles.pageContent,
            footer ? styles.withFooter : null,
          ]}>
            {title && (
              <View style={{ gap: SPACING.xs, paddingHorizontal: fullWidth ? SPACING.xs : 0 }}>
                <View style={[row, styles.standardHeaderRow]}>
                  {backButton}
                  <Label
                    bold
                    size={fullWidth || headerAction ? 22 : 24}
                    accessibilityRole="header"
                    style={{ flexGrow: 1, flexShrink: 1, letterSpacing: -0.6 }}
                  >
                    {title}
                  </Label>
                  {!stackedHeader && headerAction}
                </View>
                {stackedHeader && <View style={{ alignSelf: 'flex-end' }}>{headerAction}</View>}
              </View>
            )}
            {children}
          </View>
        </ScrollView>
        {footer}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1 },
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  centeredContent: { justifyContent: 'center' },
  standardHeaderRow: {
    minHeight: HEADER_HEIGHT - 12,
    gap: SPACING.md,
    flexWrap: 'nowrap',
  },
  pageContent: {
    width: '100%',
    maxWidth: SCREEN_PADDING.maxWidth,
    paddingHorizontal: SCREEN_PADDING.horizontal,
    paddingTop: SCREEN_PADDING.top,
    paddingBottom: 112,
    gap: SPACING.lg,
  },
  fullWidthContent: {
    flexGrow: 1,
    width: '100%',
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  withFooter: {
    paddingBottom: SPACING.sm,
  },
});
