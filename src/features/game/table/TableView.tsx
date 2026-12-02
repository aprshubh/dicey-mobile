import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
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
import { Btn, Card, Label } from '../../../shared/ui/primitives';
import { cancelAllHaptics } from '../../../shared/ui/haptics';
import { Screen } from '../../../shared/ui/Screen';
import { forest, forestLime, lime, useTheme } from '../../../shared/ui/theme';
import { Board, pawnImages } from '../board/Board';
import { planBoardMotion, type Docks } from '../board/board-motion';
import { Dice } from './Dice';
import { GameFooterDock } from './GameFooterDock';
import { DICE_SETTLE_MS } from '../motion';
import { PlayerVoiceControls } from '../../rooms/PlayerVoiceControls';
import type { RoomVoiceControls } from '../../rooms/useRoomVoice';
import { usePlayerSpeaking } from '../../rooms/voice-speaking-store';

type ViewNode = React.ComponentRef<typeof View>;
type RoomControls = {
  userId: string;
  voice: RoomVoiceControls;
  bubbles: Record<string, { id: string; text: string }>;
  openChat: () => void;
  chatUnread?: number;
};

const Timer = memo(function Timer({ expires }: { expires: string }) {
  const remaining = useCallback(
    () => Math.max(0, Math.ceil((Date.parse(expires) - getServerNowMs()) / 1000)),
    [expires],
  );
  const [seconds, setSeconds] = useState(remaining);
  const [totalSeconds] = useState(() => Math.max(30, remaining()));
  useEffect(() => {
    const id = setInterval(() => setSeconds(remaining()), 500);
    return () => clearInterval(id);
  }, [remaining]);
  const arcPath = useMemo(() => {
    const arc = Skia.PathBuilder.Make();
    arc.addArc(
      { x: 2, y: 2, width: 28, height: 28 },
      -90,
      Math.min(359.99, (seconds / totalSeconds) * 360),
    );
    return arc.detach();
  }, [seconds, totalSeconds]);
  return (
    <View
      accessibilityLabel={`${seconds} seconds remaining`}
      style={{ width: 32, height: 32, justifyContent: 'center', alignItems: 'center' }}
    >
      <Canvas style={{ position: 'absolute', width: 32, height: 32 }}>
        <Circle cx={16} cy={16} r={14} color="#aaa" style="stroke" strokeWidth={2} />
        <Path
          path={arcPath}
          color={seconds <= 8 ? '#ff4458' : '#eab018'}
          style="stroke"
          strokeWidth={2.8}
        />
      </Canvas>
      <Label mono size={10}>
        {seconds}s
      </Label>
    </View>
  );
});

