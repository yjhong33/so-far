// Bridge to the iPhone app's LookbackPhotos plugin (native/lookback-photos).
// In the browser/PWA this returns null and the app keeps using the file picker.
import {Capacitor,registerPlugin} from '@capacitor/core';
let plugin=null;
export function nativePhotos(){
 if(typeof window!=='undefined'&&window.__lookbackPhotosMock)return window.__lookbackPhotosMock; // browser tests only
 if(!Capacitor.isNativePlatform()||!Capacitor.isPluginAvailable('LookbackPhotos'))return null;
 return plugin||(plugin=registerPlugin('LookbackPhotos'));
}
export function blobToBase64(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]||'');reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
