import {build} from 'esbuild';import {copyFileSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
mkdirSync('dist',{recursive:true});await build({entryPoints:['src/app.js'],outfile:'dist/app.js',bundle:true,minify:true,format:'esm',target:['safari17','chrome110'],legalComments:'eof'});for(const name of ['display-font.woff','ui-font.woff2','DISPLAY-FONT-LICENSE.txt','UI-FONT-LICENSE.txt','icon-192.png','icon-512.png','default-coast.png','intro-photos.png','intro-photos.jpg','intro-bg.webp',...Array.from({length:12},(_,i)=>`month-${String(i+1).padStart(2,'0')}.webp`)])copyFileSync('src/assets/'+name,'dist/'+name);for(const file of ['index.html','app.css','sw.js'])copyFileSync('src/'+file,'dist/'+file);writeFileSync('dist/manifest.webmanifest',JSON.stringify({id:'/',name:'Lookback',short_name:'Lookback',description:'사진으로 남기는 나만의 월간 기록',lang:'ko',start_url:'/',scope:'/',display:'standalone',background_color:'#151719',theme_color:'#151719',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]},null,2));copyFileSync('node_modules/mp4-muxer/LICENSE','dist/MP4-MUXER-LICENSE.txt');console.log('PWA build complete');

copyFileSync('node_modules/exifr/LICENSE','dist/EXIFR-LICENSE.txt');
// Public privacy policy page (App Store "privacy policy URL"), rendered from the same text as the in-app page.
const {privacyHTML,supportHTML}=await import('./src/legal.js');writeFileSync('dist/privacy.html',privacyHTML());writeFileSync('dist/support.html',supportHTML());

// Design-review route is a separate sample-data prototype, not PhotoKit access.
const {cpSync}=await import('node:fs');cpSync('src/design-review','dist/design-review',{recursive:true});
await build({entryPoints:['src/design-review/app.js'],outfile:'dist/design-review/app.js',bundle:true,minify:true,format:'esm',target:['safari17','chrome110']});
