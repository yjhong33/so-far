import {rmSync,readFileSync} from 'node:fs';
// Generated prototypes and debug fixtures are not part of the App Store app.
rmSync('ios/App/App/public/design-review',{recursive:true,force:true});
rmSync('ios/App/App/public/native-review.js',{force:true});
const config=JSON.parse(readFileSync('capacitor.config.json','utf8'));
if(config.server?.url)throw Error('Release app must load bundled assets, not a remote website');
if(config.appName!=='Lookback')throw Error('App display name must be Lookback');
for(const path of ['privacy.html','support.html'])if(!readFileSync('ios/App/App/public/'+path,'utf8').includes('yongju5138@gmail.com'))throw Error('Missing release support contact');
console.log('Lookback native assets prepared; prototypes excluded');
