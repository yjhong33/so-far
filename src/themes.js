import {monthlyBackground,monthlyDim} from './backgrounds.js';
// A theme is the calendar's whole design (paper, type, how photos sit). Choosing one also sets the look that suits it
// (background, text color, brightness); the 배경 button can still change the background afterwards.
// Stored as the optional project/month-look field `theme`. Projects and backups without it, or with an unknown id, are 'basic'.
export const THEMES=['basic','note'];
export const THEME_NAMES={basic:'기본',note:'모눈 노트'};
export const NOTE_PAPER='#f5f2ea',NOTE_INK='#1f3550';
export function themeOf(p){return p?.theme==='note'?'note':'basic'}
/** Sets the theme and the look that goes with it on a project or month-look draft. */
export function applyTheme(p,id){if(id==='note')Object.assign(p,{theme:'note',defaultBackground:'plain',background:null,backgroundCrop:null,plainColor:NOTE_PAPER,textColor:NOTE_INK,dim:0});
 else{Object.assign(p,{defaultBackground:monthlyBackground(p.month),background:null,backgroundCrop:null,plainColor:null,textColor:null,dim:monthlyDim(p.month)});delete p.theme}
 return p}
