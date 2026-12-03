export interface VoiceOutput {
  setVolume(volume: number): void;
  resume(): void;
  close(): void;
}

export interface VoiceRuntime {
  captureMic(): Promise<MediaStream>;
  releaseMic(stream: MediaStream): void;
  connect(config: Pick<RTCConfiguration, 'iceServers'>): RTCPeerConnection;
  play(event: RTCTrackEvent, onPlaybackBlocked?: (blocked: boolean) => void): VoiceOutput;
}
