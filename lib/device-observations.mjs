const definitions = {
  'blood-pressure': {
    required: [
      ['systolic', 'mm[Hg]', '8480-6'],
      ['diastolic', 'mm[Hg]', '8462-4'],
      ['pulse', '/min', '8867-4'],
    ],
    panelCode: '85354-9',
  },
  weight: {
    required: [['weight', '[lb_av]', '29463-7']],
    panelCode: '29463-7',
  },
};

const timestamp = (value) =>
  typeof value === 'string' && Number.isFinite(Date.parse(value));

const timeZone = (value) => {
  if (typeof value !== 'string' || value.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
};

const percentage = (value) =>
  value === undefined ||
  value === null ||
  (Number.isFinite(value) && value >= 0 && value <= 100);

/**
 * Validates the vendor-neutral boundary used by future device adapters. It is
 * intentionally strict: manual entries cannot be relabeled as automatic data.
 */
export function normalizeDeviceObservation(input) {
  if (!input || !definitions[input.kind])
    throw new Error('Unsupported observation kind');
  for (const key of [
    'organizationId',
    'patientId',
    'vendor',
    'model',
    'deviceId',
    'vendorReadingId',
    'payloadHash',
  ])
    if (typeof input[key] !== 'string' || input[key].trim() === '')
      throw new Error(`Missing ${key}`);
  if (input.sourceType !== 'automatic-device-upload')
    throw new Error('Only automatic device uploads enter this adapter');
  if (!timestamp(input.observedAt) || !timestamp(input.receivedAt))
    throw new Error('Invalid observation timestamp');
  if (!timeZone(input.timezone)) throw new Error('Invalid source timezone');
  if (Date.parse(input.receivedAt) < Date.parse(input.observedAt))
    throw new Error('Received time precedes observed time');
  if (!/^[a-f\d]{64}$/i.test(input.payloadHash))
    throw new Error('Payload hash must be SHA-256 hex');
  if (!percentage(input.batteryPercent) || !percentage(input.signalPercent))
    throw new Error('Transmission percentages must be between 0 and 100');
  if (!Array.isArray(input.values))
    throw new Error('Missing measurement values');

  const definition = definitions[input.kind];
  const values = definition.required.map(([name, unit, loinc]) => {
    const match = input.values.find((value) => value.name === name);
    if (!match || !Number.isFinite(match.value) || match.unit !== unit)
      throw new Error(`Missing or invalid ${name} in ${unit}`);
    return { name, value: match.value, unit, loinc };
  });
  return {
    schemaVersion: 1,
    synthetic: input.synthetic === true,
    kind: input.kind,
    loincPanel: definition.panelCode,
    sourceType: input.sourceType,
    subject: {
      organizationId: input.organizationId.trim(),
      patientId: input.patientId.trim(),
    },
    vendor: input.vendor.trim(),
    device: {
      model: input.model.trim(),
      deviceId: input.deviceId.trim(),
      udi:
        typeof input.udi === 'string' && input.udi.trim()
          ? input.udi.trim()
          : null,
      firmware:
        typeof input.firmware === 'string' && input.firmware.trim()
          ? input.firmware.trim()
          : null,
    },
    vendorReadingId: input.vendorReadingId.trim(),
    sourceObservedAt: input.observedAt,
    sourceTimezone: input.timezone,
    observedAt: new Date(input.observedAt).toISOString(),
    receivedAt: new Date(input.receivedAt).toISOString(),
    payloadHash: input.payloadHash.trim(),
    values,
    transmission: {
      batteryPercent: Number.isFinite(input.batteryPercent)
        ? input.batteryPercent
        : null,
      signalPercent: Number.isFinite(input.signalPercent)
        ? input.signalPercent
        : null,
    },
    reviewState: 'unreviewed',
  };
}

export const syntheticDeviceReadings = [
  {
    synthetic: true,
    kind: 'blood-pressure',
    sourceType: 'automatic-device-upload',
    organizationId: 'demo-clinic',
    patientId: 'demo-jordan',
    vendor: 'Synthetic Withings adapter',
    model: 'WPM06 test fixture',
    deviceId: 'demo-bp-001',
    udi: null,
    vendorReadingId: 'demo-bp-reading-001',
    observedAt: '2026-09-11T13:00:00-04:00',
    timezone: 'America/New_York',
    receivedAt: '2026-09-11T17:00:04Z',
    payloadHash:
      '0483017362d0881c6ea72e354fdb55da260bfd8d522a48e10b9eaf307f3a3c47',
    batteryPercent: 82,
    signalPercent: 91,
    values: [
      { name: 'systolic', value: 128, unit: 'mm[Hg]' },
      { name: 'diastolic', value: 78, unit: 'mm[Hg]' },
      { name: 'pulse', value: 70, unit: '/min' },
    ],
  },
  {
    synthetic: true,
    kind: 'weight',
    sourceType: 'automatic-device-upload',
    organizationId: 'demo-clinic',
    patientId: 'demo-jordan',
    vendor: 'Synthetic Pylo adapter',
    model: '300-LTE test fixture',
    deviceId: 'demo-scale-001',
    udi: null,
    vendorReadingId: 'demo-weight-reading-001',
    observedAt: '2026-09-11T13:05:00-04:00',
    timezone: 'America/New_York',
    receivedAt: '2026-09-11T17:05:06Z',
    payloadHash:
      'eaa6b3d32ccfe2de4a2b2f43a4f50578209bea438678e7bb454f5bdb60170c8b',
    batteryPercent: 74,
    signalPercent: 88,
    values: [{ name: 'weight', value: 184.5, unit: '[lb_av]' }],
  },
];
