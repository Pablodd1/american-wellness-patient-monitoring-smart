import test from 'node:test';
import assert from 'node:assert/strict';
import {
  measureVisualQuality,
  summarizeVisualQuality,
} from '../lib/visual-quality.mjs';

const face = Array.from({ length: 478 }, (_, index) => ({
  x: 0.4 + (index % 22) * 0.009,
  y: 0.36 + Math.floor(index / 22) * 0.012,
  z: 0,
}));

function pose() {
  const points = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.9,
  }));
  Object.assign(points[11], { x: 0.38, y: 0.3 });
  Object.assign(points[12], { x: 0.62, y: 0.3 });
  Object.assign(points[13], { x: 0.32, y: 0.46 });
  Object.assign(points[14], { x: 0.68, y: 0.46 });
  Object.assign(points[15], { x: 0.28, y: 0.62 });
  Object.assign(points[16], { x: 0.72, y: 0.62 });
  Object.assign(points[23], { x: 0.43, y: 0.68 });
  Object.assign(points[24], { x: 0.57, y: 0.68 });
  return points;
}

test('face quality accepts one framed result and rejects missing or multiple faces', () => {
  const result = measureVisualQuality('face', [face]);
  assert.equal(result.usable, true);
  assert.equal(result.landmarkCount, 478);
  assert.equal(measureVisualQuality('face', []).usable, false);
  assert.equal(measureVisualQuality('face', [face, face]).usable, false);
});

test('face quality rejects cropping and insufficient image scale', () => {
  assert.equal(
    measureVisualQuality('face', [
      face.map((point) => ({ ...point, x: point.x - 0.5 })),
    ]).usable,
    false,
  );
  assert.equal(
    measureVisualQuality('face', [
      face.map((point) => ({ ...point, x: 0.48 + (point.x - 0.5) * 0.2 })),
    ]).usable,
    false,
  );
});

test('seated body quality requires visible shoulders, arms, and hips', () => {
  assert.equal(measureVisualQuality('body', [pose()]).usable, true);
  const occluded = pose();
  occluded[15].visibility = 0.1;
  assert.equal(measureVisualQuality('body', [occluded]).usable, false);
  assert.equal(measureVisualQuality('body', [pose(), pose()]).usable, false);
});

test('summary preserves failures as missing instead of zero-valued health data', () => {
  const summary = summarizeVisualQuality([
    {
      timeMs: 100,
      usable: true,
      reason: 'available',
      centerOffset: 0.1,
      frameScale: 0.2,
    },
    {
      timeMs: 700,
      usable: false,
      reason: 'No body detected',
      centerOffset: null,
      frameScale: null,
    },
  ]);
  assert.equal(summary.coveragePercent, 50);
  assert.equal(summary.meanCenterOffset, 0.1);
  assert.equal(summary.gapsOver500ms, 1);
  assert.equal(summary.rejectionReasons['No body detected'], 1);
});
