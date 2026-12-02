import { router } from 'expo-router';
import type { RoomDocument } from '../../shared/domain/types';
import { roomsApi } from './api';
import { consumeRoomInvite } from '../friends/refresh-friends';
export function openRoom(room: RoomDocument) {
  router.replace({ pathname: '/room/[id]', params: { id: room.id } });
}

export async function joinRoomFromInvite(code: string, inviteId?: string) {
  const room = await roomsApi.joinRoom(code);
  if (inviteId) consumeRoomInvite(inviteId);
  openRoom(room);
}
export const cleanCode = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
