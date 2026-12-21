// Date flow in the day picker (iPhone app, default view): every photo of the month in one horizontal row,
// grouped by day with a date under each photo; the photo in the middle is the current day.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone scrolling is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const checks=[];
for(const [width,height] of [[390,844],[320,568]]){const ctx=await browser.newContext({viewport:{width,height}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const {year,month}=await p.evaluate(()=>({year:window.__sofar.selection?.year??new Date().getFullYear(),month:window.__sofar.selection?.month??new Date().getMonth()+1}));
 const box=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,b:r.bottom,r:r.right,w:r.width,h:r.height}});
 const title=()=>p.locator('#daypick-title').textContent(),label=()=>p.locator('.daypick-preview-button').getAttribute('aria-label');
 const centerDay=()=>p.evaluate(()=>Number(document.querySelector('.flow-item.center')?.dataset.day));
 const settle=async()=>{await p.waitForFunction(()=>{const f=document.querySelector('.daypick-flow');if(!f)return false;const v=f.scrollLeft;return new Promise(r=>setTimeout(()=>r(f.scrollLeft===v&&!!document.querySelector('.flow-item.center')),160))},null,{timeout:5000});await p.waitForTimeout(250)};
 await p.locator('.home-calendar-picker').click();await p.locator('.daypick-flow .daypick-photo').first().waitFor();await settle();
 // 1. Flow is the default; one row with every photo of the month, grouped by day, a date under each
 assert.equal(await p.locator('.daypick-grid').count(),0);assert.equal(await p.locator('.flow-item').count(),26,'all 26 photos of the month in one row');
 assert.equal(await p.locator('.flow-item.first').count(),8,'8 days with photos → 8 groups');
 assert.equal((await p.locator('.flow-item .flow-cap b').first().textContent()).trim(),`${month}.1`);
 const toggle=p.getByRole('button',{name:'모아 보기',exact:true});assert.equal(await toggle.count(),1);assert.ok((await box('.daypick-views button')).h>=36);assert.equal(await p.locator('.daypick-views [aria-pressed=true]').textContent(),'넘겨 보기');assert.equal(await p.locator('header .daypick-view').count(),0,'no lone icon in the corner');
 {const s=await p.evaluate(()=>window.__sofar.dayPickSlots);const pv=await box('#daypick-canvas'),vw=await box('.daypick-views');assert.ok(vw.y>=pv.b&&vw.y-pv.b<=24,'view switch sits right under the calendar');await p.mouse.click(s[5].x,s[5].y);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('5일'));await p.waitForFunction(()=>document.querySelector('.flow-item.center')?.dataset.day==='5',null,{timeout:3000}).catch(()=>assert.fail('tapping 5 on the calendar brings day 5 to the middle'));await settle();const s2=await p.evaluate(()=>window.__sofar.dayPickSlots);await p.mouse.click(s2[1].x,s2[1].y);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('1일'));await p.waitForFunction(()=>document.querySelector('.flow-item.center')?.dataset.day==='1',null,{timeout:3000});await settle()}
 assert.equal(await centerDay(),1);assert.ok((await title()).startsWith('1일'));
 {const g=await p.evaluate(()=>{const items=[...document.querySelectorAll('.flow-item')],c=document.querySelector('.flow-item.center'),i=items.indexOf(c);const sc=e=>new DOMMatrix(getComputedStyle(e).transform).a;return {c:sc(c),n:sc(items[i+1]),gap:items[3].getBoundingClientRect().left-items[2].getBoundingClientRect().right,same:items[1].getBoundingClientRect().left-items[0].getBoundingClientRect().right}});assert.ok(g.c>g.n,'the middle photo is larger than its neighbour');}
 // the row rides an arc: neighbours sit lower and lean outwards (left −, right +); the light behind takes the middle photo's colour
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelectorAll('.flow-item[data-day="2"]')[1];f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();
 {const arc=await p.evaluate(()=>{const items=[...document.querySelectorAll('.flow-item')],c=document.querySelector('.flow-item.center'),i=items.indexOf(c);const cy=e=>{const r=e.querySelector('.daypick-photo').getBoundingClientRect();return r.top+r.height/2},rot=e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return Math.atan2(m.b,m.a)*180/Math.PI};return {c:cy(c),l:cy(items[i-1]),r:cy(items[i+1]),rl:rot(items[i-1]),rr:rot(items[i+1]),rc:rot(c),glow:document.querySelector('.flow-glow').style.backgroundColor}});
  assert.ok(arc.l>arc.c+8&&arc.r>arc.c+8,`neighbours sit lower on the arc (${Math.round(arc.l-arc.c)}, ${Math.round(arc.r-arc.c)})`);assert.ok(arc.rl<-4&&arc.rr>4&&Math.abs(arc.rc)<1,`lean outwards (${arc.rl.toFixed(1)}°, ${arc.rr.toFixed(1)}°)`);assert.match(arc.glow,/^rgb\(/,'light behind the middle photo is tinted')}
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelector('.flow-item[data-day="1"]');f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();
 {const gaps=await p.evaluate(()=>{const it=[...document.querySelectorAll('.flow-item')];const m=e=>parseFloat(getComputedStyle(e).marginLeft)+parseFloat(getComputedStyle(e.previousElementSibling).marginRight);return {inDay:m(it[1]),betweenDays:m(it[3])}});assert.equal(gaps.inDay,8);assert.equal(gaps.betweenDays,24)}
 assert.ok(await p.locator('.flow-item .daypick-photo').evaluateAll(b=>b.every(e=>e.offsetHeight>=48)),'photo targets ≥48');
 {const cap=await box('.flow-item.center .flow-cap'),mk=await box('.flow-marker'),ft=await box('.daypick-footer .primary');assert.ok(cap.b<=mk.y+1,'date sits above the marker');assert.ok(mk.b<=ft.y,'marker above the footer');assert.ok(ft.h>=48);assert.equal(Math.round((await box('.daypick-day-head h2')).x),16)}
 if(width===390)await p.screenshot({path:__dirname+'/day-flow-start.png'});
 // 2. Scrolling the row changes the day; the calendar preview follows
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelector('.flow-item[data-day="5"]');f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();
 assert.equal(await centerDay(),5);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('5일'));await p.waitForFunction(()=>document.querySelector('.daypick-preview-button').getAttribute('aria-label').includes('지금 5일'));
 assert.ok(await p.evaluate(()=>window.__sofarHaptics.includes('select')),'day change ticks');
 // 3. The arrows jump to the previous/next day with photos and scroll the row there
 await p.getByRole('button',{name:'사진이 있는 이전 날',exact:true}).click();await settle();assert.equal(await centerDay(),3);assert.ok((await title()).startsWith('3일'));
 // 4. Tap the middle photo → picked for that day, flies into the calendar, the row moves on to the next open day
 const mid=p.locator('.flow-item.center .daypick-photo');const midId=await mid.getAttribute('data-id');await mid.click();
 assert.equal(await p.locator(`.daypick-photo[data-id="${midId}"]`).getAttribute('aria-pressed'),'true');
 await p.waitForFunction(()=>document.querySelector('.daypick-preview-button').getAttribute('aria-label').includes('1일 채움'));
 await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('5일'),null,{timeout:5000});await settle();assert.equal(await centerDay(),5,'moves on to the next day with photos');
 assert.equal(await p.locator(`.daypick-photo[data-id="${midId}"]`).getAttribute('aria-pressed'),'true','the earlier day keeps its pick');
 // 5. Tapping a side photo from another day picks it for ITS day; a second photo of that day replaces the first
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),list=document.querySelectorAll('.flow-item[data-day="5"]'),it=list[list.length-1];f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();assert.equal(await centerDay(),5);
 const side=await p.evaluate(()=>{const items=[...document.querySelectorAll('.flow-item')],i=items.indexOf(document.querySelector('.flow-item.center'));const next=items[i+1];return {id:next.querySelector('.daypick-photo').dataset.id,day:Number(next.dataset.day)}});assert.equal(side.day,9);
 await p.locator(`.daypick-photo[data-id="${side.id}"]`).click({force:true});await p.waitForFunction(id=>document.querySelector(`.daypick-photo[data-id="${id}"]`)?.getAttribute('aria-pressed')==='true',side.id);
 await p.waitForFunction(()=>document.querySelector('.daypick-footer .primary').textContent.includes('2일'));
 await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('14일'),null,{timeout:5000});await settle();
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelectorAll('.flow-item[data-day="9"]')[1];f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();
 const other=await p.locator('.flow-item.center .daypick-photo').getAttribute('data-id');assert.notEqual(other,side.id);await p.locator('.flow-item.center .daypick-photo').click();
 await p.waitForFunction(id=>document.querySelector(`.daypick-photo[data-id="${id}"]`)?.getAttribute('aria-pressed')==='true',other);
 assert.equal(await p.locator(`.daypick-photo[data-id="${side.id}"]`).getAttribute('aria-pressed'),'false','one photo per day: the new pick replaces the old one');
 await p.waitForTimeout(1200);assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 2일');
 // 6. 모아 보기 ↔ 넘겨 보기 keeps picks and the current day, and is remembered
 await settle();const before=await title();await toggle.click();await p.locator('.daypick-grid').waitFor();assert.equal(await p.locator('.flow-item').count(),0);assert.equal(await title(),before);
 assert.equal(await p.evaluate(()=>localStorage.getItem('lookback.dayView')),'grid');assert.equal(await p.evaluate(()=>document.activeElement?.textContent.trim()),'모아 보기');
 await p.getByRole('button',{name:'넘겨 보기',exact:true}).click();await p.locator('.daypick-flow').waitFor();await settle();assert.equal(await title(),before);
 assert.equal(await p.locator(`.daypick-photo[data-id="${other}"]`).getAttribute('aria-pressed'),'true');
 // 7. Long-press a photo in the row → large preview; 이 사진 고르기 picks it for that photo's day
 await p.evaluate(()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelector('.flow-item[data-day="14"]');f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})});await settle();
 const lp=await box('.flow-item.center .daypick-photo'),lpId=await p.locator('.flow-item.center .daypick-photo').getAttribute('data-id');await p.mouse.move(lp.x+lp.w/2,lp.y+lp.h/2);await p.mouse.down();await p.waitForTimeout(650);const peek=p.getByRole('dialog');await peek.waitFor();await p.mouse.up();await p.waitForTimeout(450);
 assert.match(await peek.textContent(),/이 사진 고르기/);await p.getByRole('button',{name:'이 사진 고르기',exact:true}).click();await peek.waitFor({state:'detached'});
 await p.waitForFunction(id=>document.querySelector(`.daypick-photo[data-id="${id}"]`)?.getAttribute('aria-pressed')==='true',lpId);
 if(width===390){await p.waitForTimeout(900);await p.screenshot({path:__dirname+'/day-flow-picked.png'})}
 // 8. Commit → the picked photos land on their own days
 await p.waitForFunction(()=>!document.querySelector('.daypick-fly'));await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const days=await p.evaluate(()=>Object.keys(window.__sofar.project.placements).map(Number).sort((a,b)=>a-b));assert.deepEqual(days,[3,9,14]);
 assert.deepEqual(errors,[]);checks.push(`${width}x${height} ok`);await ctx.close()}
// 9. Touch: dragging the row scrolls photos, it does not swipe the whole day section
{const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.daypick-flow .daypick-photo').first().waitFor();await p.waitForTimeout(600);
 const cdp=await ctx.newCDPSession(p),touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]}),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const fb=await p.locator('.daypick-flow').boundingBox(),y=fb.y+fb.height/2,sl0=await p.evaluate(()=>document.querySelector('.daypick-flow').scrollLeft);
 await touch('touchStart',{x:320,y});for(let i=1;i<=10;i++){await touch('touchMove',{x:320-i*25,y});await wait(16)}
 assert.ok(await p.locator('#daypick-day').evaluate(e=>getComputedStyle(e).transform==='none'),'the day section itself does not move');await touch('touchEnd');await wait(900);
 assert.ok(await p.evaluate(s=>document.querySelector('.daypick-flow').scrollLeft>s+100,sl0),'the row scrolled');
 assert.deepEqual(errors,[]);checks.push('touch scroll ok');await ctx.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
