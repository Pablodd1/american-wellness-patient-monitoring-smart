/** @typedef {{ name: string, value: number, unit: string, method: string, quality: string }} Measurement */
/** @typedef {{ schemaVersion: number, synthetic: boolean, evaluationId: string, patientId: string, evaluatedAt: string, source: string, profile: string, protocolVersion: string, setup: string, measurements: Measurement[] }} Evaluation */
export const exampleEvaluation = {
  schemaVersion: 1,
  synthetic: true,
  evaluationId: 'eval-jordan-baseline-001',
  patientId: 'demo-jordan',
  evaluatedAt: '2026-09-10T14:00:00Z',
  source: 'Synthetic clinic evaluation',
  profile: 'ataxia',
  protocolVersion: 'seated-hand-v1',
  setup: 'Seated; caregiver present; same hand and camera position',
  measurements: [
    {
      name: 'Task duration',
      value: 12.4,
      unit: 'seconds',
      method: 'Clinician timed',
      quality: 'accepted',
    },
  ],
};

/** @param {string} text @param {string[]} existingIds @returns {Evaluation} */
export function parseEvaluation(text, existingIds = []) {
  if (typeof text !== 'string' || text.length > 100000)
    throw new Error('Use a JSON evaluation smaller than 100 KB.');
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error(
      'The file is not valid JSON. Download the sample format first.',
    );
  }
  if (!input || input.schemaVersion !== 1 || input.synthetic !== true)
    throw new Error(
      'This demo accepts schema version 1 and synthetic data only.',
    );
  if (input.patientId !== 'demo-jordan')
    throw new Error(
      'Patient mismatch. This workspace is assigned to demo-jordan.',
    );
  const required = ['evaluationId', 'source', 'protocolVersion', 'setup'];
  for (const field of required)
    if (
      typeof input[field] !== 'string' ||
      !input[field].trim() ||
      input[field].length > 300
    )
      throw new Error(`Missing or invalid ${field}.`);
  if (existingIds.includes(input.evaluationId))
    throw new Error(
      'Duplicate evaluation ID. The existing record was preserved.',
    );
  if (!['ataxia', 'mobility', 'cognition'].includes(input.profile))
    throw new Error('Unsupported care profile.');
  if (
    typeof input.evaluatedAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(input.evaluatedAt) ||
    !Number.isFinite(Date.parse(input.evaluatedAt)) ||
    Date.parse(input.evaluatedAt) > Date.now()
  )
    throw new Error(
      'Provide a valid evaluation timestamp with timezone, not in the future.',
    );
  if (
    !Array.isArray(input.measurements) ||
    !input.measurements.length ||
    input.measurements.length > 30
  )
    throw new Error('Provide between 1 and 30 measurements.');
  const seen = new Set();
  const measurements = input.measurements.map((m) => {
    if (
      !m ||
      typeof m.name !== 'string' ||
      !m.name.trim() ||
      m.name.length > 100 ||
      typeof m.value !== 'number' ||
      !Number.isFinite(m.value) ||
      m.value < 0 ||
      !['seconds', 'repetitions', 'degrees', 'score'].includes(m.unit) ||
      typeof m.method !== 'string' ||
      !m.method.trim() ||
      m.method.length > 200 ||
      !['accepted', 'low-quality'].includes(m.quality)
    )
      throw new Error(
        'Each measurement needs a name, nonnegative numeric value, supported unit, method and quality.',
      );
    if (seen.has(m.name)) throw new Error('Duplicate measurement name.');
    seen.add(m.name);
    return {
      name: m.name,
      value: m.value,
      unit: m.unit,
      method: m.method,
      quality: m.quality,
    };
  });
  return {
    schemaVersion: 1,
    synthetic: true,
    evaluationId: input.evaluationId,
    patientId: input.patientId,
    evaluatedAt: input.evaluatedAt,
    source: input.source,
    profile: input.profile,
    protocolVersion: input.protocolVersion,
    setup: input.setup,
    measurements,
  };
}

/** @param {Evaluation} baseline @param {Evaluation} followup */
export function compareEvaluations(baseline, followup) {
  if (
    baseline.patientId !== followup.patientId ||
    baseline.profile !== followup.profile ||
    baseline.protocolVersion !== followup.protocolVersion ||
    baseline.setup !== followup.setup
  )
    return {
      comparable: false,
      reason: 'Patient, profile, protocol version or test setup differs.',
      changes: [],
    };
  if (Date.parse(followup.evaluatedAt) <= Date.parse(baseline.evaluatedAt))
    return {
      comparable: false,
      reason: 'Follow-up must occur after the baseline.',
      changes: [],
    };
  const changes = followup.measurements.map((m) => {
    const prior = baseline.measurements.find(
      (b) => b.name === m.name && b.unit === m.unit && b.method === m.method,
    );
    const usable =
      !!prior && prior.quality === 'accepted' && m.quality === 'accepted';
    return {
      name: m.name,
      unit: m.unit,
      baseline: prior?.value ?? null,
      followup: m.value,
      delta: usable ? Math.round((m.value - prior.value) * 1000) / 1000 : null,
      reason: usable
        ? 'Numeric change only; clinical meaning requires review.'
        : 'Missing compatible baseline or acquisition quality failed.',
    };
  });
  return {
    comparable: changes.some((m) => m.delta !== null),
    reason: 'Compare only matching methods, units and accepted quality.',
    changes,
  };
}
