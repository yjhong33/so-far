// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Video export fallbacks: iPhone-class devices start at 1080p, a failing encoder size retries smaller,
// no WebCodecs → MediaRecorder recording, nothing available → a clear error, and the iPhone app sends
// large videos to the share sheet in pieces. Chromium only; real iPhone/WKWebView NOT RUN.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{spawnSync}=require('child_process'),{seed,openFirstRecord}=require('./usability-fixture.cjs');
const BASE=process.env.BASE||'http://127.0.0.1:3001',IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const spy=()=>{window.__configs=[];const E=window.VideoEncoder;if(E){const c=E.prototype.configure;E.prototype.configure=function(cfg){window.__configs.push([cfg.width,cfg.height]);if(window.__failAbove&&cfg.width>window.__failAbove)throw new DOMException('test: too large','NotSupportedError');return c.call(this,cfg)}}};
async function run(browser,{name,context={},init=[],expectError=false,native=false}){
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',...context}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await ctx.addInitScript(spy);for(const f of init)await ctx.addInitScript(f);
 await seed(p,BASE);await openFirstRecord(p);await p.waitForTimeout(3500);
 const warm=await p.evaluate(()=>window.__configs.length);
 await p.locator('[data-action=save-one][data-kind=video]').click();
 if(expectError){await p.waitForFunction(()=>!window.__sofar.busy&&/영상을 만들지 못했어요/.test(document.querySelector('#toast')?.textContent||''),null,{timeout:60000});const text=await p.locator('#toast').textContent();assert.deepEqual(errors,[]);await ctx.close();return {text}}
 await p.waitForFunction(()=>!window.__sofar.busy&&window.__sofar.output?.type?.startsWith('video/'),null,{timeout:180000});await p.locator('.save-result-preview video').waitFor();
 const {type,b64,configs}=await p.evaluate(async()=>{const o=window.__sofar.output,buf=new Uint8Array(await o.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode(...buf.subarray(i,i+32768));return {type:o.type,b64:btoa(s),configs:window.__configs}});
 const file=`${__dirname}/video-fallback-${name}.${type==='video/mp4'?'mp4':'webm'}`;fs.writeFileSync(file,Buffer.from(b64,'base64'));
 const probe=JSON.parse(spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}).stdout||'{}'),stream=probe.streams?.[0];
 let shared=null;if(native){await p.getByRole('button',{name:'파일로 저장',exact:true}).click();await p.waitForFunction(()=>window.__lookbackPhotosMock.shares.length>0,null,{timeout:30000});shared=await p.evaluate(()=>({shares:window.__lookbackPhotosMock.shares,appends:window.__lookbackPhotosMock.appends}))}
 assert.deepEqual(errors,[]);await ctx.close();return {type,size:Buffer.from(b64,'base64').length,stream,duration:Number(probe.format?.duration),configs,warm,shared};
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']}),checks=[];
 // 1. iPhone: 1080p first, no background video pre-encode.
 const a=await run(browser,{name:'iphone',context:{userAgent:IPHONE,hasTouch:true,isMobile:true,deviceScaleFactor:3}});
 assert.equal(a.type,'video/mp4');assert.equal(a.stream.codec_name,'h264');assert.equal(a.stream.width,1080);assert.equal(a.stream.height,1920);assert.equal(a.warm,0,'no video pre-encode on iPhone');assert.deepEqual(a.configs,[[1080,1920]]);
 checks.push(`iPhone: H.264 1080×1920, ${(a.size/1e6).toFixed(1)}MB, no background pre-encode`);
 // 2. Desktop: the 4K encoder fails → retries at 1080p.
 const b=await run(browser,{name:'retry',init:[()=>{window.__failAbove=2000}]});
 assert.equal(b.stream.width,1080);assert.equal(b.stream.height,1920);assert.ok(b.configs.some(([w])=>w>2000)&&b.configs.at(-1)[0]===1080,'tried 4K, then 1080p');
 checks.push(`4K failure retries at 1080p (${b.configs.map(c=>c.join('×')).join(' → ')})`);
 // 3. No WebCodecs → real-time MediaRecorder recording.
 const c=await run(browser,{name:'record',init:[()=>{delete window.VideoEncoder;delete window.VideoFrame}]});
 assert.ok(c.size>10000,'recorded video has data');assert.ok(c.stream&&c.stream.width===1080&&c.stream.height===1920,'recorded at 1080×1920');
 checks.push(`no VideoEncoder → MediaRecorder ${c.type} ${c.stream.codec_name} ${c.stream.width}×${c.stream.height}`);
 // 4. Nothing available → clear error with the cause.
 const d=await run(browser,{name:'none',expectError:true,init:[()=>{delete window.VideoEncoder;delete window.VideoFrame;delete window.MediaRecorder}]});
 assert.match(d.text,/영상을 만들지 못했어요.*VideoEncoder 없음/);checks.push('nothing available → "영상을 만들지 못했어요 … (VideoEncoder 없음)"');
 // 5. iPhone app: large video goes to the share sheet in base64 pieces.
 const e=await run(browser,{name:'native',native:true,context:{userAgent:IPHONE,hasTouch:true,isMobile:true},init:[()=>{window.__sofarShareChunk=60000;window.__lookbackPhotosMock={shares:[],appends:[],async status(){return {status:'authorized'}},async appendFile({filename,data,reset}){this.appends.push({filename,len:data.length,bytes:atob(data).length,reset})},async shareFile({filename,data}){this.shares.push({filename,inline:data?data.length:0})}}}]});
 if(e.size>60000){assert.ok(e.shared.appends.length>=1&&e.shared.appends[0].reset===true&&e.shared.appends.slice(1).every(x=>!x.reset));assert.equal(e.shared.shares[0].inline,0,'share sheet uses the written file');assert.equal(e.shared.appends.reduce((n,x)=>n+x.bytes,0),e.size,'pieces add up to the whole video');assert.match(e.shared.shares[0].filename,/\.mp4$/);checks.push(`app share: ${e.shared.appends.length} pieces, then share sheet`)}
 else{assert.ok(e.shared.shares[0].inline>0);checks.push(`app share: small file sent inline (${(e.size/1e6).toFixed(1)}MB)`)}
 await browser.close();console.log(checks)})().catch(e=>{console.error(e);process.exit(1)});
