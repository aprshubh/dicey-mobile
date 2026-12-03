import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { realtimeClient } from '../../shared/network/realtime';
import type { RoomDocument } from '../../shared/domain/types';
import { setVoiceSpeaking } from '../settings/audio';
import { usePrefs } from '../settings/preferences';
import { voiceRuntime } from './voice-platform';
import { roomsApi } from './api';
import { trackEvent } from '../../shared/observability/telemetry';
import { initialVoiceState, RoomVoiceSession, type VoiceState } from './room-voice-session';
import { clearVoiceSpeakingMap, setVoiceSpeakingMap } from './voice-speaking-store';

function sameBoolMap(a: Record<string, boolean>, b: Record<string, boolean>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => Boolean(a[k]) === Boolean(b[k]));
}

function sameNonSpeakingVoiceState(a: VoiceState, b: VoiceState): boolean {
  return (
    a.micOn === b.micOn &&
    a.micBusy === b.micBusy &&
    a.speakerOn === b.speakerOn &&
    a.playbackBlocked === b.playbackBlocked &&
    a.error === b.error &&
    sameBoolMap(a.remoteMic, b.remoteMic) &&
    sameBoolMap(a.mutedPeers, b.mutedPeers)
  );
}

export function useRoomVoice(room: RoomDocument | null, userId: string, blocked: readonly { id: string }[]) {
  const roomId = room && room.status !== 'finished' && room.game?.phase !== 'finished' ? room.id : null;
  const players = room?.players;
  const current = useRef<RoomVoiceSession | null>(null);
  const focused = useRef(true);
  const [sessionRoomId, setSessionRoomId] = useState(roomId);
  const [state, setState] = useState<VoiceState>(initialVoiceState);
  const volume = usePrefs((prefs) => prefs.voiceVolume);

  if (sessionRoomId !== roomId) {
    setSessionRoomId(roomId);
    setState(initialVoiceState);
  }

  useEffect(() => {
    if (!roomId || !voiceRuntime) {
      clearVoiceSpeakingMap();
      return;
    }
    const handleState = (next: VoiceState) => {
      setVoiceSpeakingMap(next.speaking);
      setVoiceSpeaking(Object.keys(next.speaking).some((id) => id !== userId && next.speaking[id]));
      setState((prev) => (sameNonSpeakingVoiceState(prev, next) ? prev : next));
    };
    const session = new RoomVoiceSession(roomId, userId, voiceRuntime, realtimeClient, handleState);
    current.current = session;
    if (AppState.currentState === 'background') session.setActive(false);
    else session.sync();
    let active = true;
    let relayRequest = 0;
    const loadRelay = () => {
      const requestId = ++relayRequest;
      const promise = roomsApi.getIceServers(roomId).then(({ iceServers, relayConfigured }) => {
        if (!active || requestId !== relayRequest) return;
        if (!relayConfigured || iceServers.length === 0) {
          trackEvent('voice_relay_config_failed', { reason: 'unconfigured' });
        }
        session.setRelayServers(iceServers);
      }).catch(() => {
        if (active && requestId === relayRequest) {
          trackEvent('voice_relay_config_failed', { reason: 'request_failed' });
        }
      });
      session.setRelayPending(promise);
    };
    loadRelay();
    const refresh = setInterval(() => {
      if (AppState.currentState === 'active') loadRelay();
    }, 30 * 60 * 1000);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'active') session.setActive(focused.current && next === 'active');
      if (next === 'active') loadRelay();
    });
    return () => {
      active = false;
      clearInterval(refresh);
      subscription.remove();
      session.dispose();
      current.current = null;
      clearVoiceSpeakingMap();
      setVoiceSpeaking(false);
    };
  }, [roomId, userId]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    current.current?.setActive(AppState.currentState !== 'background');
    return () => {
      focused.current = false;
      current.current?.setActive(false);
    };
  }, []));

  useEffect(() => {
    current.current?.setMembers(players?.filter((player) => !blocked.some(({ id }) => id === player.id)).map(({ id }) => id) ?? []);
  }, [roomId, userId, players, blocked]);

  useEffect(() => {
    current.current?.setVolume(volume);
  }, [roomId, userId, volume]);

  const isBlocked = useCallback(
    (id: string) => blocked.some((player) => player.id === id),
    [blocked],
  );
  const toggleMic = useCallback(() => {
    void current.current?.toggleMic();
  }, []);
  const toggleSpeaker = useCallback(() => {
    current.current?.toggleSpeaker();
  }, []);
  const togglePeerMute = useCallback((id: string) => {
    current.current?.togglePeerMute(id);
  }, []);

  return useMemo(
    () => ({
      ...state,
      isBlocked,
      supported: !!voiceRuntime,
      toggleMic,
      toggleSpeaker,
      togglePeerMute,
    }),
    [state, isBlocked, toggleMic, toggleSpeaker, togglePeerMute],
  );
}

export type RoomVoiceControls = ReturnType<typeof useRoomVoice>;
