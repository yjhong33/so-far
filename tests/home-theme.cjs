// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Home: 비율 · 배경 · 테마 buttons in one pill on the hint row under the card, and the 테마 sheet.
//  - first visit shows one speech bubble naming both buttons; it is not shown again after a reload;
//  - the buttons are 48px tall on the hint row under the card;
//  - the sheet offers ten themes drawn with sample photos; 적용 keeps the theme for that month and redraws the home card;
//  - 취소 keeps the earlier theme; going back to 기본 clears the month look.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized')});await ctx.addInitScript(mock);
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const home=async()=>{await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.month-card canvas').waitFor()};
 await p.goto(BASE);await home();
 const month=await p.evaluate(()=>window.__sofar.selection?.month??new Date().getMonth()+1),year=await p.evaluate(()=>window.__sofar.selection?.year??new Date().getFullYear()),key=`${year}-${month}`;
 const look=()=>p.evaluate(k=>JSON.parse(localStorage.getItem('lookback.monthLook')||'{}')[k]||null,key);
 const cardPixel=()=>p.evaluate(()=>{const c=document.querySelector('.month-card canvas');return [...c.getContext('2d').getImageData(Math.floor(c.width*.03),Math.floor(c.height*.97),1,1).data].slice(0,3)});
 const closed=()=>p.waitForFunction(()=>!document.querySelector('#modal-root .sheet'));
 // coach: once
 assert.equal(await p.locator('.look-coach').textContent(),'배경 · 테마를 바꿀 수 있어요');
 assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.look-coach')).pointerEvents),'none','bubble never blocks a tap');
 await p.reload();await home();assert.equal(await p.locator('.look-coach').count(),0,'bubble shown only on the first visit');
 // geometry
 const g=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();const gear=r('[data-action=go][data-page=settings]'),t=r('.month-theme-button'),b=r('.month-bg-button'),l=r('.month-help'),c=r('.month-card');return {gear:gear.x+gear.width/2,theme:t.x+t.width/2,th:t.height,bh:b.height,bRight:b.right,tLeft:t.left,mid:[l.y+l.height/2,t.y+t.height/2,b.y+b.height/2],labelRight:l.right,cardBottom:c.bottom,cardRight:c.right,tRight:t.right,tTop:t.top,bLeft:b.left}});
 assert.ok(g.th>=48&&g.bh>=48,'48px targets');assert.ok(g.tTop>=g.cardBottom&&g.tRight<=await p.evaluate(()=>innerWidth),`theme button under the card, inside the page (${g.tRight})`);
 assert.ok(Math.abs(g.mid[0]-g.mid[1])<2&&Math.abs(g.mid[0]-g.mid[2])<2,'both on the hint row under the calendar');assert.ok(g.bRight<=g.tLeft&&g.bLeft>g.labelRight,'배경 then 테마, right of the hint');
 assert.equal(await p.locator('.month-theme-button').getAttribute('aria-label'),`${month}월 테마 바꾸기`);
 assert.equal(await p.evaluate(()=>{const m=document.querySelector('main');return m.scrollHeight-m.clientHeight}),0,'home still fits one screen');
 // sheet
 const before=await cardPixel();
 await p.locator('.month-theme-button').click();await p.locator('.theme-thumb canvas').nth(7).waitFor();
 assert.equal(await p.locator('.sheet h2').textContent(),'테마');
 assert.deepEqual(await p.locator('.theme-chips .theme-name').allTextContents(),['Classic','Big Number','Mood','Checker','Stamp','Editorial','Pop','Doodle','Scrapbook','Minimal','Cover','Journal','Receipt','Film','Instant','Notebook','Mono','Seasons','Christmas']);await p.locator('.theme-thumb canvas').nth(18).waitFor({timeout:8000}).catch(()=>{});/* samples paint one after another */assert.equal(await p.locator('.theme-thumb canvas').count(),19,'every theme has a sample');
 assert.equal(await p.locator('[data-action=draft-theme][aria-checked=true]').getAttribute('data-theme'),'basic');
 assert.match(await p.locator('.theme-help').textContent(),/예시 사진/);
 // cancel keeps nothing
 await p.locator('[data-action=draft-theme][data-theme=note]').click();assert.equal(await p.locator('[data-action=draft-theme][aria-checked=true]').getAttribute('data-theme'),'note');
 await p.locator('[data-action=cancel-sheet]').click();await closed();assert.equal(await look(),null,'cancel stores nothing');
 // apply 모눈 노트
 await p.locator('.month-theme-button').click();await p.locator('.theme-thumb canvas').nth(7).waitFor();await p.locator('[data-action=draft-theme][data-theme=note]').click();await p.locator('[data-action=done-sheet]').click();await closed();
 const l=await look();assert.equal(l.theme,'note');assert.equal(l.defaultBackground,'plain');assert.equal(l.plainColor,'#f5f2ea');
 await p.waitForFunction(()=>document.querySelector('.theme-glyph')?.dataset.theme==='note');await p.waitForTimeout(700);
 const after=await cardPixel();assert.notDeepEqual(after,before,'home card redrawn');assert.ok(after.every(v=>v>200),`paper card (${after})`);
 assert.equal(await p.locator('#toast').textContent().then(t=>t.includes(`${month}월 테마를 바꿨어요.`)),true);
 // the background button still works on top of the theme
 await p.locator('.month-bg-button').click();await p.locator('#background-preview canvas').waitFor();assert.equal(await p.locator('[data-action=draft-plain]').getAttribute('aria-pressed'),'true');await p.locator('[data-action=cancel-sheet]').first().click();await closed();
 // back to 기본 clears the month look
 await p.locator('.month-theme-button').click();await p.locator('.theme-thumb canvas').nth(7).waitFor();assert.equal(await p.locator('[data-action=draft-theme][aria-checked=true]').getAttribute('data-theme'),'note');
 await p.locator('[data-action=draft-theme][data-theme=basic]').click();await p.locator('[data-action=done-sheet]').click();await closed();assert.equal(await look(),null,'basic + default look clears the month look');
 assert.deepEqual(errors,[]);console.log('home-theme ok');await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
