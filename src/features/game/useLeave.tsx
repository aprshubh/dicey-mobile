import { useCallback, useState } from 'react';
import { BackHandler, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Btn, Label } from '../../shared/ui/primitives';
import { RaisedButton } from '../../shared/ui/RaisedButton';
import { forest, forestLime, lime, useTheme } from '../../shared/ui/theme';

export function useLeave(leave: () => void, onReturnToLobby?: () => void) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const confirm = useCallback(() => {
    setOpen(true);
    return true;
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', confirm);
      return () => {
        subscription.remove();
        close();
      };
    }, [close, confirm]),
  );

  const dialog = open && (
    <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
      <View
        style={[
          styles.backdrop,
          { backgroundColor: t.dark ? 'rgba(5, 10, 6, 0.78)' : 'rgba(14, 24, 12, 0.56)' },
        ]}
      >
        <Pressable
          accessibilityLabel="Dismiss dialog"
          onPress={close}
          style={StyleSheet.absoluteFill}
        />

        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: t.surface,
              borderColor: t.dark ? '#38542a' : '#b7dc7c',
            },
          ]}
        >
          <View style={styles.badge}>
            <Label bold size={11} color="#ffffff" style={styles.badgeText}>
              MATCH IN PROGRESS
            </Label>
          </View>

          <View style={styles.copy}>
            <Label bold size={22} accessibilityRole="header" style={styles.title}>
              Leave match?
            </Label>
            <Label size={14.5} color={t.soft} style={styles.message}>
              {onReturnToLobby
                ? 'Leaving may forfeit the match. Return to the lobby to keep your seat.'
                : 'Your current offline match progress will be ended.'}
            </Label>
          </View>

          <View style={styles.actions}>
            <Btn title="Keep playing" accent={lime} onPress={close} style={styles.fullBtn} />

            {onReturnToLobby && (
              <Btn
                title="Return to lobby"
                onPress={() => {
                  close();
                  onReturnToLobby();
                }}
                style={styles.fullBtn}
              />
            )}

            <RaisedButton
              accessibilityLabel="Leave match"
              accessibilityRole="button"
              fill={t.dark ? '#991b1b' : '#dc2626'}
              edge={t.dark ? '#ef4444' : '#991b1b'}
              radius={14}
              depth={2}
              onPress={() => {
                close();
                leave();
              }}
              style={styles.fullBtn}
              faceStyle={styles.dangerFace}
            >
              <Label bold size={15} color="#ffffff">
                Leave match
              </Label>
            </RaisedButton>
          </View>
        </View>
      </View>
    </Modal>
  );

  return { confirm, dialog };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 20,
    gap: 14,
    shadowColor: '#0e1d0a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 10,
  },
  badge: {
    alignSelf: 'center',
    backgroundColor: forest,
    borderColor: forestLime,
    borderWidth: 1.2,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    letterSpacing: 0.8,
  },
  copy: {
    alignItems: 'center',
    gap: 6,
  },
  title: {
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
  fullBtn: {
    width: '100%',
  },
  dangerFace: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
