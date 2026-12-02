export interface Tokens {
  accessToken: string;
  refreshToken: string;
}
export interface TokenVault {
  read(): Promise<Tokens | null>;
  write(tokens: Tokens | null): Promise<void>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string,
  ) {
    super(message);
  }
}

interface Envelope {
  data?: Partial<Tokens>;
  message?: string;
  code?: string;
  errors?: { message?: string }[];
}

interface Reply {
  status: number;
  ok: boolean;
  headers: { get(name: string): string | null; getSetCookie?(): string[] };
  json(): Promise<unknown>;
}
type Send = (
  url: string,
  options: {
    method: string;
    headers: Record<string, string>;
    body?: string;
    credentials: 'omit' | 'include';
    redirect: 'error';
    signal: AbortSignal;
  },
) => Promise<Reply>;
const publicPaths = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/username-available',
  '/auth/reset-password',
  '/auth/resend-verification',
  '/auth/verify-email',
  '/auth/forgot-password',
  '/auth/logout',
  '/auth/refresh-token',
]);

function readTokens(data: Envelope, cookies: string | null): Tokens | null {
  // Native fetch exposes the Set-Cookie headers returned by the existing web backend.
  const cookie = (key: string) =>
    cookies?.match(new RegExp('(?:^|,\\s*)' + key + '=([^;,]+)'))?.[1];
  const accessToken = data.data?.accessToken ?? cookie('accessToken');
  const refreshToken = data.data?.refreshToken ?? cookie('refreshToken');
  return accessToken && refreshToken ? { accessToken, refreshToken } : null;
}

export function createTransport(
  base: string,
  send: Send,
  vault: TokenVault,
  onExpired: () => void,
  { cookieSession = false }: { cookieSession?: boolean } = {},
) {
  let refreshing: Promise<void> | null = null;
  let generation = 0;
  let refreshVersion = 0;
  const execute = async (path: string, method: string, body?: string, tokens?: Tokens | null) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (!cookieSession) headers['X-Client-Type'] = 'mobile';
      if (tokens) headers.Authorization = 'Bearer ' + tokens.accessToken;
      const reply = await send(base + path, {
        method,
        body,
        headers,
        credentials: cookieSession ? 'include' : 'omit',
        redirect: 'error',
        signal: controller.signal,
      });
      const json = (await reply.json().catch(() => null)) as Envelope | null;
      if (!reply.ok || !json)
        throw new ApiError(
          json?.errors?.[0]?.message ||
            json?.message ||
            'Server request failed (' + reply.status + ')',
          reply.status,
          json?.code,
        );
      const cookies = cookieSession ? null : reply.headers.getSetCookie?.().join(', ') || reply.headers.get('set-cookie');
      return { json, cookies };
    } finally {
      clearTimeout(timer);
    }
  };

  return async function request<T>(
    path: string,
    options: { method?: string; body?: string } = {},
  ): Promise<T> {
    const tokens = cookieSession ? null : await vault.read();
    const method = options.method ?? 'GET';
    if (path === '/auth/logout') {
      generation++;
      try {
        return (
          await execute(
            path,
            method,
            JSON.stringify({ refreshToken: tokens?.refreshToken }),
            tokens,
          )
        ).json as T;
      } finally {
        if (!cookieSession) await vault.write(null);
      }
    }
    if (path === '/auth/login') {
      const result = await execute(path, method, options.body);
      if (cookieSession) {
        generation++;
        return result.json as T;
      }
      const pair = readTokens(result.json, result.cookies);
      if (!pair) throw new Error('Server did not return a mobile session.');
      generation++;
      await vault.write(pair);
      return result.json as T;
    }
    const version = generation;
    const lastRefresh = refreshVersion;
    async function protectedRequest(pair: Tokens | null) {
      const result = await execute(path, method, options.body, pair);
      if (path === '/auth/delete-account/confirm' && version === generation) {
        generation++;
        try {
          if (!cookieSession) await vault.write(null);
        } finally {
          onExpired();
        }
      }
      if (!cookieSession && path === '/auth/change-password' && version === generation) {
        const rotated = readTokens(result.json, result.cookies);
        if (rotated) {
          generation++;
          await vault.write(rotated);
        }
      }
      return result.json as T;
    }
    try {
      return await protectedRequest(tokens);
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.statusCode !== 401 ||
        (!tokens && !cookieSession) ||
        publicPaths.has(path.split('?')[0]) ||
        version !== generation
      )
        throw error;
      const current = cookieSession ? null : await vault.read();
      if (cookieSession ? lastRefresh === refreshVersion : current?.accessToken === tokens?.accessToken) {
        refreshing ??= (async () => {
          const result = await execute(
            '/auth/refresh-token',
            'POST',
            JSON.stringify({ refreshToken: tokens?.refreshToken }),
          );
          if (cookieSession) {
            if (version === generation) refreshVersion++;
            return;
          }
          const pair = readTokens(result.json, result.cookies);
          if (!pair) throw new Error('Server did not renew the session.');
          if (version === generation) await vault.write(pair);
        })()
          .catch(async (failure) => {
            if (
              failure instanceof ApiError &&
              failure.statusCode === 401 &&
              version === generation
            ) {
              generation++;
              if (!cookieSession) await vault.write(null);
              onExpired();
            }
            throw failure;
          })
          .finally(() => {
            refreshing = null;
          });
        await refreshing;
      }
      if (version !== generation) throw error;
      return protectedRequest(cookieSession ? null : await vault.read());
    }
  };
}
