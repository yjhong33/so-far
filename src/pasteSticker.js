// 붙여넣기 스티커: an image the user copied becomes a free sticker on the calendar. On iPhone this is usually a subject
// lifted in the Photos app (touch and hold the subject → 복사), which arrives as a PNG with a transparent background.
// The image is trimmed to its visible pixels and scaled down so it can live inside the project (see decor.js, kind
// 'image'). It stays on the device like every other photo.
import {IMAGE_SRC_MAX} from './decor.js';

export const MAX_SIDE=640;
const fail=code=>Object.assign(new Error(code),{code});

/** Reads an image from the clipboard. Call it straight from a tap: iOS then shows its own 붙여넣기 confirmation. */
export async function readClipboardImage(){
 if(!navigator.clipboard?.read)throw fail('unsupported');
 let items;try{items=await navigator.clipboard.read()}catch{throw fail('denied')}
 for(const item of items){const type=item.types.find(t=>t==='image/png')||item.types.find(t=>t.startsWith('image/'));if(type)return item.getType(type)}
 throw fail('empty')
}

/** The image file in a paste event (⌘V, or 붙여넣기 from the text menu), if any. */
export function imageFromPasteEvent(e){for(const it of e.clipboardData?.items||[])if(it.kind==='file'&&it.type.startsWith('image/'))return it.getAsFile();return null}

async function decode(blob){
 if(typeof createImageBitmap==='function')try{return await createImageBitmap(blob)}catch{}
 const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();return img}catch{throw fail('unreadable')}finally{setTimeout(()=>URL.revokeObjectURL(url),0)}
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
/** Smallest box holding every pixel that is not (almost) fully transparent; null when nothing is visible. */
export function alphaBox({data,width,height}){let x0=width,y0=height,x1=-1,y1=-1;for(let y=0;y<height;y++){const row=y*width*4;for(let x=0;x<width;x++)if(data[row+x*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}}

/** {src (PNG data URL), ar (height / width)} for a copied image. */
export async function stickerFromBlob(blob){
 if(!blob||!String(blob.type||'image/').startsWith('image/'))throw fail('empty');
 const bmp=await decode(blob),bw=bmp.width||bmp.naturalWidth,bh=bmp.height||bmp.naturalHeight;if(!bw||!bh)throw fail('unreadable');
 const k0=Math.min(1,1024/Math.max(bw,bh)),w=Math.max(1,Math.round(bw*k0)),h=Math.max(1,Math.round(bh*k0));
 const work=canvas(w,h),ctx=work.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,w,h);bmp.close?.();
 const box=alphaBox(ctx.getImageData(0,0,w,h));if(!box)throw fail('blank');
 const ar=box.h/box.w;if(ar<.05||ar>20)throw fail('shape');
 for(let side=MAX_SIDE;side>=120;side=Math.round(side*.75)){const k=Math.min(1,side/Math.max(box.w,box.h)),ow=Math.max(1,Math.round(box.w*k)),oh=Math.max(1,Math.round(box.h*k)),out=canvas(ow,oh),o=out.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(work,box.x,box.y,box.w,box.h,0,0,ow,oh);const src=out.toDataURL('image/png');if(src.length<=IMAGE_SRC_MAX*.8)return {src,ar:oh/ow}}
 throw fail('large')
}
