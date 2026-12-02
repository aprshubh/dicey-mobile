import type { PlayerColor } from '../../../shared/domain/types.ts';
import {
  BASE_SLOTS,
  FINISH_POINTS,
  HOME_PATHS,
  START_OFFSET,
  TRACK_PATH,
} from './board.constants.ts';

export const getBoardCoords = (
  color: PlayerColor,
  progress: number,
  tokenIndex: number,
  trackLength: number,
): [number, number] => {
  if (progress < 0) {
    return BASE_SLOTS[color][tokenIndex] ?? [2, 2];
  }
  if (progress < trackLength) {
    return TRACK_PATH[(START_OFFSET[color] + progress) % 52];
  }
  const homeIdx = progress - trackLength;
  if (homeIdx < 5) {
    return HOME_PATHS[color][homeIdx];
  }
  return FINISH_POINTS[color];
};