const Tray = memo(function Tray({
  player,
  align,
  active,
  expires,
  presence,
  lastRoll,
  ready,
  rolling,
  onRoll,
  snl,
  tokens,
  dockedBeforeLaunch,
  onDockRef,
  onDockLayout,
  roomControls,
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
  onRoll: () => void;
  snl: boolean;
  tokens: number;
  dockedBeforeLaunch: boolean;
  onDockRef: (color: PlayerColor, node: ViewNode | null) => void;
  onDockLayout: () => void;
  roomControls?: RoomControls;
  upper: boolean;
  compact: boolean;
}) {
  const t = useTheme();
  const speaking = usePlayerSpeaking(player?.id);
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

  const diceNode = (
    <Dice
      value={face.value}
      rollId={face.id}
      ready={false}
      rolling={rolling}
      color={player.color}
      onPress={onRoll}
      compact={compact}
    />
  );

  const infoNode = (
    <View style={{ flex: 1, alignItems: isRight ? 'flex-end' : 'flex-start' }}>
      <View
        style={{
          flexDirection: isRight ? 'row-reverse' : 'row',
          alignItems: 'center',
          gap: 5,
          maxWidth: '100%',
        }}
      >
        <Label
          bold
          size={compact ? 12 : 13}
          numberOfLines={compact ? 2 : 1}
          style={{ flexShrink: 1, textAlign: isRight ? 'right' : 'left' }}
        >
          {player.name}
        </Label>
        {player.teamId && (
          <View
            style={{
              paddingHorizontal: 4,
              paddingVertical: 1,
              borderRadius: 4,
              backgroundColor: t.muted,
              borderWidth: 1,
              borderColor: t.line,
            }}
          >
            <Label mono size={9}>
              T{player.teamId}
            </Label>
          </View>
        )}
      </View>

      {(player.isBot || presence || (active && expires)) && (
        <View style={{ flexDirection: isRight ? 'row-reverse' : 'row', flexWrap: 'wrap', alignItems: 'center', gap: 3 }}>
          {(player.isBot || presence) && (
            <Label size={9} mono color={t.soft}>{player.isBot ? 'BOT' : presence}</Label>
          )}
          {active && expires && <Timer key={expires} expires={expires} />}
        </View>
      )}
      {roomControls && <PlayerVoiceControls player={player} userId={roomControls.userId} voice={roomControls.voice} />}

      {snl ? (
        <View
          style={{
            flexDirection: isRight ? 'row-reverse' : 'row',
            alignItems: 'center',
            gap: 5,
            marginTop: 3,
            width: '100%',
          }}
        >
          <Label mono size={10}>
            Sq {snlSquare}/100
          </Label>
          <View
            style={{
              flex: 1,
              maxWidth: 64,
              height: 5,
              borderRadius: 99,
              backgroundColor: t.muted,
              overflow: 'hidden',
              borderWidth: 0.75,
              borderColor: t.line,
            }}
          >
            <View
              style={{
                width: `${Math.min(100, snlSquare)}%`,
                height: '100%',
                backgroundColor: accent,
              }}
            />
          </View>
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            gap: 4,
            marginTop: 4,
            justifyContent: isRight ? 'flex-end' : 'flex-start',
          }}
        >
          {Array.from({ length: tokens }, (_, i) => (
            <View
              key={i}
              style={{
                width: 9,
                height: 9,
                borderWidth: 1.2,
                borderColor: t.line,
                borderRadius: 5,
                backgroundColor: i < homeCount ? accent : t.muted,
              }}
            />
          ))}
        </View>
      )}
    </View>
  );

  const dock = snl ? (
    <View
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
      style={{
        flex: 1,
        minHeight: 56,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: active || speaking ? accent : t.line,
        boxShadow: '0px 3px 0 ' + (active || speaking ? accent : t.line),
        backgroundColor: t.surface,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: compact ? 5 : 8,
        paddingVertical: compact ? 4 : 6,
        gap: compact ? 4 : 7,
        overflow: 'visible',
        zIndex: active ? 20 : 10,
      }}
    >
      {bubble && roomControls && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Message from ' + player.name + ': ' + bubble.text}
          onPress={roomControls.openChat}
          style={{
            position: 'absolute', ...(upper ? { bottom: '100%' } : { top: '100%' }),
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
  mine: boolean;
  perspective?: PlayerColor;
  onMove: (id: string) => void;
  onRoll: () => void | Promise<void>;
  onLeave: () => void;
  onRematch: () => void;
  onBoardSettled?: (revision: number) => void;
  rematchLabel?: string;
  busy?: boolean;
  extra?: React.ReactNode;
  headerAction?: React.ReactNode;
  notice?: string;
  presence?: Record<string, string>;
  roomControls?: RoomControls;
};

export function Table({
  game,
  mine,
  perspective = 'blue',
  onMove,
  onRoll,
  onLeave,
  onRematch,
  onBoardSettled,
  rematchLabel = 'Play again',
  busy = false,
  extra,
  headerAction,
  notice,
  presence = {},
  roomControls,
}: TableProps) {
  useKeepAwake();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height <= 670 || width <= 360;
  // Reserve stable vertical budgets so transient banners, timers, or tray text never resize/recenter the board mid-match.
  const reservedTrayHeight = compact ? 64 : 74;
  const reservedFooterHeight = 114;
  const reservedExtraHeight = extra ? 48 : 0;
  const tableWidth = Math.max(8, Math.min(width - insets.left - insets.right - 16, 560));
  const headerHeight = Math.max(46, 28 * fontScale) + (headerAction && width / fontScale < 285 ? 52 : 0);
  const tableOverhead = 16 + headerHeight + 8 + reservedTrayHeight * 2 + 16;
  // Keep the board playable on very short screens, where the table can scroll above the sticky footer.
  const boardHeight =
    height - insets.top - reservedFooterHeight - tableOverhead - reservedExtraHeight;
  const frameWidth = Math.floor(Math.min(tableWidth, Math.max(210, boardHeight)));
  const frameInset = 3.5;
  const size = Math.max(1, frameWidth - 2 * frameInset);

  const theme = useTheme();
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

  const [snapshot, setSnapshot] = useState({ game, before: game, docks });
  if (snapshot.game.id !== game.id || snapshot.game.revision !== game.revision) {
    setSnapshot({
      game,
      before: snapshot.game.id === game.id ? snapshot.game : game,
      docks,
    });
  }
  const before = snapshot.before;
  const motion = useMemo(() => planBoardMotion(snapshot.before, snapshot.game, angle, snapshot.docks), [snapshot, angle]);

  const roll = before.lastRoll?.rollId !== game.lastRoll?.rollId ? game.lastRoll : null;
  const rollDelay = roll ? (reduced ? 140 : DICE_SETTLE_MS) : 0;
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
  const rollRequest = useRef<Promise<void> | null>(null);
  const [pendingRoll, setPendingRoll] = useState<{ playerId: string; rollId?: number } | null>(null);
  const waitingForRoll = pendingRoll !== null && pendingRoll.rollId === game.lastRoll?.rollId;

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
      if (!reduced) schedule('roll', 0);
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
    if (!ready || game.phase !== 'awaiting_roll' || rollRequest.current) return;
    feedback('click');
    const request = onRoll();
    if (!request) return;
    rollRequest.current = request;
    setPendingRoll({ playerId: active.id, rollId: game.lastRoll?.rollId });
    const clear = () => {
      rollRequest.current = null;
      setPendingRoll(null);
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
        upper={upper}
        compact={compact}
        align={align}
        lastRoll={game.lastRoll}
        snl={snl}
        tokens={game.tokensToWin ?? 4}
        ready={ready && game.phase === 'awaiting_roll'}
        rolling={waitingForRoll && p?.id === pendingRoll?.playerId}
        onRoll={rollDice}
        active={!finished && p?.id === active.id}
        expires={game.turnExpiresAt}
        presence={p ? presence[p.id] : undefined}
      />
    );
  };
  const winner = game.players.find((p) => p.id === game.winnerId);
  const canRoll = !finished && ready && game.phase === 'awaiting_roll';
  const canMove = !finished && ready && game.phase === 'awaiting_move' && legal.size > 0;

  return (
    <Screen
      title={gameName(game.gameType)}
      titlePill
      headerAction={headerAction}
      fullWidth
      onBack={onLeave}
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
          onRoll={rollDice}
          onRematch={onRematch}
          onLeave={onLeave}
          onOpenChat={roomControls?.openChat}
          chatUnread={roomControls?.chatUnread ?? 0}
          voiceSupported={!!roomControls?.voice.supported}
          micEnabled={!!roomControls?.voice.micOn}
          onToggleMic={roomControls?.voice.toggleMic}
        />
      }
    >
      {extra && (
        <View style={{ width: tableWidth, alignSelf: 'center', minHeight: 20 }}>
          {extra}
        </View>
      )}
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
          onLayout={measureDocks}
          collapsable={false}
          style={{
            width: frameWidth,
            height: frameWidth,
            alignSelf: 'center',
            padding: 2,
            backgroundColor: theme.surface,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: theme.line,
            boxShadow: '2.5px 2.5px 0 ' + (theme.dark ? '#05060a' : '#18181b'),
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'visible',
            zIndex: launching && cooldown && !holdingLaunch ? 21 : 5,
            elevation: launching && cooldown && !holdingLaunch ? 21 : 2,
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
                borderWidth: 2,
                borderColor: forestLime,
                boxShadow: '3px 3px 0 rgba(0,0,0,0.42)',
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
            zIndex: 20,
            elevation: 20,
            overflow: 'visible',
          }}
        >
          {tray(corners.bottomLeft, 'left', false)}
          {tray(corners.bottomRight, 'right', false)}
        </View>

        {finished && !cooldown && (
          <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={onLeave}>
            <View
              accessibilityViewIsModal
              style={{
                flex: 1,
                padding: 22,
                backgroundColor: theme.overlay,
                justifyContent: 'center',
              }}
            >
              <Card>
                {!reduced && (
                  <LottieView
                    autoPlay
                    loop={false}
                    source={require('../../../../assets/confetti.json')}
                    style={{ position: 'absolute', width: '100%', height: 150 }}
                  />
                )}
                <Label bold size={25}>
                  🏆 {game.winnerTeamId ? 'Team ' + game.winnerTeamId : (winner?.name ?? 'Winner')}{' '}
                  wins!
                </Label>
                {game.players
                  .filter((p) => p.finishRank != null)
                  .sort((a, b) => a.finishRank! - b.finishRank!)
                  .map((p) => (
                    <Label key={p.id}>
                      #{p.finishRank} {p.name}
                    </Label>
                  ))}
                <Btn title={rematchLabel} accent={lime} disabled={busy} onPress={onRematch} />
                <Btn title="Leave table" onPress={onLeave} />
              </Card>
            </View>
          </Modal>
        )}
      </View>
    </Screen>
  );
}
export default Table;
