#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p evidence
if ! command -v xcodebuild >/dev/null 2>&1; then
  echo 'NOT RUN: macOS with Xcode and iOS SDK is required.'
  exit 2
fi
xcodebuild -version > evidence/xcode-version.txt
swift test > evidence/core-tests.log 2>&1
xcodebuild -project SoFar.xcodeproj -scheme SoFar -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build > evidence/build.log 2>&1
