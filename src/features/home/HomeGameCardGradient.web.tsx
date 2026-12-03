import { StyleSheet, View } from 'react-native';
import { limeBorder } from '../../shared/ui/theme';

export const HOME_GAME_CARD = {
  border: limeBorder,
  borderWidth: 2,
  radius: 17,
  fill: '#1d5b0d',
  title: '#ffffff',
  detail: '#d6f0b6',
};

const GRADIENT_CSS = `linear-gradient(135deg, #2f7812 0%, ${HOME_GAME_CARD.fill} 50%, #164a0a 100%)`;

export function HomeGameCardGradient() {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: HOME_GAME_CARD.radius - HOME_GAME_CARD.borderWidth },
        { backgroundImage: GRADIENT_CSS } as unknown as Record<string, string>,
      ]}
    />
  );
}
