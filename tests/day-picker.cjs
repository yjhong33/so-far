// Day-by-day photo picker (iPhone app). The native LookbackPhotos plugin is replaced by an in-page mock,
// so this checks the web UI and data flow only. Real PhotoKit/iPhone behaviour is NOT covered here.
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
for(const [width,height] of [[390,844],[320,568]]){const ctx=await browser.newContext({viewport:{width,height}});await ctx.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));await ctx.addInitScript(mock);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const {year,month}=await p.evaluate(()=>({year:window.__sofar.selection?.year??new Date().getFullYear(),month:window.__sofar.selection?.month??new Date().getMonth()+1}));
 const box=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),b:Math.round(r.bottom),r:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height)}});
 // 1. Home calendar opens the day picker, starting with a permission explanation (no system prompt yet)
 await p.locator('.home-calendar-picker').click();await p.getByRole('heading',{name:'날짜별로 사진을 모아 보여드릴게요'}).waitFor();
 assert.equal(await p.evaluate(()=>window.__sofar.page),'daypick');assert.equal(await p.locator('.daypick-message .primary,.daypick-footer .primary').count(),1,'one primary action on the permission screen');
 assert.equal((await box('.daypick-message-copy h2')).x,16);assert.ok((await box('.daypick-footer .primary')).h>=48);
 if(width===390)await p.screenshot({path:__dirname+'/day-picker-ask.png'});
 await p.getByRole('button',{name:'사진 보관함 열기',exact:true}).click();await p.locator('.daypick-grid .daypick-photo').first().waitFor();
 // 2. Day strip and first day
 const chips=p.locator('.daypick-chip');assert.equal(await chips.count(),new Date(year,month,0).getDate());assert.equal(await p.locator('.daypick-chip[aria-current=date]').getAttribute('data-day'),'1');assert.equal(await p.locator('.daypick-chip[data-day="4"]').isDisabled(),true,'days without photos are not selectable');
 assert.equal(await p.locator('.daypick-photo').count(),3);assert.equal((await box('.daypick-chip')).x,16);assert.equal((await box('.daypick-grid')).x,16);assert.equal((await box('.daypick-day-head h2')).x,16);
 assert.ok(await p.locator('.daypick-chip,.daypick-photo').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=48)),'targets ≥48');
 assert.equal(await p.locator('.daypick-footer .primary').isDisabled(),true);
 await p.waitForFunction(()=>[...document.querySelectorAll('.daypick-photo img')].every(i=>i.src.startsWith('data:image')));
 // 3. Pick → automatic move to the next day with photos
 await p.locator('.daypick-photo').nth(1).click();assert.equal(await p.locator('.daypick-photo').nth(1).getAttribute('aria-pressed'),'true');
 await p.waitForFunction(()=>document.querySelector('.daypick-chip[aria-current=date]')?.dataset.day==='2');
 assert.equal(await p.locator('.daypick-chip[data-day="1"]').getAttribute('data-state'),'picked');assert.equal(await p.locator('.daypick-chip[data-day="1"] img').count(),1,'picked day shows its photo in the strip');
 assert.equal(await p.locator('.daypick-photo').first().getAttribute('data-id'),'p2-3','favorites come first');assert.equal(await p.locator('.daypick-photo .daypick-fav').count(),1);
 if(width===390){await p.waitForTimeout(300);await p.screenshot({path:__dirname+'/day-picker-pick.png'})}
 await p.locator('.daypick-photo').first().click();await p.waitForFunction(()=>document.querySelector('.daypick-chip[aria-current=date]')?.dataset.day==='3');
 await p.getByRole('button',{name:'건너뛰기',exact:true}).click();await p.waitForFunction(()=>document.querySelector('.daypick-chip[aria-current=date]')?.dataset.day==='5');assert.equal(await p.locator('.daypick-chip[data-day="3"]').getAttribute('data-state'),'skipped');
 assert.equal(await p.locator('.daypick-photo').last().getAttribute('data-id'),'p5-0','screenshots go last');
 await p.locator('.daypick-photo').nth(2).click();await p.waitForFunction(()=>document.querySelector('.daypick-chip[aria-current=date]')?.dataset.day==='9');
 assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 3일');
 // 4. Changing a picked day: tap its chip, tap the photo again to undo
 await p.locator('.daypick-chip[data-day="1"]').click();assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').getAttribute('data-id'),'p1-1');await p.locator('.daypick-photo[aria-pressed=true]').click();assert.equal(await p.locator('.daypick-photo[aria-pressed=true]').count(),0);await p.waitForTimeout(600);assert.equal(await p.locator('.daypick-chip[aria-current=date]').getAttribute('data-day'),'1','undo does not jump away');assert.equal((await p.locator('.daypick-footer .primary').textContent()).trim(),'달력에 넣기 · 2일');
 // 5. Leaving with picks asks first
 await p.getByRole('button',{name:'뒤로',exact:true}).click();await p.getByText('사진 고르기를 그만할까요?').waitFor();await p.getByRole('button',{name:'계속 고르기',exact:true}).click();assert.equal(await p.evaluate(()=>window.__sofar.page),'daypick');
 // 6. Commit → calendar with the picked photos on their days
 await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const pr=await p.evaluate(()=>{const p=window.__sofar.project;return {days:Object.keys(p.placements).map(Number).sort((a,b)=>a-b),keys:p.photos.map(a=>a.dateKey).sort(),count:p.photos.length}});
 assert.deepEqual(pr.days,[2,5]);assert.equal(pr.count,2);assert.deepEqual(pr.keys,[`${year}-${String(month).padStart(2,'0')}-02`,`${year}-${String(month).padStart(2,'0')}-05`]);
 // 7. From the editor: 사진 추가 → picker (already allowed); a filled day is marked and replaced when re-picked
 const before=await p.evaluate(()=>window.__sofar.project.placements[2].assetId);
 await p.locator('.production-toolbar [data-action=day-picker]').click();await p.locator('.daypick-photo').first().waitFor();assert.equal(await p.locator('.daypick-chip[aria-current=date]').getAttribute('data-day'),'1');
 await p.locator('.daypick-chip[data-day="2"]').click();assert.match(await p.locator('.daypick-day-head p').textContent(),/이미 넣은 사진이 있어요/);await p.locator('.daypick-photo').nth(4).click();
 await p.locator('.daypick-footer .primary').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 const after=await p.evaluate(()=>({id:window.__sofar.project.placements[2].assetId,n:window.__sofar.project.photos.length,projects:window.__sofar.projects.length}));assert.notEqual(after.id,before,'re-picked photo becomes that day’s photo');assert.equal(after.n,3);assert.equal(after.projects,1,'adds to the same calendar');
 // 8. Saving in the app goes through the native share sheet
 await p.locator('[data-action=save-one][data-kind=image]').click();await p.waitForFunction(()=>window.__lookbackPhotosMock.shares.length>0,null,{timeout:120000});assert.match(await p.evaluate(()=>window.__lookbackPhotosMock.shares[0].filename),/^Lookback-.*\.png$/);
 assert.deepEqual(errors,[]);checks.push(`${width}x${height} ok`);await ctx.close()}
// 9. Denied access: explain and offer Settings, plus the manual file picker
{const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','denied')});await ctx.addInitScript(mock);const p=await ctx.newPage();await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.getByRole('heading',{name:'사진 보관함 접근이 꺼져 있어요'}).waitFor();await p.getByRole('button',{name:'설정 열기',exact:true}).click();assert.ok(await p.evaluate(()=>window.__lookbackPhotosMock.calls.includes('settings')));assert.equal(await p.locator('.daypick-files input[type=file]').count(),1);await p.screenshot({path:__dirname+'/day-picker-denied.png'});checks.push('denied state ok');await ctx.close()}
// 10. Plain browser (no native plugin): the home calendar still opens the file picker
{const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));const p=await ctx.newPage();await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');const chooser=p.waitForEvent('filechooser');await p.locator('.home-calendar-picker').click();await(await chooser).setFiles([]);assert.equal(await p.evaluate(()=>window.__sofar.page),'home');checks.push('web keeps the file picker');await ctx.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
