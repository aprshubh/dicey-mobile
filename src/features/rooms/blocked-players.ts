import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type BlockedPlayer = { id: string; name: string };
type BlockedPlayers = Record<string, BlockedPlayer[]>;

export const noBlockedPlayers: BlockedPlayer[] = [];
export const useBlockedPlayers = create<{ byAccount: BlockedPlayers }>()(
  persist(() => ({ byAccount: {} }), {
    name: 'dicey.blocked-players',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

export function toggleBlockedPlayer(accountId: string, player: BlockedPlayer) {
  useBlockedPlayers.setState(({ byAccount }) => {
    const current = byAccount[accountId] ?? [];
    const blocked = current.some(({ id }) => id === player.id);
    const next = blocked ? current.filter(({ id }) => id !== player.id) : [...current, player];
    return { byAccount: { ...byAccount, [accountId]: next } };
  });
}

export function clearBlockedPlayers(accountId: string) {
  useBlockedPlayers.setState(({ byAccount }) => {
    const next = { ...byAccount };
    delete next[accountId];
    return { byAccount: next };
  });
}
