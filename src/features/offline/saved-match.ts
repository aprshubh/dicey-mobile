import type { GameState } from '../../shared/domain/types';
import type { OfflineSetupConfig } from '../game/ludo/offlineLudo';

export type OfflineMatchSetup = OfflineSetupConfig & { bots?: boolean[]; humanName?: string };
export type SavedMatch = { game: GameState | null; config: OfflineMatchSetup | null };

const emptyMatch: SavedMatch = { game: null, config: null };
const colors = ['red', 'green', 'blue', 'yellow'];
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isIntegerBetween = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export function restoreSavedMatch(value: unknown): SavedMatch {
  if (!isRecord(value) || !isRecord(value.game) || !isRecord(value.config)) return emptyMatch;
  const { game, config } = value;
  const gameType = game.gameType ?? config.gameType ?? 'ludo';
  if (
    (gameType !== 'ludo' && gameType !== 'snakes_and_ladders') ||
    (config.gameType !== undefined && config.gameType !== gameType) ||
    (config.mode !== 'vs-computer' && config.mode !== 'pass-and-play') ||
    (config.teamMode !== undefined && typeof config.teamMode !== 'boolean') ||
    (config.tokensToWin !== undefined && config.tokensToWin !== 1 && config.tokensToWin !== 4) ||
    !isIntegerBetween(config.playerCount, 2, 4) ||
    typeof config.humanColor !== 'string' || !colors.includes(config.humanColor) ||
    !Array.isArray(config.playerNames) || !config.playerNames.every((name) => typeof name === 'string') ||
    (config.bots !== undefined && (!Array.isArray(config.bots) || !config.bots.every((bot) => typeof bot === 'boolean'))) ||
    (config.humanName !== undefined && typeof config.humanName !== 'string') ||
    typeof game.id !== 'string' ||
    !Array.isArray(game.players) ||
    game.players.length !== (config.teamMode ? 4 : config.playerCount) ||
    !isIntegerBetween(game.currentPlayerIndex, 0, game.players.length - 1) ||
    !isIntegerBetween(game.revision, 0, Number.MAX_SAFE_INTEGER) ||
    !isIntegerBetween(game.consecutiveSixes, 0, 3) ||
    (game.phase !== 'awaiting_roll' && game.phase !== 'awaiting_move' && game.phase !== 'finished') ||
    (game.phase === 'awaiting_move' && !isIntegerBetween(game.diceValue, 1, 6)) ||
    (game.diceValue !== null && !isIntegerBetween(game.diceValue, 1, 6)) ||
    (game.winnerId !== null && typeof game.winnerId !== 'string')
  ) return emptyMatch;

  const snl = gameType === 'snakes_and_ladders';
  const validPlayers = game.players.every((player) =>
    isRecord(player) &&
    typeof player.id === 'string' &&
    typeof player.name === 'string' &&
    typeof player.color === 'string' &&
    colors.includes(player.color) &&
    Array.isArray(player.tokens) &&
    player.tokens.length === (snl ? 1 : 4) &&
    player.tokens.every((token) =>
      isRecord(token) && typeof token.id === 'string' && isIntegerBetween(token.progress, -1, snl ? 100 : 56)
    ),
  );
  if (!validPlayers) return emptyMatch;

  return {
    game: { ...game, gameType } as unknown as GameState,
    config: { ...config, gameType } as unknown as OfflineMatchSetup,
  };
}
