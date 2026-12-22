// Language: Korean source text is the key; English comes from ./en.js. The device language decides
// (iOS also offers a per-app language in Settings). Settings › 언어 stores a choice in localStorage `lookback.lang`
// (no key = follow the device), which wins over the device; `?lang=en|ko` sets it too (used by checks).
import {EN} from './en.js';
const ok=v=>v==='ko'||v==='en';
function choice(){try{const q=new URLSearchParams(location.search).get('lang');if(ok(q)){localStorage.setItem('lookback.lang',q);return q}}catch{}try{const saved=localStorage.getItem('lookback.lang');if(ok(saved))return saved}catch{}return 'auto'}
/** 'auto' (follow the device), 'ko' or 'en' — what Settings › 언어 shows as chosen. */
export const LANG_CHOICE=choice();
function detect(){
 if(LANG_CHOICE!=='auto')return LANG_CHOICE;
 // iPhone app: the native shell injects the app's language (follows the iOS per-app language).
 if(ok(globalThis.__lookbackLang))return globalThis.__lookbackLang;
 const first=(navigator.languages&&navigator.languages[0])||navigator.language||'ko';return /^ko\b/i.test(first)?'ko':'en';
}
export const LANG=detect();
export const isKo=LANG==='ko';
export const LOCALE=isKo?'ko-KR':'en-US';
if(typeof document!=='undefined'){document.documentElement.lang=LANG;if(!isKo){
 // Static shell in index.html is Korean; switch it before the first render (module scripts run after parsing).
 const set=(sel,fn)=>{const e=document.querySelector(sel);if(e)fn(e)};
 set('meta[name="description"]',e=>e.content='Your month in photos: pick one photo a day and it fills a calendar on the day you took it. Edited on your device.');
 set('.startup-screen p',e=>e.textContent='Your month, in photos');set('.startup-screen small',e=>e.textContent='Loading your records…');
 set('#busy',e=>e.setAttribute('aria-label','Working'));set('#busy [data-action="cancel-operation"]',e=>e.textContent='Cancel');
}}
const missing=globalThis.__i18nMissing=new Set();
const keys=new WeakMap();
const fill=(text,values)=>text.replace(/\{(\d+)\}/g,(_,i)=>String(values[+i]));
// t('문장') or t`${n}장`: Korean as written; English from EN (string with {0}… or a function of the values).
export function tr(strings,...values){
 if(typeof strings==='string'){if(isKo||!/[가-힣]/.test(strings))return strings;const e=EN[strings];if(e==null){missing.add(strings);return strings}return typeof e==='function'?e():e}
 if(isKo){let out=strings[0];for(let i=0;i<values.length;i++)out+=String(values[i])+strings[i+1];return out}
 let key=keys.get(strings);if(!key){key=strings.reduce((a,q,i)=>a+(i?`{${i-1}}`:'')+q,'');keys.set(strings,key)}
 const e=EN[key];if(e==null){missing.add(key);let out=strings[0];for(let i=0;i<values.length;i++)out+=String(values[i])+strings[i+1];return out}
 return typeof e==='function'?e(...values):fill(e,values);
}
