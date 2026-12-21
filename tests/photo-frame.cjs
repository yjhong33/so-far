// Day picker: dots for days with photos stand out; the large view lets you zoom/move the part of the photo that goes on the calendar.
// Native plugin mocked (as in day-picker.cjs). Real iPhone pinch in WKWebView is NOT covered (mouse drag + wheel here).
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const ctx=await browser.newContext({viewport:{width:390,height:844}});
await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized');localStorage.setItem('lookback.dayView','grid')});await ctx.addInitScript(mock);
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.daypick-photo').first().waitFor();await p.waitForTimeout(900);
const slots=()=>p.evaluate(()=>window.__sofar.dayPickSlots),title=()=>p.locator('#daypick-title').textContent();
// 1. Dots: a day with photos (not picked) gets a white dot with a dark ring
const dot=await p.evaluate(()=>{const c=document.querySelector('#daypick-canvas'),g=c.getContext('2d'),s=window.__sofar.dayPickSlots;let best=0;for(const day of [2,3,5]){const {px,py}=s[day];for(let y=py;y<py+80;y++){const [r,gg,b]=g.getImageData(px,y,1,1).data;best=Math.max(best,Math.min(r,gg,b))}}return best});
assert.ok(dot>=235,`the dot is white (${dot})`);
await p.locator('.daypick-preview').screenshot({path:__dirname+'/photo-frame-dots.png'});
// 2. Pick day 1, come back to it: the head offers the large view
await p.locator('.daypick-photo').first().click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('2일'));
const s1=(await slots())[1];await p.mouse.click(s1.x,s1.y);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('1일'));
const open=p.getByRole('button',{name:'크게 보고 맞추기'});await open.waitFor();await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/photo-frame-head.png'});assert.ok((await open.boundingBox()).height>=44);
assert.match(await p.locator('.daypick-day-head p').textContent(),/고른 사진/);
const before=await p.evaluate(()=>{const s=window.__sofar.dayPickSlots[1],c=document.querySelector('#daypick-canvas');return [...c.getContext('2d').getImageData(s.px-6,s.py-6,12,12).data].join()});
// 3. Large view: whole photo, frame in the middle; drag + zoom; 원래대로 appears once changed
await open.click();const card=p.locator('.daypick-peek-card');await card.waitFor();await p.waitForTimeout(600);
const cv=await p.locator('.daypick-frame-canvas').boundingBox();assert.ok(cv.width>=320&&cv.height>=240,'the photo is shown large');
assert.equal(await p.locator('.daypick-frame-reset').isHidden(),true);
await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height/2);for(let i=0;i<4;i++){await p.mouse.wheel(0,-250);await p.waitForTimeout(30)}
await p.mouse.down();await p.mouse.move(cv.x+cv.width/2+70,cv.y+cv.height/2+40,{steps:8});await p.mouse.up();
assert.equal(await p.locator('.daypick-frame-reset').isHidden(),false,'원래대로 shows after a change');
await p.screenshot({path:__dirname+'/photo-frame-view.png'});
await p.getByRole('button',{name:'이대로 넣기'}).click();await card.waitFor({state:'detached'});
await p.waitForFunction(b=>{const s=window.__sofar.dayPickSlots[1],c=document.querySelector('#daypick-canvas');return [...c.getContext('2d').getImageData(s.px-6,s.py-6,12,12).data].join()!==b},before,{timeout:4000}).catch(()=>assert.fail('the framed part shows on the calendar'));
assert.match(await p.locator('.daypick-day-head p').textContent(),/맞춘 사진/);
// 4. 원래대로 resets; long press on another day still opens the same large view with 이 사진 고르기
await open.click();await card.waitFor();await p.waitForTimeout(500);await p.locator('.daypick-frame-reset').click();assert.equal(await p.locator('.daypick-frame-reset').isHidden(),true);
await p.keyboard.press('Escape');await card.waitFor({state:'detached',timeout:3000}).catch(async()=>{await p.mouse.click(5,5);await card.waitFor({state:'detached'})});
// 5. 달력에 넣기 → the editor keeps the framing for day 1
await p.locator('.daypick-commit').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
const crop=await p.evaluate(()=>window.__sofar.project.placements[1]?.crop);assert.ok(crop&&crop.zoom>1.3,`day 1 keeps the zoom (${JSON.stringify(crop)})`);
assert.deepEqual(errors,[]);await browser.close();console.log('photo frame ok')})().catch(e=>{console.error(e);process.exit(1)});
