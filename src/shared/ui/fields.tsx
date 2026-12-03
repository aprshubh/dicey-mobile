import { forwardRef, useState } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Btn, Label, SegmentedControl } from './primitives';
import { forestMid, lime, row, useTheme } from './theme';
import { RADIUS, SPACING } from './tokens';

export type FieldHandle = { focus: () => void };

export type FieldProps = TextInputProps & {
  title: string;
  hideTitle?: boolean;
  inSheet?: boolean;
  error?: string;
};

export const Field = forwardRef<FieldHandle, FieldProps>(function Field(
  {
    title,
    hideTitle,
    inSheet,
    error,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  // The sheet input uses native keyboard focus APIs that React Native Web lacks.
  const Input = inSheet && Platform.OS !== 'web' ? BottomSheetTextInput : TextInput;
  const focusColor = t.dark ? lime : forestMid;
  const borderColor = error ? t.danger : focused ? focusColor : t.line;
  return (
    <View style={{ gap: 6 }}>
      {!hideTitle && (
        <Label bold size={12.5} color={error ? t.danger : t.soft}>
          {title}
        </Label>
      )}
      <Input
        ref={ref as never}
        accessibilityLabel={title}
        autoCapitalize="none"
        placeholderTextColor={t.soft}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          {
            color: t.ink,
            backgroundColor: t.muted,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            borderRadius: RADIUS.input,
            minHeight: 48,
            paddingHorizontal: SPACING.md + 2,
            fontFamily: 'SpaceGrotesk_500Medium',
            fontSize: 15,
          },
          props.style,
        ]}
      />
      {!!error && (
        <Label size={12} color={t.danger} accessibilityRole="alert">
          {error}
        </Label>
      )}
    </View>
  );
});

export function Choices<T extends string | number>({
  title,
  values,
  value,
  onPick,
  format = String,
  compact = false,
}: {
  title: string;
  values: readonly T[];
  value: T;
  onPick: (v: T) => void;
  format?: (v: T) => string;
  compact?: boolean;
}) {
  const t = useTheme();
  const useSegmented = values.length <= 4 && values.every((v) => format(v).length <= 18);

  if (useSegmented) {
    return (
      <View style={{ gap: 6 }}>
        <Label bold size={13} color={t.soft}>
          {title}
        </Label>
        <SegmentedControl
          accessibilityLabel={title}
          values={values}
          value={value}
          onChange={onPick}
          format={format}
          compact={compact}
        />
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <Label bold size={13} color={t.soft}>
        {title}
      </Label>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={[row, { gap: 8 }]}
      >
        {values.map((v) => (
          <Btn
            key={String(v)}
            title={format(v)}
            selected={v === value}
            compact={compact}
            onPress={() => onPick(v)}
          />
        ))}
      </View>
    </View>
  );
}
