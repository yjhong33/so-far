import {tr,isKo,LANG,LOCALE} from './i18n.js';import {icon} from './icons.js';
// Page genuinely overflowing content; leave naturally sized dialogs untouched.
export function mountScreenPages(root){
 const disposers=[];
 for(const container of root.querySelectorAll('.scroll:not(.collection-screen),.sheet-content')){
  if(container.closest('.sheet-crop,.sheet-theme,.sheet-background,.sheet-photo-viewer,.sheet-save-settings,.sheet-save-result,.sheet-share-ready'))continue;
  const nodes=[...container.children];if(!nodes.length)continue;
  let body=null,nav=null,pages=[nodes],index=0;
  const paint=()=>{nodes.forEach(n=>n.hidden=!pages[index]?.includes(n));nav.hidden=pages.length<=1;nav.querySelector('span').textContent=`${index+1} / ${pages.length}`;nav.firstElementChild.disabled=index===0;nav.lastElementChild.disabled=index===pages.length-1};
  const fit=()=>{
   if(!container.isConnected)return;
   if(!body){
    if(container.scrollHeight<=container.clientHeight+1)return;
    body=document.createElement('div');body.className='screen-page-body';body.append(...nodes);container.append(body);
    nav=document.createElement('nav');nav.className='screen-pages';nav.setAttribute('aria-label',tr('화면 페이지'));nav.hidden=true;nav.innerHTML=`<button type="button" data-screen-turn="-1" aria-label="${tr('이전 화면')}">${icon('back')}</button><span aria-live="polite"></span><button type="button" data-screen-turn="1" aria-label="${tr('다음 화면')}">${icon('next')}</button>`;container.append(nav);
    nav.onclick=e=>{const b=e.target.closest('[data-screen-turn]');if(!b)return;e.preventDefault();index=Math.max(0,Math.min(pages.length-1,index+Number(b.dataset.screenTurn)));paint()};
   }
   nodes.forEach(n=>n.hidden=false);
   const style=getComputedStyle(container);
   // a sheet sizes itself to its content, so measure the room it could grow to, not its current height: sizing the pages from
   // the current height fed back into the sheet and made it slide down a few pixels on every resize
   const sheet=container.closest('.sheet'),max=sheet?parseFloat(getComputedStyle(sheet).maxHeight):NaN,room=max>0?container.clientHeight+Math.max(0,max-sheet.offsetHeight):container.clientHeight;
   const height=Math.floor(room-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom));if(height<=0)return;
   // the space the page nav really takes (its height plus the flex gap above it); a guess here made content-sized sheets shrink on every resize
   const shown=nav.hidden;nav.hidden=false;const navSpace=nav.getBoundingClientRect().height+(parseFloat(style.rowGap)||0);nav.hidden=shown;
   const sizes=nodes.map(n=>{const s=getComputedStyle(n);return n.getBoundingClientRect().height+parseFloat(s.marginTop)+parseFloat(s.marginBottom)}),total=sizes.reduce((a,b)=>a+b,0),budget=height-(total>height?navSpace:0);
   pages=[];let group=[],used=0;for(let i=0;i<nodes.length;i++){if(group.length&&used+sizes[i]>budget){pages.push(group);group=[];used=0}group.push(nodes[i]);used+=sizes[i]}if(group.length)pages.push(group);
   index=Math.min(index,pages.length-1);body.style.height=(height-(pages.length>1?navSpace:0))+'px';paint();
   const over=container.scrollHeight-container.clientHeight;if(over>0)body.style.height=Math.max(0,parseFloat(body.style.height)-over)+'px';
  };
  const observer=new ResizeObserver(fit);observer.observe(container);container.addEventListener('toggle',fit,true);document.fonts.ready.then(fit);fit();disposers.push(()=>{observer.disconnect();container.removeEventListener('toggle',fit,true)})
 }
 return()=>disposers.forEach(fn=>fn());
}
