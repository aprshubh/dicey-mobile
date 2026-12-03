import type { RealtimeClient, RealtimeEvent } from '../../shared/network/realtime';
import type { VoiceOutput, VoiceRuntime } from './voice-runtime';
import { trackEvent } from '../../shared/observability/telemetry';

export type VoiceState = {
  micOn: boolean;
  micBusy: boolean;
  speakerOn: boolean;
  playbackBlocked: boolean;
  mutedPeers: Record<string, boolean>;
  remoteMic: Record<string, boolean>;
  speaking: Record<string, boolean>;
  error: string;
};

export const initialVoiceState: VoiceState = {
  micOn: false, micBusy: false, speakerOn: true, playbackBlocked: false, mutedPeers: {}, remoteMic: {}, speaking: {}, error: '',
};

type VoiceTransport = Pick<RealtimeClient, 'addListener' | 'sendVoiceState' | 'sendVoiceSyncRequest' | 'sendVoiceSignal'>;
type Peer = {
  pc: RTCPeerConnection;
  ice: RTCIceCandidateInit[];
  output?: VoiceOutput;
  makingOffer: boolean;
  ignoreOffer: boolean;
  restartAttempted: boolean;
  reconnectTimer?: ReturnType<typeof setTimeout>;
};

const defaultIceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

function iceServers(): RTCIceServer[] {
  try {
    const raw = process.env.EXPO_PUBLIC_ICE_SERVERS;
    const configured: unknown = raw ? JSON.parse(raw) : null;
    if (Array.isArray(configured)) {
      const stun = configured.filter((server) =>
        server && (typeof server.urls === 'string' ? [server.urls] : server.urls)?.every?.(
          (url: unknown) => typeof url === 'string' && /^stuns?:/i.test(url),
        ),
      ) as RTCIceServer[];
      if (stun.length) return stun;
    }
  } catch {
    // Use the same fallback as the web game.
  }
  return defaultIceServers;
}

export class RoomVoiceSession {
  private state = initialVoiceState;
  private members = new Set<string>();
  private peers = new Map<string, Peer>();
  private earlyIce = new Map<string, RTCIceCandidateInit[]>();
  private inbound = new Map<string, Promise<void>>();
  private lastSpeaking = new Map<string, number>();
  private mic: MediaStream | null = null;
  private micGeneration = 0;
  private signalGeneration = 0;
  private disposed = false;
  private active = true;
  private statPending = false;
  private volume = 0.95;
  private readonly stun = iceServers();
  private relay: RTCIceServer[] = [];
  private relayPending: Promise<void> | null = null;
  private blockedOutputs = new Set<string>();
  private readonly unsubscribe: () => void;
  private readonly meter: ReturnType<typeof setInterval>;

  constructor(
    private readonly roomId: string,
    private readonly userId: string,
    private readonly runtime: VoiceRuntime,
    private readonly transport: VoiceTransport,
    private readonly onState: (state: VoiceState) => void,
  ) {
    this.unsubscribe = transport.addListener(this.receive);
    this.meter = setInterval(() => void this.checkSpeaking(), 300);
  }

  private update(next: Partial<VoiceState>) {
    if (this.disposed) return;
    this.state = { ...this.state, ...next };
    this.onState(this.state);
  }

  setRelayPending(promise: Promise<void>) {
    if (this.disposed) return;
    this.relayPending = promise;
  }

  private async waitForRelay(timeoutMs = 1500): Promise<void> {
    const pending = this.relayPending;
    if (!pending) return;
    await Promise.race([
      pending,
      new Promise<void>((resolve) => {
        setTimeout(resolve, timeoutMs);
      }),
    ]);
  }

  setRelayServers(servers: RTCIceServer[]) {
    if (this.disposed) return;
    this.relay = servers;
    const config = { iceServers: [...this.stun, ...this.relay] };
    for (const [id, peer] of [...this.peers.entries()]) {
      try {
        peer.pc.setConfiguration?.(config);
      } catch {
        // Ignore if peer closed concurrently or runtime rejects setConfiguration.
      }
      if (servers.length > 0 && peer.pc.connectionState !== 'connected') {
        if (peer.pc.signalingState === 'stable' && typeof peer.pc.restartIce === 'function') {
          try {
            peer.pc.restartIce();
            this.scheduleRecovery(id, peer, 5000);
          } catch {
            this.recoverPeer(id);
          }
        } else if (peer.pc.connectionState === 'failed' || peer.pc.connectionState === 'disconnected') {
          this.recoverPeer(id);
        }
      }
    }
  }

