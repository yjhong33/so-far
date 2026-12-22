// The look chosen on the home screen for a month before any photo is added (background, its framing, brightness,
// the plain color and the text color that goes with it, and the theme).
// Kept per month in localStorage; a background photo itself is an asset in IndexedDB owned by `home-YYYY-M`.
// A calendar made for that month starts with this look.
const KEY='lookback.monthLook';
export const LOOK_FIELDS=['defaultBackground','background','backgroundCrop','dim','plainColor','textColor','theme'];const FIELDS=LOOK_FIELDS;
function all(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}}
export const monthLookKey=(year,month)=>`${year}-${month}`;
export const monthLookOwner=(year,month)=>`home-${year}-${month}`;
export function monthLook(year,month){const v=all()[monthLookKey(year,month)];return v&&typeof v==='object'?v:null}
export function setMonthLook(year,month,p){const map=all(),key=monthLookKey(year,month);const look=Object.fromEntries(FIELDS.map(f=>[f,p[f]??null]));map[key]=look;try{localStorage.setItem(KEY,JSON.stringify(map))}catch{}return look}
export function clearMonthLook(year,month){const map=all();delete map[monthLookKey(year,month)];try{localStorage.setItem(KEY,JSON.stringify(map))}catch{}}
/** Copies the saved look onto a fresh project for that month; returns the project. */
export function applyMonthLook(p){const look=monthLook(p.year,p.month);if(look)for(const f of FIELDS)if(look[f]!==undefined&&look[f]!==null)p[f]=structuredClone(look[f]);else if(f==='background')p.background=null;return p}
export function monthLookSignature(year,month){return JSON.stringify(monthLook(year,month)||'')}
