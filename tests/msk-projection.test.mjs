import test from 'node:test';
import assert from 'node:assert/strict';
import {
  projectedAngle,
  measureMskProjection,
} from '../lib/msk-projection.mjs';
const p = (x, y, visibility = 0.9) => ({ x, y, visibility });
test('projected angle preserves pixel geometry across resolution and reflection', () => {
  const pts = [p(0.3, 0.3), p(0.5, 0.5), p(0.7, 0.3)];
  const angle = projectedAngle(...pts, 1600, 900);
  assert.ok(Math.abs(angle - 121.2844929144) < 0.0001);
  assert.equal(angle, projectedAngle(...pts, 800, 450));
  assert.equal(
    angle,
    projectedAngle(...pts.map((v) => ({ ...v, x: 1 - v.x })), 1600, 900),
  );
});
test('right angle and straight line have explicit geometric conventions', () => {
  assert.equal(
    projectedAngle(p(0.3, 0.5), p(0.5, 0.5), p(0.5, 0.7), 1000, 1000),
    90,
  );
  assert.equal(
    projectedAngle(p(0.3, 0.5), p(0.5, 0.5), p(0.7, 0.5), 1000, 1000),
    180,
  );
});
test('invalid, cropped, occluded, absent-confidence and collapsed joints are missing', () => {
  for (const a of [
    null,
    p(NaN, 0.4),
    p(0, 0.4),
    p(0.3, 0.4, 0.2),
    { x: 0.3, y: 0.4 },
    p(0.5, 0.5),
  ]) {
    assert.equal(projectedAngle(a, p(0.5, 0.5), p(0.7, 0.5), 1000, 1000), null);
  }
  assert.equal(
    projectedAngle(p(0.3, 0.5), p(0.5, 0.5), p(0.7, 0.5), 0, 1000),
    null,
  );
  assert.deepEqual(measureMskProjection([], 1000, 1000, true), {
    left: null,
    right: null,
  });
  assert.deepEqual(measureMskProjection([[], []], 1000, 1000, true), {
    left: null,
    right: null,
  });
  assert.deepEqual(measureMskProjection([[]], 1000, 1000, false), {
    left: null,
    right: null,
  });
});
