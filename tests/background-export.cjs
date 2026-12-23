// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Regression: a photo background chosen in the background sheet must appear in the saved image and video.
// Exports decode originals as ImageBitmap (width/height, no naturalWidth); preview uses <img>.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seedTray}=require('./swipe-tray-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),ctx=await browser.newContext({viewport:{width:393,height:800},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],checks=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.__shares=[];navigator.canShare=()=>true;navigator.share=async d=>{window.__shares.push(d.files[0])}});
 await seedTray(p);await p.waitForFunction(()=>!!document.querySelector('[data-scene]'));
 const save=async kind=>{const n=await p.evaluate(()=>window.__shares.length);await p.locator(`[data-action=save-one][data-kind=${kind}]`).click();await p.locator('.save-result-actions [data-action=share]').click({timeout:180000});await p.waitForFunction(n=>window.__shares.length>n,n,{timeout:180000});await p.locator('[data-action=cancel-sheet]:visible').click()};
 const imageCorners=()=>p.evaluate(async()=>{const f=window.__shares.at(-1),b=await createImageBitmap(f),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d');x.drawImage(b,0,0);const g=(a,y)=>Array.from(x.getImageData(a,y,1,1).data).slice(0,3);return [g(8,8),g(b.width-8,b.height-8),g(b.width>>1,8)]});
 const videoCorner=()=>p.evaluate(async()=>{const f=window.__shares.at(-1),v=document.createElement('video');v.muted=true;v.src=URL.createObjectURL(f);await new Promise(r=>v.onloadeddata=r);v.currentTime=Math.max(0,v.duration-.1);await new Promise(r=>v.onseeked=r);const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext('2d');x.drawImage(v,0,0);const g=(a,y)=>Array.from(x.getImageData(a,y,1,1).data).slice(0,3);return [g(8,8),g(c.width-8,c.height-8)]});
 const openBackground=async()=>{const direct=p.locator('[data-action=sheet][data-sheet=background]');if(await direct.count())await direct.first().click();else{await p.locator('[data-action=sheet][data-sheet=decorate],[data-action=sheet][data-sheet=editor-menu]').first().click();await p.locator('[data-action=sheet][data-sheet=background]').first().click()}await p.locator('#background-preview').waitFor()};
 await save('image');const before=await imageCorners();
 await openBackground();await p.locator('input[data-file=background]').setInputFiles(__dirname+'/fixtures/jan-early.jpg');await p.waitForFunction(()=>!!window.__sofar&&document.querySelector('#background-preview canvas'),null,{timeout:30000}).catch(()=>{});await p.waitForTimeout(500);await p.getByRole('button',{name:'적용',exact:true}).click();await p.waitForFunction(()=>!!window.__sofar.project.background);
 await save('image');const photoBg=await imageCorners();
 await openBackground();await p.locator('[data-action=draft-plain]').click();await p.getByRole('button',{name:'적용',exact:true}).click();await p.waitForFunction(()=>window.__sofar.project.defaultBackground==='plain'&&!window.__sofar.project.background);
 await save('image');const plain=await imageCorners();
 const differs=(a,b)=>a.some((v,i)=>Math.abs(v-b[i])>12);
 assert.ok(differs(photoBg[0],plain[0])||differs(photoBg[1],plain[1]),`photo background missing in saved image: ${JSON.stringify({photoBg,plain})}`);
 assert.ok(differs(photoBg[0],before[0])||differs(photoBg[1],before[1]),'saved image still shows the previous background');
 checks.push('Saved PNG shows the chosen photo background, differs from the plain and previous backgrounds');
 await openBackground();await p.locator('input[data-file=background]').setInputFiles(__dirname+'/fixtures/jan-early.jpg');await p.waitForTimeout(800);await p.getByRole('button',{name:'적용',exact:true}).click();await p.waitForFunction(()=>!!window.__sofar.project.background);
 await save('video');const vPhoto=await videoCorner();assert.ok(differs(vPhoto[0],plain[0])||differs(vPhoto[1],plain[1]),`photo background missing in saved video: ${JSON.stringify({vPhoto,plain})}`);checks.push('Saved MP4 last frame shows the chosen photo background');
 assert.deepEqual(errors,[]);console.log(checks,JSON.stringify({before,photoBg,plain,vPhoto}));await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
