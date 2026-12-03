import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import test from 'node:test';
import type { RealtimeEvent, RealtimeListener } from '../src/shared/network/realtime';
import { initialVoiceState, RoomVoiceSession } from '../src/features/rooms/room-voice-session';
import { normalizeChatText } from '../src/features/rooms/chat-messages';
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
    iceServers: RTCIceServer[] = [];
    restarts = 0;

    constructor(config?: Pick<RTCConfiguration, 'iceServers'>) {
      this.iceServers = config?.iceServers ?? [];
    }
    setConfiguration(config: RTCConfiguration) {
      this.iceServers = config.iceServers ?? [];
    }
    restartIce() {
      this.restarts += 1;
      trace.push('restart ICE');
      this.onnegotiationneeded?.call(this as unknown as RTCPeerConnection, new Event('negotiationneeded'));
    }
    getSenders() { return this.senders; }
    addTrack() { this.senders.push({ track }); }
    removeTrack() { this.senders = []; }
    close() { this.connectionState = 'closed'; }
    async getStats() { return new Map(); }
    async createOffer() {
      trace.push('build offer');
      return { type: 'offer', sdp: 'offer SDP' } as const;
    }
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
  let playbackBlockedCb: ((blocked: boolean) => void) | undefined;
  let captureError: Error | null = null;
  const runtime: VoiceRuntime = {
    async captureMic() {
      if (captureError) throw captureError;
      captures++;
      return stream;
    },
    releaseMic() { releases++; },
    connect(config) {
      const peer = new Peer(config);
      peers.push(peer);
      return peer as unknown as RTCPeerConnection;
    },
    play(_event, onPlaybackBlocked) {
      playbackBlockedCb = onPlaybackBlocked;
      return {
        setVolume: (volume) => trace.push('volume ' + volume),
        resume: () => {
          trace.push('play');
          onPlaybackBlocked?.(false);
        },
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
    setCaptureError(err: Error | null) { captureError = err; },
    triggerPlaybackBlocked(blocked: boolean) { playbackBlockedCb?.(blocked); },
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

test('Failed peer with pending local offer recreates cleanly instead of getting stuck', async (t) => {
  const { session, peers, stats } = harness();
  t.after(() => session.dispose());
  await session.toggleMic();
  assert.equal(peers.length, 1);

  const firstPeer = peers[0];
  firstPeer.signalingState = 'have-local-offer';
  firstPeer.connectionState = 'failed';
  firstPeer.onconnectionstatechange?.call(firstPeer as unknown as RTCPeerConnection, new Event('connectionstatechange'));

  // Wait past the 3500ms recovery timer
  await new Promise((resolve) => setTimeout(resolve, 3700));
  assert.equal(firstPeer.connectionState, 'closed');
  assert.equal(peers.length, 2, 'Expected a fresh peer connection to be created for active mic');
  assert.equal(stats().state.micOn, true);
});

test('TURN relay arrival restarts ICE on non-connected peer and toggleMic waits for pending relay', async (t) => {
  const { session, peers, trace } = harness();
  t.after(() => session.dispose());

  let resolveRelay!: () => void;
  const relayPromise = new Promise<void>((resolve) => { resolveRelay = resolve; });
  session.setRelayPending(relayPromise);

  const micTask = session.toggleMic();
  await flush();
  assert.equal(peers.length, 0, 'Should wait briefly for pending relay before creating first peer');

  session.setRelayServers([{ urls: 'turn:turn.example.com:3478', username: 'u', credential: 'c' }]);
  resolveRelay();
  await micTask;
  assert.equal(peers.length, 1);
  assert.ok(peers[0].iceServers.some((s) => s.urls === 'turn:turn.example.com:3478'));

  // Subsequent relay refresh on a non-connected peer triggers ICE restart
  peers[0].connectionState = 'connecting';
  peers[0].signalingState = 'stable';
  session.setRelayServers([{ urls: 'turns:turn.example.com:5349', username: 'u2', credential: 'c2' }]);
  assert.equal(peers[0].restarts, 1);
  assert.ok(trace.includes('restart ICE'));
});

test('Android PermissionDeniedError preserves Settings guidance message', async (t) => {
  const { session, setCaptureError, stats } = harness();
  t.after(() => session.dispose());
  const err = new Error('Microphone permission denied. Enable it in Android Settings to use voice chat.');
  err.name = 'PermissionDeniedError';
  setCaptureError(err);

  await session.toggleMic();
  assert.equal(stats().state.micOn, false);
  assert.equal(
    stats().state.error,
    'Microphone permission denied. Enable it in Android Settings to use voice chat.',
  );
});

test('Blocked browser playback keeps speaker ON on first tap and unlocks audio', async (t) => {
  const { session, peers, send, triggerPlaybackBlocked, stats } = harness();
  t.after(() => session.dispose());
  send({ type: 'voice:offer', fromUserId: 'other', payload: { sdp: { type: 'offer', sdp: 'offer SDP' } } });
  await flush();
  const peer = peers[0] as unknown as RTCPeerConnection;
  peer.ontrack?.call(peer, { track: { kind: 'audio' } } as RTCTrackEvent);

  triggerPlaybackBlocked(true);
  assert.equal(stats().state.playbackBlocked, true);
  assert.equal(stats().state.speakerOn, true);

  // First tap unlocks playback instead of turning speaker OFF
  session.toggleSpeaker();
  assert.equal(stats().state.speakerOn, true);
  assert.equal(stats().state.playbackBlocked, false);
});

test('Voice signaling errors and session:replaced update state and release mic', async (t) => {
  const { session, send, stats } = harness();
  t.after(() => session.dispose());
  await session.toggleMic();
  assert.equal(stats().state.micOn, true);

  send({ type: 'error', code: 'VOICE_RATE_LIMITED', message: 'Voice signaling rate limit exceeded.' });
  assert.equal(stats().state.error, 'Voice signaling rate limit exceeded.');

  send({ type: 'session:replaced', code: 'SESSION_REPLACED', message: 'Opened on another device.' });
  assert.equal(stats().state.micOn, false);
  assert.equal(stats().releases, 1);
  assert.equal(stats().state.error, 'Opened on another device.');
});

test('Chat text normalization preserves ZWJ compound emoji while stripping ZWSP', () => {
  assert.equal(normalizeChatText('Hello \u200B👩\u200D💻!'), 'Hello 👩\u200D💻!');
});
