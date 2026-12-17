// Runs only on the ephemeral macOS release runner. Never commit signing material.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),xcode=require('xcode');
const env=process.env,root=path.join(env.RUNNER_TEMP,'lookback-signing'),keychain=path.join(root,'release.keychain-db');
const run=(cmd,args)=>{try{return cp.execFileSync(cmd,args,{stdio:['ignore','pipe','pipe']})}catch(error){throw Error(cmd+' failed (exit '+error.status+'). Signing command arguments are omitted to protect credentials.')}};
const profilePaths=()=>{if(!fs.existsSync(path.join(root,'profile-uuid')))return[];const uuid=fs.readFileSync(path.join(root,'profile-uuid'),'utf8');return ['Library/MobileDevice/Provisioning Profiles','Library/Developer/Xcode/UserData/Provisioning Profiles'].map(p=>path.join(env.HOME,p,uuid+'.mobileprovision'))};
if(process.argv[2]==='cleanup'){
 if(fs.existsSync(path.join(root,'keychains.json'))){const previous=JSON.parse(fs.readFileSync(path.join(root,'keychains.json')));try{run('security',['list-keychains','-d','user','-s',...previous])}catch{}}
 try{run('security',['delete-keychain',keychain])}catch{}
 for(const file of profilePaths())fs.rmSync(file,{force:true});fs.rmSync(root,{recursive:true,force:true});process.exit(0);
}
for(const name of ['IOS_DISTRIBUTION_P12_BASE64','IOS_DISTRIBUTION_P12_PASSWORD','IOS_APP_STORE_PROFILE_BASE64','APPLE_TEAM_ID'])if(!env[name])throw Error('Missing release secret: '+name);
if(!/^[A-Z0-9]{10}$/.test(env.APPLE_TEAM_ID))throw Error('Invalid Apple team ID');
if(!/^\d{1,8}$/.test(env.LOOKBACK_BUILD_NUMBER||''))throw Error('Build number must be a positive integer of at most 8 digits');
if(Number(env.LOOKBACK_BUILD_NUMBER)<1)throw Error('Build number must be positive');
fs.mkdirSync(root,{recursive:true,mode:0o700});
const write=(name,data)=>{const p=path.join(root,name);fs.writeFileSync(p,data,{mode:0o600});return p};
const p12=write('distribution.p12',Buffer.from(env.IOS_DISTRIBUTION_P12_BASE64,'base64')),profile=write('profile.mobileprovision',Buffer.from(env.IOS_APP_STORE_PROFILE_BASE64,'base64'));
const plist=write('profile.plist',run('security',['cms','-D','-i',profile])),bundle=JSON.parse(fs.readFileSync('capacitor.config.json')).appId;
const validation=String(run('python3',['-c',`import plistlib,sys,datetime,json
p=plistlib.load(open(sys.argv[1],'rb')); team,bundle=sys.argv[2:]
assert team in p.get('TeamIdentifier',[]), 'Profile team mismatch'
assert p['Entitlements']['application-identifier'].endswith('.'+bundle), 'Profile bundle mismatch'
assert not p['Entitlements'].get('get-task-allow',False), 'Development profile is not an App Store profile'
assert not p.get('ProvisionedDevices') and not p.get('ProvisionsAllDevices',False), 'Use an App Store distribution profile'
assert p['ExpirationDate'] > datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None), 'Profile expired'
print(json.dumps({'uuid':p['UUID']}))`,plist,env.APPLE_TEAM_ID,bundle]));
const uuid=JSON.parse(validation).uuid;if(!/^[A-Fa-f0-9-]{36}$/.test(uuid))throw Error('Invalid profile UUID');write('profile-uuid',uuid);
const previous=String(run('security',['list-keychains','-d','user'])).split('\n').map(x=>x.trim().replace(/^"|"$/g,'')).filter(Boolean);write('keychains.json',JSON.stringify(previous));
const password=require('node:crypto').randomBytes(32).toString('hex');
run('security',['create-keychain','-p',password,keychain]);run('security',['set-keychain-settings','-lut','21600',keychain]);run('security',['unlock-keychain','-p',password,keychain]);run('security',['list-keychains','-d','user','-s',keychain,...previous]);
run('security',['import',p12,'-P',env.IOS_DISTRIBUTION_P12_PASSWORD,'-k',keychain,'-T','/usr/bin/codesign','-T','/usr/bin/security']);run('security',['set-key-partition-list','-S','apple-tool:,apple:,codesign:','-s','-k',password,keychain]);
for(const p of profilePaths()){fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(profile,p)}
const file='ios/App/App.xcodeproj/project.pbxproj',project=xcode.project(file);project.parseSync();const target=project.getFirstTarget().firstTarget,objects=project.hash.project.objects;
for(const c of objects.XCConfigurationList[target.buildConfigurationList].buildConfigurations){Object.assign(objects.XCBuildConfiguration[c.value].buildSettings,{DEVELOPMENT_TEAM:env.APPLE_TEAM_ID,CODE_SIGN_STYLE:'Manual',CODE_SIGN_IDENTITY:'"Apple Distribution"',PROVISIONING_PROFILE_SPECIFIER:'"'+uuid+'"',CURRENT_PROJECT_VERSION:env.LOOKBACK_BUILD_NUMBER})}fs.writeFileSync(file,project.writeSync());
run('python3',['-c',`import plistlib,sys
plistlib.dump({'method':'app-store-connect','signingStyle':'manual','teamID':sys.argv[2],'signingCertificate':'Apple Distribution','provisioningProfiles':{sys.argv[3]:sys.argv[4]},'manageAppVersionAndBuildNumber':False,'uploadSymbols':True},open(sys.argv[1],'wb'))`,path.join(root,'ExportOptions.plist'),env.APPLE_TEAM_ID,bundle,uuid]);
console.log('Temporary signing configuration prepared for Lookback.');
