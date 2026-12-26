// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Settings: the iPhone app (native photo plugin) shows only what applies there — photo access status with actions,
// language (기기 설정 / 한국어 / English), about (intro, privacy policy, open-source licenses) and the credit with the version (no backup rows: the user chose to drop them in the app). Web keeps the install / photo-guide help. Also checks the
// day picker heading keeps "5일" one size (the weekday rule used to shrink the number).
// Native plugin mocked (as in day-picker.cjs). Opening iOS Settings / the limited-library sheet is NOT run here.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const errors=[];
const open=async(native,status)=>{const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await ctx.addInitScript(s=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('lookback.dayView','grid');if(s)localStorage.setItem('mock.status',s)},status||'');if(native)await ctx.addInitScript(mock);const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.getByRole('button',{name:'설정',exact:true}).click();await p.waitForFunction(()=>window.__sofar?.page==='settings');return {ctx,p}};
const labels=p=>p.locator('.settings-page .settings-label').allTextContents();
// Web
let {ctx,p}=await open(false);let l=await labels(p);
for(const t of ['전체 기록 백업 저장','백업에서 복원','홈 화면 설치 안내','Lookback 소개 다시 보기','개인정보 처리방침','오픈소스 라이선스'])assert.ok(l.includes(t),`web shows ${t}`);
assert.equal(await p.locator('#settings-access').count(),0,'web has no photo access row');
assert.match(await p.locator('.settings-credit').textContent(),/만든 사람 Yongju Hong.*© 2026 Moment Lab/);
assert.match(await p.locator('.settings-credit .settings-version').textContent(),/^\d+\.\d+\.\d+$/);
// Fits one screen at the smallest supported iPhone (no screen pages), rows keep ≥48px
await p.setViewportSize({width:375,height:667});await p.waitForTimeout(400);
assert.equal(await p.locator('.screen-pages').count(),0,'web settings fit one screen at 375×667');
for(const b of await p.locator('.settings-page .settings-row:visible').all())assert.ok((await b.boundingBox()).height>=48,'compact rows ≥48');
// Privacy policy and licenses open from Settings and come back
await p.getByRole('button',{name:'개인정보 처리방침'}).click();await p.waitForFunction(()=>window.__sofar?.page==='privacy');
const privacy=await p.locator('.legal-page').textContent();for(const t of ['수집하는 정보','사진 접근','저장 위치','시행일'])assert.ok(privacy.includes(t),`privacy has ${t}`);
await p.locator('header [data-action="back"]').click();await p.waitForFunction(()=>window.__sofar?.page==='settings');
await p.getByRole('button',{name:'오픈소스 라이선스'}).click();await p.waitForFunction(()=>window.__sofar?.page==='licenses');
const lic=await p.locator('.legal-page').textContent();for(const t of ['Pretendard','Cormorant','exifr','mp4-muxer'])assert.ok(lic.includes(t),`licenses list ${t}`);
assert.ok(!lic.includes('Capacitor'),'web does not list the iOS-only runtime');
const r=await p.request.get(BASE+'/privacy.html');assert.equal(r.status(),200);assert.ok((await r.text()).includes('수집하는 정보'),'public privacy page');const sup=await p.request.get(BASE+'/support.html');assert.equal(sup.status(),200);const st=await sup.text();assert.ok(st.includes('yongju5138@gmail.com')&&st.includes('Lookback Support')&&st.includes('자주 묻는 질문'),'public support page with contact');
await ctx.close();
// App, full access
({ctx,p}=await open(true,'authorized'));await p.waitForFunction(()=>document.querySelector('#settings-access-value')?.textContent==='전체 허용');l=await labels(p);
for(const t of ['홈 화면 설치 안내'])assert.ok(!l.includes(t),`app hides ${t}`);assert.ok(!l.includes('아이폰 사진 선택 안내 다시 보기'),'no photo guide row');
for(const t of ['사진 접근','Lookback 소개 다시 보기','개인정보 처리방침','오픈소스 라이선스'])assert.ok(l.includes(t),`app shows ${t}`);
for(const t of ['백업 파일 저장','백업에서 복원'])assert.ok(!l.includes(t),`app hides ${t}`);
assert.deepEqual(await p.locator('.lang-switch [role=radio]').allTextContents(),['기기 설정','한국어','English']);assert.equal(await p.locator('.lang-switch [aria-checked=true]').getAttribute('data-lang'),'auto');
assert.equal(await p.locator('#settings-access-more').isHidden(),true,'no limited-library row with full access');
for(const b of await p.locator('.settings-page .settings-row:visible').all())assert.ok((await b.boundingBox()).height>=48,'rows ≥48');
await p.screenshot({path:__dirname+'/settings-native.png',fullPage:true});
await p.locator('#settings-access').click();await p.waitForFunction(()=>window.__lookbackPhotosMock.calls.includes('settings'));
await ctx.close();
// App, limited access
({ctx,p}=await open(true,'limited'));await p.waitForFunction(()=>document.querySelector('#settings-access-value')?.textContent==='선택한 사진만');
assert.equal(await p.locator('#settings-access-more').isVisible(),true,'limited shows 보이는 사진 바꾸기');
assert.match(await p.locator('#settings-access-note').textContent(),/전체 접근/);
await p.setViewportSize({width:375,height:667});await p.waitForTimeout(400);
assert.equal(await p.locator('.screen-pages').count(),0,'app settings (limited, most rows) fit one screen at 375×667');
await p.screenshot({path:__dirname+'/settings-native-limited.png'});
await p.getByRole('button',{name:'오픈소스 라이선스'}).click();await p.waitForFunction(()=>window.__sofar?.page==='licenses');assert.ok((await p.locator('.legal-page').textContent()).includes('Capacitor'),'app lists Capacitor');
await ctx.close();
// App, not asked yet: tapping asks
({ctx,p}=await open(true,'notDetermined'));await p.waitForFunction(()=>document.querySelector('#settings-access-value')?.textContent==='아직 묻지 않음');await p.locator('#settings-access').click();await p.waitForFunction(()=>document.querySelector('#settings-access-value')?.textContent==='전체 허용');
// Day picker heading: number and 일 share one size, weekday smaller
await ctx.close();({ctx,p}=await open(true,'authorized'));await p.evaluate(()=>history.back());await p.waitForFunction(()=>window.__sofar?.page==='home');
await p.locator('.home-calendar-picker').click();await p.locator('#daypick-title .day-num').waitFor();
const sizes=await p.evaluate(()=>{const h=document.querySelector('#daypick-title'),n=h.querySelector('.day-num'),w=h.querySelector('.wd');return [getComputedStyle(n).fontSize,getComputedStyle(h).fontSize,getComputedStyle(w).fontSize]});
assert.equal(sizes[0],sizes[1],`day number matches 일 (${sizes})`);assert.ok(parseFloat(sizes[2])<parseFloat(sizes[1]),'weekday is smaller');
await p.waitForTimeout(800);await p.locator('.daypick-day-head').screenshot({path:__dirname+'/settings-native-dayhead.png'});
await ctx.close();
assert.deepEqual(errors,[]);await browser.close();console.log('settings native ok')})().catch(e=>{console.error(e);process.exit(1)});