  setMembers(ids: string[]) {
    const members = new Set(ids.filter((id) => id !== this.userId));
    const added = [...members].filter((id) => !this.members.has(id));
    this.members = members;
    for (const id of this.peers.keys()) {
      if (!members.has(id)) this.removePeer(id);
    }
    for (const id of this.earlyIce.keys()) {
      if (!members.has(id)) this.earlyIce.delete(id);
    }
    if (this.state.micOn && this.active) {
      for (const id of added) this.ensurePeer(id);
    }
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.syncOutput();
  }

  private isAudible(id: string) {
    return this.active && this.state.speakerOn && !this.state.mutedPeers[id] && this.volume > 0;
  }

  private syncOutput() {
    for (const [id, entry] of this.peers) {
      entry.output?.setVolume(this.isAudible(id) ? this.volume : 0);
      if (this.isAudible(id)) entry.output?.resume();
    }
  }

  sync() {
    if (!this.active || this.disposed) return;
    this.transport.sendVoiceSyncRequest(this.roomId);
    this.transport.sendVoiceState(this.roomId, this.state.micOn);
    if (this.state.micOn) this.members.forEach((id) => this.ensurePeer(id));
  }

  setActive(active: boolean) {
    if (active === this.active) return;
    this.active = active;
    if (active) {
      this.sync();
    } else {
      this.stopMic();
      this.transport.sendVoiceState(this.roomId, false, false);
      this.closePeers();
      this.update({ remoteMic: {}, speaking: {} });
    }
  }

  private setOutputBlocked(id: string, blocked: boolean) {
    if (blocked && this.isAudible(id)) {
      this.blockedOutputs.add(id);
    } else {
      this.blockedOutputs.delete(id);
    }
    const playbackBlocked = this.state.speakerOn && this.blockedOutputs.size > 0;
    if (playbackBlocked !== this.state.playbackBlocked) {
      this.update({ playbackBlocked });
    }
  }

  readonly toggleSpeaker = () => {
    // If browser blocked autoplay while speaker is already ON, first tap unlocks playback instead of muting.
    if (this.state.speakerOn && this.state.playbackBlocked) {
      this.syncOutput();
      return;
    }
    const nextSpeakerOn = !this.state.speakerOn;
    if (!nextSpeakerOn) this.blockedOutputs.clear();
    this.update({ speakerOn: nextSpeakerOn, playbackBlocked: false });
    this.syncOutput();
  };

  readonly unlockAudio = () => {
    this.syncOutput();
  };

  readonly togglePeerMute = (id: string) => {
    const { mutedPeers, speakerOn } = this.state;
    const next = { ...mutedPeers };
    if (!speakerOn) {
      this.members.forEach((member) => { next[member] = member !== id; });
    } else {
      next[id] = !mutedPeers[id];
    }
    this.update({ speakerOn: true, mutedPeers: next });
    this.syncOutput();
  };

  readonly toggleMic = async () => {
    if (!this.active || this.state.micBusy || this.disposed) return;
    if (this.state.micOn) {
      this.stopMic();
      this.transport.sendVoiceState(this.roomId, false);
      return;
    }

    const generation = ++this.micGeneration;
    this.update({ micBusy: true, error: '' });
    let stream: MediaStream;
    try {
      [stream] = await Promise.all([this.runtime.captureMic(), this.waitForRelay()]);
    } catch (error) {
      if (generation !== this.micGeneration) return;
      const name = error instanceof Error ? error.name : '';
      const detail = error instanceof Error ? error.message.trim() : '';
      this.update({
        micBusy: false,
        error: /NotAllowed|PermissionDenied|Security/.test(name)
          ? detail || 'Allow microphone access in your device or browser settings.'
          : 'Could not access the microphone.',
      });
      return;
    }
    if (generation !== this.micGeneration) {
      this.runtime.releaseMic(stream);
      return;
    }

    this.mic = stream;
    this.update({ micOn: true, micBusy: false });
    this.transport.sendVoiceState(this.roomId, true);
    for (const id of this.members) {
      const existing = this.peers.get(id);
      if (existing) this.attachMic(existing.pc);
      else this.ensurePeer(id);
    }
    this.syncOutput();
  };

