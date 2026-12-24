// Drawing for the newer themes (팝 · 낙서 · 다꾸 · 미니멀). render.js calls these hooks in the same places as the older
// themes: paper (under everything, only on the plain paper), title, weekdays, an empty day, and a placed photo (which also
// draws that day's date). Everything is drawn in code, seeded by year/month, so a month always looks the same in the
// editor, the saved image and the video.
export const ART_FONTS={pop:'400 20px LookPop',doodle:'700 20px LookDoodle',scrap:'600 20px LookScrap'};
const POP='LookPop,SoFarUI,Arial,sans-serif',DOODLE='LookDoodle,SoFarUI,Arial,sans-serif',SCRAP='LookScrap,SoFarUI,Arial,sans-serif',UI='SoFarUI,Arial,sans-serif';
export const POP_PAPER='#ffe6f0',POP_INK='#22182e';
const POP_COLORS=['#ff5fa2','#3d6bff','#ffd23f','#2ec98a','#ff8a3d','#9b6bff'];
const POP_SOFT=['#ffc2db','#c9d6ff','#fff0a8','#bdf0d8','#ffd6b8','#e0d2ff'];
const CRAYON=['#e8473b','#2f6fd6','#2a9d58','#f29c1f','#8e55c8','#e0569a'];
const WASHI=[['#f6c8d4','#ffffff'],['#bfe0d8','#ffffff'],['#f7e19a','#ffffff'],['#cdd6f6','#ffffff'],['#f3c9a6','#fff7ee']];
function rng(seed){let x=seed>>>0||1;return ()=>((x=Math.imul(x^x>>>15,2246822507)^Math.imul(x^x>>>13,3266489909),x^=x>>>16)>>>0)/4294967296}
const seedOf=(p,k=1)=>p.month*7919+(p.year||0)*31+k*104729;

