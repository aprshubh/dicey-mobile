import assert from 'node:assert/strict';
import test from 'node:test';
import { planBoardMotion, sampleMotion } from '../src/features/game/board/board-motion';
import { createOfflineGame } from '../src/features/game/ludo/offlineLudo';
import { createOfflineSnlGame, rollOfflineSnlDice } from '../src/features/game/snakes-and-ladders/offlineSnl';
import { evalCubicBezier, getSnakeCurve, squareToPixel } from '../src/features/game/snakes-and-ladders/snl.coordinates';
import { SNL_SNAKES } from '../src/features/game/snakes-and-ladders/snl.constants';

const local = { playerCount: 2, mode: 'pass-and-play', humanColor: 'blue' } as const;

test('Ludo capture waits for the attacker to land before returning the pawn to its yard', () => {
  const before = createOfflineGame({ ...local, playerNames: [] });
  const [attacker, victim] = before.players;
  attacker.tokens[0].progress = 9;
  victim.tokens[0].progress = 32;
  const after = structuredClone(before);
  after.players[0].tokens[0].progress = 10;
  after.players[1].tokens[0].progress = -1;

  const plan = planBoardMotion(before, after, 270, {});
  const advance = plan.moves.get(attacker.tokens[0].id)!;
  const capture = plan.moves.get(victim.tokens[0].id)!;
  const start = sampleMotion(capture, 0);
  assert.equal(advance.hops[0].duration, 240);
  assert.equal(plan.captureStart, 295);
  assert.deepEqual(sampleMotion(capture, 294), start);
  assert.ok(sampleMotion(capture, 400).lift > 0);
  assert.deepEqual(
    { x: sampleMotion(capture, plan.duration).x, y: sampleMotion(capture, plan.duration).y },
    plan.current.find((pose) => pose.id === victim.tokens[0].id)?.target,
  );
});

test('Snakes & Ladders launch starts at the measured tray dock and lands on the first square', () => {
  const before = createOfflineSnlGame({ ...local, snlEntryRule: 'classic' });
  const player = before.players[before.currentPlayerIndex];
  const dock = { x: 160, y: 665 };
  const after = rollOfflineSnlDice(before, 1).state;
  const plan = planBoardMotion(before, after, 0, { [player.color]: dock });
  const motion = plan.moves.get(player.tokens[0].id)!;
  const launch = sampleMotion(motion, 0);
  const end = sampleMotion(motion, plan.duration);

  assert.deepEqual({ x: launch.x, y: launch.y }, dock);
  assert.equal(launch.scale, 1.05);
  assert.equal(motion.hops[0].lift, 7.2);
  assert.deepEqual({ x: end.x, y: end.y }, squareToPixel(1));
});

test('Snakes & Ladders follows the web snake curve after the 110 ms pause', () => {
  const { from, to, curveSign } = SNL_SNAKES[0];
  const before = createOfflineSnlGame({ ...local, snlEntryRule: 'classic' });
  const player = before.players[before.currentPlayerIndex];
  player.tokens[0].progress = from - 2;
  const after = rollOfflineSnlDice(before, 2).state;
  const plan = planBoardMotion(before, after, 0, {});
  const motion = plan.moves.get(player.tokens[0].id)!;
  const slide = motion.glide!;
  const waiting = sampleMotion(motion, slide.start - 1);
  const halfway = sampleMotion(motion, slide.start + slide.duration / 2);
  const curve = getSnakeCurve(from, to, curveSign);

  assert.equal(slide.start, 2 * 320 + 110);
  assert.deepEqual({ x: waiting.x, y: waiting.y }, squareToPixel(from));
  assert.deepEqual({ x: halfway.x, y: halfway.y }, evalCubicBezier(curve.p0, curve.c1, curve.c2, curve.p3, 0.5));
});