  private stopMic() {
    this.micGeneration++;
    if (this.mic) {
      const tracks = this.mic.getAudioTracks();
      for (const { pc } of this.peers.values()) {
        for (const sender of pc.getSenders()) {
          if (sender.track && tracks.some((track) => track.id === sender.track?.id)) {
            try {
              pc.removeTrack(sender);
            } catch {
              // A peer can close while the microphone is being released.
            }
          }
        }
      }
      this.runtime.releaseMic(this.mic);
      this.mic = null;
    }
    this.update({ micOn: false, micBusy: false });
  }

  private attachMic(pc: RTCPeerConnection) {
    if (!this.mic) return;
    for (const track of this.mic.getAudioTracks()) {
      if (!pc.getSenders().some((sender) => sender.track?.id === track.id)) {
        pc.addTrack(track, this.mic);
      }
    }
  }

  private recoverPeer(id: string) {
    this.removePeer(id);
    if (!this.active || this.disposed || !this.members.has(id)) return;
    if (this.state.micOn) {
      this.ensurePeer(id);
    } else {
      this.transport.sendVoiceSyncRequest(this.roomId);
    }
  }

  private scheduleRecovery(id: string, peer: Peer, delayMs = 3500) {
    if (peer.reconnectTimer) {
      clearTimeout(peer.reconnectTimer);
      peer.reconnectTimer = undefined;
    }
    peer.reconnectTimer = setTimeout(() => {
      peer.reconnectTimer = undefined;
      if (this.peers.get(id) !== peer || peer.pc.connectionState === 'connected') return;
      if (!peer.restartAttempted && typeof peer.pc.restartIce === 'function') {
        peer.restartAttempted = true;
        if (peer.pc.signalingState !== 'stable') {
          // Cannot issue an ICE-restart offer while a prior offer is still pending; recreate cleanly.
          this.recoverPeer(id);
          return;
        }
        try {
          peer.pc.restartIce();
          // Always arm a fallback timer so a stalled restart cannot leave the peer stuck silently.
          this.scheduleRecovery(id, peer, 5000);
        } catch {
          trackEvent('voice_peer_connection_failed');
          this.recoverPeer(id);
        }
      } else {
        trackEvent('voice_peer_connection_failed');
        this.recoverPeer(id);
      }
    }, delayMs);
  }

