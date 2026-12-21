// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Real browser output, rollback and backup compatibility; not a physical Safari test.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}),page=await browser.newPage({viewport:{width:393,height:852},acceptDownloads:true}),checks=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date('2026-12-13T12:00:00Z'));
 await page.addInitScript(()=>localStorage.setItem('sofar.intro.v3','done'));
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:3001');
 const buffer=fs.readFileSync(__dirname+'/fixtures/jan-early.jpg');buffer.write('2026:12:02',buffer.indexOf('2026:01:01'),'ascii');
 await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;window.failOnce=true;IDBObjectStore.prototype.put=function(...args){if(this.name==='projects'&&window.failOnce){window.failOnce=false;throw new Error('Injected storage failure')}return original.apply(this,args)}});
 await page.locator('[data-file=photos]').setInputFiles({name:'dec.jpg',mimeType:'image/jpeg',buffer});
 await page.getByRole('button',{name:'사진 넣기 다시 시도',exact:true}).waitFor();
 const counts=await page.evaluate(async()=>{const db=await new Promise(r=>{const q=indexedDB.open('so-far-monthly',2);q.onsuccess=()=>r(q.result)});return Promise.all(['projects','assets'].map(s=>new Promise(r=>{const q=db.transaction(s).objectStore(s).count();q.onsuccess=()=>r(q.result)})))});
 assert.deepEqual(counts,[0,0]);checks.push('Failed import atomically rolls back projects and assets');
 await page.getByRole('button',{name:'사진 넣기 다시 시도',exact:true}).click();
 await page.waitForFunction('window.__sofar.page==="studio"&&!window.__sofar.busy');
 assert.equal(await page.evaluate('window.__sofar.project.photos.length'),1);checks.push('Retry imports once without duplicate photos');
 assert.equal(await page.evaluate('window.__sofar.project.ratio'),'3:2');await page.getByRole('button',{name:'달력 비율 3:2 변경',exact:true}).click();await page.locator('[data-action=pick-ratio][data-ratio="9:16"]').click();await page.waitForFunction('window.__sofar.project.ratio==="9:16"');
 const downloadPromise=page.waitForEvent('download',{timeout:180000});
 await page.locator('[data-action=save-one][data-kind=video]').click();await page.locator('.save-result-preview video').waitFor({timeout:180000});assert.ok(await page.evaluate(()=>{const v=document.querySelector('.save-result-preview video');return v.muted&&v.loop&&v.autoplay&&v.hasAttribute('playsinline')}),'video preview autoplays muted on loop before saving');await page.getByRole('button',{name:'파일로 저장',exact:true}).click();
 const download=await downloadPromise,video=__dirname+'/redesign-output.mp4';await download.saveAs(video);await page.getByRole('button',{name:'닫기',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.scrim'));
 const probe=JSON.parse(spawnSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',video],{encoding:'utf8'}).stdout),stream=probe.streams[0];
 assert.equal(stream.codec_name,'h264');assert.equal(stream.width,2160);assert.equal(stream.height,3840);assert.equal(stream.avg_frame_rate,'30/1');assert.equal(Number(stream.nb_read_frames),71);assert.ok(Math.abs(Number(probe.format.duration)-71/30)<.034);assert.equal(spawnSync('ffmpeg',['-v','error','-i',video,'-f','null','-']).status,0);checks.push('Direct reels save generates fully decodable H264 2160×3840, 30fps, 71 frames, 2.37 seconds');
 await page.waitForFunction('!window.__sofar.busy');
 await page.getByRole('button',{name:'뒤로',exact:true}).click();await page.getByRole('button',{name:'설정',exact:true}).click();
 await page.getByRole('button',{name:'전체 기록 백업 저장',exact:true}).click();const backupDownload=page.waitForEvent('download');await page.getByRole('button',{name:'백업 파일 저장',exact:true}).click();const backup=await backupDownload,file=__dirname+'/redesign-backup-fixture.json';await backup.saveAs(file);
 const data=JSON.parse(fs.readFileSync(file));assert.equal(data.version,1);assert.equal(data.projects[0].schema,1);assert.equal(data.projects[0].duration,7);assert.equal(data.assets.length,1);assert.equal(Buffer.compare(Buffer.from(data.assets[0].blob.split(',')[1],'base64'),buffer),0);checks.push('Version 1 backup preserves original photo bytes and legacy duration metadata');
 await page.locator('[data-action=cancel-sheet]').click();
 // Import a previous-format project with landscape, legacy shape and custom crop.
 data.projects[0].ratio='3:2';data.projects[0].shape='circle';data.projects[0].duration=5;data.projects[0].placements[2].crop={dx:.2,dy:-.1,zoom:1.6,shape:'circle'};
 await page.locator('[data-file=restore]').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await page.waitForFunction('window.__sofar.page==="records"&&!window.__sofar.busy');
 const restored=await page.evaluate(()=>window.__sofar.projects.find(p=>p.ratio==='3:2'));
 assert.equal(restored.shape,'circle');assert.equal(restored.duration,5);assert.deepEqual(restored.placements[2].crop,{dx:.2,dy:-.1,zoom:1.6,shape:'circle'});assert.equal(restored.photos[0].dateKey,'2026-12-02');assert.notEqual(restored.id,data.projects[0].id);
 await page.locator('[data-action=open][data-id="'+restored.id+'"]').click();await page.locator('[data-scene]').waitFor();await page.reload();await page.getByRole('button',{name:'최근 편집 전체 보기',exact:true}).click();await page.locator('[data-action=open][data-id="'+restored.id+'"]').click();await page.waitForFunction('window.__sofar.project?.ratio==="3:2"');assert.equal(await page.evaluate('window.__sofar.project.placements[2].crop.zoom'),1.6);checks.push('Legacy v1 landscape backup opens as separate copy; crop, shape, capture date and duration survive reload');
 assert.deepEqual(errors,[]);checks.push('No browser runtime errors');
 fs.writeFileSync(__dirname+'/redesign-output-results.json',JSON.stringify({checks,scope:'Chromium actual encoder, download and IndexedDB; physical Safari not tested'},null,2));console.log(checks);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
