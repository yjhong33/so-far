import test from 'node:test';import assert from 'node:assert/strict';
import {cleanDecor,isImageSrc,IMAGE_SRC_MAX,decorBox} from '../src/decor.js';
import {alphaBox} from '../src/pasteSticker.js';
const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
const base={x:.5,y:.5,size:.3,rot:0};
test('pasted image stickers keep only safe inline images with a sane shape',()=>{
 const out=cleanDecor([{...base,id:'a',kind:'image',src,ar:1.5},{...base,kind:'image',src:'https://example.com/a.png',ar:1},{...base,kind:'image',src:'data:text/html;base64,PGI+',ar:1},{...base,kind:'image',src,ar:0},{...base,kind:'image',src,ar:50},{...base,kind:'image',src:'data:image/png;base64,'+'A'.repeat(IMAGE_SRC_MAX),ar:1},{...base,kind:'image',src:src+'"><script>',ar:1}]);
 assert.equal(out.length,1);assert.deepEqual(out[0],{id:'a',...base,kind:'image',src,ar:1.5});
 assert.equal(isImageSrc('data:image/svg+xml;base64,PHN2Zz4='),false,'no SVG (could carry script)');
 assert.deepEqual(decorBox(out[0],1000),{w:300,h:450});
});
test('old projects and other decor are unchanged',()=>{assert.deepEqual(cleanDecor(undefined),[]);assert.equal(cleanDecor([{...base,kind:'sticker',sticker:'heart'}])[0].kind,'sticker')});
test('alphaBox finds the visible pixels',()=>{const width=6,height=4,data=new Uint8ClampedArray(width*height*4);const on=(x,y)=>data[(y*width+x)*4+3]=255;on(2,1);on(4,2);assert.deepEqual(alphaBox({data,width,height}),{x:2,y:1,w:3,h:2});assert.equal(alphaBox({data:new Uint8ClampedArray(16),width:2,height:2}),null)});
