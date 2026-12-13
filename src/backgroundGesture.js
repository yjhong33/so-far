export function bindBackgroundGesture(host,draft,image,onChange){
 if(!image)return()=>{};const pointers=new Map();let last=null;
 const sample=()=>{const p=[...pointers.values()];return p.length>1?{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}:p[0]?{...p[0],d:0}:null};
 host.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();host.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});last=sample()};
 host.onpointermove=e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const current=sample(),crop=draft.backgroundCrop||={x:0,y:0,zoom:1};if(last){const box=host.querySelector('canvas')?.getBoundingClientRect();if(!box)return;if(current.d&&last.d)crop.zoom=Math.max(1,Math.min(5,(crop.zoom||1)*current.d/last.d));const sw=image.naturalWidth||image.width,sh=image.naturalHeight||image.height,s=Math.max(box.width/sw,box.height/sh)*(crop.zoom||1),dx=sw*s-box.width,dy=sh*s-box.height;crop.x=Math.max(-1,Math.min(1,(crop.x||0)+(dx>1?2*(current.x-last.x)/dx:0)));crop.y=Math.max(-1,Math.min(1,(crop.y||0)+(dy>1?2*(current.y-last.y)/dy:0)));onChange()}last=current};
 const end=e=>{pointers.delete(e.pointerId);last=sample()};host.onpointerup=end;host.onpointercancel=end;
 return()=>{pointers.clear();host.onpointerdown=host.onpointermove=host.onpointerup=host.onpointercancel=null}
}
