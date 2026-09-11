import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureHand, summarizeHands } from '../lib/hand-metrics.mjs';

const hand = () => {
  const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5 }));
  p[5] = { x: 0.4, y: 0.5 };
  p[17] = { x: 0.6, y: 0.5 };
  p[4] = { x: 0.5, y: 0.4 };
  p[8] = { x: 0.5, y: 0.6 };
  return p;
};
test('aspect-corrected dimensionless ratio is invariant to resolution', () => {
  assert.equal(measureHand([hand()], 600, 300).ratio, 0.5);
  assert.equal(measureHand([hand()], 1200, 600).ratio, 0.5);
});
test('absent, multiple, cropped, invalid, and edge-on hands are missing, not zero', () => {
  assert.equal(measureHand([], 640, 480).ratio, null);
  assert.equal(measureHand([hand(), hand()], 640, 480).ratio, null);
  const p = hand();
  p[0].x = 0;
  assert.equal(measureHand([p], 640, 480).ratio, null);
  p[0].x = NaN;
  assert.equal(measureHand([p], 640, 480).ratio, null);
  const flat = hand();
  flat[17] = flat[5];
  assert.equal(measureHand([flat], 640, 480).ratio, null);
});
test('quality denominator includes failed observations without polluting feature mean', () => {
  const s = summarizeHands([
    { timeMs: 100, ratio: 2, reason: 'passed' },
    { timeMs: 200, ratio: null, reason: 'No hand' },
    { timeMs: 900, ratio: 4, reason: 'passed' },
  ]);
  assert.equal(s.coveragePercent, 67);
  assert.equal(s.meanAperture, 3);
  assert.equal(s.gapsOver500ms, 1);
  assert.equal(s.rejectionReasons['No hand'], 1);
  assert.equal(summarizeHands([]).meanAperture, null);
  assert.equal(summarizeHands([]).coveragePercent, null);
});
