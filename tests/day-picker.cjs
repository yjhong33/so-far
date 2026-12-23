// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Day-by-day photo picker (iPhone app). The native LookbackPhotos plugin is replaced by an in-page mock,
// so this checks the web UI and data flow only. Grid view (모아 보기); the date flow is in tests/day-flow.cjs. Real PhotoKit/iPhone behaviour is NOT covered here.
const assert=require('node:assert/strict');const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const mock=()=>{let status=localStorage.getItem('mock.status')||'notDetermined';const plan={1:3,2:5,3:1,5:4,9:2,14:6,24:2,25:3};const draw=(id,size)=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))%360;g.fillStyle=`hsl(${h} 50% 50%)`;g.fillRect(0,0,size,size);g.fillStyle='#fff';g.font=`${Math.round(size/5)}px sans-serif`;g.fillText(id,size*.08,size*.6);return c.toDataURL('image/jpeg',.8)};
 window.__lookbackPhotosMock={calls:[],shares:[],
  async status(){return {status}},
  async requestAccess(){status=localStorage.getItem('mock.grant')||'authorized';localStorage.setItem('mock.status',status);return {status}},
  async monthPhotos({year,month}){this.calls.push('month');const photos=[];for(const [d,c] of Object.entries(plan))for(let i=0;i<c;i++)photos.push({id:`p${d}-${i}`,day:+d,time:new Date(year,month-1,+d,9+i).getTime(),favorite:d==='2'&&i===3,screenshot:d==='5'&&i===0});return {photos,status}},
  async thumbnails({ids}){this.calls.push('thumbs:'+ids.length);const items={};for(const id of ids)items[id]=draw(id,96);return {items}},
  async image({id}){this.calls.push('image:'+id);return {dataUrl:draw(id,640),width:640,height:640}},
  async manageLimited(){return {status}},
  async openSettings(){this.calls.push('settings');return {opened:true}},
  async shareFile({data,filename}){this.shares.push({filename,size:data.length});return {completed:true}}}};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const checks=[];
