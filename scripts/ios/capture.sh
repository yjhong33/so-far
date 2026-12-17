#!/bin/bash
set -euo pipefail
DEVICE=$1
while true; do
  APP_DATA=$(xcrun simctl get_app_container "$DEVICE" app.lookback.calendar data 2>/dev/null || true)
  if [ -n "$APP_DATA" ] && [ -d "$APP_DATA/Library/Caches/LookbackCI" ]; then
    for NAME in intro home editor; do
      ROOT="$APP_DATA/Library/Caches/LookbackCI"
      if [ -f "$ROOT/$NAME.ready" ] && [ ! -f "$ROOT/$NAME.captured" ]; then
        xcrun simctl io "$DEVICE" screenshot ".build/ios/native-$NAME.png"
        touch "$ROOT/$NAME.captured"
      fi
    done
  fi
  sleep 1
done
