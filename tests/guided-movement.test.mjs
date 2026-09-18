import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceMovement, movementPhase } from '../lib/guided-movement.mjs';
test('guided cues follow preparation, bend, return, and completion boundaries', () => {
  assert.equal(movementPhase(0).remaining, 5);
  assert.match(movementPhase(5000).title, /Bend/);
  assert.match(movementPhase(9000).title, /Return/);
  assert.equal(movementPhase(29000).title, 'Demo complete');
});
test('paused, rejected and stale samples cannot advance instruction timer', () => {
  const live = { paused: false, usable: true, capturedAt: 100, now: 200 };
  assert.equal(advanceMovement(10, 100, live), 110);
  for (const change of [{paused:true}, {usable:false}, {now:601}, {capturedAt:NaN}]) assert.equal(advanceMovement(10,100,{...live,...change}),10);
  assert.equal(advanceMovement(10,5000,live),110);
  assert.equal(advanceMovement(28990,100,live),29000);
});