for(const [width,height] of [[390,844],[320,568]]){const ctx=await browser.newContext({viewport:{width,height}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('lookback.dayView','grid')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const {year,month}=await p.evaluate(()=>({year:window.__sofar.selection?.year??new Date().getFullYear(),month:window.__sofar.selection?.month??new Date().getMonth()+1}));
 const box=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),b:Math.round(r.bottom),r:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height)}});
 // 1. Home calendar opens the day picker, starting with a permission explanation (no system prompt yet)
 await p.locator('.home-calendar-picker').click();await p.getByRole('heading',{name:'날짜별로 사진을 모아 보여드릴게요'}).waitFor();
 assert.equal(await p.evaluate(()=>window.__sofar.page),'daypick');assert.equal(await p.locator('.daypick-message .primary,.daypick-footer .primary').count(),1,'one primary action on the permission screen');
 assert.equal((await box('.daypick-message-copy h2')).x,16);assert.ok((await box('.daypick-footer .primary')).h>=48);
 if(width===390)await p.screenshot({path:__dirname+'/day-picker-ask.png'});
 await p.getByRole('button',{name:'사진 보관함 열기',exact:true}).click();await p.locator('.daypick-grid .daypick-photo').first().waitFor();
 // 2. Calendar preview on top, first day with photos below
 await p.waitForFunction(()=>!!window.__sofar.dayPickSlots);const slots=()=>p.evaluate(()=>window.__sofar.dayPickSlots);const pixel=day=>p.evaluate(day=>{const s=window.__sofar.dayPickSlots[day],c=document.querySelector('#daypick-canvas');return [...c.getContext('2d').getImageData(s.px,s.py,1,1).data].slice(0,3)},day);
 const preview=await box('#daypick-canvas');assert.ok(preview.h>=120&&preview.w<=width-32,'preview fits with 16px sides');assert.equal(Object.keys(await slots()).length,new Date(year,month,0).getDate(),'every date of the month is on the preview');
 assert.match(await p.locator('.daypick-preview-button').getAttribute('aria-label'),/0일 채움, 지금 1일. 날짜를 누르면 그 날로 이동/);
 assert.equal(await p.locator('.daypick-photo').count(),3);assert.equal((await box('.daypick-grid')).x,16);assert.equal((await box('.daypick-day-head h2')).x,16);
 assert.ok(await p.locator('.daypick-photo,.daypick-nav button').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=48)),'targets ≥48');
 assert.equal(await p.getByRole('button',{name:'사진이 있는 이전 날'}).isDisabled(),true);assert.equal(await p.locator('.daypick-footer .primary').isDisabled(),true);
 await p.waitForFunction(()=>[...document.querySelectorAll('.daypick-photo img')].every(i=>i.src.startsWith('data:image')));const emptyDay1=await pixel(1);
 // 3. Pick → the photo appears on the calendar, then the next day with photos opens
 await p.locator('.daypick-photo').nth(1).click();assert.equal(await p.locator('.daypick-photo').nth(1).getAttribute('aria-pressed'),'true');
 await p.waitForFunction(()=>document.querySelector('.daypick-preview-button')?.getAttribute('aria-label').includes('1일 채움'));await p.waitForFunction(([e])=>{const s=window.__sofar.dayPickSlots?.[1],c=document.querySelector('#daypick-canvas');if(!s||!c)return false;const d=[...c.getContext('2d').getImageData(s.px,s.py,1,1).data].slice(0,3);return d.some((v,i)=>v!==e[i])},[emptyDay1],{timeout:5000}).catch(()=>assert.fail('picked photo is drawn on day 1'));
 await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('2일'));
 assert.equal(await p.locator('.daypick-photo').first().getAttribute('data-id'),'p2-3','favorites come first');assert.equal(await p.locator('.daypick-photo .daypick-fav').count(),1);
 if(width===390){await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/day-picker-pick.png'})}
 await p.locator('.daypick-photo').first().click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('3일'));
 await p.getByRole('button',{name:'사진이 있는 다음 날'}).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('5일'));
 assert.equal(await p.locator('.daypick-photo').last().getAttribute('data-id'),'p5-0','screenshots go last');
 await p.locator('.daypick-photo').nth(2).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('9일'),null,{timeout:5000});
 assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 3일');
 // 4. Tap a date on the calendar → that day opens right here; two fingers apart → the whole calendar enlarged; tap a date there to jump; tap the picked photo again to undo
 assert.equal(await p.locator('.daypick-preview-hint').count(),1,'first-time hint on the preview');
 const openZoom=async()=>{await p.evaluate(()=>{const b=document.querySelector('.daypick-preview-button'),r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,t=(id,dx)=>new Touch({identifier:id,target:b,clientX:cx+dx,clientY:cy}),fire=(type,list)=>b.dispatchEvent(new TouchEvent(type,{touches:list,targetTouches:list,changedTouches:list,bubbles:true,cancelable:true}));fire('touchstart',[t(1,-20),t(2,20)]);fire('touchmove',[t(1,-40),t(2,40)]);fire('touchend',[])})};
 {const at=async day=>{const s=(await slots())[day];await p.mouse.click(s.x,s.y)};await at(14);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('14일'));assert.equal(await p.locator('.daypick-zoom').count(),0,'a tap does not enlarge');await p.waitForFunction(()=>!document.querySelector('.daypick-preview-hint'));
  await at(4);await p.waitForFunction(()=>/4일에는 찍은 사진이 없어요/.test(document.querySelector('#toast')?.textContent||''));assert.ok((await p.locator('#daypick-title').textContent()).startsWith('14일'),'a date without photos stays put');
  await at(9);await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('9일'));assert.equal(await p.evaluate(()=>localStorage.getItem('lookback.previewTapHint')),'1')}
 const zoom=p.getByRole('dialog',{name:`${month}월 달력`}),zoomSlots=()=>p.evaluate(()=>window.__sofar.dayPickZoomSlots);
 await openZoom();await zoom.waitFor();await p.waitForFunction(()=>window.__sofar.dayZoom?.fresh===false&&!document.querySelector('.daypick-zoom.entering'));
 const zs=await p.evaluate(()=>{const r=document.querySelector('#daypick-zoom-canvas').getBoundingClientRect(),st=document.querySelector('.daypick-zoom-stage').getBoundingClientRect();return {area:r.width*r.height,s:window.__sofar.dayZoom.s,transform:getComputedStyle(document.querySelector('#daypick-zoom-canvas')).transform,stage:{x:st.left,w:st.width}}});
 assert.ok(zs.area>=preview.w*preview.h*1.4,`enlarged view is clearly bigger (${Math.round(zs.area)} vs ${preview.w*preview.h})`);assert.ok(zs.s>=1.5,'a landscape calendar opens zoomed in');{const m=zs.transform.match(/matrix\(([^)]+)\)/)?.[1].split(',').map(Number);assert.ok(m&&m[1]===0&&m[2]===0,'not rotated')}assert.equal(Math.round(zs.stage.x),16,'stage keeps 16px sides');
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),'닫기');assert.equal(await p.evaluate(()=>document.querySelector('#app').inert),true);
 assert.equal((await box('#daypick-zoom-title')).x,16);assert.ok((await box('.daypick-zoom-head button')).h>=48);
 const zc=await zoomSlots(),cur=await p.evaluate(()=>Number(document.querySelector('#daypick-title').textContent.match(/\d+/)[0]));assert.equal(Object.keys(zc).length,new Date(year,month,0).getDate());assert.ok(zc[1].y<zc[28].y&&zc[1].x<zc[3].x,'calendar is upright');
 {const st=await box('.daypick-zoom-stage'),c=zc[cur];assert.ok(Math.abs(c.x-(st.x+st.w/2))<st.w/4&&Math.abs(c.y-(st.y+st.h/2))<st.h/3,'zoom starts around the current day')}
 if(width===390){await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/day-picker-zoom.png'})}
 {const st=await box('.daypick-zoom-stage');await p.mouse.move(st.x+st.w/2,st.y+st.h/2);await p.mouse.wheel(0,2000);await p.waitForFunction(()=>window.__sofar.dayZoom?.s===1,null,{timeout:3000});await p.mouse.wheel(0,-200);await p.waitForFunction(()=>window.__sofar.dayZoom?.s>1.3,null,{timeout:3000})}
 await p.keyboard.press('Escape');await zoom.waitFor({state:'detached'});assert.equal(await p.evaluate(()=>document.activeElement.className),'daypick-preview-button');assert.equal(await p.evaluate(()=>document.querySelector('#app').inert),false);
 await p.locator('.daypick-preview-button').focus();await p.keyboard.press('Enter');await zoom.waitFor();await p.waitForFunction(()=>window.__sofar.dayZoom?.fresh===false);{const st=await box('.daypick-zoom-stage');await p.mouse.move(st.x+st.w/2,st.y+st.h/2);await p.mouse.wheel(0,2000);await p.waitForFunction(()=>window.__sofar.dayZoom?.s===1,null,{timeout:3000})}
 const z4=(await zoomSlots())[4];await p.mouse.click(z4.x,z4.y);await p.waitForTimeout(250);assert.equal(await zoom.count(),1,'a date without photos keeps the view open');
 const z1=(await zoomSlots())[1];await p.mouse.click(z1.x,z1.y);await zoom.waitFor({state:'detached'});await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('1일'));
 await openZoom();await zoom.waitFor();await p.getByRole('button',{name:'닫기',exact:true}).click();await zoom.waitFor({state:'detached'});
 assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').getAttribute('data-id'),'p1-1');await p.locator('.daypick-photo[aria-pressed=true]').click();assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').count(),0);await p.waitForTimeout(700);assert.ok((await p.locator('#daypick-title').textContent()).startsWith('1일'),'undo does not jump away');assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 2일');
 await p.waitForFunction(()=>document.querySelector('.daypick-preview-button')?.getAttribute('aria-label').includes('2일 채움'));
 // 5. Leaving with picks asks first
 await p.getByRole('button',{name:'뒤로',exact:true}).click();await p.getByText('사진 고르기를 그만할까요?').waitFor();await p.getByRole('button',{name:'계속 고르기',exact:true}).click();assert.equal(await p.evaluate(()=>window.__sofar.page),'daypick');
 // 6. Commit → calendar with the picked photos on their days
 await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const pr=await p.evaluate(()=>{const p=window.__sofar.project;return {days:Object.keys(p.placements).map(Number).sort((a,b)=>a-b),keys:p.photos.map(a=>a.dateKey).sort(),count:p.photos.length}});
 assert.deepEqual(pr.days,[2,5]);assert.equal(pr.count,2);assert.deepEqual(pr.keys,[`${year}-${String(month).padStart(2,'0')}-02`,`${year}-${String(month).padStart(2,'0')}-05`]);
 // 7. From the editor: 사진 추가 → picker (already allowed); a filled day is marked and replaced when re-picked
 const before=await p.evaluate(()=>window.__sofar.project.placements[2].assetId);
 await p.locator('.production-toolbar [data-action=day-picker]').click();await p.locator('.daypick-photo').first().waitFor();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('1일'));await p.waitForFunction(()=>!!window.__sofar.dayPickSlots);
 await p.getByRole('button',{name:'사진이 있는 다음 날'}).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('2일'));assert.match(await p.locator('.daypick-day-head p').textContent(),/고르면 바뀌어요/);await p.locator('.daypick-photo').nth(4).click();
 await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const after=await p.evaluate(()=>({id:window.__sofar.project.placements[2].assetId,n:window.__sofar.project.photos.length,projects:window.__sofar.projects.length}));assert.notEqual(after.id,before,'re-picked photo becomes that day’s photo');assert.equal(after.n,3);assert.equal(after.projects,1,'adds to the same calendar');
 // 8. Saving in the app goes through the native share sheet
 await p.locator('[data-action=save-one][data-kind=image]').click();await p.locator('.save-result-actions [data-action=share]').click({timeout:120000});await p.waitForFunction(()=>window.__lookbackPhotosMock.shares.length>0,null,{timeout:120000});assert.match(await p.evaluate(()=>window.__lookbackPhotosMock.shares[0].filename),/^Lookback-.*\.png$/);
 assert.deepEqual(errors,[]);checks.push(`${width}x${height} ok`);await ctx.close()}
