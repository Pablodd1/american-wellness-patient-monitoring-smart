import test from 'node:test';
import assert from 'node:assert/strict';
import { retrieve, patientEvidence, knowledge, evaluateFixture, evaluateCheckInFixture, reminderAllowed, canStart } from '../lib/demo-engine.mjs';

const scope = { corpus: 'patient', organizationId: 'demo-office', patientId: 'demo-jordan', tags: ['coordination'], now: '2026-09-10' };
test('retrieval excludes another patient and another organization before ranking', () => {
  const docs = [...patientEvidence, { ...patientEvidence[0], id: 'other-patient', patientId: 'other' }, { ...patientEvidence[0], id: 'other-office', organizationId: 'other' }];
  assert.deepEqual(retrieve(docs, scope).map(d => d.id).sort(), ['baseline-je-1', 'plan-je-1']);
});
test('expired and unapproved documents are excluded', () => {
  assert.equal(retrieve([{ ...patientEvidence[0], expires: '2026-01-01' }, { ...patientEvidence[0], approved: false }], scope).length, 0);
});
test('knowledge and patient corpora cannot leak into each other', () => {
  assert.equal(retrieve(knowledge, scope).length, 0);
  assert.equal(retrieve(patientEvidence, { ...scope, corpus: 'knowledge' }).length, 0);
});
test('no matching evidence gives no retrieval rather than a fabricated match', () => {
  assert.deepEqual(retrieve(patientEvidence, { ...scope, tags: ['unrelated'] }), []);
});
test('review agreement only reaches review state, never approved', () => {
  assert.equal(evaluateFixture({ quality: true, reps: 8, citations: ['plan-je-1'] }).status, 'review');
});
test('disagreement, failed quality, zero repetitions and missing sources each hold review', () => {
  for (const overrides of [{ disagree: true }, { quality: false }, { reps: 0 }, { citations: [] }])
    assert.equal(evaluateFixture({ quality: true, reps: 8, citations: ['plan-je-1'], ...overrides }).status, 'held');
});
test('two-pass check-in review never approves evidence and preserves safety holds', () => {
  const routine = evaluateCheckInFixture({
    safetyHold: false,
    actor: 'Patient',
    symptom: 'About the same',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
  });
  assert.equal(routine.comparator.status, 'review');
  assert.equal(routine.comparator.agreement, true);
  assert.equal('approved' in routine.comparator, false);
  const held = evaluateCheckInFixture({
    safetyHold: true,
    actor: 'Caregiver',
    symptom: 'Something feels worse',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
  });
  assert.equal(held.comparator.status, 'held');
});
test('two-pass check-in review holds disagreement and incomplete device provenance', () => {
  const base = {
    safetyHold: false,
    actor: 'Patient',
    symptom: 'About the same',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
  };
  assert.equal(
    evaluateCheckInFixture({ ...base, forceDisagreement: true }).comparator.status,
    'held',
  );
  assert.equal(
    evaluateCheckInFixture({ ...base, handEvidence: { source: 'Live local camera' } })
      .comparator.status,
    'held',
  );
});
test('opt-out overrides consent for every reminder channel', () => {
  for (const channel of ['SMS', 'Email']) assert.equal(reminderAllowed({ channel, consent: true, optedOut: true }), false);
});
test('reminders require consent and a supported channel', () => {
  assert.equal(reminderAllowed({ channel: 'SMS', consent: false, optedOut: false }), false);
  assert.equal(reminderAllowed({ channel: '911', consent: true, optedOut: false }), false);
  assert.equal(reminderAllowed({ channel: 'Email', consent: true, optedOut: false }), true);
});
test('safety pause cannot be overridden by acquisition readiness', () => {
  assert.equal(canStart({ caregiver: true, framing: true, consent: true, paused: true }), false);
  for (const key of ['caregiver', 'framing', 'consent']) assert.equal(canStart({ caregiver: true, framing: true, consent: true, paused: false, [key]: false }), false);
});
