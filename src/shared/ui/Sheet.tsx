import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { BackHandler, View, type ScrollViewProps } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  type BottomSheetScrollViewMethods,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Label } from './primitives';
import { RaisedButton } from './RaisedButton';
import { row, useTheme } from './theme';
import { minTouchSlop } from './tokens';

const DEFAULT_SNAP_POINTS = ['82%'];
const CLOSE_HIT_SLOP = minTouchSlop(38);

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
    ref = useRef<BottomSheetModal>(null);
  const opened = useRef(false);
  const closeRequested = useRef(false);
  const resolvedSnaps = useMemo(() => snapPoints ?? DEFAULT_SNAP_POINTS, [snapPoints]);

  const close = useCallback(() => {
    if (!dismissible) return;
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
        opacity={t.dark ? 0.68 : 0.46}
        pressBehavior={dismissible ? 'close' : 'none'}
      />
    ),
    [t.dark, dismissible],
  );

  const backgroundStyle = useMemo(
    () => ({
      backgroundColor: t.bg,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
    }),
    [t.bg],
  );

  const handleIndicatorStyle = useMemo(
    () => ({
      backgroundColor: t.dark ? '#3d4c3f' : '#cbd7bc',
      width: 42,
      height: 4.5,
    }),
    [t.dark],
  );

  const header = (
    <View style={[row, { flexWrap: 'nowrap', gap: 12 }]}>
      <Label
        size={compact ? 20 : 24}
        bold
        accessibilityRole="header"
        style={{ flex: 1, letterSpacing: -0.5 }}
      >
        {title}
      </Label>
      {dismissible && (
        <RaisedButton
          accessibilityLabel="Close"
          hitSlop={CLOSE_HIT_SLOP}
          fill={t.surface}
          edge={t.line}
          radius={19}
          depth={1}
          onPress={close}
          faceStyle={{
            width: 38,
            height: 38,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Label bold size={18} color={t.ink}>
            ×
          </Label>
        </RaisedButton>
      )}
    </View>
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={resolvedSnaps}
      enableDynamicSizing={false}
      enablePanDownToClose={dismissible}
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
      backgroundStyle={backgroundStyle}
      handleIndicatorStyle={handleIndicatorStyle}
    >
      <View accessibilityViewIsModal style={{ flex: 1 }}>
        {compact && (
          <View
            style={{
              width: '100%',
              maxWidth: 620,
              alignSelf: 'center',
              paddingHorizontal: 16,
              paddingBottom: 6,
            }}
          >
            {header}
          </View>
        )}
        <BottomSheetScrollView
          {...scrollProps}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: compact ? 10 : 16,
            paddingHorizontal: compact ? 16 : 18,
            paddingTop: compact ? 6 : 10,
            paddingBottom: footer ? (compact ? 12 : 18) : insets.bottom + 28,
            width: '100%',
            maxWidth: 620,
            alignSelf: 'center',
          }}
        >
          {!compact && header}
          {children}
        </BottomSheetScrollView>
        {footer && (
          <View
            style={{
              backgroundColor: t.bg,
              borderTopWidth: 1,
              borderTopColor: t.divider,
            }}
          >
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: compact ? 10 : 14,
                paddingBottom: insets.bottom + (compact ? 10 : 14),
                gap: compact ? 6 : 8,
                width: '100%',
                maxWidth: 620,
                alignSelf: 'center',
              }}
            >
              {footer}
            </View>
          </View>
        )}
      </View>
    </BottomSheetModal>
  );
}
