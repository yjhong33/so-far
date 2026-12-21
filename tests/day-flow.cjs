// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Date flow in the day picker (iPhone app, default view), two levels:
//  - dates: one stacked card per day with photos on an arc; the middle one is the current day;
//  - one day: tapping a stack fans that day's photos out; picking one folds back to the dates and moves to the next day.
// Under the row a fast-scroll bar: a day scale for the month, or a thumbnail strip of the open day.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone scrolling is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const checks=[];
for(const [width,height] of [[390,844],[320,568]]){const ctx=await browser.newContext({viewport:{width,height}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const {month}=await p.evaluate(()=>({month:window.__sofar.selection?.month??new Date().getMonth()+1}));
 const box=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,b:r.bottom,r:r.right,w:r.width,h:r.height}});
 const title=()=>p.locator('#daypick-title').textContent(),centerDay=()=>p.evaluate(()=>Number(document.querySelector('.flow-item.center')?.dataset.day));
 const settle=async()=>{await p.waitForFunction(()=>{const f=document.querySelector('.daypick-flow');if(!f)return false;const v=f.scrollLeft;return new Promise(r=>setTimeout(()=>r(f.scrollLeft===v&&!!document.querySelector('.flow-item.center')),160))},null,{timeout:5000});await p.waitForTimeout(250)};
 const scrollTo=sel=>p.evaluate(sel=>{const f=document.querySelector('.daypick-flow'),it=document.querySelector(sel);f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})},sel);
 await p.locator('.home-calendar-picker').click();await p.locator('.flow-stack').first().waitFor();await settle();
 // 1. Dates level: one stack per day with photos (8 days, not 26 photos)
 assert.equal(await p.locator('.daypick-grid').count(),0);assert.equal(await p.locator('.flow-stack').count(),8,'one card per day');assert.equal(await p.locator('.flow-item .daypick-photo').count(),0);
 assert.equal((await p.locator('.flow-stack .flow-cap b').first().textContent()).trim(),`${month}.1`);
 assert.equal((await p.locator('.flow-stack[data-day="14"] .flow-cap span').textContent()).trim(),'6장','count under the card');
 assert.equal(await p.locator('.flow-stack[data-day="14"] .flow-stack-back').count(),2,'a day with many photos looks like a stack');assert.equal(await p.locator('.flow-stack[data-day="3"] .flow-stack-back').count(),0,'one photo: no stack behind');
 assert.match(await p.locator('#daypick-title + p, .daypick-day-head p').first().textContent(),/눌러서 펼쳐 보기/);
 assert.equal(await p.locator('.daypick-views [aria-pressed=true]').textContent(),'넘겨 보기');
 {await p.waitForFunction(()=>window.__sofar.dayPickSlots?.[5]);const s=await p.evaluate(()=>window.__sofar.dayPickSlots);const pv=await box('#daypick-canvas'),vw=await box('.daypick-views');assert.ok(vw.y>=pv.b&&vw.y-pv.b<=24,'view switch sits right under the calendar');await p.mouse.click(s[5].x,s[5].y);await p.waitForFunction(()=>document.querySelector('.flow-item.center')?.dataset.day==='5',null,{timeout:3000}).catch(()=>assert.fail('tapping 5 on the calendar brings day 5 to the middle'));await settle();assert.ok((await title()).startsWith('5일'))}
 // arc: neighbours lower and leaning out; light tinted
 {const arc=await p.evaluate(()=>{const items=[...document.querySelectorAll('.flow-item')],c=document.querySelector('.flow-item.center'),i=items.indexOf(c);const cy=e=>{const r=e.querySelector('.flow-stack-front').getBoundingClientRect();return r.top+r.height/2},rot=e=>{const m=new DOMMatrix(getComputedStyle(e.querySelector('.flow-body')).transform);return Math.atan2(m.b,m.a)*180/Math.PI},sc=e=>new DOMMatrix(getComputedStyle(e.querySelector('.flow-body')).transform).a;return {c:cy(c),l:cy(items[i-1]),r:cy(items[i+1]),rl:rot(items[i-1]),rr:rot(items[i+1]),rc:rot(c),bigger:sc(c)>sc(items[i+1]),glow:document.querySelector('.flow-glow').style.backgroundColor}});
  assert.ok(arc.l>arc.c+3&&arc.r>arc.c+3,`neighbours sit lower on the arc (${Math.round(arc.l-arc.c)}, ${Math.round(arc.r-arc.c)})`);assert.ok(arc.rl<-4&&arc.rr>4&&Math.abs(arc.rc)<1,`lean outwards (${JSON.stringify(arc)})`);assert.ok(arc.bigger,'middle card is larger');assert.match(arc.glow,/^rgb\(/)}
 assert.ok(await p.locator('.flow-stack-card').evaluateAll(b=>b.every(e=>e.offsetHeight>=48)),'stack targets ≥48');
 {const cap=await box('.flow-item.center .flow-cap'),nav=await box('.flow-nav'),ft=await box('.daypick-footer .primary');assert.ok(cap.b<=nav.y+1,'date sits above the bar');assert.ok(nav.b<=ft.y,'bar above the footer');assert.ok(nav.h>=48&&ft.h>=48);assert.equal(Math.round((await box('.daypick-day-head h2')).x),16)}
 if(width===390)await p.screenshot({path:__dirname+'/day-flow-start.png'});
 // 2. Scrolling the row changes the day; calendar follows; ticks
 await scrollTo('.flow-stack[data-day="9"]');await settle();assert.equal(await centerDay(),9);await p.waitForFunction(()=>document.querySelector('.daypick-preview-button').getAttribute('aria-label').includes('지금 9일'));assert.ok(await p.evaluate(()=>window.__sofarHaptics.includes('select')));
 await p.getByRole('button',{name:'사진이 있는 이전 날',exact:true}).click();await settle();assert.equal(await centerDay(),5);
 // 3. Day scale: drag along it to jump fast; a bubble shows the date; arrow keys step days
 {const sb=await box('.flow-days');assert.ok(sb.h>=48);await p.mouse.move(sb.x+4,sb.y+sb.h/2);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(sb.x+sb.w*(13.5/31)*i/8,sb.y+sb.h/2);
  assert.ok(await p.locator('.flow-days.scrubbing .flow-scrub-bubble').isVisible());assert.equal((await p.locator('.flow-scrub-bubble').textContent()).trim(),`${month}.14 · 6장`);await p.mouse.up();
  await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('14일'));await settle();assert.equal(await centerDay(),14);assert.equal(await p.locator('.flow-days').getAttribute('aria-valuenow'),'14');
  const th=await box('.flow-scrub-thumb'),tick=await box('.flow-days-track i[data-day="14"]');assert.ok(Math.abs((th.x+th.w/2)-(tick.x+tick.w/2))<2,'handle sits on day 14');
  await p.locator('.flow-days').focus();await p.keyboard.press('ArrowRight');await settle();assert.equal(await centerDay(),24);await p.keyboard.press('ArrowLeft');await settle();assert.equal(await centerDay(),14)}
 // 4. Tap the card → that day's photos fan out; thumbnail strip + 날짜 button
 await p.locator('.flow-stack[data-day="14"] .flow-stack-card').click();await p.locator('.flow-stage.open').waitFor();await settle();
 assert.equal(await p.locator('.flow-item .daypick-photo').count(),6,'only day 14 photos');assert.equal(await p.locator('.flow-time-dot').count(),6,'one dot per photo on the time axis');assert.ok(await p.locator('.flow-time-label').count()>=2,'hour labels under the line');assert.equal(await p.locator('.flow-film-cell').count(),0,'no sliced thumbnail strip');assert.equal((await p.locator('.flow-item.center .flow-cap span').textContent()).trim(),'1 / 6');
 const close=p.getByRole('button',{name:'날짜 목록으로 돌아가기',exact:true});assert.ok((await close.boundingBox()).height>=48);assert.match(await p.locator('.daypick-day-head p').textContent(),/고르면 다음 날로/);
 {const tb=await box('.flow-time'),dots=await p.locator('.flow-time-dot').evaluateAll(c=>c.map(e=>{const r=e.getBoundingClientRect();return r.left+r.width/2}));assert.ok(dots.every((x,i)=>!i||x>dots[i-1]),'dots in time order');await p.mouse.move(dots[0],tb.y+tb.h/2);await p.mouse.down();await p.mouse.move(dots[3],tb.y+tb.h/2,{steps:3});
  assert.ok(await p.locator('.flow-time.scrubbing .flow-scrub-bubble img').isVisible(),'small preview in the bubble');assert.match(await p.locator('.flow-scrub-bubble').textContent(),/4 \/ 6/);await p.waitForFunction(()=>getComputedStyle(document.querySelector('.flow-item.center .flow-cap')).opacity==='0',null,{timeout:1500}).catch(()=>assert.fail('caption steps aside while dragging'));
  if(width===390)await p.screenshot({path:__dirname+'/day-flow-time-drag.png'});await p.mouse.move(dots[5],tb.y+tb.h/2,{steps:3});await p.mouse.up();await settle();
  assert.equal(await p.locator('.flow-time').getAttribute('aria-valuenow'),'6');assert.equal((await p.locator('.flow-item.center .flow-cap span').textContent()).trim(),'6 / 6','axis jumps to the 6th photo');assert.ok(await p.locator('.flow-time-dot').nth(5).evaluate(e=>e.classList.contains('on')));
  const th=await box('.flow-time .flow-scrub-thumb');assert.ok(Math.abs(th.x+th.w/2-dots[5])<2,'handle on the 6th dot')}
 if(width===390)await p.screenshot({path:__dirname+'/day-flow-open.png'});
 // 5. ‹ › while open: the other day opens in place
 await p.getByRole('button',{name:'사진이 있는 이전 날',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('9일'));await settle();assert.equal(await p.locator('.flow-item .daypick-photo').count(),2);assert.ok(await p.locator('.flow-stage.open').count());
 // 6. 날짜 → back to the cards, same day
 await close.click();await p.locator('.flow-stack').first().waitFor();await settle();assert.equal(await centerDay(),9);assert.equal(await p.locator('.flow-stack').count(),8);
 // 6b. Day 2 has a favourite taken at 12:00 (the grid lists it first): the open row runs in time order, and scrolling the row moves the time-axis handle with it
 await scrollTo('.flow-stack[data-day="2"]');await settle();await p.locator('.flow-stack[data-day="2"] .flow-stack-card').click();await p.locator('.flow-stage.open').waitFor();await settle();
 {const caps=await p.locator('.flow-item .daypick-photo').evaluateAll(b=>b.map(e=>e.getAttribute('aria-label')));assert.ok(/즐겨찾기/.test(caps[3])&&!/즐겨찾기/.test(caps[0]),`favourite sits at its time (4th), not first (${caps})`);
  const dots=await p.locator('.flow-time-dot').evaluateAll(c=>c.map(e=>{const r=e.getBoundingClientRect();return r.left+r.width/2}));
  for(const k of [2,4,1,3]){await p.evaluate(k=>{const f=document.querySelector('.daypick-flow'),it=document.querySelectorAll('.flow-item')[k];f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2})},k);await settle();await p.waitForTimeout(350);
   assert.equal(await p.locator('.flow-time').getAttribute('aria-valuenow'),String(k+1),`scrolling the row to photo ${k+1} updates the axis`);const th=await box('.flow-time .flow-scrub-thumb');assert.ok(Math.abs(th.x+th.w/2-dots[k])<2,`handle follows the row to photo ${k+1} (${Math.round(th.x+th.w/2)} vs ${Math.round(dots[k])})`);assert.ok(await p.locator('.flow-time-dot').nth(k).evaluate(e=>e.classList.contains('on')))}}
 await close.click();await p.locator('.flow-stack').first().waitFor();await settle();
 // 7. Open 3, pick → flies into the calendar, folds back, glides to the next open day; the card shows the pick
 await p.locator('.flow-stack[data-day="3"] .flow-stack-card').click();await p.locator('.flow-stage.open').waitFor();await settle();
 const midId=await p.locator('.flow-item.center .daypick-photo').getAttribute('data-id');await p.locator('.flow-item.center .daypick-photo').click();
 await p.waitForFunction(()=>document.querySelector('.daypick-preview-button').getAttribute('aria-label').includes('1일 채움'));
 await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('5일'),null,{timeout:5000});await settle();assert.equal(await centerDay(),5,'moves on to the next day with photos');
 assert.equal(await p.locator('.flow-stage.open').count(),0,'folded back to the dates');assert.ok(await p.locator('.flow-stack[data-day="3"]').evaluate(e=>e.classList.contains('picked')));assert.equal(await p.locator('.flow-stack[data-day="3"] .flow-stack-check').count(),1);
 assert.ok(await p.locator('.flow-days-track i[data-day="3"]').evaluate(e=>e.classList.contains('picked')),'picked day marked on the scale');
 // 8. Open 9, long-press → large view → 이 사진 고르기
 await p.locator('.flow-stack[data-day="9"] .flow-stack-card').click();await p.locator('.flow-stage.open').waitFor();await settle();
 const lp=await box('.flow-item.center .daypick-photo'),lpId=await p.locator('.flow-item.center .daypick-photo').getAttribute('data-id');await p.mouse.move(lp.x+lp.w/2,lp.y+lp.h/2);await p.mouse.down();await p.waitForTimeout(650);const peek=p.getByRole('dialog');await peek.waitFor();await p.mouse.up();await p.waitForTimeout(450);
 await p.getByRole('button',{name:'이 사진 고르기',exact:true}).click();await peek.waitFor({state:'detached'});await p.waitForFunction(()=>!document.querySelector('.flow-stage.open'),null,{timeout:5000});await p.waitForTimeout(1200);
 assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 2일');if(width===390)await p.screenshot({path:__dirname+'/day-flow-picked.png'});
 // 9. 모아 보기 ↔ 넘겨 보기 keeps picks and the day
 const before=await title();await p.getByRole('button',{name:'모아 보기',exact:true}).click();await p.locator('.daypick-grid').waitFor();assert.equal(await title(),before);await p.getByRole('button',{name:'넘겨 보기',exact:true}).click();await p.locator('.flow-stack').first().waitFor();await settle();assert.equal(await title(),before);
 // 10. Commit
 await p.waitForFunction(()=>!document.querySelector('.daypick-fly'));await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 assert.deepEqual(await p.evaluate(()=>Object.keys(window.__sofar.project.placements).map(Number).sort((a,b)=>a-b)),[3,9]);
 assert.deepEqual(errors,[]);checks.push(`${width}x${height} ok`);await ctx.close()}
