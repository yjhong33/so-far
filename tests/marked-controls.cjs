// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const output=process.env.REVIEW_DIR||__dirname;fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']}),page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date('2026-12-13T12:00:00Z'));await page.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));await page.goto('http://127.0.0.1:3001');await page.locator('.month-card canvas').waitFor();await page.evaluate(()=>document.fonts.ready);
 const results=[];for(const size of [{width:320,height:640},{width:393,height:852},{width:430,height:932}]){
  await page.setViewportSize(size);const metrics=await page.evaluate(()=>{const c=document.querySelector('.home-calendar-picker'),box=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{x:r.x,y:r.y,width:r.width,height:r.height,color:s.color,background:s.backgroundColor}};return{viewport:innerWidth,brand:document.querySelector('.home-header .brand')?.textContent,noLibraryIcon:!document.querySelector('.home-library-mark'),noRecentWhenEmpty:!document.querySelector('.home-recent'),cta:box(c),surface:box(c.parentElement),calendarAction:c.dataset.action==='home-pick',overflow:document.documentElement.scrollWidth>innerWidth}});
  assert.ok(metrics.calendarAction);assert.equal(metrics.brand,'Lookback');assert.ok(metrics.noLibraryIcon&&metrics.noRecentWhenEmpty);assert.ok(metrics.cta.width>=44&&metrics.cta.width<=size.width&&metrics.cta.height>=44);assert.notEqual(metrics.surface.background,'rgb(154, 181, 205)');assert.equal(metrics.overflow,false);assert.ok(metrics.cta.y+metrics.cta.height<=size.height);results.push(metrics);
 }
 await page.setViewportSize({width:393,height:852});await page.screenshot({path:output+'/after.png'});
 assert.equal(await page.getByRole('button',{name:'최근 편집 전체 보기',exact:true}).count(),0);const picker=page.waitForEvent('filechooser');await page.getByRole('button',{name:'12월 사진 고르기',exact:true}).click();await page.getByRole('button',{name:'사진첩 열기',exact:true}).click();await picker;assert.deepEqual(errors,[]);
 fs.writeFileSync(output+'/marked-controls-results.json',JSON.stringify({pass:true,results,checks:['Library icon and the calendar entry keep their actions','Calendar touch target fits three widths','Library and native picker actions work'],errors},null,2));console.log('PASS: library and calendar entry actions fit three viewport sizes');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
