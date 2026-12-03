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
import { AvatarCircle, Btn, Card, Label, PillBadge } from '../../shared/ui/primitives';
import { ErrorState, SkeletonListRow, StatusBanner } from '../../shared/ui/FeedbackStates';
import { Screen } from '../../shared/ui/Screen';
import { StickyHeader } from '../../shared/ui/StickyHeader';
import { StickyFooterShell } from '../../shared/ui/StickyFooterShell';
import { FooterActionRow, type FooterAction } from '../../shared/ui/FooterActionRow';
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
    [roomSnapshot, setRoomSnapshot] = useState<{ room: RoomDocument; receivedAt: number } | null>(null),
    [roomUnavailable, setRoomUnavailable] = useState(false),
    [status, setStatus] = useState(realtimeClient.getConnectionStatus()),
    [roomSubscribed, setRoomSubscribed] = useState(() => realtimeClient.isSubscribedTo(id)),
    [latency, setLatency] = useState<number | null>(null),
    [presence, setPresence] = useState<Record<string, string>>({}),
    [notificationsOpen, setNotificationsOpen] = useState(false),
    [inviting, setInviting] = useState(false),
    [loadingFriends, setLoadingFriends] = useState(false),
    [sent, setSent] = useState<string[]>([]),
    [settledRevision, setSettledRevision] = useState<number>(),
    a = useAction(),
    inviteAction = useAction();
  const room = roomSnapshot?.room ?? null;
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
        const receivedAt = performance.now();
        rememberRoom(userId, id);
        setRoomSnapshot((old) => old && old.room.revision >= update.revision
          ? old
          : { room: update, receivedAt });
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
        setRoomSnapshot(null);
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
  const roomNotices = (
    <View style={{ gap: 6 }}>
      <Label size={13} color={t.soft}>{connection}</Label>
      {reconnectBanner}
      {voiceNotice}
    </View>
  );

  if (!room)
    return (
      <Screen
        header={<StickyHeader title="Room" onBack={returnToLobby} />}
        footer={
          <StickyFooterShell testID="room-footer">
            {roomUnavailable
              ? <Btn compact title="Return to lobby" accent={lime} onPress={returnToLobby} />
              : <Btn compact title="Retry" accent={lime} disabled={a.busy} onPress={() => a.run(refresh)} />}
          </StickyFooterShell>
        }
      >
        {a.message ? (
          <ErrorState message={a.message} />
        ) : (
          <View style={{ gap: 8 }}>
            <StatusBanner tone="info" message="Opening room…" />
            <SkeletonListRow />
            <SkeletonListRow />
          </View>
        )}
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
          gameReceivedAt={roomSnapshot?.receivedAt}
          mode="Online"
          perspective={me?.color}
          mine={game.players[game.currentPlayerIndex].id === userId}
          presence={presence}
          roomControls={tableRoomControls}
          busy={a.busy || !!(voted && game.phase === 'finished')}
          hasRoomAlert={!roomReady || !!voice.error}
          roomNotices={roomNotices}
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
  const roomActions: FooterAction[] = [
    {
      key: 'copy', label: 'Copy', icon: 'copy', accessibilityLabel: 'Copy code', disabled: a.busy,
      onPress: () => a.run(async () => {
        await Clipboard.setStringAsync(room.code);
        a.setMessage('Room code copied.');
      }),
    },
    {
      key: 'share', label: 'Share', icon: 'share', disabled: a.busy,
      onPress: () => a.run(async () => {
        await Share.share({
          message: `Join my Dicey ${gameName(room.gameType)} room! Code ${room.code}\n${origin}/join/${room.code}`,
        });
      }),
    },
    {
      key: 'invite', label: 'Invite', icon: 'friends', accessibilityLabel: 'Invite friends',
      disabled: room.players.length >= room.maxPlayers, onPress: openInvites,
    },
  ];
  if (chat.enabled) {
    roomActions.push({
      key: 'chat', label: 'Chat', icon: 'chat', active: chat.unread > 0, badge: chat.unread, onPress: chat.openChat,
    });
  }
  roomActions.push({ key: 'leave', label: 'Leave', icon: 'close', accessibilityLabel: 'Leave room', onPress: leave });

  return (
    <>
      <Screen
        header={
          <StickyHeader
            testID="waiting-room-header"
            title="Waiting room"
            subtitle={gameName(room.gameType)}
            onBack={leave}
            action={{
              icon: 'bell',
              label: chat.unread ? `Room notifications, ${chat.unread} unread messages` : 'Room notifications',
              hasAlert: chat.unread > 0 || !roomReady || !!voice.error || !!a.message,
              onPress: () => setNotificationsOpen(true),
            }}
          />
        }
        footer={
          <StickyFooterShell testID="waiting-room-footer">
            {!!a.message && <Label size={13} accessibilityLiveRegion="polite">{a.message}</Label>}
            {room.ownerId === userId ? (
              <Btn
                compact
                title="Start game"
                accent={lime}
                disabled={a.busy || room.players.length < (room.teamMode ? 4 : 2)}
                onPress={() => action(() => roomsApi.startRoom(id))}
              />
            ) : (
              <View style={[styles.waitingStatus, { backgroundColor: t.muted, borderColor: t.line }]}>
                <Label bold size={13} color={t.ink} style={{ textAlign: 'center' }}>
                  Waiting for the host to start…
                </Label>
              </View>
            )}
            <FooterActionRow actions={roomActions} />
          </StickyFooterShell>
        }
      >
        <Card>
          <View style={[row, { justifyContent: 'space-between', flexWrap: 'nowrap' }]}>
            <View style={{ gap: 2 }}>
              <Label size={12} bold color={t.soft}>ROOM CODE</Label>
              <Label mono size={24} style={{ letterSpacing: 2 }}>{room.code}</Label>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <PillBadge text={room.isPrivate ? 'Private' : 'Public'} />
              <Label size={12} color={t.soft} style={{ textTransform: 'capitalize' }}>
                {gameName(room.gameType)} · {connection}
              </Label>
            </View>
          </View>
        </Card>
        {reconnectBanner}
        {voiceNotice}
        <Card style={{ gap: 6 }}>
          <View style={[row, { justifyContent: 'space-between' }]}>
            <Label bold size={17} accessibilityRole="header">
              Players
            </Label>
            <PillBadge text={`${room.players.length}/${room.maxPlayers}`} />
          </View>
          {room.players.map((player, idx) => (
            <View
              key={player.id}
              style={[
                styles.player,
                { borderTopColor: t.divider, borderTopWidth: idx === 0 ? 0 : 1 },
              ]}
            >
              <AvatarCircle name={player.name} size={36} color={COLOR_HEX[player.color]} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={[row, { gap: 6, flexWrap: 'nowrap' }]}>
                  <Label bold size={15} numberOfLines={1} style={{ flexShrink: 1 }}>{player.name}</Label>
                  {player.id === room.ownerId && <PillBadge text="Host" />}
                </View>
                {!!presence[player.id] && (
                  <Label size={12} color={t.soft} style={{ textTransform: 'capitalize' }}>
                    {presence[player.id]}
                  </Label>
                )}
              </View>
              {chat.enabled && <PlayerVoiceControls player={player} userId={userId} voice={voice} />}
            </View>
          ))}
        </Card>
      </Screen>
      {notificationsOpen && (
        <Sheet compact title="Room notifications" snapPoints={['48%']} onClose={() => setNotificationsOpen(false)}>
          {roomNotices}
          {!!a.message && <Label size={13}>{a.message}</Label>}
          {chat.unread > 0 && <Label size={13}>{chat.unread} unread {chat.unread === 1 ? 'message' : 'messages'} in room chat</Label>}
        </Sheet>
      )}
      {overlays}
      {leaveDialog}
    </>
  );
}
const styles = StyleSheet.create({
  waitingStatus: { minHeight: 38, justifyContent: 'center', padding: 8, borderRadius: 13, borderWidth: 1 },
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
