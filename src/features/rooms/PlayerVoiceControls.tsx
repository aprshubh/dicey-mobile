import { Image, Pressable, View, type ImageSourcePropType } from 'react-native';
import { ink, useTheme } from '../../shared/ui/theme';
import { COLOR_HEX } from '../game/board/colors';
import { feedback } from '../settings/audio';
import type { PlayerColor } from '../../shared/domain/types';
import type { RoomVoiceControls } from './useRoomVoice';

const micIcons = [require('../../../assets/images/mic-off.png'), require('../../../assets/images/mic-on.png')];
const speakerIcons = [require('../../../assets/images/speaker-off.png'), require('../../../assets/images/speaker-on.png')];

function Control({ label, source, on, accent, speaking = false, busy = false, toggle }: {
  label: string;
  source: ImageSourcePropType;
  on: boolean;
  accent: string;
  speaking?: boolean;
  busy?: boolean;
  toggle?: () => void;
}) {
  const theme = useTheme();
  const style = {
    width: 44, height: 44, borderRadius: 8, borderWidth: speaking ? 2 : 1,
    borderColor: on ? accent : theme.line,
    backgroundColor: on ? accent : theme.muted,
    alignItems: 'center', justifyContent: 'center',
  } as const;
  const icon = <Image source={source} accessible={false} style={{ width: 17, height: 17, tintColor: on ? ink : theme.ink }} />;
  if (!toggle) return <View accessibilityRole="image" accessibilityLabel={label} style={style}>{icon}</View>;
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled: busy, busy }}
      disabled={busy}
      onPress={() => { feedback('click'); toggle(); }}
      style={style}
    >
      {icon}
    </Pressable>
  );
}

export function PlayerVoiceControls({ player, userId, voice }: {
  player: { id: string; name: string; color: PlayerColor; isBot?: boolean };
  userId: string;
  voice: RoomVoiceControls;
}) {
  if (!voice.supported || player.isBot || voice.isBlocked(player.id)) return null;
  const own = player.id === userId;
  const mic = own ? voice.micOn : !!voice.remoteMic[player.id];
  const speaker = voice.speakerOn && (own || !voice.mutedPeers[player.id]);
  const accent = COLOR_HEX[player.color];

  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      <Control
        label={own ? 'Your microphone' : player.name + (mic ? ' microphone on' : ' microphone off')}
        source={micIcons[Number(mic)]}
        accent={accent}
        on={mic}
        speaking={!!voice.speaking[player.id]}
        busy={own && voice.micBusy}
        toggle={own ? voice.toggleMic : undefined}
      />
      <Control
        label={own ? 'All player voices' : player.name + ' voice'}
        source={speakerIcons[Number(speaker)]}
        accent={accent}
        on={speaker}
        toggle={own ? voice.toggleSpeaker : () => voice.togglePeerMute(player.id)}
      />
    </View>
  );
}
