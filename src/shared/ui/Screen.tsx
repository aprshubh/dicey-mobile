import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type RefreshControlProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppBackdrop } from './AppBackdrop';
import { Label } from './primitives';
import { RaisedButton } from './RaisedButton';
import { VectorIcon } from './skia/VectorIcons';
import { forest, forestLime, row, useTheme } from './theme';
import { minTouchSlop } from './tokens';

const BACK_HIT_SLOP = minTouchSlop(40);

export function Screen({
  title,
  titlePill = false,
  headerAction,
  footer,
  children,
  back = true,
  center = false,
  fullWidth = false,
  showFooterDice = true,
  onBack,
  refreshControl,
}: {
  title?: string;
  titlePill?: boolean;
  headerAction?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  back?: boolean;
  center?: boolean;
  fullWidth?: boolean;
  showFooterDice?: boolean;
  onBack?: () => void;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const stackedHeader = !!headerAction && width / fontScale < 285;
  const backButton = back && (
    <RaisedButton
      accessibilityLabel="Go back"
      hitSlop={BACK_HIT_SLOP}
      fill={t.surface}
      edge={t.line}
      radius={20}
      depth={1}
      debounceMs={250}
      onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
      faceStyle={{
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <VectorIcon name="back" size={18} color={t.ink} />
    </RaisedButton>
  );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        overflow: 'hidden',
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <AppBackdrop showBottomWave={showFooterDice && !footer} />

      <KeyboardAvoidingView style={styles.viewport} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          style={styles.viewport}
          contentContainerStyle={[
            styles.scrollContent,
            center && styles.centeredContent,
            { paddingBottom: footer ? 6 : insets.bottom },
          ]}
        >
          <View style={fullWidth ? [styles.fullWidthContent, footer ? styles.fullWidthWithFooter : null] : styles.pageContent}>
            {title && (
              <View style={{ gap: 6, paddingHorizontal: fullWidth ? 4 : 0 }}>
                {titlePill ? (
                  <View style={styles.pillHeaderRow}>
                    <View style={styles.headerSideLeft}>{backButton}</View>
                    <View style={styles.titlePillCenter}>
                      <View style={styles.titlePill}>
                        <Label
                          bold
                          size={14.5}
                          color="#ffffff"
                          numberOfLines={1}
                          accessibilityRole="header"
                          style={{ letterSpacing: 0.2, textAlign: 'center' }}
                        >
                          {title}
                        </Label>
                      </View>
                    </View>
                    <View style={styles.headerSideRight}>
                      {!stackedHeader && headerAction}
                    </View>
                  </View>
                ) : (
                  <View style={[row, { gap: 10, flexWrap: 'nowrap' }]}>
                    {backButton}
                    <Label
                      bold
                      size={fullWidth || headerAction ? 22 : 26}
                      accessibilityRole="header"
                      style={{ flexGrow: 1, flexShrink: 1, letterSpacing: -0.8 }}
                    >
                      {title}
                    </Label>
                    {!stackedHeader && headerAction}
                  </View>
                )}
                {stackedHeader && <View style={{ alignSelf: 'flex-end' }}>{headerAction}</View>}
              </View>
            )}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1 },
  scrollContent: { flexGrow: 1, alignItems: 'center' },
  centeredContent: { justifyContent: 'center' },
  pillHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    width: '100%',
    gap: 8,
  },
  headerSideLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  headerSideRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  titlePillCenter: {
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePill: {
    backgroundColor: forest,
    borderWidth: 1.5,
    borderColor: forestLime,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 6,
    shadowColor: '#1a3c0e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
    maxWidth: '100%',
  },
  pageContent: {
    width: '100%',
    maxWidth: 620,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 116,
    gap: 12,
  },
  fullWidthContent: {
    flexGrow: 1,
    width: '100%',
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 20,
    gap: 8,
  },
  fullWidthWithFooter: {
    paddingBottom: 6,
  },
});
