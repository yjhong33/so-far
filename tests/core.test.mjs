import test from 'node:test';import assert from 'node:assert/strict';import {days,offset,dateParts,createProject,geometry,formats,defaultCrop,clampCrop,cropRatio,appearance,animationTiming,videoTiming,PHOTO_INTERVAL,PHOTO_TRANSITION,assign,exifDate} from '../src/core.js';
test('Gregorian dates, leap years and strict missing-date handling',()=>{assert.equal(days(2024,2),29);assert.equal(days(2100,2),28);assert.equal(offset(2026,10),3);assert.equal(offset(2026,11),6);assert.equal(dateParts('2026-02-30'),null);assert.equal(dateParts('2026-1-1'),null);assert.equal(dateParts('2026-10-01').day,1)});
test('all dates fit 5 formats including six-week November',()=>{for(const[W,H]of Object.values(formats))for(const month of [2,10,11]){const p=createProject(2026,month),l=geometry(p,W,H);assert.equal(l.slots.length,days(2026,month));for(const r of l.slots){const x=W*(1-l.scale)/2+r.x*l.scale,y=l.top+r.y*l.scale;assert.ok(x>=0&&y>=0&&x+r.w*l.scale<=W+.001&&y+r.h*l.scale<=H+.001)}}});
test('crop clamps source coverage and preserves original value',()=>{for(const shape of ['square','circle','round','stamp','cstamp'])for(const ratio of ['1:1','3:4','4:3']){const original={zoom:4,dx:999,dy:-999,shape,ratio},c=clampCrop(original,300,200),r=cropRatio(c),cover=Math.max(r/300,1/200)*c.zoom;assert.equal(original.dx,999);assert.ok(Math.abs(c.dx)<=(300*cover-r)/(2*r)+1e-9);assert.ok(Math.abs(c.dy)<=(200*cover-1)/2+1e-9);if(['circle','cstamp'].includes(shape))assert.equal(r,1)}});
test('fixed cadence ends with a complete 1.5s hold for every photo count and effect',()=>{
 for(const count of [0,1,2,12,31])for(const effect of ['one','fade','all']){
  const timing=animationTiming(count,effect);assert.equal(timing.frames/30,timing.duration);assert.ok(timing.duration-timing.end>=1.5-1e-10);
  for(let i=0;i<count;i++)assert.equal(appearance(timing.end+.000001,i,count,999,effect).alpha,1);
 }
});
test('representative changes preserve other photos on the same day',()=>{const p=createProject(2026,10);p.photos=[{assetId:'a',day:1},{assetId:'b',day:1}];p.placements={1:{assetId:'a',crop:null}};assign(p,'a',2);assert.equal(p.placements[1].assetId,'b');assert.equal(p.placements[2].assetId,'a');assert.equal(p.photos.length,2);assign(p,'a',0);assert.equal(p.photos[0].day,null);assert.equal(p.placements[2],undefined)});
test('malformed EXIF cannot throw or invent a date',()=>{for(const bytes of [[],[255,216],[255,216,255,225,255,255]])assert.equal(exifDate(new Uint8Array(bytes).buffer),null)});

test('batch same-day preserves existing representative, crop and capture metadata',async()=>{const {applyBatchDates}=await import('../src/core.js');const p=createProject(2026,1);p.photos=[{assetId:'a',day:1,dateKey:'2026-01-01'},{assetId:'b',day:null,dateKey:null},{assetId:'c',day:null,dateKey:null}];p.placements={1:{assetId:'a',crop:{zoom:2}}};applyBatchDates(p,['b','c'],{startDay:1});assert.deepEqual(p.photos.map(a=>a.day),[1,1,1]);assert.deepEqual(p.placements[1],{assetId:'a',crop:{zoom:2}});assert.equal(p.photos[0].dateKey,'2026-01-01');assert.equal(p.photos[1].dateKey,null)});
test('consecutive dates follow import order and moving representative retains crop',async()=>{const {applyBatchDates}=await import('../src/core.js');const p=createProject(2026,1);p.photos=[{assetId:'a',day:1},{assetId:'b',day:null},{assetId:'c',day:12}];p.placements={1:{assetId:'a',crop:{zoom:3}},12:{assetId:'c',crop:null}};applyBatchDates(p,['b','a'],{mode:'consecutive',startDay:2});assert.deepEqual(p.photos.map(a=>a.day),[2,3,12]);assert.equal(p.placements[1],undefined);assert.equal(p.placements[2].crop.zoom,3);assert.equal(p.placements[12].assetId,'c')});
test('batch overflow and invalid selection are atomic including leap February',async()=>{const {applyBatchDates,planBatchDates}=await import('../src/core.js');for(const year of [2024,2026]){const p=createProject(year,2);p.photos=[{assetId:'a',day:null},{assetId:'b',day:null}];const before=structuredClone(p);assert.throws(()=>applyBatchDates(p,['a','b'],{mode:'consecutive',startDay:days(year,2)}));assert.deepEqual(p,before);assert.throws(()=>planBatchDates(p,[],{}));assert.throws(()=>planBatchDates(p,['missing'],{}));assert.equal(planBatchDates(p,['a','b'],{mode:'consecutive',startDay:days(year,2)-1}).at(-1).day,days(year,2))}});
test('batch no-op preserves crop and deliberately empty unrelated days',async()=>{const {applyBatchDates}=await import('../src/core.js');const p=createProject(2026,1);p.photos=[{assetId:'a',day:1},{assetId:'b',day:4},{assetId:'c',day:4},{assetId:'d',day:8}];p.placements={1:{assetId:'a',crop:{zoom:2}}};assert.equal(applyBatchDates(p,['a'],{startDay:1}).changed,0);assert.equal(p.placements[1].crop.zoom,2);applyBatchDates(p,['b'],{startDay:5});assert.equal(p.placements[4],undefined);assert.equal(p.placements[8],undefined);assert.equal(p.placements[5].assetId,'b')});

