import {tr,isKo,LANG,LOCALE} from './i18n.js';export const RATIO_KEY='sofar.exportRatio.v2';
export const exportRatios=[['3:2',tr('가로')],['9:16',tr('세로')],['4:5',tr('피드')],['1:1',tr('정사각')]];
export function savedRatio(){try{const value=localStorage.getItem(RATIO_KEY);return exportRatios.some(([r])=>r===value)?value:'3:2'}catch{return '3:2'}}
export function rememberRatio(value){if(!exportRatios.some(([r])=>r===value))return;try{localStorage.setItem(RATIO_KEY,value)}catch{}}
export function monthIndex(year,month){return year*12+month-1}
export function indexedMonth(index){return {year:Math.floor(index/12),month:index%12+1}}
export function monthKey(year,month){return `${year}-${String(month).padStart(2,'0')}`}
export const shapeNames={stamp:tr('사각 우표'),cstamp:tr('원형 우표'),round:tr('라운드'),square:tr('사각'),circle:tr('원형'),print:tr('즉석 사진')};
