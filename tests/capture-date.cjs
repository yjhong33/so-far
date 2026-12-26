// Photos whose date lives only in XMP (iPhone screenshots) or EXIF DateTimeDigitized must not show "날짜 없음".
const {chromium}=require('playwright');const assert=require('assert');const zlib=require('zlib');const {openFirstRecord}=require('./usability-fixture.cjs');
const base=process.env.BASE||'http://127.0.0.1:3001';
function chunk(type,data){const out=Buffer.alloc(12+data.length);out.writeUInt32BE(data.length,0);out.write(type,4,'latin1');data.copy(out,8);out.writeUInt32BE(zlib.crc32(Buffer.concat([Buffer.from(type,'latin1'),data]))>>>0,8+data.length);return out}
function screenshotPng(date){const w=8,h=8,ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;const raw=Buffer.concat(Array.from({length:h},()=>Buffer.concat([Buffer.from([0]),Buffer.alloc(w*4,0x99)])));
 const xmp=`<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"><photoshop:DateCreated>${date}</photoshop:DateCreated></rdf:Description></rdf:RDF></x:xmpmeta>`;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('iTXt',Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0\0\0\0','latin1'),Buffer.from(xmp)])),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const label=p=>p.evaluate(()=>[...document.querySelectorAll('[data-unplaced-asset] small')].map(e=>e.textContent));
(async()=>{const b=await chromium.launch();const checks=[];const errors=[];
 for(const vp of [{width:390,height:844},{width:320,height:568}]){
  const ctx=await b.newContext({viewport:vp,locale:'ko-KR'});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));await p.goto(base);
  // An older record: a screenshot imported before the fix, saved with dateKey null.
  const png=screenshotPng('2026-12-14T21:05:00').toString('base64');
  await p.evaluate(async png=>{const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0)),blob=new Blob([bytes],{type:'image/png'});
   const asset={id:'old-shot',owner:'qa-date',kind:'image',blob,preview:blob,width:8,height:8,dateKey:null};
   const project={id:'qa-date',schema:1,year:2026,month:12,title:'Dec',ratio:'9:16',shape:'cstamp',dim:.22,dates:true,weekdays:true,photos:[{assetId:'old-shot',day:null,dateKey:null}],placements:{},background:null,defaultBackground:'month-12',motion:'one',duration:7,createdAt:1,updatedAt:1};
   const db=await new Promise((res,rej)=>{const q=indexedDB.open('so-far-monthly',2);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
   await new Promise((res,rej)=>{const t=db.transaction(['assets','projects'],'readwrite');t.objectStore('assets').put(asset);t.objectStore('projects').put(project);t.oncomplete=res;t.onerror=()=>rej(t.error)});db.close()},png);
  await p.reload();await openFirstRecord(p);await p.locator('[data-scene]').waitFor();
  await p.waitForFunction(()=>[...document.querySelectorAll('[data-unplaced-asset] small')].some(e=>e.textContent.includes('14일')),null,{timeout:8000});
  assert.deepEqual(await label(p),['12월 14일']);
  assert.ok(await p.getByRole('button',{name:'찍은 날에 넣기 1장'}).isVisible(),'auto-place offers the found date');
  assert.equal(await p.evaluate(()=>Object.keys(window.__sofar.project.placements).length),0,'nothing placed by itself');
  await p.reload();await openFirstRecord(p);await p.locator('[data-scene]').waitFor();assert.deepEqual(await label(p),['12월 14일'],'date persists');
  // A new screenshot added from the toolbar gets its date at once.
  const choose=p.waitForEvent('filechooser');await p.getByRole('button',{name:'사진 추가',exact:true}).click();
  await(await choose).setFiles([{name:'IMG_0001.PNG',mimeType:'image/png',buffer:screenshotPng('2026-12-03T08:00:00')}]);
  await p.waitForFunction(()=>!window.__sofar.busy&&window.__sofar.project.photos.length===2,null,{timeout:8000});
  const keys=await p.evaluate(()=>window.__sofar.project.photos.map(x=>x.dateKey));assert.ok(keys.includes('2026-12-03'),'new screenshot dated: '+keys);
  checks.push(`${vp.width}×${vp.height}: old undated screenshot gets 12월 14일 (persists, not auto-placed); new screenshot dated 2026-12-03`);
  await ctx.close()}
 assert.deepEqual(errors,[]);console.log(checks);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
