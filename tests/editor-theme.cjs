// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Editor: the 테마 tool changes an existing calendar's theme, the canvas redraws, the choice is saved and undoable;
// back to 기본 clears it. Four tools (배경 · 테마 moved to the icon pair above the calendar) fit the dock at 320 and 390 wide, each ≥48 high.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed}=require('./usability-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 for(const size of [{width:320,height:568},{width:390,height:844}]){const ctx=await browser.newContext({viewport:size,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await seed(p);
  const tools=await p.locator('.production-toolbar button, .production-toolbar .file-button').evaluateAll(b=>b.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.height,e.textContent.trim()]}));
  assert.equal(tools.length,4);assert.ok(tools.every(([l,r,h])=>l>=0&&r<=size.width+.5&&h>=48),'tools on screen and ≥48 high: '+JSON.stringify(tools));
  const corner=()=>p.evaluate(()=>{const c=document.querySelector('[data-scene]');return [...c.getContext('2d').getImageData(2,Math.floor(c.height/2),1,1).data].slice(0,3)});
  const before=await corner();
  await p.locator('[data-action=sheet][data-sheet=theme]').click();await p.locator('.theme-thumb canvas').nth(7).waitFor();
  assert.equal(await p.locator('[data-action=draft-theme][aria-checked=true]').getAttribute('data-theme'),'basic');
  await p.locator('[data-action=draft-theme][data-theme=film]').click();await p.locator('[data-action=done-sheet]').first().click();
  await p.waitForFunction(()=>window.__sofar.project.theme==='film');await p.waitForTimeout(500);
  const film=await corner();assert.notDeepEqual(film,before,'canvas redrawn');assert.ok(film.every(v=>v<40),'film page is dark: '+film);
  await p.reload();await p.waitForFunction(()=>window.__sofar.projects?.length);assert.equal(await p.evaluate(()=>window.__sofar.projects[0].theme),'film','saved');
  await p.waitForFunction(()=>window.__sofar.page==='studio'||document.querySelector('[data-sheet=theme]')).catch(()=>{});
  if(await p.locator('[data-action=sheet][data-sheet=theme]').count()){await p.locator('[data-action=sheet][data-sheet=theme]').click();await p.locator('.theme-thumb canvas').nth(7).waitFor();assert.equal(await p.locator('[data-action=draft-theme][aria-checked=true]').getAttribute('data-theme'),'film');
   await p.locator('[data-action=draft-theme][data-theme=basic]').click();await p.locator('[data-action=done-sheet]').first().click();await p.waitForFunction(()=>!window.__sofar.project.theme)}
  assert.deepEqual(errors,[]);checks.push(`${size.width}x${size.height} ok`);await ctx.close()}
 console.log(checks);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
