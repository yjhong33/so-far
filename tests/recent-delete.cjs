// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Home shows recent edits with a labeled entry; a calendar can be deleted from the editor and from the saved list; app name is Lookback.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed,goHome}=require('./usability-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 for(const size of [{width:320,height:568},{width:390,height:844}]){const ctx=await browser.newContext({viewport:size,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await seed(p);assert.equal(await p.title(),'2026년 12월 · Lookback');
  await goHome(p);assert.equal(await p.locator('.home-header .brand').textContent(),'Lookback');
  const item=p.locator('.home-recent-item');assert.equal(await item.count(),1);assert.match(await item.textContent(),/2026년 12월.*사진 2장/);
  const r=await item.boundingBox();assert.ok(r.y+r.height<=size.height&&r.height>=44,'recent item visible and tappable');
  await p.waitForFunction(()=>{const c=document.querySelector('.home-recent-item canvas');return c&&c.width>0});
  // Saved list menu stays on screen.
  await p.getByRole('button',{name:'최근 편집 전체 보기',exact:true}).click();await p.locator('.record-options summary').first().click();
  const m=await p.locator('.record-options[open]>div').boundingBox();assert.ok(m.x>=0&&m.x+m.width<=size.width,'record menu on screen');
  // Delete from the editor.
  await goHome(p);await item.click();await p.waitForFunction(()=>window.__sofar.page==='studio');
  await p.locator('.studio-more summary').click();const sm=await p.locator('.studio-more>div').boundingBox();assert.ok(sm.x>=0&&sm.x+sm.width<=size.width,'editor menu on screen');
  await p.locator('.studio-more [data-action=delete]').click();await p.locator('.decision-card').waitFor();
  await p.locator('.decision-card button',{hasText:'취소'}).click();assert.equal(await p.evaluate(()=>window.__sofar.projects.length),1);
  await p.locator('.studio-more summary').click();await p.locator('.studio-more [data-action=delete]').click();await p.locator('.decision-card button',{hasText:'삭제'}).first().click();
  await p.waitForFunction(()=>window.__sofar.page==='home');assert.equal(await p.evaluate(()=>window.__sofar.projects.length),0);assert.equal(await p.locator('.home-recent').count(),0);
  const stored=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('so-far-monthly',2);q.onsuccess=()=>{const t=q.result.transaction('projects').objectStore('projects').count();t.onsuccess=()=>r(t.result)}}));assert.equal(stored,0,'deleted from storage');
  assert.deepEqual(errors,[]);checks.push(`${size.width}x${size.height} ok`);await ctx.close()}
 console.log(checks);await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
