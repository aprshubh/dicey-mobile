import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import type { VoiceRuntime } from './voice-runtime';

function loadWebRTC(): typeof import('react-native-webrtc') | null {
  if (!NativeModules.WebRTCModule) return null;
  // Older native builds can still open rooms and use text chat.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-webrtc');
}

async function ensureMicPermission(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission)) return;
  const granted = await PermissionsAndroid.request(permission, {
    title: 'Microphone access for voice chat',
    message:
      'Dicey only uses your microphone while you unmute in an online room. Audio is never recorded or stored.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
    const error = new Error(
      'Microphone permission denied. Enable it in Android Settings to use voice chat.',
    );
    error.name = 'PermissionDeniedError';
    throw error;
  }
}

const rtc = loadWebRTC();
export const voiceRuntime: VoiceRuntime | null = rtc && {
  captureMic: async () => {
    await ensureMicPermission();
    return (await rtc.mediaDevices.getUserMedia({ audio: true, video: false })) as unknown as MediaStream;
  },
  releaseMic(stream) {
    const native = stream as unknown as import('react-native-webrtc').MediaStream;
    native.getTracks().forEach((track) => track.stop());
    native.release();
  },
  connect: (config) =>
    new rtc.RTCPeerConnection(config) as unknown as RTCPeerConnection,
  play(event) {
    const track = event.track as unknown as import('react-native-webrtc').MediaStreamTrack;
    return {
      setVolume: (volume) => track._setVolume(volume),
      resume() {},
      close: () => track._setVolume(0),
    };
  },
};
