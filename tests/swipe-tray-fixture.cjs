const {seed,openFirstRecord}=require('./usability-fixture.cjs');
exports.seedTray=async page=>{
 await seed(page);await page.evaluate(async()=>{
 const db=await new Promise(r=>{const q=indexedDB.open('so-far-monthly',2);q.onsuccess=()=>r(q.result)}),p=structuredClone(window.__sofar.project),image=await createImageBitmap(await(await fetch('/intro-photos.png')).blob()),assets=[];
 p.ratio='3:2';p.shape='square';p.photos=p.photos.filter(a=>a.day);
 for(let i=0;i<12;i++){const c=document.createElement('canvas');c.width=c.height=240;c.getContext('2d').drawImage(image,i%3*image.width/3,Math.floor(i/3)*image.height/4,image.width/3,image.height/4,0,0,240,240);const blob=await new Promise(r=>c.toBlob(r)),id='qa-slide-'+i;assets.push({id,owner:p.id,kind:'image',blob,preview:blob,width:240,height:240});p.photos.push({assetId:id,day:null,dateKey:i<3?`2026-12-${String(i+5).padStart(2,'0')}`:null})}image.close();
 await new Promise((r,j)=>{const t=db.transaction(['projects','assets'],'readwrite');t.objectStore('projects').put(p);for(const a of assets)t.objectStore('assets').put(a);t.oncomplete=r;t.onerror=()=>j(t.error)});db.close();
 });await page.reload();await openFirstRecord(page);
};
