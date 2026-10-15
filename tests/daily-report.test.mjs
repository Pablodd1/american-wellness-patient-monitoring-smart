import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyNeedsReview,checkInNeedsReview} from '../lib/daily-report.mjs';
test('daily concerns and uncertainty route to review without diagnosing',()=>{
  assert.equal(dailyNeedsReview({falls:'New or worse concern'}),true);
  assert.equal(dailyNeedsReview({speech:'Unsure / need help'}),true);
  assert.equal(dailyNeedsReview({}),false);
  assert.equal(dailyNeedsReview({fatigue:'No new concern'}),false);
  assert.equal(dailyNeedsReview({unrecognized:'New or worse concern'}),false);
});

test('overall uncertainty pauses the same way as detailed concerns and safety stops',()=>{
 assert.equal(checkInNeedsReview({},'I need help answering'),true);
 assert.equal(checkInNeedsReview({},'Something feels worse'),true);
 assert.equal(checkInNeedsReview({falls:'Unsure / need help'},'Better today'),true);
 assert.equal(checkInNeedsReview({},'About the same',true),true);
 assert.equal(checkInNeedsReview({falls:'No new concern'},'About the same'),false);
});
