import test from 'node:test';import assert from 'node:assert/strict';
import {animationTiming,videoTiming,appearance,speedOf,SPEEDS,FINAL_HOLD} from '../src/core.js';
test('video speed scales the photo cadence, keeps the final hold, and old projects play at 1x',()=>{
 const normal=animationTiming(20,'one'),fast=animationTiming(20,'one',2),slow=animationTiming(20,'one',.5);
 assert.ok(Math.abs(fast.end-normal.end/2)<1e-9);assert.ok(Math.abs(slow.end-normal.end/.5)<1e-9);
 assert.ok(Math.abs(fast.duration-(fast.end+FINAL_HOLD))<1/30+1e-9,'final hold unchanged');
 assert.equal(speedOf({}),1);assert.equal(speedOf({speed:7}),1,'unknown values fall back to 1x');assert.equal(speedOf({speed:1.5}),1.5);
 const p={placements:{1:{},2:{},3:{}},motion:'one'};assert.deepEqual(videoTiming(p),animationTiming(3,'one'));assert.deepEqual(videoTiming({...p,speed:1.5}),animationTiming(3,'one',1.5));
 assert.deepEqual(SPEEDS,[.5,1,1.5,2]);
});
test('a photo appears earlier at higher speed',()=>{const t=1.0;assert.ok(appearance(t,3,10,0,'one',2).alpha>appearance(t,3,10,0,'one',1).alpha);assert.deepEqual(appearance(Infinity,3,10,0,'one',2),{alpha:1,scale:1})});
