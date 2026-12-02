import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { hapticSelect, hapticTap } from './haptics';

const AnimatedButton = Animated.createAnimatedComponent(Pressable);

type Props = Pick<
  PressableProps,
  'onPress' | 'accessibilityLabel' | 'accessibilityRole' | 'accessibilityState' | 'disabled'
> & {
  children: ReactNode;
  fill: string;
  edge: string;
  radius?: number;
  depth?: number;
  style?: ViewStyle;
  faceStyle?: ViewStyle;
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
  onPress,
  ...events
}: Props) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);

  const motion = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 - 0.03 * pressed.value },
      { translateY: pressed.value * Math.min(depth, 2) },
    ],
  }));

  return (
    <AnimatedButton
      accessibilityRole="button"
      {...events}
      aria-checked={events.accessibilityState?.checked}
      disabled={disabled}
      onPress={(e) => {
        if (events.accessibilityRole === 'radio') hapticSelect();
        else hapticTap();
        onPress?.(e);
      }}
      onPressIn={() => {
        pressed.value = reduced
          ? 1
          : withSpring(1, { damping: 18, stiffness: 360, mass: 0.6 });
      }}
      onPressOut={() => {
        pressed.value = reduced
          ? 0
          : withSpring(0, { damping: 16, stiffness: 280, mass: 0.7 });
      }}
      style={[
        {
          borderRadius: radius,
          borderColor: edge,
          borderWidth: 1.5,
          backgroundColor: fill,
          opacity: disabled ? 0.5 : 1,
          shadowColor: '#1d2f16',
          shadowOffset: { width: 0, height: depth + 1 },
          shadowOpacity: 0.1,
          shadowRadius: depth * 3 + 3,
          elevation: Math.max(2, depth + 1),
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
