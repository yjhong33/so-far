exports.goHome=async page=>{for(let i=0;i<5;i++){const before=await page.evaluate(()=>window.__sofar.page);if(before==='home'){await page.waitForFunction(()=>!document.querySelector('#app[data-entering]'));return}await page.getByRole('button',{name:'뒤로',exact:true}).click();await page.waitForFunction(previous=>window.__sofar.page!==previous,before)}throw Error('Home navigation did not complete')};
exports.openFirstRecord=async page=>{await exports.goHome(page);await page.getByRole('button',{name:'최근 편집 전체 보기',exact:true}).click();await page.locator('.record-card>button').first().click();await page.waitForFunction(()=>!!document.querySelector('[data-scene]')?.onclick)};
// Only bundled example assets, in an isolated browser context. No personal photos.
exports.seed=async(page,base='http://127.0.0.1:3001')=>{
 await page.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));
 await page.goto(base);
 await page.evaluate(async()=>{
  const make=async(id,path)=>{const blob=await(await fetch(path)).blob(),image=await createImageBitmap(blob),asset={id,owner:'qa-editor',kind:'image',blob,preview:blob,width:image.width,height:image.height};image.close();return asset};
  const assets=await Promise.all([make('qa-photo','/intro-photos.png'),make('qa-unplaced','/month-03.webp'),make('qa-background','/month-06.webp')]);
  const project={id:'qa-editor',schema:1,year:2026,month:12,title:'Dec',ratio:'9:16',shape:'cstamp',dim:.22,dates:true,weekdays:true,photos:[{assetId:'qa-photo',day:2,dateKey:'2026-12-02'},{assetId:'qa-unplaced',day:null,dateKey:null}],placements:{2:{assetId:'qa-photo',crop:null}},background:null,defaultBackground:'month-12',motion:'one',duration:7,createdAt:1,updatedAt:1};
  const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('so-far-monthly',2);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
  await new Promise((resolve,reject)=>{const t=db.transaction(['assets','projects'],'readwrite');for(const asset of assets)t.objectStore('assets').put(asset);t.objectStore('projects').put(project);t.oncomplete=resolve;t.onerror=()=>reject(t.error)});db.close();
 });
 await page.reload();await exports.openFirstRecord(page);await page.locator('[data-scene]').waitFor();await page.waitForFunction(()=>!!document.querySelector('[data-scene]')?.onclick);await page.waitForFunction(()=>!document.querySelector('#app[data-entering]'));
};
