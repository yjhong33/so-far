// English dictionary: every entry is text or a function, and string entries only use placeholders the Korean key has.
import test from 'node:test';import assert from 'node:assert/strict';import {EN} from '../src/en.js';
test('English entries match their Korean keys',()=>{
 for(const [ko,en] of Object.entries(EN)){
  assert.ok(typeof en==='string'||typeof en==='function',ko);
  if(typeof en!=='string')continue;
  assert.ok(!/[가-힣]/.test(en),`no Korean left in English: ${en}`);
  const holes=s=>new Set(s.match(/\{\d+\}/g)||[]);for(const h of holes(en))assert.ok(holes(ko).has(h),`${h} exists in key ${ko}`);
 }
 assert.ok(Object.keys(EN).length>500);
});
test('function entries return English text',()=>{
 for(const [ko,en] of Object.entries(EN)){if(typeof en!=='function')continue;const n=(ko.match(/\{\d+\}/g)||[]).length;const out=en(...Array.from({length:n},(_,i)=>i+2));assert.equal(typeof out,'string');assert.ok(!/[가-힣]/.test(out),out)}
});
