import { fetch } from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { origin } from './config';
import { createTransport, type Tokens } from './transport';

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
export const request = createTransport(
  origin + '/api/v1',
  fetch,
  vault,
  () => sessionEvents.forEach((fn) => fn()),
  { cookieSession: Platform.OS === 'web' },
);
