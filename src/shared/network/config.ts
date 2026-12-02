export const origin = new URL(process.env.EXPO_PUBLIC_API_URL || 'https://www.dicey.in').origin;
export const socketOrigin = new URL(process.env.EXPO_PUBLIC_WS_URL || origin.replace(/^http/, 'ws'))
  .origin;
if (!__DEV__ && (!origin.startsWith('https://') || !socketOrigin.startsWith('wss://'))) {
  throw new Error('Release builds require HTTPS and WSS.');
}
