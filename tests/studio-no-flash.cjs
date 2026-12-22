// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// After 달력에 넣기 the picker preview flies into the editor and stays until the editor's calendar is painted:
// on a slow phone the paint can take seconds (simulated: every image decode takes 3 s), and 「불러오는 중…」 must not show in between.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 const ctx=await b.newContext({viewport:{width:393,height:699},deviceScaleFactor:2});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized');localStorage.setItem('sofar.exportRatio.v2','9:16')});await ctx.addInitScript(mock);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.flow-stack').first().waitFor();await p.waitForTimeout(600);
 const days=await p.locator('.flow-stack').evaluateAll(es=>es.map(e=>+e.dataset.day));
 for(const d of days){await p.evaluate(d=>{const it=document.querySelector(`.flow-stack[data-day="${d}"]`),f=document.querySelector('.daypick-flow');f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})},d);await p.waitForTimeout(200);
  await p.locator(`.flow-stack[data-day="${d}"] .flow-stack-card`).click();await p.waitForFunction(()=>document.querySelectorAll('.flow-item .daypick-photo').length>0);await p.waitForTimeout(250);await p.locator('.flow-item .daypick-photo').first().click();await p.waitForSelector(`.flow-stack[data-day="${d}"].picked`,{timeout:5000}).catch(()=>{});await p.waitForTimeout(200)}
 await p.evaluate(()=>{window.__flash=0;window.__slow=false;const slow=(o,k)=>{const f=o[k];o[k]=async function(...a){if(window.__slow)await new Promise(r=>setTimeout(r,3000));return f.apply(this,a)}};slow(window,'createImageBitmap');slow(HTMLImageElement.prototype,'decode');const tick=()=>{const m=document.querySelector('#canvas-stage>.muted');if(m&&parseFloat(getComputedStyle(m).opacity)>0.05&&!document.querySelector('.motion-ghost'))window.__flash++;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  await p.locator('.daypick-commit').click();await p.waitForFunction(()=>window.__sofar?.page==='studio'&&(window.__slow=true),null,{timeout:90000,polling:'raf'});
 await p.waitForFunction(()=>document.querySelector('#canvas-stage canvas[data-scene]'),null,{timeout:60000});await p.waitForFunction(()=>!document.querySelector('.motion-ghost'),null,{timeout:10000});
 await p.evaluate(()=>{window.__slow=false});
 assert.equal(await p.evaluate(()=>window.__flash),0,'no 「불러오는 중…」 between the flight and the painted calendar');
 // a re-render in the editor keeps the calendar on screen
 await p.evaluate(()=>{window.__flash=0});await p.locator('[data-action="sheet"][data-sheet="shape"]').click();await p.waitForTimeout(400);await p.locator('[data-action="done-sheet"]').first().click();await p.waitForTimeout(800);
 assert.equal(await p.evaluate(()=>window.__flash),0,'editor re-render keeps the calendar');
 assert.deepEqual(errors,[]);await b.close();console.log('studio-no-flash: ok')})().catch(e=>{console.error(e);process.exit(1)});
