// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Layout rules: spacing 8/16/24, one 16px left line, buttons >=48 with 8 between, one dominant action,
// ratio choices behind a single tool, auto-place as a quiet tile, and a video preview before saving.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const {seedTray}=require('./swipe-tray-fixture.cjs');const {goHome}=require('./usability-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const checks=[];
for(const [width,height] of [[390,844],[320,568]]){const p=await browser.newPage({viewport:{width,height}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await seedTray(p);await p.waitForTimeout(400);
const box=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),r:Math.round(r.right),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)}});
// One left line
for(const s of ['.canvas-gesture-hint','.tray-head span','.unplaced-thumbnails>button','.production-toolbar','.dock-save-actions .primary'])assert.equal((await box(s)).x,16,`${s} starts on the 16px line at ${width}`);
// Group spacing
const hint=await box('.canvas-gesture-hint'),head=await box('.tray-head'),strip=await box('.unplaced-thumbnails'),toolbar=await box('.production-toolbar'),primary=await box('.dock-save-actions .primary'),video=await box('.dock-save-actions .reels-save');
assert.equal(head.y-hint.b,height<=620?16:24,'tray group is separated from the canvas group');assert.equal(strip.y-head.b,8,'inside the tray group: 8');assert.equal(toolbar.y-strip.b,height<=620?16:24,'dock group is separated from the tray group');assert.equal(primary.y-toolbar.b,8,'toolbar and save actions: 8');
// Buttons
assert.ok(primary.h>=48&&video.h>=48,'save buttons are at least 48 high');assert.equal(video.x-primary.r,8,'8 between save buttons');assert.ok(primary.w>video.w*1.5,'main save action dominates the secondary video action');
assert.ok(await p.locator('.production-toolbar button').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=48)),'tools are at least 48 high');
// Ratio choices behind one tool
assert.equal(await p.locator('.editor-ratios').count(),0,'no permanent ratio row on the editor');await p.getByRole('button',{name:'달력 비율 3:2 변경',exact:true}).click();await p.locator('.ratio-options').waitFor();assert.equal(await p.locator('.ratio-options [role=radio]').count(),4);assert.equal(await p.locator('[data-action=done-sheet]').isVisible(),false,'choosing a ratio is the confirmation');
assert.ok(await p.locator('.ratio-options [role=radio]').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=48)));await p.getByRole('radio',{name:/^9:16/}).click();await p.waitForFunction(()=>window.__sofar.project.ratio==='9:16'&&!document.querySelector('.scrim'));assert.equal(await p.getByRole('button',{name:'달력 비율 9:16 변경',exact:true}).count(),1);
await p.getByRole('button',{name:'실행 취소',exact:true}).click();await p.waitForFunction(()=>window.__sofar.project.ratio==='3:2');await p.waitForTimeout(500);
// Auto place is the first quiet tile inside the strip
const first=p.locator('.unplaced-thumbnails>button').first();assert.equal(await first.getAttribute('data-action'),'auto-dates');assert.equal(await first.getAttribute('aria-label'),'찍은 날에 넣기 3장');assert.equal(await first.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
// Video preview before saving
await p.locator('[data-action=save-one][data-kind=video]').click();const dialog=p.getByRole('dialog',{name:'영상 미리 보기',exact:true});await dialog.waitFor({timeout:180000});await p.waitForTimeout(700);
assert.ok(await p.locator('.save-result-preview video').evaluate(v=>v.muted&&v.loop&&v.autoplay&&v.hasAttribute('playsinline')&&!!v.src));
const share=await box('.save-result-actions .primary'),file=await box('.save-result-actions .text-button');assert.ok(share.h>=48&&file.h>=48);assert.equal(file.y-share.b,8);assert.equal(await p.locator('.save-result-actions .primary').textContent(),'영상 저장·공유');
await p.getByRole('button',{name:'닫기',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('.scrim'));
// Home
await goHome(p);const h1=await box('.month-home-copy h1'),label=await box('.month-selection-label'),help=await box('.month-help');assert.equal(h1.x,16);const card=await box('.month-card');assert.ok(Math.abs(help.x-card.x)<=1,'hint lines up with the calendar card');assert.ok(help.y>=card.b&&help.y-card.b<=24,'hint sits right under the calendar card');assert.ok(label.h>=48);assert.equal(label.y,h1.b,'month label sits directly under the title');
const recent=await box('.home-recent-head h2');assert.equal(recent.x,16);
assert.deepEqual(errors,[]);checks.push(`${width}x${height} ok`);await p.close()}
await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
