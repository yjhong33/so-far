// Home 비율 button: each tap switches to the next ratio at once (no sheet) and the month card is redrawn in that shape;
// the choice is the saved ratio new calendars start with. Chromium only; a real iPhone is NOT covered.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
const assert=require('node:assert/strict');const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 for(const [width,height] of [[375,667],[320,568]]){const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});await context.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(BASE);await p.locator('.month-card canvas').waitFor();
  const shape=()=>p.evaluate(()=>{const b=document.querySelector('.month-card').getBoundingClientRect(),c=document.querySelector('.month-card canvas');return {box:b.width/b.height,canvas:c?c.width/c.height:0,ratio:localStorage.getItem('sofar.exportRatio.v2')||'3:2',label:document.querySelector('.month-ratio-button').getAttribute('aria-label'),scroll:document.scrollingElement.scrollHeight-innerHeight,sheet:!!document.querySelector('#modal-root .sheet')}});
  const expected=[['3:2',1.5],['9:16',9/16],['4:5',.8],['1:1',1],['3:2',1.5]];
  for(const [i,[ratio,ar]] of expected.entries()){if(i){await p.locator('.month-ratio-button').click();await p.waitForFunction(r=>{const c=document.querySelector('.month-card canvas');return localStorage.getItem('sofar.exportRatio.v2')===r&&c&&Math.abs(c.width/c.height-{'3:2':1.5,'9:16':.5625,'4:5':.8,'1:1':1}[r])<.01},ratio)}
   const s=await shape();assert.equal(s.ratio,ratio);assert.ok(Math.abs(s.box-ar)<.02&&Math.abs(s.canvas-ar)<.01,`card drawn at ${ratio}`);assert.equal(s.label,`비율 ${ratio}, 눌러서 바꾸기`);assert.equal(s.sheet,false,'no sheet opens');assert.equal(s.scroll,0,'home fits one screen')}
  const bb=await p.locator('.month-ratio-button').boundingBox();assert.ok(bb.height>=48&&bb.width>=44,'48px target');
  // a new calendar starts in the chosen ratio
  await p.locator('.month-ratio-button').click();await p.waitForFunction(()=>localStorage.getItem('sofar.exportRatio.v2')==='9:16');
  assert.deepEqual(errors,[]);await context.close()}
 await browser.close();console.log('home-ratio ok')})().catch(e=>{console.error(e);process.exit(1)});
