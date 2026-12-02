import { useCallback, useState, useEffect, useRef, type ReactNode } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SignedIn } from '../account/AuthScreen';
import { friendsApi, type UserSearchResult } from './api';
import { joinRoomFromInvite } from '../rooms/room-links';
import { dismissRoomInvite, refreshFriends } from './refresh-friends';
import { gameName } from '../game/game-name';
import { useAccount } from '../account/account-store';
import { AvatarCircle, Btn, Label } from '../../shared/ui/primitives';
import { Field } from '../../shared/ui/fields';
import { EmptyState, ErrorState, SkeletonListRow, StatusBanner } from '../../shared/ui/FeedbackStates';
import { hapticSelect } from '../../shared/ui/haptics';
import { Screen } from '../../shared/ui/Screen';
import { ink, lime, row, useTheme } from '../../shared/ui/theme';
import { useAction } from '../../shared/hooks/useAction';

const tabs = ['Friends', 'Incoming', 'Outgoing', 'Invites'] as const;
const resultLabels: Record<UserSearchResult['relation'], string> = {
  none: 'Add friend', incoming: 'Accept', outgoing: 'Request sent', friends: 'Friends',
};

type SearchResult = { query: string; version: number; users: UserSearchResult[]; error?: string };

function FriendRow({ name, detail, children }: { name: string; detail?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.item, { backgroundColor: t.surface, borderColor: t.line }]}>
      <AvatarCircle name={name} size={38} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Label bold size={15} numberOfLines={1}>{name}</Label>
        {!!detail && <Label size={12.5} color={t.soft} numberOfLines={1}>{detail}</Label>}
      </View>
      <View style={[row, { gap: 6, maxWidth: '58%', justifyContent: 'flex-end' }]}>
        {children}
      </View>
    </View>
  );
}

