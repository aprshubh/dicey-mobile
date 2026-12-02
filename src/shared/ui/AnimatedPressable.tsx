import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  type Insets,
  type LayoutChangeEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MOTION, OPACITY } from './tokens';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Target scale while pressed (default 0.975). Set 1 for opacity-only feedback. */
  pressScale?: number;
  /** Target opacity while pressed (default 0.94). */
  pressOpacity?: number;
  hitSlop?: Insets | number;
  onLayout?: (e: LayoutChangeEvent) => void;
};

/**
 * Reusable Reanimated spring-animated pressable for cards, icon buttons,
 * and interactive rows that need smooth, interruptible native touch feedback.
 */
export function AnimatedPressable({
  children,
  style,
  pressScale = 0.975,
  pressOpacity = 0.94,
  disabled,
  onPressIn,
  onPressOut,
  ...props
}: Props) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => () => cancelAnimation(progress), [progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    if (reduced) {
      return { opacity: disabled ? OPACITY.disabled : 1 - (1 - pressOpacity) * p };
    }
    return {
      opacity: disabled ? OPACITY.disabled : 1 - (1 - pressOpacity) * p,
      transform: [{ scale: 1 - (1 - pressScale) * p }],
    };
  });

  return (
    <ReanimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={(e) => {
        if (!disabled) {
          progress.set(reduced ? 1 : withSpring(1, MOTION.spring.cardIn));
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        progress.set(reduced ? 0 : withSpring(0, MOTION.spring.cardOut));
        onPressOut?.(e);
      }}
      style={[style, animStyle]}
    >
      {children}
    </ReanimatedPressable>
  );
}
