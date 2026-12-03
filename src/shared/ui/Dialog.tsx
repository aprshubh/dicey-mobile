import type { ReactNode } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { AmbientGreenGlow } from './AmbientGreenGlow';
import { useKeyboardHeight } from './keyboard';
import { useTheme } from './theme';
import { RADIUS, SPACING } from './tokens';

/**
 * Reusable centered modal dialog surface with consistent border, padding, and backdrop.
 */
export function Dialog({
  visible = true,
  onClose,
  dismissible = true,
  children,
}: {
  visible?: boolean;
  onClose?: () => void;
  dismissible?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  const { width: winWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.max(winWidth - SPACING.xl * 2, 240), 380);
  const keyboardHeight = useKeyboardHeight();
  const keyboardStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboardHeight.value,
  }));
  if (!visible) return null;

  const handleClose = dismissible && onClose
    ? () => {
        Keyboard.dismiss();
        onClose();
      }
    : undefined;

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Animated.View
        style={[styles.backdrop, { backgroundColor: t.overlay }, keyboardStyle]}
      >
        {handleClose && (
          <Pressable
            accessibilityLabel="Dismiss dialog"
            onPress={handleClose}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: t.surface,
              borderColor: t.dark ? 'rgba(184, 240, 62, 0.16)' : t.line,
              shadowOpacity: t.dark ? 0.36 : 0.14,
            },
          ]}
        >
          <AmbientGreenGlow width={cardWidth} height={120} dark={t.dark} subtle />
          {children}
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADIUS.card + 4,
    borderWidth: 1,
    padding: SPACING.xl,
    gap: SPACING.lg,
    shadowColor: '#111315',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 10,
    overflow: 'hidden',
  },
});
