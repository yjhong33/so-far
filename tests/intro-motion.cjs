// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
require('./skip-intro-film.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.locator('.story-0 .intro-art.ready canvas').waitFor();
 // backdrop is a pre-blurred image, not a live full-screen blur
 assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.intro-story'),'::before').filter),'none');
 assert.match(await p.evaluate(()=>getComputedStyle(document.querySelector('.intro-story'),'::before').backgroundImage),/intro-bg\.webp/);
 // the page turns in place: header, dots and button stay the same nodes, only the content slides
 const keep=await p.evaluate(()=>{window.__keep=[...document.querySelectorAll('.intro-header,.intro-pagination,.intro-buttons .primary')];return window.__keep.length});assert.equal(keep,3);
 await p.getByRole('button',{name:'다음',exact:true}).click();
 const mid=await p.evaluate(()=>new Promise(r=>setTimeout(()=>r({n:document.querySelectorAll('.intro-main').length,story:document.querySelector('.intro-story').className}),120)));
 assert.equal(mid.n,2,'outgoing and incoming pages slide together');assert.match(mid.story,/story-1/);
 await p.waitForFunction(()=>!document.querySelector('.intro-main[aria-hidden]'));
 assert.ok(await p.evaluate(()=>window.__keep.every(e=>e.isConnected)),'chrome kept across the page turn');
 assert.equal(await p.locator('.intro-pagination [aria-current=step]').getAttribute('data-step'),'1');
 assert.ok(await p.evaluate(()=>document.activeElement?.matches('.intro-buttons .primary')),'focus stays on the button that turned the page');
 // the page follows the finger; a short drag settles back, a long one turns the page
 const cdp=await ctx.newCDPSession(p),touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:300,id:1}]});
 const drag=async(from,to,probe)=>{await touch('touchStart',from);let seen=0;for(let i=1;i<=10;i++){await touch('touchMove',from+(to-from)*i/10);await p.waitForTimeout(16);if(i===6&&probe)seen=await p.evaluate(()=>{const m=document.querySelector('.intro-main:not([aria-hidden])');return new DOMMatrix(getComputedStyle(m).transform).m41})}await touch('touchEnd');return seen};
 const shift=await drag(300,240,true);assert.ok(shift< -20,`page follows the finger (${shift})`);
 await p.waitForTimeout(600);assert.match(await p.evaluate(()=>document.querySelector('.intro-story').className),/story-1/,'short drag settles back');
 assert.equal(await p.evaluate(()=>new DOMMatrix(getComputedStyle(document.querySelector('.intro-main')).transform).m41),0);
 await drag(320,100);await p.waitForFunction(()=>document.querySelector('.intro-story').className.includes('story-2'));await p.waitForFunction(()=>!document.querySelector('.intro-main[aria-hidden]'));
 assert.equal(await p.locator('.intro-buttons .primary').textContent(),'시작하기');
 // pulling past the last page only stretches a little
 const edge=await drag(320,60,true);assert.ok(edge<0&&edge> -80,`rubber band at the end (${edge})`);await p.waitForTimeout(600);assert.match(await p.evaluate(()=>document.querySelector('.intro-story').className),/story-2/);
 await drag(80,330);await p.waitForFunction(()=>document.querySelector('.intro-story').className.includes('story-1'));
 // reduced motion: the page changes at once
 const r=await (await b.newContext({viewport:{width:393,height:852},reducedMotion:'reduce',serviceWorkers:'block'})).newPage();await r.goto(BASE);await r.locator('.story-0').waitFor();await r.getByRole('button',{name:'다음',exact:true}).click();assert.equal(await r.locator('.intro-main').count(),1);
 assert.deepEqual(errors,[]);await b.close();console.log('intro-motion: ok')})().catch(e=>{console.error(e);process.exit(1)});
