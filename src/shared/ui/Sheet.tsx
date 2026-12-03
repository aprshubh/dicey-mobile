import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  BackHandler,
  Keyboard,
  Platform,
  useWindowDimensions,
  View,
  type ScrollViewProps,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
  type BottomSheetScrollViewMethods,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmbientGreenGlow } from './AmbientGreenGlow';
import { useKeyboardHeight } from './keyboard';
import { IconButton, Label } from './primitives';
import { row, useTheme } from './theme';
import { RADIUS, SPACING } from './tokens';

const HANDLE_HEIGHT = 24;

function resolveHighestSnapHeight(
  snaps: (string | number)[] | undefined,
  availableHeight: number,
): number {
  if (!snaps?.length) return availableHeight;
  let max = 0;
  for (const snap of snaps) {
    const value =
      typeof snap === 'number'
        ? snap
        : snap.endsWith('%')
          ? (parseFloat(snap) / 100) * availableHeight
          : parseFloat(snap) || 0;
    if (value > max) max = value;
  }
  return max > 0 ? max : availableHeight;
}

export function Sheet({
  title,
  onClose,
  children,
  footer,
  scrollProps,
  compact = false,
  snapPoints,
  dismissible = true,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  compact?: boolean;
  snapPoints?: (string | number)[];
  /** Set false to prevent accidental swipe/backdrop/back dismissal during critical actions. */
  dismissible?: boolean;
  scrollProps?: Pick<ScrollViewProps, 'onScroll' | 'onContentSizeChange'> & {
    ref?: React.Ref<BottomSheetScrollViewMethods>;
  };
}) {
  const t = useTheme(),
    insets = useSafeAreaInsets(),
    { width: winWidth, height: winHeight } = useWindowDimensions(),
    ref = useRef<BottomSheetModal>(null);
  const opened = useRef(false);
  const closeRequested = useRef(false);
  const useDynamic = !snapPoints && !scrollProps;
  const maxDynamicHeight = Math.round(winHeight * 0.88);
  const resolvedSnaps = useMemo(() => snapPoints ?? (useDynamic ? undefined : ['82%']), [snapPoints, useDynamic]);
  const isAndroid = Platform.OS === 'android';
  const availableHeight = Math.max(0, winHeight - insets.top - HANDLE_HEIGHT);
  const fixedSnapHeight = useMemo(
    () => resolveHighestSnapHeight(resolvedSnaps, availableHeight),
    [resolvedSnaps, availableHeight],
  );
  const keyboardHeight = useKeyboardHeight();
  const measuredContentHeight = useSharedValue(0);

  const sheetKeyboardStyle = useAnimatedStyle(() => {
    if (!isAndroid) return {};
    const kb = keyboardHeight.value;
    if (kb <= 0) return { marginTop: 0 };
    const effectiveHeight = useDynamic
      ? measuredContentHeight.value > 0
        ? Math.min(measuredContentHeight.value, maxDynamicHeight)
        : maxDynamicHeight
      : fixedSnapHeight;
    const maxShift = Math.max(0, availableHeight - effectiveHeight);
    const shift = Math.min(kb, maxShift);
    return { marginTop: -shift };
  }, [isAndroid, useDynamic, availableHeight, maxDynamicHeight, fixedSnapHeight]);

  const contentKeyboardPaddingStyle = useAnimatedStyle(() => {
    if (!isAndroid) return {};
    const kb = keyboardHeight.value;
    if (kb <= 0) return { paddingBottom: 0 };
    const effectiveHeight = useDynamic
      ? measuredContentHeight.value > 0
        ? Math.min(measuredContentHeight.value, maxDynamicHeight)
        : maxDynamicHeight
      : fixedSnapHeight;
    const maxShift = Math.max(0, availableHeight - effectiveHeight);
    const shift = Math.min(kb, maxShift);
    const overflow = Math.max(0, kb - shift - insets.bottom);
    return { paddingBottom: overflow };
  }, [isAndroid, useDynamic, availableHeight, maxDynamicHeight, fixedSnapHeight, insets.bottom]);

  const close = useCallback(() => {
    if (!dismissible) return;
    Keyboard.dismiss();
    if (opened.current) ref.current?.dismiss();
    else closeRequested.current = true;
  }, [dismissible]);

  useEffect(() => {
    ref.current?.present();
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dismissible) close();
      return true;
    });
    return () => sub.remove();
  }, [close, dismissible]);

  const backdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={t.dark ? 0.68 : 0.44}
        pressBehavior={dismissible ? 'close' : 'none'}
        onPress={dismissible ? () => Keyboard.dismiss() : undefined}
      />
    ),
    [t.dark, dismissible],
  );

  const backgroundComponent = useCallback(
    ({ style }: BottomSheetBackgroundProps) => (
      <View
        pointerEvents="none"
        style={[
          style,
          {
            backgroundColor: t.surface,
            borderTopLeftRadius: RADIUS.sheet,
            borderTopRightRadius: RADIUS.sheet,
            borderTopWidth: 1,
            borderColor: t.dark ? 'rgba(184, 240, 62, 0.16)' : 'rgba(20, 24, 22, 0.06)',
            overflow: 'hidden',
          },
        ]}
      >
        <AmbientGreenGlow width={winWidth} height={130} dark={t.dark} subtle />
      </View>
    ),
    [t.surface, t.dark, winWidth],
  );

  const handleIndicatorStyle = useMemo(
    () => ({
      backgroundColor: t.line,
      width: 40,
      height: 4,
    }),
    [t.line],
  );

  const header = (
    <View style={[row, { flexWrap: 'nowrap', gap: SPACING.md }]}>
      <Label
        size={compact ? 20 : 22}
        bold
        accessibilityRole="header"
        style={{ flex: 1, letterSpacing: -0.4 }}
      >
        {title}
      </Label>
      {dismissible && (
        <IconButton
          accessibilityLabel="Close"
          variant="muted"
          size={36}
          onPress={close}
        >
          <Label bold size={18} color={t.ink}>
            ×
          </Label>
        </IconButton>
      )}
    </View>
  );

  const footerNode = footer && (
    <View
      style={{
        backgroundColor: t.surface,
        borderTopWidth: 1,
        borderTopColor: t.divider,
      }}
    >
      <View
        style={{
          paddingHorizontal: SPACING.xl,
          paddingTop: compact ? SPACING.md : SPACING.lg,
          paddingBottom: Math.max(insets.bottom, SPACING.md) + (compact ? 4 : 8),
          gap: SPACING.sm,
          width: '100%',
          maxWidth: 620,
          alignSelf: 'center',
        }}
      >
        {footer}
      </View>
    </View>
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={resolvedSnaps}
      enableDynamicSizing={useDynamic}
      maxDynamicContentSize={maxDynamicHeight}
      topInset={insets.top}
      enablePanDownToClose={dismissible}
      enableBlurKeyboardOnGesture
      onAnimate={(_, toIndex) => {
        if (toIndex < 0) Keyboard.dismiss();
      }}
      onChange={(index) => {
        opened.current = index >= 0;
        if (opened.current && closeRequested.current) {
          closeRequested.current = false;
          close();
        }
      }}
      onDismiss={onClose}
      backdropComponent={backdrop}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      style={sheetKeyboardStyle}
      backgroundComponent={backgroundComponent}
      handleIndicatorStyle={handleIndicatorStyle}
    >
      {useDynamic ? (
        <BottomSheetScrollView
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          bounces={false}
          style={contentKeyboardPaddingStyle}
          contentContainerStyle={{ width: '100%' }}
        >
          <View
            onLayout={(e) => {
              measuredContentHeight.value = e.nativeEvent.layout.height;
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 620,
                alignSelf: 'center',
                paddingHorizontal: SPACING.xl,
                paddingTop: SPACING.xs,
                paddingBottom: footer ? SPACING.md : Math.max(insets.bottom, SPACING.lg) + SPACING.sm,
                gap: compact ? SPACING.md : SPACING.lg,
              }}
            >
              {header}
              {children}
            </View>
            {footerNode}
          </View>
        </BottomSheetScrollView>
      ) : (
        <Animated.View accessibilityViewIsModal style={[{ flex: 1 }, contentKeyboardPaddingStyle]}>
          {compact && (
            <View
              style={{
                width: '100%',
                maxWidth: 620,
                alignSelf: 'center',
                paddingHorizontal: SPACING.xl,
                paddingBottom: SPACING.sm,
              }}
            >
              {header}
            </View>
          )}
          <BottomSheetScrollView
            {...scrollProps}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              gap: compact ? SPACING.md : SPACING.lg,
              paddingHorizontal: SPACING.xl,
              paddingTop: compact ? SPACING.xs : SPACING.sm,
              paddingBottom: footer ? SPACING.md : insets.bottom + 28,
              width: '100%',
              maxWidth: 620,
              alignSelf: 'center',
            }}
          >
            {!compact && header}
            {children}
          </BottomSheetScrollView>
          {footerNode}
        </Animated.View>
      )}
    </BottomSheetModal>
  );
}
