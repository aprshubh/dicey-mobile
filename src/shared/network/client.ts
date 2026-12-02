import { fetch } from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { origin } from './config';
import { ApiError, createTransport, type Tokens } from './transport';
import { useStatusGate } from '../app-config/status-gate-store';

const key = 'dicey.tokens.' + origin.replace(/[^a-zA-Z0-9.-]/g, '_');
export const vault = {
  async read(): Promise<Tokens | null> {
    const value = await SecureStore.getItemAsync(key);
    return value ? JSON.parse(value) : null;
  },
  async write(tokens: Tokens | null) {
    if (tokens) await SecureStore.setItemAsync(key, JSON.stringify(tokens));
    else await SecureStore.deleteItemAsync(key);
  },
};
export const sessionEvents = new Set<() => void>();
const baseRequest = createTransport(
  origin + '/api/v1',
  fetch,
  vault,
  () => sessionEvents.forEach((fn) => fn()),
  { cookieSession: Platform.OS === 'web' },
);
export const request: typeof baseRequest = (path, init) => {
  const { onlineBlocked, blockReason } = useStatusGate.getState();
  if (onlineBlocked && path !== '/auth/logout') {
    return Promise.reject(
      new ApiError(blockReason || 'Online features are temporarily unavailable.', 503, 'ONLINE_SUSPENDED'),
    );
  }
  return baseRequest(path, init);
};
