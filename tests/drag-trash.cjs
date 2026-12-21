// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Drag-to-delete: photos in the editor (undoable) and calendar cards on home / saved list (long-press, confirm). Emulated touch + mouse in Chromium.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed,goHome}=require('./usability-fixture.cjs');
const shots=process.env.SHOTS,sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 for(const size of [{width:390,height:844},{width:320,height:568}]){const ctx=await browser.newContext({viewport:size,hasTouch:true,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const cdp=await ctx.newCDPSession(p),touch=(type,pt)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]});
  const trashCenter=async()=>{const b=await p.locator('.drag-trash-icon').boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
  const glide=async(a,z,n=8)=>{for(let i=1;i<=n;i++){await touch('touchMove',{x:a.x+(z.x-a.x)*i/n,y:a.y+(z.y-a.y)*i/n});await sleep(16)}};
  await seed(p);
  // 1) Photo on day 2 → trash.
  const {geometry}=await import('../src/core.js'),pr=await p.evaluate(()=>window.__sofar.project),c=p.locator('[data-scene]'),dim=await c.evaluate(c=>({w:c.width,h:c.height})),box=await c.boundingBox(),g=geometry(pr,dim.w,dim.h),s=g.slots.find(s=>s.day===2);
  const a={x:box.x+(dim.w*(1-g.scale)/2+(s.x+s.w/2)*g.scale)/dim.w*box.width,y:box.y+(g.top+(s.y+s.h/2)*g.scale)/dim.h*box.height};
  await touch('touchStart',a);await glide(a,{x:a.x+30,y:a.y+40},3);await p.locator('.drag-trash').waitFor();const t=await trashCenter();assert.ok(t.y+32<=size.height&&t.y>size.height*.6,'trash near bottom');
  await glide({x:a.x+30,y:a.y+40},t);assert.ok(await p.locator('.drag-trash.active').count(),'trash highlighted');assert.match(await p.locator('.drag-lift-label').textContent(),/삭제/);
  if(shots)await p.screenshot({path:`${shots}/photo-${size.width}.png`});
  await touch('touchEnd');await p.waitForFunction(()=>!window.__sofar.project.placements[2]);await p.waitForFunction(()=>!document.querySelector('.drag-trash,.drag-lift'),null,{timeout:2000});
  assert.equal(await p.evaluate(()=>window.__sofar.project.photos.some(a=>a.assetId==='qa-photo')),false);
  await p.getByRole('button',{name:'실행 취소',exact:true}).click();await p.waitForFunction(()=>window.__sofar.project.placements[2]?.assetId==='qa-photo');
  // Dropping elsewhere does not delete.
  await touch('touchStart',a);await glide(a,{x:a.x+5,y:a.y-60},4);await touch('touchEnd');await sleep(300);assert.equal(await p.evaluate(()=>window.__sofar.projects[0].photos.length),2);
  // Moving to another day: the photo itself lifts (label, source hole, target cell), then settles without a toast.
  await sleep(500);if(await p.locator('#toast:not([hidden]) [data-action=dismiss-toast]').count()){await p.locator('#toast [data-action=dismiss-toast]').click();await p.waitForFunction(()=>document.querySelector('#toast').hidden)}{const s9=g.slots.find(s=>s.day===9),b9={x:box.x+(dim.w*(1-g.scale)/2+(s9.x+s9.w/2)*g.scale)/dim.w*box.width,y:box.y+(g.top+(s9.y+s9.h/2)*g.scale)/dim.h*box.height};
   await touch('touchStart',a);await glide(a,b9,8);await p.locator('.drag-lift').waitFor();assert.equal((await p.locator('.drag-lift-label').textContent()).trim(),'9일로 이동');assert.equal(await p.locator('.drag-source').count(),1);assert.ok(await p.locator('.drag-target.shown').count());
   const lb=await p.locator('.drag-lift').boundingBox();assert.ok(lb.y+lb.height<=b9.y,'lifted photo stays above the finger');if(shots)await p.screenshot({path:`${shots}/lift-${size.width}.png`});
   await touch('touchEnd');await p.waitForFunction(()=>window.__sofar.project.placements[9]?.assetId==='qa-photo'&&!window.__sofar.project.placements[2]);await p.waitForFunction(()=>!document.querySelector('.drag-lift,.drag-source,.drag-target'),null,{timeout:2000});
   assert.ok(!/옮겼/.test(await p.locator('#toast').textContent()),'no popup after a move');assert.match(await p.locator('#drag-live').textContent(),/9일로 옮겼어요/);assert.ok(await p.evaluate(()=>['light','select'].every(k=>window.__sofarHaptics.includes(k))));
   await p.getByRole('button',{name:'실행 취소',exact:true}).click();await p.waitForFunction(()=>window.__sofar.project.placements[2]?.assetId==='qa-photo')}
  // 2) Home card: long-press → trash → confirm → cancel keeps it.
  await goHome(p);const item=p.locator('.home-recent-item');await p.waitForFunction(()=>document.querySelector('.home-recent-item canvas')?.width>0);const ib=await item.boundingBox(),h={x:ib.x+40,y:ib.y+ib.height/2};
  await touch('touchStart',h);await sleep(500);await p.locator('.card-drag-ghost').waitFor();const t2=await trashCenter();await glide(h,t2);assert.ok(await p.locator('.card-drag-ghost.over-trash').count());
  if(shots)await p.screenshot({path:`${shots}/card-${size.width}.png`});
  await touch('touchEnd');await p.locator('.decision-card').waitFor();await p.locator('.decision-card button',{hasText:'취소'}).click();await sleep(300);
  assert.equal(await p.evaluate(()=>window.__sofar.page),'home','long-press drag does not open the calendar');assert.equal(await p.evaluate(()=>window.__sofar.projects.length),1);
  // Long-press released without reaching the trash: nothing happens.
  await touch('touchStart',h);await sleep(500);await glide(h,{x:h.x+10,y:h.y-80},3);await touch('touchEnd');await sleep(300);assert.equal(await p.locator('.decision-card').count(),0);assert.equal(await p.evaluate(()=>window.__sofar.page),'home');
  // Quick tap still opens.
  await item.tap();await p.waitForFunction(()=>window.__sofar.page==='studio');
  // 3) Saved list with mouse: hold, drag to trash, confirm delete.
  await goHome(p);await p.getByRole('button',{name:'최근 편집 전체 보기',exact:true}).click();await p.locator('.drag-delete-hint').waitFor();
  const rb=await p.locator('.record-card>button').first().boundingBox(),m={x:rb.x+rb.width/2,y:rb.y+rb.height/3};
  await p.mouse.move(m.x,m.y);await p.mouse.down();await sleep(500);await p.locator('.card-drag-ghost').waitFor();const t3=await trashCenter();await p.mouse.move(t3.x,t3.y,{steps:8});await p.mouse.up();
  await p.locator('.decision-card button',{hasText:'삭제'}).first().click();await p.waitForFunction(()=>window.__sofar.projects.length===0);
  assert.deepEqual(errors,[]);checks.push(`${size.width}x${size.height} ok`);await ctx.close()}
 console.log(checks,'(emulated touch in Chromium; physical iPhone NOT RUN)');await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
