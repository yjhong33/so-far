import {tr,isKo,LANG,LOCALE} from './i18n.js';// Pure helpers for the native day-by-day photo picker (iPhone app only).
// Photos come from the LookbackPhotos plugin: {id, day, time, favorite, screenshot}.

/** Groups a month's photos by day. Within a day: favorites first, screenshots last, then by time. */
export function groupByDay(photos){
 const days=new Map();
 for(const photo of photos||[]){const day=Number(photo.day);if(!Number.isInteger(day)||day<1||day>31||!photo.id)continue;if(!days.has(day))days.set(day,[]);days.get(day).push(photo)}
 for(const list of days.values())list.sort((a,b)=>(Number(!!b.favorite)-Number(!!a.favorite))||(Number(!!a.screenshot)-Number(!!b.screenshot))||((a.time||0)-(b.time||0)));
 return days;
}

/** The day to show after `from`: the next day that has photos and is neither chosen nor skipped, wrapping once. */
export function nextOpenDay(days,chosen,skipped,from,total){
 const open=d=>days.get(d)?.length&&!chosen.has(d)&&!skipped.has(d);
 for(let d=from+1;d<=total;d++)if(open(d))return d;
 for(let d=1;d<from;d++)if(open(d))return d;
 return null;
}

/** Where the picker opens: the requested day if it has photos, else the first day with photos. */
export function startDay(days,total,requested){
 if(requested&&days.get(requested)?.length)return requested;
 for(let d=1;d<=total;d++)if(days.get(d)?.length)return d;
 return null;
}

export function dayKey(year,month,day){return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`}

export const WEEKDAYS=isKo?['일','월','화','수','목','금','토']:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export function weekday(year,month,day){return WEEKDAYS[new Date(year,month-1,day).getDay()]}
