import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import {formats,imageFormats,videoTiming} from './core.js';
import {createExportSession} from './render.js';
export async function videoConfig(ratio){
 if(!globalThis.VideoEncoder||!globalThis.VideoFrame)return null;
 for(const [width,height]of [imageFormats[ratio],formats[ratio]])for(const codec of ['avc1.640033','avc1.4d0033','avc1.420033','avc1.4d0028','avc1.420028']){
  try{const config={codec,width,height,bitrate:Math.min(60_000_000,Math.max(12_000_000,Math.round(width*height*30*.25))),framerate:30,avc:{format:'avc'},latencyMode:'quality',bitrateMode:'variable'};const result=await VideoEncoder.isConfigSupported(config);if(result.supported)return result.config}catch{}
 }return null;
}
export async function encodeVideo(p,{progress=()=>{},cancelled=()=>false}={}){
 const config=await videoConfig(p.ratio);if(!config)throw Error('이 브라우저에서는 MP4 저장을 지원하지 않습니다. 이미지로 저장해 주세요.');
 const session=await createExportSession(p,{cancelled}),{width,height}=config,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const target=new ArrayBufferTarget(),muxer=new Muxer({target,video:{codec:'avc',width,height},fastStart:'in-memory',firstTimestampBehavior:'offset'});let failure=null;
 const encoder=new VideoEncoder({output:(chunk,meta)=>{try{muxer.addVideoChunk(chunk,meta)}catch(e){failure=e}},error:e=>{failure=e}}),timing=videoTiming(p);let held=false;
 try{encoder.configure(config);for(let i=0;i<timing.frames;i++){
  if(cancelled())throw new DOMException('출력을 취소했습니다.','AbortError');if(failure)throw failure;
  if(!held){await session.render(canvas,i/30);if(i/30>=timing.end)held=true}
  const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/30),duration:Math.round(1e6/30)});try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
  if(encoder.encodeQueueSize>=6)await encoder.flush();progress((i+1)/timing.frames);if(i%12===0)await new Promise(r=>setTimeout(r,0));
 }await encoder.flush();if(failure)throw failure;if(cancelled())throw new DOMException('출력을 취소했습니다.','AbortError');muxer.finalize();return new Blob([target.buffer],{type:'video/mp4'});
 }finally{session.close();if(encoder.state!=='closed')encoder.close()}
}
