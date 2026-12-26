import {tr,isKo,LANG,LOCALE} from './i18n.js';import {defaultBackgroundURL} from './backgrounds.js';
import {getAsset} from './storage.js';
import {ART,ART_FONTS} from './themeArt.js';import {drawDecor,decorFontLoads,decorImagesReady} from './decor.js';
import {geometry,CARD_THEMES,months,fullMonths,calendarCrop,cropRatio,clampCrop,appearance,speedOf} from './core.js';
import {themeOf,SEASONS,seasonOf,FILM_ACCENT,COVER_PAPER,XMAS} from './themes.js';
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
// Where the photo sits inside its tile, as fractions: stamps have an even paper margin; 즉석 사진 (print) has a white
// card with a deeper bottom edge, like an instant print. The crop editor uses the same window.
export function photoWindow(shape){if(shape==='print')return {x:.075,y:.075,w:.85,h:.71};if(shape==='stamp'||shape==='cstamp'){const i=STAMP_PHOTO_INSET;return {x:i,y:i,w:1-2*i,h:1-2*i}}return {x:0,y:0,w:1,h:1}}
export function photoTile(image,original,w,h){
 const c=clampCrop(original,image.naturalWidth||image.width,image.naturalHeight||image.height),canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w));canvas.height=Math.max(1,Math.round(h));w=canvas.width;h=canvas.height;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';const ratio=cropRatio(c),fw=Math.min(w,h*ratio),fh=fw/ratio,x=(w-fw)/2,y=(h-fh)/2,
 print=c.shape==='print',paper=c.shape==='stamp'||c.shape==='cstamp'||print,win=photoWindow(c.shape),px=x+fw*win.x,py=y+fh*win.y,pw=fw*win.w,ph=fh*win.h,
 sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height,cover=Math.max(pw/sw,ph/sh)*c.zoom,iw=sw*cover,ih=sh*cover;
 ctx.save();basePath(ctx,c.shape,x,y,fw,fh);
 if(paper){ctx.fillStyle=print?'#fdfcf8':'#f5f2ea';ctx.fillRect(x,y,fw,fh);if(print){ctx.strokeStyle='rgba(0,0,0,.08)';ctx.lineWidth=Math.max(1,fw*.006);ctx.strokeRect(x+ctx.lineWidth/2,y+ctx.lineWidth/2,fw-ctx.lineWidth,fh-ctx.lineWidth)}ctx.save();basePath(ctx,c.shape==='cstamp'?'circle':'square',px,py,pw,ph)}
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
async function paintBackground(ctx,p,W,H,loader){if(themeOf(p)==='cover'){ctx.fillStyle=COVER_PAPER;ctx.fillRect(0,0,W,H);const hero=geometry(p,W,H).hero;ctx.save();ctx.beginPath();ctx.rect(0,0,hero.w,hero.h);ctx.clip();await paintBackground(ctx,{...p,theme:null},hero.w,hero.h,loader);ctx.restore();return}ctx.fillStyle=plainInk(p);ctx.fillRect(0,0,W,H);
 if(!p.background&&p.defaultBackground!=='plain'){const image=await defaultScenery(p),s=Math.max(W/image.naturalWidth,H/image.naturalHeight)*Math.max(1,Math.min(5,Number(p.backgroundCrop?.zoom)||1));ctx.drawImage(image,(W-image.naturalWidth*s)/2+(p.backgroundCrop?.x||0)*(image.naturalWidth*s-W)/2,(H-image.naturalHeight*s)/2+(p.backgroundCrop?.y||0)*(image.naturalHeight*s-H)/2,image.naturalWidth*s,image.naturalHeight*s)}
 if(p.background){const bg=await loader(p.background);let image=bg.image;if(bg.video)image=bg.video;const sw=image.videoWidth||image.naturalWidth||image.width,sh=image.videoHeight||image.naturalHeight||image.height,s=Math.max(W/sw,H/sh)*Math.max(1,Math.min(5,Number(p.backgroundCrop?.zoom)||1));ctx.drawImage(image,(W-sw*s)/2+(p.backgroundCrop?.x||0)*(sw*s-W)/2,(H-sh*s)/2+(p.backgroundCrop?.y||0)*(sh*s-H)/2,sw*s,sh*s)}
}
// Calendar text color (title, weekdays, dates). Projects without textColor keep the original white.
/** Plain background color; projects without plainColor keep the original deep blue. */
export const PLAIN_DEFAULT='#263c4b';
export function plainInk(p){return /^#[0-9a-f]{6}$/i.test(p?.plainColor||'')?p.plainColor:PLAIN_DEFAULT}
export function textInk(p){return /^#[0-9a-f]{6}$/i.test(p?.textColor||'')?p.textColor:'#ffffff'}
export function isDarkInk(hex){const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return .2126*r+.7152*g+.0722*b<110}
// ---- Themes (see themes.js). 'basic' draws exactly as before; the others change paper, type and how photos sit.
const MONO_FONT="ui-monospace,SFMono-Regular,Menlo,'DejaVu Sans Mono',monospace";
function rng(seed){let x=seed>>>0||1;return ()=>((x=Math.imul(x^x>>>15,2246822507)^Math.imul(x^x>>>13,3266489909),x^=x>>>16)>>>0)/4294967296}
// 모눈 노트: graph-paper lines over the plain paper color.
function gridPaper(ctx,W,H,ink){const step=Math.max(6,Math.min(W,H)*.038);ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.09;ctx.lineWidth=Math.max(1,Math.min(W,H)*.0012);ctx.beginPath();for(let x=step/2;x<W;x+=step){ctx.moveTo(Math.round(x)+.5,0);ctx.lineTo(Math.round(x)+.5,H)}for(let y=step/2;y<H;y+=step){ctx.moveTo(0,Math.round(y)+.5);ctx.lineTo(W,Math.round(y)+.5)}ctx.stroke();ctx.restore()}
// 인스턴트: warm kraft board with a soft light falloff.
function kraft(ctx,W,H){ctx.save();const g=ctx.createRadialGradient(W*.5,H*.35,0,W*.5,H*.5,Math.hypot(W,H)*.62);g.addColorStop(0,'rgba(255,240,210,.22)');g.addColorStop(1,'rgba(60,35,10,.22)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}
// 계절: a light scatter of the season's motif (snow, petals, sun dots, leaves), the same for a month every time.
function seasonMotif(ctx,W,H,p){const s=SEASONS[seasonOf(p.month)],r=rng(p.month*7919+(p.year||0)),m=Math.min(W,H),n=Math.round(34*Math.max(W,H)/m);ctx.save();
 for(let i=0;i<n;i++){const x=r()*W,y=r()*H,z=.6+r()*.8,a=r()*Math.PI*2;ctx.save();ctx.translate(x,y);ctx.rotate(a);
  if(s.motif==='snow'){ctx.globalAlpha=.25+r()*.45;ctx.fillStyle=i%9===0?s.accent:'#ffffff';if(i%5===0){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=m*.0024;ctx.lineCap='round';ctx.beginPath();for(let k=0;k<6;k++){const t=k*Math.PI/3,L=m*.011*z;ctx.moveTo(0,0);ctx.lineTo(Math.cos(t)*L,Math.sin(t)*L)}ctx.stroke()}else{ctx.beginPath();ctx.arc(0,0,m*.0042*z,0,Math.PI*2);ctx.fill()}}
  else if(s.motif==='petal'){ctx.globalAlpha=.35+r()*.35;ctx.fillStyle=i%4?s.accent:'#ffffff';ctx.beginPath();ctx.ellipse(0,0,m*.012*z,m*.0062*z,0,0,Math.PI*2);ctx.fill()}
  else if(s.motif==='sun'){ctx.globalAlpha=.35+r()*.35;ctx.fillStyle=i%3?s.accent:'#ffffff';ctx.beginPath();ctx.arc(0,0,m*.0045*z,0,Math.PI*2);ctx.fill();if(i%7===0){ctx.strokeStyle=s.accent;ctx.lineWidth=m*.002;ctx.beginPath();for(let k=0;k<8;k++){const t=k*Math.PI/4;ctx.moveTo(Math.cos(t)*m*.008,Math.sin(t)*m*.008);ctx.lineTo(Math.cos(t)*m*.013,Math.sin(t)*m*.013)}ctx.stroke()}}
  else{ctx.globalAlpha=.4+r()*.35;ctx.fillStyle=i%3?s.accent:'#a8452a';ctx.beginPath();ctx.ellipse(0,0,m*.013*z,m*.0065*z,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=m*.0016;ctx.beginPath();ctx.moveTo(m*.013*z,0);ctx.lineTo(m*.019*z,0);ctx.stroke()}
  ctx.restore()}
 ctx.restore()}
function grayscale(canvas){const c=canvas.getContext('2d'),d=c.getImageData(0,0,canvas.width,canvas.height),a=d.data;for(let i=0;i<a.length;i+=4){let y=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];y=Math.max(0,Math.min(255,(y-128)*1.08+132));a[i]=a[i+1]=a[i+2]=y}c.putImageData(d,0,0);return canvas}
// A photo pasted on paper: white border (square/rounded shapes, ring for circles), soft shadow, optional tilt and tape.
function pastedPhoto(ctx,tile,rect,shape,{tilt=0,tape=false,border=.055,shadow=.26}={}){const {x,y,w,h}=rect,cx=x+w/2,cy=y+h/2,framed=shape==='square'||shape==='round'||shape==='circle',b=framed?Math.max(1.5,w*border):0;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(tilt);ctx.shadowColor=`rgba(30,40,60,${shadow})`;ctx.shadowBlur=w*.08;ctx.shadowOffsetY=w*.03;
 if(framed){ctx.fillStyle='#ffffff';ctx.beginPath();if(shape==='circle')ctx.ellipse(0,0,w/2+b,h/2+b,0,0,Math.PI*2);else if(shape==='round')ctx.roundRect(-w/2-b,-h/2-b,w+2*b,h+2*b,.12*Math.min(w,h));else ctx.rect(-w/2-b,-h/2-b,w+2*b,h+2*b);ctx.fill();ctx.shadowColor='transparent'}
 ctx.drawImage(tile,-w/2,-h/2,w,h);ctx.shadowColor='transparent';
 if(tape){ctx.rotate(-tilt*2.5);ctx.fillStyle='rgba(232,210,160,.82)';const tw=w*.42,th=Math.max(3,w*.12);ctx.fillRect(-tw/2,-h/2-b-th*.55,tw,th)}
 ctx.restore()}
function cellTop(l,slot){return l.titleH+l.gap+l.weekdayH+l.gridGap+slot.row*l.rowH}
// 인스턴트: the print (card) and the photo inside it, fitted to the cell.
function instantCard(l,slot){const cw=Math.min(.9*l.cell,.92*l.rowH/1.2),ch=cw*1.2,x=l.x0+slot.col*l.cell+(l.cell-cw)/2,y=cellTop(l,slot)+(l.rowH-ch)/2,ps=cw*.86;return {card:{x,y,w:cw,h:ch},photo:{x:x+cw*.07,y:y+cw*.07,w:ps,h:ps}}}
// 필름: each week is a strip; frames sit between the sprocket rows.
function filmBand(l,row){const y=l.titleH+l.gap+l.weekdayH+l.gridGap+row*l.rowH;return {x:l.x0-l.cell*.06,y:y+l.rowH*.03,w:l.cell*7.12,h:l.rowH*.94}}
function filmFrame(l,slot){const band=filmBand(l,slot.row),fw=Math.min(.86*l.cell,band.h*.6*(l.landscape?4/3:1)),fh=l.landscape?fw*.75:fw;return {x:l.x0+slot.col*l.cell+(l.cell-fw)/2,y:band.y+band.h*.2,w:fw,h:fh}}
function photoRect(theme,l,slot){if(theme==='instant')return instantCard(l,slot).photo;if(theme==='film')return filmFrame(l,slot);return {x:slot.x,y:slot.y,w:slot.w,h:slot.h}}
function themeCrop(theme,crop){if(theme==='receipt')return {...crop,shape:'circle'};if(theme==='instant')return {...crop,shape:'square',ratio:'1:1'};if(theme==='film')return {...crop,shape:'square'};return crop}
// 크리스마스: soft snow and gold stars, a string of lights with baubles hanging from it along the top, holly at the corners,
// a decorated tree (bottom-left) and a snowman (bottom-right) on snowbanks. All drawn under the photos, so a six-week
// month simply covers part of them.
function bauble(ctx,x,y,r,color){const g=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.25,color);g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle=g;ctx.globalAlpha*=.55;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.globalAlpha/=.55;ctx.fillStyle='#d8b35a';ctx.fillRect(x-r*.32,y-r*1.18,r*.64,r*.3)}
function star(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.45:r;k?ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):ctx.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.closePath();ctx.fill()}
function holly(ctx,x,y,s,flip){ctx.save();ctx.translate(x,y);ctx.scale(flip?-1:1,1);ctx.fillStyle='#2f6b3c';for(const [a,len] of [[-.5,1],[.35,.9],[1.15,.8]]){ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);for(let k=0;k<=6;k++){const t=k/6,w=Math.sin(t*Math.PI)*s*.32*(k%2?1:.7);ctx.lineTo(t*s*len,-w)}for(let k=6;k>=0;k--){const t=k/6,w=Math.sin(t*Math.PI)*s*.32*(k%2?1:.7);ctx.lineTo(t*s*len,w)}ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=s*.03;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*len*.9,0);ctx.stroke();ctx.restore()}for(const [dx,dy] of [[-.05,-.1],[.14,.02],[.0,.16]]){const g=ctx.createRadialGradient(dx*s-s*.04,dy*s-s*.04,s*.01,dx*s,dy*s,s*.13);g.addColorStop(0,'#ff8a8a');g.addColorStop(1,'#a3131f');ctx.fillStyle=g;ctx.beginPath();ctx.arc(dx*s,dy*s,s*.12,0,Math.PI*2);ctx.fill()}ctx.restore()}
function christmasTree(ctx,cx,base,h){const w=h*.72;ctx.save();ctx.fillStyle='#5a3a24';ctx.fillRect(cx-h*.06,base-h*.13,h*.12,h*.13);
 const layer=(yTop,yBot,half)=>{const g=ctx.createLinearGradient(cx-half,0,cx+half,0);g.addColorStop(0,'#1d5a36');g.addColorStop(.5,'#2f7d4a');g.addColorStop(1,'#174a2c');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(cx,yTop);ctx.quadraticCurveTo(cx+half*.35,yTop+(yBot-yTop)*.55,cx+half,yBot);ctx.quadraticCurveTo(cx,yBot+h*.04,cx-half,yBot);ctx.quadraticCurveTo(cx-half*.35,yTop+(yBot-yTop)*.55,cx,yTop);ctx.fill()};
 const b=base-h*.12;layer(b-h*.55,b,w/2);layer(b-h*.75,b-h*.3,w*.4);layer(b-h*.92,b-h*.55,w*.29);
 // garland
 ctx.strokeStyle='#e5b95c';ctx.lineWidth=h*.014;for(const [y,half] of [[b-h*.2,w*.4],[b-h*.45,w*.3],[b-h*.66,w*.2]]){ctx.beginPath();ctx.moveTo(cx-half,y-h*.05);ctx.quadraticCurveTo(cx,y+h*.05,cx+half,y-h*.09);ctx.stroke()}
 const cols=['#e23b45','#e5b95c','#5fa8d3','#f3f0e8','#e23b45','#e5b95c','#5fa8d3'];[[-.24,.1],[.2,.07],[-.05,.18],[.3,.02],[-.15,-.18],[.12,-.15],[0,-.33],[-.1,-.05],[.22,-.33]].forEach(([dx,dy],k)=>{const x=cx+dx*w,y=b-h*.33+dy*h;ctx.save();ctx.shadowColor='rgba(0,0,0,.3)';ctx.shadowBlur=h*.02;bauble(ctx,x,y,h*.035,cols[k%cols.length]);ctx.restore()});
 ctx.save();ctx.shadowColor='#ffd76a';ctx.shadowBlur=h*.08;star(ctx,cx,b-h*.93,h*.075,'#ffd36a');ctx.restore();ctx.restore()}
