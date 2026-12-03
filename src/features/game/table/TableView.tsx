import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import LottieView from 'lottie-react-native';
import { COLOR_HEX } from '../board/colors';
import { getServerNowMs } from '../../../shared/network/server-clock';
import { gameName } from '../game-name';
import { useReducedMotion } from 'react-native-reanimated';
import { feedback, type SoundCue } from '../../settings/audio';
import type {
  GamePlayer,
  GameState,
  PlayerColor,
  LastDiceRoll,
} from '../../../shared/domain/types';
import {
  globalCellFor,
  SAFE_GLOBAL_CELLS,
  OFFLINE_TRACK_LENGTH,
  getLegalTokenIdsForGame,
} from '../ludo/offlineLudo';
import { BOARD_PERSPECTIVE } from '../ludo/board.constants';
import { Btn, Label, PillBadge } from '../../../shared/ui/primitives';
import { Dialog } from '../../../shared/ui/Dialog';
import { cancelAllHaptics } from '../../../shared/ui/haptics';
import { Screen } from '../../../shared/ui/Screen';
import { forest, forestLime, useTheme } from '../../../shared/ui/theme';
import { Board, pawnImages } from '../board/Board';
import { planBoardMotion, type Docks } from '../board/board-motion';
import { Dice } from './Dice';
import { GameFooterDock } from './GameFooterDock';
import { StickyHeader, stickyHeaderHeight } from '../../../shared/ui/StickyHeader';
import { Sheet } from '../../../shared/ui/Sheet';
import { DICE_MIN_LANDING_MS, DICE_ROLL_MS } from '../motion';
import type { RoomVoiceControls } from '../../rooms/useRoomVoice';
import { usePlayerSpeaking } from '../../rooms/voice-speaking-store';

type ViewNode = React.ComponentRef<typeof View>;
type PlayMode = 'Online' | 'Vs. Bots' | 'Pass & Play';
type RoomControls = {
  userId: string;
  voice: RoomVoiceControls;
  bubbles: Record<string, { id: string; text: string }>;
  openChat: () => void;
  chatUnread?: number;
};

const TURN_TIMEOUT_MS = 30_000;

