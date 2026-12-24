// 글씨 · 스티커: free items placed on top of the calendar. Stored as the optional project field `decor`
// ([{id,kind:'text'|'sticker',x,y,size,rot,…}], x/y = centre as a fraction of the page, size = a fraction of the page's
// short side, rot = radians). Old projects and backups simply have none; unknown or broken items are skipped.
// The same drawing is used for the editor layer, the saved image and every video frame.
import {heart,sparkle,star5,flower,washi} from './themeArt.js';

export const DECOR_FONTS=[
 {id:'pen',name:'펜글씨',family:'LookPen',weight:400,scale:1.3},
 {id:'gaegu',name:'삐뚤',family:'LookGaegu',weight:400,scale:1.12},
 {id:'round',name:'동글',family:'LookRound',weight:400,scale:1},
 {id:'flower',name:'꽃잎',family:'LookFlower',weight:400,scale:1.1},
 {id:'bold',name:'굵게',family:'LookBold',weight:400,scale:1.05},
 {id:'ui',name:'고딕',family:'SoFarUI',weight:700,scale:.92},
];
export const DECOR_STYLES=[{id:'plain',name:'글씨만'},{id:'bubble',name:'말풍선'},{id:'outline',name:'스티커'},{id:'tape',name:'테이프'},{id:'mark',name:'형광펜'}];
export const DECOR_COLORS=['#1d1a26','#ffffff','#ff5fa2','#e8473b','#ff8a3d','#ffd23f','#2ec98a','#3d6bff','#9b6bff'];
const INK='#1d1a26';
const fontOf=id=>DECOR_FONTS.find(f=>f.id===id)||DECOR_FONTS[0];
export function decorFontCSS(id,px){const f=fontOf(id);return `${f.weight} ${px*f.scale}px ${f.family},SoFarUI,-apple-system,sans-serif`}
export function decorFontLoads(p){const used=new Set((p?.decor||[]).filter(d=>d?.kind==='text').map(d=>d.font));return [...used].map(id=>{const f=fontOf(id);return `${f.weight} 20px ${f.family}`})}

