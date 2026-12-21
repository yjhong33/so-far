import {tr,isKo,LANG,LOCALE} from './i18n.js';import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import {formats,imageFormats,videoTiming} from './core.js';
import {createExportSession} from './render.js';
// iPhone/iPad (Safari or the app's WKWebView): 4K canvases and encoders are fragile there, so video starts at 1080p.
export function constrainedDevice(){try{return /iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1||Boolean(globalThis.Capacitor?.isNativePlatform?.())}catch{return false}}
const even=n=>Math.max(2,Math.round(n/2)*2);
export function videoSizes(ratio){const full=formats[ratio]||formats['3:2'],hd=[even(full[0]*2/3),even(full[1]*2/3)],big=imageFormats[ratio];const list=constrainedDevice()?[full,hd]:[big,full,hd];return list.filter((s,i)=>s&&list.findIndex(t=>t&&t[0]===s[0]&&t[1]===s[1])===i)}
async function configFor([width,height]){
 if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return null;
 for(const codec of ['avc1.640033','avc1.4d0033','avc1.420033','avc1.4d0028','avc1.420028']){
  try{const config={codec,width,height,bitrate:Math.min(60_000_000,Math.max(8_000_000,Math.round(width*height*30*.2))),framerate:30,avc:{format:'avc'},latencyMode:'quality',bitrateMode:'variable'};const result=await VideoEncoder.isConfigSupported(config);if(result.supported)return result.config}catch{}
 }return null;
}
function recordType(){if(!globalThis.MediaRecorder||!globalThis.HTMLCanvasElement?.prototype.captureStream)return null;return ['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch{return false}})||null}
// True when some way of making a video exists in this browser.
export async function videoConfig(ratio){for(const size of videoSizes(ratio)){const c=await configFor(size);if(c)return c}return recordType()?{recorder:true}:null}
const abort=()=>new DOMException(tr('출력을 취소했습니다.'),'AbortError');
async function encodeWith(p,config,{progress,cancelled,pause}){
 const session=await createExportSession(p,{cancelled}),{width,height}=config,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const target=new ArrayBufferTarget(),muxer=new Muxer({target,video:{codec:'avc',width,height},fastStart:'in-memory',firstTimestampBehavior:'offset'});let failure=null;
 const encoder=new VideoEncoder({output:(chunk,meta)=>{try{muxer.addVideoChunk(chunk,meta)}catch(e){failure=e}},error:e=>{failure=e}}),timing=videoTiming(p);let held=false;
 try{encoder.configure(config);for(let i=0;i<timing.frames;i++){
  if(cancelled())throw abort();if(failure)throw failure;
  if(!held){await session.render(canvas,i/30);if(i/30>=timing.end)held=true}
  const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/30),duration:Math.round(1e6/30)});try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
  if(encoder.encodeQueueSize>=6)await encoder.flush();progress((i+1)/timing.frames);if(pause){await new Promise(r=>setTimeout(r,0));while(pause()&&!cancelled())await new Promise(r=>setTimeout(r,120))}else if(i%12===0)await new Promise(r=>setTimeout(r,0));
 }await encoder.flush();if(failure)throw failure;if(cancelled())throw abort();muxer.finalize();const blob=new Blob([target.buffer],{type:'video/mp4'});if(blob.size<1024)throw Error(tr('영상 데이터가 비어 있어요.'));return blob;
 }finally{session.close();if(encoder.state!=='closed')encoder.close()}
}
// Last resort: record the canvas in real time (Safari records MP4, Chromium WebM).
async function recordWith(p,[width,height],{progress,cancelled}){
 const type=recordType();if(!type)throw Error(tr('녹화를 지원하지 않아요.'));
 const session=await createExportSession(p,{cancelled}),canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';document.body.append(canvas);
 let stream=null;try{await session.render(canvas,0);stream=canvas.captureStream(30);const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8_000_000}),chunks=[];recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  const stopped=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=e=>reject(e.error||Error(tr('녹화 중 오류가 났어요.')))});
  const total=videoTiming(p).frames/30;recorder.start(250);const t0=performance.now();
  try{for(;;){if(cancelled())throw abort();const t=(performance.now()-t0)/1000;if(t>=total)break;await session.render(canvas,t);progress(Math.min(1,t/total));await new Promise(r=>requestAnimationFrame(r))}await session.render(canvas,total);await new Promise(r=>setTimeout(r,150))}
  finally{if(recorder.state!=='inactive')recorder.stop()}
  await stopped;if(cancelled())throw abort();const blob=new Blob(chunks,{type:type.split(';')[0]});if(blob.size<1024)throw Error(tr('녹화된 영상이 비어 있어요.'));progress(1);return blob}
 finally{stream?.getTracks().forEach(t=>t.stop());canvas.remove();session.close()}
}
/** `pause` (background warm-up only): yield after every frame and wait while it returns true, so animations and touches stay smooth. */
export async function encodeVideo(p,{progress=()=>{},cancelled=()=>false,pause=null}={}){
 const errors=[],sizes=videoSizes(p.ratio),opts={progress,cancelled,pause};
 for(const size of sizes){const config=await configFor(size);if(!config)continue;try{return await encodeWith(p,config,opts)}catch(e){if(e?.name==='AbortError'||cancelled())throw e;errors.push(`${size[0]}×${size[1]} ${e?.name||'Error'}: ${e?.message||e}`);console.warn('video encode failed',size,e)}}
 if(recordType()){try{return await recordWith(p,formats[p.ratio]||sizes.at(-1),opts)}catch(e){if(e?.name==='AbortError'||cancelled())throw e;errors.push(`record ${e?.name||'Error'}: ${e?.message||e}`);console.warn('video record failed',e)}}
 const detail=errors.length?errors.at(-1):(!globalThis.VideoEncoder?tr('VideoEncoder 없음'):tr('지원하는 설정 없음'));
 const error=Error(tr`영상을 만들지 못했어요. 이미지로 저장하거나 앱을 다시 열어 시도해 주세요. (${detail})`);error.name='VideoExportError';error.attempts=errors;throw error;
}
