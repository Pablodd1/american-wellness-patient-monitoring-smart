import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDeviceObservation,
  syntheticDeviceReadings,
} from '../lib/device-observations.mjs';

test('normalizes synthetic automatic blood pressure with LOINC and UCUM provenance', () => {
  const result = normalizeDeviceObservation(syntheticDeviceReadings[0]);
  assert.equal(result.loincPanel, '85354-9');
  assert.deepEqual(
    result.values.map((value) => [value.name, value.loinc, value.unit]),
    [
      ['systolic', '8480-6', 'mm[Hg]'],
      ['diastolic', '8462-4', 'mm[Hg]'],
      ['pulse', '8867-4', '/min'],
    ],
  );
  assert.equal(result.reviewState, 'unreviewed');
  assert.deepEqual(result.subject, {
    organizationId: 'demo-clinic',
    patientId: 'demo-jordan',
  });
  assert.equal(result.sourceTimezone, 'America/New_York');
  assert.equal(result.sourceObservedAt, '2026-09-11T13:00:00-04:00');
});

test('normalizes synthetic weight without inventing a UDI', () => {
  const result = normalizeDeviceObservation(syntheticDeviceReadings[1]);
  assert.equal(result.loincPanel, '29463-7');
  assert.equal(result.device.udi, null);
  assert.equal(result.values[0].unit, '[lb_av]');
});

test('rejects manual readings, wrong units, missing provenance, and invalid transmission data', () => {
  const base = syntheticDeviceReadings[0];
  const invalid = [
    { ...base, sourceType: 'manual-entry' },
    {
      ...base,
      values: base.values.map((value) =>
        value.name === 'systolic' ? { ...value, unit: 'kPa' } : value,
      ),
    },
    { ...base, deviceId: '' },
    { ...base, organizationId: '' },
    { ...base, patientId: '' },
    { ...base, timezone: 'not-a-timezone' },
    { ...base, payloadHash: 'not-a-sha-256-digest' },
    { ...base, signalPercent: 101 },
    { ...base, receivedAt: '2026-09-11T16:59:00Z' },
  ];
  for (const row of invalid)
    assert.throws(() => normalizeDeviceObservation(row));
});
