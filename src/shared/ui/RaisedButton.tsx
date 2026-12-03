import { useEffect, useRef, type ReactNode } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type Insets,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { hapticPrimary, hapticSelect, hapticTap } from './haptics';
import { MOTION, OPACITY } from './tokens';

const AnimatedButton = Animated.createAnimatedComponent(Pressable);

export type HapticKind = 'tap' | 'select' | 'primary' | 'none';

type Props = Pick<
  PressableProps,
  | 'onPress'
  | 'onLongPress'
  | 'delayLongPress'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'accessibilityRole'
  | 'accessibilityState'
  | 'disabled'
> & {
  children: ReactNode;
  fill: string;
  edge: string;
  radius?: number;
  depth?: number;
  style?: ViewStyle;
  faceStyle?: ViewStyle;
  hitSlop?: Insets | number;
  haptic?: HapticKind;
  /** Minimum ms between consecutive presses to guard against accidental double-taps. */
  debounceMs?: number;
};

/**
 * Tactile spring-animated button matching the Dicey organic card & pill design language.
 */
export function RaisedButton({
  children,
  fill,
  edge,
  radius = 15,
  depth = 2,
  style,
  faceStyle,
  disabled,
  hitSlop,
  haptic,
  debounceMs = 0,
  onPress,
  onLongPress,
  delayLongPress,
  ...events
}: Props) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);
  const lastPressAt = useRef(0);

  useEffect(() => () => cancelAnimation(pressed), [pressed]);

  const motion = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 - 0.03 * pressed.value },
      { translateY: pressed.value * Math.min(depth, 2) },
    ],
  }));

  const fireHaptic = () => {
    const kind = haptic ?? (events.accessibilityRole === 'radio' ? 'select' : 'tap');
    if (kind === 'none') return;
    if (kind === 'primary') hapticPrimary();
    else if (kind === 'select') hapticSelect();
    else hapticTap();
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (debounceMs > 0) {
      const now = Date.now();
      if (now - lastPressAt.current < debounceMs) return;
      lastPressAt.current = now;
    }
    fireHaptic();
    onPress?.(e);
  };

  return (
    <AnimatedButton
      accessibilityRole="button"
      {...events}
      aria-checked={events.accessibilityState?.checked}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={handlePress}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      onPressIn={() => {
        if (disabled) return;
        pressed.set(reduced ? 1 : withSpring(1, MOTION.spring.pressIn));
      }}
      onPressOut={() => {
        pressed.set(reduced ? 0 : withSpring(0, MOTION.spring.pressOut));
      }}
      style={[
        {
          borderRadius: radius,
          borderColor: edge,
          borderWidth: edge === 'transparent' ? 0 : 1,
          backgroundColor: fill,
          opacity: disabled ? OPACITY.disabled : 1,
          shadowColor: '#111315',
          shadowOffset: { width: 0, height: depth > 0 ? 2 : 0 },
          shadowOpacity: depth > 0 ? 0.08 : 0,
          shadowRadius: depth > 0 ? 6 : 0,
          elevation: depth > 0 ? Math.min(depth, 2) : 0,
        },
        style,
        faceStyle,
        motion,
      ]}
    >
      {children}
    </AnimatedButton>
  );
}
