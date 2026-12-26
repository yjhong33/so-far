// The editor's layer for 글씨 · 스티커. The calendar canvas in the editor is drawn without them; this layer sits exactly over
// the canvas (same box, same view zoom) and shows each item as its own small canvas, so moving, resizing and rotating
// follow the finger without redrawing the calendar. Changes are reported once, when the finger lifts.
import {decorBox,drawDecorItem,decorFontLoads,decorImagesReady} from './decor.js';
import {tr} from './i18n.js';

export function mountDecorLayer(host,canvas,{items=[],selected=null,interactive=true,onSelect=()=>{},onChange=()=>{},onDelete=()=>{},onEdit=()=>{}}={}){
 const layer=document.createElement('div');layer.className='decor-layer';if(!interactive)layer.classList.add('passive');host.append(layer);
 let list=items,current=selected,disposed=false,gesture=null,away=null;
 const zoom=()=>{const m=/scale\(([\d.]+)\)/.exec(canvas.style.transform||'');return m?Number(m[1]):1};
 function sync(){layer.style.left=canvas.offsetLeft+'px';layer.style.top=canvas.offsetTop+'px';layer.style.width=canvas.offsetWidth+'px';layer.style.height=canvas.offsetHeight+'px';layer.style.transform=canvas.style.transform||'';layer.style.setProperty('--z',String(zoom()))}
 const mo=new MutationObserver(sync);mo.observe(canvas,{attributes:true,attributeFilter:['style','width','height']});const ro=new ResizeObserver(()=>{sync();draw()});ro.observe(host);
 function place(el,item){el.style.left=item.x*100+'%';el.style.top=item.y*100+'%';el.style.transform=`translate(-50%,-50%) rotate(${item.rot||0}rad)`}
 function paintItem(el,item){const W=canvas.offsetWidth,H=canvas.offsetHeight,m=Math.min(W,H);if(!m)return;const box=decorBox(item,m),pad=Math.max(6,m*.012),w=box.w+pad*2,h=box.h+pad*2,k=Math.min(3,Math.max(2,devicePixelRatio||1))*Math.min(2,zoom());
  el.style.width=w+'px';el.style.height=h+'px';let c=el.querySelector('canvas');if(!c){c=document.createElement('canvas');c.setAttribute('aria-hidden','true');el.prepend(c)}c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const ctx=c.getContext('2d');ctx.scale(k,k);ctx.translate(w/2,h/2);drawDecorItem(ctx,item,m)}
 function name(item){return item.kind==='text'?tr`글씨: ${item.text.replace(/\n/g,' ')}`:item.kind==='image'?tr('붙여넣은 스티커'):tr('스티커')}
 function draw(){if(disposed)return;sync();layer.replaceChildren(...list.map(item=>{const el=document.createElement('div');el.className='decor-item';el.dataset.id=item.id;el.tabIndex=interactive?0:-1;el.setAttribute('role','button');el.setAttribute('aria-label',name(item));
   if(interactive&&item.id===current){el.classList.add('selected');el.setAttribute('aria-pressed','true');el.insertAdjacentHTML('beforeend',`<button class="decor-handle decor-del" data-decor="delete" aria-label="${tr('지우기')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>${item.kind==='text'?`<button class="decor-handle decor-edit" data-decor="edit" aria-label="${tr('글씨 고치기')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l3.5-.8L18.3 8.4a1.8 1.8 0 0 0-2.6-2.6L6 15.5 5 19Z"/></svg></button>`:''}<span class="decor-handle decor-scale" data-decor="scale" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 15l6-6M10 8h6v6"/></svg></span>`)}
   place(el,item);paintItem(el,item);return el}))}
 // fonts first, so text is measured with the right glyphs
 Promise.all([...decorFontLoads({decor:list}).map(f=>document.fonts.load(f,'가나').catch(()=>{})),decorImagesReady({decor:list}).catch(()=>{})]).then(()=>{if(!disposed)draw()});draw();
 if(!interactive)return {update(next,sel){list=next;current=sel;draw();if(next.some(i=>i.kind==='image'))decorImagesReady({decor:next}).then(()=>{if(!disposed&&list===next)draw()},()=>{})},dispose};

 const itemOf=id=>list.find(i=>i.id===id);
 function start(e){const el=e.target.closest('.decor-item');if(!el||e.button>0)return;const handle=e.target.closest('[data-decor]')?.dataset.decor;if(handle==='delete'||handle==='edit')return;e.stopPropagation();e.preventDefault();const item=itemOf(el.dataset.id);if(!item)return;
  const was=current===item.id;if(!was){current=item.id;onSelect(item.id);draw()}
  const target=layer.querySelector(`.decor-item[data-id="${CSS.escape(item.id)}"]`);if(!gesture||gesture.id!==item.id)gesture={id:item.id,el:target,start:{...item},now:{...item},pointers:new Map(),moved:false,handle:handle==='scale',tapSelected:was};
  gesture.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});try{layer.setPointerCapture(e.pointerId)}catch{}rebase()}
 function rebase(){const g=gesture;if(!g)return;g.start={...g.now};for(const p of g.pointers.values()){p.x0=p.x;p.y0=p.y}}
 function centre(){const r=layer.getBoundingClientRect(),i=gesture.now;return {x:r.left+i.x*r.width,y:r.top+i.y*r.height,r}}
 function move(e){const g=gesture;if(!g||!g.pointers.has(e.pointerId))return;const p=g.pointers.get(e.pointerId);p.x=e.clientX;p.y=e.clientY;const r=layer.getBoundingClientRect(),pts=[...g.pointers.values()];
  if(pts.length===1&&!g.handle){const dx=p.x-p.x0,dy=p.y-p.y0;if(!g.moved&&Math.hypot(dx,dy)<4)return;g.moved=true;g.now.x=Math.max(0,Math.min(1,g.start.x+dx/r.width));g.now.y=Math.max(0,Math.min(1,g.start.y+dy/r.height))}
  else{let a0,a1,d0,d1;if(g.handle){const c=centre();a0=Math.atan2(p.y0-c.y,p.x0-c.x);a1=Math.atan2(p.y-c.y,p.x-c.x);d0=Math.hypot(p.x0-c.x,p.y0-c.y);d1=Math.hypot(p.x-c.x,p.y-c.y)}else{const [q,s]=pts;a0=Math.atan2(s.y0-q.y0,s.x0-q.x0);a1=Math.atan2(s.y-q.y,s.x-q.x);d0=Math.hypot(s.x0-q.x0,s.y0-q.y0);d1=Math.hypot(s.x-q.x,s.y-q.y);const mx=(q.x+s.x)/2-(q.x0+s.x0)/2,my=(q.y+s.y)/2-(q.y0+s.y0)/2;g.now.x=Math.max(0,Math.min(1,g.start.x+mx/r.width));g.now.y=Math.max(0,Math.min(1,g.start.y+my/r.height))}
   if(d0>4){g.moved=true;g.now.size=Math.max(.025,Math.min(1.2,g.start.size*d1/d0));let rot=g.start.rot+(a1-a0);const snap=Math.round(rot/(Math.PI/2))*(Math.PI/2);if(Math.abs(rot-snap)<.05)rot=snap;g.now.rot=rot;const k=g.now.size/g.start.size;g.el.style.transform=`translate(-50%,-50%) rotate(${g.now.rot}rad) scale(${k})`;g.el.style.left=g.now.x*100+'%';g.el.style.top=g.now.y*100+'%';return}}
  place(g.el,g.now)}
 function end(e){const g=gesture;if(!g||!g.pointers.has(e.pointerId))return;g.pointers.delete(e.pointerId);if(g.pointers.size){if(g.handle)return;rebase();return}gesture=null;
  if(g.moved&&e.type!=='pointercancel'){const {x,y,size,rot}=g.now;const item=itemOf(g.id);Object.assign(item,{x,y,size,rot});onChange(g.id,{x,y,size,rot})}
  else if(!g.moved&&g.tapSelected&&!g.handle&&itemOf(g.id)?.kind==='text')onEdit(g.id);else draw()}
 layer.addEventListener('pointerdown',start);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',end);layer.addEventListener('pointercancel',end);
 layer.addEventListener('click',e=>{const b=e.target.closest('[data-decor]');if(!b)return;e.stopPropagation();const id=b.closest('.decor-item')?.dataset.id;if(b.dataset.decor==='delete')onDelete(id);if(b.dataset.decor==='edit')onEdit(id)});
 layer.addEventListener('keydown',e=>{const el=e.target.closest('.decor-item');if(!el||e.target!==el)return;const item=itemOf(el.dataset.id);if(!item)return;const step=e.shiftKey?.05:.01,moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
  if(moves[e.key]){e.preventDefault();item.x=Math.max(0,Math.min(1,item.x+moves[e.key][0]));item.y=Math.max(0,Math.min(1,item.y+moves[e.key][1]));place(el,item);onChange(item.id,{x:item.x,y:item.y})}
  else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();onDelete(item.id)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(current!==item.id){current=item.id;onSelect(item.id);draw();layer.querySelector(`.decor-item[data-id="${CSS.escape(item.id)}"]`)?.focus()}else if(item.kind==='text')onEdit(item.id)}
  else if(e.key==='Escape'&&current){current=null;onSelect(null);draw()}});
 // a tap anywhere else on the calendar lets go of the selection
 away=e=>{if(current&&!e.target.closest('.decor-item')){current=null;onSelect(null);draw()}};host.addEventListener('pointerdown',away);
 function dispose(){disposed=true;mo.disconnect();ro.disconnect();if(away)host.removeEventListener('pointerdown',away);layer.remove()}
 return {update(next,sel){list=next;current=sel;draw();if(next.some(i=>i.kind==='image'))decorImagesReady({decor:next}).then(()=>{if(!disposed&&list===next)draw()},()=>{})},dispose,element:layer};
}
