import exifr from 'exifr';
import {dateParts} from './core.js';

// Keep the camera's local calendar date. UTC conversion can move midnight photos
// to a different day or month. Never substitute a file's modified/download date.
export async function readCaptureDate(file){
 try{
  const tags=await exifr.parse(file,{pick:['DateTimeOriginal'],reviveValues:false,translateValues:false,icc:false,iptc:false,xmp:false,jfif:false,ihdr:false,makerNote:false,userComment:false});
  const match=/^(\d{4}):(\d{2}):(\d{2})[ T]/.exec(tags?.DateTimeOriginal||'');
  if(!match)return null;
  const key=match.slice(1).join('-');return dateParts(key)?key:null;
 }catch{return null}
}
