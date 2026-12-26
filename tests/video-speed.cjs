// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Video speed: the ready video sheet offers 느리게 / 보통 / 빠르게 / 아주 빠르게; a tap remakes the video at that speed,
// the length shown changes, and the choice is kept with the calendar.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed,openFirstRecord}=require('./usability-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 for(const size of [{width:320,height:568},{width:390,height:844}]){const ctx=await browser.newContext({viewport:size,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await seed(p);
  // more photos so the speed visibly changes the length
  await p.evaluate(async()=>{const s=window.__sofar;for(const d of [5,9,12,16,20,24,28])s.project.placements[d]={assetId:'qa-photo',crop:null}});
  const seconds=()=>p.evaluate(()=>Number((/([\d.]+)초/.exec(document.querySelector('.video-line')?.textContent||'')||[])[1]));
  await p.locator('[data-action=save-one][data-kind=video]').click();await p.locator('.save-result-preview video').waitFor({timeout:180000});
  const speeds=p.locator('[data-action=video-speed]');assert.equal(await speeds.count(),4);assert.equal(await p.getByRole('button',{name:'보통',exact:true}).getAttribute('aria-pressed'),'true');
  for(const b of await speeds.all()){const r=await b.boundingBox();assert.ok(r.height>=44&&r.x>=0&&r.x+r.width<=size.width,'speed button fits')}
  assert.equal(await p.evaluate(()=>{const s=document.querySelector('#modal-root .sheet');return s.scrollHeight<=s.clientHeight+1}),true,'sheet fits without scrolling');
  const normal=await seconds();const firstVideo=await p.locator('.save-result-preview video').getAttribute('src');
  await p.getByRole('button',{name:'빠르게',exact:true}).click();await p.waitForFunction(src=>{const v=document.querySelector('.save-result-preview video');return v&&v.getAttribute('src')!==src},firstVideo,{timeout:180000});
  const fast=await seconds();assert.ok(fast<normal,`faster video is shorter (${fast} < ${normal})`);assert.equal(await p.evaluate(()=>window.__sofar.project.speed),1.5);assert.equal(await p.getByRole('button',{name:'빠르게',exact:true}).getAttribute('aria-pressed'),'true');
  const remade=async name=>{const before=await p.locator('.save-result-preview video').getAttribute('src');await p.getByRole('button',{name,exact:true}).click();await p.waitForFunction(src=>{const v=document.querySelector('.save-result-preview video');return !window.__sofar.busy&&v&&v.getAttribute('src')!==src},before,{timeout:180000})};
  await remade('느리게');assert.equal(await p.evaluate(()=>window.__sofar.project.speed),.5);
  const slow=await seconds();assert.ok(slow>normal,`slower video is longer (${slow} > ${normal})`);
  await remade('보통');assert.equal(await p.evaluate(()=>window.__sofar.project.speed),undefined);
  assert.equal(await seconds(),normal,'보통 returns to the original length and stores no speed');
  await remade('빠르게');await p.waitForTimeout(600);
  await p.reload();await p.waitForFunction(()=>window.__sofar?.page);if(await p.evaluate(()=>window.__sofar.page)!=='studio')await openFirstRecord(p);
  assert.equal(await p.evaluate(()=>window.__sofar.project.speed),1.5,'speed kept after reload');
  assert.deepEqual(errors,[]);checks.push(`${size.width}×${size.height}: speeds fit, remake the video (${normal}s → fast ${fast}s, slow ${slow}s) and persist`);await ctx.close()}
 await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