const ok=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
/** Valid items only (at most 40), with text trimmed. Used when drawing and when restoring a backup. */
export function cleanDecor(list){if(!Array.isArray(list))return [];const out=[];for(const d of list){if(!d||typeof d!=='object'||!ok(d.x,-.2,1.2)||!ok(d.y,-.2,1.2)||!ok(d.size,.01,1.5)||!ok(d.rot??0,-20,20))continue;const base={id:String(d.id||Math.random().toString(36).slice(2)).slice(0,40),x:d.x,y:d.y,size:d.size,rot:d.rot||0};
 if(d.kind==='text'&&typeof d.text==='string'&&d.text.trim())out.push({...base,kind:'text',text:d.text.slice(0,80),font:fontOf(d.font).id,style:DECOR_STYLES.some(s=>s.id===d.style)?d.style:'plain',color:/^#[0-9a-f]{6}$/i.test(d.color)?d.color:INK});
 else if(d.kind==='sticker'&&STICKERS[d.sticker])out.push({...base,kind:'sticker',sticker:d.sticker});if(out.length>=40)break}return out}

// ---------- stickers (drawn in a box of width s, centred) ----------
function outline(ctx,s){ctx.lineWidth=s*.035;ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
function heartPath(ctx,s){ctx.beginPath();ctx.moveTo(0,s*.34);ctx.bezierCurveTo(-s*.62,-s*.05,-s*.42,-s*.52,0,-s*.2);ctx.bezierCurveTo(s*.42,-s*.52,s*.62,-s*.05,0,s*.34);ctx.closePath()}
function starPath(ctx,r,inner=.48,n=5){ctx.beginPath();for(let k=0;k<n*2;k++){const a=-Math.PI/2+k*Math.PI/n,q=k%2?r*inner:r;k?ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q):ctx.moveTo(Math.cos(a)*q,Math.sin(a)*q)}ctx.closePath()}
function label(ctx,text,size,color,font='LookPop,SoFarUI,sans-serif',weight=400){ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${weight} ${size}px ${font}`;ctx.fillText(text,0,size*.06)}
export const STICKERS={
 heart:{name:'하트',h:1,draw(ctx,s){heartPath(ctx,s*1.25);ctx.fillStyle='#ff4d6d';ctx.fill();outline(ctx,s);ctx.fillStyle='#ffffffcc';ctx.beginPath();ctx.ellipse(-s*.2,-s*.12,s*.07,s*.04,-.6,0,Math.PI*2);ctx.fill()}},
 hearts:{name:'하트 셋',h:1,draw(ctx,s){[[-.22,.1,.62,'#ff8fb7'],[.2,-.12,.5,'#ff4d6d'],[.24,.28,.32,'#ffc2db']].forEach(([x,y,k,c])=>{ctx.save();ctx.translate(x*s,y*s);heartPath(ctx,s*k);ctx.fillStyle=c;ctx.fill();outline(ctx,s*.8);ctx.restore()})}},
 star:{name:'별',h:1,draw(ctx,s){starPath(ctx,s*.48);ctx.fillStyle='#ffd23f';ctx.fill();outline(ctx,s);ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.ellipse(-s*.08,-s*.12,s*.05,s*.03,-.5,0,Math.PI*2);ctx.fill()}},
 sparkles:{name:'반짝',h:1,draw(ctx,s){sparkle(ctx,-s*.1,s*.05,s*.36,'#ffd23f');sparkle(ctx,s*.28,-s*.25,s*.18,'#ff8fb7');sparkle(ctx,s*.3,s*.3,s*.13,'#7aa8ff')}},
 flower:{name:'꽃',h:1,draw(ctx,s){ctx.save();for(let k=0;k<6;k++){ctx.save();ctx.rotate(k*Math.PI/3);ctx.beginPath();ctx.ellipse(0,-s*.24,s*.14,s*.22,0,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();outline(ctx,s*.8);ctx.restore()}ctx.beginPath();ctx.arc(0,0,s*.14,0,Math.PI*2);ctx.fillStyle='#ffd23f';ctx.fill();outline(ctx,s*.8);ctx.restore()}},
 smile:{name:'스마일',h:1,draw(ctx,s){ctx.beginPath();ctx.arc(0,0,s*.44,0,Math.PI*2);ctx.fillStyle='#ffd23f';ctx.fill();outline(ctx,s);ctx.fillStyle=INK;[-1,1].forEach(k=>{ctx.beginPath();ctx.ellipse(k*s*.14,-s*.1,s*.045,s*.08,0,0,Math.PI*2);ctx.fill()});ctx.beginPath();ctx.arc(0,s*.04,s*.22,.2,Math.PI-.2);outline(ctx,s);ctx.fillStyle='#ff8fb780';[-1,1].forEach(k=>{ctx.beginPath();ctx.ellipse(k*s*.27,s*.1,s*.07,s*.04,0,0,Math.PI*2);ctx.fill()})}},
 cloud:{name:'구름',h:.7,draw(ctx,s){ctx.beginPath();ctx.moveTo(-s*.4,s*.18);ctx.arc(-s*.28,s*.04,s*.15,Math.PI*.6,Math.PI*1.5);ctx.arc(-s*.05,-s*.08,s*.2,Math.PI*1.1,Math.PI*1.85);ctx.arc(s*.22,-s*.02,s*.16,Math.PI*1.3,Math.PI*.15);ctx.arc(s*.3,s*.12,s*.1,Math.PI*1.6,Math.PI*.55);ctx.closePath();ctx.fillStyle='#ffffff';ctx.fill();outline(ctx,s);ctx.fillStyle='#bcd3ff';ctx.beginPath();ctx.ellipse(-s*.05,s*.1,s*.22,s*.035,0,0,Math.PI*2);ctx.fill()}},
 sun:{name:'해',h:1,draw(ctx,s){ctx.save();ctx.strokeStyle='#ff9f1c';ctx.lineWidth=s*.05;ctx.lineCap='round';for(let k=0;k<10;k++){const a=k*Math.PI/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.32,Math.sin(a)*s*.32);ctx.lineTo(Math.cos(a)*s*.46,Math.sin(a)*s*.46);ctx.stroke()}ctx.restore();ctx.beginPath();ctx.arc(0,0,s*.26,0,Math.PI*2);ctx.fillStyle='#ffd23f';ctx.fill();outline(ctx,s);ctx.fillStyle=INK;[-1,1].forEach(k=>{ctx.beginPath();ctx.arc(k*s*.08,-s*.03,s*.025,0,Math.PI*2);ctx.fill()});ctx.beginPath();ctx.arc(0,s*.04,s*.09,.3,Math.PI-.3);outline(ctx,s*.7)}},
 rainbow:{name:'무지개',h:.62,draw(ctx,s){const cols=['#ff5f6d','#ff9f1c','#ffd23f','#2ec98a','#3d6bff'];ctx.save();ctx.translate(0,s*.2);cols.forEach((c,k)=>{ctx.beginPath();ctx.arc(0,0,s*(.44-k*.06),Math.PI,0);ctx.strokeStyle=c;ctx.lineWidth=s*.065;ctx.stroke()});[-1,1].forEach(k=>{ctx.save();ctx.translate(k*s*.32,s*.02);ctx.beginPath();ctx.arc(-s*.07,0,s*.07,Math.PI*.5,Math.PI*1.5);ctx.arc(0,-s*.05,s*.08,Math.PI,0);ctx.arc(s*.08,0,s*.07,Math.PI*1.5,Math.PI*.5);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();outline(ctx,s*.7);ctx.restore()});ctx.restore()}},
 crown:{name:'왕관',h:.75,draw(ctx,s){ctx.beginPath();ctx.moveTo(-s*.4,s*.25);ctx.lineTo(-s*.44,-s*.2);ctx.lineTo(-s*.2,s*.02);ctx.lineTo(0,-s*.3);ctx.lineTo(s*.2,s*.02);ctx.lineTo(s*.44,-s*.2);ctx.lineTo(s*.4,s*.25);ctx.closePath();ctx.fillStyle='#ffc93c';ctx.fill();outline(ctx,s);[[-.44,-.22],[0,-.32],[.44,-.22]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x*s,y*s,s*.05,0,Math.PI*2);ctx.fillStyle='#ff5fa2';ctx.fill();outline(ctx,s*.6)});ctx.fillStyle='#3d6bff';ctx.beginPath();ctx.arc(0,s*.1,s*.05,0,Math.PI*2);ctx.fill()}},
 cherry:{name:'체리',h:1,draw(ctx,s){ctx.beginPath();ctx.moveTo(-s*.16,s*.12);ctx.quadraticCurveTo(-s*.05,-s*.2,s*.08,-s*.38);ctx.moveTo(s*.17,s*.06);ctx.quadraticCurveTo(s*.12,-s*.2,s*.08,-s*.38);ctx.strokeStyle='#3c7a3c';ctx.lineWidth=s*.035;ctx.stroke();ctx.beginPath();ctx.ellipse(s*.2,-s*.36,s*.12,s*.05,-.4,0,Math.PI*2);ctx.fillStyle='#4caf50';ctx.fill();outline(ctx,s*.6);[[-.18,.24,.17],[.18,.18,.16]].forEach(([x,y,r])=>{ctx.beginPath();ctx.arc(x*s,y*s,r*s,0,Math.PI*2);ctx.fillStyle='#e8203c';ctx.fill();outline(ctx,s);ctx.fillStyle='#ffffffb0';ctx.beginPath();ctx.ellipse(x*s-r*s*.35,y*s-r*s*.35,r*s*.2,r*s*.12,-.6,0,Math.PI*2);ctx.fill()})}},
 bow:{name:'리본',h:.7,draw(ctx,s){const loop=k=>{ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(k*s*.15,-s*.32,k*s*.5,-s*.24,k*s*.42,0);ctx.bezierCurveTo(k*s*.5,s*.22,k*s*.15,s*.2,0,0);ctx.fillStyle='#ff8fb7';ctx.fill();outline(ctx,s)};[-1,1].forEach(k=>{ctx.beginPath();ctx.moveTo(k*s*.04,s*.04);ctx.lineTo(k*s*.2,s*.32);ctx.lineTo(k*s*.1,s*.3);ctx.lineTo(k*s*.02,s*.36);ctx.closePath();ctx.fillStyle='#ff6fa3';ctx.fill();outline(ctx,s*.8)});loop(-1);loop(1);ctx.beginPath();ctx.ellipse(0,0,s*.07,s*.09,0,0,Math.PI*2);ctx.fillStyle='#ff5f95';ctx.fill();outline(ctx,s)}},
 bolt:{name:'번개',h:1,draw(ctx,s){ctx.beginPath();ctx.moveTo(s*.08,-s*.46);ctx.lineTo(-s*.26,s*.06);ctx.lineTo(-s*.02,s*.06);ctx.lineTo(-s*.12,s*.46);ctx.lineTo(s*.26,-s*.08);ctx.lineTo(s*.02,-s*.08);ctx.closePath();ctx.fillStyle='#ffe14d';ctx.fill();outline(ctx,s)}},
 wow:{name:'WOW',h:1,draw(ctx,s){starPath(ctx,s*.48,.78,12);ctx.fillStyle='#ff4d6d';ctx.fill();outline(ctx,s);ctx.save();ctx.rotate(-.12);ctx.lineWidth=s*.05;ctx.strokeStyle=INK;ctx.font=`400 ${s*.25}px LookPop,SoFarUI,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText('WOW!',0,s*.02);label(ctx,'WOW!',s*.25,'#ffe14d');ctx.restore()}},
 best:{name:'BEST DAY',h:.36,draw(ctx,s){ctx.save();ctx.rotate(-.04);ctx.beginPath();ctx.roundRect(-s*.46,-s*.14,s*.92,s*.28,s*.14);ctx.fillStyle='#3d6bff';ctx.fill();outline(ctx,s);label(ctx,'BEST DAY',s*.14,'#ffffff');ctx.restore();sparkle(ctx,s*.44,-s*.14,s*.07,'#ffd23f')}},
 love:{name:'LOVE',h:.8,draw(ctx,s){ctx.beginPath();ctx.roundRect(-s*.42,-s*.3,s*.84,s*.44,s*.16);ctx.moveTo(-s*.18,s*.13);ctx.lineTo(-s*.26,s*.34);ctx.lineTo(-s*.02,s*.14);ctx.fillStyle='#ffffff';ctx.fill();outline(ctx,s);label(ctx,'LOVE',s*.2,'#ff4d6d');heart(ctx,s*.33,-s*.27,s*.09,'#ff4d6d')}},
 tape:{name:'테이프',h:.3,draw(ctx,s){washi(ctx,0,0,s*.96,s*.26,0,['#f6c8d4','#ffffff'],0)}},
 tape2:{name:'테이프 2',h:.3,draw(ctx,s){washi(ctx,0,0,s*.96,s*.26,0,['#bfe0d8','#ffffff'],1)}},
 arrow:{name:'화살표',h:.7,draw(ctx,s){ctx.beginPath();ctx.moveTo(-s*.42,s*.2);ctx.bezierCurveTo(-s*.2,-s*.3,s*.12,-s*.3,s*.36,-s*.05);ctx.strokeStyle=INK;ctx.lineWidth=s*.045;ctx.lineCap='round';ctx.stroke();ctx.beginPath();ctx.moveTo(s*.2,-s*.12);ctx.lineTo(s*.38,-s*.04);ctx.lineTo(s*.32,s*.14);ctx.stroke()}},
 daisy:{name:'데이지',h:1,draw(ctx,s){flower(ctx,0,0,s*.36,'#ffb3c7','#ffd23f');star5(ctx,s*.32,-s*.3,s*.08,'#ffd23f')}},
};
export const STICKER_IDS=Object.keys(STICKERS);

