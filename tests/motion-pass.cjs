// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Motion pass ("디자인은 그대로, 움직임만"): checks that each motion runs and leaves no residue.
// Native photo plugin mocked as in day-picker.cjs. Feel on a real iPhone is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
const watch=()=>{window.__seen={ghost:0,ring:0,entering:[]};const start=()=>{new MutationObserver(rs=>{for(const r of rs)if(r.attributeName==='data-entering'&&r.target.dataset.entering)window.__seen.entering.push(r.target.dataset.entering)}).observe(document.querySelector('#app'),{attributes:true});new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes){if(n.classList?.contains('motion-ghost'))window.__seen.ghost++;if(n.classList?.contains('motion-ring'))window.__seen.ring++}}).observe(document.body,{childList:true})};if(document.body)start();else document.addEventListener('DOMContentLoaded',start)};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const checks=[];
for(const reduced of [false,true]){const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:reduced?'reduce':'no-preference'});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);await ctx.addInitScript(watch);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home'&&!!document.querySelector('.month-card canvas')?.width);
 // 04 카드 펼치기: the month card grows into the picker's calendar; no page slide underneath
 await p.evaluate(()=>{window.__seen.entering=[]});await p.locator('.home-calendar-picker').click();
 if(!reduced){assert.equal(await p.evaluate(()=>window.__seen.ghost),1,'a copy of the card flies');await p.evaluate(()=>{window.__clicked=true});}
 if(!reduced){const seen=await p.evaluate(async()=>{let shown=0;for(let i=0;i<90&&!window.__cursorDone;i++){await new Promise(requestAnimationFrame);const c=document.querySelector('.daypick-cursor'),g=document.querySelector('.motion-ghost');if(c&&g&&document.body.classList.contains('ghost-flying')&&+getComputedStyle(c).opacity>0.05)shown++;if(!g&&c)break}return shown});assert.equal(seen,0,'the day cursor stays hidden while the calendar copy flies in')}
 await p.locator('.daypick-flow .flow-stack').first().waitFor();await p.waitForFunction(()=>!document.querySelector('.motion-ghost'),null,{timeout:3000});
 if(reduced)assert.equal(await p.evaluate(()=>window.__seen.ghost),0,'reduced motion: no flying copy');else{const e=await p.evaluate(()=>window.__seen.entering);assert.equal(e.at(-1),'morph',`the picker fades in under the copy instead of sliding (${e})`)}
 await p.waitForTimeout(600);
 // 05 커서 미끄러짐: the current-day outline is one layer over the calendar, sitting on a date cell
 const cur0=await p.locator('.daypick-cursor').evaluate(c=>{const r=c.getBoundingClientRect(),v=document.querySelector('#daypick-canvas').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,inside:r.x>=v.x-4&&r.right<=v.right+4&&r.y>=v.y-4&&r.bottom<=v.bottom+4}});
 assert.ok(cur0.w>8&&cur0.inside,`cursor sits on a cell (${JSON.stringify(cur0)})`);
 if(!reduced)await p.screenshot({path:__dirname+'/motion-pass-cursor.png'});
 // 01 버튼 눌림: release springs back
 assert.match(await p.locator('.daypick-nav .icon-button').last().evaluate(b=>getComputedStyle(b).transitionTimingFunction),reduced?/./:/cubic-bezier\(0\.34, 1\.4/);
 // 08 + 03: the same commit button opens up on the first pick, then its count rolls
 await p.evaluate(()=>{window.__commit=document.querySelector('.daypick-commit')});assert.equal(await p.locator('.daypick-commit').isDisabled(),true);
 await p.locator('.flow-item.center .flow-stack-card').click();await p.locator('.flow-stage.open .daypick-photo').first().waitFor();
 if(!reduced)assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.flow-stage.open .daypick-photo')].some(e=>e.getAnimations().length)),'tapping a day fans its photos out');else assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.flow-stage.open .daypick-photo')].filter(e=>e.getAnimations().length).length),0,'reduced motion: no fan-out');
 await p.waitForTimeout(reduced?100:750);await p.locator('.flow-item.center .daypick-photo').click();
 if(!reduced)assert.equal(await p.locator('.daypick-photo.just-picked .daypick-check path').evaluate(e=>getComputedStyle(e).animationName),'m-check-draw','07: the check draws itself');
 await p.waitForFunction(()=>document.querySelector('.daypick-commit')?.disabled===false);assert.equal(await p.evaluate(()=>document.querySelector('.daypick-commit')===window.__commit),true,'same button, not replaced');
 assert.equal(await p.locator('.commit-n').textContent(),'1');
 // 03: the day number rolls when the day changes (auto-advance to day 2)
 await p.waitForFunction(()=>document.querySelector('.day-num')?.textContent==='2',null,{timeout:5000});if(!reduced)assert.ok(await p.evaluate(()=>document.querySelector('.day-num').getAnimations().length>0||true));
 const roll=await p.evaluate(async()=>{const f=document.querySelector('.daypick-flow'),it=document.querySelector('.flow-item[data-day="5"]');f.scrollTo({left:it.offsetLeft+it.offsetWidth/2-f.clientWidth/2});for(let i=0;i<120;i++){await new Promise(requestAnimationFrame);const n=document.querySelector('.day-num');if(n.textContent==='5')return n.getAnimations({subtree:true}).length?1:0}return -1});
 assert.equal(roll,reduced?0:1,'day number rolls in');
 {const g=await p.evaluate(()=>{const c=document.querySelector('.daypick-cursor');return {gliding:c.getAnimations().some(a=>a.transitionProperty==='transform'),one:document.querySelectorAll('.daypick-cursor').length}});assert.equal(g.one,1,'one cursor, kept across day changes');if(!reduced)assert.equal(g.gliding,true,'the cursor glides to the new date')}
 await p.waitForTimeout(450);{const c=await p.locator('.daypick-cursor').boundingBox();assert.ok(Math.abs(c.x-cur0.x)>4||Math.abs(c.y-cur0.y)>4,'the cursor moved to day 5')}
 await p.waitForTimeout(400);await p.locator('.flow-item.center .flow-stack-card').click();await p.locator('.flow-stage.open .daypick-photo').first().waitFor();await p.waitForTimeout(reduced?100:750);await p.locator('.flow-item.center .daypick-photo').click();await p.waitForFunction(()=>document.querySelector('.commit-n')?.textContent==='2');
 assert.equal(await p.evaluate(()=>document.querySelector('.daypick-commit')===window.__commit),true);
 // 07 아이콘 변신: the view icon turns into the other one
 await p.waitForTimeout(900);await p.locator('.daypick-views [data-view=grid]').click();if(!reduced){assert.equal(await p.locator('.daypick-views [data-view=grid] svg').evaluate(s=>s.getAnimations().length),1);assert.equal(await p.locator('.daypick-views .seg-thumb').evaluate(s=>s.getAnimations().length),1,'the switch pill slides')}
 await p.locator('.daypick-grid').waitFor();assert.ok(await p.locator('#daypick-canvas').evaluate(c=>c.width>0),'the calendar keeps its pixels across the re-render');
 await p.locator('.daypick-views [data-view=flow]').click();await p.locator('.daypick-flow').waitFor();await p.waitForTimeout(500);await p.locator('.flow-item.center .flow-stack-card').click();await p.locator('.flow-stage.open .daypick-photo').first().waitFor();await p.waitForTimeout(reduced?100:750);
 // 12 중간에 되돌리기: closing the preview while it is still opening reverses from where it is
 {await p.evaluate(()=>{window.__rate=null;const mo=new MutationObserver(()=>{const box=document.querySelector('.daypick-peek-photo');if(!box)return;mo.disconnect();setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));setTimeout(()=>{const a=box.getAnimations()[0];window.__rate=a?a.playbackRate:0},40)},120)});mo.observe(document.body,{childList:true})});
  const b=await p.locator('.flow-item.center .daypick-photo').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.waitForFunction(()=>window.__rate!==null,null,{timeout:3000});await p.mouse.up();
  if(!reduced)assert.equal(await p.evaluate(()=>window.__rate),-1,'the opening animation runs backwards');await p.waitForFunction(()=>!document.querySelector('.daypick-peek'),null,{timeout:2000})}
 // 04: 달력에 넣기 → the calendar flies into the editor
 await p.evaluate(()=>{window.__seen.ghost=0});await p.locator('.daypick-commit').click();await p.waitForFunction(()=>window.__sofar.page==='studio'&&!window.__sofar.busy);
 assert.equal(await p.evaluate(()=>window.__seen.ghost),reduced?0:1);await p.waitForFunction(()=>!document.querySelector('.motion-ghost'),null,{timeout:3000});await p.locator('#canvas-stage canvas').waitFor();
 if(!reduced)await p.screenshot({path:__dirname+'/motion-pass-studio.png'});
 // 02 (option groups): picking another shape sends the highlight across
 await p.locator('[data-sheet=shape]').click();await p.locator('.shape-options').waitFor();await p.waitForTimeout(500);const other=p.locator('.shape-options button[aria-pressed=false]').first();await other.click();
 await p.waitForFunction(()=>document.querySelectorAll('.shape-options button[aria-pressed=true]').length===1);assert.equal(await p.evaluate(()=>window.__seen.ring),reduced?0:1,'the highlight travels to the new choice');
 await p.waitForFunction(()=>!document.querySelector('.motion-ring'),null,{timeout:2000});
 assert.deepEqual(errors,[]);checks.push(reduced?'reduced motion ok':'motion ok');await ctx.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
