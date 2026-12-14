// Display-only raster size. Export formats and stored project data never change.
export function previewResolution(cssWidth,ratio,dpr=1,zoom=1,minimum=1080){
 const [rw,rh]=ratio.split(':').map(Number),aspect=rw/rh;
 const limit=Math.min(4096,Math.floor(Math.sqrt(8_000_000*aspect)));
 const desired=Math.max(minimum,Math.ceil(cssWidth*Math.max(1,Math.min(3,dpr||1))*Math.max(1,Math.min(5,zoom))));
 const width=Math.min(Math.ceil(desired/rw)*rw,Math.floor(limit/rw)*rw);
 return {width,height:width/rw*rh};
}
