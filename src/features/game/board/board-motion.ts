import type { GameState, PlayerColor } from '../../../shared/domain/types';
import { evalCubicBezier, getSnakeCurve, squareToPixel, type Point2D } from '../snakes-and-ladders/snl.coordinates';
import { SNL_SNAKE_BY_HEAD } from '../snakes-and-ladders/snl.constants';
import { LUDO_HOP_MS, snlTiming } from '../motion';
import { getPieceScale, poses, waypoints, type Pose } from './positions';

type Hop = { start: number; duration: number; lift: number };
type Glide = { start: number; duration: number; from: Point2D; curve?: ReturnType<typeof getSnakeCurve>; lift: number };

type PawnMotion = {
  path: Point2D[];
  startScale: number;
  endScale: number;
  hops: Hop[];
  glide?: Glide;
  capture?: { start: number; duration: number; lengths: number[] };
};

export type BoardMotion = ReturnType<typeof planBoardMotion>;
export type Docks = Partial<Record<PlayerColor, Point2D>>;

function restingScale(pose: Pose, snl: boolean) {
  return getPieceScale(!snl && pose.progress < 0, pose.progress >= (snl ? 100 : 56), pose.count, false, snl);
}

export function planBoardMotion(before: GameState, game: GameState, angle: number, docks: Docks) {
  const snl = game.gameType === 'snakes_and_ladders';
  const previous = poses(before, angle);
  const current = poses(game, angle);
  const moves = new Map<string, PawnMotion>();
  const captures: { old: Pose; next: Pose; path: Point2D[] }[] = [];
  let advanceDuration = 0;
  let glideStart = 0;
  let hopStarts: number[] = [];

  for (const next of current) {
    const old = previous.find((p) => p.id === next.id);
    if (!old || old.progress === next.progress) continue;
    const move = game.lastSnlMove;
    if (snl && (!move || move.rollId === before.lastSnlMove?.rollId || move.tokenId !== next.id ||
      move.from !== old.progress || move.finalTo !== next.progress)) continue;

    const path = waypoints(old, next, snl, angle, move);
    if (!snl && old.progress >= 0 && next.progress < 0) {
      captures.push({ old, next, path });
      continue;
    }
    if (!snl && next.progress < old.progress) continue;

    const entering = old.progress <= 0 && snl;
    const dock = entering ? docks[next.color] : undefined;
    if (dock) path[0] = dock;
    const count = snl && move ? Math.max(0, move.steppedTo - move.from) : path.length - 1;
    const ludoDeploy = !snl && old.progress < 0;
    const hops: Hop[] = [];
    let end = 0;

    for (let i = 0; i < count; i++) {
      const duration = snl
        ? entering && i === 0
          ? Math.max(380, Math.min(640, Math.round(Math.hypot(path[1].x - path[0].x, path[1].y - path[0].y) * 1.05)))
          : count === 1 ? 360 : 320
        : ludoDeploy ? 300 : count === 1 ? 240 : LUDO_HOP_MS;
      hops.push({ start: end, duration, lift: entering && i === 0 ? 7.2 : ludoDeploy ? 7 : 4.5 });
      end += duration;
    }

    let glide: Glide | undefined;
    if (snl && move && (move.trigger === 'ladder' || move.trigger === 'snake') && move.steppedTo !== move.finalTo) {
      const from = squareToPixel(move.steppedTo);
      const timing = snlTiming(move, next.target);
      const snake = move.trigger === 'snake';
      const curve = snake ? {
        ...getSnakeCurve(move.steppedTo, move.finalTo, SNL_SNAKE_BY_HEAD[move.steppedTo]?.curveSign),
        p3: next.target,
      } : undefined;
      glideStart = end + (count > 0 ? 110 : 0);
      glide = { start: glideStart, duration: timing.glideMs, from, curve, lift: snake ? 2.5 : 4.5 };
      end = glideStart + timing.glideMs;
    }

    moves.set(next.id, {
      path: snl ? [...path.slice(0, count + 1), next.target] : path,
      startScale: dock ? 1.05 : restingScale(old, snl),
      endScale: restingScale(next, snl),
      hops,
      glide,
    });
    if (end > advanceDuration) {
      advanceDuration = end;
      hopStarts = hops.map((hop) => hop.start);
    }
  }

  const captureStart = advanceDuration ? advanceDuration + 55 : 0;
  let duration = advanceDuration;
  for (const { old, next, path } of captures) {
    const lengths = [0];
    for (let i = 1; i < path.length; i++) {
      lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    }
    const ms = Math.max(540, Math.min(1100, Math.round(lengths[lengths.length - 1] * 0.78)));
    duration = Math.max(duration, captureStart + ms);
    moves.set(next.id, {
      path, startScale: restingScale(old, snl), endScale: restingScale(next, snl), hops: [],
      capture: { start: captureStart, duration: ms, lengths },
    });
  }
  return { moves, duration, previous, current, captureStart, hopStarts, glideStart };
}