// 9. Denied access: explain and offer Settings, plus the manual file picker
{const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('lookback.dayView','grid');localStorage.setItem('mock.status','denied')});await ctx.addInitScript(mock);const p=await ctx.newPage();await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.getByRole('heading',{name:'사진 보관함 접근이 꺼져 있어요'}).waitFor();await p.getByRole('button',{name:'설정 열기',exact:true}).click();assert.ok(await p.evaluate(()=>window.__lookbackPhotosMock.calls.includes('settings')));assert.equal(await p.locator('.daypick-files input[type=file]').count(),1);await p.screenshot({path:__dirname+'/day-picker-denied.png'});checks.push('denied state ok');await ctx.close()}
// 11. Touch (iPhone-like): swipe between days, the day follows the finger; long-press opens a preview instead of the system image menu
{const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('lookback.dayView','grid');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.daypick-grid .daypick-photo').first().waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.daypick-photo img')].every(i=>i.src.startsWith('data:image')));
 const cdp=await ctx.newCDPSession(p),touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]}),wait=ms=>new Promise(r=>setTimeout(r,ms)),title=()=>p.locator('#daypick-title').textContent();
 const sb=await p.locator('#daypick-day').boundingBox(),y=sb.y+sb.height*.6;
 // swipe left → next day with photos (2일)
 await touch('touchStart',{x:300,y});for(let i=1;i<=6;i++){await touch('touchMove',{x:300-i*30,y});await wait(16)}
 assert.ok(await p.locator('#daypick-day .daypick-grid').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41<-100),'the day follows the finger');
 await touch('touchEnd');await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('2일'));
 // short swipe right springs back on the same day
 await wait(500);await touch('touchStart',{x:100,y});await touch('touchMove',{x:120,y});await wait(60);await touch('touchMove',{x:140,y});await wait(200);await touch('touchEnd');await wait(500);assert.ok((await title()).startsWith('2일'),'a short swipe springs back');
 // swipe right → previous day; swiping past the first day only rubber-bands
 await touch('touchStart',{x:100,y});for(let i=1;i<=6;i++){await touch('touchMove',{x:100+i*30,y});await wait(16)}await touch('touchEnd');await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('1일'));
 await wait(500);await touch('touchStart',{x:100,y});for(let i=1;i<=6;i++){await touch('touchMove',{x:100+i*30,y});await wait(16)}assert.ok(await p.locator('#daypick-day .daypick-grid').evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41<80),'rubber-band at the first day');await touch('touchEnd');await wait(500);assert.ok((await title()).startsWith('1일'));
 assert.ok(await p.evaluate(()=>window.__sofarHaptics.includes('select')),'day change ticks');
 // long-press a photo → preview dialog; it does not pick; 고르기 picks
 await p.waitForFunction(()=>[...document.querySelectorAll('.daypick-photo img')].every(i=>i.src.startsWith('data:image')));const tb=await p.locator('.daypick-photo').nth(1).boundingBox(),tc={x:tb.x+tb.width/2,y:tb.y+tb.height/2};
 await touch('touchStart',tc);await wait(650);const peek=p.getByRole('dialog');await peek.waitFor();await touch('touchEnd');await wait(450);
 assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').count(),0,'long-press does not pick');assert.equal(await peek.count(),1,'preview stays after release');assert.match(await peek.textContent(),/이 사진 고르기/);
 assert.ok((await p.locator('.daypick-peek-photo').boundingBox()).width>tb.width*2,'preview is large');assert.equal(await p.evaluate(()=>document.querySelector('#app').inert),true);assert.ok(await p.evaluate(()=>window.__sofarHaptics.includes('medium')));
 await p.screenshot({path:__dirname+'/day-picker-peek.png'});
 await p.keyboard.press('Escape');await peek.waitFor({state:'detached'});assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').count(),0);
 await touch('touchStart',tc);await wait(650);await peek.waitFor();await touch('touchEnd');await wait(450);await p.getByRole('button',{name:'이 사진 고르기',exact:true}).click();await peek.waitFor({state:'detached'});
 await p.waitForFunction(()=>document.querySelector('.daypick-photo[aria-pressed=true]')?.dataset.id==='p1-1'||document.querySelector('#daypick-title')?.textContent.startsWith('2일'));assert.ok(await p.evaluate(()=>window.__sofarHaptics.includes('light')),'pick taps lightly');
 await p.waitForFunction(()=>document.querySelector('.daypick-preview-button')?.getAttribute('aria-label').includes('1일 채움'));await p.waitForFunction(()=>!document.querySelector('.daypick-fly'),null,{timeout:2000});
 assert.equal(await p.locator('.daypick-photo img').first().evaluate(i=>getComputedStyle(i).webkitTouchCallout||getComputedStyle(i).getPropertyValue('-webkit-touch-callout')||'none'),'none');
 assert.deepEqual(errors,[]);checks.push('touch swipe/peek ok');await ctx.close()}
// 10. Plain browser (no native plugin): the home calendar still opens the file picker
{const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('lookback.dayView','grid')});const p=await ctx.newPage();await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const chooser=p.waitForEvent('filechooser');await p.locator('.home-calendar-picker').click();await(await chooser).setFiles([]);assert.equal(await p.evaluate(()=>window.__sofar.page),'home');checks.push('web keeps the file picker');await ctx.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
