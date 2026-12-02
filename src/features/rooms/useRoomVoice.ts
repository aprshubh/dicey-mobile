import { useCallback, useEffect, useRef, useState } from 'react';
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
    if (!roomId || !voiceRuntime) return;
    const session = new RoomVoiceSession(roomId, userId, voiceRuntime, realtimeClient, setState);
    current.current = session;
    if (AppState.currentState === 'background') session.setActive(false);
    else session.sync();
    let active = true;
    let relayRequest = 0;
    const loadRelay = () => {
      const requestId = ++relayRequest;
      void roomsApi.getIceServers(roomId).then((servers) => {
        if (active && requestId === relayRequest) session.setRelayServers(servers);
      }).catch(() => {
        if (active && requestId === relayRequest) trackEvent('voice_relay_config_failed');
      });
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

  const remoteSpeaking = Object.keys(state.speaking).some((id) => id !== userId);
  useEffect(() => {
    setVoiceSpeaking(remoteSpeaking);
  }, [remoteSpeaking]);

  return {
    ...state,
    isBlocked: (id: string) => blocked.some((player) => player.id === id),
    supported: !!voiceRuntime,
    toggleMic: () => { void current.current?.toggleMic(); },
    toggleSpeaker: () => current.current?.toggleSpeaker(),
    togglePeerMute: (id: string) => current.current?.togglePeerMute(id),
  };
}

export type RoomVoiceControls = ReturnType<typeof useRoomVoice>;
