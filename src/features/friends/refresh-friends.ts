import { friendsApi, type RoomInviteEntry } from './api';
import { useAccount } from '../account/account-store';

let generation = 0;
let inFlight: { userId: string; promise: Promise<void> } | null = null;

export function refreshFriends() {
  const id = useAccount.getState().user?.id;
  if (!id) return Promise.resolve();
  if (inFlight && inFlight.userId === id) return inFlight.promise;
  const request = ++generation;
  const promise = friendsApi
    .getOverview()
    .then((friends) => {
      if (request === generation && useAccount.getState().user?.id === id) {
        useAccount.setState({ friends });
      }
    })
    .finally(() => {
      if (inFlight?.promise === promise) inFlight = null;
    });
  inFlight = { userId: id, promise };
  return promise;
}

export function receiveRoomInvite(invite: RoomInviteEntry) {
  const { friends } = useAccount.getState();
  if (!friends) return;
  generation++;
  const remaining = friends.roomInvites.filter((item) => item.id !== invite.id && item.roomId !== invite.roomId);
  useAccount.setState({ friends: { ...friends, roomInvites: [invite, ...remaining] } });
}

function forgetRoomInvite(inviteId: string) {
  generation++;
  const { friends } = useAccount.getState();
  if (!friends) return;
  useAccount.setState({
    friends: { ...friends, roomInvites: friends.roomInvites.filter((invite) => invite.id !== inviteId) },
  });
}

export async function dismissRoomInvite(inviteId: string) {
  const userId = useAccount.getState().user?.id;
  if (!userId) return;
  await friendsApi.dismissRoomInvite(inviteId);
  if (useAccount.getState().user?.id === userId) forgetRoomInvite(inviteId);
}

export function consumeRoomInvite(inviteId: string) {
  forgetRoomInvite(inviteId);
  void dismissRoomInvite(inviteId).catch(() => undefined);
}
