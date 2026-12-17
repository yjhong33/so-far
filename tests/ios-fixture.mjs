import {registerPlugin} from '@capacitor/core';
import {openDB,saveAssetsAndProject,getAsset} from '../src/storage.js';
import {createProject,geometry,imageFormats,videoTiming} from '../src/core.js';
import {makePhoto,renderExportImage,canvasBlob} from '../src/render.js';
import {encodeVideo} from '../src/video.js';
import {nativeMovieFile} from '../src/nativeVideo.js';
import {originalPhoto,blobToBase64} from '../src/nativePhotos.js';
import {markIntroSeen} from '../src/onboarding.js';
export const api=registerPlugin('LookbackPhotos');
export async function nativePhoto(id){const original=await api.original({id}),file=await originalPhoto(api,id);return {...original,readBytes:file.size,base64:await blobToBase64(file)}}
export async function movieSmoke(){
 await openDB();const file=new File([await(await fetch('/intro-photos.png')).blob()],'sample.png',{type:'image/png'}),asset=await makePhoto(file),p=createProject(2026,12);p.id='native-ci-sample';p.ratio='3:2';p.defaultBackground='plain';p.shape='square';p.placements=Object.fromEntries([2,5,9,12,14,17,20,23].map(day=>[day,{assetId:asset.id,crop:null}]));p.photos=Object.keys(p.placements).map(day=>({assetId:asset.id,day:Number(day),dateKey:null}));await saveAssetsAndProject([asset],p);
 const before=await blobToBase64(asset.blob),blob=await encodeVideo(p),native=nativeMovieFile(blob);if(!native)throw Error('Native movie pipeline was not used');
 const reference=await renderExportImage(p,...imageFormats[p.ratio]),referenceFile=await api.appendFile({filename:'Lookback-native-reference.png',data:await blobToBase64(await canvasBlob(reference)),reset:true}),layout=geometry(p,...imageFormats[p.ratio]),slot=layout.slots.find(s=>s.day===12);
 const probe={x:imageFormats[p.ratio][0]*(1-layout.scale)/2+slot.x*layout.scale,y:layout.top+slot.y*layout.scale,width:slot.w*layout.scale,height:slot.h*layout.scale};markIntroSeen();
 return {...native,bytes:blob.size,timing:videoTiming(p),referenceUrl:referenceFile.fileUrl,probe,sourceUnchanged:before===await blobToBase64((await getAsset(asset.id)).blob)};
}
export async function cancelSmoke(){let cancelled=true;try{await encodeVideo(createProject(2026,12),{cancelled:()=>cancelled})}catch(e){return e.name==='AbortError'}return false}
window.LookbackReleaseTest={api,nativePhoto,movieSmoke,cancelSmoke};
