import { syncServerClock } from '../../shared/network/server-clock';
import { request } from '../../shared/network/client.ts';
import { ApiError } from '../../shared/network/transport';
import { trackEvent } from '../../shared/observability/telemetry';
import type {
  GameType,
  PublicRoomSummary,
  RoomDocument,
  SnlEntryRule,
  TokensToWin,
  UserMatchStats,
} from '../../shared/domain/types.ts';

interface RoomResponse {
  success: boolean;
  data: {
    room: RoomDocument;
    serverTime?: string;
  };
}

export interface CreateRoomOptions {
  gameType?: GameType;
  maxPlayers?: number;
  isPrivate?: boolean;
  teamMode?: boolean;
  tokensToWin?: TokensToWin;
  snlEntryRule?: SnlEntryRule;
}

export type RoomReportReason = 'harassment' | 'hate' | 'spam' | 'other';

export const roomsApi = {
  async getIceServers(roomId: string): Promise<{ iceServers: RTCIceServer[]; relayConfigured: boolean }> {
    const result = await request<{ data: { iceServers?: RTCIceServer[]; relayConfigured?: boolean } }>(
      `/rooms/${roomId}/voice/ice`,
    );
    const iceServers = Array.isArray(result.data?.iceServers) ? result.data.iceServers : [];
    const relayConfigured =
      typeof result.data?.relayConfigured === 'boolean'
        ? result.data.relayConfigured
        : iceServers.length > 0;
    return { iceServers, relayConfigured };
  },

  async reportPlayer(roomId: string, playerId: string, reason: RoomReportReason, messageId?: string) {
    await request(`/rooms/${roomId}/reports`, {
      method: 'POST',
      body: JSON.stringify({ playerId, reason, messageId }),
    });
  },

  async createRoom(options: CreateRoomOptions = {}) {
    const res = await request<RoomResponse>('/rooms', {
      method: 'POST',
      body: JSON.stringify(options),
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async joinRoom(code: string) {
    const res = await request<RoomResponse>('/rooms/join', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }).catch((error: unknown) => {
      trackEvent('room_join_failed', { status: error instanceof ApiError ? error.statusCode : undefined });
      throw error;
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async listPublicRooms(): Promise<PublicRoomSummary[]> {
    const res = await request<{
      success: boolean;
      data: { rooms: PublicRoomSummary[]; serverTime?: string };
    }>('/rooms/public');
    syncServerClock(res.data.serverTime);
    return res.data.rooms;
  },

  async requestRematch(roomId: string) {
    const res = await request<RoomResponse>(`/rooms/${roomId}/rematch`, {
      method: 'POST',
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async getRoom(roomId: string) {
    const res = await request<RoomResponse>(`/rooms/${roomId}`);
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async startRoom(roomId: string) {
    const res = await request<RoomResponse>(`/rooms/${roomId}/start`, {
      method: 'POST',
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async rollDice(roomId: string, expectedRevision: number) {
    const res = await request<RoomResponse>(`/rooms/${roomId}/roll`, {
      method: 'POST',
      body: JSON.stringify({ expectedRevision }),
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async moveToken(roomId: string, tokenId: string, expectedRevision: number) {
    const res = await request<RoomResponse>(`/rooms/${roomId}/moves`, {
      method: 'POST',
      body: JSON.stringify({ tokenId, expectedRevision }),
    });
    syncServerClock(res.data.serverTime);
    return res.data.room;
  },

  async leaveRoom(roomId: string) {
    const res = await request<{
      success: boolean;
      data: RoomDocument | { message: string; dissolved: boolean };
    }>(`/rooms/${roomId}/leave`, { method: 'POST' });
    return res.data;
  },

  async getUserStats(): Promise<UserMatchStats> {
    const res = await request<{ success: boolean; data: { stats: UserMatchStats } }>(
      '/matches/stats',
    );
    return res.data.stats;
  },
};
