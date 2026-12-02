import type { VoiceRuntime } from './voice-runtime';

export const voiceRuntime: VoiceRuntime | null =
  typeof RTCPeerConnection === 'undefined' || typeof navigator === 'undefined' ||
  !navigator.mediaDevices?.getUserMedia ? null : {
    captureMic: () => navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    }),
    releaseMic: (stream) => stream.getTracks().forEach((track) => track.stop()),
    connect: (config) => new RTCPeerConnection(config),
    play(event) {
      const audio = new Audio();
      audio.autoplay = true;
      audio.setAttribute('playsinline', '');
      audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      return {
        setVolume(volume) {
          audio.volume = volume;
          audio.muted = volume === 0;
        },
        resume: () => { void audio.play().catch(() => undefined); },
        close() {
          audio.pause();
          audio.srcObject = null;
        },
      };
    },
  };