// small stickers
export function heart(ctx,x,y,s,color){ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,s*.35);ctx.bezierCurveTo(-s*1.05,-s*.35,-s*.45,-s*1.05,0,-s*.42);ctx.bezierCurveTo(s*.45,-s*1.05,s*1.05,-s*.35,0,s*.35);ctx.fill();ctx.restore()}
export function sparkle(ctx,x,y,s,color){ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-s);ctx.quadraticCurveTo(s*.12,-s*.12,s,0);ctx.quadraticCurveTo(s*.12,s*.12,0,s);ctx.quadraticCurveTo(-s*.12,s*.12,-s,0);ctx.quadraticCurveTo(-s*.12,-s*.12,0,-s);ctx.fill();ctx.restore()}
export function star5(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.48:r;k?ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):ctx.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.closePath();ctx.fill()}
export function flower(ctx,x,y,s,petal,center='#ffd23f'){ctx.save();ctx.translate(x,y);ctx.fillStyle=petal;for(let k=0;k<5;k++){ctx.save();ctx.rotate(k*Math.PI*2/5);ctx.beginPath();ctx.ellipse(0,-s*.55,s*.36,s*.5,0,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.fillStyle=center;ctx.beginPath();ctx.arc(0,0,s*.3,0,Math.PI*2);ctx.fill();ctx.restore()}

// A photo cut out with a white border that follows its shape (any of the six shapes): the silhouette is stamped around
// the photo. Cached per tile, so video frames reuse it.
const stickers=new WeakMap();
export function stickerTile(tile,border){const key=Math.round(border*10),hit=stickers.get(tile);if(hit?.key===key)return hit.canvas;const b=Math.max(1,Math.ceil(border)),c=document.createElement('canvas');c.width=tile.width+b*2;c.height=tile.height+b*2;const x=c.getContext('2d');
 const sil=document.createElement('canvas');sil.width=tile.width;sil.height=tile.height;const s=sil.getContext('2d');s.drawImage(tile,0,0);s.globalCompositeOperation='source-in';s.fillStyle='#ffffff';s.fillRect(0,0,sil.width,sil.height);
 const n=16;for(let i=0;i<n;i++){const a=i*Math.PI*2/n;x.drawImage(sil,b+Math.cos(a)*b,b+Math.sin(a)*b)}x.drawImage(sil,b,b);x.drawImage(tile,b,b);stickers.set(tile,{key,canvas:c});return c}

// crayon: a few jittered passes, then paper-colored specks so the stroke looks waxy
function crayonPath(ctx,pts,color,width,r,paper){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;for(let pass=0;pass<3;pass++){ctx.globalAlpha=pass?.45:.8;ctx.lineWidth=width*(pass?.7:1);const j=width*.35;ctx.beginPath();pts.forEach(([x,y],i)=>{const px=x+(r()-.5)*j,py=y+(r()-.5)*j;i?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.stroke()}
 if(paper){ctx.globalAlpha=.55;ctx.fillStyle=paper;for(let i=1;i<pts.length;i++){const [x1,y1]=pts[i-1],[x2,y2]=pts[i],L=Math.hypot(x2-x1,y2-y1),n=Math.ceil(L/(width*.9));for(let k=0;k<n;k++){const t=r();ctx.fillRect(x1+(x2-x1)*t+(r()-.5)*width,y1+(y2-y1)*t+(r()-.5)*width,width*.16,width*.16)}}}ctx.restore()}
function wobblyRect(x,y,w,h,r,amp){const pts=[],side=(x1,y1,x2,y2,n)=>{for(let k=0;k<=n;k++){const t=k/n;pts.push([x1+(x2-x1)*t+(r()-.5)*amp,y1+(y2-y1)*t+(r()-.5)*amp])}},o=amp*.8;side(x-o,y,x+w+o,y,4);side(x+w,y-o*.5,x+w,y+h+o,4);side(x+w+o*.5,y+h,x-o,y+h,4);side(x,y+h+o*.5,x,y-o*1.4,4);return pts}
function wobblyEllipse(cx,cy,rx,ry,r,amp){const pts=[],n=22,start=r()*Math.PI*2;for(let k=0;k<=n+2;k++){const a=start+k*Math.PI*2/n;pts.push([cx+Math.cos(a)*(rx+(r()-.5)*amp),cy+Math.sin(a)*(ry+(r()-.5)*amp)])}return pts}
function squiggle(x1,x2,y,amp,r){const pts=[],n=Math.max(6,Math.round((x2-x1)/(amp*1.6)));for(let k=0;k<=n;k++)pts.push([x1+(x2-x1)*k/n,y+(k%2?-amp:amp)*.5+(r()-.5)*amp*.3]);return pts}

// torn paper strip and washi tape
function tornStrip(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.moveTo(x,y);const n=Math.max(8,Math.round(w/(h*.18)));for(let k=1;k<=n;k++)ctx.lineTo(x+w*k/n,y+(r()-.5)*h*.12);for(let k=0;k<=6;k++)ctx.lineTo(x+w+(r()-.3)*h*.1,y+h*k/6);for(let k=n;k>=0;k--)ctx.lineTo(x+w*k/n,y+h+(r()-.5)*h*.14);for(let k=6;k>=0;k--)ctx.lineTo(x+(r()-.7)*h*.1,y+h*k/6);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
export function washi(ctx,cx,cy,w,h,rot,[a,b],kind=0){ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.beginPath();const z=h*.18;ctx.moveTo(-w/2,-h/2);for(let k=0;k<=4;k++)ctx.lineTo(-w/2+(k%2?z:0),-h/2+h*k/4);ctx.lineTo(w/2,h/2);for(let k=4;k>=0;k--)ctx.lineTo(w/2-(k%2?z:0),-h/2+h*k/4);ctx.closePath();ctx.globalAlpha=.88;ctx.fillStyle=a;ctx.fill();ctx.clip();ctx.globalAlpha=.6;ctx.fillStyle=b;
 if(kind%3===0)for(let x=-w/2;x<w/2;x+=h*.5)ctx.fillRect(x,-h/2,h*.22,h);else if(kind%3===1){for(let x=-w/2+h*.25;x<w/2;x+=h*.45)for(let y=-h/2+h*.25;y<h/2;y+=h*.45){ctx.beginPath();ctx.arc(x,y,h*.09,0,Math.PI*2);ctx.fill()}}else{ctx.fillRect(-w/2,-h*.12,w,h*.24)}ctx.restore()}

function dateAt(l,slot){return l.landscape?{x:slot.dateX,y:slot.dateY}:{x:slot.x,y:slot.y-.06*l.cell}}
const dateSize=(l,LW)=>(l.landscape?.013:.026)*LW;

export const ART={
 pop:{
  paper(ctx,W,H,p){const m=Math.min(W,H),r=rng(seedOf(p)),band=m*.028;ctx.save();
   // checkerboard bands top and bottom
   for(const y of [0,H-band*2])for(let row=0;row<2;row++)for(let x=0,i=0;x<W;x+=band,i++){ctx.fillStyle=(i+row)%2?'#ffffff':'#ff5fa2';ctx.fillRect(x,y+row*band,band,band)}
   // halftone dots, then a scatter of sparkles and hearts
   ctx.fillStyle='#ff5fa2';ctx.globalAlpha=.08;const g=m*.03;for(let y=band*2+g/2;y<H-band*2;y+=g)for(let x=(Math.round(y/g)%2)*g/2;x<W;x+=g){ctx.beginPath();ctx.arc(x,y,g*.12,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
   const n=Math.round(16*Math.max(W,H)/m);for(let i=0;i<n;i++){const x=r()*W,y=band*2+r()*(H-band*4),s=m*(.008+r()*.012),c=POP_COLORS[i%POP_COLORS.length];ctx.globalAlpha=.75;if(i%3===0)heart(ctx,x,y,s,c);else sparkle(ctx,x,y,s*1.2,c)}ctx.restore()},
  title(ctx,{l,p,LW,fullTitle,ink}){const land=l.landscape,size=(land?.03:.085)*LW,cx=LW/2,cy=l.titleH*(land?.55:.5);ctx.save();ctx.font=`400 ${size}px ${POP}`;ctx.textAlign='center';ctx.textBaseline='middle';const tw=ctx.measureText(fullTitle).width,w=tw+size*1.1,h=size*1.45;
   ctx.translate(cx,cy);ctx.rotate(-.035);ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-w/2+size*.09,-h/2+size*.11,w,h,h*.28);ctx.fill();ctx.fillStyle='#ffd23f';ctx.strokeStyle=ink;ctx.lineWidth=size*.07;ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,h*.28);ctx.fill();ctx.stroke();
   ctx.fillStyle=ink;ctx.fillText(fullTitle,0,size*.06);
   // year on a round sticker at the label's corner
   const R=size*.48;ctx.translate(w/2-R*.2,-h/2+R*.1);ctx.rotate(.3);ctx.fillStyle='#3d6bff';ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=size*.05;ctx.stroke();ctx.fillStyle='#ffffff';ctx.font=`400 ${R*.62}px ${POP}`;ctx.fillText(String(p.year),0,R*.05);ctx.restore();
   sparkle(ctx,cx-w/2-size*.35,cy-size*.35,size*.28,'#ff5fa2');sparkle(ctx,cx-w/2-size*.05,cy+size*.45,size*.17,'#3d6bff')},
  weekdays(ctx,{l,LW,names,y,ink}){ctx.save();ctx.textAlign='center';ctx.font=`400 ${(l.landscape?.013:.026)*LW}px ${POP}`;names.forEach((s,i)=>{ctx.fillStyle=i===6?'#ff5fa2':ink;ctx.fillText(s,l.x0+(i+.5)*l.cell,y)});ctx.restore()},
  empty(ctx,{l,slot,p,ink,LW}){const c=POP_SOFT[(slot.day+slot.row)%POP_SOFT.length],k=Math.min(slot.w,slot.h);ctx.save();ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(slot.x,slot.y,slot.w,slot.h,k*.22);ctx.fill();if(p.dates){ctx.fillStyle=ink;ctx.globalAlpha=.85;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`400 ${k*.42}px ${POP}`;ctx.fillText(String(slot.day),slot.x+slot.w/2,slot.y+slot.h/2+k*.03)}ctx.restore()},
  photo(ctx,tile,r,{l,slot,p,ink,LW}){const s=stickerTile(tile,tile.width*.07),k=r.w/tile.width,bw=(s.width-tile.width)/2*k,tilt=((slot.day*37)%5-2)*.022;ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.rotate(tilt);
   ctx.shadowColor=ink;ctx.shadowBlur=0;ctx.shadowOffsetX=r.w*.035;ctx.shadowOffsetY=r.w*.04;ctx.drawImage(s,-r.w/2-bw,-r.h/2-bw,r.w+bw*2,r.h+bw*2);ctx.restore();
   if(p.dates){const R=(l.landscape?.0095:.02)*LW,x=r.x+R*.35,y=r.y+R*.35;ctx.save();ctx.fillStyle=POP_COLORS[slot.day%POP_COLORS.length];ctx.strokeStyle=ink;ctx.lineWidth=R*.14;ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=slot.day%POP_COLORS.length===2?ink:'#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`400 ${R*1.05}px ${POP}`;ctx.fillText(String(slot.day),x,y+R*.05);ctx.restore()}}},
 doodle:{
  paper(ctx,W,H,p){const m=Math.min(W,H),r=rng(seedOf(p,2)),paper=p.plainColor||'#fffdf6',land=W>H;ctx.save();
   // sun (top right), a cloud (top left), and little doodles along the bottom edge
   const sx=W-m*(land?.07:.11),sy=m*(land?.07:.1),sr=m*(land?.03:.045);ctx.fillStyle='#ffd23f';ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(sx,sy,sr,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;crayonPath(ctx,wobblyEllipse(sx,sy,sr,sr,r,sr*.08),'#f29c1f',m*.006,r,paper);for(let k=0;k<9;k++){const a=k*Math.PI*2/9+.2;crayonPath(ctx,[[sx+Math.cos(a)*sr*1.3,sy+Math.sin(a)*sr*1.3],[sx+Math.cos(a)*sr*1.75,sy+Math.sin(a)*sr*1.75]],'#f29c1f',m*.006,r,paper)}
   const rx=m*(land?.08:.12),ry=m*(land?.1:.13),rr=m*(land?.035:.05);['#e8473b','#f29c1f','#2a9d58','#2f6fd6'].forEach((c,k)=>{const R=rr-k*rr*.2,pts=[];for(let i=0;i<=14;i++){const a=Math.PI+i*Math.PI/14;pts.push([rx+Math.cos(a)*R,ry+Math.sin(a)*R])}crayonPath(ctx,pts,c,rr*.16,r,paper)});
   for(let i=0;i<Math.round(6*Math.max(W,H)/m);i++){const x=r()*W,y=H*(.12+r()*.85),s=m*(.01+r()*.01),c=CRAYON[i%CRAYON.length];if(i%2){crayonPath(ctx,(()=>{const pts=[];for(let k=0;k<=10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?s*.45:s;pts.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}return pts})(),c,m*.0035,r,paper)}else{ctx.globalAlpha=.7;heart(ctx,x,y,s,c);ctx.globalAlpha=1}}ctx.restore()},
  title(ctx,{l,p,LW,fullTitle}){const land=l.landscape,size=(land?.036:.11)*LW,r=rng(seedOf(p,3));ctx.save();ctx.font=`700 ${size}px ${DOODLE}`;ctx.textBaseline='alphabetic';const chars=[...fullTitle],widths=chars.map(c=>ctx.measureText(c).width),total=widths.reduce((a,b)=>a+b,0)+size*.04*(chars.length-1);let x=LW/2-total/2;const y=l.titleH*(land?.8:.74);
   chars.forEach((c,i)=>{ctx.save();ctx.translate(x+widths[i]/2,y);ctx.rotate((r()-.5)*.16);ctx.fillStyle=CRAYON[i%CRAYON.length];ctx.textAlign='center';ctx.fillText(c,0,(r()-.5)*size*.06);ctx.restore();x+=widths[i]+size*.04});
   crayonPath(ctx,squiggle(LW/2-total/2,LW/2+total/2,y+size*.2,size*.12,r),'#f29c1f',size*.05,r,p.plainColor||'#fffdf6');ctx.fillStyle='#8e8a80';ctx.font=`700 ${size*.3}px ${DOODLE}`;ctx.textAlign='left';ctx.fillText(String(p.year),LW/2+total/2+size*.12,y-size*.55);ctx.restore()},
  weekdays(ctx,{l,LW,names,y}){ctx.save();ctx.textAlign='center';ctx.font=`700 ${(l.landscape?.016:.038)*LW}px ${DOODLE}`;names.forEach((s,i)=>{ctx.fillStyle=CRAYON[i%CRAYON.length];ctx.fillText(s,l.x0+(i+.5)*l.cell,y)});ctx.restore()},
  empty(ctx,{l,slot,p,ink,LW}){const r=rng(seedOf(p,slot.day+10)),k=Math.min(slot.w,slot.h);crayonPath(ctx,wobblyRect(slot.x+k*.06,slot.y+k*.06,slot.w-k*.12,slot.h-k*.12,r,k*.04),'#cfc8b8',k*.035,r,p.plainColor);if(p.dates){ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.6;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${k*.34}px ${DOODLE}`;ctx.fillText(String(slot.day),slot.x+slot.w/2,slot.y+slot.h/2);ctx.restore()}},
  photo(ctx,tile,r,{l,slot,p,LW,shape}){const g=rng(seedOf(p,slot.day+50)),c=CRAYON[slot.day%CRAYON.length],k=Math.min(r.w,r.h);ctx.drawImage(tile,r.x,r.y,r.w,r.h);const pts=shape==='circle'?wobblyEllipse(r.x+r.w/2,r.y+r.h/2,r.w/2+k*.05,r.h/2+k*.05,g,k*.05):wobblyRect(r.x-k*.04,r.y-k*.04,r.w+k*.08,r.h+k*.08,g,k*.05);crayonPath(ctx,pts,c,k*.055,g,p.plainColor);
   if(p.dates&&!l.landscape){const d=dateAt(l,slot);ctx.save();ctx.fillStyle=c;ctx.textAlign='left';ctx.font=`700 ${dateSize(l,LW)*1.45}px ${DOODLE}`;ctx.fillText(String(slot.day),d.x,d.y);ctx.restore()}}},
 scrap:{
  paper(ctx,W,H,p){const m=Math.min(W,H),r=rng(seedOf(p,4)),g=m*.032,land=W>H;ctx.save();ctx.fillStyle=p.textColor||'#3b3029';ctx.globalAlpha=.13;for(let y=g/2;y<H;y+=g)for(let x=g/2;x<W;x+=g){ctx.beginPath();ctx.arc(x,y,m*.0018,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
   // a paper scrap peeking out at a bottom corner and a few stickers
   ctx.save();ctx.translate(W-m*.06,H-m*.05);ctx.rotate(-.25);ctx.shadowColor='rgba(60,40,20,.18)';ctx.shadowBlur=m*.01;tornStrip(ctx,-m*.22,-m*.06,m*.3,m*.09,r,'#f7d9d4');ctx.restore();
   const stickers=land?[[.06,.2],[.94,.25],[.05,.86],[.95,.6]]:[[.08,.06],[.92,.1],[.06,.95],[.9,.97],[.5,.97],[.95,.5],[.04,.5]];stickers.forEach(([fx,fy],i)=>{const x=fx*W,y=fy*H,s=m*(land?.02:.03);ctx.save();ctx.shadowColor='rgba(60,40,20,.2)';ctx.shadowBlur=s*.3;if(i%3===0)flower(ctx,x,y,s,'#f3a6b8');else if(i%3===1)heart(ctx,x,y,s,'#e26d6d');else star5(ctx,x,y,s,'#f2c14e');ctx.restore()});ctx.restore()},
  title(ctx,{l,p,LW,fullTitle,ink}){const land=l.landscape,size=(land?.036:.1)*LW,r=rng(seedOf(p,5));ctx.save();ctx.font=`600 ${size}px ${SCRAP}`;ctx.textAlign='center';ctx.textBaseline='middle';const label=`${fullTitle}`,tw=ctx.measureText(label).width,w=tw+size*1.4,h=size*1.25,cy=l.titleH*(land?.55:.52);
   ctx.translate(LW/2,cy);ctx.rotate(-.025);ctx.shadowColor='rgba(60,40,20,.18)';ctx.shadowBlur=size*.18;ctx.shadowOffsetY=size*.05;tornStrip(ctx,-w/2,-h/2,w,h,r,'#fffdf8');ctx.shadowColor='transparent';ctx.fillStyle=ink;ctx.fillText(label,0,size*.04);
   washi(ctx,-w/2+size*.2,-h/2+size*.05,size*1.3,size*.42,-.6,WASHI[p.month%WASHI.length],p.month);ctx.font=`600 ${size*.36}px ${SCRAP}`;ctx.fillStyle=ink;ctx.globalAlpha=.7;ctx.fillText(String(p.year),w/2-size*.55,h/2+size*.32);ctx.restore()},
  weekdays(ctx,{l,LW,names,y,ink}){ctx.save();ctx.textAlign='center';ctx.font=`600 ${(l.landscape?.015:.032)*LW}px ${SCRAP}`;ctx.fillStyle=ink;ctx.globalAlpha=.8;names.forEach((s,i)=>ctx.fillText(s,l.x0+(i+.5)*l.cell,y));ctx.restore()},
  empty(ctx,{l,slot,p,ink,LW}){const k=Math.min(slot.w,slot.h);ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.16;ctx.lineWidth=Math.max(1,k*.02);ctx.setLineDash([k*.07,k*.06]);ctx.beginPath();ctx.roundRect(slot.x+k*.08,slot.y+k*.08,slot.w-k*.16,slot.h-k*.16,k*.08);ctx.stroke();ctx.restore();if(!p.dates)return;const d=dateAt(l,slot);ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.55;ctx.textAlign='left';ctx.font=`600 ${dateSize(l,LW)*1.6}px ${SCRAP}`;ctx.fillText(String(slot.day),d.x,d.y);ctx.restore()},
  photo(ctx,tile,r,{l,slot,p,ink,LW}){const s=stickerTile(tile,tile.width*.06),k=r.w/tile.width,bw=(s.width-tile.width)/2*k,tilt=((slot.day*41)%7-3)*.018;ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.rotate(tilt);ctx.shadowColor='rgba(60,40,20,.3)';ctx.shadowBlur=r.w*.07;ctx.shadowOffsetY=r.w*.025;ctx.drawImage(s,-r.w/2-bw,-r.h/2-bw,r.w+bw*2,r.h+bw*2);ctx.shadowColor='transparent';
   if(slot.day%2===1)washi(ctx,0,-r.h/2-bw*.3,r.w*.55,r.w*.16,-tilt*3+(slot.day%2?.12:-.12),WASHI[slot.day%WASHI.length],slot.day);else if(slot.day%5===2){ctx.save();ctx.shadowColor='rgba(60,40,20,.25)';ctx.shadowBlur=r.w*.04;const x=r.w/2-r.w*.05,y=r.h/2-r.w*.05;if(slot.day%2)heart(ctx,x,y,r.w*.15,'#e26d6d');else star5(ctx,x,y,r.w*.15,'#f2c14e');ctx.restore()}ctx.restore();
   if(p.dates&&!l.landscape){const d=dateAt(l,slot);ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.8;ctx.textAlign='left';ctx.font=`600 ${dateSize(l,LW)*1.6}px ${SCRAP}`;ctx.fillText(String(slot.day),d.x,d.y);ctx.restore()}}},
 minimal:{
  title(ctx,{l,p,LW,fullTitle,ink,gridL,gridR,custom}){const land=l.landscape,big=(land?.042:.135)*LW,y=l.titleH*(land?.85:.82);ctx.save();ctx.fillStyle=ink;ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.font=`200 ${big}px ${UI}`;ctx.fillText(String(p.month).padStart(2,'0'),gridL,y);
   const small=(land?.011:.026)*LW;ctx.textAlign='right';ctx.font=`500 ${small}px ${UI}`;ctx.letterSpacing=`${small*.18}px`;ctx.fillText((custom?fullTitle:fullTitle.toUpperCase()),gridR,y-small*1.5);ctx.globalAlpha=.45;ctx.fillText(String(p.year),gridR,y);ctx.letterSpacing='0px';
   ctx.globalAlpha=.85;ctx.fillRect(gridL,y+big*.16,gridR-gridL,Math.max(1,LW*.0012));ctx.restore()},
  weekdays(ctx,{l,LW,y,ink}){const names=['M','T','W','T','F','S','S'];ctx.save();ctx.textAlign='left';ctx.font=`500 ${(l.landscape?.011:.022)*LW}px ${UI}`;ctx.fillStyle=ink;ctx.globalAlpha=.4;names.forEach((s,i)=>ctx.fillText(s,l.x0+i*l.cell+(l.cell-l.slots[0].w)/2,y));ctx.restore()},
  empty(ctx,{l,slot,p,ink,LW}){if(!p.dates)return;const d=dateAt(l,slot);ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.32;ctx.textAlign='left';ctx.font=`400 ${dateSize(l,LW)*.85}px ${UI}`;ctx.fillText(String(slot.day),d.x,d.y);ctx.restore()},
  photo(ctx,tile,r,{l,slot,p,ink,LW}){ctx.drawImage(tile,r.x,r.y,r.w,r.h);if(p.dates&&!l.landscape){const d=dateAt(l,slot);ctx.save();ctx.fillStyle=ink;ctx.globalAlpha=.75;ctx.textAlign='left';ctx.font=`500 ${dateSize(l,LW)*.85}px ${UI}`;ctx.fillText(String(slot.day),d.x,d.y);ctx.restore()}}},
};
