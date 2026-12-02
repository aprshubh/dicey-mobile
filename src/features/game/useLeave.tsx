import { useCallback, useState } from 'react';
import { BackHandler, Modal, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Btn, Card, Label } from '../../shared/ui/primitives';
import { row } from '../../shared/ui/theme';

export function useLeave(leave: () => void, onReturnToLobby?: () => void) {
  const [open, setOpen] = useState(false);
  const confirm = useCallback(() => {
    setOpen(true);
    return true;
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', confirm);
    return () => {
      subscription.remove();
      close();
    };
  }, [close, confirm]));

  const dialog = open && (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0007' }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, alignSelf: 'center' }}>
          <Card>
            <Label bold size={20} accessibilityRole="header">Leave match?</Label>
            <Label>{onReturnToLobby ? 'Leaving may forfeit the match. Return to the lobby to keep your seat.' : 'Leaving ends this offline match.'}</Label>
            <View style={row}>
              <Btn title="Stay" onPress={close} />
              <Btn title="Leave match" onPress={() => { close(); leave(); }} />
              {onReturnToLobby && (
                <Btn title="Return to lobby" onPress={() => { close(); onReturnToLobby(); }} />
              )}
            </View>
          </Card>
        </View>
      </View>
    </Modal>
  );

  return { confirm, dialog };
}
