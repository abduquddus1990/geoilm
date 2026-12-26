#!/bin/bash
# Hormuz: hamma videolarni render qilib, ovoz bilan birlashtiradi
cd "$(dirname "$0")/.."
run() { # nom query mixmode [k]
  node tools/render.js video out/$1_silent.mp4 "$2" 2>&1 | grep -v X3577
  python tools/mix.py $3 out/$1_silent.events.json out/$1.wav $4
  ffmpeg -v error -y -i out/$1_silent.mp4 -i out/$1.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/$1.mp4
  echo "TAYYOR $1 $(date +%H:%M)"
}
run hormuz_16x9 "" long
for k in 1 2 5 7; do run hormuz_short$k "fmt=v&short=$k" short $k; done
echo HAMMASI_TAYYOR
