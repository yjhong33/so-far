#!/bin/bash
set -euo pipefail
mkdir -p .build/ios
xcodebuild -version
xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath .build/ios/DerivedData CODE_SIGNING_ALLOWED=NO build-for-testing > .build/ios/build.log 2>&1 || { tail -100 .build/ios/build.log; exit 1; }
DEVICE=$(xcrun simctl list devices available --json | python3 -c 'import json,sys; d=json.load(sys.stdin); rows=[(runtime,v) for runtime,vs in d["devices"].items() for v in vs if "iPhone" in v["name"]]; print(sorted(rows,key=lambda r:r[0])[-1][1]["udid"])')
xcrun simctl boot "$DEVICE" || true
xcrun simctl bootstatus "$DEVICE" -b
xcrun simctl install "$DEVICE" .build/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl privacy "$DEVICE" grant photos app.lookback.calendar
xcrun simctl privacy "$DEVICE" grant photos-add app.lookback.calendar
xcrun simctl addmedia "$DEVICE" tests/fixtures/jan-early.jpg
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination "platform=iOS Simulator,id=$DEVICE" -derivedDataPath .build/ios/DerivedData -resultBundlePath .build/ios/Lookback.xcresult CODE_SIGNING_ALLOWED=NO test-without-building > .build/ios/test.log 2>&1 || { tail -100 .build/ios/test.log; exit 1; }
xcrun simctl launch "$DEVICE" app.lookback.calendar
xcrun simctl io "$DEVICE" screenshot .build/ios/native-startup.png
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination 'generic/platform=iOS' -archivePath .build/ios/Lookback.xcarchive CODE_SIGNING_ALLOWED=NO archive > .build/ios/archive.log 2>&1 || { tail -100 .build/ios/archive.log; exit 1; }

ditto -c -k --sequesterRsrc --keepParent .build/ios/DerivedData/Build/Products/Debug-iphonesimulator/App.app .build/ios/Lookback-Simulator.zip
ditto -c -k --sequesterRsrc --keepParent .build/ios/Lookback.xcarchive .build/ios/Lookback-Unsigned-Archive.zip
ditto -c -k --sequesterRsrc --keepParent .build/ios/Lookback.xcresult .build/ios/Lookback-Test-Results.zip
