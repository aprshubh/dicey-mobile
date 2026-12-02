import Constants from 'expo-constants';
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { Platform } from 'react-native';

export interface AppInfo {
  version: string;
  buildNumber: string;
  environment: string;
  platform: 'ios' | 'android' | 'web';
  summary: string;
}

export function getAppInfo(): AppInfo {
  const version = nativeApplicationVersion ?? Constants.expoConfig?.version ?? '1.0.0';
  const buildNumber = Platform.OS === 'web' ? 'web' : (nativeBuildVersion ?? 'unknown');
  const environment = process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? 'development' : 'production');
  const platform: 'ios' | 'android' | 'web' =
    Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
  const envSuffix = environment !== 'production' ? ` (${environment})` : '';
  const summary = `v${version} (${buildNumber})${envSuffix}`;
  return { version, buildNumber, environment, platform, summary };
}
