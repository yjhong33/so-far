// First-launch intro film, played once; closing it goes straight to the calendar (the old swipe pages are not shown).
// 1) quick full-screen photo cuts under the name, 2) the last photo shrinks into a card that flips through finished
// calendars in several themes, 3) three calendars fan out with one line and 시작하기. A tap jumps to the end; 건너뛰기 goes
// straight to the calendar. All photos are sample photos bundled with the app. Reduced motion shows the end at once.
import {tr} from './i18n.js';
import {themeSample} from './showcase.js';
import {THEME_NAMES} from './themes.js';
export const FILM_KEY='sofar.introFilm.v1';
export function hasSeenFilm(){try{return localStorage.getItem(FILM_KEY)==='done'}catch{return true}}
export function markFilmSeen(){try{localStorage.setItem(FILM_KEY,'done')}catch{}}
export function resetFilm(){try{localStorage.removeItem(FILM_KEY)}catch{}}
// one photo per beat plus the first, none repeated; the last one becomes the card
const PHOTOS=Array.from({length:10},(_,i)=>`/intro-film-${i+1}.webp`);
const THEME_RUN=['bignum','mood','checker','stamp','editorial','cover','scrap','minimal','pop','film'];
const wait=(ms,signal)=>new Promise(r=>{const t=setTimeout(r,ms);signal.addEventListener('abort',()=>{clearTimeout(t);r()},{once:true})});

// Rhythm taken from the reference: photo changes speed up (slow cross-fades, then hard cuts every 0.1 s), and each
// change can tap the phone (beat) like a drum roll; then calendars change every half second.
// measured on the reference: changes at 0.40 0.85 1.15 1.35 1.58 1.68 1.78 1.87 1.97 s, the shrink to a card until
// about 3 s, then a new calendar every 0.5 s and the fan at about 8 s.
const PHOTO_BEATS=[400,450,300,200,230,100,100,100,100];
const CARD_FIRST=500,CARD_BEAT=500;
export function mountIntroFilm({onDone=()=>{},reduced=false,beat=()=>{}}={}){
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
 async function end(){if(ended)return;ended=true;ctl.abort();root.classList.add('at-end');const fan=$('.film-fan');const ids=['bignum','mood','stamp'];await Promise.all(ids.map(id=>ready[THEME_RUN.indexOf(id)]));fan.replaceChildren(...ids.map((id,i)=>{const s=document.createElement('div');s.className=`fan-card fan-${i}`;const c=renders.get(id);if(c)s.append(copy(c));return s}));requestAnimationFrame(()=>{fan.classList.add('open');if(!reduced)beat('success')});$('.film-start').focus({preventScroll:true})}
 // the next screen is put in place first, then the film fades over it: nothing from the old intro shows through
 function close(){if(closing)return;closing=true;ctl.abort();markFilmSeen();onDone();root.classList.add('closing');setTimeout(()=>root.remove(),reduced?0:380)}
 root.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(b){e.stopPropagation();close();return}if(!ended)end()});
 root.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 addEventListener('resize',placeCard,{signal});
 if(reduced){placeCard();end();return {close}}
 (async()=>{
  const imgs=[...root.querySelectorAll('.film-photos img')];// decode every photo first: the fast cuts last 0.1 s and must not show a blank frame
  await Promise.race([Promise.all(imgs.map(i=>i.decode().catch(()=>{}))),wait(1500,signal)]);
  root.classList.add('play');
  // 1) photo cuts
  // the sequence ends on the last photo, which then becomes the card
  const order=PHOTO_BEATS.map((_,k)=>Math.min(imgs.length-1,k+1));let shown=0;
  for(let k=0;k<PHOTO_BEATS.length&&!signal.aborted;k++){await wait(PHOTO_BEATS[k],signal);if(signal.aborted)return;const next=order[k];root.style.setProperty('--fade','0s');imgs[shown].classList.remove('on');imgs[next].classList.add('on');shown=next;beat(PHOTO_BEATS[k]>=200?'light':'tick')}
  await wait(600,signal);if(signal.aborted)return;
  // 2) the last photo shrinks into the card
  root.classList.add('to-card');placeCard();const last=imgs[shown],r=cardRect();beat('medium');
  last.animate([{left:'0px',top:'0px',width:innerWidth+'px',height:innerHeight+'px',borderRadius:'0px'},{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:'14px'}],{duration:760,easing:'cubic-bezier(.65,0,.25,1)',fill:'forwards'});
  await wait(1000,signal);if(signal.aborted)return;
  root.classList.add('cards');
  // 3) finished calendars, one after another
  let first=true;for(const id of THEME_RUN){if(signal.aborted)return;const c=renders.get(id)||await Promise.race([ready[THEME_RUN.indexOf(id)],wait(600,signal)]);if(!c)continue;const page=document.createElement('div');page.className='film-page';page.append(copy(c));inner.append(page);while(inner.children.length>2)inner.firstElementChild.remove();themeName.textContent=THEME_NAMES[id];themeName.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});page.animate([{transform:'translateY(-14%) rotate(-3deg)',opacity:0},{transform:'translateY(2%) rotate(.6deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});beat(first?'medium':'light');await wait(first?CARD_FIRST:CARD_BEAT,signal);first=false}
  if(!signal.aborted)end()
 })();
 return {close}
}
