import { restoreSavedMatch } from '../src/features/offline/saved-match';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTransport, ApiError, type Tokens } from '../src/shared/network/transport';
import {
  createOfflineSnlGame,
  rollOfflineSnlDice,
} from '../src/features/game/snakes-and-ladders/offlineSnl';
import {
  createOfflineGame,
  rollOfflineDice,
  moveOfflineToken,
  chooseBotMove,
} from '../src/features/game/ludo/offlineLudo';
import {
  squareToGrid,
  squareToPixel,
} from '../src/features/game/snakes-and-ladders/snl.coordinates';
import { poses, point, rotate, waypoints } from '../src/features/game/board/positions';
import { SNL_LADDERS, SNL_SNAKES } from '../src/features/game/snakes-and-ladders/snl.constants';
import { mergeChatMessages, normalizeChatText } from '../src/features/rooms/chat-messages';
import type { ChatMessage } from '../src/shared/domain/types';
const config = {
  playerCount: 2 as const,
  mode: 'vs-computer' as const,
  humanColor: 'red' as const,
  snlEntryRule: 'classic' as const,
  playerNames: [],
};
test('Snakes uses all sixteen web transitions and preserves the rolled path', () => {
  for (const { from, to } of [...SNL_LADDERS, ...SNL_SNAKES]) {
    const before = createOfflineSnlGame(config);
    before.players[0].tokens[0].progress = from - 1;
    const after = rollOfflineSnlDice(before, 1).state;
    assert.equal(after.players[0].tokens[0].progress, to);
    assert.equal(after.lastSnlMove?.steppedTo, from);
    const path = waypoints(poses(before, 0)[0], poses(after, 0)[0], true, 0, after.lastSnlMove);
    assert.deepEqual(path[1], squareToPixel(from));
    assert.deepEqual(path.at(-1), squareToPixel(to));
  }
});
test('Open-on-six allows a one or six, third consecutive six forfeits and exact finish is required', () => {
  const start = createOfflineSnlGame({ ...config, snlEntryRule: 'open_on_six' });
  assert.equal(rollOfflineSnlDice(start, 2).trigger, 'locked');
  for (const v of [1, 6])
    assert.equal(rollOfflineSnlDice(start, v).state.players[0].tokens[0].progress, 1);
  start.players[0].tokens[0].progress = 98;
  start.consecutiveSixes = 2;
  assert.equal(rollOfflineSnlDice(start, 6).trigger, 'forfeit');
  assert.equal(rollOfflineSnlDice(start, 3).trigger, 'overshoot');
  assert.equal(rollOfflineSnlDice(start, 2).state.winnerId, start.players[0].id);
});
test('Board coordinates agree on yards, safe starts, home lanes and serpentine corners', () => {
  assert.deepEqual(point('red', -1, 0, false), { x: 74, y: 74 });
  assert.deepEqual(point('red', 0, 0, false), { x: 60, y: 260 });
  assert.deepEqual(point('red', 51, 0, false), { x: 60, y: 300 });
  assert.deepEqual(rotate({ x: 60, y: 260 }, 270), { x: 260, y: 540 });
  assert.deepEqual([1, 10, 11, 20, 100].map(squareToGrid), [
    [9, 0],
    [9, 9],
    [8, 9],
    [8, 0],
    [0, 0],
  ]);
});
test('Complete seeded offline matches for every seat count, game and Ludo format', () => {
  let seed = 3;
  const die = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 1 + Math.floor((seed / 4294967296) * 6);
  };
  for (const count of [2, 3, 4] as const) {
    for (const snl of [true, false])
      for (const quick of [true, false]) {
        let game = snl
          ? createOfflineSnlGame({ ...config, playerCount: count })
          : createOfflineGame({
              ...config,
              playerCount: count,
              tokensToWin: quick ? 1 : 4,
              teamMode: count === 4,
            });
        for (let i = 0; i < 12000 && game.phase !== 'finished'; i++) {
          if (game.phase === 'awaiting_move') {
            const id = chooseBotMove(game);
            assert.ok(id);
            game = moveOfflineToken(game, id).state;
          } else
            game = snl ? rollOfflineSnlDice(game, die()).state : rollOfflineDice(game, die()).state;
        }
        assert.equal(game.phase, 'finished');
        assert.ok(game.winnerId || game.winnerTeamId);
      }
  }
});
function reply(status: number, data: unknown, cookies: string | null = null) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => cookies },
    json: async () => data,
  };
}
test('Native client stores both HTTP-only cookies, rotates once for parallel 401s, then retries with Bearer', async () => {
  let value: Tokens | null = null,
    refreshes = 0;
  const vault = {
    read: async () => value,
    write: async (v: Tokens | null) => {
      value = v;
    },
  };
  const api = createTransport(
    '',
    async (path, options) => {
      assert.equal(options.credentials, 'omit');
      assert.equal(options.headers['X-Client-Type'], 'mobile');
      if (path === '/auth/login')
        return reply(
          200,
          { data: { user: {} } },
          'accessToken=a; HttpOnly; Expires=Wed, 25 Dec 2030 00:00:00 GMT, refreshToken=b; HttpOnly',
        );
      if (path === '/auth/refresh-token') {
        refreshes++;
        assert.equal(JSON.parse(options.body!).refreshToken, 'b');
        await new Promise((r) => setTimeout(r, 5));
        return reply(200, { success: true }, 'accessToken=c; HttpOnly, refreshToken=d; HttpOnly');
      }
      return options.headers.Authorization === 'Bearer c'
        ? reply(200, { success: true })
        : reply(401, { message: 'expired' });
    },
    vault,
    () => assert.fail('valid session cleared'),
  );
  await api('/auth/login', { method: 'POST' });
  assert.deepEqual(value, { accessToken: 'a', refreshToken: 'b' });
  await Promise.all([api('/rooms'), api('/friends')]);
  assert.equal(refreshes, 1);
  assert.deepEqual(value, { accessToken: 'c', refreshToken: 'd' });
});
test('Expired refresh clears session; password changes save rotated credentials', async () => {
  let pair: Tokens | null = { accessToken: 'a', refreshToken: 'b' },
    expired = 0;
  const request = createTransport(
    '',
    async (path) =>
      path === '/auth/change-password'
        ? reply(200, { success: true }, 'accessToken=c, refreshToken=d')
        : reply(401, { message: 'expired' }),
    {
      read: async () => pair,
      write: async (v) => {
        pair = v;
      },
    },
    () => {
      expired++;
    },
  );
  await request('/auth/change-password', { method: 'POST' });
  assert.deepEqual(pair, { accessToken: 'c', refreshToken: 'd' });
  await assert.rejects(request('/auth/me'), ApiError);
  assert.equal(pair, null);
  assert.equal(expired, 1);
});

