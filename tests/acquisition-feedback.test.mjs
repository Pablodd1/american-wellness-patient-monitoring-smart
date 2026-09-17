import test from 'node:test';
import assert from 'node:assert/strict';
import { acquisitionFeedback } from '../lib/acquisition-feedback.mjs';
import { measureVisualQuality } from '../lib/visual-quality.mjs';

test('stale results take precedence over previously accepted geometry', () => {
  const result = acquisitionFeedback({active:true, stale:true, sample:{usable:true}, fps:30});
  assert.equal(result.state, 'stale');
});
test('cropped and multiple-person results require setup correction despite fast inference', () => {
  for (const reason of ['Face is cropped by the frame', 'More than one body detected']) {
    assert.equal(acquisitionFeedback({active:true, stale:false, sample:{usable:false,reason}, fps:30}).state, 'adjust');
  }
});
test('slow accepted acquisition is limited, not a failed health assessment', () => {
  assert.equal(acquisitionFeedback({active:true, stale:false, sample:{usable:true}, fps:1}).state, 'limited');
  assert.equal(acquisitionFeedback({active:true, stale:false, sample:null, fps:null}).state, 'loading');
});
test('body acquisition rejects missing visibility for a required joint', () => {
  const points = Array.from({length:33},()=>({x:0.5,y:0.5,visibility:0.9}));
  points[11].x=0.35; points[12].x=0.65;
  assert.equal(measureVisualQuality('body',[points]).usable,true);
  delete points[15].visibility;
  assert.equal(measureVisualQuality('body',[points]).usable,false);
});
