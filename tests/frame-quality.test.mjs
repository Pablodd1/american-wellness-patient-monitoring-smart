import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectFramePixels} from '../public/frame-quality.mjs';
const pixels=(values)=>Uint8ClampedArray.from(values.flatMap(v=>[v,v,v,255]));
test('reject black, white and near-uniform inputs before model inference',()=>{
 for(const v of [[0,0,0,0],[255,255,255,255],[120,121,123,122]]) assert.equal(inspectFramePixels(pixels(v)).usable,false);
});
test('invalid input fails closed and subsequent textured frame recovers',()=>{
 assert.equal(inspectFramePixels(null).usable,false);
 assert.equal(inspectFramePixels([NaN,0,0,255,0,0,0,255,0,0,0,255,0,0,0,255]).usable,false);
 assert.equal(inspectFramePixels(pixels([20,90,150,200])).usable,true);
});
