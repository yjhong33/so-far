// iOS haptics through @capacitor/haptics in the iPhone app; silent on the web. Calls are recorded for tests.
import {Capacitor} from '@capacitor/core';
import {Haptics,ImpactStyle,NotificationType} from '@capacitor/haptics';
const native=()=>{try{return Capacitor.isNativePlatform()}catch{return false}};
let selecting=false;
function run(kind,call){try{(window.__sofarHaptics??=[]).push(kind);if(window.__sofarHaptics.length>50)window.__sofarHaptics.shift()}catch{}if(native())call().catch(()=>{})}
export const haptic={
 select:()=>run('select',async()=>{if(!selecting){selecting=true;await Haptics.selectionStart()}await Haptics.selectionChanged()}),
 light:()=>run('light',()=>Haptics.impact({style:ImpactStyle.Light})),
 medium:()=>run('medium',()=>Haptics.impact({style:ImpactStyle.Medium})),
 success:()=>run('success',()=>Haptics.notification({type:NotificationType.Success})),
 warning:()=>run('warning',()=>Haptics.notification({type:NotificationType.Warning}))};
