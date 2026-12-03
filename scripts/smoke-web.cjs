require('tsx/cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright-core');
const { createOfflineGame, rollOfflineDice } = require('../src/features/game/ludo/offlineLudo.ts');

const root = path.resolve(process.argv[2] ?? 'dist');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  const candidate = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!candidate.startsWith(root + path.sep) && candidate !== root) return res.writeHead(404).end();
  const file = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ? candidate
    : path.join(root, 'index.html');
  const stream = fs.createReadStream(file);
  stream.once('error', () => res.writeHead(404).end());
  res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
  stream.pipe(res);
});

const roomId = 'b0ed0c24-ab61-4a2d-beba-f094623b6f3d';
const user = { id: '000000000000000000000001', name: 'Alex', email: 'alex@example.test', role: 'user' };
const other = { id: '000000000000000000000002', name: 'Sam' };
const now = new Date().toISOString();
const room = {
  id: roomId, code: 'ROOM12', ownerId: user.id, status: 'waiting', gameType: 'ludo',
  maxPlayers: 4, isPrivate: true, game: null, revision: 1, createdAt: now, updatedAt: now,
  players: [{ ...user, color: 'red', joinedAt: now }, { ...other, color: 'blue', joinedAt: now }],
};

async function smoke() {
  if (!fs.existsSync(path.join(root, 'index.html'))) throw Error('Export the web bundle before running the smoke test.');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    let roomGone = false;
    let signedIn = true;
    let socket;
    let reported;
    let blockOnline = false;
    let resolveFrame;
    const nextFrame = new Promise((resolve) => { resolveFrame = resolve; });
    let releaseOnlineRoll;
    const onlineRollResponse = new Promise((resolve) => { releaseOnlineRoll = resolve; });
    await page.route('https://dicey.invalid/app-status.json', (route) => route.fulfill({
      headers: { 'Access-Control-Allow-Origin': origin },
      json: { maintenance: blockOnline },
    }));
    await page.route('**/api/v1/**', async (route) => {
      const request = route.request();
      const end = new URL(request.url()).pathname.split('/api/v1')[1];
      const headers = {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Headers': 'content-type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const data = {
        '/auth/session': { user: signedIn ? user : null },
        '/friends': { friends: [], incomingRequests: [], outgoingRequests: [], roomInvites: [] },
        '/matches/stats': { stats: { gamesPlayed: 0, wins: 0, losses: 0, winRate: 0 } },
        '/realtime/ticket': { ticket: 'fixture', websocketPath: '/realtime' },
        ['/rooms/' + roomId]: { room },
        ['/rooms/' + roomId + '/voice/ice']: { iceServers: [] },
        '/rooms/public': { rooms: [] },
      }[end];
      if (end === '/rooms/' + roomId && roomGone) {
        return route.fulfill({ status: 404, headers, json: { message: 'Room not found or expired' } });
      }
      if (end === '/rooms/join' && request.method() === 'POST') {
        assert.equal(request.postDataJSON().code, room.code);
        return route.fulfill({ headers, json: { success: true, data: { room } } });
      }
      if (end === '/rooms/' + roomId + '/roll' && request.method() === 'POST') {
        assert.equal(request.postDataJSON().expectedRevision, room.revision);
        await onlineRollResponse;
        room.game = rollOfflineDice(room.game, 4).state;
        room.revision += 1;
        return route.fulfill({ headers, json: { success: true, data: { room } } });
      }
      if (end === '/auth/delete-account/request-otp') {
        return route.fulfill({ headers, json: { success: true, message: 'Email code sent.' } });
      }
      if (end === '/auth/delete-account/confirm') {
        assert.deepEqual(request.postDataJSON(), { otp: '123456' });
        signedIn = false;
        return route.fulfill({ headers, json: { success: true } });
      }
      if (end === '/rooms/' + roomId + '/reports') {
        reported = request.postDataJSON();
        return route.fulfill({ status: 201, headers, json: { success: true } });
      }
      return route.fulfill({ status: data ? 200 : 404, headers, json: data ? { success: true, data } : {} });
    });
    await page.routeWebSocket('**/realtime?*', (ws) => {
      socket = ws;
      ws.onMessage((raw) => {
        const frame = JSON.parse(raw.toString());
        if (frame.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
        if (frame.type === 'room:subscribe' && !roomGone) {
          ws.send(JSON.stringify({ type: 'room:subscribed', roomId }));
          ws.send(JSON.stringify({ type: 'room:chat-history', roomId, messages: [] }));
        }
        if (frame.type === 'room:chat') resolveFrame(frame);
      });
    });

    // Cold-route checks in fresh browser contexts (verifies CanvasKit-independent Home, Settings, Auth)
    for (const [routePath, expectedText] of [
      ['/', 'Pick a game'],
      ['/settings', 'Settings'],
      ['/auth', 'Welcome back. Sign in to play with friends.'],
    ]) {
      const coldCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      const coldPage = await coldCtx.newPage();
      const pageErrors = [];
      const canvasKitRequests = [];
      coldPage.on('pageerror', (err) => pageErrors.push(err.message));
      coldPage.on('request', (req) => {
        if (req.url().includes('canvaskit.wasm')) canvasKitRequests.push(req.url());
      });
      await coldPage.goto(origin + routePath);
      await coldPage.getByText(expectedText, { exact: true }).waitFor();
      assert.deepEqual(pageErrors, [], `Unexpected pageerror on cold ${routePath}: ${pageErrors.join('; ')}`);
      assert.deepEqual(canvasKitRequests, [], `CanvasKit should not load on cold ${routePath}`);
      await coldCtx.close();
    }
    console.log('Passed CanvasKit-free cold-route checks for /, /settings, and /auth.');

    await page.setViewportSize({ width: 390, height: 650 });
    await page.goto(origin);
    const homeHeader = page.getByTestId('home-header');
    const homeScroll = page.getByTestId('home-scroll');
    const gamePicker = homeScroll.getByText('Pick a game', { exact: true });
    await gamePicker.waitFor();
    const homeHeaderBounds = await homeHeader.boundingBox();
    const pickerBounds = await gamePicker.boundingBox();
    assert.ok(homeHeaderBounds && pickerBounds);
    await homeScroll.evaluate((element) => { element.scrollTop = 120; });
    const scrolledPickerBounds = await gamePicker.boundingBox();
    assert.ok(scrolledPickerBounds && scrolledPickerBounds.y < pickerBounds.y);
    assert.deepEqual(await homeHeader.boundingBox(), homeHeaderBounds);
    await homeHeader.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.waitForURL(origin + '/settings');
    console.log('Passed fixed Home branding and Settings while scrolling.');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin);
    await page.getByText('Pick a game').waitFor();
    const config = { gameType: 'ludo', mode: 'pass-and-play', playerCount: 2, humanColor: 'red', playerNames: ['Test A', 'Test B'] };
    const game = createOfflineGame(config);
    const save = (gameState) => page.evaluate((match) => {
      localStorage.setItem('dicey.offline', JSON.stringify({ state: match, version: 0 }));
    }, { game: gameState, config });
    await save({ ...game, phase: 'finished', winnerId: game.players[0].id });
    await page.reload();
    await page.getByText('Pick a game').waitFor();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('dicey.offline')).version === 1);
    assert.equal(await page.getByRole('button', { name: /Resume offline match/ }).count(), 0);

    const playableGame = structuredClone(game);
    const [firstPawn, secondPawn] = playableGame.players[playableGame.currentPlayerIndex].tokens;
    firstPawn.progress = 1;
    secondPawn.progress = 8;
    await save(playableGame);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(origin + '/game/offline');
    const rollDice = page.getByRole('button', { name: 'Roll dice', exact: true });
    await rollDice.waitFor();
    assert.equal(await rollDice.count(), 1);
    assert.equal(await page.getByText('Roll Dice', { exact: true }).count(), 0);
    const boardFrame = page.getByTestId('game-board-frame');
    const initialBoardBounds = await boardFrame.boundingBox();
    assert.ok(initialBoardBounds);
    const sampler = await boardFrame.evaluateHandle((element) => {
      const initial = element.getBoundingClientRect();
      let moved = false;
      let frame;
      const sample = () => {
        const next = element.getBoundingClientRect();
        moved ||= ['x', 'y', 'width', 'height'].some((key) => next[key] !== initial[key]);
        frame = requestAnimationFrame(sample);
      };
      frame = requestAnimationFrame(sample);
      return () => {
        cancelAnimationFrame(frame);
        return moved;
      };
    });
    await rollDice.click();
    await page.getByRole('button', { name: /token 1, 1 steps from start/ }).click();
    await rollDice.waitFor();
    assert.equal(await sampler.evaluate((stop) => stop()), false);
    await sampler.dispose();
    assert.deepEqual(await boardFrame.boundingBox(), initialBoardBounds);
    console.log('Passed tray dice input and stable board position during a roll and pawn move.');
    await page.getByRole('button', { name: 'Go back' }).click();
    await page.getByText('Leave match?', { exact: true }).waitFor();
    await page.getByRole('button', { name: /^(Stay|Keep playing)$/ }).click();
    await page.getByText('Leave match?', { exact: true }).waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Go back' }).click();
    await page.getByRole('button', { name: 'Leave match', exact: true }).click();
    await page.waitForURL(origin + '/');
    console.log('Passed offline save migration, completed-match filtering, and Leave confirmation.');

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 30 } });
    room.game = {
      ...playableGame,
      players: playableGame.players.map((player, index) => ({ ...player, id: room.players[index].id })),
    };
    room.status = 'playing';
    room.revision += 1;
    await page.goto(origin + '/room/' + roomId);
    await rollDice.waitFor();
    const gameHeader = page.getByTestId('game-header');
    assert.equal((await gameHeader.boundingBox()).y, 0);
    assert.equal(await gameHeader.evaluate((element) => getComputedStyle(element).paddingTop), '30px');
    const onlineBoardBounds = await boardFrame.boundingBox();
    await rollDice.click();
    await page.getByRole('button', { name: 'Rolling dice', exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Dice showing 4', exact: true }).count(), 0);
    const timing = await page.evaluateHandle(() => {
      let faceAt;
      let moveAt;
      const observer = new MutationObserver(() => {
        if (document.querySelector('[aria-label="Dice showing 4"]')) faceAt ??= performance.now();
        if (document.body.textContent.includes('Rolled 4 · Tap a highlighted pawn')) moveAt ??= performance.now();
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
      return () => {
        observer.disconnect();
        return { faceAt, moveAt };
      };
    });
    releaseOnlineRoll();
    await page.getByText('Rolled 4 · Tap a highlighted pawn', { exact: true }).waitFor();
    const { faceAt, moveAt } = await timing.evaluate((stop) => stop());
    await timing.dispose();
    assert.ok(Number.isFinite(faceAt) && Number.isFinite(moveAt));
    assert.ok(moveAt - faceAt < 500, 'Online roll should not wait for the offline dice animation');
    assert.deepEqual(await boardFrame.boundingBox(), onlineBoardBounds);
    console.log('Passed flush gameplay header with a safe-area inset and immediate online roll settlement.');
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
    await cdp.detach();
    room.game = null;
    room.status = 'waiting';
    room.revision += 1;

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(origin + '/lobby');
    const lobbyHeader = page.getByTestId('lobby-header');
    const lobbyFooter = page.getByTestId('lobby-footer');
    await lobbyHeader.getByRole('heading', { name: 'Online lobby', exact: true }).waitFor();
    assert.equal((await lobbyHeader.boundingBox()).y, 0);
    const lobbyFooterBounds = await lobbyFooter.boundingBox();
    assert.equal(Math.round(lobbyFooterBounds.y + lobbyFooterBounds.height), page.viewportSize().height);
    await lobbyFooter.getByRole('button', { name: 'Create room', exact: true }).click();
    const createRoomHeading = page.getByRole('heading', { name: 'Create room', exact: true });
    await createRoomHeading.waitFor();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await createRoomHeading.waitFor({ state: 'hidden' });
    await lobbyFooter.getByRole('textbox', { name: 'Room code', exact: true }).fill(room.code.toLowerCase());
    await lobbyFooter.getByRole('button', { name: 'Join room', exact: true }).click();
    await page.getByText('Waiting room', { exact: true }).waitFor();
    const waitingHeader = page.getByTestId('waiting-room-header');
    const waitingFooter = page.getByTestId('waiting-room-footer');
    assert.equal((await waitingHeader.boundingBox()).y, 0);
    const waitingFooterBounds = await waitingFooter.boundingBox();
    assert.equal(Math.round(waitingFooterBounds.y + waitingFooterBounds.height), page.viewportSize().height);
    assert.ok(await waitingFooter.getByRole('button', { name: 'Start game', exact: true }).isEnabled());
    for (const name of ['Copy code', 'Share', 'Invite friends', 'Leave room']) {
      assert.ok(await waitingFooter.getByRole('button', { name, exact: true }).isVisible());
    }
    await waitingHeader.getByRole('button', { name: 'Room notifications', exact: true }).click();
    const roomNotifications = page.getByRole('heading', { name: 'Room notifications', exact: true });
    await roomNotifications.waitFor();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await roomNotifications.waitFor({ state: 'hidden' });
    console.log('Passed shared sticky bars, lobby join and waiting-room controls.');
    await waitingFooter.getByRole('button', { name: 'Chat', exact: true }).click();
    await page.getByRole('button', { name: 'Accept chat guidelines', exact: true }).click();
    const field = page.getByRole('textbox', { name: 'Message' });
    await field.fill('Hello');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    const frame = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Chat send frame did not arrive.')), 5000);
      void nextFrame.then((message) => { clearTimeout(timer); resolve(message); });
    });
    assert.match(frame.clientMessageId, /^[0-9a-f-]{36}$/i);
    const emitChat = (id, clientMessageId, sender, text) =>
      socket.send(JSON.stringify({
        type: 'room:chat', roomId, chatMessage: {
          id, clientMessageId, roomId, senderId: sender.id,
          senderName: sender.name, senderColor: 'red', text, createdAt: now,
        },
      }));
    emitChat('old-message', 'b329311a-500b-4658-a585-71eb882cb26e', user, 'Hello');
    await page.getByText('Hello', { exact: true }).waitFor();
    assert.equal(await field.inputValue(), 'Hello');
    emitChat('new-message', frame.clientMessageId, user, 'Hello');
    await page.waitForFunction(() => document.querySelector('[aria-label="Message"]')?.value === '');
    emitChat('test-report-message', undefined, other, 'Message to report');
    await page.getByRole('button', { name: 'Report message from Sam' }).click();
    await page.getByRole('button', { name: 'Send report' }).click();
    await page.getByText('Report submitted.').waitFor();
    assert.deepEqual(reported, { playerId: other.id, reason: 'harassment', messageId: 'test-report-message' });
    await page.getByRole('button', { name: 'Player safety', exact: true }).click();
    await page.getByRole('button', { name: 'Block', exact: true }).click();
    await page.getByText('Message to report', { exact: true }).waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await page.getByText('Room chat', { exact: true }).waitFor({ state: 'hidden' });
    roomGone = true;
    await socket.close();
    await page.getByRole('button', { name: 'Reconnect', exact: true }).click();
    await page.getByText('This room is no longer available.').waitFor();
    await page.getByRole('button', { name: 'Return to lobby', exact: true }).click();
    await page.waitForURL(origin + '/lobby');
    console.log('Passed correlated chat delivery, reporting, local block, and expired-room return.');

    await page.goto(origin + '/profile');
    await page.getByRole('button', { name: 'Delete account', exact: true }).click();
    await page.getByRole('button', { name: 'Send email code', exact: true }).click();
    await page.getByRole('textbox', { name: '6-digit email code' }).fill('123456');
    await page.getByRole('button', { name: 'Permanently delete account', exact: true }).click();
    await page.waitForURL(origin + '/');
    assert.equal(signedIn, false);
    console.log('Passed email-code account deletion with a mocked backend.');

    if (process.argv.includes('--status-gate')) {
      blockOnline = true;
      await page.goto(origin + '/lobby');
      await page.getByText('Maintenance in progress', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Back to Home', exact: true }).click();
      await page.waitForURL(origin + '/');
      await page.getByText('Pick a game', { exact: true }).filter({ visible: true }).first().waitFor();
      await save(game);
      await page.goto(origin + '/game/offline');
      await page.getByRole('button', { name: 'Roll dice' }).waitFor();
      assert.equal(await page.getByText('Maintenance in progress', { exact: true }).count(), 0);
      console.log('Passed maintenance gating while offline play stays accessible.');
    }
  } finally {
    await browser.close();
  }
}

smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  server.closeAllConnections();
  server.close();
});
