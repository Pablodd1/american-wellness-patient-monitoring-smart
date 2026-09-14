import test from 'node:test';
import assert from 'node:assert/strict';
import {overlayPointVisible} from '../lib/overlay-visibility.mjs';
test('face overlay accepts finite frame coordinates without pose visibility',()=>{
  assert.equal(overlayPointVisible('face',{x:.5,y:.5,visibility:0}),true);
  assert.equal(overlayPointVisible('face',{x:.5,y:.5}),true);
  assert.equal(overlayPointVisible('face',{x:NaN,y:.5}),false);
  assert.equal(overlayPointVisible('face',{x:1.1,y:.5}),false);
});
test('body overlay retains visibility gate without inventing missing joints',()=>{
  assert.equal(overlayPointVisible('body',{x:.5,y:.5,visibility:.9}),true);
  for(const visibility of [undefined,NaN,.1])assert.equal(overlayPointVisible('body',{x:.5,y:.5,visibility}),false);
});
