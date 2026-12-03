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

// Perceptual curve matching dicey web engine.ts so sliders feel natural and soft
const perceptualGain = (volume: number): number => {
  const clamped = Math.max(0, Math.min(1, volume));
  return clamped <= 0.001 ? 0 : Math.pow(clamped, 1.45);
};

// Smoothly duck BGM on big game moments matching dicey web sfx.ts
const DUCK_PARAMS: Partial<Record<SoundCue, { holdMs: number; level: number }>> = {
  six: { holdMs: 500, level: 0.56 },
  capture: { holdMs: 900, level: 0.5 },
  home: { holdMs: 750, level: 0.48 },
  ladder: { holdMs: 600, level: 0.52 },
  snake: { holdMs: 710, level: 0.5 },
  win: { holdMs: 1350, level: 0.38 },
};

let duckLevel = 1;
let duckTimer: ReturnType<typeof setTimeout> | null = null;
const duckListeners = new Set<() => void>();
const subscribeDuck = (listener: () => void) => {
  duckListeners.add(listener);
  return () => { duckListeners.delete(listener); };
};
const getDuckLevel = () => duckLevel;
function triggerMusicDuck(event: SoundCue) {
  const params = DUCK_PARAMS[event];
  if (!params) return;
  if (duckTimer) clearTimeout(duckTimer);
  if (duckLevel !== params.level) {
    duckLevel = params.level;
    duckListeners.forEach((listener) => listener());
  }
  duckTimer = setTimeout(() => {
    duckTimer = null;
    if (duckLevel !== 1) {
      duckLevel = 1;
      duckListeners.forEach((listener) => listener());
    }
  }, params.holdMs);
}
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
  triggerMusicDuck(event);
  const hop = Math.min(step, hops.length - 1);
  const key = event === 'hop' ? 'hop-' + hop : event;
  const player = players.get(key) ?? createAudioPlayer(event === 'hop' ? hops[hop] : clips[event]);
  players.set(key, player);
  player.volume = perceptualGain(p.sfxVolume);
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

function BackgroundMusicPlayer() {
  const bg = useAudioPlayer(require('../../../assets/sounds/music.wav'));
  const volume = usePrefs((s) => s.musicVolume);
  const speaking = useSyncExternalStore(subscribeVoice, getVoiceSpeaking, getVoiceSpeaking);
  const duck = useSyncExternalStore(subscribeDuck, getDuckLevel, getDuckLevel);

  useEffect(() => {
    const base = perceptualGain(volume);
    const multiplier = (speaking ? 0.55 : 1) * duck;
    setMusicLevels(bg, base * multiplier);
  }, [bg, speaking, duck, volume]);

  useEffect(() => {
    const apply = (active: boolean) => {
      if (active) bg.play();
      else bg.pause();
    };
    apply(AppState.currentState === 'active');
    const sub = AppState.addEventListener('change', (s) => {
      apply(s === 'active');
    });
    return () => {
      sub.remove();
      bg.pause();
    };
  }, [bg]);

  return null;
}

export function AudioSession() {
  const sound = usePrefs((s) => s.sound);
  const music = usePrefs((s) => s.music);
  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(
      () => undefined,
    );
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') cancelAllHaptics();
    });
    return () => {
      sub.remove();
      players.forEach((p) => p.remove());
      players.clear();
    };
  }, []);
  return sound && music ? <BackgroundMusicPlayer /> : null;
}
