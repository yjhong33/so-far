import test from 'node:test';import assert from 'node:assert/strict';import {deflateSync,crc32} from 'node:zlib';
import {readCaptureDate,captureDateFromTags,dateKeyFrom} from '../src/metadata.js';

// iPhone screenshots keep their date only in XMP (photoshop:DateCreated), not in EXIF DateTimeOriginal.
function chunk(type,data){const out=Buffer.alloc(12+data.length);out.writeUInt32BE(data.length,0);out.write(type,4,'latin1');data.copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type,'latin1'),data]))>>>0,8+data.length);return out}
function xmpPng(fields){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1,0);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=6;
 const xmp=`<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:exif="http://ns.adobe.com/exif/1.0/">${fields}<exif:UserComment><rdf:Alt><rdf:li xml:lang="x-default">Screenshot</rdf:li></rdf:Alt></exif:UserComment></rdf:Description></rdf:RDF></x:xmpmeta>`;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('iTXt',Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0\0\0\0','latin1'),Buffer.from(xmp)])),chunk('IDAT',deflateSync(Buffer.from([0,255,0,0,255]))),chunk('IEND',Buffer.alloc(0))])}
// JPEG whose EXIF has only DateTimeDigitized (0x9004) and, optionally, DateTimeOriginal (0x9003).
function exifJpeg(tags){const entries=Object.entries(tags),data=entries.map(([,v])=>Buffer.from(v+'\0','latin1'));const exifAt=26,dataAt=exifAt+2+entries.length*12+4;
 const head=Buffer.alloc(26);head.write('MM',0,'latin1');head.writeUInt16BE(42,2);head.writeUInt32BE(8,4);head.writeUInt16BE(1,8);head.writeUInt16BE(0x8769,10);head.writeUInt16BE(4,12);head.writeUInt32BE(1,14);head.writeUInt32BE(exifAt,18);head.writeUInt32BE(0,22);
 const ifd=Buffer.alloc(2+entries.length*12+4);ifd.writeUInt16BE(entries.length,0);let off=dataAt;entries.forEach(([tag],i)=>{const o=2+i*12;ifd.writeUInt16BE(Number(tag),o);ifd.writeUInt16BE(2,o+2);ifd.writeUInt32BE(data[i].length,o+4);ifd.writeUInt32BE(off,o+8);off+=data[i].length});
 const app1=Buffer.concat([Buffer.from('Exif\0\0','latin1'),head,ifd,...data]);const len=Buffer.alloc(2);len.writeUInt16BE(app1.length+2);
 return Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe1]),len,app1,Buffer.from([0xff,0xd9])])}

test('an iPhone screenshot (XMP DateCreated only) gets its date',async()=>{assert.equal(await readCaptureDate(xmpPng('<photoshop:DateCreated>2024-09-03T23:41:07</photoshop:DateCreated>')),'2024-09-03')});
test('XMP CreateDate with a time zone keeps the written calendar date',async()=>{assert.equal(await readCaptureDate(xmpPng('<xmp:CreateDate>2025-12-31T23:59:00+09:00</xmp:CreateDate>')),'2025-12-31')});
test('EXIF DateTimeDigitized is used when DateTimeOriginal is missing',async()=>{assert.equal(await readCaptureDate(exifJpeg({0x9004:'2023:05:21 14:02:11'})),'2023-05-21')});
test('DateTimeOriginal wins over the digitised date',async()=>{assert.equal(await readCaptureDate(exifJpeg({0x9003:'2022:01:02 08:00:00',0x9004:'2023:05:21 14:02:11'})),'2022-01-02')});
test('tag order and impossible values',()=>{assert.equal(captureDateFromTags({DateCreated:'2024-01-05',DateTimeOriginal:'2023:07:08 10:00:00'}),'2023-07-08');assert.equal(captureDateFromTags({DateTimeOriginal:'0000:00:00 00:00:00',DateCreated:'2024-01-05'}),'2024-01-05');assert.equal(captureDateFromTags({DateCreated:'2024-02-30'}),null);assert.equal(captureDateFromTags({ModifyDate:'2024:03:01 10:00:00'}),null);assert.equal(dateKeyFrom('2024-06-07'),'2024-06-07');assert.equal(dateKeyFrom(undefined),null)});