// ---------- text ----------
const measureCanvas=typeof document!=='undefined'?document.createElement('canvas'):null;
function textLayout(item,m){const ctx=measureCanvas.getContext('2d'),fs=item.size*m;ctx.font=decorFontCSS(item.font,fs);const lines=item.text.split('\n').slice(0,4),lh=fs*1.18,widths=lines.map(t=>ctx.measureText(t).width),w=Math.max(fs*.5,...widths),h=lines.length*lh;return {fs,lines,lh,widths,w,h}}
/** Unrotated box (px) of an item on a page whose short side is m. */
export function decorBox(item,m){if(item.kind==='sticker'){const s=item.size*m;return {w:s,h:s*(STICKERS[item.sticker]?.h||1)}}const t=textLayout(item,m);if(item.style==='bubble')return {w:t.w+t.fs*1.3,h:t.h+t.fs*1.25};if(item.style==='tape')return {w:t.w+t.fs*1.1,h:t.h+t.fs*.5};if(item.style==='outline')return {w:t.w+t.fs*.5,h:t.h+t.fs*.3};return {w:t.w+t.fs*.2,h:t.h+t.fs*.1}}
/** Draws the item centred at the origin, unrotated. */
export function drawDecorItem(ctx,item,m){ctx.save();if(item.kind==='sticker'){const s=item.size*m;STICKERS[item.sticker]?.draw(ctx,s);ctx.restore();return}
 const t=textLayout(item,m),{fs,lines,lh}=t,top=-t.h/2;
 if(item.style==='bubble'){const w=t.w+fs*1.1,h=t.h+fs*.8,r=Math.min(h*.45,fs*.8),y0=-h/2-fs*.18;ctx.beginPath();ctx.roundRect(-w/2,y0,w,h,r);ctx.moveTo(-w*.22,y0+h-1);ctx.lineTo(-w*.3,y0+h+fs*.42);ctx.lineTo(-w*.06,y0+h-1);ctx.fillStyle='#ffffff';ctx.shadowColor='rgba(0,0,0,.18)';ctx.shadowBlur=fs*.3;ctx.shadowOffsetY=fs*.08;ctx.fill();ctx.shadowColor='transparent';ctx.lineWidth=Math.max(1,fs*.07);ctx.strokeStyle=INK;ctx.lineJoin='round';ctx.stroke();ctx.translate(0,-fs*.18)}
 else if(item.style==='tape'){const w=t.w+fs*1.1,h=t.h+fs*.4,c=[['#f6c8d4','#ffffff'],['#f7e19a','#ffffff'],['#bfe0d8','#ffffff'],['#cdd6f6','#ffffff']][Math.abs([...item.id].reduce((a,ch)=>a+ch.charCodeAt(0),0))%4];washi(ctx,0,0,w,h,0,c,2)}
 else if(item.style==='mark'){ctx.fillStyle=item.color==='#ffd23f'?'#ff8fb7':'#ffe14d';ctx.globalAlpha=.75;lines.forEach((_,i)=>{const w=t.widths[i]+fs*.3,y=top+i*lh+lh*.45;ctx.beginPath();ctx.roundRect(-w/2,y,w,lh*.48,lh*.12);ctx.fill()});ctx.globalAlpha=1}
 ctx.font=decorFontCSS(item.font,fs);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 lines.forEach((line,i)=>{const y=top+i*lh+lh*.55;if(item.style==='outline'){ctx.lineWidth=fs*.24;ctx.strokeStyle=item.color==='#ffffff'?INK:'#ffffff';ctx.strokeText(line,0,y)}else if(item.style==='plain'){ctx.shadowColor=item.color==='#ffffff'?'rgba(0,0,0,.35)':'rgba(255,255,255,.35)';ctx.shadowBlur=fs*.12}ctx.fillStyle=item.color;ctx.fillText(line,0,y);ctx.shadowColor='transparent'});
 ctx.restore()}
/** All items of a project on a page of W×H. */
export function drawDecor(ctx,p,W,H){const m=Math.min(W,H);for(const item of cleanDecor(p.decor)){ctx.save();ctx.translate(item.x*W,item.y*H);ctx.rotate(item.rot||0);drawDecorItem(ctx,item,m);ctx.restore()}}
