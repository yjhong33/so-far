import {Capacitor} from '@capacitor/core';
import {nativePhotos,blobToBase64} from './nativePhotos.js';
import {imageFormats,geometry,videoTiming,PHOTO_INTERVAL,PHOTO_TRANSITION} from './core.js';
import {createExportSession,canvasBlob} from './render.js';
const nativeFiles=new WeakMap();let capabilities=null;
export async function nativeMovieAvailable(){const api=nativePhotos();if(!api)return false;if(!capabilities)capabilities=Promise.resolve().then(()=>api.movieCapabilities()).then(c=>c?.nativeVideo===true).catch(()=>false);return capabilities}
export function nativeMovieFile(blob){return nativeFiles.get(blob)||null}
const abort=()=>new DOMException('영상 만들기를 취소했어요.','AbortError');
export async function encodeNativeMovie(p,{progress=()=>{},cancelled=()=>false}={}){
 const api=nativePhotos(),[width,height]=imageFormats[p.ratio],timing=videoTiming(p),effect=['one','fade','all'].includes(p.motion)?p.motion:'one',layout=geometry(p,width,height),days=Object.keys(p.placements).map(Number).sort((a,b)=>a-b),{token}=await api.movieBegin();
 let listener=null,timer=null,session=null,completed=false;
 const check=()=>{if(cancelled())throw abort()};
 try{
  listener=await api.addListener('movieProgress',e=>{if(e.token===token)progress(.2+.8*e.progress)});
  timer=setInterval(()=>{if(cancelled())api.movieCancel({token}).catch(()=>{})},100);
  session=await createExportSession(p,{cancelled});const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  // At t=0 the real renderer draws exactly the background, typography and empty dates.
  await session.render(canvas,0);check();await api.movieLayer({token,name:'background',data:await blobToBase64(await canvasBlob(canvas))});
  const tiles=[];
  for(let i=0;i<days.length;i++){
   check();const day=days[i],slot=layout.slots.find(s=>s.day===day),tile=await session.tile(day,slot.w,slot.h),name='photo'+day;
   await api.movieLayer({token,name,data:await blobToBase64(await canvasBlob(tile))});tiles.push({name,x:width*(1-layout.scale)/2+slot.x*layout.scale,y:layout.top+slot.y*layout.scale,width:slot.w*layout.scale,height:slot.h*layout.scale,start:effect==='all'?0:i*PHOTO_INTERVAL});tile.width=tile.height=1;progress(.2*(i+1)/Math.max(1,days.length));
  }
  session.close();session=null;check();const result=await api.movieRender({token,plan:{width,height,frames:timing.frames,fps:30,transition:PHOTO_TRANSITION,completeAt:timing.end,effect,tiles}});check();
  const response=await fetch(Capacitor.convertFileSrc(result.fileUrl));if(!response.ok)throw Error('완성한 영상을 열지 못했어요.');const blob=new Blob([await response.blob()],{type:'video/mp4'});if(blob.size<1024)throw Error('영상 데이터가 비어 있어요.');nativeFiles.set(blob,{token,fileUrl:result.fileUrl,width:result.width,height:result.height,frames:result.frames});completed=true;progress(1);return blob;
 }catch(error){if(error?.code==='CANCELLED'||cancelled())throw abort();throw error}
 finally{if(timer)clearInterval(timer);await listener?.remove().catch(()=>{});session?.close();if(!completed)await api.movieDiscard({token}).catch(()=>{})}
}