// 11. Touch: dragging the row scrolls; dragging the day scale moves days without scrolling the page
{const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.flow-stack').first().waitFor();await p.waitForTimeout(600);
 const cdp=await ctx.newCDPSession(p),touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]}),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const fb=await p.locator('.daypick-flow').boundingBox(),y=fb.y+fb.height/2,sl0=await p.evaluate(()=>document.querySelector('.daypick-flow').scrollLeft);
 await touch('touchStart',{x:320,y});for(let i=1;i<=10;i++){await touch('touchMove',{x:320-i*25,y});await wait(16)}
 assert.ok(await p.locator('#daypick-day').evaluate(e=>getComputedStyle(e).transform==='none'),'the day section itself does not move');await touch('touchEnd');await wait(900);
 assert.ok(await p.evaluate(s=>document.querySelector('.daypick-flow').scrollLeft>s+100,sl0),'the row scrolled');
 const sb=await p.locator('.flow-days').boundingBox();await touch('touchStart',{x:sb.x+2,y:sb.y+24});for(let i=1;i<=10;i++){await touch('touchMove',{x:sb.x+sb.width*(23.5/31)*i/10,y:sb.y+24});await wait(16)}await touch('touchEnd');
 await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('24일'),null,{timeout:3000}).catch(async()=>assert.fail('scale touch → 24: '+await p.evaluate(()=>document.querySelector('#daypick-title').textContent+' '+document.querySelector('.flow-days')?.className)));
 assert.deepEqual(errors,[]);checks.push('touch ok');await ctx.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
