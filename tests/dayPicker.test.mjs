import test from 'node:test';import assert from 'node:assert/strict';
import {groupByDay,nextOpenDay,startDay,dayKey,weekday} from '../src/dayPicker.js';
const photos=[{id:'a',day:2,time:30},{id:'shot',day:2,time:10,screenshot:true},{id:'fav',day:2,time:50,favorite:true},{id:'b',day:5,time:1},{id:'bad',day:0},{day:3}];
test('groups by day with favorites first and screenshots last',()=>{const days=groupByDay(photos);assert.deepEqual([...days.keys()],[2,5]);assert.deepEqual(days.get(2).map(p=>p.id),['fav','a','shot'])});
test('next open day skips chosen, skipped and empty days, wrapping once',()=>{const days=groupByDay([{id:1,day:1},{id:2,day:3},{id:3,day:4},{id:4,day:9}]);assert.equal(nextOpenDay(days,new Map([[3,'x']]),new Set([4]),1,30),9);assert.equal(nextOpenDay(days,new Map(),new Set(),9,30),1);assert.equal(nextOpenDay(days,new Map([[1,1],[3,2],[4,3]]),new Set(),9,30),null)});
test('start day honours the requested day only when it has photos',()=>{const days=groupByDay([{id:1,day:4},{id:2,day:7}]);assert.equal(startDay(days,30,7),7);assert.equal(startDay(days,30,5),4);assert.equal(startDay(new Map(),30,5),null)});
test('date helpers',()=>{assert.equal(dayKey(2026,12,5),'2026-12-05');assert.equal(weekday(2026,12,5),'토')});
