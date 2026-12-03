import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Dialog } from '../../shared/ui/Dialog';
import { Btn, Label, PillBadge } from '../../shared/ui/primitives';
import { useTheme } from '../../shared/ui/theme';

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

  const dialog = (
    <Dialog visible={open} onClose={close}>
      <View style={styles.header}>
        <PillBadge text="MATCH IN PROGRESS" />
        <Label bold size={22} accessibilityRole="header" style={styles.title}>
          Leave match?
        </Label>
        <Label size={14} color={t.soft} style={styles.message}>
          {onReturnToLobby
            ? 'Leaving may forfeit the match. Return to the lobby to keep your seat.'
            : 'Your current offline match progress will be ended.'}
        </Label>
      </View>

      <View style={styles.actions}>
        <Btn title="Keep playing" variant="primary" size="large" onPress={close} style={styles.fullBtn} />

        {onReturnToLobby && (
          <Btn
            title="Return to lobby"
            variant="secondary"
            onPress={() => {
              close();
              onReturnToLobby();
            }}
            style={styles.fullBtn}
          />
        )}

        <Btn
          title="Leave match"
          variant="destructive"
          onPress={() => {
            close();
            leave();
          }}
          style={styles.fullBtn}
        />
      </View>
    </Dialog>
  );

  return { confirm, dialog };
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    gap: 10,
  },
  fullBtn: {
    width: '100%',
  },
});
