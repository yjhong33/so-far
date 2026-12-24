import {monthlyBackground,monthlyDim} from './backgrounds.js';
// A theme is the calendar's whole design (paper, type, how photos sit). Choosing one also sets the look that suits it
// (background, text color, brightness); the 배경 button can still change the background afterwards
// (in 커버 the background is the cover photo; 다이어리 and 영수증 keep the photo around their paper card).
// Stored as the optional project/month-look field `theme`. Projects and backups without it, or with an unknown id, are 'basic'.
export const THEMES=['basic','bignum','mood','checker','stamp','editorial','pop','doodle','scrap','minimal','cover','diary','receipt','film','instant','note','mono','seasons','christmas'];
// Theme names are shown in English in every language (a design name, like a font name).
export const THEME_NAMES={basic:'Classic',bignum:'Big Number',mood:'Mood',checker:'Checker',stamp:'Stamp',editorial:'Editorial',pop:'Pop',doodle:'Doodle',scrap:'Scrapbook',minimal:'Minimal',cover:'Cover',diary:'Journal',receipt:'Receipt',film:'Film',instant:'Instant',note:'Notebook',mono:'Mono',seasons:'Seasons',christmas:'Christmas'};
export const NOTE_PAPER='#f5f2ea',NOTE_INK='#1f3550';
export const COVER_PAPER='#f7f5f0';
export const FILM_ACCENT='#ff8a3d';
// 크리스마스 (with a snowman): cranberry paper, cream ink, gold accents; 「MERRY CHRISTMAS」 only in December.
export const XMAS={paper:'#7d1b26',ink:'#fbf3e4',gold:'#e5b95c'};
// 계절: one palette per season so every month gets its own (12–2 winter, 3–5 spring, 6–8 summer, 9–11 autumn).
export const SEASONS={winter:{paper:'#1f3b33',ink:'#f6f1e7',accent:'#d9b45a',motif:'snow'},spring:{paper:'#f6e7e4',ink:'#6b3b44',accent:'#e9a3b0',motif:'petal'},summer:{paper:'#e4f0f1',ink:'#1d4f5c',accent:'#f2c14e',motif:'sun'},autumn:{paper:'#f1e4d0',ink:'#5a3a1e',accent:'#c8642f',motif:'leaf'}};
export function seasonOf(month){return month===12||month<=2?'winter':month<=5?'spring':month<=8?'summer':'autumn'}
const LOOKS={
 bignum:()=>({plainColor:'#fbf6ea',textColor:'#2b2620'}),
 mood:()=>({plainColor:'#3b3a2c',textColor:'#efe9dc'}),
 checker:()=>({plainColor:'#ffffff',textColor:'#151515'}),
 stamp:()=>({plainColor:'#c3e6e8',textColor:'#183a40'}),
 editorial:()=>({plainColor:'#ffffff',textColor:'#1b1b1b'}),
 pop:()=>({plainColor:'#ffe6f0',textColor:'#22182e'}),
 doodle:()=>({plainColor:'#fffdf6',textColor:'#2b2b33'}),
 scrap:()=>({plainColor:'#f3ebdd',textColor:'#3b3029'}),
 minimal:()=>({plainColor:'#ffffff',textColor:'#141414'}),
 note:()=>({plainColor:NOTE_PAPER,textColor:NOTE_INK}),
 film:()=>({plainColor:'#141414',textColor:'#efe7da'}),
 instant:()=>({plainColor:'#c6a277',textColor:'#fffaf0'}),
 mono:()=>({plainColor:'#efede8',textColor:'#161616'}),
 seasons:p=>{const s=SEASONS[seasonOf(p.month)];return {plainColor:s.paper,textColor:s.ink}},
 christmas:()=>({plainColor:XMAS.paper,textColor:XMAS.ink}),
};
export function themeOf(p){return THEMES.includes(p?.theme)?p.theme:'basic'}
/** Sets the theme and the look that goes with it on a project or month-look draft. A photo background is kept for 기본, 커버, 다이어리 and 영수증. */
export function applyTheme(p,id){id=THEMES.includes(id)?id:'basic';const photo=p.background,crop=p.backgroundCrop;
 if(LOOKS[id])Object.assign(p,{theme:id,defaultBackground:'plain',background:null,backgroundCrop:null,dim:0},LOOKS[id](p));
 else{Object.assign(p,{defaultBackground:monthlyBackground(p.month),background:null,backgroundCrop:null,plainColor:null,dim:monthlyDim(p.month)});
  if(id==='cover')Object.assign(p,{theme:'cover',textColor:'#1c1c1c',dim:.08});else if(id==='diary'||id==='receipt')Object.assign(p,{theme:id,textColor:'#2b2723',dim:.06});else{p.textColor=null;p.theme=undefined}
  if(photo){p.background=photo;p.backgroundCrop=crop}}
 return p}
