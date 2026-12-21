// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Calendar text color: picked in the month display sheet, saved with the project, drawn on the calendar; old projects stay white.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed}=require('./usability-fixture.cjs');
const shots=process.env.SHOTS;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 for(const size of [{width:320,height:568},{width:390,height:844}]){const ctx=await browser.newContext({viewport:size,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await seed(p);assert.equal(await p.evaluate(()=>window.__sofar.project.textColor),undefined,'old project has no color');
  // Title pixel color near the month name (9:16 seed: serif title at top center).
  const titleInk=()=>p.evaluate(()=>{const c=document.querySelector('[data-scene]'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,Math.round(c.height*.14)).data;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>700)return 'light';return null});
  assert.equal(await titleInk(),'light','default white text');
  await p.locator('[data-action=sheet][data-sheet=text]').click();await p.locator('.text-color').waitFor();
  const sw=p.locator('[data-action=draft-text-color]');assert.equal(await sw.count(),8);
  for(const b of await sw.all()){const r=await b.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=size.width,'swatch on screen')}
  assert.equal(await p.locator('[data-color="#ffffff"]').getAttribute('aria-pressed'),'true');
  await p.getByRole('button',{name:'네이비',exact:true}).click();assert.equal(await p.locator('[data-color="#1e3350"]').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('[data-color="#ffffff"]').getAttribute('aria-pressed'),'false');
  if(shots)await p.screenshot({path:`${shots}/sheet-${size.width}.png`});
  await p.locator('[data-action=done-sheet]').first().click();await p.waitForFunction(()=>window.__sofar.project.textColor==='#1e3350');await p.waitForTimeout(400);
  const hasNavy=await p.evaluate(()=>{const c=document.querySelector('[data-scene]'),d=c.getContext('2d').getImageData(0,0,c.width,Math.round(c.height*.14)).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-30)<14&&Math.abs(d[i+1]-51)<14&&Math.abs(d[i+2]-80)<14)n++;return n});
  assert.ok(hasNavy>50,'navy title drawn: '+hasNavy);
  if(shots)await p.screenshot({path:`${shots}/studio-${size.width}.png`});
  // Persisted after reload.
  await p.reload();await p.waitForFunction(()=>window.__sofar.projects?.length);assert.equal(await p.evaluate(()=>window.__sofar.projects[0].textColor),'#1e3350');
  assert.deepEqual(errors,[]);checks.push(`${size.width}x${size.height} ok`);await ctx.close()}
 console.log(checks);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
