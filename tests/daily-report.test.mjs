import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyNeedsReview} from '../lib/daily-report.mjs';
test('daily concerns and uncertainty route to review without diagnosing',()=>{
  assert.equal(dailyNeedsReview({falls:'New or worse concern'}),true);
  assert.equal(dailyNeedsReview({speech:'Unsure / need help'}),true);
  assert.equal(dailyNeedsReview({}),false);
  assert.equal(dailyNeedsReview({fatigue:'No new concern'}),false);
  assert.equal(dailyNeedsReview({unrecognized:'New or worse concern'}),false);
});
