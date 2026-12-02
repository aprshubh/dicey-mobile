import { useState, useCallback } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useAccount } from '../account/account-store';
import { gameName } from '../game/game-name';
import { useActiveRooms } from './active-room';
import { SignedIn } from '../account/AuthScreen';
import { roomsApi } from './api';
import { useMatchOptions } from '../game/setup/useMatchOptions';
import { Sheet } from '../../shared/ui/Sheet';
import { cleanCode, openRoom } from './room-links';
import type { PublicRoomSummary } from '../../shared/domain/types';
import { AvatarCircle, Btn, Card, Label } from '../../shared/ui/primitives';
import { Choices, Field } from '../../shared/ui/fields';
import { EmptyState, ErrorState, SkeletonListRow, StatusBanner } from '../../shared/ui/FeedbackStates';
import { Screen } from '../../shared/ui/Screen';
import { lime, row, useTheme } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';

function roomFormat(room: PublicRoomSummary) {
  if (room.teamMode) return '2v2 Teams';
  if (room.gameType === 'snakes_and_ladders') {
    return room.snlEntryRule === 'open_on_six' ? 'Open on Six' : 'Classic';
  }
  return room.tokensToWin === 1 ? 'Quick' : 'Classic';
}

function Lobby() {
  const { action } = useLocalSearchParams<{ action?: string }>();
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]),
    [loading, setLoading] = useState(true),
    [pullRefreshing, setPullRefreshing] = useState(false),
    [error, setError] = useState(''),
    [code, setCode] = useState(''),
    [create, setCreate] = useState(action === 'create'),
    [privateRoom, setPrivate] = useState(true);
  const { options, fields, playersField } = useMatchOptions({ compact: true }),
    a = useAction(),
    t = useTheme();
  const userId = useAccount((s) => s.user?.id),
    lastRoom = useActiveRooms((s) => (userId ? s.byUser[userId] : undefined));
  const refresh = useCallback(async (showSpinner = false) => {
    setLoading(true);
    if (showSpinner) setPullRefreshing(true);
    setError('');
    try {
      setRooms(await roomsApi.listPublicRooms());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rooms unavailable');
    } finally {
      setLoading(false);
      if (showSpinner) setPullRefreshing(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void refresh(false);
    }, [refresh]),
  );
  const join = (v: string) => a.run(async () => openRoom(await roomsApi.joinRoom(v)));
  return (
    <Screen
      title="Online lobby"
      headerAction={
        <Btn
          compact
          title="Create"
          label="Create room"
          accent={lime}
          disabled={a.busy}
          onPress={() => {
            a.setMessage('');
            setCreate(true);
          }}
        />
      }
      refreshControl={
        <RefreshControl refreshing={pullRefreshing} onRefresh={() => void refresh(true)} />
      }
    >
      {lastRoom && (
        <Btn
          title="Return to your room"
          style={{ alignSelf: 'flex-start' }}
          onPress={() => router.replace({ pathname: '/room/[id]', params: { id: lastRoom } })}
        />
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            title="Room code"
            hideTitle
            placeholder="Room code"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="go"
            editable={!a.busy}
            value={code}
            onChangeText={(v) => setCode(cleanCode(v))}
            onSubmitEditing={() => {
              if (code.length === 6 && !a.busy) void join(code);
            }}
          />
        </View>
        <Btn compact title="Join" label="Join room" disabled={code.length !== 6 || a.busy} onPress={() => join(code)} />
      </View>
      {a.busy && !create && <StatusBanner tone="info" message="Connecting to room…" />}
      {!!a.message && !create && <ErrorState message={a.message} />}
      <View style={{ gap: 8 }}>
        <View style={[row, { justifyContent: 'space-between' }]}>
          <Label bold size={18} accessibilityRole="header">
            Public rooms
          </Label>
          <Btn compact title={loading ? 'Refreshing…' : 'Refresh'} disabled={loading} onPress={() => void refresh(false)} />
        </View>
        {!!error && <ErrorState message={error} onRetry={() => void refresh(false)} busy={loading} />}
        {!rooms.length && !error && loading && (
          <View style={{ gap: 8 }}>
            <SkeletonListRow />
            <SkeletonListRow />
            <SkeletonListRow />
          </View>
        )}
        {!rooms.length && !error && !loading && (
          <EmptyState
            title="No public rooms open"
            description="Create a public room for anyone to join, or start a private table and share your code."
            actionLabel="Create room"
            onAction={() => {
              a.setMessage('');
              setCreate(true);
            }}
          />
        )}
        <View style={{ gap: 8 }}>
          {rooms.map((r) => (
            <Card key={r.id} style={styles.room}>
              <AvatarCircle name={r.ownerName} size={38} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Label bold size={15.5}>{gameName(r.gameType)}</Label>
                <Label size={12.5} color={t.soft} numberOfLines={1}>
                  {r.ownerName} · {r.playerCount}/{r.maxPlayers} players · {roomFormat(r)}
                </Label>
              </View>
              <Btn compact title="Join" label={`Join room ${r.code}`} disabled={a.busy} onPress={() => join(r.code)} />
            </Card>
          ))}
        </View>
      </View>
      {create && (
        <Sheet
          compact
          title="Create room"
          dismissible={!a.busy}
          onClose={() => {
            setCreate(false);
            a.setMessage('');
          }}
          footer={
            <>
              {!!a.message && <ErrorState message={a.message} />}
              <Btn
                title={a.busy ? 'Creating room…' : 'Create room'}
                loading={a.busy}
                accent={lime}
                disabled={a.busy}
                onPress={() =>
                  a.run(async () => {
                    const room = await roomsApi.createRoom({ ...options, isPrivate: privateRoom });
                    setCreate(false);
                    openRoom(room);
                  })
                }
              />
            </>
          }
        >
          {fields}
          {playersField}
          <Choices
            compact
            title="Visibility"
            values={['Private', 'Public']}
            value={privateRoom ? 'Private' : 'Public'}
            onPick={(v) => setPrivate(v === 'Private')}
          />
        </Sheet>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  room: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 17,
  },
});

export default function LobbyRoute() {
  return (
    <SignedIn>
      <Lobby />
    </SignedIn>
  );
}
