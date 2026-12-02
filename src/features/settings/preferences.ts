import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameType } from '../../shared/domain/types';

interface Preferences {
  theme: 'System' | 'Light' | 'Dark';
  sound: boolean;
  sfx: boolean;
  music: boolean;
  haptics: boolean;
  sfxVolume: number;
  musicVolume: number;
  voiceVolume: number;
  gameType: GameType;
  chatPolicyAccepted: boolean;
}
export const usePrefs = create<Preferences>()(
  persist<Preferences>(
    () => ({
      theme: 'Light',
      sound: true,
      sfx: true,
      music: false,
      haptics: true,
      sfxVolume: 0.75,
      musicVolume: 0.35,
      voiceVolume: 0.95,
      gameType: 'ludo',
      chatPolicyAccepted: false,
    }),
    { name: 'dicey.settings', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
