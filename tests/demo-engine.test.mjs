import test from 'node:test';
import assert from 'node:assert/strict';
import {
  retrieve,
  patientEvidence,
  knowledge,
  evaluateFixture,
  evaluateCheckInFixture,
  reminderAllowed,
  canStart,
} from '../lib/demo-engine.mjs';

const scope = {
  corpus: 'patient',
  organizationId: 'demo-office',
  patientId: 'demo-jordan',
  tags: ['coordination'],
  now: '2026-09-10',
};

const usableFaceEvidence = {
  source: 'Live local camera',
  mode: 'face',
  protocol: 'face-framing-v1',
  algorithm: 'visual-framing-quality-v1',
  model: 'face_landmarker.task',
  sha256: 'a'.repeat(64),
  cameraLabel: 'Synthetic fixed camera label',
  startedAt: '2026-09-11T17:00:00.000Z',
  endedAt: '2026-09-11T17:00:10.000Z',
  endReason: 'Observation finished (sample limit)',
  summary: {
    attempted: 10,
    usable: 8,
    coveragePercent: 80,
  },
};
const usableVisionReadiness = {
  schemaVersion: 'device-vision-readiness-v1',
  recommendation: { id: 'local-landmarks-standard-v1' },
  capabilities: { checkedAt: '2026-09-11T16:59:00.000Z' },
  engines: [{ ok: true }, { ok: true }, { ok: true }],
};
test('retrieval excludes another patient and another organization before ranking', () => {
  const docs = [
    ...patientEvidence,
    { ...patientEvidence[0], id: 'other-patient', patientId: 'other' },
    { ...patientEvidence[0], id: 'other-office', organizationId: 'other' },
  ];
  assert.deepEqual(
    retrieve(docs, scope)
      .map((d) => d.id)
      .sort(),
    ['baseline-je-1', 'plan-je-1'],
  );
});
test('expired and unapproved documents are excluded', () => {
  assert.equal(
    retrieve(
      [
        { ...patientEvidence[0], expires: '2026-01-01' },
        { ...patientEvidence[0], approved: false },
      ],
      scope,
    ).length,
    0,
  );
});
test('knowledge and patient corpora cannot leak into each other', () => {
  assert.equal(retrieve(knowledge, scope).length, 0);
  assert.equal(
    retrieve(patientEvidence, { ...scope, corpus: 'knowledge' }).length,
    0,
  );
});
test('no matching evidence gives no retrieval rather than a fabricated match', () => {
  assert.deepEqual(
    retrieve(patientEvidence, { ...scope, tags: ['unrelated'] }),
    [],
  );
});
test('review agreement only reaches review state, never approved', () => {
  assert.equal(
    evaluateFixture({ quality: true, reps: 8, citations: ['plan-je-1'] })
      .status,
    'review',
  );
});
test('disagreement, failed quality, zero repetitions and missing sources each hold review', () => {
  for (const overrides of [
    { disagree: true },
    { quality: false },
    { reps: 0 },
    { citations: [] },
  ])
    assert.equal(
      evaluateFixture({
        quality: true,
        reps: 8,
        citations: ['plan-je-1'],
        ...overrides,
      }).status,
      'held',
    );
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
test('two-pass check-in review holds disagreement and incomplete camera provenance', () => {
  const base = {
    safetyHold: false,
    actor: 'Patient',
    symptom: 'About the same',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
  };
  assert.equal(
    evaluateCheckInFixture({ ...base, forceDisagreement: true }).comparator
      .status,
    'held',
  );
  assert.equal(
    evaluateCheckInFixture({
      ...base,
      handEvidence: { source: 'Live local camera' },
    }).comparator.status,
    'held',
  );
  assert.equal(
    evaluateCheckInFixture({
      ...base,
      visualEvidence: [
        { source: 'Live local camera', protocol: 'face-framing-v1' },
      ],
    }).comparator.status,
    'held',
  );
  const { cameraLabel: _cameraLabel, ...withoutCameraIdentity } =
    usableFaceEvidence;
  assert.equal(
    evaluateCheckInFixture({
      ...base,
      visualEvidence: [withoutCameraIdentity],
    }).comparator.status,
    'held',
  );
});
test('two-pass check-in review preserves modality and holds unusable acquisition evidence', () => {
  const base = {
    safetyHold: false,
    actor: 'Patient',
    symptom: 'About the same',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
  };
  const usable = evaluateCheckInFixture({
    ...base,
    visualEvidence: [usableFaceEvidence],
    visionReadiness: usableVisionReadiness,
  });
  assert.equal(usable.comparator.status, 'review');
  assert.equal(usable.comparator.acquisitionUsable, true);
  assert.match(usable.agentA.summary, /face acquisition evidence/);
  assert.doesNotMatch(usable.agentA.summary, /hand evidence/);

  for (const summary of [
    { attempted: 0, usable: 0, coveragePercent: null },
    { attempted: 10, usable: 0, coveragePercent: 0 },
    { attempted: 10, usable: 2, coveragePercent: 20 },
  ]) {
    const result = evaluateCheckInFixture({
      ...base,
      visualEvidence: [{ ...usableFaceEvidence, summary }],
      visionReadiness: usableVisionReadiness,
    });
    assert.equal(result.comparator.status, 'held');
    assert.equal(result.comparator.acquisitionUsable, false);
  }
});
test('camera evidence requires a passed patient-device readiness record', () => {
  const input = {
    safetyHold: false,
    actor: 'Patient',
    symptom: 'About the same',
    profile: 'ataxia',
    protocol: 'ataxia-v1',
    visualEvidence: [usableFaceEvidence],
  };
  const missing = evaluateCheckInFixture(input);
  assert.equal(missing.comparator.status, 'held');
  assert.equal(missing.comparator.readinessComplete, false);
  const failed = evaluateCheckInFixture({
    ...input,
    visionReadiness: {
      ...usableVisionReadiness,
      recommendation: { id: 'manual-check-in-v1' },
    },
  });
  assert.equal(failed.comparator.status, 'held');
  const passed = evaluateCheckInFixture({
    ...input,
    visionReadiness: usableVisionReadiness,
  });
  assert.equal(passed.comparator.status, 'review');
});
test('opt-out overrides consent for every reminder channel', () => {
  for (const channel of ['SMS', 'Email'])
    assert.equal(
      reminderAllowed({ channel, consent: true, optedOut: true }),
      false,
    );
});
test('reminders require consent and a supported channel', () => {
  assert.equal(
    reminderAllowed({ channel: 'SMS', consent: false, optedOut: false }),
    false,
  );
  assert.equal(
    reminderAllowed({ channel: '911', consent: true, optedOut: false }),
    false,
  );
  assert.equal(
    reminderAllowed({ channel: 'Email', consent: true, optedOut: false }),
    true,
  );
});
test('safety pause cannot be overridden by acquisition readiness', () => {
  assert.equal(
    canStart({ caregiver: true, framing: true, consent: true, paused: true }),
    false,
  );
  for (const key of ['caregiver', 'framing', 'consent'])
    assert.equal(
      canStart({
        caregiver: true,
        framing: true,
        consent: true,
        paused: false,
        [key]: false,
      }),
      false,
    );
});
