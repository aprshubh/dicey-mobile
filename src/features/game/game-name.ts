import type { GameType } from '../../shared/domain/types';

export const gameName = (type?: GameType) =>
  type === 'snakes_and_ladders' ? 'Snakes & Ladders' : 'Ludo';
