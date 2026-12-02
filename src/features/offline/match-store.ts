import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { restoreSavedMatch, type OfflineMatchSetup, type SavedMatch } from './saved-match';
import { createOfflineGame } from '../game/ludo/offlineLudo';
import { createOfflineSnlGame } from '../game/snakes-and-ladders/offlineSnl';
export const useMatch = create<SavedMatch>()(
  persist<SavedMatch>(() => ({ game: null, config: null }), {
    name: 'dicey.offline',
    storage: createJSONStorage(() => AsyncStorage),
    version: 1,
    migrate: (saved, oldVersion) => restoreSavedMatch(oldVersion === 0 ? saved : null),
    merge: (saved, current) => current.game ? current : restoreSavedMatch(saved),
  }),
);
export function startMatch(config: OfflineMatchSetup) {
  const game =
    config.gameType === 'snakes_and_ladders'
      ? createOfflineSnlGame({ ...config, snlEntryRule: config.snlEntryRule ?? 'classic' })
      : createOfflineGame(config);
  if (config.mode === 'vs-computer') {
    const human = game.players[0];
    human.name = config.humanName?.trim() || human.name;
  } else {
    game.players.forEach((player, index) => {
      const bot = config.bots?.[index] ?? player.isBot;
      const defaultName =
        bot === player.isBot ? player.name : bot ? 'Bot ' + index : 'Player ' + (index + 1);
      player.isBot = bot;
      player.name = config.playerNames[index]?.trim() || defaultName;
    });
  }
  useMatch.setState({ game, config });
}