  private ensurePeer(id: string): Peer | undefined {
    if (!this.active || this.disposed || !this.members.has(id)) return;
    const existing = this.peers.get(id);
    if (existing) return existing;

    let pc: RTCPeerConnection;
    try {
      pc = this.runtime.connect({ iceServers: [...this.stun, ...this.relay] });
    } catch {
      this.update({ error: 'Could not start room voice.' });
      return;
    }
    const peer: Peer = {
      pc, ice: this.earlyIce.get(id) ?? [], makingOffer: false, ignoreOffer: false, restartAttempted: false,
    };
    this.earlyIce.delete(id);
    this.peers.set(id, peer);
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && this.peers.get(id) === peer) {
        this.transport.sendVoiceSignal(this.roomId, id, {
          type: 'voice:ice', payload: { candidate: candidate.toJSON() },
        });
      }
    };
    pc.ontrack = (event) => {
      if (this.peers.get(id) !== peer || event.track.kind !== 'audio') return;
      peer.output?.close();
      peer.output = this.runtime.play(event, (blocked) => {
        if (this.peers.get(id) === peer) this.setOutputBlocked(id, blocked);
      });
      this.syncOutput();
    };
    pc.onnegotiationneeded = () => {
      this.queue(id, async () => {
        if (this.peers.get(id) !== peer) return;
        if (pc.signalingState !== 'stable') {
          if (peer.restartAttempted || pc.connectionState === 'failed') {
            this.recoverPeer(id);
          }
          return;
        }
        peer.makingOffer = true;
        try {
          const offer = await pc.createOffer();
          if (this.peers.get(id) !== peer || pc.signalingState !== 'stable') return;
          await pc.setLocalDescription(offer);
          this.sendDescription(id, peer, 'voice:offer');
        } finally {
          peer.makingOffer = false;
        }
      });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        clearTimeout(peer.reconnectTimer);
        peer.reconnectTimer = undefined;
        peer.restartAttempted = false;
      } else if (
        !peer.reconnectTimer && (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')
      ) {
        this.scheduleRecovery(id, peer, 3500);
      }
    };
    this.attachMic(pc);
    return peer;
  }

  private sendDescription(id: string, peer: Peer, type: 'voice:offer' | 'voice:answer') {
    const description = peer.pc.localDescription;
    if (this.peers.get(id) === peer && description) {
      this.transport.sendVoiceSignal(this.roomId, id, {
        type, payload: { sdp: { type: description.type, sdp: description.sdp } },
      });
    }
  }

  private queue(id: string, run: () => Promise<void>) {
    const generation = this.signalGeneration;
    const task = (this.inbound.get(id) ?? Promise.resolve()).then(() => {
      if (!this.disposed && this.active && generation === this.signalGeneration && this.members.has(id)) return run();
    }).catch(() => undefined);
    this.inbound.set(id, task);
    void task.then(() => {
      if (this.inbound.get(id) === task) this.inbound.delete(id);
    });
  }

  private async acceptDescription(id: string, description: RTCSessionDescriptionInit) {
    let peer = description.type === 'offer' ? this.ensurePeer(id) : this.peers.get(id);
    if (!peer) return;
    const offer = description.type === 'offer';
    if (!offer && peer.pc.signalingState !== 'have-local-offer') return;
    if (offer && (peer.makingOffer || peer.pc.signalingState !== 'stable')) {
      // Use the same polite peer as Dicey web so simultaneous mic activation interoperates.
      if (this.userId < id) {
        peer.ignoreOffer = true;
        return;
      }
      try {
        await peer.pc.setLocalDescription({ type: 'rollback', sdp: '' });
      } catch {
        if (this.peers.get(id) !== peer) return;
        const ice = peer.ice;
        this.removePeer(id);
        this.earlyIce.set(id, ice);
        peer = this.ensurePeer(id);
        if (!peer) return;
      }
    }
    if (this.peers.get(id) !== peer) return;
    peer.ignoreOffer = false;
    await peer.pc.setRemoteDescription(description);
    if (this.peers.get(id) !== peer) return;
    for (const candidate of peer.ice.splice(0)) {
      await peer.pc.addIceCandidate(candidate).catch(() => undefined);
    }
    if (offer && this.peers.get(id) === peer) {
      const answer = await peer.pc.createAnswer();
      if (this.peers.get(id) !== peer) return;
      await peer.pc.setLocalDescription(answer);
      this.sendDescription(id, peer, 'voice:answer');
    }
  }

  private async acceptIce(id: string, candidate: RTCIceCandidateInit) {
    const peer = this.peers.get(id);
    if (peer?.ignoreOffer) return;
    if (peer?.pc.remoteDescription) {
      await peer.pc.addIceCandidate(candidate);
    } else {
      const pending = peer?.ice ?? this.earlyIce.get(id) ?? [];
      if (pending.length < 64) pending.push(candidate);
      if (!peer) this.earlyIce.set(id, pending);
    }
  }

  private receive = (event: RealtimeEvent) => {
    if (event.type === 'session:replaced') {
      this.stopMic();
      this.closePeers();
      this.update({ error: event.message ?? 'Your account was opened on another device.' });
      return;
    }
    if (
      event.type === 'error' &&
      (event.code === 'VOICE_RATE_LIMITED' || event.code === 'VOICE_SIGNAL_FAILED')
    ) {
      this.update({ error: event.message ?? 'Voice signaling failed. Please try again.' });
      return;
    }
    if (!this.active || event.roomId !== this.roomId) return;
    if (event.type === 'room:subscribed') {
      this.closePeers();
      this.sync();
      return;
    }
    const id = event.fromUserId ?? event.userId;
    if (!id || !this.members.has(id)) return;
    if (event.type === 'voice:sync-request') {
      this.transport.sendVoiceState(this.roomId, this.state.micOn);
      if (this.state.micOn) {
        const peer = this.peers.get(id);
        if (peer?.pc.signalingState === 'have-local-offer' || peer?.pc.connectionState === 'failed') {
          this.removePeer(id);
        }
        this.ensurePeer(id);
      }
    } else if (event.type === 'voice:leave' || (event.type === 'voice:state' && event.joined === false)) {
      this.removePeer(id);
    } else if (event.type === 'voice:state') {
      this.update({ remoteMic: { ...this.state.remoteMic, [id]: !!event.micOn } });
      if (this.state.micOn) {
        const peer = this.peers.get(id);
        if (!peer || peer.pc.connectionState === 'failed' || peer.pc.connectionState === 'closed') {
          if (peer) this.removePeer(id);
          this.ensurePeer(id);
        }
      }
    } else if (event.type === 'voice:offer' || event.type === 'voice:answer') {
      const sdp = event.payload?.sdp;
      if (sdp && typeof sdp.sdp === 'string' && event.type === 'voice:' + sdp.type) {
        this.queue(id, () => this.acceptDescription(id, sdp));
      }
    } else if (event.type === 'voice:ice') {
      const candidate = event.payload?.candidate;
      if (candidate && typeof candidate.candidate === 'string') {
        this.queue(id, () => this.acceptIce(id, candidate));
      }
    }
  };

  private async checkSpeaking() {
    if (!this.active || this.statPending || this.disposed) return;
    if (this.peers.size === 0) {
      if (this.lastSpeaking.size > 0 || Object.keys(this.state.speaking).length > 0) {
        this.lastSpeaking.clear();
        this.update({ speaking: {} });
      }
      return;
    }
    const candidates = [...this.peers].filter(([id, peer]) => {
      const conn = peer.pc.connectionState;
      const connected = conn === undefined || conn === 'connected';
      return connected && (this.state.micOn || this.isAudible(id));
    });
    if (candidates.length === 0) {
      if (this.lastSpeaking.size > 0 || Object.keys(this.state.speaking).length > 0) {
        this.lastSpeaking.clear();
        this.update({ speaking: {} });
      }
      return;
    }
    this.statPending = true;
    const levels = new Map<string, number>();
    try {
      await Promise.all(candidates.map(async ([id, peer]) => {
        try {
          const reports = await peer.pc.getStats();
          if (this.peers.get(id) !== peer) return;
          reports.forEach((report) => {
            if ((report.kind ?? report.mediaType) !== 'audio' || typeof report.audioLevel !== 'number') return;
            const source = report.type === 'media-source' && this.state.micOn ? this.userId
              : report.type === 'inbound-rtp' && this.isAudible(id) ? id : null;
            if (source) levels.set(source, Math.max(levels.get(source) ?? 0, report.audioLevel));
          });
        } catch {
          // A peer may close while stats are being read.
        }
      }));
      if (!this.active || this.disposed) return;
      const now = Date.now();
      levels.forEach((level, id) => { if (level >= 0.022) this.lastSpeaking.set(id, now); });
      const speaking: Record<string, boolean> = {};
      for (const [id, last] of this.lastSpeaking) {
        const allowed = id === this.userId ? this.state.micOn : this.isAudible(id);
        if (now - last < 450 && allowed) speaking[id] = true;
        else this.lastSpeaking.delete(id);
      }
      const ids = Object.keys(speaking);
      if (ids.length !== Object.keys(this.state.speaking).length || ids.some((id) => !this.state.speaking[id])) {
        this.update({ speaking });
      }
    } finally {
      this.statPending = false;
    }
  }

  private removePeer(id: string) {
    this.earlyIce.delete(id);
    this.lastSpeaking.delete(id);
    this.setOutputBlocked(id, false);
    const peer = this.peers.get(id);
    if (peer) {
      this.peers.delete(id);
      clearTimeout(peer.reconnectTimer);
      peer.pc.onicecandidate = null;
      peer.pc.ontrack = null;
      peer.pc.onnegotiationneeded = null;
      peer.pc.onconnectionstatechange = null;
      peer.output?.close();
      peer.pc.close();
    }
    if (id in this.state.remoteMic) {
      const remoteMic = { ...this.state.remoteMic };
      delete remoteMic[id];
      this.update({ remoteMic });
    }
  }

  private closePeers() {
    this.signalGeneration++;
    for (const id of this.peers.keys()) this.removePeer(id);
    this.inbound.clear();
    this.earlyIce.clear();
    this.lastSpeaking.clear();
    this.blockedOutputs.clear();
    if (
      Object.keys(this.state.remoteMic).length ||
      Object.keys(this.state.speaking).length ||
      this.state.playbackBlocked
    ) {
      this.update({ remoteMic: {}, speaking: {}, playbackBlocked: false });
    }
  }

  dispose() {
    this.disposed = true;
    this.unsubscribe();
    clearInterval(this.meter);
    this.transport.sendVoiceState(this.roomId, false, false);
    this.closePeers();
    this.stopMic();
  }
}
