import {readFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b},u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
const box=(name,...parts)=>{const body=Buffer.concat(parts);return Buffer.concat([u32(body.length+8),Buffer.from(name),body])};
export function tiff(date='2026:01:01 09:00:00'){
 const jpeg=readFileSync(new URL('./fixtures/jan-early.jpg',import.meta.url)),start=jpeg.indexOf(Buffer.from('Exif\0\0'))+6,size=jpeg.readUInt16BE(start-8)-8,data=Buffer.from(jpeg.subarray(start,start+size));
 data.write(date,data.indexOf('2026:01:01 09:00:00'),'ascii');return data;
}
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
const chunk=(type,data)=>{const body=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([u32(data.length),body,u32(crc32(body))])};
export function png(date='2026:03:01 00:01:00'){
 const ihdr=Buffer.concat([u32(1),u32(1),Buffer.from([8,2,0,0,0])]);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('eXIf',tiff(date)),chunk('IDAT',deflateSync(Buffer.from([0,20,80,150]))),chunk('IEND',Buffer.alloc(0))]);
}
// Minimal HEIF metadata container, without an encoded image. This tests capture
// metadata parsing only; it makes no claim about HEIC pixel decoding on Safari.
export function heicMetadata(date='2026:04:01 00:01:00'){
 const ftyp=box('ftyp',Buffer.from('heic'),u32(0),Buffer.from('mif1heic')),payload=Buffer.concat([u32(0),tiff(date)]),infe=box('infe',Buffer.from([2,0,0,0]),u16(1),u16(0),Buffer.from('Exif\0')),iinf=box('iinf',u32(0),u16(1),infe);
 const makeMeta=offset=>box('meta',u32(0),iinf,box('iloc',u32(0),Buffer.from([0x44,0]),u16(1),u16(1),u16(0),u16(1),u32(offset),u32(payload.length)));
 const meta=makeMeta(ftyp.length+makeMeta(0).length+8);return Buffer.concat([ftyp,meta,box('mdat',payload)]);
}
