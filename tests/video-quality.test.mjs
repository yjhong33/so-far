import test from 'node:test';
import assert from 'node:assert/strict';
import {videoConfig} from '../src/video.js';

test('video prefers high resolution and increases quality per pixel, with a supported HD fallback',async()=>{
 const savedEncoder=globalThis.VideoEncoder,savedFrame=globalThis.VideoFrame;
 try{
  globalThis.VideoFrame=class {};
  const tried=[];globalThis.VideoEncoder={isConfigSupported:async config=>{tried.push(config);return {supported:config.width<=1920,config}}};
  const fallback=await videoConfig('16:9');assert.deepEqual([fallback.width,fallback.height],[1920,1080]);assert.ok(tried.some(c=>c.width===3840));assert.ok(fallback.bitrate>=12_000_000);assert.equal(fallback.bitrateMode,'variable');
  globalThis.VideoEncoder={isConfigSupported:async config=>({supported:true,config})};
  const high=await videoConfig('9:16');assert.deepEqual([high.width,high.height],[2160,3840]);assert.ok(high.bitrate>fallback.bitrate);assert.equal(high.framerate,30);
  globalThis.VideoEncoder={isConfigSupported:async()=>({supported:false})};assert.equal(await videoConfig('3:2'),null);
 }finally{globalThis.VideoEncoder=savedEncoder;globalThis.VideoFrame=savedFrame}
});
