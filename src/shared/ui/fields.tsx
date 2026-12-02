import { forwardRef, useState } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Btn, Label } from './primitives';
import { limeBorder, row, useTheme } from './theme';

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
  const borderColor = error ? t.danger : focused ? limeBorder : t.line;
  return (
    <View style={{ gap: 5 }}>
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
            backgroundColor: t.surface,
            borderColor,
            borderWidth: focused || error ? 2 : 1.3,
            borderRadius: 14,
            minHeight: 46,
            paddingHorizontal: 14,
            fontFamily: 'SpaceGrotesk_500Medium',
            fontSize: 15.5,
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
  return (
    <View style={compact ? row : { gap: 7 }}>
      <Label bold size={14} color={t.ink}>
        {title}
      </Label>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={[row, compact && { gap: 6, maxWidth: '100%' }]}
      >
        {values.map((v) => (
          <Btn
            key={v}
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