function ease(t: number) {
  'worklet';
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

export function sampleMotion(motion: PawnMotion, elapsed: number) {
  'worklet';
  const { path, startScale, endScale, hops, capture, glide } = motion;
  const last = path[path.length - 1];
  if (capture) {
    const t = Math.min(1, Math.max(0, (elapsed - capture.start) / capture.duration));
    const u = ease(t);
    const distance = u * capture.lengths[capture.lengths.length - 1];
    let i = 0;
    while (i < path.length - 2 && capture.lengths[i + 1] < distance) i++;
    const a = capture.lengths[i];
    const part = (distance - a) / Math.max(0.0001, capture.lengths[i + 1] - a);
    const lift = Math.sin(Math.PI * t);
    return {
      x: lerp(path[i].x, path[i + 1].x, part), y: lerp(path[i].y, path[i + 1].y, part),
      scale: lerp(startScale, endScale, u), lift: lift * 3.8, stretch: 0,
      shadowScale: 1 - lift * 0.12, opacity: t > 0 && t < 1 ? 0.9 - lift * 0.24 : 1,
    };
  }
  const index = hops.findIndex((hop) => elapsed < hop.start + hop.duration);
  const lastHop = hops[hops.length - 1];
  const hopEnd = lastHop ? lastHop.start + lastHop.duration : 0;
  if (index >= 0) {
    const hop = hops[index];
    const t = Math.max(0, (elapsed - hop.start) / hop.duration);
    const v0 = index === 0 ? 0 : 0.44;
    const v1 = index === hops.length - 1 ? 0 : 0.44;
    const u = (v0 + v1 - 2) * t * t * t + (3 - 2 * v0 - v1) * t * t + v0 * t;
    const lift = Math.sin(Math.PI * t);
    return {
      x: lerp(path[index].x, path[index + 1].x, u), y: lerp(path[index].y, path[index + 1].y, u),
      scale: lerp(startScale, glide ? 1.44 : endScale, ease(Math.max(0, elapsed / hopEnd))),
      lift: lift * hop.lift, stretch: lift, shadowScale: 1 - lift * 0.16,
      opacity: elapsed >= 0 ? 0.92 - lift * 0.24 : 1,
    };
  }
  if (glide) {
    const t = Math.min(1, Math.max(0, (elapsed - glide.start) / glide.duration));
    const u = ease(t);
    const curve = glide.curve;
    const point = curve
      ? evalCubicBezier(curve.p0, curve.c1, curve.c2, last, u)
      : { x: lerp(glide.from.x, last.x, u), y: lerp(glide.from.y, last.y, u) };
    const lift = Math.sin(Math.PI * t);
    return { ...point, scale: lerp(1.44, endScale, u), lift: lift * glide.lift, stretch: 0,
      shadowScale: 1 - lift * 0.14, opacity: elapsed >= glide.start && t < 1 ? 0.9 - lift * 0.2 : 1 };
  }
  return { ...last, scale: endScale, lift: 0, stretch: 0, shadowScale: 1, opacity: 1 };
}