test('monthly grouping separates years and invalid/missing capture dates',async()=>{const {groupPhotosByMonth}=await import('../src/core.js');const groups=groupPhotosByMonth([{id:'a',dateKey:'2026-02-01'},{id:'b',dateKey:'2025-02-10'},{id:'c',dateKey:'2026-02-28'},{id:'d',dateKey:null},{id:'e',dateKey:'2026-02-30'}]);assert.deepEqual(groups.map(g=>[g.key,g.photos.length]),[['2025-02',1],['2026-02',2],['undated',2]])});
test('monthly import auto-places multiple months without mutating existing records or losing same-day crops',async()=>{const {planMonthlyImport}=await import('../src/core.js');const p=createProject(2026,1);p.photos=[{assetId:'old',dateKey:'2026-01-01',day:1}];p.placements={1:{assetId:'old',crop:{zoom:2}}};const before=structuredClone(p),assets=[{id:'a',dateKey:'2026-01-01'},{id:'b',dateKey:'2026-02-28'},{id:'c',dateKey:null}];const plan=planMonthlyImport([p],assets,{unknownMonth:'2026-02'});assert.deepEqual(p,before);assert.equal(plan.projects.length,2);assert.equal(plan.projects[0].id,p.id);assert.equal(plan.projects[0].photos.length,2);assert.deepEqual(plan.projects[0].placements,p.placements);assert.equal(plan.projects[1].placements[28].assetId,'b');assert.equal(plan.projects[1].photos[1].day,null);assert.equal(plan.assets[2].owner,plan.projects[1].id);assert.equal(assets[0].owner,undefined)});
test('monthly selection skips unselected groups and validates only selected undated fallback',async()=>{const {planMonthlyImport}=await import('../src/core.js');const assets=[{id:'a',dateKey:'2026-01-31'},{id:'b',dateKey:'2026-02-01'},{id:'c',dateKey:null}];const plan=planMonthlyImport([],assets,{selectedKeys:['2026-01'],unknownMonth:''});assert.equal(plan.assets.length,1);assert.equal(plan.projects[0].photos[0].day,31);assert.throws(()=>planMonthlyImport([],assets,{selectedKeys:[]}));assert.throws(()=>planMonthlyImport([],assets,{selectedKeys:['undated'],unknownMonth:'2026-13'}))});
test('multiple calendars in one month reuse active record then latest edited record',async()=>{const {planMonthlyImport}=await import('../src/core.js');const older=createProject(2026,1),newer=createProject(2026,1);older.updatedAt=1;newer.updatedAt=2;const assets=[{id:'a',dateKey:'2026-01-01'}];assert.equal(planMonthlyImport([older,newer],assets,{preferredId:older.id}).projects[0].id,older.id);assert.equal(planMonthlyImport([older,newer],assets).projects[0].id,newer.id)});

