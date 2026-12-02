import { create } from 'zustand';

interface VoiceSpeakingStore {
  speaking: Record<string, boolean>;
}

const EMPTY_SPEAKING: Record<string, boolean> = Object.freeze({});

/**
 * Isolated store for high-frequency WebRTC speaking-level indicators.
 * Keeps speaking updates from re-rendering RoomScreen, Table, or Board.
 */
export const useVoiceSpeaking = create<VoiceSpeakingStore>(() => ({
  speaking: EMPTY_SPEAKING,
}));

export function setVoiceSpeakingMap(next: Record<string, boolean>) {
  const prev = useVoiceSpeaking.getState().speaking;
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  if (
    prevKeys.length === nextKeys.length &&
    nextKeys.every((key) => Boolean(prev[key]) === Boolean(next[key]))
  ) {
    return;
  }
  useVoiceSpeaking.setState({ speaking: next });
}

export function clearVoiceSpeakingMap() {
  if (Object.keys(useVoiceSpeaking.getState().speaking).length > 0) {
    useVoiceSpeaking.setState({ speaking: EMPTY_SPEAKING });
  }
}

export function usePlayerSpeaking(playerId?: string): boolean {
  return useVoiceSpeaking((s) => (playerId ? !!s.speaking[playerId] : false));
}