function christmasDecor(ctx,W,H,p){const m=Math.min(W,H),r=rng(p.month*104729+(p.year||0)),n=Math.round(30*Math.max(W,H)/m),land=W>H;ctx.save();
 const v=ctx.createRadialGradient(W/2,H*.42,m*.2,W/2,H*.5,Math.max(W,H)*.75);v.addColorStop(0,'rgba(255,255,255,0)');v.addColorStop(1,'rgba(40,0,8,.35)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
 for(let i=0;i<n;i++){const x=r()*W,y=r()*H,z=.5+r()*.9;ctx.globalAlpha=.18+r()*.42;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,m*.004*z,0,Math.PI*2);ctx.fill()}
 for(let i=0;i<Math.round(n/5);i++){ctx.globalAlpha=.35+r()*.35;star(ctx,r()*W,m*.08+r()*(H-m*.2),m*(.006+r()*.006),'#e5b95c')}
 ctx.globalAlpha=1;
 // lights with hanging baubles
 const y0=m*.028,amp=m*.022,bulbs=Math.round(W/(m*.075)),colors=['#ff5a5f','#ffd166','#7bd389','#8ecdf5','#ffffff'],wire=t=>y0+Math.abs(Math.sin(t*Math.PI*bulbs/2))*amp;
 const hang=land?[.15,.25,.35,.65,.75,.85]:[.15,.25,.75,.85],deco=land?['#e23b45','#e5b95c','#3f8f5a','#e5b95c','#e23b45','#5fa8d3']:['#e5b95c','#e23b45','#3f8f5a','#e5b95c'];hang.forEach((t,k)=>{const x=t*W,y=wire(t),len=m*(land?.03:.06)*(k%2?.75:1.15),R=m*(land?.014:.024);ctx.strokeStyle='rgba(240,220,180,.6)';ctx.lineWidth=Math.max(1,m*.002);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+len);ctx.stroke();ctx.save();ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=m*.012;bauble(ctx,x,y+len+R*1.1,R,deco[k]);ctx.restore()});
 ctx.strokeStyle='rgba(20,10,10,.55)';ctx.lineWidth=Math.max(1,m*.003);ctx.beginPath();for(let k=0;k<=80;k++){const x=k/80*W,y=wire(k/80);k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
 for(let k=0;k<bulbs;k++){const t=(k+.5)/bulbs,x=t*W,y=wire(t)+m*.012,c=colors[k%colors.length];ctx.save();ctx.shadowColor=c;ctx.shadowBlur=m*.03;ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,m*.0075,m*.011,0,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle='#2b1a14';ctx.fillRect(x-m*.004,y-m*.016,m*.008,m*.007)}
 // holly in the top corners, under the lights
 holly(ctx,m*.05,m*(land?.1:.13),m*(land?.05:.075),false);holly(ctx,W-m*.05,m*(land?.1:.13),m*(land?.05:.075),true);
 // snowbanks, tree and snowman
 const s=m*(land?.075:.1),by=H-m*.015;ctx.fillStyle='#f7f3ec';ctx.beginPath();ctx.moveTo(0,H-s*.8);ctx.quadraticCurveTo(W*.18,H-s*1.25,W*.42,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(W*.55,H);ctx.quadraticCurveTo(W*.78,H-s*1.3,W,H-s*.9);ctx.lineTo(W,H);ctx.closePath();ctx.fill();
 christmasTree(ctx,m*.15,H-s*.62,s*3.1);
 const bx=W-m*.13,ball=(x,y,rad)=>{const g=ctx.createRadialGradient(x-rad*.35,y-rad*.4,rad*.1,x,y,rad);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#d9e1ea');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill()};
 const r1=s*.62,r2=s*.46,r3=s*.33,y1=by-s*.95,y2=y1-r1-r2*.75,y3=y2-r2-r3*.7;ctx.save();ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=s*.15;ball(bx,y1,r1);ctx.restore();ball(bx,y2,r2);ball(bx,y3,r3);
 ctx.strokeStyle='#5a3a24';ctx.lineWidth=s*.045;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(bx-r2*.9,y2-r2*.1);ctx.lineTo(bx-r2*1.9,y2-r2*.8);ctx.moveTo(bx-r2*1.6,y2-r2*.6);ctx.lineTo(bx-r2*1.75,y2-r2*1.05);ctx.moveTo(bx+r2*.9,y2-r2*.1);ctx.lineTo(bx+r2*1.85,y2-r2*.75);ctx.stroke();
 ctx.fillStyle='#c62f3a';ctx.beginPath();ctx.roundRect(bx-r3*1.05,y3+r3*.62,r3*2.1,r3*.42,r3*.2);ctx.fill();ctx.fillRect(bx+r3*.35,y3+r3*.8,r3*.42,r3*1.05);
 ctx.fillStyle='#1d1d1f';[[-.38,-.12],[.38,-.12]].forEach(([dx,dy])=>{ctx.beginPath();ctx.arc(bx+dx*r3,y3+dy*r3,r3*.1,0,Math.PI*2);ctx.fill()});[0,.42,.84].forEach(k=>{ctx.beginPath();ctx.arc(bx,y2-r2*.45+k*r2,r2*.09,0,Math.PI*2);ctx.fill()});
 ctx.fillStyle='#f08a24';ctx.beginPath();ctx.moveTo(bx,y3+r3*.08);ctx.lineTo(bx+r3*.75,y3+r3*.22);ctx.lineTo(bx,y3+r3*.32);ctx.closePath();ctx.fill();
 ctx.fillStyle='#1d1d1f';ctx.fillRect(bx-r3*1.05,y3-r3*.92,r3*2.1,r3*.2);ctx.fillRect(bx-r3*.68,y3-r3*1.85,r3*1.36,r3*1.0);ctx.fillStyle='#c62f3a';ctx.fillRect(bx-r3*.68,y3-r3*1.05,r3*1.36,r3*.16);
 ctx.restore()}
// 커버: binder rings where the cover photo meets the calendar paper (across the top edge of the paper in portrait,
// down its left edge in landscape).
function coverRings(ctx,W,H,hero){const land=W>H,m=Math.min(W,H),r=m*(land?.022:.021),L=land?H:W,n=Math.max(6,Math.round(L/(r*4.2))),pitch=L/n;ctx.save();
 // a soft shadow on the paper along the seam
 const sg=land?ctx.createLinearGradient(hero.w,0,hero.w+r*1.6,0):ctx.createLinearGradient(0,hero.h,0,hero.h+r*1.6);sg.addColorStop(0,'rgba(0,0,0,.16)');sg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sg;if(land)ctx.fillRect(hero.w,0,r*1.6,H);else ctx.fillRect(0,hero.h,W,r*1.6);
 for(let i=0;i<n;i++){const c=(i+.5)*pitch;ctx.save();if(land){ctx.translate(hero.w,c);ctx.rotate(-Math.PI/2)}else ctx.translate(c,hero.h);
  // punched hole in the paper, then the metal loop over the seam
  ctx.fillStyle='rgba(20,20,22,.78)';ctx.beginPath();ctx.ellipse(0,r*1.05,r*.34,r*.3,0,0,Math.PI*2);ctx.fill();
  const g=ctx.createLinearGradient(-r*.4,0,r*.4,0);g.addColorStop(0,'#6f7377');g.addColorStop(.45,'#f2f3f4');g.addColorStop(1,'#8d9195');ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=r*.36;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(r*.06,r*1.05);ctx.bezierCurveTo(r*.5,-r*.2,r*.35,-r*1.5,-r*.02,-r*1.45);ctx.stroke();ctx.strokeStyle=g;ctx.lineWidth=r*.26;ctx.beginPath();ctx.moveTo(0,r*1.02);ctx.bezierCurveTo(r*.42,-r*.2,r*.28,-r*1.45,-r*.06,-r*1.42);ctx.stroke();ctx.restore()}
 ctx.restore()}
// 다이어리 · 영수증: the paper card itself, drawn over the background photo and under the calendar.
function paperCard(ctx,l,p){const c=l.card,receipt=p.theme==='receipt',r=rng(p.month*7919+(p.year||0));ctx.save();
 const shape=()=>{ctx.beginPath();if(!receipt){ctx.roundRect(c.x,c.y,c.w,c.h,c.w*.012);return}const n=Math.round(c.w/(c.edge*1.1)),tw=c.w/n,e=c.edge*.55;ctx.moveTo(c.x,c.y+e);for(let i=0;i<n;i++){ctx.lineTo(c.x+(i+.5)*tw,c.y);ctx.lineTo(c.x+(i+1)*tw,c.y+e)}ctx.lineTo(c.x+c.w,c.y+c.h-e);for(let i=n-1;i>=0;i--){ctx.lineTo(c.x+(i+.5)*tw,c.y+c.h);ctx.lineTo(c.x+i*tw,c.y+c.h-e)}ctx.closePath()};
 ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=c.w*.05;ctx.shadowOffsetY=c.w*.015;ctx.fillStyle=receipt?'#fbfaf7':'#f3eee2';shape();ctx.fill();ctx.shadowColor='transparent';
 // paper grain
 ctx.save();shape();ctx.clip();for(let i=0;i<Math.round(c.w*c.h/900);i++){ctx.globalAlpha=.04+r()*.05;ctx.fillStyle=r()<.5?'#8a7a60':'#ffffff';ctx.fillRect(c.x+r()*c.w,c.y+r()*c.h,1.2,1.2)}ctx.restore();ctx.globalAlpha=1;
 if(receipt){// a metal bulldog clip holding the receipt at the top
  const cw=c.w*.2,chh=c.w*.07,cx=c.x+c.w/2-cw/2,cy=c.y-chh*.45,g=ctx.createLinearGradient(0,cy,0,cy+chh);g.addColorStop(0,'#f4f5f6');g.addColorStop(.5,'#a9adb2');g.addColorStop(1,'#dfe1e3');ctx.shadowColor='rgba(0,0,0,.3)';ctx.shadowBlur=c.w*.02;ctx.shadowOffsetY=c.w*.006;ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(cx,cy,cw,chh,chh*.18);ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='#8d9196';ctx.lineWidth=c.w*.006;ctx.beginPath();ctx.moveTo(cx+cw*.22,cy+chh*.1);ctx.quadraticCurveTo(c.x+c.w/2,cy-chh*.9,cx+cw*.78,cy+chh*.1);ctx.stroke();ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(cx+cw*.06,cy+chh*.62,cw*.88,chh*.08)}
 else{// two pieces of washi tape on the top corners
  for(const [tx,rot] of [[c.x+c.w*.08,-.62],[c.x+c.w*.92,.62]]){ctx.save();ctx.translate(tx,c.y+c.w*.01);ctx.rotate(rot);ctx.fillStyle='rgba(214,196,160,.82)';const w=c.w*.2,h=c.w*.055;ctx.fillRect(-w/2,-h/2,w,h);ctx.fillStyle='rgba(255,255,255,.25)';for(let k=0;k<5;k++)ctx.fillRect(-w/2+k*w/5,-h/2,w/10,h);ctx.restore()}}
 ctx.restore()}
function dashed(ctx,x1,x2,y,w){ctx.save();ctx.setLineDash([w*3,w*2.4]);ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();ctx.restore()}
async function drawSceneUnqueued(p,canvas,time=Infinity,loader=loadMedia){const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,l=geometry(p,W,H),LW=l.fontW||W,theme=themeOf(p);ctx.imageSmoothingQuality='high';if(ART_FONTS[theme])try{await document.fonts.load(ART_FONTS[theme])}catch{}if(p.decor?.length&&!p.hideDecor)try{await Promise.all([...decorFontLoads(p).map(f=>document.fonts.load(f,'가나')),decorImagesReady(p)])}catch{}ctx.clearRect(0,0,W,H);
 const layer=loader.backgroundLayer?.(W,H);if(layer)ctx.drawImage(layer,0,0);else await paintBackground(ctx,p,W,H,loader);
 const paper=!p.background&&p.defaultBackground==='plain';
 if(theme==='cover'){const h=l.hero;ctx.fillStyle=`rgba(0,0,0,${p.dim})`;ctx.fillRect(0,0,h.w,h.h);const g=ctx.createLinearGradient(0,h.h*.45,0,h.h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.42)');ctx.fillStyle=g;ctx.fillRect(0,0,h.w,h.h);coverRings(ctx,W,H,h)}
 else{ctx.fillStyle=`rgba(0,0,0,${p.dim})`;ctx.fillRect(0,0,W,H)}
 if(paper&&theme==='note')gridPaper(ctx,W,H,textInk(p));if(paper&&theme==='instant')kraft(ctx,W,H);if(paper&&theme==='seasons')seasonMotif(ctx,W,H,p);if(paper&&theme==='christmas')christmasDecor(ctx,W,H,p);if(paper&&ART[theme]?.paper)ART[theme].paper(ctx,W,H,p);if(l.card)paperCard(ctx,l,p);
 const ink=textInk(p),darkInk=isDarkInk(ink),fullTitle=p.title===months[p.month-1]?fullMonths[p.month-1]:p.title,custom=p.title!==months[p.month-1],m=Math.min(W,H);
 // 커버: the month name sits on the cover photo, outside the calendar's own transform.
 if(theme==='cover'){ctx.save();ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=m*.02;const h=l.hero,big=Math.min((W>H?.12:.14)*m,h.w*.8/Math.max(4,fullTitle.length*.5)),base=h.h-m*(W>H?.09:.07);ctx.font=`500 ${big}px SoFarSerif,Georgia,serif`;ctx.fillText(fullTitle,h.w/2,base);ctx.font=`600 ${big*.17}px SoFarUI,Arial,sans-serif`;ctx.globalAlpha=.9;ctx.fillText(String(p.year).split('').join(' '),h.w/2,base-big*.95);ctx.restore()}
 ctx.save();ctx.translate(l.left,l.top);ctx.scale(l.scale,l.scale);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 function label(text,x,y,shadow=false){ctx.save();if(shadow){ctx.shadowColor=darkInk?'#fff6':'#0008';ctx.shadowBlur=.0018*W;ctx.shadowOffsetY=.0008*W}ctx.fillText(text,x,y);ctx.restore()}
 const gridL=l.x0,gridR=l.x0+7*l.cell,count=l.slots.filter(s=>p.placements[s.day]).length;
 if(ART[theme]?.title)ART[theme].title(ctx,{l,p,W,H,LW,fullTitle,ink,gridL,gridR,custom});
 else if(theme==='note'||theme==='seasons'){ctx.font=`italic 500 ${(l.landscape?.036:.13)*LW}px SoFarSerif,Georgia,serif`;label(fullTitle,W/2,l.titleH*.86)}
 else if(theme==='christmas'){ctx.font=`italic 500 ${(l.landscape?.036:.125)*LW}px SoFarSerif,Georgia,serif`;label(fullTitle,W/2,l.titleH*.9);ctx.save();ctx.fillStyle=XMAS.gold;ctx.font=`600 ${(l.landscape?.011:.026)*LW}px SoFarUI,Arial,sans-serif`;const sub=(p.month===12?'MERRY CHRISTMAS':String(p.year)).split('').join(String.fromCharCode(8202));if(l.landscape){ctx.textAlign='left';ctx.fillText(sub,gridL,l.titleH*.9)}else ctx.fillText(sub,W/2,l.titleH*.9+.046*W);ctx.restore()}
 else if(theme==='film'){const t=custom?p.title.toUpperCase():`${months[p.month-1].toUpperCase()} '${String(p.year).slice(-2)}`;ctx.fillStyle=FILM_ACCENT;ctx.textAlign='left';ctx.font=`700 ${(l.landscape?.03:.085)*LW}px ${MONO_FONT}`;ctx.fillText(t,gridL,l.titleH*.78);ctx.fillStyle=ink;ctx.globalAlpha=.7;ctx.textAlign='right';ctx.font=`400 ${(l.landscape?.013:.024)*LW}px ${MONO_FONT}`;if(!l.landscape)ctx.fillText('LOOKBACK 400',gridR,l.titleH*.5);ctx.fillText(`${count} / ${l.slots.length} FRAMES`,gridR,l.titleH*.78);ctx.globalAlpha=1}
 else if(theme==='instant'){const size=(l.landscape?.02:.05)*W;ctx.font=`600 ${size}px SoFarUI,Arial,sans-serif`;const t=fullTitle.toUpperCase(),tw=ctx.measureText(t).width,pw=tw+size*1.6,ph=size*2.1;ctx.save();ctx.translate(W/2,l.titleH*.55);ctx.rotate(-.025);ctx.shadowColor='rgba(60,35,10,.3)';ctx.shadowBlur=size*.4;ctx.shadowOffsetY=size*.12;ctx.fillStyle='#fbf8f1';ctx.fillRect(-pw/2,-ph/2,pw,ph);ctx.shadowColor='transparent';ctx.fillStyle='#2b2420';ctx.textAlign='center';ctx.fillText(t,0,size*.36);ctx.restore()}
 else if(theme==='mono'){ctx.textAlign='left';ctx.font=`600 ${(l.landscape?.03:.075)*LW}px SoFarUI,Arial,sans-serif`;ctx.fillText(fullTitle,gridL,l.titleH*.72);ctx.textAlign='right';ctx.font=`400 ${(l.landscape?.014:.032)*LW}px SoFarUI,Arial,sans-serif`;ctx.fillText(String(p.year),gridR,l.titleH*.72);ctx.fillRect(gridL,l.titleH*.86,gridR-gridL,Math.max(1,W*.0018))}
 else if(theme==='cover'){}
 else if(theme==='diary'){const c=l.card,cw=c.w,y=c.pad+cw*.105;ctx.textAlign='left';ctx.font=`italic 500 ${cw*.1}px SoFarSerif,Georgia,serif`;ctx.fillText(fullTitle,gridL,y);ctx.textAlign='right';ctx.font=`600 ${cw*.03}px SoFarUI,Arial,sans-serif`;ctx.globalAlpha=.7;ctx.fillText(String(p.year).split('').join(String.fromCharCode(8202)),gridR,y-cw*.052);ctx.font=`400 ${cw*.026}px SoFarUI,Arial,sans-serif`;ctx.fillText(`${count} / ${l.slots.length}`,gridR,y);ctx.globalAlpha=1;ctx.fillRect(gridL,y+cw*.03,gridR-gridL,Math.max(1,cw*.004));
  // ruled grid and a memo area under it
  ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.2;ctx.lineWidth=Math.max(1,cw*.0025);const top=c.gridTop,bot=c.gridBottom;for(let k=0;k<=7;k++){const x=gridL+k*l.cell;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bot);ctx.stroke()}for(let k=0;k<=l.rows;k++){const yy=top+k*l.cell;ctx.beginPath();ctx.moveTo(gridL,yy);ctx.lineTo(gridR,yy);ctx.stroke()}
  ctx.globalAlpha=.55;ctx.textAlign='left';ctx.font=`600 ${cw*.024}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;ctx.fillText('MEMO',gridL,bot+cw*.055);ctx.globalAlpha=.2;for(const k of [1,2]){const yy=bot+cw*(.055+k*.042);ctx.beginPath();ctx.moveTo(gridL,yy);ctx.lineTo(gridR,yy);ctx.stroke()}ctx.restore()}
 else if(theme==='receipt'){const c=l.card,cw=c.w,mid=cw/2,lw=Math.max(1,cw*.0035);let y=c.edge+c.pad*.9;ctx.save();ctx.strokeStyle=ink;ctx.textAlign='center';ctx.font=`700 ${cw*.048}px ${MONO_FONT}`;ctx.fillText('LOOKBACK',mid,y);y+=cw*.036;ctx.font=`400 ${cw*.024}px ${MONO_FONT}`;ctx.fillText('MONTHLY RECEIPT',mid,y);y+=cw*.026;dashed(ctx,gridL,gridR,y,lw);y+=cw*.085;
  ctx.textAlign='left';ctx.font=`700 ${cw*.075}px ${MONO_FONT}`;ctx.fillText(fullTitle.toLowerCase(),gridL,y);ctx.textAlign='right';ctx.font=`400 ${cw*.028}px ${MONO_FONT}`;ctx.fillText(`YEAR ${p.year}`,gridR,y-cw*.04);ctx.fillText(`DAYS ${l.slots.length}`,gridR,y);y+=cw*.035;dashed(ctx,gridL,gridR,y,lw);
  // footer: totals, a barcode and a sign-off
  let f=c.gridBottom+cw*.03;dashed(ctx,gridL,gridR,f,lw);f+=cw*.045;ctx.font=`600 ${cw*.03}px ${MONO_FONT}`;ctx.textAlign='left';ctx.fillText('TOTAL',gridL,f);ctx.textAlign='right';ctx.fillText(`${count} / ${l.slots.length}`,gridR,f);f+=cw*.025;
  const bw=(gridR-gridL)*.62,bx=mid-bw/2,rb=rng(p.month*31+(p.year||0)*7);let x=bx;while(x<bx+bw){const w=cw*(.003+rb()*.007);if(rb()>.35)ctx.fillRect(x,f,w,cw*.05);x+=w+cw*(.002+rb()*.004)}f+=cw*.085;ctx.textAlign='center';ctx.font=`400 ${cw*.026}px ${MONO_FONT}`;ctx.globalAlpha=.8;ctx.fillText('SEE YOU NEXT MONTH',mid,f);ctx.restore()}
 else{ctx.font=`500 ${(l.landscape?.028:.12)*LW}px ${l.landscape?'SoFarUI,Arial,sans-serif':'SoFarSerif,Georgia,serif'}`;label(l.landscape?fullTitle.toUpperCase():p.title,W/2,l.titleH*.8)}
 if(p.weekdays&&ART[theme]?.weekdays)ART[theme].weekdays(ctx,{l,LW,names:['M','T','W','T','F','S','S'],y:l.titleH+l.gap+l.weekdayH*.65,ink});
 else if(p.weekdays){const letters=['note','film','instant','seasons','christmas','receipt'].includes(theme);ctx.font=theme==='receipt'?`600 ${.028*LW}px ${MONO_FONT}`:`${theme==='instant'||theme==='mono'||theme==='diary'?600:500} ${(l.landscape?.014:.026)*LW}px SoFarUI,Arial,sans-serif`;ctx.textAlign='center';ctx.save();if(theme==='film'){ctx.fillStyle='#8b8378'}else if(theme==='cover'||theme==='diary'){ctx.globalAlpha=.55}else if(letters){ctx.globalAlpha=.8}
  const names=letters?['M','T','W','T','F','S','S']:l.landscape?['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY']:['MON','TUE','WED','THU','FRI','SAT','SUN'];names.forEach((s,i)=>label(s,l.x0+(i+.5)*l.cell,l.titleH+l.gap+l.weekdayH*.65));ctx.restore()}
 if(theme==='film'){for(let row=0;row<l.rows;row++){const b=filmBand(l,row);ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.rotate((row%2?.004:-.004));ctx.fillStyle='#1f1e1c';ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h);ctx.fillStyle='#3a3835';const hw=b.w/48,hh=b.h*.065;for(let i=0;i<48;i+=1){if(i%2)continue;const hx=-b.w/2+i*b.w/48+hw*.5;ctx.fillRect(hx,-b.h/2+b.h*.05,hw,hh);ctx.fillRect(hx,b.h/2-b.h*.05-hh,hw,hh)}ctx.restore()}}
 const sorted=Object.keys(p.placements).map(Number).sort((a,b)=>a-b);
 for(const slot of l.slots){const placement=p.placements[slot.day],rect=photoRect(theme,l,slot);
  if(ART[theme]){if(!placement)ART[theme].empty(ctx,{l,slot,p,ink,LW})}
  else if(theme==='film'){const f=rect;if(!placement){ctx.save();ctx.strokeStyle='#3b3936';ctx.lineWidth=Math.max(1,W*.0015);ctx.setLineDash([W*.006,W*.005]);ctx.strokeRect(f.x,f.y,f.w,f.h);ctx.restore()}if(p.dates){ctx.save();ctx.fillStyle=FILM_ACCENT;ctx.textAlign='left';ctx.font=`500 ${(l.landscape?.011:.022)*LW}px ${MONO_FONT}`;ctx.fillText(String(slot.day).padStart(2,'0'),f.x,f.y+f.h+(l.landscape?.016:.032)*W);ctx.restore()}}
  else if(theme==='instant'){const {card,photo}=instantCard(l,slot);if(!placement){ctx.save();ctx.strokeStyle='rgba(255,250,240,.6)';ctx.lineWidth=Math.max(1,W*.0015);ctx.setLineDash([W*.006,W*.005]);ctx.strokeRect(card.x,card.y,card.w,card.h);if(p.dates){ctx.fillStyle='rgba(255,250,240,.8)';ctx.textAlign='center';ctx.font=`italic 400 ${card.w*.13}px SoFarSerif,Georgia,serif`;ctx.fillText(`${p.month}.${String(slot.day).padStart(2,'0')}`,card.x+card.w/2,photo.y+photo.h+(card.y+card.h-photo.y-photo.h)*.62)}ctx.restore()}}
  else if(theme==='receipt'){const cx=slot.x+slot.w/2,cy=slot.y+slot.h/2;if(!placement){ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.35;ctx.lineWidth=Math.max(1,l.cell*.018);ctx.setLineDash([l.cell*.05,l.cell*.045]);ctx.beginPath();ctx.arc(cx,cy,slot.w/2,0,Math.PI*2);ctx.stroke();ctx.restore()}if(p.dates&&!placement){ctx.save();ctx.textAlign='center';ctx.font=`400 ${l.cell*.2}px ${MONO_FONT}`;ctx.fillStyle=ink;ctx.globalAlpha=.6;ctx.fillText(String(slot.day),cx,cy+l.cell*.07);ctx.restore()}}
  else if(theme==='diary'){if(p.dates&&!placement){ctx.save();ctx.textAlign='right';ctx.font=`500 ${l.cell*.17}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;ctx.globalAlpha=.55;ctx.fillText(String(slot.day),slot.dateX+l.cell*.92,slot.dateY+l.cell*.22);ctx.restore()}}
  else if(theme==='note'||theme==='seasons'||theme==='christmas'||theme==='mono'||theme==='cover'){if(p.dates){ctx.save();ctx.textAlign='left';ctx.font=`${theme==='mono'?600:400} ${(l.landscape?.013:.024)*LW}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;ctx.globalAlpha=theme==='mono'?1:.72;ctx.fillText(String(slot.day),l.landscape?slot.dateX:slot.x,l.landscape?slot.dateY:slot.y-.06*l.cell);ctx.restore()}}
  else if(p.dates&&(!l.landscape||!placement)){ctx.textAlign=l.landscape?'left':'center';ctx.font=`400 ${(l.landscape?.014:.027)*LW}px SoFarUI,Arial,sans-serif`;ctx.fillStyle=ink;label(String(slot.day),slot.dateX,slot.dateY,true)}
  if(!placement)continue;const motion=appearance(time,sorted.indexOf(slot.day),sorted.length,p.duration,p.motion,speedOf(p));if(motion.alpha===0)continue;
  const crop=themeCrop(theme,calendarCrop(p,placement.crop,l.landscape)),key=JSON.stringify([placement.assetId,crop,Math.round(rect.w),Math.round(rect.h),theme==='mono']),cache=loader.tileCache||tiles;let tile=cache.get(key);
  if(!tile){const source=await loader(placement.assetId);if(!source.image)continue;try{tile=photoTile(source.image,crop,rect.w,rect.h);if(theme==='mono')grayscale(tile)}finally{source.release?.()}if(cache.size>160)cache.clear();cache.set(key,tile)}
  ctx.globalAlpha=motion.alpha;const sw=rect.w*motion.scale,sh=rect.h*motion.scale,r={x:rect.x+(rect.w-sw)/2,y:rect.y+(rect.h-sh)/2,w:sw,h:sh};
  if(ART[theme])ART[theme].photo(ctx,tile,r,{l,slot,p,ink,LW,shape:crop.shape});
  else if(theme==='note')pastedPhoto(ctx,tile,r,crop.shape==='circle'?'none':crop.shape,{tilt:((slot.day*37)%7-3)*.011,tape:slot.day%6===3});
  else if(theme==='seasons')pastedPhoto(ctx,tile,r,crop.shape,{border:.045,shadow:.3});
  else if(theme==='christmas')pastedPhoto(ctx,tile,r,crop.shape,{border:.05,shadow:.4,tilt:((slot.day*29)%5-2)*.01});
  else if(theme==='instant'){const {card}=instantCard(l,slot),k=motion.scale,c={x:card.x+card.w*(1-k)/2,y:card.y+card.h*(1-k)/2,w:card.w*k,h:card.h*k},tilt=((slot.day*53)%5-2)*.018;ctx.save();ctx.translate(c.x+c.w/2,c.y+c.h/2);ctx.rotate(tilt);ctx.shadowColor='rgba(60,35,10,.32)';ctx.shadowBlur=c.w*.07;ctx.shadowOffsetY=c.w*.03;ctx.fillStyle='#fdfbf6';ctx.fillRect(-c.w/2,-c.h/2,c.w,c.h);ctx.shadowColor='transparent';ctx.drawImage(tile,-c.w/2+c.w*.07,-c.h/2+c.w*.07,c.w*.86,c.w*.86);if(p.dates){ctx.fillStyle='#5b4c40';ctx.textAlign='center';ctx.font=`italic 400 ${c.w*.13}px SoFarSerif,Georgia,serif`;ctx.fillText(`${p.month}.${String(slot.day).padStart(2,'0')}`,0,-c.h/2+c.w*.93+(c.h-c.w*.93)*.62)}ctx.restore()}
  else if(theme==='cover'||theme==='mono'){ctx.drawImage(tile,r.x,r.y,r.w,r.h)}
  else if(theme==='diary'||theme==='receipt'){ctx.drawImage(tile,r.x,r.y,r.w,r.h);if(p.dates){const fs=l.cell*(theme==='receipt'?.15:.15),t=String(slot.day);ctx.save();ctx.font=theme==='receipt'?`600 ${fs}px ${MONO_FONT}`:`600 ${fs}px SoFarUI,Arial,sans-serif`;const tw=ctx.measureText(t).width,px=theme==='receipt'?slot.x+slot.w/2-tw/2-fs*.35:slot.x+slot.w-tw-fs*.7,py=theme==='receipt'?slot.y+slot.h-fs*.6:slot.y+fs*.25;ctx.fillStyle='rgba(251,250,247,.92)';ctx.beginPath();ctx.roundRect(px,py,tw+fs*.7,fs*1.25,fs*.3);ctx.fill();ctx.fillStyle='#2b2723';ctx.textAlign='left';ctx.fillText(t,px+fs*.35,py+fs*.95);ctx.restore()}}
  else ctx.drawImage(tile,r.x,r.y,r.w,r.h);
  ctx.globalAlpha=1}
 ctx.restore();if(p.decor?.length&&!p.hideDecor)drawDecor(ctx,p,W,H);return l}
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
export function drawBrandMark(canvas,p){if(CARD_THEMES.includes(p?.theme))p={...p,textColor:'#ffffff'};const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,size=Math.max(12,Math.round(Math.min(W,H)*.03)),pad=Math.round(size*.95);
 ctx.save();ctx.font=`500 ${size}px SoFarSerif, Georgia, serif`;ctx.textAlign='right';ctx.textBaseline='alphabetic';ctx.globalAlpha=.62;ctx.fillStyle=textInk(p);
 const dark=textInk(p).toLowerCase()!=='#ffffff'&&parseInt(textInk(p).slice(1,3),16)<128;ctx.shadowColor=dark?'rgba(255,255,255,.35)':'rgba(0,0,0,.45)';ctx.shadowBlur=size*.35;
 ctx.fillText('Lookback',W-pad,H-pad);ctx.restore()}
export async function renderExportImage(p,width,height,options){const session=await createExportSession(p,options);try{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;await session.render(canvas);return canvas}finally{session.close()}}
