import {tr,isKo,LANG,LOCALE} from './i18n.js';import {previewResolution} from './previewResolution.js';
// View-only zoom. It never changes project size, crops or exported output.
export function mountCalendarViewport(host,canvas,state,{isPhoto=()=>false,cancelDrag=()=>{},ratio='9:16',renderAt=null}={}){
 const pointers=new Map(),listeners=[];let last=null,handling=false,panStart=null,releaseTimer,resolutionTimer,revision=0,disposed=false;
 const sample=()=>{const p=[...pointers.values()];return p.length>1?{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}:p[0]?{...p[0],d:0}:null};
 host.tabIndex=0;host.setAttribute('aria-label',tr('달력. 두 손가락으로 확대하고 빈 곳을 끌어 이동할 수 있어요.'));
 function paint(){state.zoom=Math.max(1,Math.min(5,state.zoom));const mx=Math.max(0,(canvas.offsetWidth*state.zoom-host.clientWidth)/2),my=Math.max(0,(canvas.offsetHeight*state.zoom-host.clientHeight)/2);state.x=Math.max(-mx,Math.min(mx,state.x));state.y=Math.max(-my,Math.min(my,state.y));canvas.style.transform=`translate(${state.x}px,${state.y}px) scale(${state.zoom})`;host.dataset.zoom=String(state.zoom);requestResolution()}
 function zoomAt(zoom,point){const b=host.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2,ratio=Math.max(1,Math.min(5,zoom))/state.zoom;state.x=point.x-cx-(point.x-cx-state.x)*ratio;state.y=point.y-cy-(point.y-cy-state.y)*ratio;state.zoom*=ratio;paint()}
 function requestResolution(){
  const request=++revision;clearTimeout(resolutionTimer);if(!renderAt)return;
  const size=previewResolution(canvas.offsetWidth,ratio,devicePixelRatio,state.zoom);
  if(canvas.width===size.width&&canvas.height===size.height)return;
  resolutionTimer=setTimeout(async()=>{try{
   const frame=await renderAt(size.width,size.height);if(disposed||request!==revision||!canvas.isConnected)return;
   const width=parseFloat(getComputedStyle(canvas).width);canvas.style.width=width+'px';canvas.style.height=width*size.height/size.width+'px';
   canvas.width=frame.width;canvas.height=frame.height;canvas.getContext('2d').drawImage(frame,0,0);
  }catch{/* Keep the previous valid preview if memory is temporarily unavailable. */}},150);
 }
 function on(type,handler,options){host.addEventListener(type,handler,options);listeners.push(()=>host.removeEventListener(type,handler,options))}
 on('pointerdown',e=>{if(e.button!==0||e.target.closest?.('.decor-item'))return;if(!pointers.size){clearTimeout(releaseTimer);delete canvas.dataset.dragged;panStart=state.zoom>1&&!isPhoto(e.clientX,e.clientY)?{x:e.clientX,y:e.clientY}:null}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){handling=true;cancelDrag();canvas.dataset.dragged='true'}last=sample();if(handling){e.preventDefault();e.stopImmediatePropagation();host.setPointerCapture(e.pointerId)}},true);
 on('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const current=sample();if(!handling&&panStart&&pointers.size===1&&Math.hypot(e.clientX-panStart.x,e.clientY-panStart.y)>6){handling=true;cancelDrag();canvas.dataset.dragged='true';host.setPointerCapture(e.pointerId)}if(handling&&last&&current){e.preventDefault();e.stopImmediatePropagation();if(current.d&&last.d)zoomAt(state.zoom*current.d/last.d,last);state.x+=current.x-last.x;state.y+=current.y-last.y;paint()}last=current},true);
 const end=e=>{if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);last=sample();if(handling){e.stopImmediatePropagation();canvas.dataset.dragged='true';clearTimeout(releaseTimer);releaseTimer=setTimeout(()=>delete canvas.dataset.dragged,250);if(!pointers.size){handling=false;panStart=null}}};
 on('pointerup',end,true);on('pointercancel',end,true);on('lostpointercapture',end,true);
 on('wheel',e=>{e.preventDefault();zoomAt(state.zoom*Math.exp(-e.deltaY*.003),{x:e.clientX,y:e.clientY})},{passive:false});
 on('keydown',e=>{if(e.target.closest('button'))return;if(!['+','=','-','0'].includes(e.key))return;e.preventDefault();if(e.key==='0'){state.zoom=1;state.x=state.y=0;paint()}else{const b=host.getBoundingClientRect();zoomAt(state.zoom+(e.key==='-'?-.25:.25),{x:b.left+b.width/2,y:b.top+b.height/2})}});
 const resize=new ResizeObserver(()=>{canvas.style.width='';canvas.style.height='';paint()});resize.observe(host);paint();
 return()=>{listeners.forEach(dispose=>dispose());resize.disconnect();clearTimeout(releaseTimer);clearTimeout(resolutionTimer);disposed=true;++revision;pointers.clear()}
}