test('free placement keeps capture date, source companion and moved crop',async()=>{const {movePhoto}=await import('../src/core.js');const p=createProject(2026,12);p.photos=[{assetId:'a',dateKey:'2026-11-07',day:3},{assetId:'b',dateKey:'2026-12-03',day:3}];p.placements={3:{assetId:'a',crop:{zoom:2,shape:'stamp'}}};movePhoto(p,'a',31);assert.equal(p.photos[0].dateKey,'2026-11-07');assert.equal(p.photos[0].day,31);assert.equal(p.placements[3].assetId,'b');assert.equal(p.placements[31].crop.zoom,2);assert.equal(p.photos.length,2)});
test('free placement onto occupied day retains all photos and selects moved photo',async()=>{const {movePhoto}=await import('../src/core.js');const p=createProject(2026,12);p.photos=[{assetId:'a',day:1},{assetId:'b',day:3}];p.placements={1:{assetId:'a',crop:{zoom:3}},3:{assetId:'b',crop:{zoom:2}}};movePhoto(p,'a',3);assert.equal(p.photos.length,2);assert.equal(p.photos.filter(a=>a.day===3).length,2);assert.equal(p.placements[3].assetId,'a');assert.equal(p.placements[3].crop.zoom,3);assert.equal(p.placements[1],undefined);const saved=structuredClone(p);assert.equal(movePhoto(p,'a',3).changed,false);assert.deepEqual(p,saved)});
test('free placement invalid target is atomic and survives JSON roundtrip',async()=>{const {movePhoto}=await import('../src/core.js');const p=createProject(2026,2);p.photos=[{assetId:'a',dateKey:'2025-01-31',day:2}];p.placements={2:{assetId:'a',crop:null}};const before=structuredClone(p);assert.throws(()=>movePhoto(p,'a',29));assert.throws(()=>movePhoto(p,'missing',1));assert.deepEqual(p,before);movePhoto(p,'a',28);assert.equal(JSON.parse(JSON.stringify(p)).photos[0].day,28);assert.equal(p.photos[0].dateKey,'2025-01-31')});
test('free crop ratios stay bounded and preserve source coverage',()=>{for(const ratio of [.35,.8,1.7,2.8]){const source={zoom:2,dx:999,dy:-999,shape:'square',ratio:'free',freeRatio:ratio},c=clampCrop(source,1200,800),r=cropRatio(c),cover=Math.max(r/1200,1/800)*c.zoom;assert.equal(r,ratio);assert.ok(Math.abs(c.dx)<=(1200*cover-r)/(2*r)+1e-9);assert.ok(Math.abs(c.dy)<=(800*cover-1)/2+1e-9);assert.equal(source.dx,999)}});


test('photo intervals stay fixed across counts and legacy durations, 19.8% of the original reference pace (1.2x the previous 16.5%)',()=>{
 assert.ok(Math.abs(PHOTO_INTERVAL*.198-(5.2/30/1.5/1.2))<1e-12);
 assert.ok(Math.abs(PHOTO_TRANSITION*.198-.3/1.5/1.2)<1e-12);
 for(const effect of ['one','fade','all'])for(const count of [1,2,12,31])for(const duration of [5,7,30])for(let i=0;i<count;i++){
  const start=effect==='all'?0:i*PHOTO_INTERVAL;
  assert.ok(Math.abs(appearance(start+PHOTO_TRANSITION/2,i,count,duration,effect).alpha-.5)<1e-10);
 }
 const p=createProject(2026,12);p.placements={1:{assetId:'a'},3:{assetId:'b'}};p.photos=Array.from({length:100},()=>({}));assert.equal(videoTiming(p).frames,animationTiming(2).frames);p.duration=30;assert.equal(videoTiming(p).frames,animationTiming(2).frames);
});
test('enlarged photos keep column gaps and clear the next row dates in 4–6 week months',()=>{
 for(const year of [2024,2026,2027])for(let month=1;month<=12;month++)for(const[W,H]of Object.values(formats)){
  const l=geometry(createProject(year,month),W,H);
  for(const s of l.slots){assert.ok(s.w<l.cell);assert.ok(s.h<l.rowH);const next=l.slots.find(n=>n.day===s.day+7);if(next&&!l.landscape)assert.ok(s.y+s.h<next.dateY-.02*l.cell)}
 }
});


test('each calendar uses one ratio and shape despite mixed legacy crops, without mutating them',async()=>{
 const {calendarCrop,calendarPhotoRatio}=await import('../src/core.js');
 for(const [format,[W,H]]of Object.entries(formats))for(const shape of ['square','round','stamp','circle','cstamp']){
  const p={...createProject(2026,11),ratio:format,shape},layout=geometry(p,W,H),ratio=calendarPhotoRatio(p);
  for(const old of [null,{ratio:'3:4',shape:'circle',zoom:2,dx:.1,dy:-.2},{ratio:'free',freeRatio:2.8,shape:'stamp',zoom:3,dx:.2,dy:.1}]){
   const before=structuredClone(old),c=calendarCrop(p,old);assert.deepEqual(old,before);assert.equal(c.ratio,ratio);assert.equal(c.shape,shape);if(old)assert.equal(c.zoom,old.zoom);
   for(const slot of layout.slots)assert.ok(Math.abs(slot.w/slot.h-cropRatio(c))<1e-10);
   const safe=clampCrop(c,4032,3024);assert.equal(safe.ratio,ratio);assert.equal(safe.shape,shape);
  }
 }
});

test('removePhoto drops the photo and promotes another photo of the same day',async()=>{const {removePhoto}=await import('../src/core.js');const p={photos:[{assetId:'a',day:3},{assetId:'b',day:3},{assetId:'c',day:5}],placements:{3:{assetId:'a',crop:{x:1}},5:{assetId:'c',crop:null}}};
 assert.equal(removePhoto(p,'a'),true);assert.deepEqual(p.photos.map(x=>x.assetId),['b','c']);assert.deepEqual(p.placements[3],{assetId:'b',crop:null});
 assert.equal(removePhoto(p,'c'),true);assert.equal(p.placements[5],undefined);assert.equal(removePhoto(p,'zzz'),false)});