test('Browser sessions use HttpOnly cookies and retry a late 401 without rotating again', async () => {
  let refreshes = 0;
  let finishOldRequest!: () => void;
  const oldRequest = new Promise<void>((resolve) => { finishOldRequest = resolve; });
  const request = createTransport(
    '',
    async (path, options) => {
      assert.equal(options.credentials, 'include');
      assert.deepEqual(options.headers, { 'Content-Type': 'application/json' });
      if (path === '/auth/login') return reply(200, { success: true });
      if (path === '/auth/refresh-token') {
        assert.deepEqual(JSON.parse(options.body!), {});
        refreshes++;
        return reply(200, { success: true });
      }
      if (refreshes) return reply(200, { success: true });
      if (path === '/rooms') await oldRequest;
      return reply(401, { message: 'Expired' });
    },
    {
      read: async () => assert.fail('Browser should not read SecureStore'),
      write: async () => assert.fail('Browser should not write SecureStore'),
    },
    () => assert.fail('Valid browser session cleared'),
    { cookieSession: true },
  );
  await request('/auth/login', { method: 'POST' });
  const rooms = request('/rooms');
  await request('/friends');
  finishOldRequest();
  await rooms;
  assert.equal(refreshes, 1);
});

test('Chat merges a late snapshot with live messages, deduplicates, and retains the newest 50', () => {
  const message = (index: number): ChatMessage => ({
    id: String(index), roomId: 'room', senderId: 'player', senderName: 'Player', senderColor: 'red',
    text: `Message ${index}`, createdAt: new Date(index * 1000).toISOString(),
  });
  const snapshot = Array.from({ length: 50 }, (_, index) => message(index));
  const merged = mergeChatMessages([message(49), message(50)], snapshot);
  assert.deepEqual(merged.map((item) => item.id), Array.from({ length: 50 }, (_, index) => String(index + 1)));
  assert.deepEqual(mergeChatMessages(merged, []), merged);
  assert.equal(normalizeChatText('   Hi\u200B  there!\n 🎲  '), 'Hi there! 🎲');
});

test('Account deletion clears native credentials and notifies the session exactly once', async () => {
  let stored: Tokens | null = { accessToken: 'access', refreshToken: 'refresh' };
  let expired = 0;
  const transport = createTransport('https://example.test', async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer access');
    assert.deepEqual(JSON.parse(options.body ?? ''), { otp: '123456' });
    return new Response(JSON.stringify({ success: true }));
  }, {
    read: async () => stored,
    write: async (value) => { stored = value; },
  }, () => { expired++; });

  await transport('/auth/delete-account/confirm', { method: 'POST', body: JSON.stringify({ otp: '123456' }) });
  assert.equal(stored, null);
  assert.equal(expired, 1);
});

test('Saved matches migrate legacy Ludo and reject corrupt active player or token data', () => {
  const config = { mode: 'pass-and-play', playerCount: 2, humanColor: 'red', playerNames: [] } as const;
  const setup = { ...config, playerNames: [] as string[] };
  const game = createOfflineGame(setup);
  const { gameType: _gameType, ...legacyGame } = game;
  assert.equal(restoreSavedMatch({ game: legacyGame, config: setup }).game?.gameType, 'ludo');
  assert.equal(restoreSavedMatch({ game: { ...game, currentPlayerIndex: 6 }, config: setup }).game, null);
  assert.equal(restoreSavedMatch({
    game: { ...game, players: game.players.map((player) => ({ ...player, tokens: [{ id: 'bad', progress: 200 }] })) },
    config: setup,
  }).game, null);
});