function Friends() {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const wrapTabs = width / fontScale < 300;
  const data = useAccount((s) => s.friends),
    [tab, setTab] = useState<(typeof tabs)[number]>('Friends'),
    [query, setQuery] = useState(''),
    [result, setResult] = useState<SearchResult>(),
    [searchVersion, research] = useState(0),
    [pullRefreshing, setPullRefreshing] = useState(false),
    [refreshError, setRefreshError] = useState(''),
    a = useAction();
  const refreshVersion = useRef(0);
  const lastFetchedAt = useRef(0);
  const refresh = useCallback(async (showSpinner = false) => {
    const version = ++refreshVersion.current;
    if (showSpinner) setPullRefreshing(true);
    setRefreshError('');
    try {
      await refreshFriends();
      lastFetchedAt.current = Date.now();
    } catch (e) {
      if (version === refreshVersion.current) {
        setRefreshError(e instanceof Error ? e.message : 'Could not refresh friends.');
      }
    } finally {
      if (showSpinner && version === refreshVersion.current) setPullRefreshing(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      const hasData = !!useAccount.getState().friends;
      if (!hasData || Date.now() - lastFetchedAt.current > 15_000) {
        void refresh(false);
      }
      research((v) => v + 1);
      return () => { refreshVersion.current++; };
    }, [refresh]),
  );
  const searchQuery = query.trim().replace(/^@+/, '');
  const activeResult = result?.query === searchQuery && result.version === searchVersion ? result : null;
  useEffect(() => {
    let current = true;
    if (searchQuery.length < 2) return;
    const timer = setTimeout(() => {
      void friendsApi
        .searchUsers(searchQuery)
        .then((r) => {
          if (current) setResult({ query: searchQuery, version: searchVersion, users: r });
        })
        .catch((e) => {
          if (current) setResult({
            query: searchQuery, version: searchVersion, users: [],
            error: e instanceof Error ? e.message : 'Could not search for players.',
          });
        });
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [searchQuery, searchVersion]);
  const doAction = (fn: () => Promise<unknown>, message: string) =>
    a.run(async () => {
      await fn();
      a.setMessage(message);
      research((v) => v + 1);
      await refresh();
    });
  const empty =
    data &&
    (tab === 'Friends'
      ? !data.friends.length
      : tab === 'Incoming'
        ? !data.incomingRequests.length
        : tab === 'Outgoing'
          ? !data.outgoingRequests.length
          : !data.roomInvites.length);
  return (
    <Screen
      title="Friends & invites"
      back={false}
      showFooterDice={false}
      refreshControl={
        <RefreshControl refreshing={pullRefreshing} onRefresh={() => void refresh(true)} />
      }
    >
      <View style={{ gap: 6 }}>
        <Field
          title="Find a player"
          hideTitle
          placeholder="Search name or username"
          autoCorrect={false}
          autoComplete="off"
          value={query}
          onChangeText={setQuery}
        />
        {searchQuery.length >= 2 && !activeResult && (
          <View style={{ gap: 8 }}>
            <SkeletonListRow />
          </View>
        )}
        {activeResult?.error && (
          <ErrorState
            message={activeResult.error}
            retryLabel="Retry search"
            onRetry={() => research((v) => v + 1)}
          />
        )}
        {activeResult && !activeResult.error && !activeResult.users.length && (
          <StatusBanner tone="info" message="No players found matching that search." />
        )}
        {activeResult?.users.map((u) => (
          <FriendRow key={u.id} name={u.name} detail={u.username ? `@${u.username}` : undefined}>
            <Btn
              compact
              accent={u.relation === 'none' || u.relation === 'incoming' ? lime : undefined}
              title={resultLabels[u.relation]}
              label={`${resultLabels[u.relation]} · ${u.name}`}
              disabled={a.busy || (u.relation !== 'none' && (u.relation !== 'incoming' || !u.requestId))}
              onPress={() => {
                if (u.relation === 'incoming' && u.requestId) {
                  const requestId = u.requestId;
                  return doAction(() => friendsApi.acceptRequest(requestId), 'Friend request accepted.');
                }
                if (u.relation === 'none') {
                  return doAction(() => friendsApi.sendRequest({ targetUserId: u.id }), 'Friend request sent.');
                }
              }}
            />
          </FriendRow>
        ))}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Friends and requests" style={[row, { gap: 4 }]}>
        {tabs.map((value) => {
          const selected = tab === value;
          const count =
            value === 'Incoming'
              ? (data?.incomingRequests.length ?? 0)
              : value === 'Invites'
                ? (data?.roomInvites.length ?? 0)
                : 0;
          const title = count > 0 ? `${value} (${count})` : value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              onPress={() => {
                if (tab !== value) hapticSelect();
                setTab(value);
              }}
              style={({ pressed }) => [
                styles.tab,
                wrapTabs && styles.wrappedTab,
                { backgroundColor: selected ? lime : t.surface, borderColor: selected ? ink : t.line, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Label size={13} bold color={selected ? ink : t.ink}>{title}</Label>
            </Pressable>
          );
        })}
      </View>
      {!!a.message && <StatusBanner tone="success" message={a.message} />}
      {!!refreshError && (
        <ErrorState
          message={refreshError}
          retryLabel="Refresh"
          busy={pullRefreshing}
          onRetry={() => void refresh(true)}
        />
      )}
      {!data && !refreshError && (
        <View style={{ gap: 8 }}>
          <SkeletonListRow />
          <SkeletonListRow />
          <SkeletonListRow />
        </View>
      )}
      {empty && (
        <EmptyState
          title={
            tab === 'Friends'
              ? 'No friends yet'
              : tab === 'Incoming'
                ? 'No incoming requests'
                : tab === 'Outgoing'
                  ? 'No outgoing requests'
                  : 'No room invites'
          }
          description={
            tab === 'Friends'
              ? 'Search by name or username above to add friends and invite them to a table.'
              : 'New requests and room invites will show up here.'
          }
        />
      )}
      <View>
        {tab === 'Friends' &&
          data?.friends.map((f) => (
            <FriendRow key={f.id} name={f.name} detail={f.username ? `@${f.username}` : undefined}>
              <Btn
                compact
                title="Remove"
                label={`Remove friend · ${f.name}`}
                disabled={a.busy}
                onPress={() =>
                  Alert.alert(
                    'Remove friend?',
                    `Remove ${f.name} from your friends list?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Remove',
                        style: 'destructive',
                        onPress: () => void doAction(() => friendsApi.removeFriend(f.id), 'Friend removed.'),
                      },
                    ],
                  )
                }
              />
            </FriendRow>
          ))}
        {(tab === 'Incoming' || tab === 'Outgoing') &&
          (tab === 'Incoming' ? data?.incomingRequests : data?.outgoingRequests)?.map((r) => (
            <FriendRow key={r.id} name={r.user.name} detail={r.user.username ? `@${r.user.username}` : undefined}>
              {tab === 'Incoming' && (
                <Btn
                  compact
                  accent={lime}
                  title="Accept"
                  disabled={a.busy}
                  onPress={() => doAction(() => friendsApi.acceptRequest(r.id), 'Friend request accepted.')}
                />
              )}
              <Btn
                compact
                title={tab === 'Incoming' ? 'Decline' : 'Cancel'}
                label={tab === 'Incoming' ? 'Decline' : 'Cancel request'}
                disabled={a.busy}
                onPress={() => doAction(
                  () => friendsApi.deleteRequest(r.id),
                  tab === 'Incoming' ? 'Friend request declined.' : 'Friend request canceled.',
                )}
              />
            </FriendRow>
          ))}
        {tab === 'Invites' &&
          data?.roomInvites.map((i) => (
            <FriendRow key={i.id} name={i.fromName} detail={`${gameName(i.gameType)} · ${i.roomCode}`}>
              <Btn
                compact
                accent={lime}
                title="Join"
                disabled={a.busy}
                onPress={() => a.run(() => joinRoomFromInvite(i.roomCode, i.id))}
              />
              <Btn
                compact
                title="Dismiss"
                disabled={a.busy}
                onPress={() => doAction(() => dismissRoomInvite(i.id), 'Invite dismissed.')}
              />
            </FriendRow>
          ))}
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    marginBottom: 8,
    borderRadius: 17,
    borderWidth: 1.2,
    shadowColor: '#1b2c15',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 2,
  },
  tab: {
    flexGrow: 1,
    flexBasis: '22%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 13,
    borderWidth: 1.4,
  },
  wrappedTab: { flexBasis: '46%' },
});

export default function FriendsRoute() {
  return (
    <SignedIn>
      <Friends />
    </SignedIn>
  );
}
