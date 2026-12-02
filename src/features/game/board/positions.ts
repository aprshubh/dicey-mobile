import { OFFLINE_TRACK_LENGTH } from '../ludo/offlineLudo';
import type { GameState, PlayerColor, SnlMoveTransition } from '../../../shared/domain/types';
import { getBoardCoords } from '../ludo/board.coordinates';
import { getClusterOffset, getFinishSlotPixelCoords } from '../ludo/board.constants';
import {
  getSnlClusterOffset,
  squareToPixel,
  getSnakeCurve,
  evalCubicBezier,
  type Point2D,
} from '../snakes-and-ladders/snl.coordinates';
import { SNL_SNAKE_BY_HEAD } from '../snakes-and-ladders/snl.constants';
export function point(color: PlayerColor, progress: number, index: number, snl: boolean): Point2D {
  if (snl) return squareToPixel(progress);
  const [r, c] = getBoardCoords(color, progress, index, OFFLINE_TRACK_LENGTH);
  const add = progress < 0 ? 0 : 20;
  return { x: c * 40 + add, y: r * 40 + add };
}
export function rotate(p: Point2D, angle: number): Point2D {
  switch (angle) {
    case 90:
      return { x: 600 - p.y, y: p.x };
    case 180:
      return { x: 600 - p.x, y: 600 - p.y };
    case 270:
      return { x: p.y, y: 600 - p.x };
    default:
      return p;
  }
}
export function getPieceScale(
  isYard: boolean,
  isFinished: boolean,
  groupSize: number,
  isInteractive: boolean,
  snl: boolean,
): number {
  if (snl) {
    return groupSize >= 3 ? 1.08 : groupSize === 2 ? 1.24 : 1.44;
  }
  if (isYard) return isInteractive ? 1.86 : 1.76;
  if (isFinished) return groupSize >= 3 ? 0.76 : 0.86;
  if (groupSize >= 5) return isInteractive ? 0.84 : 0.74;
  if (groupSize >= 3) return isInteractive ? 0.96 : 0.86;
  if (groupSize === 2) return isInteractive ? 1.12 : 1.02;
  return isInteractive ? 1.44 : 1.35;
}

export function poses(game: GameState, angle: number) {
  const snl = game.gameType === 'snakes_and_ladders';
  const items = game.players.flatMap((p) => {
    if (snl && p.finishRank === 99) return [];
    return (snl ? p.tokens.slice(0, 1) : p.tokens).map((token, index) => ({
      id: token.id,
      playerName: p.name,
      progress: token.progress,
      color: p.color,
      index,
      center: point(p.color, token.progress, index, snl),
    }));
  });
  return items.map((item) => {
    const peers = items.filter(
      (other) => snl
        ? other.progress === item.progress
        : other.center.x === item.center.x && other.center.y === item.center.y,
    );
    const idx = peers.indexOf(item),
      count = peers.length;
    let { x, y } = item.center;
    if (!snl && item.progress >= 56) {
      [x, y] = getFinishSlotPixelCoords(item.color, idx, count);
    } else if (snl) {
      const d = getSnlClusterOffset(idx, count);
      x += d.x;
      y += d.y;
    } else {
      const [dx, dy] = getClusterOffset(idx, count, angle);
      x += dx;
      y += dy;
    }
    return { ...item, target: rotate({ x, y }, angle), count };
  });
}
export type Pose = ReturnType<typeof poses>[number];
export function waypoints(
  old: Pose,
  next: Pose,
  snl: boolean,
  angle: number,
  move?: SnlMoveTransition | null,
) {
  const route: Point2D[] = [old.target];
  const push = (progress: number) =>
    route.push(rotate(point(next.color, progress, next.index, snl), angle));
  if (
    snl &&
    move?.tokenId === next.id &&
    move.from === old.progress &&
    move.finalTo === next.progress
  ) {
    for (let n = move.from + 1; n <= move.steppedTo; n++) {
      if (n === move.steppedTo && n === move.finalTo) route.push(next.target);
      else push(n);
    }
    if (move.trigger === 'snake') {
      const def = SNL_SNAKE_BY_HEAD[move.steppedTo],
        c = getSnakeCurve(move.steppedTo, move.finalTo, def?.curveSign);
      for (let n = 1; n <= 8; n++)
        route.push(evalCubicBezier(c.p0, c.c1, c.c2, next.target, n / 9));
    } else if (move.trigger === 'ladder') {
      const a = squareToPixel(move.steppedTo),
        b = next.target;
      for (let n = 1; n <= 5; n++)
        route.push({ x: a.x + ((b.x - a.x) * n) / 6, y: a.y + ((b.y - a.y) * n) / 6 });
    }
  } else if (
    !snl &&
    old.progress >= 0 &&
    next.progress > old.progress &&
    next.progress - old.progress <= 6
  ) {
    for (let n = old.progress + 1; n < next.progress; n++) push(n);
  }
  if (!snl && old.progress >= 0 && next.progress < 0) {
    for (let n = old.progress - 1; n >= 0; n--) push(n);
  }
  if (route.length > 1 && route.at(-1)?.x === next.target.x && route.at(-1)?.y === next.target.y)
    return route;
  route.push(next.target);
  return route;
}
