import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exampleEvaluation as sample,
  parseEvaluation,
  compareEvaluations,
} from '../lib/evaluation-import.mjs';
test('imports only the assigned synthetic patient and rejects duplicates', () => {
  assert.equal(
    parseEvaluation(JSON.stringify(sample)).patientId,
    'demo-jordan',
  );
  for (const change of [
    { patientId: 'another-patient' },
    { synthetic: false },
    { schemaVersion: 2 },
  ])
    assert.throws(() =>
      parseEvaluation(JSON.stringify({ ...sample, ...change })),
    );
  assert.throws(() =>
    parseEvaluation(JSON.stringify(sample), [sample.evaluationId]),
  );
});
test('invalid measurements and missing provenance cannot enter the baseline', () => {
  for (const change of [
    { source: '' },
    { evaluatedAt: 'yesterday' },
    { measurements: [] },
    { measurements: [{ ...sample.measurements[0], value: '12' }] },
    { measurements: [{ ...sample.measurements[0], unit: 'pixels' }] },
  ])
    assert.throws(() =>
      parseEvaluation(JSON.stringify({ ...sample, ...change })),
    );
});
test('comparison rejects mismatched protocols, earlier dates and low quality', () => {
  const followup = {
    ...sample,
    evaluatedAt: '2026-09-11T14:00:00Z',
    measurements: [{ ...sample.measurements[0], value: 11.2 }],
  };
  assert.equal(compareEvaluations(sample, followup).changes[0].delta, -1.2);
  assert.equal(
    compareEvaluations(sample, { ...followup, protocolVersion: 'other' })
      .comparable,
    false,
  );
  assert.equal(compareEvaluations(sample, sample).comparable, false);
  assert.equal(
    compareEvaluations(sample, {
      ...followup,
      measurements: [{ ...followup.measurements[0], quality: 'low-quality' }],
    }).changes[0].delta,
    null,
  );
});
