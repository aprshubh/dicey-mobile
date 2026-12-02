import assert from 'node:assert/strict';
import test from 'node:test';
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
