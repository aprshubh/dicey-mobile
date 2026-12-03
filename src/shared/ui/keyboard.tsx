import { createContext, useContext, type ReactNode } from 'react';
import { Platform } from 'react-native';
import {
  useAnimatedKeyboard,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

const KeyboardHeightContext = createContext<SharedValue<number> | null>(null);

function NativeAnimatedKeyboardProvider({ children }: { children: ReactNode }) {
  const keyboard = useAnimatedKeyboard({
    isStatusBarTranslucentAndroid: true,
    isNavigationBarTranslucentAndroid: true,
  });
  return (
    <KeyboardHeightContext.Provider value={keyboard.height}>
      {children}
    </KeyboardHeightContext.Provider>
  );
}

function WebAnimatedKeyboardProvider({ children }: { children: ReactNode }) {
  const zero = useSharedValue(0);
  return (
    <KeyboardHeightContext.Provider value={zero}>
      {children}
    </KeyboardHeightContext.Provider>
  );
}

/**
 * Subscribes once at the app root to native frame-by-frame keyboard height
 * updates (WindowInsetsAnimationCompat on Android, keyboard notifications on iOS)
 * so screens, sheets, and dialogs stay locked to the keyboard going up and down.
 */
export function AnimatedKeyboardProvider({ children }: { children: ReactNode }) {
  if (Platform.OS === 'web') {
    return <WebAnimatedKeyboardProvider>{children}</WebAnimatedKeyboardProvider>;
  }
  return <NativeAnimatedKeyboardProvider>{children}</NativeAnimatedKeyboardProvider>;
}

export function useKeyboardHeight(): SharedValue<number> {
  const ctx = useContext(KeyboardHeightContext);
  const fallback = useSharedValue(0);
  return ctx ?? fallback;
}
