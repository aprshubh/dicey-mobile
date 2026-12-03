import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChatMessage, RoomDocument } from '../../shared/domain/types';
import { realtimeClient } from '../../shared/network/realtime';
import { randomUUID } from 'expo-crypto';
import { noBlockedPlayers, useBlockedPlayers } from './blocked-players';
import { feedback } from '../settings/audio';
import { mergeChatMessages, normalizeChatText } from './chat-messages';

type Bubbles = Record<string, Pick<ChatMessage, 'id' | 'text'>>;
const chatErrors = new Set(['INVALID_CHAT_MESSAGE', 'ROOM_NOT_SUBSCRIBED', 'ROOM_ACCESS_DENIED', 'ROOM_FINISHED']);
const deliveryTimeoutMs = 10000;

type PendingMessage = {
  draft?: string;
  clientMessageId: string;
  timeout: ReturnType<typeof setTimeout>;
};

export function useRoomChat(room: RoomDocument | null, userId: string, blocked: readonly { id: string }[]) {
  const roomId = room?.id ?? null;
  const roomRound = room?.round ?? 1;
  const sessionKey = roomId ? `${roomId}:${roomRound}` : null;
  const activeRoomId = room && room.status !== 'finished' && room.game?.phase !== 'finished' ? room.id : null;
  const readOnly = !!roomId && !activeRoomId;
  const [chatSessionKey, setChatSessionKey] = useState(sessionKey);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    (roomId && realtimeClient.getCachedChatHistory(roomId)?.messages) || [],
  );
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [bubbles, setBubbles] = useState<Bubbles>({});
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(() => !!roomId && realtimeClient.isSubscribedTo(roomId));
  const [historyLoaded, setHistoryLoaded] = useState(() => !!(roomId && realtimeClient.getCachedChatHistory(roomId)?.historyLoaded));
  const pending = useRef<PendingMessage | null>(null);
  const unconfirmed = useRef(new Map<string, { clientMessageId: string; expires: number }>());
  const isOpen = useRef(false);
  const bubbleTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  if (chatSessionKey !== sessionKey) {
    const prevRoomId = chatSessionKey?.split(':')[0] ?? null;
    const isRematch = Boolean(roomId && prevRoomId === roomId && chatSessionKey !== null);
    if (isRematch && roomId) {
      realtimeClient.clearCachedChatHistory(roomId);
    }
    setChatSessionKey(sessionKey);
    setOpen(false);
    setError('');
    setDraft('');
    setSending(false);
    setConnected(!!roomId && realtimeClient.isSubscribedTo(roomId));
    const cached = roomId && !isRematch ? realtimeClient.getCachedChatHistory(roomId) : null;
    setHistoryLoaded(isRematch ? true : !!cached?.historyLoaded);
    setUnread(0);
    setBubbles({});
    setMessages(cached?.messages ?? []);
  }

  useEffect(() => {
    if (!roomId) return;
    const cached = realtimeClient.getCachedChatHistory(roomId);
    let historyReceived = !!cached?.historyLoaded;
    const seen = new Set(cached?.messages.map((message) => message.id));
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (cached) setMessages((previous) => mergeChatMessages(previous, cached.messages));
      if (historyReceived) setHistoryLoaded(true);
      setConnected(realtimeClient.isSubscribedTo(roomId));
    });

    const timers = bubbleTimers.current;
    const retries = unconfirmed.current;
    const confirm = (message: ChatMessage) => {
      const delivery = pending.current;
      if (message.senderId !== userId || !message.clientMessageId) return;
      if (retries.get(message.text)?.clientMessageId === message.clientMessageId) {
        retries.delete(message.text);
      }
      if (!delivery || message.clientMessageId !== delivery.clientMessageId) return;
      clearTimeout(delivery.timeout);
      pending.current = null;
      setSending(false);
      setError('');
      if (delivery.draft !== undefined) {
        setDraft((current) => (current === delivery.draft ? '' : current));
      }
    };
    const remember = (incoming: ChatMessage[]) => {
      const fresh = incoming.filter((message) => {
        confirm(message);
        if (seen.has(message.id)) return false;
        if (seen.size >= 100) {
          const oldest = seen.values().next().value;
          if (oldest !== undefined) seen.delete(oldest);
        }
        seen.add(message.id);
        return true;
      });
      if (fresh.length) setMessages((previous) => mergeChatMessages(previous, fresh));
      return fresh;
    };
    const unsubscribe = realtimeClient.addListener((event) => {
      if (event.roomId && event.roomId !== roomId) return;
      const blockedPlayers = useBlockedPlayers.getState().byAccount[userId] ?? noBlockedPlayers;
      const isBlocked = (id: string) => blockedPlayers.some((player) => player.id === id);
      if (event.type === 'connection:status' || event.type === 'room:subscribed') {
        setConnected(realtimeClient.isSubscribedTo(roomId));
      } else if (
        event.type === 'error' && pending.current && event.code &&
        event.clientMessageId === pending.current.clientMessageId &&
        (event.code.startsWith('CHAT_') || (chatErrors.has(event.code) && !/\bvoice\b/i.test(event.message ?? '')))
      ) {
        clearTimeout(pending.current.timeout);
        pending.current = null;
        setSending(false);
        setError(event.message ?? 'Could not send message.');
      } else if (event.roomId === roomId && event.type === 'room:chat-history' && Array.isArray(event.messages)) {
        const fresh = remember(event.messages.slice(-50));
        if (historyReceived && !isOpen.current) {
          const missed = fresh.filter((message) => message.senderId !== userId && !isBlocked(message.senderId)).length;
          if (missed) setUnread((count) => Math.min(99, count + missed));
        }
        historyReceived = true;
        setHistoryLoaded(true);
      } else if (event.roomId === roomId && event.type === 'room:chat' && event.chatMessage) {
        const incoming = event.chatMessage;
        if (!remember([incoming]).length) return;
        if (incoming.senderId === userId || isBlocked(incoming.senderId)) return;
        feedback('chatMessage');
        if (isOpen.current) return;
        setUnread((count) => Math.min(99, count + 1));
        const sender = incoming.senderId;
        setBubbles((previous) => ({ ...previous, [sender]: { id: incoming.id, text: incoming.text } }));
        clearTimeout(timers.get(sender));
        timers.set(sender, setTimeout(() => {
          timers.delete(sender);
          setBubbles((previous) => {
            if (previous[sender]?.id !== incoming.id) return previous;
            const next = { ...previous };
            delete next[sender];
            return next;
          });
        }, 4000));
      }
    });
    return () => {
      active = false;
      unsubscribe();
      clearTimeout(pending.current?.timeout);
      pending.current = null;
      retries.clear();
      isOpen.current = false;
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, [roomId, roomRound, userId]);

  const openChat = useCallback(() => {
    if (!roomId) return;
    isOpen.current = true;
    for (const timer of bubbleTimers.current.values()) clearTimeout(timer);
    bubbleTimers.current.clear();
    setBubbles({});
    setUnread(0);
    setOpen(true);
  }, [roomId]);

  const closeChat = useCallback(() => {
    isOpen.current = false;
    setOpen(false);
  }, []);

  const send = useCallback((raw: string, fromDraft = false) => {
    const text = normalizeChatText(raw);
    if (!activeRoomId || !historyLoaded || pending.current || !text || text.length > 200) return false;
    const now = Date.now();
    const retries = unconfirmed.current;
    for (const [value, retry] of retries) {
      if (retry.expires <= now) retries.delete(value);
    }
    const retry = retries.get(text);
    const clientMessageId = retry?.clientMessageId ?? randomUUID();
    if (!realtimeClient.sendChatMessage(activeRoomId, text, clientMessageId)) {
      setError('Chat is connecting. Try again when it’s ready.');
      return false;
    }
    const timeout = setTimeout(() => {
      pending.current = null;
      setSending(false);
      setError('Delivery couldn’t be confirmed. Check the chat before retrying.');
    }, deliveryTimeoutMs);
    retries.set(text, { clientMessageId, expires: retry?.expires ?? now + 9 * 60 * 1000 });
    pending.current = { timeout, clientMessageId, draft: fromDraft ? raw : undefined };
    setSending(true);
    setError('');
    return true;
  }, [activeRoomId, historyLoaded]);

  const visibleMessages = useMemo(
    () => messages.filter((message) => !blocked.some(({ id }) => id === message.senderId)),
    [messages, blocked],
  );
  const visibleBubbles = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(bubbles).filter(([id]) => !blocked.some((player) => player.id === id)),
      ),
    [bubbles, blocked],
  );

  return useMemo(
    () => ({
      messages: visibleMessages,
      open: open && !!roomId,
      readOnly,
      unread,
      bubbles: visibleBubbles,
      error,
      draft,
      setDraft,
      sending,
      connected,
      historyLoaded,
      openChat,
      closeChat,
      send,
      enabled: !!roomId,
    }),
    [
      visibleMessages,
      open,
      roomId,
      readOnly,
      unread,
      visibleBubbles,
      error,
      draft,
      sending,
      connected,
      historyLoaded,
      openChat,
      closeChat,
      send,
    ],
  );
}
