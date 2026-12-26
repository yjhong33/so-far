import exifr from 'exifr';
import {dateParts} from './core.js';

// Keep the camera's local calendar date. UTC conversion can move midnight photos
// to a different day or month. Never substitute a file's modified/download date.
// Order: the camera's capture time, then the digitised time, then the XMP creation date
// (iPhone screenshots and many edited or exported images keep their date only there).
const KEYS=['DateTimeOriginal','CreateDate','DateTimeDigitized','DateCreated'];
const OPTIONS={ifd0:false,exif:true,gps:false,interop:false,ifd1:false,xmp:true,reviveValues:false,translateValues:false,translateKeys:true,icc:false,iptc:false,jfif:false,ihdr:false,makerNote:false,userComment:false,mergeOutput:true};

export function dateKeyFrom(value){
 const match=/^(\d{4})[:-](\d{2})[:-](\d{2})(?:[ T]|$)/.exec(typeof value==='string'?value.trim():'');
 if(!match)return null;
 const key=match.slice(1).join('-');return dateParts(key)?key:null;
}

export function captureDateFromTags(tags){
 for(const name of KEYS){const key=dateKeyFrom(tags?.[name]);if(key)return key}
 return null;
}

export async function readCaptureDate(file){
 try{return captureDateFromTags(await exifr.parse(file,OPTIONS))}catch{return null}
}
