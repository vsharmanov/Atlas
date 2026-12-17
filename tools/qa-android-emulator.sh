#!/usr/bin/env bash
set -euo pipefail

cd "${GITHUB_WORKSPACE:-$(pwd)}"
mkdir -p dist/android-emulator

apk="$(find dist/android -maxdepth 1 -name '*.apk' | head -n 1)"
if [ -z "$apk" ]; then
  echo "APK not found in dist/android" >&2
  ls -la dist/android || true
  exit 1
fi

echo "Installing $apk"
adb install -r "$apk"
adb shell am start -W -n ru.atlas.encyclopedia/.MainActivity
sleep 8

adb logcat -d -t 300 > dist/android-emulator/logcat.txt || true
adb shell dumpsys activity activities > dist/android-emulator/activities.txt || true

pid="$(adb shell pidof ru.atlas.encyclopedia | tr -d '\r' || true)"
if [ -z "$pid" ]; then
  echo "App process not found after launch" >&2
  cat dist/android-emulator/logcat.txt || true
  exit 1
fi
echo "App PID: $pid"

if ! grep -q 'ru.atlas.encyclopedia' dist/android-emulator/activities.txt; then
  echo "Atlas activity not resumed" >&2
  tail -n 80 dist/android-emulator/activities.txt || true
  exit 1
fi

adb exec-out screencap -p > dist/android-emulator/emulator-launch.png

if grep -qE 'FATAL EXCEPTION|AndroidRuntime' dist/android-emulator/logcat.txt; then
  echo "Fatal exception in logcat" >&2
  cat dist/android-emulator/logcat.txt || true
  exit 1
fi

adb shell am force-stop ru.atlas.encyclopedia
echo "Android emulator smoke passed"
