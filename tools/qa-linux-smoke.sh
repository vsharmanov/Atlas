#!/usr/bin/env bash
set -euo pipefail

BIN="${1:-}"
if [[ -z "$BIN" ]]; then
  if [[ -x "app/src-tauri/target/release/atlas" ]]; then
    BIN="app/src-tauri/target/release/atlas"
  elif [[ -x "src-tauri/target/release/atlas" ]]; then
    BIN="src-tauri/target/release/atlas"
  else
    BIN="app/src-tauri/target/release/atlas"
  fi
fi
LOG="${SMOKE_LOG:-linux-smoke.log}"

if [[ ! -x "$BIN" ]]; then
  echo "Нет исполняемого файла: $BIN" >&2
  exit 1
fi

if ! command -v xvfb-run >/dev/null 2>&1; then
  echo "Не найден xvfb-run; установите пакеты xvfb xdotool x11-utils" >&2
  exit 1
fi

file "$BIN" || true
: > "$LOG"
export LIBGL_ALWAYS_SOFTWARE=1
export LANG="${LANG:-C.UTF-8}"

xvfb-run -a -s "-screen 0 1280x900x24" bash -c '
  set -euo pipefail
  bin="$1"
  log="$2"
  "$bin" >>"$log" 2>&1 &
  pid=$!
  cleanup() {
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  }
  trap cleanup EXIT

  for _ in $(seq 1 60); do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "Процесс завершился до появления окна" >>"$log"
      cat "$log"
      exit 1
    fi

    win=""
    if command -v xdotool >/dev/null 2>&1; then
      win="$(xdotool search --onlyvisible --name "Атлас" 2>/dev/null | head -n 1 || true)"
    fi
    if [[ -z "$win" ]] && command -v xwininfo >/dev/null 2>&1; then
      if xwininfo -root -tree 2>/dev/null | grep -q "Атлас"; then
        win="xwininfo"
      fi
    fi

    if [[ -n "$win" ]]; then
      echo "Окно приложения найдено: $win" >>"$log"
      if [[ "$win" != "xwininfo" ]]; then
        xdotool windowclose "$win" 2>/dev/null || true
      fi
      sleep 1
      cleanup
      trap - EXIT
      cat "$log"
      exit 0
    fi
    sleep 1
  done

  echo "Окно приложения не найдено за 60 секунд" >>"$log"
  cat "$log"
  exit 1
' _ "$BIN" "$LOG"
