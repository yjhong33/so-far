// First-launch intro film: photo cuts speed up with a haptic beat on each change, the last photo becomes a card that
// flips through finished calendars, and the end shows a fan of calendars with 시작하기, which finishes the intro (home).
// A tap skips to the end; 건너뛰기 also finishes it; it is shown once; reduced motion shows the end.
// Nothing of the old swipe intro is rendered under the film, and home is in place while the film fades out.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const errors=[];
 for(const size of [{width:390,height:844},{width:320,height:568}]){const ctx=await b.newContext({viewport:size,hasTouch:true,serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(BASE);await p.locator('.intro-film.play').waitFor();assert.equal(await p.evaluate(()=>document.querySelector('#app').inert),true,'app behind the film is inert');
  // photo cuts speed up: beats are recorded in order, slow ones first
  await p.waitForFunction(()=>(window.__sofarHaptics||[]).filter(k=>k==='select').length>=4,null,{timeout:6000});
  const beats=await p.evaluate(()=>window.__sofarHaptics.slice());assert.deepEqual(beats.slice(0,9),['light','light','light','light','light','select','select','select','select'],JSON.stringify(beats));
  await p.locator('.intro-film.cards .film-page canvas').first().waitFor({timeout:6000});
  const card=await p.locator('.film-card').boundingBox();assert.ok(card.x>=0&&card.x+card.width<=size.width+.5&&card.y>=0,'card on screen '+JSON.stringify(card));
  await p.locator('.intro-film.at-end').waitFor({timeout:9000});await p.locator('.film-fan.open .fan-card canvas').nth(2).waitFor();
  const start=await p.locator('[data-film=start]').boundingBox();assert.ok(start.height>=48&&start.y+start.height<=size.height,'start button fits');
  assert.equal(await p.evaluate(()=>document.scrollingElement.scrollHeight<=innerHeight+1),true,'no page scroll');
  assert.equal(await p.locator('.intro-story').count(),0,'the old swipe pages are not under the film');await p.locator('[data-film=start]').click();await p.waitForFunction(()=>document.querySelector('.intro-film.closing'));assert.deepEqual(await p.evaluate(()=>[window.__sofar.page,!!document.querySelector('.intro-story')]),['home',false],'home is already in place while the film fades out');await p.locator('.intro-film').waitFor({state:'detached'});await p.waitForFunction(()=>window.__sofar?.page==='home');
  assert.equal(await p.evaluate(()=>document.querySelector('#app').inert),false);assert.equal(await p.evaluate(()=>localStorage.getItem('sofar.introFilm.v1')),'done');assert.equal(await p.evaluate(()=>localStorage.getItem('sofar.intro.v3')),'done');
  // seen once: a reload goes straight home
  await p.reload();await p.waitForFunction(()=>window.__sofar?.page==='home');assert.equal(await p.locator('.intro-film').count(),0);await ctx.close()}
 // a tap jumps to the end; 건너뛰기 closes it
 {const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.locator('.intro-film.play').waitFor();await p.mouse.click(195,600);await p.locator('.intro-film.at-end').waitFor({timeout:3000});await ctx.close()}
 {const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.locator('.intro-film.play').waitFor();await p.locator('[data-film=skip]').click();await p.locator('.intro-film').waitFor({state:'detached'});await p.waitForFunction(()=>window.__sofar?.page==='home');await ctx.close()}
 // reduced motion: the end at once, no beats
 {const ctx=await b.newContext({viewport:{width:320,height:568},reducedMotion:'reduce',serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.locator('.intro-film.at-end').waitFor({timeout:3000});assert.equal(await p.evaluate(()=>(window.__sofarHaptics||[]).length),0);await ctx.close()}
 // English
 {const ctx=await b.newContext({viewport:{width:390,height:844},locale:'en-US',serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.locator('.intro-film.play').waitFor();await p.mouse.click(195,600);await p.locator('.intro-film.at-end').waitFor();const text=await p.locator('.intro-film').innerText();assert.doesNotMatch(text,/[가-힣]/,text);await ctx.close()}
 assert.deepEqual(errors,[]);await b.close();console.log('intro film passed')})().catch(e=>{console.error(e);process.exit(1)});
