export interface TelemetryEvent {
  type: 'error' | 'event';
  name: string;
  timestamp: string;
  userId?: string | null;
  properties?: Record<string, unknown>;
}

export type TelemetrySender = (payload: TelemetryEvent) => void | Promise<void>;

const MAX_BREADCRUMBS = 50;
const breadcrumbs: TelemetryEvent[] = [];
let currentUserId: string | null = null;
let release: { version: string; build: string; platform: string } | undefined;
let customSender: TelemetrySender | null = null;

function resolveEndpoint(): string | null {
  const raw = process.env.EXPO_PUBLIC_TELEMETRY_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function record(entry: TelemetryEvent) {
  entry = { ...entry, properties: { ...release, ...entry.properties } };
  breadcrumbs.push(entry);
  if (breadcrumbs.length > MAX_BREADCRUMBS) {
    breadcrumbs.splice(0, breadcrumbs.length - MAX_BREADCRUMBS);
  }
  if (customSender) {
    try {
      void Promise.resolve(customSender(entry)).catch(() => undefined);
    } catch {
      // Diagnostics must not interrupt the app.
    }
    return;
  }
  const endpoint = resolveEndpoint();
  if (!endpoint || typeof fetch !== 'function') return;
  void fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...entry, userId: undefined }),
  }).catch(() => undefined);
}

export function setTelemetryRelease(version: string, build: string, platform: string) {
  release = { version, build, platform };
}

export function setTelemetryUser(user: { id: string } | null) {
  currentUserId = user?.id ?? null;
}

export function setTelemetrySender(sender: TelemetrySender | null) {
  customSender = sender;
}

export function getTelemetryBreadcrumbs(): readonly TelemetryEvent[] {
  return breadcrumbs;
}

export function clearTelemetryBreadcrumbs() {
  breadcrumbs.length = 0;
}

export function captureException(error: unknown, context?: Record<string, unknown>) {
  const normalized =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { name: 'NonError', message: String(error) };
  record({
    type: 'error',
    name: normalized.name,
    timestamp: new Date().toISOString(),
    userId: currentUserId,
    properties: {
      message: normalized.message,
      ...(normalized.stack ? { stack: normalized.stack } : {}),
      ...context,
    },
  });
}

export function trackEvent(name: string, properties?: Record<string, unknown>) {
  record({
    type: 'event',
    name,
    timestamp: new Date().toISOString(),
    userId: currentUserId,
    properties,
  });
}