function useTurnCountdown(expires?: string | null) {
  const deadline = expires ? Date.parse(expires) : NaN;
  const [clock, setClock] = useState(() => ({ deadline, now: getServerNowMs() }));
  if (expires && Number.isFinite(deadline) && clock.deadline !== deadline) {
    setClock({ deadline, now: getServerNowMs() });
  }
  useEffect(() => {
    if (!Number.isFinite(deadline)) return;
    const id = setInterval(() => {
      const now = getServerNowMs();
      setClock({ deadline, now });
      if (now >= deadline) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [deadline]);

  return Number.isFinite(deadline) ? Math.max(0, deadline - clock.now) : null;
}

const Tray = memo(function Tray({
  player,
  align,
  active,
  expires,
  presence,
  lastRoll,
  ready,
  rolling,
  landingMs,
  onRoll,
  snl,
  tokens,
  dockedBeforeLaunch,
  onDockRef,
  onDockLayout,
  roomControls,
  onOpenVoice,
  upper,
  compact,
}: {
  player?: GamePlayer;
  align: 'left' | 'right';
  active: boolean;
  expires?: string | null;
  presence?: string;
  lastRoll?: LastDiceRoll | null;
  ready: boolean;
  rolling: boolean;
  landingMs?: number;
  onRoll: () => void;
  snl: boolean;
  tokens: number;
  dockedBeforeLaunch: boolean;
  onDockRef: (color: PlayerColor, node: ViewNode | null) => void;
  onDockLayout: () => void;
  roomControls?: RoomControls;
  onOpenVoice: (playerId: string) => void;
  upper: boolean;
  compact: boolean;
}) {
  const t = useTheme();
  const speaking = usePlayerSpeaking(player?.id);
  const remaining = useTurnCountdown(active ? expires : null);
  const [face, setFace] = useState(() =>
    lastRoll && player?.id === lastRoll.playerId
      ? { value: lastRoll.value, id: lastRoll.rollId }
      : { value: 6, id: 0 },
  );
  if (lastRoll && player?.id === lastRoll.playerId && lastRoll.rollId !== face.id) {
    setFace({ value: lastRoll.value, id: lastRoll.rollId });
  }

  if (!player) return <View style={{ flex: 1 }} />;

  const accent = COLOR_HEX[player.color];
  const bubble = roomControls?.bubbles[player.id];
  const snlSquare = snl && !dockedBeforeLaunch ? Math.max(0, player.tokens[0]?.progress ?? 0) : 0;
  const docked = snlSquare === 0 && player.finishRank !== 99;
  const homeCount = player.tokens.filter((token) => token.progress >= 56).length;
  const isRight = align === 'right';

  const voice = roomControls?.voice;
  const canOpenVoice = voice?.supported && roomControls?.userId !== player.id &&
    !player.isBot && !voice.isBlocked(player.id);
  const seconds = remaining === null ? null : Math.ceil(remaining / 1000);
  const timerColor = seconds !== null && seconds <= 8 ? '#e04b51' : accent;
  const cardDirection = isRight ? 'row-reverse' : 'row';

  const diceNode = (
    <View pointerEvents={ready ? 'box-none' : 'none'}>
      <Dice
        value={face.value}
        rollId={face.id}
        ready={ready}
        rolling={rolling}
        landingMs={landingMs}
        color={player.color}
        onPress={onRoll}
        compact={compact}
      />
    </View>
  );

  const infoNode = (
    <View pointerEvents="none" style={[styles.playerInfo, { alignItems: isRight ? 'flex-end' : 'flex-start' }]}>
      <View style={[styles.playerNameRow, { flexDirection: cardDirection }]}>
        <View style={[styles.playerColor, { backgroundColor: accent }]} />
        <Label bold size={13} numberOfLines={1} style={styles.playerName}>{player.name}</Label>
        {!!player.teamId && <Label mono size={9} color={t.soft}>T{player.teamId}</Label>}
      </View>
      <View style={[styles.playerMeta, { flexDirection: cardDirection }]}>
        <Label mono size={10} color={t.soft} numberOfLines={1} style={styles.playerName}>
          {snl ? `Sq ${snlSquare}/100` : `${homeCount}/${tokens} home`}
        </Label>
        {seconds !== null ? (
          <View accessible accessibilityLabel={`${seconds} seconds remaining`}>
            <Label mono bold size={10} color={seconds <= 8 ? t.danger : t.ink}>{seconds}s</Label>
          </View>
        ) : (player.isBot || (presence && presence !== 'online')) && (
          <Label size={9} color={t.soft} numberOfLines={1} style={styles.playerName}>
            {player.isBot ? 'Bot' : presence}
          </Label>
        )}
      </View>
    </View>
  );

  const dock = snl ? (
    <View
      pointerEvents="none"
      ref={(node) => onDockRef(player.color, node)}
      onLayout={onDockLayout}
      collapsable={false}
      accessibilityLabel={docked ? player.name + ' piece ready to enter' : undefined}
      style={{
        width: 26, height: 32, borderRadius: 16, borderWidth: 1.5,
        borderStyle: docked ? 'solid' : 'dashed',
        borderColor: docked ? accent : t.dark ? 'rgba(148,163,184,0.18)' : 'rgba(24,24,27,0.14)',
        backgroundColor: t.muted, opacity: docked ? 1 : 0.38,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      {docked && (
        <>
          <View style={{ position: 'absolute', inset: 0, borderRadius: 16, backgroundColor: accent, opacity: 0.14 }} />
          <Image
            source={pawnImages[player.color]}
            accessible={false}
            style={{ width: 34.56, height: 34.56, marginTop: -1 }}
          />
        </>
      )}
    </View>
  ) : null;

  return (
    <View
      style={[
        styles.playerCard,
        {
          borderColor: active || speaking ? accent : t.line,
          backgroundColor: active ? t.softGreen : t.surface,
          paddingHorizontal: compact ? 5 : 8,
          gap: compact ? 4 : 7,
          zIndex: active ? 20 : 10,
        },
      ]}
    >
      {canOpenVoice && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Voice controls for ${player.name}`}
          accessibilityHint="Opens this player's microphone status and voice controls"
          onPress={() => onOpenVoice(player.id)}
          style={({ pressed }) => [styles.playerCardAction, pressed && { backgroundColor: t.muted }]}
        />
      )}
      {remaining !== null && (
        <View pointerEvents="none" style={[styles.timerTrack, { backgroundColor: t.line }]}>
          <View testID="turn-timer-fill" style={{
            height: '100%',
            width: `${Math.min(100, (remaining / TURN_TIMEOUT_MS) * 100)}%`,
            borderRadius: 2,
            backgroundColor: timerColor,
          }} />
        </View>
      )}
      {bubble && roomControls && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Message from ' + player.name + ': ' + bubble.text}
          onPress={roomControls.openChat}
          style={{
            position: 'absolute', ...(upper ? { top: '100%' } : { bottom: '100%' }),
            ...(isRight ? { right: 4 } : { left: 4 }),
            maxWidth: '100%', zIndex: 30, paddingVertical: 5, paddingHorizontal: 8,
            backgroundColor: t.surface, borderWidth: 1.5, borderColor: accent, borderRadius: 10,
          }}
        >
          <Label size={12} numberOfLines={2}>{bubble.text}</Label>
        </Pressable>
      )}
      {isRight ? (
        <>
          {dock}
          {infoNode}
          {diceNode}
        </>
      ) : (
        <>
          {diceNode}
          {infoNode}
          {dock}
        </>
      )}
    </View>
  );
});

export type TableProps = {
  game: GameState;
  gameReceivedAt?: number;
  mode: PlayMode;
  mine: boolean;
  perspective?: PlayerColor;
  onMove: (id: string) => void;
  onRoll: () => void | Promise<void>;
  onLeave: () => void;
  onRematch: () => void;
  onBoardSettled?: (revision: number) => void;
  rematchLabel?: string;
  busy?: boolean;
  roomNotices?: React.ReactNode;
  hasRoomAlert?: boolean;
  notice?: string;
  presence?: Record<string, string>;
  roomControls?: RoomControls;
};

export function Table({
  game,
  gameReceivedAt,
  mode,
  mine,
  perspective = 'blue',
  onMove,
  onRoll,
  onLeave,
  onRematch,
  onBoardSettled,
  rematchLabel = 'Play again',
  busy = false,
  roomNotices,
  hasRoomAlert = false,
  notice,
  presence = {},
  roomControls,
}: TableProps) {
  useKeepAwake();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height <= 670 || width <= 360;
  // Fixed rows keep the board still when the countdown or voice state changes.
  const reservedTrayHeight = Math.max(compact ? 54 : 60, Math.ceil(36 * fontScale) + 12);
  const reservedFooterHeight = 96 + Math.max(insets.bottom, 10) + Math.max(0, fontScale - 1) * 24;
  const tableWidth = Math.max(8, Math.min(width - insets.left - insets.right - 16, 560));
  const headerHeight = stickyHeaderHeight(fontScale);
  const tableOverhead = headerHeight + reservedTrayHeight * 2 + 28;
  const boardHeight = height - insets.top - reservedFooterHeight - tableOverhead;
  const frameWidth = Math.floor(Math.min(tableWidth, Math.max(210, boardHeight)));
  const frameInset = 3.5;
  const size = Math.max(1, frameWidth - 2 * frameInset);

  const theme = useTheme();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [voicePlayerId, setVoicePlayerId] = useState<string | null>(null);
  const voicePlayer = game.players.find((player) => player.id === voicePlayerId);
  const hasRemoteVoice = !!voicePlayer && roomControls?.voice.supported &&
    !roomControls.voice.isBlocked(voicePlayer.id);
  const peerMuted = voicePlayer ? !!roomControls?.voice.mutedPeers[voicePlayer.id] : false;
  const active = game.players[game.currentPlayerIndex];
  const finished = game.phase === 'finished';
  const snl = game.gameType === 'snakes_and_ladders';
  const reduced = useReducedMotion();
  const angle = snl ? 0 : BOARD_PERSPECTIVE[perspective].rotation;

  const stageRef = useRef<ViewNode>(null);
  const boardRef = useRef<ViewNode>(null);
  const dockRefs = useRef<Partial<Record<PlayerColor, ViewNode | null>>>({});
  const onDockRef = useCallback((color: PlayerColor, node: ViewNode | null) => {
    dockRefs.current[color] = node;
  }, []);
  const [docks, setDocks] = useState<Docks>({});
  const measureDocks = useCallback(() => {
    const stage = stageRef.current;
    if (!snl || !stage) return;
    const unit = 600 / size;
    boardRef.current?.measureLayout(stage, (boardX, boardY) => {
      for (const [key, dock] of Object.entries(dockRefs.current)) {
        const color = key as PlayerColor;
        dock?.measureLayout(stage, (x, y, width, height) => {
          const point = {
            x: (x + width / 2 - boardX - frameInset) * unit,
            y: (y + height / 2 - boardY - frameInset) * unit,
          };
          setDocks((prev) => prev[color]?.x === point.x && prev[color]?.y === point.y
            ? prev : { ...prev, [color]: point });
        });
      }
    });
  }, [snl, size]);

  const measureTopTray = () => {
    measureDocks();
  };
  const measureBottomTray = () => {
    measureDocks();
  };

  const rollRequest = useRef<Promise<void> | null>(null);
  const [pendingRoll, setPendingRoll] = useState<{
    playerId: string;
    previousRollId?: number;
    startedAt: number;
    settled: boolean;
  } | null>(null);
  const waitingForRoll = pendingRoll !== null && !pendingRoll.settled &&
    pendingRoll.previousRollId === game.lastRoll?.rollId;

  const [snapshot, setSnapshot] = useState({
    game, before: game, docks, rollDelay: 0, previewedRoll: false,
  });
  if (snapshot.game.id !== game.id || snapshot.game.revision !== game.revision) {
    const incomingRoll = snapshot.game.id === game.id &&
      snapshot.game.lastRoll?.rollId !== game.lastRoll?.rollId ? game.lastRoll : null;
    const preview = incomingRoll && pendingRoll?.playerId === incomingRoll.playerId &&
      pendingRoll.previousRollId === snapshot.game.lastRoll?.rollId ? pendingRoll : null;
    // A local preview already spent part of the roll animation waiting for the server.
    const previewMs = preview && gameReceivedAt !== undefined
      ? Math.max(0, gameReceivedAt - preview.startedAt)
      : 0;
    setSnapshot({
      game,
      before: snapshot.game.id === game.id ? snapshot.game : game,
      docks,
      previewedRoll: preview !== null,
      rollDelay: incomingRoll && !reduced
        ? Math.max(DICE_MIN_LANDING_MS, DICE_ROLL_MS - previewMs)
        : 0,
    });
  }
  if (pendingRoll?.settled) setPendingRoll(null);
  const before = snapshot.before;
  const motion = useMemo(() => planBoardMotion(snapshot.before, snapshot.game, angle, snapshot.docks), [snapshot, angle]);

  const roll = before.lastRoll?.rollId !== game.lastRoll?.rollId ? game.lastRoll : null;
  const { rollDelay, previewedRoll } = snapshot;
  const snlMove =
    snl && game.lastSnlMove?.rollId !== before.lastSnlMove?.rollId ? game.lastSnlMove : null;
  const launching = snlMove && snlMove.from <= 0 && snlMove.steppedTo > 0 ? roll?.playerId : undefined;
  const [departedRoll, setDepartedRoll] = useState<number>();
  const departingRoll = launching ? roll?.rollId : undefined;
  const holdingLaunch = departingRoll !== undefined && departedRoll !== departingRoll;

  useEffect(() => {
    if (departingRoll === undefined) return;
    const id = setTimeout(() => setDepartedRoll(departingRoll), rollDelay);
    return () => clearTimeout(id);
  }, [departingRoll, rollDelay]);

  useEffect(() => () => cancelAllHaptics(), []);

  const changes = useMemo(
    () =>
      game.players.flatMap((player) =>
        player.tokens.map((token) => ({
          color: player.color,
          after: token.progress,
          before:
            before.players.find((p) => p.id === player.id)?.tokens.find((t) => t.id === token.id)
              ?.progress ?? token.progress,
        })),
      ),
    [game.players, before.players],
  );
  const advance = !snl ? changes.find((change) => change.after > change.before) : undefined;
  const captured = !snl && changes.some((change) => change.before >= 0 && change.after < 0);
  const captureDelay = rollDelay + motion.captureStart;
  const settleMs = rollDelay + (reduced ? 0 : motion.duration);
  const [readyRevision, setReadyRevision] = useState(game.revision);
  const cooldown = game.revision !== readyRevision;

  const cueAtLanding =
    advance && advance.after === 56
      ? 'home'
      : advance &&
          advance.after >= 0 &&
          advance.after < OFFLINE_TRACK_LENGTH &&
          SAFE_GLOBAL_CELLS.has(globalCellFor(advance.color, advance.after))
        ? 'safe'
        : null;
  const blockedRoll =
    snlMove?.trigger === 'forfeit' || notice === 'Three sixes! Turn forfeited.'
      ? 'forfeit'
      : snlMove?.trigger === 'locked' ||
          snlMove?.trigger === 'overshoot' ||
          notice === 'No legal moves.'
        ? 'noMoves'
        : null;
  const glideCue =
    snlMove?.trigger === 'ladder' || snlMove?.trigger === 'snake' ? snlMove.trigger : null;
  const rollValue = roll?.value;
  const { hopStarts, glideStart } = motion;
  const newlyFinished = finished && before.phase !== 'finished';

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = (cue: SoundCue, ms: number, step?: number) => {
      if (ms === 0) feedback(cue, step);
      else timers.push(setTimeout(() => feedback(cue, step), ms));
    };
    if (rollValue) {
      if (!reduced && !previewedRoll) schedule('roll', 0);
      if (blockedRoll) schedule(blockedRoll, rollDelay);
      else if (rollValue === 6) schedule('six', rollDelay);
    }
    const steps = reduced ? hopStarts.slice(0, 1) : hopStarts;
    steps.forEach((start, step) => schedule('hop', rollDelay + start, step));
    if (glideCue) schedule(glideCue, rollDelay + (reduced ? 0 : glideStart));
    if (captured) {
      schedule('capture', reduced ? rollDelay : captureDelay);
      if (!reduced) schedule('captureLand', settleMs);
    }
    if (newlyFinished) schedule('win', settleMs);
    else if (cueAtLanding) schedule(cueAtLanding, settleMs);
    return () => timers.forEach(clearTimeout);
  }, [
    game.id,
    game.revision,
    rollValue,
    rollDelay,
    blockedRoll,
    reduced,
    previewedRoll,
    hopStarts,
    glideCue,
    glideStart,
    captured,
    captureDelay,
    newlyFinished,
    cueAtLanding,
    settleMs,
  ]);

  useEffect(() => {
    const id = setTimeout(() => setReadyRevision(game.revision), settleMs);
    return () => clearTimeout(id);
  }, [game.revision, settleMs]);

  useEffect(() => {
    if (!cooldown) onBoardSettled?.(game.revision);
  }, [cooldown, game.revision, onBoardSettled]);

  const ready = mine && !busy && !cooldown && !waitingForRoll;
  const canRoll = ready && game.phase === 'awaiting_roll';
  const legal = useMemo(
    () =>
      new Set(
        ready && game.phase === 'awaiting_move' && game.diceValue
          ? getLegalTokenIdsForGame(game, active.id, game.diceValue)
          : [],
      ),
    [ready, game, active.id],
  );
  const rollDice = () => {
    if (!canRoll || rollRequest.current) return;
    const startedAt = performance.now();
    feedback('click');
    const request = onRoll();
    if (!request) return;
    if (!reduced) feedback('roll');
    rollRequest.current = request;
    setPendingRoll({
      playerId: active.id,
      previousRollId: game.lastRoll?.rollId,
      startedAt,
      settled: false,
    });
    const clear = () => {
      rollRequest.current = null;
      setPendingRoll((pending) => pending && { ...pending, settled: true });
    };
    void request.then(clear, clear);
  };
  const corners = BOARD_PERSPECTIVE[snl ? 'blue' : perspective];
  const tray = (c: PlayerColor, align: 'left' | 'right', upper: boolean) => {
    const p = game.players.find((x) => x.color === c);
    return (
      <Tray
        key={c}
        player={p}
        dockedBeforeLaunch={p?.id === launching && holdingLaunch}
        onDockRef={onDockRef}
        onDockLayout={measureDocks}
        roomControls={roomControls}
        onOpenVoice={setVoicePlayerId}
        upper={upper}
        compact={compact}
        align={align}
        lastRoll={game.lastRoll}
        snl={snl}
        tokens={game.tokensToWin ?? 4}
        ready={canRoll && p?.id === active.id}
        rolling={waitingForRoll && p?.id === pendingRoll?.playerId}
        landingMs={p?.id === roll?.playerId && roll ? rollDelay : undefined}
        onRoll={rollDice}
        active={!finished && p?.id === active.id}
        expires={game.turnExpiresAt}
        presence={p ? presence[p.id] : undefined}
      />
    );
  };
  const winner = game.players.find((p) => p.id === game.winnerId);
  const canMove = !finished && ready && game.phase === 'awaiting_move' && legal.size > 0;

  const unread = roomControls?.chatUnread ?? 0;
  return (
    <Screen
      fullWidth
      header={
        <StickyHeader
          testID="game-header"
          title={gameName(game.gameType)}
          subtitle={mode === 'Online' ? mode : `Offline · ${mode}`}
          onBack={onLeave}
          action={{
            icon: 'bell',
            label: unread ? `Match notifications, ${unread} unread messages` : 'Match notifications',
            hasAlert: unread > 0 || hasRoomAlert || !!notice,
            onPress: () => setNotificationsOpen(true),
          }}
        />
      }
      footer={
        <GameFooterDock
          gameType={game.gameType ?? 'ludo'}
          activePlayerName={active.name}
          activePlayerColor={active.color}
          canRoll={canRoll}
          canMove={canMove}
          rolling={waitingForRoll}
          diceValue={game.diceValue}
          finished={finished}
          busy={busy}
          rematchLabel={rematchLabel}
          onRematch={onRematch}
          onLeave={onLeave}
          onOpenChat={roomControls?.openChat}
          chatUnread={roomControls?.chatUnread ?? 0}
          voiceSupported={!!roomControls?.voice.supported}
          micEnabled={!!roomControls?.voice.micOn}
          micBusy={!!roomControls?.voice.micBusy}
          onToggleMic={roomControls?.voice.toggleMic}
          speakerEnabled={!!roomControls?.voice.speakerOn}
          onToggleSpeaker={roomControls?.voice.toggleSpeaker}
        />
      }
    >
      <View
        ref={stageRef}
        onLayout={measureDocks}
        collapsable={false}
        style={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 8,
          width: '100%',
        }}
      >
        <View
          onLayout={measureTopTray}
          style={{
            flexDirection: 'row',
            gap: 7,
            width: tableWidth,
            height: reservedTrayHeight,
            zIndex: 20,
            elevation: 20,
            overflow: 'visible',
          }}
        >
          {tray(corners.topLeft, 'left', true)}
          {tray(corners.topRight, 'right', true)}
        </View>

        <View
          ref={boardRef}
          testID="game-board-frame"
          onLayout={measureDocks}
          collapsable={false}
          style={{
            width: frameWidth,
            height: frameWidth,
            alignSelf: 'center',
            padding: 2,
            backgroundColor: theme.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: theme.line,
            shadowColor: '#111315',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: theme.dark ? 0.24 : 0.08,
            shadowRadius: 10,
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'visible',
            zIndex: launching && cooldown && !holdingLaunch ? 21 : 5,
            elevation: launching && cooldown && !holdingLaunch ? 21 : 3,
          }}
        >
          <Board
            game={game}
            size={size}
            legal={legal}
            onMove={onMove}
            angle={angle}
            rollDelay={rollDelay}
            motion={motion}
            heldPawnId={holdingLaunch ? snlMove?.tokenId : undefined}
          />
          {!!notice && !finished && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: forest,
                borderWidth: 1,
                borderColor: forestLime,
                shadowColor: '#111315',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.22,
                shadowRadius: 8,
                elevation: 5,
                zIndex: 40,
              }}
            >
              <Label mono bold size={12} style={{ color: forestLime, letterSpacing: 0.8 }}>
                {notice.toUpperCase()}
              </Label>
            </View>
          )}
        </View>

        <View
          onLayout={measureBottomTray}
          style={{
            flexDirection: 'row',
            gap: 7,
            width: tableWidth,
            height: reservedTrayHeight,
            zIndex: 20,
            elevation: 20,
            overflow: 'visible',
          }}
        >
          {tray(corners.bottomLeft, 'left', false)}
          {tray(corners.bottomRight, 'right', false)}
        </View>

        <Dialog visible={finished && !cooldown} onClose={onLeave}>
          {!reduced && (
            <LottieView
              autoPlay
              loop={false}
              source={require('../../../../assets/confetti.json')}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 140 }}
            />
          )}
          <View style={{ alignItems: 'center', gap: 6 }}>
            <PillBadge text="MATCH COMPLETE" />
            <Label bold size={22} style={{ textAlign: 'center', letterSpacing: -0.4 }}>
              🏆 {game.winnerTeamId ? 'Team ' + game.winnerTeamId : (winner?.name ?? 'Winner')} wins!
            </Label>
          </View>
          <View style={{ gap: 8 }}>
            {game.players
              .filter((p) => p.finishRank != null)
              .sort((a, b) => a.finishRank! - b.finishRank!)
              .map((p) => (
                <View
                  key={p.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: theme.muted,
                    borderWidth: 1,
                    borderColor: theme.line,
                  }}
                >
                  <Label mono bold size={13} color={theme.soft}>
                    #{p.finishRank}
                  </Label>
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: COLOR_HEX[p.color],
                    }}
                  />
                  <Label bold size={14.5} style={{ flex: 1 }} numberOfLines={1}>
                    {p.name}
                  </Label>
                </View>
              ))}
          </View>
          <View style={{ gap: 10 }}>
            <Btn title={rematchLabel} variant="primary" size="large" disabled={busy} onPress={onRematch} />
            <Btn title="Leave table" variant="secondary" onPress={onLeave} />
          </View>
        </Dialog>
      </View>
      {notificationsOpen && (
        <Sheet compact title="Match notifications" snapPoints={['48%']} onClose={() => setNotificationsOpen(false)}>
          {roomNotices}
          {!!notice && <Label size={14}>{notice}</Label>}
          {!!roomControls?.chatUnread && (
            <Btn title={`Open chat · ${roomControls.chatUnread} unread`} onPress={() => {
              setNotificationsOpen(false);
              roomControls.openChat();
            }} />
          )}
          {!roomNotices && !notice && <Label size={14} color={theme.soft}>No match notifications yet.</Label>}
        </Sheet>
      )}
      {hasRemoteVoice && voicePlayer && roomControls && (
        <Sheet compact title={`${voicePlayer.name} · Voice`} snapPoints={['40%']} onClose={() => setVoicePlayerId(null)}>
          <Label size={14} color={theme.soft}>
            {roomControls.voice.remoteMic[voicePlayer.id] ? 'Microphone is on' : 'Microphone is off'}
          </Label>
          {!roomControls.voice.speakerOn && <Label size={13} color={theme.soft}>Room voice is muted.</Label>}
          <Btn
            title={peerMuted ? `Unmute ${voicePlayer.name}` : `Mute ${voicePlayer.name}`}
            onPress={() => roomControls.voice.togglePeerMute(voicePlayer.id)}
          />
        </Sheet>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  playerCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: '0px 2px 4px rgba(21, 37, 22, 0.11)',
  },
  playerCardAction: { position: 'absolute', inset: 0, borderRadius: 13 },
  playerInfo: { flex: 1, minWidth: 0, gap: 3 },
  playerNameRow: { maxWidth: '100%', alignItems: 'center', gap: 4 },
  playerName: { flexShrink: 1 },
  playerColor: { width: 6, height: 6, borderRadius: 3 },
  playerMeta: { maxWidth: '100%', alignItems: 'center', gap: 5 },
  timerTrack: { position: 'absolute', bottom: 0, height: 3, left: 9, right: 9, borderRadius: 2, overflow: 'hidden' },
});

export default Table;
