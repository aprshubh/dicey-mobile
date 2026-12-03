import { origin, socketOrigin } from './config';
import { request } from './client.ts';
import { syncServerClock } from './server-clock';
import { trackEvent } from '../observability/telemetry';
import { mergeChatMessages } from '../../features/rooms/chat-messages';
import type { RoomInviteEntry } from '../../features/friends/api.ts';
import type { ChatMessage, RealtimeConnectionStatus, RoomDocument } from '../domain/types.ts';

interface TicketResponse {
  success: boolean;
  data: {
    ticket: string;
    expiresIn: number;
    websocketPath: string;
  };
}

export type RealtimeEvent = {
  type: string;
  roomId?: string;
  room?: RoomDocument;
  userId?: string;
  status?: 'online' | 'offline' | string;
  code?: string;
  message?: string;
  timestamp?: number;
  serverTime?: string;
  connectionStatus?: RealtimeConnectionStatus;
  latencyMs?: number | null;
  chatMessage?: ChatMessage;
  clientMessageId?: string;
  messages?: ChatMessage[];
  invite?: RoomInviteEntry;
  fromUserId?: string;
  micOn?: boolean;
  joined?: boolean;
  payload?: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
};

export type RealtimeListener = (event: RealtimeEvent) => void;

export class RealtimeClient {
  private static readonly MAX_CACHED_CHAT_ROOMS = 10;
  private static readonly SUBSCRIBE_ACK_TIMEOUT_MS = 5000;
  private static readonly MAX_SUBSCRIBE_ATTEMPTS = 2;
  private socket: WebSocket | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private subscribeAckTimer: ReturnType<typeof setTimeout> | null = null;
  private subscribeAttempts = 0;
  private listeners: Set<RealtimeListener> = new Set();
  private currentRoomId: string | null = null;
  private subscribedRoomId: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private disconnectedAt: number | null = null;
  private connectionGeneration = 0;
  private shouldReconnect = false;
  private lastPingSentAt: number | null = null;
  private connectionStatus: RealtimeConnectionStatus = 'disconnected';
  private latencyMs: number | null = null;
  private chatHistoryByRoom = new Map<string, { messages: ChatMessage[]; historyLoaded: boolean }>();
  private chatRoundByRoom = new Map<string, number>();

  getConnectionStatus(): RealtimeConnectionStatus {
    return this.connectionStatus;
  }

  isSubscribedTo(roomId: string): boolean {
    return this.subscribedRoomId === roomId && this.socket?.readyState === WebSocket.OPEN;
  }

  getCachedChatHistory(roomId: string) {
    return this.chatHistoryByRoom.get(roomId) ?? null;
  }

  clearCachedChatHistory(roomId: string) {
    this.chatHistoryByRoom.delete(roomId);
  }

  private cacheChat(roomId: string, messages: ChatMessage[], isHistory = false) {
    const cached = this.chatHistoryByRoom.get(roomId);
    this.chatHistoryByRoom.delete(roomId);
    this.chatHistoryByRoom.set(roomId, {
      messages: mergeChatMessages(cached?.messages ?? [], messages),
      historyLoaded: isHistory || !!cached?.historyLoaded,
    });
    while (this.chatHistoryByRoom.size > RealtimeClient.MAX_CACHED_CHAT_ROOMS) {
      const oldestKey = this.chatHistoryByRoom.keys().next().value;
      if (oldestKey === undefined) break;
      this.chatHistoryByRoom.delete(oldestKey);
    }
  }

