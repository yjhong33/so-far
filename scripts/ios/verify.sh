#!/bin/bash
set -euo pipefail
mkdir -p .build/ios
STAGE=${1:-all}
case "$STAGE" in all|build|prepare|test|archive) ;; *) echo 'Expected all, build, prepare, test or archive'; exit 2 ;; esac
if [ "$STAGE" = all ] || [ "$STAGE" = build ]; then
xcodebuild -version
SDK_MAJOR=$(xcrun --sdk iphoneos --show-sdk-version | cut -d. -f1)
if [ "$SDK_MAJOR" -lt 26 ]; then echo "iOS SDK 26 or newer is required for this release build"; exit 1; fi
node scripts/ios/test-fixture.mjs
xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath .build/ios/DerivedData CODE_SIGNING_ALLOWED=NO ONLY_ACTIVE_ARCH=YES ARCHS="$(uname -m)" build-for-testing > .build/ios/build.log 2>&1 || { grep -n -B 3 -A 6 'error:' .build/ios/build.log || true; tail -100 .build/ios/build.log; exit 1; }
xcrun simctl list devices available --json > .build/ios/devices.json
python3 - <<'PYDEVICE'
import json
from pathlib import Path
all_devices=json.loads(Path('.build/ios/devices.json').read_text())['devices']
rows=[dict(d,runtime=r) for r,ds in all_devices.items() for d in ds if 'iPhone' in d['name']]
preferred={'iPhone 16 Pro Max':4,'iPhone 17 Pro Max':3,'iPhone 16 Pro':2,'iPhone 17 Pro':1}
device=max(rows,key=lambda d:(preferred.get(d['name'],0),d['runtime']))
Path('.build/ios/simulator.json').write_text(json.dumps(device,indent=2))
print(device['name'],device['runtime'])
PYDEVICE
fi
if [ "$STAGE" = all ] || [ "$STAGE" = prepare ]; then
DEVICE=$(python3 -c "import json; print(json.load(open('.build/ios/simulator.json'))['udid'])")
xcrun simctl boot "$DEVICE" || true
xcrun simctl bootstatus "$DEVICE" -b
# Simulator signing is local ad-hoc signing; no Apple account or certificate is needed.
codesign --force --deep --sign - --timestamp=none .build/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl install "$DEVICE" .build/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl privacy "$DEVICE" grant photos app.lookback.calendar
xcrun simctl privacy "$DEVICE" grant photos-add app.lookback.calendar
xcrun simctl addmedia "$DEVICE" tests/fixtures/jan-early.jpg
xcrun simctl status_bar "$DEVICE" override --time '9:41' --batteryState charged --batteryLevel 100 --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4
fi
if [ "$STAGE" = all ] || [ "$STAGE" = test ]; then
DEVICE=$(python3 -c "import json; print(json.load(open('.build/ios/simulator.json'))['udid'])")
scripts/ios/capture.sh "$DEVICE" &
CAPTURE_PID=$!
trap 'kill "$CAPTURE_PID" 2>/dev/null || true' EXIT
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination "platform=iOS Simulator,id=$DEVICE" -derivedDataPath .build/ios/DerivedData -resultBundlePath .build/ios/Lookback.xcresult -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 180 -maximum-test-execution-time-allowance 300 CODE_SIGNING_ALLOWED=NO test-without-building > .build/ios/test.log 2>&1 || { tail -100 .build/ios/test.log; exit 1; }
kill "$CAPTURE_PID" 2>/dev/null || true
trap - EXIT
xcrun simctl launch "$DEVICE" app.lookback.calendar
xcrun simctl io "$DEVICE" screenshot .build/ios/native-startup.png
APP_DATA=$(xcrun simctl get_app_container "$DEVICE" app.lookback.calendar data)
if [ -d "$APP_DATA/Library/Caches/LookbackCI" ]; then cp -R "$APP_DATA/Library/Caches/LookbackCI" .build/ios/native-output; fi
if [ -d .build/ios/Lookback.xcresult ]; then ditto -c -k --sequesterRsrc --keepParent .build/ios/Lookback.xcresult .build/ios/Lookback-Test-Results.zip; fi
fi
if [ "$STAGE" = all ] || [ "$STAGE" = archive ]; then
# Test-only JavaScript is never included in the release archive.
python3 -c "from pathlib import Path; Path('ios/App/App/public/native-review.js').unlink(missing_ok=True)"
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination 'generic/platform=iOS' -archivePath .build/ios/Lookback.xcarchive CODE_SIGNING_ALLOWED=NO archive > .build/ios/archive.log 2>&1 || { tail -100 .build/ios/archive.log; exit 1; }

python3 - <<'PYAUDIT'
import json,plistlib,hashlib
from pathlib import Path
app=Path('.build/ios/Lookback.xcarchive/Products/Applications/App.app')
info=plistlib.loads((app/'Info.plist').read_bytes()); config=json.loads((app/'capacitor.config.json').read_text())
assert info['CFBundleDisplayName']=='Lookback' and config['appName']=='Lookback', 'Release name mismatch'
assert info['CFBundleIdentifier']=='app.lookback.calendar', 'Release bundle ID mismatch'
assert int(info['MinimumOSVersion'].split('.')[0])>=17, 'Release deployment target mismatch'
assert not config.get('server',{}).get('url'), 'Release must contain bundled app assets'
assert not list(app.rglob('native-review.js')), 'Debug fixture in release'
assert (app/'PrivacyInfo.xcprivacy').exists(), 'Privacy manifest missing'
for name in ['privacy.html','support.html']:
    assert 'yongju5138@gmail.com' in (app/'public'/name).read_text(), 'Release contact missing'
result=dict(name=info['CFBundleDisplayName'],bundle=info['CFBundleIdentifier'],version=info['CFBundleShortVersionString'],build=info['CFBundleVersion'],minimumIOS=info['MinimumOSVersion'],sdk=info.get('DTSDKName'),bundledAppSHA256=hashlib.sha256((app/'public/app.js').read_bytes()).hexdigest(),debugFixtures=False,signed=False)
Path('.build/ios/archive-audit.json').write_text(json.dumps(result,indent=2)); print('Release archive audit:',json.dumps(result))
PYAUDIT

ditto -c -k --sequesterRsrc --keepParent .build/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app .build/ios/Lookback-Simulator.zip
ditto -c -k --sequesterRsrc --keepParent .build/ios/Lookback.xcarchive .build/ios/Lookback-Unsigned-Archive.zip
if [ -d .build/ios/Lookback.xcresult ]; then ditto -c -k --sequesterRsrc --keepParent .build/ios/Lookback.xcresult .build/ios/Lookback-Test-Results.zip; fi

if find .build/ios/Lookback.xcarchive/Products/Applications -name native-review.js | grep -q .; then echo 'Debug fixture found in release archive'; exit 1; fi

fi
