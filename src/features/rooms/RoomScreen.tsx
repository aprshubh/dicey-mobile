import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { roomsApi } from './api';
import { friendsApi } from '../friends/api';
import { realtimeClient } from '../../shared/network/realtime';
import { origin } from '../../shared/network/config';
import { ApiError } from '../../shared/network/transport';
import { useStatusGate } from '../../shared/app-config/status-gate-store';
import { trackEvent } from '../../shared/observability/telemetry';
import { rememberRoom } from './active-room';
import { SignedIn } from '../account/AuthScreen';
import { gameName } from '../game/game-name';
import { useAccount } from '../account/account-store';
import { refreshFriends } from '../friends/refresh-friends';
import { Sheet } from '../../shared/ui/Sheet';
import { Btn, Label } from '../../shared/ui/primitives';
import { ErrorState, SkeletonListRow, StatusBanner } from '../../shared/ui/FeedbackStates';
import { Screen } from '../../shared/ui/Screen';
import { lime, row, useTheme } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';
import { Table } from '../game/table/Table';
import { RoomChat } from './RoomChat';
import { noBlockedPlayers, useBlockedPlayers } from './blocked-players';
import { useRoomChat } from './useRoomChat';
import { useRoomVoice } from './useRoomVoice';
import { PlayerVoiceControls } from './PlayerVoiceControls';
import { useLeave } from '../game/useLeave';
import { COLOR_HEX } from '../game/board/colors';
import type { RoomDocument } from '../../shared/domain/types';
import { getLegalTokenIdsForGame } from '../game/ludo/offlineLudo';

