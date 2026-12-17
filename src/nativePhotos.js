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

export async function originalPhoto(api,id){
 if(api.original){try{const result=await api.original({id});const response=await fetch(Capacitor.convertFileSrc(result.fileUrl));if(!response.ok)throw Error('원본 사진을 열지 못했어요.');return new File([await response.blob()],result.filename||'Lookback-photo.img',{type:result.mimeType||'application/octet-stream'})}catch(e){if(e?.code!=='UNIMPLEMENTED'&&!/not implemented/i.test(e?.message||''))throw e}}
 const {dataUrl}=await api.image({id,maxEdge:3000});return new File([await(await fetch(dataUrl)).blob()],'Lookback-photo.jpg',{type:'image/jpeg'});
}
