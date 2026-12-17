import {Capacitor} from '@capacitor/core';
// Custom app origins can lack randomUUID while secure random bytes remain available.
if(Capacitor.isNativePlatform()&&globalThis.crypto&&!crypto.randomUUID){
 Object.defineProperty(crypto,'randomUUID',{configurable:true,value:()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=[...b].map(n=>n.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`}});
}
