// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// 붙여넣기 스티커: a copied image (on iPhone, a subject lifted in Photos → 복사) is pasted from the sticker sheet or with a
// paste event, trimmed to its visible pixels, kept with the project, drawn in the editor and in the saved image, survives a
// reload, and comes back as a recent tile. An empty clipboard explains how to copy a subject.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{seed}=require('./usability-fixture.cjs');
const shots=process.env.SHOTS;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://127.0.0.1:3001'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await seed(p);await p.bringToFront();
 // a transparent 400×300 PNG with a red disc (r 60) off-centre, like a lifted subject with empty space around it
 const copyDisc=()=>p.evaluate(async()=>{const c=document.createElement('canvas');c.width=400;c.height=300;const x=c.getContext('2d');x.fillStyle='#e8213a';x.beginPath();x.arc(150,140,60,0,Math.PI*2);x.fill();const blob=await new Promise(r=>c.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])});
 const images=()=>p.evaluate(()=>(window.__sofar.project.decor||[]).filter(d=>d.kind==='image'));
 const red=sel=>p.evaluate(sel=>{let n=0;for(const c of document.querySelectorAll(sel)){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<70&&d[i+2]<90&&d[i+3]>200)n++}return n},sel);
 await copyDisc();
 await p.locator('[data-action=sheet][data-sheet=sticker]').click();await p.locator('[data-action=paste-sticker]').waitFor();
 const tile=await p.locator('[data-action=paste-sticker]').boundingBox();assert.ok(tile.width>=48&&tile.height>=48,'paste tile is a full-size target');
 if(shots)await p.screenshot({path:`${shots}/paste-sheet.png`});
 await p.locator('[data-action=paste-sticker]').click();await p.waitForFunction(()=>(window.__sofar.project.decor||[]).some(d=>d.kind==='image'));
 let list=await images();assert.equal(list.length,1);assert.ok(Math.abs(list[0].ar-1)<.04,'trimmed to the disc: square, not 4:3');assert.match(list[0].src,/^data:image\/png;base64,/);assert.ok(list[0].src.length<1_600_000);
 checks.push('Paste tile reads the copied image, trims the transparent margin and adds it as a sticker');
 await p.waitForFunction(()=>document.querySelector('.decor-item canvas'));await p.waitForTimeout(300);assert.ok(await red('.decor-item canvas')>2000,'the editor layer shows the pasted image');
 assert.equal(await p.locator('.decor-item').first().getAttribute('aria-label'),'붙여넣은 스티커');
 if(shots)await p.screenshot({path:`${shots}/paste-editor.png`});
 // the saved image contains it
 await p.locator('[data-action=save-one][data-kind=image]').click();await p.waitForFunction('!window.__sofar.busy&&window.__sofar.output?.type==="image/png"');
 const saved=await p.evaluate(async()=>{const b=await createImageBitmap(window.__sofar.output),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<70&&d[i+2]<90)n++;return n});
 assert.ok(saved>5000,'saved image includes the pasted sticker');checks.push('The saved image includes the pasted sticker');
 await p.locator('[data-action=cancel-sheet]:visible').first().click();await p.waitForFunction(()=>!document.querySelector('#modal-root .sheet'));
 // reload: still there, and the sheet offers it again as a recent tile
 await p.reload();await p.locator('[data-scene]').waitFor().catch(()=>{});
 await p.waitForFunction(()=>window.__sofar?.project||window.__sofar?.page==='home');
 if(await p.evaluate(()=>window.__sofar.page)!=='studio'){await require('./usability-fixture.cjs').openFirstRecord(p);await p.locator('[data-scene]').waitFor()}
 assert.equal((await images()).length,1,'kept after reload');
 await p.locator('[data-action=sheet][data-sheet=sticker]').click();await p.locator('[data-action=add-image-sticker]').first().waitFor();assert.equal(await p.locator('[data-action=add-image-sticker]').count(),1);
 await p.locator('[data-action=add-image-sticker]').first().click();await p.waitForFunction(()=>(window.__sofar.project.decor||[]).filter(d=>d.kind==='image').length===2);
 checks.push('A pasted sticker survives a reload and can be added again from the recent tile');
 // a paste event (⌘V, or 붙여넣기 in the text menu) works too
 await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d');x.fillStyle='#2050e0';x.fillRect(10,30,100,40);const blob=await new Promise(r=>c.toBlob(r,'image/png'));const dt=new DataTransfer();dt.items.add(new File([blob],'s.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true}))});
 await p.waitForFunction(()=>(window.__sofar.project.decor||[]).filter(d=>d.kind==='image').length===3);list=await images();assert.ok(Math.abs(list[2].ar-.4)<.03,'paste event image trimmed to 100×40');
 checks.push('A paste event adds the image as a sticker');
 // nothing copied: a clear hint
 await p.evaluate(()=>navigator.clipboard.writeText('hello'));
 await p.locator('[data-action=sheet][data-sheet=sticker]').click();await p.locator('[data-action=paste-sticker]').click();
 await p.waitForFunction(()=>/복사한 이미지가 없어요/.test(document.querySelector('#toast')?.textContent||''));assert.equal((await images()).length,3);
 checks.push('An empty clipboard explains how to copy a subject in Photos');
 assert.deepEqual(errors,[]);await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