const InviteFriendsSheet = memo(function InviteFriendsSheet({
  roomId,
  roomPlayers,
  maxPlayers,
  sent,
  loadingFriends,
  inviteBusy,
  inviteMessage,
  onSendInvite,
  onRetry,
  onClose,
}: {
  roomId: string;
  roomPlayers: RoomDocument['players'];
  maxPlayers: number;
  sent: string[];
  loadingFriends: boolean;
  inviteBusy: boolean;
  inviteMessage: string;
  onSendInvite: (friendId: string) => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const friends = useAccount((s) => s.friends);
  void roomId;

  return (
    <Sheet compact title="Invite friends" onClose={onClose}>
      {loadingFriends && !friends && (
        <View style={{ gap: 8 }}>
          <SkeletonListRow />
          <SkeletonListRow />
        </View>
      )}
      {!loadingFriends && !inviteMessage && !friends?.friends.length && (
        <Label color={t.soft}>No friends available to invite.</Label>
      )}
      {friends?.friends.map((f) => {
        const inRoom = roomPlayers.some((p) => p.id === f.id);
        const invited = sent.includes(f.id);
        return (
          <View key={f.id} style={[styles.player, { borderTopColor: t.divider }]}>
            <Label bold style={{ flex: 1 }}>{f.name}</Label>
            {inRoom || invited ? (
              <Label size={13} color={t.soft}>{inRoom ? 'In room' : 'Invited'}</Label>
            ) : (
              <Btn
                title="Invite"
                label={`Invite ${f.name}`}
                disabled={inviteBusy || roomPlayers.length >= maxPlayers}
                onPress={() => onSendInvite(f.id)}
              />
            )}
          </View>
        );
      })}
      {!!inviteMessage && (
        <ErrorState
          message={inviteMessage}
          retryLabel={!friends && !loadingFriends ? 'Retry' : undefined}
          onRetry={!friends && !loadingFriends ? onRetry : undefined}
        />
      )}
    </Sheet>
  );
});

function Room({ id }: { id: string }) {
  const t = useTheme();
  const userId = useAccount((s) => s.user!.id),
    [room, setRoom] = useState<RoomDocument | null>(null),
    [roomUnavailable, setRoomUnavailable] = useState(false),
    [status, setStatus] = useState(realtimeClient.getConnectionStatus()),
    [roomSubscribed, setRoomSubscribed] = useState(() => realtimeClient.isSubscribedTo(id)),
    [latency, setLatency] = useState<number | null>(null),
    [presence, setPresence] = useState<Record<string, string>>({}),
    [inviting, setInviting] = useState(false),
    [loadingFriends, setLoadingFriends] = useState(false),
    [sent, setSent] = useState<string[]>([]),
    [settledRevision, setSettledRevision] = useState<number>(),
    a = useAction(),
    inviteAction = useAction();
  const { run: runAction, setMessage } = a,
    alive = useRef(true),
    unavailable = useRef(false),
    refreshId = useRef(0),
    pendingMoveRevision = useRef<number | null>(null),
    autoMoveAttemptedRevision = useRef<number | null>(null),
    inviteTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const apply = useCallback(
    (update: RoomDocument) => {
      if (alive.current && !unavailable.current && update.id === id) {
        rememberRoom(userId, id);
        setRoom((old) => (old && old.revision >= update.revision ? old : update));
      }
    },
    [id, userId],
  );
  const refresh = useCallback(async () => {
    if (unavailable.current) return;
    const requestId = ++refreshId.current;
    try {
      const update = await roomsApi.getRoom(id);
      if (requestId === refreshId.current) apply(update);
    } catch (error) {
      if (!alive.current || requestId !== refreshId.current) return;
      if (error instanceof ApiError && [403, 404].includes(error.statusCode)) {
        trackEvent('room_unavailable', { status: error.statusCode });
        unavailable.current = true;
        rememberRoom(userId, null);
        realtimeClient.unsubscribe(id);
        setRoom(null);
        setRoomUnavailable(true);
        setMessage('This room is no longer available.');
        return;
      }
      throw error;
    }
  }, [apply, id, userId, setMessage]);
  useFocusEffect(useCallback(() => {
    alive.current = true;
    const sync = () =>
      void refresh().catch((e) => {
        if (alive.current) {
          setMessage(e instanceof Error ? e.message : 'Could not open this room.');
        }
      });
    const off = realtimeClient.addListener((e) => {
      if (e.type === 'connection:status' && e.connectionStatus) {
        setStatus(e.connectionStatus);
        setRoomSubscribed(realtimeClient.isSubscribedTo(id));
        setLatency(e.latencyMs ?? null);
        return;
      }
      if (e.type === 'room:subscribed' && e.roomId === id) {
        setRoomSubscribed(true);
      }
      if (e.room?.id === id) apply(e.room);
      if (e.roomId && e.roomId !== id) return;
      if (e.type === 'room:member-removed' && e.userId === userId) {
        rememberRoom(userId, null);
        router.replace('/lobby');
        return;
      }
      if (e.type === 'room:presence' && e.userId && e.status) {
        const uid = e.userId,
          s = e.status;
        setPresence((p) => ({ ...p, [uid]: s }));
      }
      if (e.type === 'error' && e.code !== 'INVALID_CHAT_MESSAGE' && !e.code?.startsWith('CHAT_') && !e.code?.startsWith('VOICE_')) {
        setMessage(e.message ?? 'Room connection failed.');
      }
    });
    realtimeClient.subscribe(id);
    sync();
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync();
    });
    const fallback = setInterval(() => {
      if (AppState.currentState === 'active' && !realtimeClient.isSubscribedTo(id))
        sync();
    }, 6000);
    return () => {
      alive.current = false;
      refreshId.current++;
      off();
      app.remove();
      clearInterval(fallback);
      realtimeClient.unsubscribe(id);
    };
  }, [id, apply, refresh, userId, setMessage]));
  useEffect(() => {
    const timers = inviteTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);
  if (inviting && room?.status !== 'waiting') setInviting(false);
  const blocked = useBlockedPlayers((state) => state.byAccount[userId] ?? noBlockedPlayers);
  const chat = useRoomChat(room, userId, blocked);
  const voice = useRoomVoice(room, userId, blocked);
  async function openInvites() {
    inviteAction.setMessage('');
    setInviting(true);
    setLoadingFriends(true);
    try {
      await refreshFriends();
    } catch (error) {
      inviteAction.setMessage(error instanceof Error ? error.message : 'Could not load friends.');
    } finally {
      setLoadingFriends(false);
    }
  }

  function sendInvite(friendId: string) {
    return inviteAction.run(async () => {
      await friendsApi.sendRoomInvite(id, friendId);
      if (!alive.current) return;
      setSent((ids) => [...ids, friendId]);
      const timer = setTimeout(() => {
        inviteTimers.current.delete(friendId);
        setSent((ids) => ids.filter((id) => id !== friendId));
      }, 30000);
      inviteTimers.current.set(friendId, timer);
    });
  }
  const returnToLobby = () => router.replace('/lobby');
  const { confirm: leave, dialog: leaveDialog } = useLeave(
    () =>
      void a.run(async () => {
        try {
          await roomsApi.leaveRoom(id);
        } catch (error) {
          if (!(error instanceof ApiError) || ![403, 404].includes(error.statusCode)) throw error;
        }
        rememberRoom(userId, null);
        returnToLobby();
      }),
    returnToLobby,
  );
  const action = useCallback(
    (fn: () => Promise<RoomDocument>) =>
      runAction(async () => {
        try {
          apply(await fn());
        } catch (e) {
          if (e instanceof ApiError && e.statusCode === 409) {
            await refresh();
            return;
          }
          throw e;
        }
      }),
    [runAction, apply, refresh],
  );
  const submitMove = useCallback(
    (tokenId: string, revision: number) => {
      if (pendingMoveRevision.current === revision || a.busy) return;
      pendingMoveRevision.current = revision;
      autoMoveAttemptedRevision.current = revision;
      void action(() => roomsApi.moveToken(id, tokenId, revision)).finally(() => {
        if (pendingMoveRevision.current === revision) {
          pendingMoveRevision.current = null;
        }
      });
    },
    [a.busy, action, id],
  );
  useEffect(() => {
    const g = room?.game,
      revision = room?.revision;
    if (
      !g ||
      revision === undefined ||
      a.busy ||
      pendingMoveRevision.current === revision ||
      autoMoveAttemptedRevision.current === revision ||
      g.revision !== settledRevision ||
      g.phase !== 'awaiting_move' ||
      !g.diceValue ||
      g.players[g.currentPlayerIndex].id !== userId
    )
      return;
    const ids = getLegalTokenIdsForGame(g, userId, g.diceValue);
    if (ids.length !== 1) return;
    const timer = setTimeout(() => {
      submitMove(ids[0], revision);
    }, 120);
    return () => clearTimeout(timer);
  }, [room, userId, settledRevision, a.busy, submitMove]);
  const overlays =
    chat.open && room ? (
      <RoomChat
        roomId={id}
        players={room.players}
        messages={chat.messages}
        userId={userId}
        connected={chat.connected}
        sending={chat.sending}
        historyLoaded={chat.historyLoaded}
        readOnly={chat.readOnly}
        draft={chat.draft}
        onDraftChange={chat.setDraft}
        error={chat.error}
        onSend={chat.send}
        onClose={chat.closeChat}
      />
    ) : inviting && room?.status === 'waiting' ? (
      <InviteFriendsSheet
        roomId={id}
        roomPlayers={room.players}
        maxPlayers={room.maxPlayers}
        sent={sent}
        loadingFriends={loadingFriends}
        inviteBusy={inviteAction.busy}
        inviteMessage={inviteAction.message}
        onSendInvite={sendInvite}
        onRetry={openInvites}
        onClose={() => setInviting(false)}
      />
    ) : null;
  const roomReady = status === 'connected' && roomSubscribed;
  const statusLabel = roomReady
    ? 'Room connected'
    : status === 'connected'
      ? 'Subscribing to room…'
      : status === 'connecting'
        ? 'Connecting…'
        : 'Reconnecting…';
  const connection = `${statusLabel}${roomReady && latency ? ` · ${latency} ms` : ''}`;
  const reconnectBanner = !roomReady && (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { backgroundColor: t.muted, borderColor: t.line },
      ]}
    >
      <Label size={12} bold style={{ flex: 1 }}>
        {status === 'connecting' || status === 'connected'
          ? 'Connecting to room…'
          : 'Connection lost · Reconnecting…'}
      </Label>
      <Btn
        compact
        title="Reconnect"
        onPress={() => {
          realtimeClient.reconnectNow();
          void refresh().catch(() => undefined);
        }}
      />
    </View>
  );
  const chatButton = chat.enabled && (
    <Btn compact title={`Chat${chat.unread ? ` (${chat.unread})` : ''}`} onPress={chat.openChat} />
  );
  const voiceNotice = (
    <>
      {!!voice.error && chat.enabled && <View accessibilityRole="alert"><Label size={13}>{voice.error}</Label></View>}
      {chat.enabled && !voice.supported && <Label size={12}>Room voice is unavailable in this build.</Label>}
    </>
  );
  const roomRevision = room?.revision;
  const handleRoll = useCallback(
    () => (roomRevision !== undefined ? action(() => roomsApi.rollDice(id, roomRevision)) : undefined),
    [action, id, roomRevision],
  );
  const handleMove = useCallback(
    (token: string) => {
      if (roomRevision !== undefined) submitMove(token, roomRevision);
    },
    [submitMove, roomRevision],
  );
  const handleRematch = useCallback(
    () => action(() => roomsApi.requestRematch(id)),
    [action, id],
  );
  const tableRoomControls = useMemo(
    () =>
      chat.enabled
        ? {
            userId,
            voice,
            bubbles: chat.bubbles,
            openChat: chat.openChat,
            chatUnread: chat.unread,
          }
        : undefined,
    [chat.enabled, userId, voice, chat.bubbles, chat.openChat, chat.unread],
  );

  if (!room)
    return (
      <Screen title="Room">
        {a.message ? (
          <ErrorState message={a.message} />
        ) : (
          <View style={{ gap: 8 }}>
            <StatusBanner tone="info" message="Opening room…" />
            <SkeletonListRow />
            <SkeletonListRow />
          </View>
        )}
        {roomUnavailable
          ? <Btn title="Return to lobby" onPress={returnToLobby} />
          : <Btn title="Retry" onPress={() => a.run(refresh)} />}
        {leaveDialog}
      </Screen>
    );
  if (room.game && room.status !== 'waiting') {
    const game = room.game,
      me = game.players.find((p) => p.id === userId),
      voted = room.rematchVotes?.includes(userId);
    return (
      <>
        <Table
          key={game.id}
          game={game}
          perspective={me?.color}
          mine={game.players[game.currentPlayerIndex].id === userId}
          presence={presence}
          roomControls={tableRoomControls}
          busy={a.busy || !!(voted && game.phase === 'finished')}
          extra={
            <View style={{ gap: 4 }}>
              <Label mono size={11} color={t.soft}>{connection.toUpperCase()}</Label>
              {reconnectBanner}
              {voiceNotice}
            </View>
          }
          notice={a.message}
          onRoll={handleRoll}
          onMove={handleMove}
          onBoardSettled={setSettledRevision}
          onLeave={leave}
          onRematch={handleRematch}
          rematchLabel={
            (voted ? 'Voted' : 'Rematch') +
            ' · ' +
            (room.rematchVotes?.length ?? 0) +
            '/' +
            room.players.length
          }
        />
        {overlays}
        {leaveDialog}
      </>
    );
  }
  return (
    <>
      <Screen title="Waiting room" headerAction={chatButton} onBack={leave}>
        <View style={{ gap: 6 }}>
          <View style={row}>
            <Label mono size={24} style={{ letterSpacing: 2 }}>{room.code}</Label>
            <View style={{ flex: 1, minWidth: 100 }}>
              <Label size={13} color={t.soft}>
                {gameName(room.gameType)} · {room.isPrivate ? 'Private' : 'Public'}
              </Label>
              <Label size={12} color={t.soft} style={{ textTransform: 'capitalize' }}>{connection}</Label>
            </View>
          </View>
          <View style={row}>
            <Btn
              compact
              title="Copy"
              label="Copy code"
              onPress={() =>
                a.run(async () => {
                  await Clipboard.setStringAsync(room.code);
                  a.setMessage('Room code copied.');
                })
              }
            />
            <Btn
              compact
              title="Share"
              onPress={() =>
                a.run(async () => {
                  await Share.share({
                    message:
                      'Join my Dicey ' +
                      gameName(room.gameType) +
                      ' room! Code ' +
                      room.code +
                      '\n' +
                      origin +
                      '/join/' +
                      room.code,
                  });
                })
              }
            />
            <Btn
              compact
              title="Invite"
              label="Invite friends"
              disabled={room.players.length >= room.maxPlayers}
              onPress={openInvites}
            />
          </View>
        </View>
        {reconnectBanner}
        {voiceNotice}
        <View>
          <Label bold size={18} accessibilityRole="header" style={{ marginBottom: 4 }}>
            Players · {room.players.length}/{room.maxPlayers}
          </Label>
          {room.players.map((player) => (
            <View key={player.id} style={[styles.player, { borderTopColor: t.divider }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: COLOR_HEX[player.color] }} />
              <View style={{ flex: 1 }}>
                <Label bold>{player.name}</Label>
                {(player.id === room.ownerId || !!presence[player.id]) && (
                  <Label size={12} color={t.soft}>
                    {[player.id === room.ownerId ? 'Host' : '', presence[player.id]].filter(Boolean).join(' · ')}
                  </Label>
                )}
              </View>
              {chat.enabled && <PlayerVoiceControls player={player} userId={userId} voice={voice} />}
            </View>
          ))}
        </View>
        {!!a.message && <Label accessibilityLiveRegion="polite">{a.message}</Label>}
        <View style={row}>
          {room.ownerId === userId ? (
            <Btn
              title="Start game"
              accent={lime}
              disabled={a.busy || room.players.length < (room.teamMode ? 4 : 2)}
              onPress={() => action(() => roomsApi.startRoom(id))}
            />
          ) : (
            <Label size={13} color={t.soft} style={{ flex: 1 }}>Waiting for the host to start…</Label>
          )}
          <Btn title="Leave room" onPress={leave} />
        </View>
      </Screen>
      {overlays}
      {leaveDialog}
    </>
  );
}
const styles = StyleSheet.create({
  player: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44,
    borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 4,
  },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 12, borderWidth: 1,
  },
});

export default function RoomRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const onlineBlocked = useStatusGate((state) => state.onlineBlocked);
  if (onlineBlocked) return null;
  return (
    <SignedIn>
      <Room key={id} id={id} />
    </SignedIn>
  );
}
