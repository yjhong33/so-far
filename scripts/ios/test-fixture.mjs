import {build} from 'esbuild';
await build({entryPoints:['tests/ios-fixture.mjs'],bundle:true,format:'esm',target:'safari17',outfile:'ios/App/App/public/native-review.js'});
