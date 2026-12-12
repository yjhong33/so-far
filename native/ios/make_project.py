from pathlib import Path
import json
R=Path(__file__).resolve().parent;name='SoFar'
sources=sorted((R/name).glob('*.swift'))
keys=['project','main','sourcegroup','products','target','app','sourcephase','frameworkphase','resourcephase','projectconfigs','targetconfigs','pdebug','prelease','tdebug','trelease','privacyfile','privacybuild']
for i in range(len(sources)):keys.extend([f'file{i}',f'build{i}'])
ids={key:f'{i+1:024X}' for i,key in enumerate(keys)}
def ref(key):return ids[key]
def q(value):return json.dumps(str(value),ensure_ascii=False)
lines=['// !$*UTF8*$!','{ archiveVersion = 1; classes = {}; objectVersion = 56; objects = {']
def obj(key,value):lines.append(ref(key)+' = { '+value+' };')
obj('project',f'isa = PBXProject; attributes = {{ LastUpgradeCheck = 1600; }}; buildConfigurationList = {ref("projectconfigs")}; compatibilityVersion = "Xcode 14.0"; developmentRegion = ko; knownRegions = (ko,en,Base); mainGroup = {ref("main")}; productRefGroup = {ref("products")}; projectDirPath = ""; projectRoot = ""; targets = ({ref("target")});')
obj('main',f'isa = PBXGroup; children = ({ref("sourcegroup")},{ref("products")}); sourceTree = "<group>";')
obj('sourcegroup','isa = PBXGroup; children = ('+','.join([ref(f'file{i}') for i in range(len(sources))]+[ref('privacyfile')])+'); path = SoFar; sourceTree = "<group>";')
obj('products',f'isa = PBXGroup; children = ({ref("app")}); name = Products; sourceTree = "<group>";')
obj('app','isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = SoFar.app; sourceTree = BUILT_PRODUCTS_DIR;')
for i,p in enumerate(sources):
 obj(f'file{i}',f'isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {q(p.name)}; sourceTree = "<group>";')
 obj(f'build{i}',f'isa = PBXBuildFile; fileRef = {ref(f"file{i}")};')
obj('privacyfile','isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>";')
obj('privacybuild',f'isa = PBXBuildFile; fileRef = {ref("privacyfile")};')
obj('target',f'isa = PBXNativeTarget; buildConfigurationList = {ref("targetconfigs")}; buildPhases = ({ref("sourcephase")},{ref("frameworkphase")},{ref("resourcephase")}); buildRules = (); dependencies = (); name = SoFar; productName = SoFar; productReference = {ref("app")}; productType = "com.apple.product-type.application";')
for key,kind,files in [('sourcephase','PBXSourcesBuildPhase',[ref(f'build{i}') for i in range(len(sources))]),('frameworkphase','PBXFrameworksBuildPhase',[]),('resourcephase','PBXResourcesBuildPhase',[ref('privacybuild')])]:obj(key,f'isa = {kind}; buildActionMask = 2147483647; files = ({",".join(files)}); runOnlyForDeploymentPostprocessing = 0;')
for key,c in [('projectconfigs',['pdebug','prelease']),('targetconfigs',['tdebug','trelease'])]:obj(key,f'isa = XCConfigurationList; buildConfigurations = ({",".join(ref(i) for i in c)}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release;')
for key in ['pdebug','prelease','tdebug','trelease']:
 config='Debug' if 'debug' in key else 'Release'
 settings={'SDKROOT':'iphoneos','IPHONEOS_DEPLOYMENT_TARGET':'17.0','SWIFT_VERSION':'5.0','CLANG_ENABLE_MODULES':'YES','SWIFT_STRICT_CONCURRENCY':'minimal','ENABLE_USER_SCRIPT_SANDBOXING':'YES'}
 if key[0]=='t':settings.update({'PRODUCT_BUNDLE_IDENTIFIER':'com.sofar.monthly.local','PRODUCT_NAME':'$(TARGET_NAME)','TARGETED_DEVICE_FAMILY':'1,2','GENERATE_INFOPLIST_FILE':'YES','INFOPLIST_KEY_CFBundleDisplayName':'So Far','INFOPLIST_KEY_NSPhotoLibraryAddUsageDescription':'완성한 월간 사진 캘린더와 영상을 사진 앱에 저장합니다.','INFOPLIST_KEY_UIApplicationSceneManifest_Generation':'YES','INFOPLIST_KEY_UILaunchScreen_Generation':'YES','CODE_SIGN_STYLE':'Automatic','MARKETING_VERSION':'0.1.0','CURRENT_PROJECT_VERSION':'1','SWIFT_OPTIMIZATION_LEVEL':'-Onone' if config=='Debug' else '-O'})
 obj(key,'isa = XCBuildConfiguration; buildSettings = { '+''.join(f'{k} = {q(v)};' for k,v in settings.items())+f' }}; name = {config};')
lines+=['}; rootObject = '+ref('project')+'; }'];project=R/'SoFar.xcodeproj';project.mkdir(exist_ok=True);(project/'project.pbxproj').write_text('\n'.join(lines))
scheme=project/'xcshareddata/xcschemes';scheme.mkdir(parents=True,exist_ok=True)
buildable=f'<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{ref("target")}" BuildableName="SoFar.app" BlueprintName="SoFar" ReferencedContainer="container:SoFar.xcodeproj"/>'
(scheme/'SoFar.xcscheme').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="1600" version="1.3"><BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries><BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">{buildable}</BuildActionEntry></BuildActionEntries></BuildAction><LaunchAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.IDEFoundation.Launcher.LLDB" launchStyle="0" useCustomWorkingDirectory="NO" ignoresPersistentStateOnLaunch="NO" debugDocumentVersioning="YES" debugServiceExtension="internal" allowLocationSimulation="YES"><BuildableProductRunnable runnableDebuggingMode="0">{buildable}</BuildableProductRunnable></LaunchAction><ProfileAction buildConfiguration="Release" shouldUseLaunchSchemeArgsEnv="YES" savedToolIdentifier="" useCustomWorkingDirectory="NO" debugDocumentVersioning="YES"/><AnalyzeAction buildConfiguration="Debug"/><ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"/></Scheme>''')
print(f'Generated SoFar.xcodeproj: {len(sources)} monthly-only Swift source files. Build NOT RUN.')
