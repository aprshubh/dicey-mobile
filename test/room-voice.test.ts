import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import test from 'node:test';
import type { RealtimeEvent, RealtimeListener } from '../src/shared/network/realtime';
import { initialVoiceState, RoomVoiceSession } from '../src/features/rooms/room-voice-session';
import type { VoiceRuntime } from '../src/features/rooms/voice-runtime';

function harness() {
  const id = 'room';
  let state = initialVoiceState;
  let listener: RealtimeListener | undefined;
  let captures = 0;
  let releases = 0;
  const sent: unknown[][] = [];
  const trace: string[] = [];
  const track = { id: 'mic', kind: 'audio' } as MediaStreamTrack;
  const stream = { getAudioTracks: () => [track] } as MediaStream;

  class Peer {
    onicecandidate: RTCPeerConnection['onicecandidate'] = null;
    ontrack: RTCPeerConnection['ontrack'] = null;
    onnegotiationneeded: RTCPeerConnection['onnegotiationneeded'] = null;
    onconnectionstatechange: RTCPeerConnection['onconnectionstatechange'] = null;
    signalingState: RTCSignalingState = 'stable';
    connectionState: RTCPeerConnectionState = 'new';
    localDescription: RTCSessionDescriptionInit | null = null;
    remoteDescription: RTCSessionDescriptionInit | null = null;
    senders: { track: MediaStreamTrack }[] = [];

    getSenders() { return this.senders; }
    addTrack() { this.senders.push({ track }); }
    removeTrack() { this.senders = []; }
    close() { this.connectionState = 'closed'; }
    async getStats() { return new Map(); }
    async setRemoteDescription(description: RTCSessionDescriptionInit) {
      trace.push('remote ' + description.type);
      this.remoteDescription = description;
    }
    async addIceCandidate() { trace.push('add ICE'); }
    async createAnswer() {
      trace.push('build answer');
      return { type: 'answer', sdp: 'answer SDP' } as const;
    }
    async setLocalDescription(description: RTCSessionDescriptionInit) {
      this.localDescription = description;
    }
  }

  const peers: Peer[] = [];
  const runtime: VoiceRuntime = {
    async captureMic() { captures++; return stream; },
    releaseMic() { releases++; },
    connect() {
      const peer = new Peer();
      peers.push(peer);
      return peer as unknown as RTCPeerConnection;
    },
    play() {
      return {
        setVolume: (volume) => trace.push('volume ' + volume),
        resume: () => trace.push('play'),
        close: () => trace.push('stop output'),
      };
    },
  };
  const transport = {
    addListener(fn: RealtimeListener) { listener = fn; return () => { listener = undefined; }; },
    sendVoiceSignal(...args: unknown[]) { sent.push(args); return true; },
    sendVoiceState(...args: unknown[]) { sent.push(args); return true; },
    sendVoiceSyncRequest(...args: unknown[]) { sent.push(args); return true; },
  };
  const session = new RoomVoiceSession(id, 'self', runtime, transport, (next) => { state = next; });
  session.setMembers(['self', 'other']);

  return {
    session, peers, sent, trace,
    send(event: Omit<RealtimeEvent, 'roomId'>) { listener?.({ ...event, roomId: id }); },
    stats: () => ({ captures, releases, state }),
  };
}

test('Room voice accepts an offer in listen-only mode and flushes early ICE before answering', async (t) => {
  const { session, send, sent, trace, stats } = harness();
  t.after(() => session.dispose());
  send({ type: 'voice:ice', fromUserId: 'outsider', payload: { candidate: { candidate: 'ignore' } } });
  send({ type: 'voice:ice', fromUserId: 'other', payload: { candidate: { candidate: 'candidate' } } });
  send({ type: 'voice:offer', fromUserId: 'other', payload: { sdp: { type: 'offer', sdp: 'offer SDP' } } });
  await flush();

  assert.deepEqual(trace, ['remote offer', 'add ICE', 'build answer']);
  assert.equal(stats().captures, 0);
  assert.deepEqual(sent.at(-1), ['room', 'other', {
    type: 'voice:answer', payload: { sdp: { type: 'answer', sdp: 'answer SDP' } },
  }]);
});

test('Mic mute and background release capture and stop active peers', async (t) => {
  const { session, peers, sent, stats } = harness();
  t.after(() => session.dispose());
  await session.toggleMic();
  assert.equal(stats().captures, 1);
  assert.equal(stats().state.micOn, true);
  assert.equal(peers[0].senders.length, 1);

  await session.toggleMic();
  assert.equal(peers[0].senders.length, 0);
  assert.equal(stats().releases, 1);
  assert.deepEqual(sent.at(-1), ['room', false]);

  await session.toggleMic();
  session.setActive(false);
  assert.equal(peers[0].connectionState, 'closed');
  assert.equal(stats().releases, 2);
  assert.equal(stats().state.micOn, false);
  assert.deepEqual(sent.at(-1), ['room', false, false]);
});

test('Speaker and per-player mute adjust audio without opening the mic', async (t) => {
  const { session, peers, send, trace, stats } = harness();
  t.after(() => session.dispose());
  send({ type: 'voice:offer', fromUserId: 'other', payload: { sdp: { type: 'offer', sdp: 'offer SDP' } } });
  await flush();
  const peer = peers[0] as unknown as RTCPeerConnection;
  peer.ontrack?.call(peer, { track: { kind: 'audio' } } as RTCTrackEvent);
  session.setVolume(0.4);
  session.toggleSpeaker();
  assert.equal(trace.at(-1), 'volume 0');
  session.togglePeerMute('other');
  assert.equal(stats().state.speakerOn, true);
  assert.deepEqual(trace.slice(-2), ['volume 0.4', 'play']);
  assert.equal(stats().captures, 0);
});
