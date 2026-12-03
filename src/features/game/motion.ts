import type { SnlMoveTransition } from '../../shared/domain/types';
import { squareToPixel, type Point2D } from './snakes-and-ladders/snl.coordinates';

export const DICE_ROLL_MS = 860;
export const DICE_MIN_LANDING_MS = 180;
export const LUDO_HOP_MS = 212;

export function snlTiming(move: SnlMoveTransition, end: Point2D = squareToPixel(move.finalTo)) {
  const steps = Math.max(0, move.steppedTo - move.from);
  const hopMs = steps === 1 ? 360 : 320;
  const glide = move.trigger === 'ladder' || move.trigger === 'snake';
  const start = squareToPixel(move.steppedTo);
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const glideMs =
    move.trigger === 'snake'
      ? Math.max(820, Math.min(1380, Math.round(distance * 2.8)))
      : glide
        ? Math.max(680, Math.min(1150, Math.round(distance * 2.45)))
        : 0;
  const glideStart = steps * hopMs + (glide && steps > 0 ? 110 : 0);
  return { steps, hopMs, glideMs, glideStart, duration: glideStart + glideMs };
}