  private emit(event: RealtimeEvent) {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private setConnectionStatus(status: RealtimeConnectionStatus) {
    this.connectionStatus = status;
    this.emit({
      type: 'connection:status',
      connectionStatus: status,
      latencyMs: this.latencyMs,
    });
  }

  async connect(roomId?: string): Promise<void> {
    const selectedRoom = roomId ?? this.currentRoomId;
    this.disconnect();
    this.currentRoomId = selectedRoom;
    this.shouldReconnect = true;
    this.reconnectAttempt = 0;
    const generation = this.connectionGeneration;
    this.setConnectionStatus('connecting');
    try {
      await this.openConnection(generation);
    } catch {
      if (this.shouldReconnect && this.connectionGeneration === generation) {
        this.setConnectionStatus('reconnecting');
        this.scheduleReconnect(generation);
      }
    }
  }

  reconnectNow(): void {
    if (!this.shouldReconnect) return;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.connectionGeneration += 1;
    this.subscribedRoomId = null;
    this.clearSubscribeAckTimer();
    this.latencyMs = null;
    this.stopPing();
    if (this.socket) {
      const prev = this.socket;
      this.socket = null;
      prev.close();
    }
    this.reconnectAttempt = 0;
    const generation = this.connectionGeneration;
    this.setConnectionStatus('connecting');
    void this.openConnection(generation).catch(() => {
      if (this.shouldReconnect && this.connectionGeneration === generation) {
        this.setConnectionStatus('reconnecting');
        this.scheduleReconnect(generation);
      }
    });
  }

  private async openConnection(generation: number): Promise<void> {
    if (!this.shouldReconnect || this.connectionGeneration !== generation) return;
    const res = await request<TicketResponse>('/realtime/ticket', { method: 'POST' });
    if (!this.shouldReconnect || this.connectionGeneration !== generation) return;
    const { ticket, websocketPath } = res.data;
    const wsUrl = socketOrigin + websocketPath + '?ticket=' + encodeURIComponent(ticket);
    const NativeSocket = WebSocket as typeof WebSocket & {
      new (
        url: string,
        protocols: string[],
        options: { headers: Record<string, string> },
      ): WebSocket;
    };
    const socket = new NativeSocket(wsUrl, [], { headers: { Origin: origin } });
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket || this.connectionGeneration !== generation) return;
      this.reconnectAttempt = 0;
      if (this.disconnectedAt !== null) {
        trackEvent('realtime_reconnected', { elapsedMs: Math.round(performance.now() - this.disconnectedAt) });
        this.disconnectedAt = null;
      }
      this.setConnectionStatus('connected');
      this.startPing();
      if (this.currentRoomId) {
        this.subscribe(this.currentRoomId);
      }
    };

    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      try {
        const data = JSON.parse(event.data) as RealtimeEvent;
        if (data.type === 'room:subscribed' && data.roomId === this.currentRoomId) {
          this.subscribedRoomId = this.currentRoomId;
          this.clearSubscribeAckTimer();
        }
        if (data.serverTime) {
          syncServerClock(data.serverTime);
        }
        if ((data.type === 'room:snapshot' || data.type === 'room:updated') && data.room) {
          const nextRound = data.room.round ?? 1;
          const prevRound = this.chatRoundByRoom.get(data.room.id);
          if (prevRound !== undefined && nextRound > prevRound) {
            this.chatHistoryByRoom.delete(data.room.id);
          }
          this.chatRoundByRoom.set(data.room.id, nextRound);
        }
        if (data.type === 'room:chat-history' && data.roomId && Array.isArray(data.messages)) {
          this.cacheChat(data.roomId, data.messages, true);
        } else if (data.type === 'room:chat' && data.roomId && data.chatMessage) {
          this.cacheChat(data.roomId, [data.chatMessage]);
        }
        if (data.type === 'pong' && this.lastPingSentAt !== null) {
          this.latencyMs = Math.max(1, Math.round(performance.now() - this.lastPingSentAt));
          this.lastPingSentAt = null;
          this.emit({
            type: 'connection:status',
            connectionStatus: this.connectionStatus,
            latencyMs: this.latencyMs,
          });
        }
        if (data.type === 'session:replaced') {
          this.shouldReconnect = false;
        }
        this.emit(data);
      } catch {
        // ignore non-json
      }
    };

    socket.onclose = (closeEvent) => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.subscribedRoomId = null;
      this.clearSubscribeAckTimer();
      this.latencyMs = null;
      this.stopPing();
      if (closeEvent?.code === 4001) {
        this.shouldReconnect = false;
      }
      if (this.shouldReconnect && this.connectionGeneration === generation) {
        this.disconnectedAt ??= performance.now();
        this.setConnectionStatus('reconnecting');
        this.scheduleReconnect(generation);
      } else {
        this.setConnectionStatus('disconnected');
      }
    };

    socket.onerror = () => {
      if (this.socket === socket) socket.close();
    };
  }

  private scheduleReconnect(generation: number) {
    if (
      this.reconnectTimer !== null ||
      !this.shouldReconnect ||
      this.connectionGeneration !== generation
    ) {
      return;
    }
    const delayMs = Math.min(15000, Math.round(1500 * Math.pow(1.5, this.reconnectAttempt)));
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.shouldReconnect || this.connectionGeneration !== generation) return;
      void this.openConnection(generation).catch(() => {
        if (this.shouldReconnect && this.connectionGeneration === generation) {
          this.setConnectionStatus('reconnecting');
          this.scheduleReconnect(generation);
        }
      });
    }, delayMs);
  }

  private clearSubscribeAckTimer() {
    if (this.subscribeAckTimer !== null) {
      clearTimeout(this.subscribeAckTimer);
      this.subscribeAckTimer = null;
    }
    this.subscribeAttempts = 0;
  }

  private armSubscribeAckTimer(roomId: string, generation: number) {
    if (this.subscribeAckTimer !== null) {
      clearTimeout(this.subscribeAckTimer);
      this.subscribeAckTimer = null;
    }
    this.subscribeAckTimer = setTimeout(() => {
      this.subscribeAckTimer = null;
      if (
        this.connectionGeneration !== generation ||
        this.currentRoomId !== roomId ||
        this.isSubscribedTo(roomId)
      ) {
        return;
      }
      if (
        this.subscribeAttempts < RealtimeClient.MAX_SUBSCRIBE_ATTEMPTS &&
        this.socket?.readyState === WebSocket.OPEN
      ) {
        this.subscribeAttempts += 1;
        this.socket.send(JSON.stringify({ type: 'room:subscribe', roomId }));
        this.armSubscribeAckTimer(roomId, generation);
      } else {
        trackEvent('room_subscribe_ack_timeout', { roomId });
        this.reconnectNow();
      }
    }, RealtimeClient.SUBSCRIBE_ACK_TIMEOUT_MS);
  }

  subscribe(roomId: string) {
    if (this.currentRoomId !== roomId) this.subscribedRoomId = null;
    this.currentRoomId = roomId;
    this.clearSubscribeAckTimer();
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'room:subscribe', roomId }));
      this.armSubscribeAckTimer(roomId, this.connectionGeneration);
    }
  }

  unsubscribe(roomId: string) {
    if (this.currentRoomId !== roomId) return;
    this.currentRoomId = null;
    this.subscribedRoomId = null;
    this.clearSubscribeAckTimer();
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'room:unsubscribe', roomId }));
    }
  }

  sendChatMessage(roomId: string, text: string, clientMessageId: string): boolean {
    return this.sendToRoom(roomId, { type: 'room:chat', text, clientMessageId });
  }

  sendVoiceState(roomId: string, micOn: boolean, joined = true) {
    return this.sendToRoom(roomId, { type: 'voice:state', micOn, joined });
  }

  sendVoiceSyncRequest(roomId: string) {
    return this.sendToRoom(roomId, { type: 'voice:sync-request' });
  }

  sendVoiceSignal(
    roomId: string, targetUserId: string,
    signal: { type: 'voice:offer' | 'voice:answer' | 'voice:ice'; payload: NonNullable<RealtimeEvent['payload']> },
  ) {
    return this.sendToRoom(roomId, { ...signal, targetUserId });
  }

  private sendToRoom(roomId: string, body: Record<string, unknown>): boolean {
    if (!this.isSubscribedTo(roomId) || !this.socket) return false;
    try {
      this.socket.send(JSON.stringify({ ...body, roomId }));
      return true;
    } catch {
      return false;
    }
  }

  addListener(listener: RealtimeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private sendPingNow() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      if (this.lastPingSentAt !== null) {
        this.socket.close();
        return;
      }
      this.lastPingSentAt = performance.now();
      try {
        this.socket.send(JSON.stringify({ type: 'ping' }));
      } catch {
        this.socket.close();
      }
    }
  }

  private startPing() {
    this.stopPing();
    this.sendPingNow();
    this.pingTimer = setInterval(() => {
      this.sendPingNow();
    }, 20000);
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.lastPingSentAt = null;
  }

  disconnect() {
    this.disconnectedAt = null;
    this.connectionGeneration += 1;
    this.shouldReconnect = false;
    this.reconnectAttempt = 0;
    this.stopPing();
    this.latencyMs = null;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.currentRoomId = null;
    this.subscribedRoomId = null;
    this.clearSubscribeAckTimer();
    this.chatHistoryByRoom.clear();
    this.chatRoundByRoom.clear();
    this.setConnectionStatus('disconnected');
  }
}

export const realtimeClient = new RealtimeClient();
