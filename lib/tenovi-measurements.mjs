// Staged synthetic decoder, not an authenticated webhook or clinical integration.
// Contract: https://docs.tenovi.com/hwi-api/webhooks/measurement-webhooks/
export const TENOVI_ADAPTER_VERSION = 'tenovi-bp-scale-sandbox-v2';
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const utc = (v) =>
  text(v) &&
  /^\d{4}-\d{2}-\d{2}T.*Z$/.test(v) &&
  Number.isFinite(Date.parse(v));
function numeric(v) {
  if (typeof v !== 'string' || !/^\d+(?:\.\d+)?$/.test(v))
    throw new Error('Invalid Tenovi measurement value');
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0)
    throw new Error('Invalid Tenovi measurement value');
  return n;
}
export function decodeTenoviSandbox(payload, assignment, receivedAt) {
  if (assignment?.synthetic !== true)
    throw new Error('Only synthetic Tenovi testing is enabled');
  return normalizeMeasurements(payload, assignment, receivedAt, true);
}
export function normalizeMeasurements(
  payload,
  assignment,
  receivedAt,
  synthetic = false,
) {
  for (const key of [
    'organizationId',
    'patientId',
    'externalPatientId',
    'hwiDeviceId',
  ])
    if (!text(assignment[key]))
      throw new Error('Missing trusted device assignment');
  if (!utc(receivedAt)) throw new Error('Invalid received timestamp');
  const rows = Array.isArray(payload) ? payload : [payload];
  if (!rows.length || rows.length > 100)
    throw new Error('Invalid measurement batch');
  return rows.map((row) => {
    if (
      !row ||
      row.hwi_device_id !== assignment.hwiDeviceId ||
      row.patient_id !== assignment.externalPatientId
    )
      throw new Error('Patient/device assignment mismatch');
    const metrics =
      assignment.kind === 'scale'
        ? ['weight']
        : assignment.kind === 'cuff' || assignment.kind === undefined
          ? ['blood_pressure', 'pulse']
          : [];
    if (!metrics.includes(row.metric))
      throw new Error('Unsupported metric; route separately');
    if (
      !utc(row.timestamp) ||
      !utc(row.created) ||
      typeof row.estimated_timestamp !== 'boolean'
    )
      throw new Error('Invalid source timestamps');
    if (
      !Number.isFinite(row.timezone_offset) ||
      Math.abs(row.timezone_offset) > 14
    )
      throw new Error('Invalid timezone offset');
    const index = row.filter_params?.measurement_index ?? null;
    if (index !== null && (!Number.isInteger(index) || index < 0))
      throw new Error('Invalid measurement index');
    const group = JSON.stringify([
      assignment.organizationId,
      row.hwi_device_id,
      row.timestamp,
      index,
    ]);
    return {
      adapterVersion: TENOVI_ADAPTER_VERSION,
      synthetic,
      vendor: 'Tenovi',
      subject: {
        organizationId: assignment.organizationId,
        patientId: assignment.patientId,
      },
      deviceId: row.hwi_device_id,
      reportedDeviceName: text(row.device_name) ? row.device_name : null,
      metric: row.metric,
      correlationKey: group,
      // Persist with a unique constraint later; key generation alone is not deduplication.
      eventKey: JSON.stringify([
        assignment.organizationId,
        row.hwi_device_id,
        row.timestamp,
        index,
        row.metric,
      ]),
      sourceObservedAt: row.timestamp,
      vendorReceivedAt: row.created,
      receivedAt,
      timezoneOffsetHours: row.timezone_offset,
      estimatedTimestamp: row.estimated_timestamp,
      values:
        row.metric === 'blood_pressure'
          ? [
              {
                name: 'systolic',
                value: numeric(row.value_1),
                unit: 'mm[Hg]',
                loinc: '8480-6',
              },
              {
                name: 'diastolic',
                value: numeric(row.value_2),
                unit: 'mm[Hg]',
                loinc: '8462-4',
              },
            ]
          : row.metric === 'weight'
            ? [
                {
                  name: 'weight',
                  value: numeric(row.value_1),
                  unit: '[lb_av]',
                  loinc: '29463-7',
                },
              ]
            : [
                {
                  name: 'pulse',
                  value: numeric(row.value_1),
                  unit: '/min',
                  loinc: '8867-4',
                },
              ],
      reviewState: 'unreviewed',
      billingEligibility: 'not-established',
    };
  });
}

// Fixed fictional events per approved version. No caller-supplied readings.
export function sampleDevices(patientId, plan, receivedAt) {
  const externalPatientId = 'fictional-' + patientId;
  function sample(kind, metric, value_1, value_2) {
    const hwiDeviceId = externalPatientId + '-' + kind;
    return decodeTenoviSandbox(
      {
        patient_id: externalPatientId,
        hwi_device_id: hwiDeviceId,
        metric,
        value_1,
        value_2,
        timestamp: plan.at,
        created: plan.at,
        estimated_timestamp: false,
        timezone_offset: 0,
      },
      {
        synthetic: true,
        organizationId: 'sandbox',
        patientId,
        externalPatientId,
        hwiDeviceId,
        kind,
      },
      receivedAt,
    )[0];
  }
  return {
    planVersion: plan.digest,
    events: [
      sample('cuff', 'blood_pressure', '123', '76'),
      sample('cuff', 'pulse', '72'),
      sample('scale', 'weight', '156.4'),
    ],
  };
}
