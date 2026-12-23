// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Home: change the month's background before adding photos.
//  - the 배경 button sits on the hint row under the calendar; it opens the background sheet for the selected month (no calendar needed);
//  - applying keeps the look for that month only, redraws the home card, and a new calendar for that month starts with it;
//  - a photo chosen and then cancelled is not kept; deleting a calendar keeps the photo the month's look still uses.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.month-card canvas').waitFor();
 const month=await p.evaluate(()=>window.__sofar.selection?.month??new Date().getMonth()+1),year=await p.evaluate(()=>window.__sofar.selection?.year??new Date().getFullYear());
 const key=`${year}-${month}`,look=()=>p.evaluate(k=>JSON.parse(localStorage.getItem('lookback.monthLook')||'{}')[k]||null,key);
 const cardPixel=()=>p.evaluate(()=>{const c=document.querySelector('.month-card canvas');return [...c.getContext('2d').getImageData(Math.floor(c.width*.5),Math.floor(c.height*.9),1,1).data].slice(0,3)});
 const assetCount=()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('so-far-monthly');q.onsuccess=()=>{const t=q.result.transaction('assets').objectStore('assets').count();t.onsuccess=()=>{r(t.result);q.result.close()}}}));
 // the button: on the hint row under the calendar, right of the hint, ≥48 tall, names the month
 const btn=p.locator('.month-bg-button');const bb=await btn.boundingBox(),lb=await p.locator('.month-help').boundingBox();
 assert.ok(bb.height>=48&&bb.x>lb.x+lb.width&&Math.abs((bb.y+bb.height/2)-(lb.y+lb.height/2))<3,'배경 button on the hint row, to the right of the hint');
 assert.equal(await btn.getAttribute('aria-label'),`${month}월 배경 꾸미기`);
 assert.equal(await p.evaluate(()=>{const m=document.querySelector('main');return m.scrollHeight-m.clientHeight}),0,'home still fits one screen');
 // plain background
 const before=await cardPixel();await btn.click();await p.locator('#background-preview canvas').waitFor();
 assert.equal(await p.locator('.sheet h2, [role=dialog] h2').first().textContent(),'배경');
 await p.locator('[data-action=draft-plain]').click();await p.locator('[data-action=done-sheet]').click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet, #modal-root [role=dialog]'));
 assert.equal((await look()).defaultBackground,'plain','look saved for the month');await p.waitForTimeout(600);
 const after=await cardPixel();assert.notDeepEqual(after,before,'home card redrawn with the new background');
 // only this month: the next month keeps its own scenery
 assert.equal(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem('lookback.monthLook'))).join(),key),key);
 // a photo picked and then cancelled is not kept
 const n0=await assetCount();await btn.click();await p.locator('#background-preview canvas').waitFor();
 await p.locator('[data-file=background]').setInputFiles(__dirname+'/fixtures/jan-early.jpg');await p.waitForFunction(()=>!window.__sofar.busy);await p.waitForTimeout(300);
 assert.equal(await assetCount(),n0+1,'chosen photo stored while the sheet is open');
 await p.locator('[data-action=cancel-sheet]').first().click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet, #modal-root [role=dialog]'));await p.waitForTimeout(300);
 assert.equal(await assetCount(),n0,'cancelled photo removed');assert.equal((await look()).defaultBackground,'plain','cancel keeps the earlier look');
 // photo background applied
 await btn.click();await p.locator('#background-preview canvas').waitFor();await p.locator('[data-file=background]').setInputFiles(__dirname+'/fixtures/jan-early.jpg');await p.waitForFunction(()=>!window.__sofar.busy);await p.waitForTimeout(300);
 await p.locator('[data-action=done-sheet]').click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet, #modal-root [role=dialog]'));
 const photoLook=await look();assert.ok(photoLook.background,'photo background kept for the month');
 // a new calendar for the month starts with the look
 await p.locator('.home-calendar-picker').click();await p.locator('.flow-stack, .daypick-photo').first().waitFor();
 if(await p.locator('.flow-stack').count()){await p.locator('.flow-stack').first().click();await p.locator('.flow-item .daypick-photo').first().waitFor()}
 await p.locator('.daypick-photo').first().click();await p.locator('.daypick-footer .primary:not([disabled])').waitFor();
 await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const proj=await p.evaluate(()=>({bg:window.__sofar.project.background,id:window.__sofar.project.id}));assert.equal(proj.bg,photoLook.background,'calendar starts with the month background');
 // deleting that calendar keeps the photo the month's look uses
 await p.locator('.studio-more summary').click();await p.locator('.studio-more [data-action=delete]').click();await p.locator('.decision-card button',{hasText:'삭제'}).first().click();
 await p.waitForFunction(()=>window.__sofar.projects.length===0);await p.waitForTimeout(300);
 const kept=await p.evaluate(id=>new Promise(r=>{const q=indexedDB.open('so-far-monthly');q.onsuccess=()=>{const t=q.result.transaction('assets').objectStore('assets').get(id);t.onsuccess=()=>{r(!!t.result);q.result.close()}}}),photoLook.background);
 assert.ok(kept,'background photo kept for the month after the calendar is deleted');
 if(await p.evaluate(()=>window.__sofar.page)!=='home'){await p.evaluate(()=>history.back());await p.waitForFunction(()=>window.__sofar.page==='home')}
 await p.locator('.month-card canvas').waitFor();await p.waitForTimeout(600);assert.equal(await p.locator('.month-card').textContent(),'','home card still draws');
 assert.deepEqual(errors,[]);await ctx.close();await browser.close();console.log('home-background: ok')})().catch(e=>{console.error(e);process.exit(1)});
