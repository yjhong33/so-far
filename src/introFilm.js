// First-launch intro film, played once before the three swipe pages of the intro.
// 1) quick full-screen photo cuts under the name, 2) the last photo shrinks into a card that flips through finished
// calendars in several themes, 3) three calendars fan out with one line and 시작하기. A tap jumps to the end; 건너뛰기 goes
// straight to the swipe pages. All photos are sample photos bundled with the app. Reduced motion shows the end at once.
import {tr} from './i18n.js';
import {themeSample} from './showcase.js';
import {THEME_NAMES} from './themes.js';
export const FILM_KEY='sofar.introFilm.v1';
export function hasSeenFilm(){try{return localStorage.getItem(FILM_KEY)==='done'}catch{return true}}
export function markFilmSeen(){try{localStorage.setItem(FILM_KEY,'done')}catch{}}
const PHOTOS=Array.from({length:7},(_,i)=>`/intro-film-${i+1}.webp`);
const THEME_RUN=['scrap','pop','minimal','doodle','instant','note','basic'];
const wait=(ms,signal)=>new Promise(r=>{const t=setTimeout(r,ms);signal.addEventListener('abort',()=>{clearTimeout(t);r()},{once:true})});

export function mountIntroFilm({onDone=()=>{},reduced=false}={}){
 const root=document.createElement('div');root.className='intro-film';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',tr('Lookback 소개'));
 root.innerHTML=`<div class="film-photos">${PHOTOS.map((src,i)=>`<img src="${src}" alt="" ${i?'':'class="on"'} decoding="async">`).join('')}</div>
 <div class="film-title"><b class="brand">Lookback</b><span>${tr('하루 한 장, 돌아보는 한 달')}</span></div>
 <div class="film-card" aria-hidden="true"><div class="film-card-inner"></div></div>
 <div class="film-caption" aria-hidden="true"><small>${tr('카메라롤 사진으로')}</small><strong>${tr('나만의 한 달 달력')}</strong><em class="film-theme"></em></div>
 <div class="film-end"><div class="film-fan" aria-hidden="true"></div><h1>${tr('이번 달을 한 장에\n담아 볼까요?').replace('\n','<br>')}</h1><p>${tr('하루 한 장 고르면 달력이 완성돼요.')}</p><button class="primary film-start" data-film="start">${tr('시작하기')}</button><small class="example-label">${tr('예시')}</small></div>
 <button class="film-skip text-button" data-film="skip">${tr('건너뛰기')}</button>`;
 document.body.append(root);
 const ctl=new AbortController(),signal=ctl.signal,$=s=>root.querySelector(s),card=$('.film-card'),inner=$('.film-card-inner'),themeName=$('.film-theme');
 const renders=new Map();let ended=false,closing=false;
 const ready=THEME_RUN.map(id=>themeSample(id,12,Math.min(320,innerWidth*.64),'9:16').then(c=>{renders.set(id,c);return c}).catch(()=>null));
 const copy=c=>{const d=document.createElement('canvas');d.width=c.width;d.height=c.height;d.getContext('2d').drawImage(c,0,0);return d};
 function cardRect(){const w=Math.min(300,innerWidth*.62),h=w*16/9,top=Math.max(56,innerHeight*.12);return {left:(innerWidth-w)/2,top,width:w,height:h}}
 function placeCard(){const r=cardRect();Object.assign(card.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});$('.film-caption').style.top=r.top+r.height+28+'px'}
 async function end(){if(ended)return;ended=true;ctl.abort();root.classList.add('at-end');const fan=$('.film-fan');const ids=['scrap','pop','doodle'];await Promise.all(ready.slice(0,3));fan.replaceChildren(...ids.map((id,i)=>{const s=document.createElement('div');s.className=`fan-card fan-${i}`;const c=renders.get(id);if(c)s.append(copy(c));return s}));requestAnimationFrame(()=>fan.classList.add('open'));$('.film-start').focus({preventScroll:true})}
 function close(){if(closing)return;closing=true;ctl.abort();markFilmSeen();root.classList.add('closing');setTimeout(()=>{root.remove();onDone()},reduced?0:380)}
 root.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(b){e.stopPropagation();close();return}if(!ended)end()});
 root.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 addEventListener('resize',placeCard,{signal});
 if(reduced){placeCard();end();return {close}}
 (async()=>{
  const imgs=[...root.querySelectorAll('.film-photos img')];await Promise.all(imgs.slice(0,2).map(i=>i.decode().catch(()=>{})));
  root.classList.add('play');
  // 1) photo cuts
  for(let i=1;i<imgs.length&&!signal.aborted;i++){await wait(i===1?700:420,signal);imgs[i-1].classList.remove('on');imgs[i].classList.add('on')}
  await wait(520,signal);if(signal.aborted)return;
  // 2) the last photo shrinks into the card
  root.classList.add('to-card');placeCard();const last=imgs[imgs.length-1],r=cardRect();
  last.animate([{left:'0px',top:'0px',width:innerWidth+'px',height:innerHeight+'px',borderRadius:'0px'},{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:'14px'}],{duration:720,easing:'cubic-bezier(.65,0,.25,1)',fill:'forwards'});
  await wait(760,signal);if(signal.aborted)return;
  root.classList.add('cards');
  // 3) finished calendars, one after another
  for(const id of THEME_RUN){if(signal.aborted)return;const c=renders.get(id)||await Promise.race([ready[THEME_RUN.indexOf(id)],wait(600,signal)]);if(!c)continue;const page=document.createElement('div');page.className='film-page';page.append(copy(c));inner.append(page);while(inner.children.length>2)inner.firstElementChild.remove();themeName.textContent=THEME_NAMES[id];themeName.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});page.animate([{transform:'translateY(-14%) rotate(-3deg)',opacity:0},{transform:'translateY(2%) rotate(.6deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});await wait(980,signal)}
  if(!signal.aborted)end()
 })();
 return {close}
}
