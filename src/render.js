import {tr,isKo,LANG,LOCALE} from './i18n.js';import {defaultBackgroundURL} from './backgrounds.js';
import {getAsset} from './storage.js';
import {geometry,months,fullMonths,calendarCrop,cropRatio,clampCrop,appearance} from './core.js';
import {themeOf} from './themes.js';
const defaultImages=new Map();
export async function defaultScenery(p){const path=defaultBackgroundURL(p);if(!defaultImages.has(path))defaultImages.set(path,(async()=>{const response=await fetch(path);if(!response.ok)throw Error(tr('기본 배경을 읽지 못했습니다. 새로고침 후 다시 시도해 주세요.'));return imageBlob(await response.blob())})().catch(error=>{defaultImages.delete(path);throw error}));return defaultImages.get(path)}
const media=new Map(),urls=new Map(),tiles=new Map();
export async function assetURL(id){if(urls.has(id))return urls.get(id);const a=await getAsset(id);if(!a)return '';const url=URL.createObjectURL(a.preview);urls.set(id,url);return url}
export async function imageBlob(blob){const url=URL.createObjectURL(blob);try{const image=new Image();image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}}
export async function loadMedia(id){if(!id)return null;if(media.has(id))return media.get(id);const a=await getAsset(id);if(!a)throw Error(tr('사진 사본을 찾을 수 없습니다. 사진을 다시 선택해 주세요.'));let source;
 if(a.kind==='video'){const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';const url=URL.createObjectURL(a.blob);video.src=url;await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error(tr('이 영상은 브라우저에서 재생할 수 없습니다.')))});if(!Number.isFinite(video.duration)||video.duration<=0)throw Error(tr('영상 길이를 확인할 수 없습니다.'));source={a,video,url}}
 else source={a,image:await imageBlob(a.preview)};
 media.set(id,source);return source}
export async function prepareMedia(p,loader=loadMedia){if(!p.background&&p.defaultBackground!=='plain')await defaultScenery(p);for(const id of new Set([...Object.values(p.placements).map(x=>x.assetId),p.background].filter(Boolean)))await loader(id)}
export function clearCache(){for(const v of media.values())if(v.video){v.video.pause();v.video.removeAttribute('src');v.video.load();URL.revokeObjectURL(v.url)}for(const url of urls.values())URL.revokeObjectURL(url);media.clear();urls.clear();tiles.clear()}
export async function makePhoto(file,background=false){if(file.size>50*1024*1024)throw Error(tr('사진은 50MB 이하로 선택해 주세요.'));const image=await imageBlob(file),limit=background?3072:768,s=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*s));canvas.height=Math.max(1,Math.round(image.naturalHeight*s));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const preview=await canvasBlob(canvas,'image/jpeg',.88);return {id:crypto.randomUUID(),kind:'image',blob:file,preview,width:canvas.width,height:canvas.height,createdAt:Date.now()}}
export function canvasBlob(canvas,type='image/png',quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error(tr('이미지를 만들지 못했습니다.'))),type,quality))}
function basePath(ctx,shape,x,y,w,h){ctx.beginPath();if(shape==='circle'||shape==='cstamp')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);else if(shape==='round')ctx.roundRect(x,y,w,h,.12*Math.min(w,h));else ctx.rect(x,y,w,h);ctx.clip()}
// Inset on both axes by the same proportion: crop aspect and position stay intact.
export const STAMP_PHOTO_INSET=.035;
export function photoTile(image,original,w,h){
 const c=clampCrop(original,image.naturalWidth||image.width,image.naturalHeight||image.height),canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w));canvas.height=Math.max(1,Math.round(h));w=canvas.width;h=canvas.height;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';const ratio=cropRatio(c),fw=Math.min(w,h*ratio),fh=fw/ratio,x=(w-fw)/2,y=(h-fh)/2,
 paper=c.shape==='stamp'||c.shape==='cstamp',inset=paper?STAMP_PHOTO_INSET:0,px=x+fw*inset,py=y+fh*inset,pw=fw*(1-2*inset),ph=fh*(1-2*inset),
 sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height,cover=Math.max(pw/sw,ph/sh)*c.zoom,iw=sw*cover,ih=sh*cover;
 ctx.save();basePath(ctx,c.shape,x,y,fw,fh);
 if(paper){ctx.fillStyle='#f5f2ea';ctx.fillRect(x,y,fw,fh);ctx.save();basePath(ctx,c.shape==='cstamp'?'circle':'square',px,py,pw,ph)}
 ctx.drawImage(image,px+(pw-iw)/2+c.dx*pw,py+(ph-ih)/2+c.dy*ph,iw,ih);
 if(paper)ctx.restore();ctx.restore();
 ctx.globalCompositeOperation='destination-out';
 function hole(cx,cy,r){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill()}
 if(c.shape==='stamp')for(let e=0;e<4;e++){const L=e%2?fh:fw,n=Math.max(3,Math.round(L/(.085*Math.min(fw,fh)))),pitch=L/n,r=.012*Math.min(fw,fh);for(let i=0;i<n;i++){const p=(i+.5)*pitch;hole(e===0||e===2?x+p:e===1?x+fw:x,e===1||e===3?y+p:e===2?y+fh:y,r)}}
 if(c.shape==='cstamp'){const R=fw/2;for(let i=0;i<32;i++){const angle=2*Math.PI*i/32;hole(x+R+R*Math.cos(angle),y+R+R*Math.sin(angle),.012*fw)}}
 return canvas
}
// Fill + scenery or photo background. Exports cache this as one output-sized layer so a large
// original is not redrawn every video frame (heavy on iPhone).
async function paintBackground(ctx,p,W,H,loader){ctx.fillStyle=plainInk(p);ctx.fillRect(0,0,W,H);
 if(!p.background&&p.defaultBackground!=='plain'){const image=await defaultScenery(p),s=Math.max(W/image.naturalWidth,H/image.naturalHeight)*Math.max(1,Math.min(5,Number(p.backgroundCrop?.zoom)||1));ctx.drawImage(image,(W-image.naturalWidth*s)/2+(p.backgroundCrop?.x||0)*(image.naturalWidth*s-W)/2,(H-image.naturalHeight*s)/2+(p.backgroundCrop?.y||0)*(image.naturalHeight*s-H)/2,image.naturalWidth*s,image.naturalHeight*s)}
 if(p.background){const bg=await loader(p.background);let image=bg.image;if(bg.video)image=bg.video;const sw=image.videoWidth||image.naturalWidth||image.width,sh=image.videoHeight||image.naturalHeight||image.height,s=Math.max(W/sw,H/sh)*Math.max(1,Math.min(5,Number(p.backgroundCrop?.zoom)||1));ctx.drawImage(image,(W-sw*s)/2+(p.backgroundCrop?.x||0)*(sw*s-W)/2,(H-sh*s)/2+(p.backgroundCrop?.y||0)*(sh*s-H)/2,sw*s,sh*s)}
}
// Calendar text color (title, weekdays, dates). Projects without textColor keep the original white.
/** Plain background color; projects without plainColor keep the original deep blue. */
export const PLAIN_DEFAULT='#263c4b';
export function plainInk(p){return /^#[0-9a-f]{6}$/i.test(p?.plainColor||'')?p.plainColor:PLAIN_DEFAULT}
export function textInk(p){return /^#[0-9a-f]{6}$/i.test(p?.textColor||'')?p.textColor:'#ffffff'}
function isDarkInk(hex){const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return .2126*r+.7152*g+.0722*b<110}
// 모눈 노트: graph-paper lines over the plain paper color.
function gridPaper(ctx,W,H,ink){const step=Math.max(6,Math.min(W,H)*.038);ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.09;ctx.lineWidth=Math.max(1,Math.min(W,H)*.0012);ctx.beginPath();for(let x=step/2;x<W;x+=step){ctx.moveTo(Math.round(x)+.5,0);ctx.lineTo(Math.round(x)+.5,H)}for(let y=step/2;y<H;y+=step){ctx.moveTo(0,Math.round(y)+.5);ctx.lineTo(W,Math.round(y)+.5)}ctx.stroke();ctx.restore()}
// 모눈 노트: a photo pasted on the page: white border on square shapes, soft shadow, a slight tilt, tape on some days.
function notePhoto(ctx,tile,slot,sw,sh,shape,W){const cx=slot.x+slot.w/2,cy=slot.y+slot.h/2,angle=((slot.day*37)%7-3)*.011,framed=shape==='square'||shape==='round',border=framed?Math.max(1.5,sw*.055):0;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.shadowColor='rgba(30,40,60,.26)';ctx.shadowBlur=sw*.08;ctx.shadowOffsetY=sw*.03;
 if(framed){ctx.fillStyle='#ffffff';ctx.beginPath();if(shape==='round')ctx.roundRect(-sw/2-border,-sh/2-border,sw+2*border,sh+2*border,.12*Math.min(sw,sh));else ctx.rect(-sw/2-border,-sh/2-border,sw+2*border,sh+2*border);ctx.fill();ctx.shadowColor='transparent'}
 ctx.drawImage(tile,-sw/2,-sh/2,sw,sh);ctx.shadowColor='transparent';
 if(slot.day%6===3){ctx.rotate(-angle*2.5);ctx.fillStyle='rgba(232,210,160,.82)';const tw=sw*.42,th=Math.max(3,sw*.12);ctx.fillRect(-tw/2,-sh/2-border-th*.55,tw,th)}
 ctx.restore()}
async function drawSceneUnqueued(p,canvas,time=Infinity,loader=loadMedia){const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,l=geometry(p,W,H);ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,W,H);
 const layer=loader.backgroundLayer?.(W,H);if(layer)ctx.drawImage(layer,0,0);else await paintBackground(ctx,p,W,H,loader);
 ctx.fillStyle=`rgba(0,0,0,${p.dim})`;ctx.fillRect(0,0,W,H);const theme=themeOf(p),note=theme==='note';if(note&&!p.background&&p.defaultBackground==='plain')gridPaper(ctx,W,H,textInk(p));const ink=textInk(p),darkInk=isDarkInk(ink);ctx.save();ctx.translate(W*(1-l.scale)/2,l.top);ctx.scale(l.scale,l.scale);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='alphabetic';const fullTitle=p.title===months[p.month-1]?fullMonths[p.month-1]:p.title;if(note){ctx.font=`italic 500 ${(l.landscape?.036:.13)*W}px SoFarSerif,Georgia,serif`;label(fullTitle,W/2,l.titleH*.86)}else{ctx.font=`500 ${(l.landscape?.028:.12)*W}px ${l.landscape?'SoFarUI,Arial,sans-serif':'SoFarSerif,Georgia,serif'}`;label(l.landscape?fullTitle.toUpperCase():p.title,W/2,l.titleH*.8)}
 if(p.weekdays){ctx.font=`500 ${(l.landscape?.014:.026)*W}px SoFarUI,Arial,sans-serif`;const names=note?['M','T','W','T','F','S','S']:l.landscape?['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY']:['MON','TUE','WED','THU','FRI','SAT','SUN'];names.forEach((s,i)=>label(s,l.x0+(i+.5)*l.cell,l.titleH+l.gap+l.weekdayH*.65))}
 function label(text,x,y,shadow=false){ctx.save();if(shadow){ctx.shadowColor=darkInk?'#fff6':'#0008';ctx.shadowBlur=.0018*W;ctx.shadowOffsetY=.0008*W}ctx.fillText(text,x,y);ctx.restore()}
 const sorted=Object.keys(p.placements).map(Number).sort((a,b)=>a-b);
 for(const slot of l.slots){const placement=p.placements[slot.day];if(p.dates&&note){ctx.textAlign='left';ctx.font=`400 ${(l.landscape?.013:.024)*W}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;ctx.save();ctx.globalAlpha=.72;ctx.fillText(String(slot.day),l.landscape?slot.dateX:slot.x,l.landscape?slot.dateY:slot.y-.06*l.cell);ctx.restore()}else if(p.dates&&(!l.landscape||!placement)){ctx.textAlign=l.landscape?'left':'center';ctx.font=`400 ${(l.landscape?.014:.027)*W}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;label(String(slot.day),slot.dateX,slot.dateY,true)}if(!placement)continue;const motion=appearance(time,sorted.indexOf(slot.day),sorted.length,p.duration,p.motion);if(motion.alpha===0)continue;const crop=calendarCrop(p,placement.crop,l.landscape),key=JSON.stringify([placement.assetId,crop,Math.round(slot.w),Math.round(slot.h)]),cache=loader.tileCache||tiles;let tile=cache.get(key);if(!tile){const source=await loader(placement.assetId);if(!source.image)continue;try{tile=photoTile(source.image,crop,slot.w,slot.h)}finally{source.release?.()}if(cache.size>160)cache.clear();cache.set(key,tile)}ctx.globalAlpha=motion.alpha;const sw=slot.w*motion.scale,sh=slot.h*motion.scale;if(note)notePhoto(ctx,tile,slot,sw,sh,crop.shape,W);else ctx.drawImage(tile,slot.x+(slot.w-sw)/2,slot.y+(slot.h-sh)/2,sw,sh);ctx.globalAlpha=1}
 ctx.restore();return l}
let renderQueue=Promise.resolve();
export function drawScene(p,canvas,time=Infinity,loader=loadMedia){const job=renderQueue.then(()=>drawSceneUnqueued(p,canvas,time,loader));renderQueue=job.catch(()=>{});return job}
export async function sceneCanvas(p,W,H,time=Infinity,loader=loadMedia){await Promise.all([document.fonts.load('500 20px SoFarSerif'),document.fonts.load('400 20px SoFarUI')]);await prepareMedia(p,loader);const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;await drawScene(p,canvas,time,loader);return canvas}

// Export sessions never use compressed thumbnails. Decode one photo at a time,
// cache only output-sized tiles, and release originals when their pixels are drawn.
export async function createExportSession(p,{cancelled=()=>false}={}){
 let background=null,closed=false;const cache=new Map();
 const check=()=>{if(closed||cancelled())throw new DOMException(tr('출력을 취소했습니다.'),'AbortError')};
 const loader=async id=>{
  check();if(id===p.background&&background)return {...background,release:undefined};
  const a=await getAsset(id);if(!a)throw Error(tr('원본 사진을 찾을 수 없습니다. 사진을 다시 선택해 주세요.'));
  if(a.kind==='video')return loadMedia(id);
  const blob=a.blob||a.preview;let image;
  try{image=await createImageBitmap(blob)}catch{image=await imageBlob(blob)}
  const release=()=>image.close?.();try{check()}catch(e){release();throw e}
  const source={a,image,release};if(id===p.background){background=source;return {...source,release:undefined}}return source;
 };
 loader.tileCache=cache;
 try{await Promise.all([document.fonts.load('500 20px SoFarSerif'),document.fonts.load('400 20px SoFarUI')]);if(!p.background&&p.defaultBackground!=='plain')await defaultScenery(p);check()}catch(e){background?.release();throw e}
 let layer=null,staticBackground=!p.background;
 if(p.background){const bg=await loader(p.background);staticBackground=!bg.video}
 loader.backgroundLayer=(W,H)=>layer&&layer.width===W&&layer.height===H?layer:null;
 return {render:async(canvas,time=Infinity)=>{check();if(staticBackground&&!loader.backgroundLayer(canvas.width,canvas.height)){const next=document.createElement('canvas');next.width=canvas.width;next.height=canvas.height;const c=next.getContext('2d');c.imageSmoothingQuality='high';await paintBackground(c,p,next.width,next.height,loader);check();layer=next;background?.release();background=null}await drawScene(p,canvas,time,loader);drawBrandMark(canvas,p)},close:()=>{closed=true;background?.release();background=null;layer=null;cache.clear()}};
}
/** Saved photos and videos carry a small Lookback wordmark in the bottom-right corner (brand / word of mouth). Not drawn in the editor preview. */
export function drawBrandMark(canvas,p){const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,size=Math.max(12,Math.round(Math.min(W,H)*.03)),pad=Math.round(size*.95);
 ctx.save();ctx.font=`500 ${size}px SoFarSerif, Georgia, serif`;ctx.textAlign='right';ctx.textBaseline='alphabetic';ctx.globalAlpha=.62;ctx.fillStyle=textInk(p);
 const dark=textInk(p).toLowerCase()!=='#ffffff'&&parseInt(textInk(p).slice(1,3),16)<128;ctx.shadowColor=dark?'rgba(255,255,255,.35)':'rgba(0,0,0,.45)';ctx.shadowBlur=size*.35;
 ctx.fillText('Lookback',W-pad,H-pad);ctx.restore()}
export async function renderExportImage(p,width,height,options){const session=await createExportSession(p,options);try{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;await session.render(canvas);return canvas}finally{session.close()}}
