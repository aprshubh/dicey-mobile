import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getLegalLinks } from '../src/shared/app-config/legal';
import { useStatusGate } from '../src/shared/app-config/status-gate-store';
import {
  compareSemver,
  evaluateAppStatus,
  parseSemver,
} from '../src/shared/app-config/version-gate';
import {
  captureException,
  clearTelemetryBreadcrumbs,
  getTelemetryBreadcrumbs,
  setTelemetrySender,
  setTelemetryUser,
  trackEvent,
  type TelemetryEvent,
} from '../src/shared/observability/telemetry';

test('Semver parsing and comparison handles standard versions, prefixes, and invalid input', () => {
  assert.deepEqual(parseSemver('1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseSemver('v2.4'), [2, 4, 0]);
  assert.deepEqual(parseSemver('1.5.0-beta.1'), [1, 5, 0]);
  assert.equal(parseSemver('invalid'), null);

  assert.equal(compareSemver('1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('1.0.0', '1.0.1'), -1);
  assert.equal(compareSemver('1.2.0', '1.1.9'), 1);
  assert.equal(compareSemver('2.0.0', '1.9.9'), 1);
});

test('App status evaluation prioritizes maintenance, then force-update, then soft-update', () => {
  assert.deepEqual(evaluateAppStatus('1.0.0', null), { kind: 'ok' });

  const maintenance = evaluateAppStatus('1.0.0', {
    maintenance: true,
    maintenanceMessage: 'Server upgrade in progress',
    minVersion: '2.0.0',
  });
  assert.deepEqual(maintenance, {
    kind: 'maintenance',
    message: 'Server upgrade in progress',
  });

  const forceUpdate = evaluateAppStatus(
    '1.0.0',
    {
      minVersion: '1.1.0',
      latestVersion: '1.2.0',
      storeUrl: {
        android: 'https://play.google.com/store/apps/details?id=in.dicey.arcade',
        ios: 'https://apps.apple.com/app/dicey',
      },
    },
    'ios',
  );
  assert.deepEqual(forceUpdate, {
    kind: 'force-update',
    minVersion: '1.1.0',
    storeUrl: 'https://apps.apple.com/app/dicey',
  });

  const softUpdate = evaluateAppStatus(
    '1.1.0',
    {
      minVersion: '1.1.0',
      latestVersion: '1.2.0',
      storeUrl: { android: 'https://play.google.com/store/apps/details?id=in.dicey.arcade' },
    },
    'android',
  );
  assert.deepEqual(softUpdate, {
    kind: 'soft-update',
    latestVersion: '1.2.0',
    storeUrl: 'https://play.google.com/store/apps/details?id=in.dicey.arcade',
  });

  assert.deepEqual(evaluateAppStatus('1.2.0', { minVersion: '1.1.0', latestVersion: '1.2.0' }), {
    kind: 'ok',
  });
});

test('Telemetry captures errors and events with user context, bounded breadcrumbs, and safe dispatch', () => {
  clearTelemetryBreadcrumbs();
  const sent: TelemetryEvent[] = [];
  setTelemetrySender((payload) => {
    sent.push(payload);
    return Promise.reject(new Error('transport offline'));
  });

  try {
    setTelemetryUser({ id: 'user-42' });
    captureException(new Error('Board render failed'), { boundary: 'RootLayout' });
    setTelemetryUser(null);
    trackEvent('match_completed', { mode: 'offline' });

    assert.equal(sent.length, 2);
    assert.equal(sent[0].type, 'error');
    assert.equal(sent[0].userId, 'user-42');
    assert.equal(sent[0].properties?.message, 'Board render failed');
    assert.equal(sent[0].properties?.boundary, 'RootLayout');

    assert.equal(sent[1].type, 'event');
    assert.equal(sent[1].name, 'match_completed');
    assert.equal(sent[1].userId, null);

    for (let i = 0; i < 60; i++) {
      trackEvent(`evt_${i}`);
    }
    assert.equal(getTelemetryBreadcrumbs().length, 50);
    assert.equal(getTelemetryBreadcrumbs().at(-1)?.name, 'evt_59');
  } finally {
    setTelemetrySender(null);
    setTelemetryUser(null);
    clearTelemetryBreadcrumbs();
  }
});

test('Legal links default to HTTPS dicey.in URLs and reject insecure overrides', () => {
  const defaults = getLegalLinks({});
  assert.equal(defaults.privacyUrl, 'https://www.dicey.in/privacy');
  assert.equal(defaults.termsUrl, 'https://www.dicey.in/terms');
  assert.equal(defaults.deleteAccountUrl, 'https://www.dicey.in/delete-account');
  assert.equal(defaults.supportUrl, 'mailto:support@dicey.in');

  const sanitized = getLegalLinks({
    EXPO_PUBLIC_PRIVACY_URL: 'http://insecure.example/privacy',
    EXPO_PUBLIC_TERMS_URL: 'https://legal.dicey.in/terms',
    EXPO_PUBLIC_SUPPORT_URL: 'https://www.dicey.in/support',
  });
  assert.equal(sanitized.privacyUrl, 'https://www.dicey.in/privacy');
  assert.equal(sanitized.termsUrl, 'https://legal.dicey.in/terms');
  assert.equal(sanitized.supportUrl, 'https://www.dicey.in/support');
});

test('Play Store Android manifest and EAS production profile meet store baseline', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const appJson = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  const easJson = JSON.parse(fs.readFileSync(path.join(root, 'eas.json'), 'utf8'));

  assert.equal(appJson.expo.android.package, 'in.dicey.arcade');
  assert.equal(typeof appJson.expo.android.versionCode, 'number');
  assert.equal(appJson.expo.android.edgeToEdgeEnabled, true);
  assert.ok(appJson.expo.android.blockedPermissions.includes('android.permission.CAMERA'));
  assert.ok(appJson.expo.android.blockedPermissions.includes('com.google.android.gms.permission.AD_ID'));

  assert.equal(easJson.build.production.android.buildType, 'app-bundle');
  assert.equal(easJson.build.production.autoIncrement, true);
  assert.ok(easJson.build.production.env.EXPO_PUBLIC_PRIVACY_URL.startsWith('https://'));
  assert.ok(easJson.build.production.env.EXPO_PUBLIC_TERMS_URL.startsWith('https://'));
  assert.ok(easJson.build.production.env.EXPO_PUBLIC_DELETE_ACCOUNT_URL.startsWith('https://'));
});

test('Status gate store blocks online features during maintenance or force-update and clears on ok', () => {
  try {
    useStatusGate.getState().setDecision({ kind: 'maintenance', message: 'Scheduled upgrade' });
    assert.equal(useStatusGate.getState().onlineBlocked, true);
    assert.equal(useStatusGate.getState().blockReason, 'Scheduled upgrade');

    useStatusGate.getState().setDecision({ kind: 'force-update', minVersion: '2.0.0' });
    assert.equal(useStatusGate.getState().onlineBlocked, true);
    assert.match(useStatusGate.getState().blockReason, /2\.0\.0/);

    useStatusGate.getState().setDecision({ kind: 'ok' });
    assert.equal(useStatusGate.getState().onlineBlocked, false);
    assert.equal(useStatusGate.getState().blockReason, '');
  } finally {
    useStatusGate.getState().setDecision({ kind: 'ok' });
  }
});
