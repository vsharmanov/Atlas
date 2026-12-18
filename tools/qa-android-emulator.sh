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
adb shell settings put global hide_error_dialogs 1 || true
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

forward_webview() {
  local pid candidate i
  pid="$(adb shell pidof ru.atlas.encyclopedia | tr -d '\r' | awk '{print $1}')"
  if [ -z "$pid" ]; then
    echo "App process not found for WebView CDP" >&2
    return 1
  fi
  adb forward --remove tcp:9222 >/dev/null 2>&1 || true
  local candidates="webview_devtools_remote_${pid}"
  local scanned
  scanned="$(adb shell cat /proc/net/unix 2>/dev/null | tr -d '\r' | grep -o 'webview_devtools_remote_[0-9]*' | sort -u || true)"
  if [ -n "$scanned" ]; then
    candidates="$candidates $scanned"
  fi
  for candidate in $candidates; do
    adb forward tcp:9222 "localabstract:${candidate}" >/dev/null 2>&1 || continue
    for i in $(seq 1 30); do
      if curl -sf "http://127.0.0.1:9222/json" >/dev/null 2>&1; then
        echo "WebView CDP socket: ${candidate}"
        return 0
      fi
      sleep 0.5
    done
    adb forward --remove tcp:9222 >/dev/null 2>&1 || true
  done
  echo "WebView CDP socket not found" >&2
  return 1
}

restart_app() {
  adb shell am force-stop ru.atlas.encyclopedia >/dev/null 2>&1 || true
  sleep 1
  adb shell am start -W -n ru.atlas.encyclopedia/.MainActivity >/dev/null
  sleep 6
}

cleanup_mobile_qa() {
  adb logcat -d -t 2000 > dist/android-emulator/logcat-on-exit.txt 2>/dev/null || true
  adb exec-out screencap -p > dist/android-emulator/emulator-exit.png 2>/dev/null || true
  adb shell wm density reset >/dev/null 2>&1 || true
  adb shell wm size reset >/dev/null 2>&1 || true
  adb forward --remove tcp:9222 >/dev/null 2>&1 || true
  adb shell am force-stop ru.atlas.encyclopedia >/dev/null 2>&1 || true
}
trap cleanup_mobile_qa EXIT

run_cdp_scenario() {
  local scenario="$1"
  local out="dist/android-emulator/qa-android-${scenario}.json"
  local attempt rc
  for attempt in 1 2; do
    if [ "$attempt" -gt 1 ]; then
      echo "Retrying ${scenario} after CDP failure (attempt ${attempt})"
      restart_app
    fi
    if ! forward_webview; then
      echo "WebView CDP socket not found for ${scenario} (attempt ${attempt})" >&2
      adb logcat -d -t 1500 > "dist/android-emulator/logcat-${scenario}-attempt${attempt}.txt" 2>/dev/null || true
      if [ "$attempt" -eq 2 ]; then return 1; fi
      continue
    fi
    set +e
    node tools/qa-android-cdp.mjs "$scenario" --out "$out"
    rc=$?
    set -e
    if [ "$rc" -eq 0 ]; then
      return 0
    fi
    cp "$out" "dist/android-emulator/qa-android-${scenario}-attempt${attempt}.json" 2>/dev/null || true
    adb logcat -d -t 1500 > "dist/android-emulator/logcat-${scenario}-attempt${attempt}.txt" 2>/dev/null || true
    if [ "$attempt" -eq 2 ]; then
      return "$rc"
    fi
    sleep 2
  done
}

echo "Running compact CDP checks (phone density)"
run_cdp_scenario compact
adb exec-out screencap -p > dist/android-emulator/emulator-compact.png

echo "Running medium CDP checks (wm density 240)"
adb shell wm density 240
restart_app
run_cdp_scenario medium
adb exec-out screencap -p > dist/android-emulator/emulator-medium.png

echo "Running expanded CDP checks (wm density 160)"
adb shell wm density 160
restart_app
run_cdp_scenario expanded
adb exec-out screencap -p > dist/android-emulator/emulator-expanded.png

adb logcat -d -t 300 > dist/android-emulator/logcat-after-cdp.txt || true
if grep -qE 'FATAL EXCEPTION|AndroidRuntime' dist/android-emulator/logcat-after-cdp.txt; then
  echo "Fatal exception in logcat after CDP checks" >&2
  grep -nE 'FATAL EXCEPTION|AndroidRuntime' dist/android-emulator/logcat-after-cdp.txt || true
  exit 1
fi

echo "Android emulator smoke passed"
