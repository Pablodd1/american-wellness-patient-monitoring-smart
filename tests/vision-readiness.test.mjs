import test from 'node:test';
import assert from 'node:assert/strict';
import {
  recommendVisionProfile,
  REQUIRED_VISION_CAPABILITIES,
  summarizeTimings,
} from '../lib/vision-readiness.mjs';

const capabilities = Object.fromEntries(
  REQUIRED_VISION_CAPABILITIES.map((name) => [name, true]),
);
const engines = (milliseconds) =>
  ['hand', 'face', 'body'].map(() => ({
    ok: true,
    blankDetections: 0,
    timings: { medianMs: milliseconds },
  }));

test('timing summary rejects invalid values and uses a deterministic median', () => {
  assert.deepEqual(summarizeTimings([30, NaN, -1, 10, 20, 40]), {
    samples: 4,
    medianMs: 25,
    p95Ms: 40,
    minMs: 10,
    maxMs: 40,
  });
  assert.equal(summarizeTimings([]).medianMs, null);
});

test('readiness requires every capture capability', () => {
  const result = recommendVisionProfile({
    capabilities: { ...capabilities, imageBitmap: false },
    engines: engines(50),
  });
  assert.equal(result.id, 'manual-check-in-v1');
  assert.deepEqual(result.missingCapabilities, ['imageBitmap']);
});

test('unexpected blank detection or engine failure blocks local vision', () => {
  const bad = engines(50);
  bad[1].blankDetections = 1;
  assert.equal(
    recommendVisionProfile({ capabilities, engines: bad }).id,
    'manual-check-in-v1',
  );
});

test('timing screen distinguishes standard, reduced, and manual profiles', () => {
  assert.equal(
    recommendVisionProfile({ capabilities, engines: engines(100) }).id,
    'local-landmarks-standard-v1',
  );
  assert.equal(
    recommendVisionProfile({ capabilities, engines: engines(500) }).id,
    'local-landmarks-reduced-v1',
  );
  assert.equal(
    recommendVisionProfile({ capabilities, engines: engines(900) }).id,
    'manual-check-in-v1',
  );
});
