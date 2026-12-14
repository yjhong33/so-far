export const RATIO_KEY='sofar.exportRatio.v1';
export const exportRatios=[['9:16','세로'],['4:5','피드'],['1:1','정사각'],['3:2','가로']];
export function savedRatio(){try{const value=localStorage.getItem(RATIO_KEY);return exportRatios.some(([r])=>r===value)?value:'9:16'}catch{return '9:16'}}
export function rememberRatio(value){if(!exportRatios.some(([r])=>r===value))return;try{localStorage.setItem(RATIO_KEY,value)}catch{}}
export function monthIndex(year,month){return year*12+month-1}
export function indexedMonth(index){return {year:Math.floor(index/12),month:index%12+1}}
export function monthKey(year,month){return `${year}-${String(month).padStart(2,'0')}`}
export const shapeNames={stamp:'사각 우표',cstamp:'원형 우표',round:'라운드',square:'사각',circle:'원형'};
