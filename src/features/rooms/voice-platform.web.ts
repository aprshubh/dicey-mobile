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
    play(event, onPlaybackBlocked) {
      const audio = new Audio();
      audio.autoplay = true;
      audio.setAttribute('playsinline', '');
      audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      const attemptPlay = () => {
        void audio
          .play()
          .then(() => {
            onPlaybackBlocked?.(false);
          })
          .catch(() => {
            if (!audio.muted) {
              onPlaybackBlocked?.(true);
            }
          });
      };
      attemptPlay();
      return {
        setVolume(volume) {
          audio.volume = volume;
          audio.muted = volume === 0;
          if (audio.muted) onPlaybackBlocked?.(false);
        },
        resume: () => {
          attemptPlay();
        },
        close() {
          onPlaybackBlocked?.(false);
          audio.pause();
          audio.srcObject = null;
        },
      };
    },
  };
