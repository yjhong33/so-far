// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// The plain (단색) background has a color of its own: a row of swatches plus a custom color appears when 단색 is chosen.
//  - the preview, the home card and new calendars use the chosen color at full brightness;
//  - a light color switches white text to charcoal, and back when the background is no longer plain;
//  - the look stays one screen at 375×667; existing calendars without plainColor keep the original deep blue.
const assert=require('node:assert/strict');const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const near=(a,hex,tol=6)=>{const n=parseInt(hex.slice(1),16),b=[n>>16,n>>8&255,n&255];return a.every((v,i)=>Math.abs(v-b[i])<=tol)};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 const ctx=await browser.newContext({viewport:{width:375,height:667}});await ctx.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.month-card canvas').waitFor();
 const look=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('lookback.monthLook')||'{}'))[0]||null);
 const px=(sel,fx=.5,fy=.93)=>p.evaluate(([sel,fx,fy])=>{const c=document.querySelector(sel);return [...c.getContext('2d').getImageData(Math.floor(c.width*fx),Math.floor(c.height*fy),1,1).data].slice(0,3)},[sel,fx,fy]);
 await p.locator('.month-bg-button').click();await p.locator('#background-preview canvas').waitFor();
 assert.equal(await p.locator('.plain-color').count(),0,'no color row while the scenery is chosen');
 await p.locator('[data-action=draft-plain]').click();await p.locator('.plain-color').waitFor();
 assert.equal(await p.locator('.plain-swatches>button').count(),7);assert.equal(await p.locator('.plain-swatches input[type=color]').count(),1);
 assert.equal(await p.locator('[data-action=draft-plain-color][aria-pressed=true]').getAttribute('data-color'),'#263c4b','deep blue chosen by default');
 // one row, on screen, sheet still fits
 const rows=await p.locator('.plain-swatches>*').evaluateAll(es=>new Set(es.map(e=>Math.round(e.getBoundingClientRect().top))).size);assert.equal(rows,1,'swatches in one row');
 const fit=await p.evaluate(()=>{const s=document.querySelector('.sheet'),c=s.querySelector('.sheet-content'),r=s.getBoundingClientRect();return {top:r.top,bottom:r.bottom,over:c.scrollHeight-c.clientHeight}});assert.ok(fit.top>=0&&fit.bottom<=667+1&&fit.over<=1,`sheet fits 375×667 ${JSON.stringify(fit)}`);
 const sw=await p.locator('.plain-swatches>button').first().boundingBox();assert.ok(sw.width>=32,'swatch size');
 await p.waitForTimeout(300);assert.ok(near(await px('#background-preview canvas'),'#263c4b'),'plain shown at full brightness');
 // a light color: preview turns cream, text turns charcoal
 await p.locator('[data-action=draft-plain-color][data-color="#efe6d6"]').click();await p.waitForTimeout(300);
 assert.ok(near(await px('#background-preview canvas'),'#efe6d6'),'preview shows cream');
 assert.equal(await p.locator('[data-action=draft-plain-color][aria-pressed=true]').getAttribute('data-color'),'#efe6d6');
 assert.equal(await p.locator('[data-action=draft-plain] .plain-background').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 230, 214)','단색 thumbnail follows');
 assert.equal(await p.evaluate(()=>window.__sofar.sheetDraft?.textColor),'#2b2b2e','light color gets charcoal text');
 // custom color
 await p.locator('.plain-swatches input[type=color]').evaluate(i=>{i.value='#7a4fd0';i.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(300);
 assert.ok(near(await px('#background-preview canvas'),'#7a4fd0'),'custom color');assert.equal(await p.locator('.plain-color .text-color-custom').getAttribute('aria-pressed'),'true');
 assert.equal(await p.evaluate(()=>window.__sofar.sheetDraft?.textColor??null),null,'dark custom color: text back to white');
 await p.locator('[data-action=draft-plain-color][data-color="#ecd3cb"]').click();
 await p.locator('[data-action=done-sheet]').click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet'));
 const l=await look();assert.equal(l.defaultBackground,'plain');assert.equal(l.plainColor,'#ecd3cb');assert.equal(l.textColor,'#2b2b2e');assert.equal(l.dim,0);
 await p.waitForTimeout(700);assert.ok(near(await px('.month-card canvas'),'#ecd3cb',10),'home card uses the color');
 // reopen: the row is there with blush chosen; scenery puts white text back and hides the row
 await p.locator('.month-bg-button').click();await p.locator('.plain-color').waitFor();assert.equal(await p.locator('[data-action=draft-plain-color][aria-pressed=true]').getAttribute('data-color'),'#ecd3cb');
 await p.locator('[data-action=draft-coast]').click();assert.equal(await p.locator('.plain-color').count(),0);
 assert.equal(await p.evaluate(()=>window.__sofar.sheetDraft?.textColor??null),'#2b2b2e','text the user saved stays when only reopening');
 await p.locator('[data-action=cancel-sheet]').click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet'));assert.equal((await look()).plainColor,'#ecd3cb','cancel keeps the saved look');
 // in the editor too, and the auto text is undone when leaving plain in the same visit
 await p.evaluate(()=>localStorage.removeItem('lookback.monthLook'));await p.reload();await p.waitForFunction(()=>window.__sofar?.page==='home');
 await p.locator('.month-bg-button').click();await p.locator('[data-action=draft-plain]').click();await p.locator('[data-action=draft-plain-color][data-color="#cddbe7"]').click();
 assert.equal(await p.evaluate(()=>window.__sofar.sheetDraft.textColor),'#2b2b2e');await p.locator('[data-action=draft-coast]').click();
 assert.equal(await p.evaluate(()=>window.__sofar.sheetDraft.textColor??null),null,'auto charcoal undone on scenery');
 await p.locator('[data-action=cancel-sheet]').click();
 assert.deepEqual(errors,[]);await browser.close();console.log('plain-color: ok')})().catch(e=>{console.error(e);process.exit(1)});
