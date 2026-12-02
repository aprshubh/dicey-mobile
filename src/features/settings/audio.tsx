import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import {
  cancelAllHaptics,
  hapticCapture,
  hapticCaptureLand,
  hapticChat,
  hapticDiceRoll,
  hapticHome,
  hapticHop,
  hapticLadder,
  hapticReject,
  hapticSafe,
  hapticSix,
  hapticSnake,
  hapticTap,
  hapticWin,
} from '../../shared/ui/haptics';
import { usePrefs } from './preferences';
const clips = {
  click: require('../../../assets/sounds/click.wav'),
  six: require('../../../assets/sounds/six.wav'),
  safe: require('../../../assets/sounds/safe.wav'),
  forfeit: require('../../../assets/sounds/forfeit.wav'),
  noMoves: require('../../../assets/sounds/no-moves.wav'),
  captureLand: require('../../../assets/sounds/capture-land.wav'),
  roll: require('../../../assets/sounds/roll.wav'),
  hop: require('../../../assets/sounds/hop.wav'),
  capture: require('../../../assets/sounds/capture.wav'),
  ladder: require('../../../assets/sounds/ladder.wav'),
  snake: require('../../../assets/sounds/snake.wav'),
  home: require('../../../assets/sounds/home.wav'),
  win: require('../../../assets/sounds/win.wav'),
  chatMessage: require('../../../assets/sounds/chat-message.wav'),
};
const hops = [
  clips.hop,
  require('../../../assets/sounds/hop-1.wav'),
  require('../../../assets/sounds/hop-2.wav'),
  require('../../../assets/sounds/hop-3.wav'),
  require('../../../assets/sounds/hop-4.wav'),
  require('../../../assets/sounds/hop-5.wav'),
  require('../../../assets/sounds/hop-6.wav'),
];
export type SoundCue = keyof typeof clips;
const players = new Map<string, ReturnType<typeof createAudioPlayer>>();
function triggerEventHaptic(event: SoundCue, step: number) {
  switch (event) {
    case 'roll':
      hapticDiceRoll();
      return;
    case 'hop':
      hapticHop(step);
      return;
    case 'six':
      hapticSix();
      return;
    case 'safe':
      hapticSafe();
      return;
    case 'capture':
      hapticCapture();
      return;
    case 'captureLand':
      hapticCaptureLand();
      return;
    case 'ladder':
      hapticLadder();
      return;
    case 'snake':
      hapticSnake();
      return;
    case 'home':
      hapticHome();
      return;
    case 'win':
      hapticWin();
      return;
    case 'forfeit':
    case 'noMoves':
      hapticReject();
      return;
    case 'click':
      hapticTap();
      return;
    case 'chatMessage':
      hapticChat();
      return;
  }
}

export function feedback(event: SoundCue, step = 0) {
  const p = usePrefs.getState();
  if (p.haptics) {
    triggerEventHaptic(event, step);
  }
  if (!p.sound || !p.sfx) return;
  const hop = Math.min(step, hops.length - 1);
  const key = event === 'hop' ? 'hop-' + hop : event;
  const player = players.get(key) ?? createAudioPlayer(event === 'hop' ? hops[hop] : clips[event]);
  players.set(key, player);
  player.volume = p.sfxVolume;
  void player
    .seekTo(0)
    .then(() => player.play())
    .catch(() => undefined);
}
function setMusicLevels(player: ReturnType<typeof createAudioPlayer>, volume: number) {
  player.loop = true;
  player.volume = volume;
}

let voiceSpeaking = false;
const voiceListeners = new Set<() => void>();
const subscribeVoice = (listener: () => void) => {
  voiceListeners.add(listener);
  return () => { voiceListeners.delete(listener); };
};
const getVoiceSpeaking = () => voiceSpeaking;
export function setVoiceSpeaking(speaking: boolean) {
  if (voiceSpeaking === speaking) return;
  voiceSpeaking = speaking;
  voiceListeners.forEach((listener) => listener());
}

export function AudioSession() {
  const bg = useAudioPlayer(require('../../../assets/sounds/music.wav')),
    sound = usePrefs((s) => s.sound),
    music = usePrefs((s) => s.music),
    volume = usePrefs((s) => s.musicVolume);
  const speaking = useSyncExternalStore(subscribeVoice, getVoiceSpeaking, getVoiceSpeaking);
  useEffect(() => {
    setMusicLevels(bg, speaking ? volume * 0.55 : volume);
  }, [bg, speaking, volume]);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(
      () => undefined,
    );
    return () => {
      players.forEach((p) => p.remove());
      players.clear();
    };
  }, []);
  useEffect(() => {
    const apply = (active: boolean) => {
      if (sound && music && active) bg.play();
      else bg.pause();
    };
    apply(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (s) => {
      const active = s === 'active';
      if (!active) cancelAllHaptics();
      apply(active);
    });
    return () => sub.remove();
  }, [bg, sound, music]);
  return null;
}
