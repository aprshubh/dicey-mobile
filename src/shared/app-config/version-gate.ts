export interface RemoteAppStatus {
  minVersion?: string;
  latestVersion?: string;
  maintenance?: boolean;
  maintenanceMessage?: string;
  storeUrl?: {
    ios?: string;
    android?: string;
    web?: string;
  };
}

export type AppGateDecision =
  | { kind: 'ok' }
  | { kind: 'maintenance'; message: string }
  | { kind: 'force-update'; minVersion: string; storeUrl?: string }
  | { kind: 'soft-update'; latestVersion: string; storeUrl?: string };

export function parseSemver(version: string): [number, number, number] | null {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0];
  const match = cleaned.match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? '0')];
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

export function evaluateAppStatus(
  currentVersion: string,
  status: RemoteAppStatus | null,
  platform: 'ios' | 'android' | 'web' = 'android',
): AppGateDecision {
  if (!status) return { kind: 'ok' };
  if (status.maintenance) {
    return {
      kind: 'maintenance',
      message:
        status.maintenanceMessage?.trim() ||
        'Dicey is undergoing scheduled maintenance. Please check back shortly.',
    };
  }
  const storeUrl = status.storeUrl?.[platform];
  if (status.minVersion && compareSemver(currentVersion, status.minVersion) < 0) {
    return { kind: 'force-update', minVersion: status.minVersion, storeUrl };
  }
  if (status.latestVersion && compareSemver(currentVersion, status.latestVersion) < 0) {
    return { kind: 'soft-update', latestVersion: status.latestVersion, storeUrl };
  }
  return { kind: 'ok' };
}
