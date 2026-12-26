import {tr,isKo,LANG,LOCALE} from './i18n.js';import {monthlyBackground,monthlyDim} from './backgrounds.js';
export const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const fullMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const formats={'9:16':[1080,1920],'3:2':[1620,1080],'16:9':[1920,1080],'4:5':[1080,1350],'1:1':[1080,1080]};
export const imageFormats=Object.fromEntries(Object.entries(formats).map(([key,size])=>[key,size.map(n=>n*2)]));
export const shapes=[['square',tr('사각')],['circle',tr('원형')],['round',tr('라운드')],['stamp',tr('사각 우표')],['cstamp',tr('원형 우표')],['print',tr('즉석 사진')]];
export function days(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
export function offset(y,m){return (new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7}
export function dateParts(key){if(!/^\d{4}-\d{2}-\d{2}$/.test(key||''))return null;const [year,month,day]=key.split('-').map(Number);return year>=1900&&year<=2200&&month>=1&&month<=12&&day>=1&&day<=days(year,month)?{year,month,day}:null}
export function createProject(y,m){return {id:crypto.randomUUID(),schema:1,year:y,month:m,title:months[m-1],ratio:'3:2',shape:'square',dim:monthlyDim(m),dates:true,weekdays:true,photos:[],placements:{},background:null,defaultBackground:monthlyBackground(m),motion:'one',duration:7,updatedAt:Date.now(),createdAt:Date.now()}}
export function isRoundPhoto(p){return ['circle','cstamp'].includes(p.shape)}
export function calendarPhotoRatio(p,landscape=formats[p.ratio]?.[0]>formats[p.ratio]?.[1]){return landscape&&!isRoundPhoto(p)?'4:3':'1:1'}
export function calendarCrop(p,crop,landscape){return {...defaultCrop(p.shape),...crop,shape:p.shape,ratio:calendarPhotoRatio(p,landscape)}}
// 커버 theme: a cover photo fills the top of the page and the calendar is laid out in the space below it.
export function coverHeight(W,H){return Math.round(H*(W>H?.3:H/W>1.5?.5:H/W>1.1?.42:.36))}
// 커버: portrait pages put the cover photo in a band on top; landscape pages put it in a panel on the left and the
// calendar on the right, so the photo is not cut to a thin strip and the calendar keeps its size.
// `left` is where the calendar's own drawing starts (every caller uses it instead of centering on its own).
export function coverHero(W,H){return W>H?{x:0,y:0,w:Math.round(W*.42),h:H}:{x:0,y:0,w:W,h:coverHeight(W,H)}}
// 다이어리 · 영수증: a paper card on top of the full background photo. The calendar is laid out in the card's own
// coordinates (scale 1, `left`/`top` = the card's corner), so taps and drags map through the same fields as every theme.
export const CARD_THEMES=['diary','receipt'];
function cardGeometry(p,W,H,theme){const receipt=theme==='receipt',rows=Math.ceil((offset(p.year,p.month)+days(p.year,p.month))/7),edge=receipt?.035:0,pad=receipt?.055:.065,head=receipt?.215:.16,wk=.05,cellU=(1-2*pad)/7,foot=receipt?.2:.15,hU=edge*2+pad+head+wk+rows*cellU+foot+pad*.6,
 cw=Math.min(W*(W>H?(receipt?.56:.5):receipt?.94:.88),H*(W>H?.93:receipt?.9:.86)/hU),ch=cw*hU,x=(W-cw)/2,y=(H-ch)/2,cell=cellU*cw,x0=pad*cw,titleH=(edge+pad+head)*cw,gridTop=titleH+wk*cw,inset=cell*(receipt?.035:.03);
 const slots=Array.from({length:days(p.year,p.month)},(_,i)=>{const index=offset(p.year,p.month)+i,col=index%7,row=Math.floor(index/7),cx=x0+col*cell,cy=gridTop+row*cell,w=cell-2*inset;return {day:i+1,x:cx+inset,y:cy+inset,w,h:w,dateX:cx,dateY:cy,col,row}});
 return {landscape:false,rows,cell,rowH:cell,titleH,gap:0,weekdayH:wk*cw,gridGap:0,B:ch,scale:1,top:y,left:x,x0,slots,card:{x,y,w:cw,h:ch,edge:edge*cw,pad:pad*cw,gridTop,gridBottom:gridTop+rows*cell},fontW:cw}}
export function geometry(p,W,H){if(CARD_THEMES.includes(p?.theme))return cardGeometry(p,W,H,p.theme);if(p?.theme==='cover'){const hero=coverHero(W,H);if(W>H){const CW=W-hero.w,l=pageGeometry(p,CW,H,{titleScale:.5,compact:true});return {...l,left:hero.w+CW*(1-l.scale)/2,hero,heroH:0,fontW:CW}}const l=pageGeometry(p,W,H-hero.h,{titleScale:.42,portrait:true,compact:true,tight:H/W>1.5});return {...l,top:l.top+hero.h,left:W*(1-l.scale)/2,hero,heroH:hero.h}}const l=pageGeometry(p,W,H);return {...l,left:W*(1-l.scale)/2}}
// `tight` (커버 at 9:16): the calendar under the cover photo starts right under the rings and uses nearly the full
// width, with larger photos in each day.
function pageGeometry(p,W,H,{titleScale=1,portrait=false,compact=false,tight=false}={}){const landscape=W>H&&!portrait,tall=!landscape&&H/W>1.5,rows=Math.ceil((offset(p.year,p.month)+days(p.year,p.month))/7),gridWidth=(tight?.97:landscape?.88:tall?.94:.92)*W,cell=gridWidth/7,rowH=(landscape?.83:tall?8.6/rows:tight?1.14:compact?1.16:1.28)*cell,titleH=(tight?.045:landscape?.034:tall?.13:.115)*W*(tight?1:titleScale),gap=(tight?.012:landscape?.016:tall?.09:compact?.03:.045)*W,weekdayH=(tight?.045:landscape?.024:tall?.065:.05)*W,gridGap=(tight?.008:landscape?.008:tall?.06:.025)*W,B=titleH+gap+weekdayH+gridGap+rows*rowH,scale=Math.min(1,(tight?.985:landscape?.84:tall?.9:compact?.92:.86)*H/B),top=tight?.005*H:landscape?(H-B*scale)/2+.01*H:tall?Math.max(.04*H,(H-B*scale)/2-.02*H):(H-B*scale)/2,x0=(W-gridWidth)/2;
 const slots=Array.from({length:days(p.year,p.month)},(_,i)=>{const index=offset(p.year,p.month)+i,col=index%7,row=Math.floor(index/7),x=x0+col*cell,y=titleH+gap+weekdayH+gridGap+row*rowH,w=(landscape&&isRoundPhoto(p)?.72:tight?.95:.90)*cell;return {day:i+1,x:x+(cell-w)/2,y:y+(landscape?0:(tight?.17:compact?.22:.32)*cell),w,h:w/(landscape&&!isRoundPhoto(p)?4/3:1),dateX:x+(landscape?.04:.5)*cell,dateY:y+(landscape?.18:compact?.14:.20)*cell,col,row}});
 return {landscape,rows,cell,rowH,titleH,gap,weekdayH,gridGap,B,scale,top,x0,slots}}
export function defaultCrop(shape='square',ratio='1:1'){return {zoom:1,dx:0,dy:0,shape,ratio}}
export function cropRatio(c){return ['circle','cstamp'].includes(c.shape)?1:(c.ratio==='free'?Math.max(.35,Math.min(2.8,Number(c.freeRatio)||1)):({'1:1':1,'3:4':.75,'4:3':4/3}[c.ratio]||1))}
export function clampCrop(c,sw,sh){const r=cropRatio(c),z=Math.max(1,Math.min(5,Number.isFinite(c.zoom)?c.zoom:1)),cover=Math.max(r/sw,1/sh)*z,mx=Math.max(0,(sw*cover-r)/(2*r)),my=Math.max(0,(sh*cover-1)/2);return {...c,zoom:z,dx:Math.max(-mx,Math.min(mx,Number.isFinite(c.dx)?c.dx:0)),dy:Math.max(-my,Math.min(my,Number.isFinite(c.dy)?c.dy:0))}}
// Fixed cadence 1.2x the previous 16.5% setting: 19.8% of the original 100% reference.
// Legacy project.duration remains in backups but no longer stretches photo intervals.
export const PHOTO_APPEARANCE_RATE=1.5*1.2*.198;
export const PHOTO_INTERVAL=5.2/30/PHOTO_APPEARANCE_RATE;
export const PHOTO_TRANSITION=.3/PHOTO_APPEARANCE_RATE;
export const FINAL_HOLD=1.5;
// Video speed: the project's optional `speed` (one of SPEEDS) divides the photo interval and transition; the final hold
// stays 1.5 s. Old projects and backups have none and play at 1×.
export const SPEEDS=[.5,1,1.5,2];
export function speedOf(p){return SPEEDS.includes(p?.speed)?p.speed:1}
export function animationTiming(count,effect='one',speed=1){
 const k=1/(SPEEDS.includes(speed)?speed:1),end=count>0?(effect==='all'?0:(count-1)*PHOTO_INTERVAL*k)+PHOTO_TRANSITION*k:0;
 const frames=Math.ceil((end+FINAL_HOLD)*30-1e-9);
 return {end,frames,duration:frames/30};
}
export function videoTiming(p){return animationTiming(Object.keys(p.placements).length,p.motion,speedOf(p))}
export function appearance(t,index,count,duration,effect,speed=1){if(t===Infinity)return {alpha:1,scale:1};const k=1/(SPEEDS.includes(speed)?speed:1),start=effect==='all'?0:index*PHOTO_INTERVAL*k,v=Math.max(0,Math.min(1,(t-start)/(PHOTO_TRANSITION*k))),alpha=v*v*(3-2*v);return {alpha,scale:effect==='one'?(v<.7?.3+(.74/.7)*v:1.04-.04*(v-.7)/.3):1}}
export function assign(p,assetId,day){const ref=p.photos.find(a=>a.assetId===assetId);if(!ref)return;const old=ref.day;ref.day=day||null;for(const [d,placement]of Object.entries(p.placements))if(placement.assetId===assetId)delete p.placements[d];if(day&&!p.placements[day])p.placements[day]={assetId,crop:ref.crop?structuredClone(ref.crop):null};if(old&&old!==day&&!p.placements[old]){const other=p.photos.find(a=>a.day===old);if(other)p.placements[old]={assetId:other.assetId,crop:other.crop?structuredClone(other.crop):null}}}
export function exifDate(buffer){try{const v=new DataView(buffer),n=v.byteLength;if(n<4||v.getUint16(0)!==0xffd8)return null;let p=2;while(p+4<=n){if(v.getUint8(p)!==255)return null;const marker=v.getUint8(p+1);if(marker===0xda||marker===0xd9)break;const len=v.getUint16(p+2);if(len<2||p+2+len>n)return null;if(marker===0xe1&&len>=16&&v.getUint32(p+4)===0x45786966&&v.getUint16(p+8)===0){const base=p+10,end=p+2+len,le=v.getUint16(base)===0x4949;if(!le&&v.getUint16(base)!==0x4d4d)return null;if(v.getUint16(base+2,le)!==42)return null;const u16=o=>{if(o<base||o+2>end)throw Error();return v.getUint16(o,le)},u32=o=>{if(o<base||o+4>end)throw Error();return v.getUint32(o,le)};function tag(ifd,wanted){const count=u16(ifd);if(count>4096)throw Error();for(let i=0;i<count;i++){const at=ifd+2+i*12;if(at+12>end)throw Error();if(u16(at)===wanted)return at}return null}const root=base+u32(base+4),ptr=tag(root,0x8769);if(!ptr)return null;const at=tag(base+u32(ptr+8),0x9003);if(!at||u16(at+2)!==2||u32(at+4)<19)return null;const start=base+u32(at+8);if(start+19>end)return null;let text='';for(let i=0;i<19;i++)text+=String.fromCharCode(v.getUint8(start+i));const match=/^(\d{4}):(\d{2}):(\d{2}) /.exec(text);if(!match)return null;const key=match.slice(1).join('-');return dateParts(key)?key:null}p+=len+2}return null}catch{return null}}

// Plan before mutating: overflow never assigns only part of the selection.
export function planBatchDates(p,assetIds,{mode='same',startDay=1}={}){
 if(!['same','consecutive'].includes(mode))throw Error(tr('날짜 지정 방식을 선택해 주세요.'));
 const selected=new Set(assetIds),known=new Set(p.photos.map(a=>a.assetId));
 if(!selected.size)throw Error(tr('날짜를 지정할 사진을 선택해 주세요.'));
 if([...selected].some(id=>!known.has(id)))throw Error(tr('선택한 사진을 찾을 수 없습니다. 목록을 다시 열어 주세요.'));
 if(!Number.isInteger(startDay)||startDay<1||startDay>days(p.year,p.month))throw Error(tr('이 달 안의 시작 날짜를 선택해 주세요.'));
 const photos=p.photos.filter(a=>selected.has(a.assetId));
 if(mode==='consecutive'&&startDay+photos.length-1>days(p.year,p.month))throw Error(tr('이 달의 마지막 날을 넘습니다. 시작일을 앞당기거나 같은 날짜로 지정해 주세요.'));
 return photos.map((a,i)=>({assetId:a.assetId,from:a.day||null,day:mode==='consecutive'?startDay+i:startDay}));
}
export function applyBatchDates(p,assetIds,options){
 const plan=planBatchDates(p,assetIds,options),changes=plan.filter(a=>a.from!==a.day);
 if(!changes.length)return {plan,changed:0};
 const old=structuredClone(p.placements),oldByAsset=new Map(Object.values(old).map(a=>[a.assetId,a])),destinations=new Set(changes.map(a=>a.day)),affected=new Set(changes.flatMap(a=>[a.from,a.day]).filter(Boolean));
 const lookup=new Map(changes.map(a=>[a.assetId,a.day]));
 for(const a of p.photos)if(lookup.has(a.assetId))a.day=lookup.get(a.assetId);
 for(const day of affected){
  const previous=old[day],remaining=previous&&p.photos.some(a=>a.assetId===previous.assetId&&a.day===day);
  if(remaining)continue;
  delete p.placements[day];
  if(!previous&&!destinations.has(day))continue;
  const first=p.photos.find(a=>a.day===day);
  if(first)p.placements[day]=oldByAsset.has(first.assetId)?structuredClone(oldByAsset.get(first.assetId)):{assetId:first.assetId,crop:first.crop?structuredClone(first.crop):null};
 }
 return {plan,changed:changes.length};
}

export function groupPhotosByMonth(assets){
 const groups=new Map();
 for(const a of assets){const date=dateParts(a.dateKey),key=date?`${date.year}-${String(date.month).padStart(2,'0')}`:'undated';if(!groups.has(key))groups.set(key,{key,year:date?.year,month:date?.month,photos:[]});groups.get(key).photos.push(a)}
 return [...groups.values()].sort((a,b)=>a.key==='undated'?1:b.key==='undated'?-1:a.key.localeCompare(b.key));
}
// Planning is side-effect free; all selected months are saved in one IndexedDB transaction.
export function planMonthlyImport(existing,assets,{selectedKeys,unknownMonth,preferredId}={}){
 const groups=groupPhotosByMonth(assets),selected=new Set(selectedKeys||groups.map(g=>g.key)),chosen=groups.filter(g=>selected.has(g.key));
 if(!chosen.length)throw Error(tr('저장할 월을 하나 이상 선택해 주세요.'));
 const unknown=chosen.some(g=>g.key==='undated'),fallback=unknown?dateParts(`${unknownMonth}-01`):null;
 if(unknown&&!fallback)throw Error(tr('촬영일 없는 사진을 보관할 월을 선택해 주세요.'));
 const touched=new Map(),records=[],savedAssets=[],now=Date.now();
 for(const group of chosen){const year=group.year||fallback.year,month=group.month||fallback.month,key=`${year}-${String(month).padStart(2,'0')}`;let p=touched.get(key);
  if(!p){const candidates=existing.filter(p=>p.year===year&&p.month===month).sort((a,b)=>(b.id===preferredId)-(a.id===preferredId)||b.updatedAt-a.updatedAt);p=candidates.length?structuredClone(candidates[0]):createProject(year,month);p.updatedAt=now;touched.set(key,p);records.push({key,id:p.id,added:0,undated:0,isNew:!candidates.length})}
  const record=records.find(r=>r.key===key);
  for(const a of group.photos){const day=dateParts(a.dateKey)?.day||null;p.photos.push({assetId:a.id,dateKey:a.dateKey||null,day});if(day&&!p.placements[day])p.placements[day]={assetId:a.id,crop:null};savedAssets.push({...a,owner:p.id});record.added++;if(!day)record.undated++}
 }
 return {projects:[...touched.values()],assets:savedAssets,records};
}

// Capture metadata is immutable here; only the calendar assignment changes.
// Remove a photo from a calendar. If it was a day's representative, another photo of that day takes its place.
export function removePhoto(p,assetId){if(!p.photos.some(a=>a.assetId===assetId))return false;p.photos=p.photos.filter(a=>a.assetId!==assetId);for(const [day,placement] of Object.entries(p.placements))if(placement.assetId===assetId){delete p.placements[day];const next=p.photos.find(a=>a.day===Number(day));if(next)p.placements[day]={assetId:next.assetId,crop:next.crop?structuredClone(next.crop):null}}return true}
export function movePhoto(p,assetId,day,{makeRepresentative=true}={}){
 planBatchDates(p,[assetId],{startDay:day}); // validate before any mutation
 const photo=p.photos.find(a=>a.assetId===assetId),from=photo.day||null;
 const previous=Object.values(p.placements).find(a=>a.assetId===assetId),crop=previous?.crop?structuredClone(previous.crop):photo.crop?structuredClone(photo.crop):null;
 const representativeChanged=makeRepresentative&&p.placements[day]?.assetId!==assetId;
 if(from===day&&!representativeChanged)return {changed:false,from,day};
 applyBatchDates(p,[assetId],{startDay:day});
 if(makeRepresentative&&p.placements[day]?.assetId!==assetId)p.placements[day]={assetId,crop};
 return {changed:true,from,day};
}

// One chosen calendar, two explicit fill modes. Originals/capture dates stay intact.
export function planPhotoFill(existing,assets,{year,month,mode,preferredId,replace=false}={}){
 if(!Number.isInteger(year)||year<1900||year>2200||!Number.isInteger(month)||month<1||month>12)throw Error(tr('사진을 넣을 달을 골라주세요.'));
 if(!['auto','manual'].includes(mode))throw Error(tr('사진을 넣는 방법을 골라주세요.'));
 if(!assets.length||new Set(assets.map(a=>a.id)).size!==assets.length)throw Error(tr('선택한 사진을 다시 확인해주세요.'));
 const previous=existing.find(p=>p.id===preferredId&&p.year===year&&p.month===month),p=previous?structuredClone(previous):createProject(year,month);
 const used=new Set(p.photos.map(a=>a.assetId));if(assets.some(a=>!a.id||used.has(a.id)))throw Error(tr('이미 추가한 사진입니다.'));
 let placed=0;
 for(const a of assets){const date=dateParts(a.dateKey),day=mode==='auto'&&date?.year===year&&date.month===month?date.day:null;p.photos.push({assetId:a.id,dateKey:a.dateKey||null,day});if(day){placed++;if(replace||!p.placements[day])p.placements[day]={assetId:a.id,crop:null}}}
 p.placementMode=mode;p.updatedAt=Date.now();return {projects:[p],assets:assets.map(a=>({...a,owner:p.id})),records:[{id:p.id,key:`${year}-${String(month).padStart(2,'0')}`,added:assets.length,undated:assets.length-placed,isNew:!previous}],placed,needsDay:assets.length-placed};
}

// Only unassigned photos with a trustworthy capture date in this calendar.
export function autoPlaceByCapture(p){
 let placed=0;for(const ref of p.photos){if(ref.day)continue;const date=dateParts(ref.dateKey);if(date?.year!==p.year||date?.month!==p.month)continue;assign(p,ref.assetId,date.day);placed++}return placed;
}
