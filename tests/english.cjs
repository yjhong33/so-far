// English UI: with an English device language every screen of the main flow shows no Korean (visible text and
// aria-label/alt/title/placeholder), every string has an English entry (no misses), and the one-screen screens still fit
// the smallest supported iPhone (375×667) without screen pages. Native photo plugin mocked (as in day-picker.cjs).
// Real iPhone language switching (iOS per-app language) is NOT run here.
process.env.LANG='en_US.UTF-8';
const assert=require('node:assert/strict');require('./skip-intro-film.cjs');
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';const SHOTS=process.env.SHOTS||'';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const errors=[],problems=[];let shot=0;
 const ctx=await browser.newContext({viewport:{width:375,height:667},deviceScaleFactor:SHOTS?2:1});await ctx.addInitScript(()=>localStorage.setItem('mock.status','authorized'));await ctx.addInitScript(mock);
 let p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
 const korean=()=>p.evaluate(()=>{const H=/[가-힣]/,out=new Set(),vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(H.test(n.nodeValue)&&n.parentElement&&vis(n.parentElement)&&!n.parentElement.closest('script,style,[hidden],[lang="ko"]'))out.add(n.nodeValue.trim())}
  for(const e of document.querySelectorAll('[aria-label],[alt],[title],[placeholder],[aria-valuetext]'))for(const a of ['aria-label','alt','title','placeholder','aria-valuetext']){const v=e.getAttribute(a);if(v&&H.test(v)&&!e.closest('[hidden]'))out.add(`${a}: ${v}`)}
  return [...out]});
 const check=async(name,{fit=false}={})=>{await p.waitForTimeout(500);const k=await korean();if(k.length)problems.push(`${name}: Korean ${JSON.stringify(k.slice(0,6))}`);
  const miss=await p.evaluate(()=>[...(globalThis.__i18nMissing||[])]);if(miss.length)problems.push(`${name}: missing ${JSON.stringify(miss.slice(0,6))}`);
  if(fit&&await p.locator('.screen-pages:visible').count())problems.push(`${name}: needs screen pages at 375×667`);
  const over=await p.evaluate(()=>[...document.querySelectorAll('button,h1,h2,.settings-label')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible').map(e=>e.textContent.trim()).slice(0,4));if(over.length)problems.push(`${name}: clipped ${JSON.stringify(over)}`);
  if(SHOTS)await p.screenshot({path:`${SHOTS}/en-${String(++shot).padStart(2,'0')}-${name}.png`})};
 const page=()=>p.evaluate(()=>window.__sofar?.page);
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='intro');
 assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');
 await check('intro-1',{fit:true});await p.getByRole('button',{name:'Next',exact:true}).click();await p.waitForTimeout(2600);await check('intro-2',{fit:true});
 await p.getByRole('button',{name:'Next',exact:true}).click();await check('intro-3',{fit:true});
 await p.getByRole('button',{name:'Get Started',exact:true}).click();await p.waitForFunction(()=>window.__sofar?.page==='home');await check('home',{fit:true});
 await p.locator('[data-action="pick-month"]').first().click();await p.waitForTimeout(400);await check('month-picker');await p.keyboard.press('Escape');await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');
 await p.getByRole('button',{name:'Settings',exact:true}).click();await p.waitForFunction(()=>window.__sofar?.page==='settings');await check('settings',{fit:true});
 await p.getByRole('button',{name:'Privacy Policy'}).click();await check('privacy');await p.locator('header [data-action="back"]').click();
 await p.getByRole('button',{name:'Open-Source Licenses'}).click();await check('licenses',{fit:true});await p.locator('header [data-action="back"]').click();await p.locator('header [data-action="back"]').click();
 await p.waitForFunction(()=>window.__sofar?.page==='home');
 // Day picker: dates, a spread day, one pick, the commit
 await p.locator('.home-calendar-picker').click();await p.locator('.flow-stack').first().waitFor();await p.waitForTimeout(800);await check('daypick-dates',{fit:true});
 await p.locator('.flow-item.center .flow-stack-card').click();await p.locator('.flow-item.open .daypick-photo, .flow-fan .daypick-photo, .daypick-photo').first().waitFor();await p.waitForTimeout(600);await check('daypick-open',{fit:true});
 await p.locator('.daypick-photo:visible').first().click();await p.waitForTimeout(900);await check('daypick-picked',{fit:true});
 await p.getByRole('button',{name:'Grid'}).click().catch(()=>{});await p.waitForTimeout(500);await check('daypick-grid');
 await p.locator('.daypick-commit').click();await p.waitForFunction(()=>window.__sofar?.page==='studio',null,{timeout:15000});await p.waitForTimeout(800);await check('studio',{fit:true});
 for(const s of ['shape','background','ratio','text','decorate']){const b=p.locator(`[data-action="sheet"][data-sheet="${s}"]`).first();if(!await b.count())continue;await b.click();await p.waitForTimeout(500);await check('sheet-'+s);await p.keyboard.press('Escape');await p.waitForTimeout(300);if(await p.locator('[data-action="cancel-sheet"]:visible').count())await p.locator('[data-action="cancel-sheet"]:visible').first().click()}
 await p.locator('[data-action="save-one"][data-kind="image"]').first().click();await p.waitForTimeout(3000);await check('saved-image');
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await check('home-recent');
 await p.locator('[aria-label="See all recently edited"]').click();await p.waitForFunction(()=>window.__sofar?.page==='records');await check('records');
 await p.locator('.record-options summary').first().click();await check('record-options');await p.getByRole('button',{name:'Delete Calendar'}).click();await p.waitForTimeout(300);await check('delete-dialog');await p.getByRole('button',{name:'Cancel',exact:true}).click();
 const policy=await (await p.request.get(BASE+'/privacy.html')).text();assert.ok(policy.includes('Privacy Policy')&&policy.includes('개인정보 처리방침'),'public policy page has both languages');
 await ctx.close();
 // Web (no photo plugin): home, settings, install help, the iPhone photo-picker tip, importing photos
 const web=await browser.newContext({viewport:{width:375,height:667},deviceScaleFactor:SHOTS?2:1});await web.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));const w=await web.newPage();w.on('pageerror',e=>errors.push(e.message));const q=p;
 p=w;await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await check('web-home',{fit:true});
 await p.getByRole('button',{name:'Settings',exact:true}).click();await check('web-settings',{fit:true});
 await p.getByRole('button',{name:'Add to Home Screen'}).click();await check('web-install');await p.locator('header [data-action="back"]').click();
 await p.getByRole('button',{name:'Photo Picker Tips'}).click();await check('web-photo-guide');
 await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==','base64');
 await p.locator('input[data-file="photos"]').first().setInputFiles([{name:'a.png',mimeType:'image/png',buffer:png},{name:'b.png',mimeType:'image/png',buffer:png}]);await p.waitForTimeout(1500);await check('web-import');
 await web.close();await browser.close();
 assert.deepEqual(errors,[]);if(problems.length){console.error(problems.join('\n'));process.exit(1)}console.log('english ok')})().catch(e=>{console.error(e);process.exit(1)});
