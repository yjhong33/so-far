// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Album filter in the day picker: header title opens an album sheet (모든 사진 / 즐겨찾기 / 나의 앨범 / 공유 앨범),
// the picker then shows only that album's photos by day; picks made before switching are kept; the choice is remembered.
// Native plugin mocked (as in day-picker.cjs) plus albums(). Real PhotoKit albums on an iPhone are NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
const albums=()=>{const m=window.__lookbackPhotosMock,all=m.monthPhotos.bind(m),members={'a-fav':id=>id==='p2-3','a-trip':id=>/^p(5|14)-/.test(id),'a-family':()=>false};m.albumQueries=[];
 if(localStorage.getItem('mock.noAlbums'))return;
 m.albums=async()=>({albums:[{id:'a-fav',title:'Favorites',kind:'favorites',count:12,cover:'p2-3'},{id:'a-trip',title:'여행',kind:'user',count:40,cover:'p5-1'},{id:'a-empty',title:'빈 앨범',kind:'user',count:0,cover:''},{id:'a-family',title:'가족',kind:'shared',count:7,cover:'p9-0'}],status:'authorized'});
 m.monthPhotos=async q=>{m.albumQueries.push(q.album||'');const r=await all(q);if(!q.album)return r;if(!members[q.album])return {photos:[],status:r.status,albumMissing:true};return {...r,photos:r.photos.filter(p=>members[q.album](p.id))}}};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});const ctx=await browser.newContext({viewport:{width:390,height:844}});
await ctx.addInitScript(()=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized');localStorage.setItem('lookback.dayView','grid')});await ctx.addInitScript(mock);await ctx.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{}));
await ctx.addInitScript(`(${albums})()`);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
const open=async()=>{await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('.daypick-photo').first().waitFor()};
const title=()=>p.locator('#daypick-title').textContent();
await open();const month=await p.evaluate(()=>window.__sofar.selection?.month??new Date().getMonth()+1);
// 1. The header title says which album is shown and opens the album sheet
const head=p.locator('.daypick-album');assert.equal(await head.getAttribute('aria-label'),`${month}월 사진 고르기, 모든 사진. 앨범 바꾸기`);assert.ok((await head.boundingBox()).height>=48);
await head.click();const sheet=p.getByRole('dialog',{name:'앨범'});await sheet.waitFor();await p.locator('.album-row').first().waitFor();
const rows=await p.locator('.album-row').evaluateAll(b=>b.map(e=>[e.querySelector('b').textContent,e.querySelector('small').textContent,e.getAttribute('aria-pressed')]));
assert.deepEqual(rows,[['모든 사진','보관함 전체','true'],['즐겨찾기','12장','false'],['여행','40장','false'],['가족','7장','false']],'empty albums are left out; favorites, my albums, shared albums');
assert.deepEqual(await p.locator('.sheet-albums h3').allTextContents(),['나의 앨범','공유 앨범']);
await p.waitForTimeout(600);await p.waitForFunction(()=>document.querySelectorAll('.album-cover.has-cover').length===3).catch(()=>assert.fail('album covers load'));
assert.ok(await p.locator('.album-row').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=48)));
await p.screenshot({path:__dirname+'/album-filter-sheet.png'});
// 2. Pick an album → only its photos, starting from its first day
await p.locator('.album-row',{hasText:'여행'}).click();await sheet.waitFor({state:'detached'});
await p.waitForFunction(()=>document.querySelector('.daypick-album b')?.textContent==='여행');await p.locator('.daypick-photo').first().waitFor();
assert.match(await title(),/^5일/);assert.equal(await p.locator('.daypick-photo').count(),4);assert.equal(await p.evaluate(()=>window.__lookbackPhotosMock.albumQueries.at(-1)),'a-trip');
assert.equal(await p.getByRole('button',{name:'사진이 있는 이전 날'}).isDisabled(),true);
await p.screenshot({path:__dirname+'/album-filter-trip.png'});
// 3. Picks survive switching albums
await p.locator('.daypick-photo').nth(1).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('14일'));
await head.click();await sheet.waitFor();assert.equal(await p.locator('.album-row[aria-pressed=true] b').textContent(),'여행');
await p.locator('.album-row',{hasText:'모든 사진'}).click();await sheet.waitFor({state:'detached'});await p.waitForFunction(()=>document.querySelector('.daypick-album b')?.textContent==='모든 사진');
await p.locator('.daypick-photo').first().waitFor();assert.equal((await p.locator('.daypick-commit').textContent()).trim(),'달력에 넣기 · 1일','the day-5 pick from 여행 is kept');
// 4. An album with no photos this month → clear empty state with a way back
await head.click();await sheet.waitFor();await p.locator('.album-row',{hasText:'가족'}).click();
await p.getByRole('heading',{name:`‘가족’에 ${month}월 사진이 없어요`}).waitFor();assert.equal(await p.locator('.daypick-footer .primary').count(),1);
await p.getByRole('button',{name:'모든 사진 보기'}).click();await p.locator('.daypick-photo').first().waitFor();assert.equal(await p.locator('.daypick-album b').textContent(),'모든 사진');
// 5. The choice is remembered on the next visit
await head.click();await sheet.waitFor();await p.locator('.album-row',{hasText:'즐겨찾기'}).click();await p.waitForFunction(()=>document.querySelector('#daypick-title')?.textContent.startsWith('2일'));
await open();assert.equal(await p.locator('.daypick-album b').textContent(),'즐겨찾기');assert.equal(await p.locator('.daypick-photo').count(),1);
// 6. A remembered album that was deleted → all photos, with a note
await p.evaluate(()=>localStorage.setItem('lookback.album',JSON.stringify({id:'gone',title:'지운 앨범',kind:'user'})));await open();
assert.equal(await p.locator('.daypick-album b').textContent(),'모든 사진');assert.match(await p.locator('#toast').textContent(),/앨범을 찾을 수 없어/);assert.equal(await p.evaluate(()=>localStorage.getItem('lookback.album')),null);
// 7. An app build without albums() keeps the plain title
await p.evaluate(()=>localStorage.setItem('mock.noAlbums','1'));await open();assert.equal(await p.locator('.daypick-album').count(),0);assert.equal(await p.locator('header h1').textContent(),`${month}월 사진 고르기`);
assert.deepEqual(errors,[]);await browser.close();console.log('album filter ok')})().catch(e=>{console.error(e);process.exit(1)});
