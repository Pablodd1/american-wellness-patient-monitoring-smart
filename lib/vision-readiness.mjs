export const VISION_READINESS_VERSION = 'device-vision-readiness-v1';

export const REQUIRED_VISION_CAPABILITIES = [
  'secureContext',
  'mediaDevices',
  'workers',
  'webAssembly',
  'subtleCrypto',
  'imageBitmap',
];

/** @param {number[]} values */
export function summarizeTimings(values) {
  const sorted = values
    .filter((value) => Number.isFinite(value) && value >= 0)
    .toSorted((a, b) => a - b);
  if (!sorted.length)
    return {
      samples: 0,
      medianMs: null,
      p95Ms: null,
      minMs: null,
      maxMs: null,
    };
  const percentile = (fraction) =>
    sorted[
      Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)
    ];
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  return {
    samples: sorted.length,
    medianMs: Math.round(median),
    p95Ms: Math.round(percentile(0.95)),
    minMs: Math.round(sorted[0]),
    maxMs: Math.round(sorted.at(-1)),
  };
}

/**
 * Engineering suitability screen only. It never establishes landmark
 * accuracy, clinical validity, or a billable device pathway.
 * @param {{
 *   capabilities: Record<string, boolean>,
 *   engines: Array<{ok:boolean, blankDetections:number, timings:{medianMs:number|null}}>
 * }} input
 */
export function recommendVisionProfile({ capabilities, engines }) {
  const missingCapabilities = REQUIRED_VISION_CAPABILITIES.filter(
    (name) => capabilities[name] !== true,
  );
  if (missingCapabilities.length)
    return {
      id: 'manual-check-in-v1',
      label: 'Manual check-in required on this browser',
      detail: `Missing required browser support: ${missingCapabilities.join(', ')}.`,
      missingCapabilities,
      readyForClinicalUse: false,
    };
  if (
    engines.length !== 3 ||
    engines.some(
      (engine) =>
        !engine.ok ||
        engine.blankDetections !== 0 ||
        !Number.isFinite(engine.timings.medianMs),
    )
  )
    return {
      id: 'manual-check-in-v1',
      label: 'Local vision unavailable on this browser',
      detail:
        'One or more pinned engines failed, produced an unexpected blank-frame detection, or returned no timing.',
      missingCapabilities: [],
      readyForClinicalUse: false,
    };

  const slowestMedianMs = Math.max(
    ...engines.map((engine) => engine.timings.medianMs),
  );
  if (slowestMedianMs <= 250)
    return {
      id: 'local-landmarks-standard-v1',
      label: 'Candidate standard local profile',
      detail:
        'Keep one pinned model active at a time with bounded, back-pressure-controlled sampling.',
      missingCapabilities: [],
      slowestMedianMs,
      readyForClinicalUse: false,
    };
  if (slowestMedianMs <= 700)
    return {
      id: 'local-landmarks-reduced-v1',
      label: 'Candidate reduced-rate local profile',
      detail:
        'Use the same pinned models at a lower sampling rate and verify heat, battery, frame gaps, and failure-to-measure rate.',
      missingCapabilities: [],
      slowestMedianMs,
      readyForClinicalUse: false,
    };
  return {
    id: 'manual-check-in-v1',
    label: 'Manual check-in recommended on this device',
    detail:
      'Blank-frame inference is too slow for the current local acquisition protocol. Use a supported device or clinician-led alternative.',
    missingCapabilities: [],
    slowestMedianMs,
    readyForClinicalUse: false,
  };
}
