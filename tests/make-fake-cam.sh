#!/bin/sh
# Fabrique deux fausses webcams (MJPEG) à partir des photos de test officielles MediaPipe (Apache 2.0).
set -e; cd "$(dirname "$0")"; mkdir -p out/hands; cd out/hands
for f in pointing_up left_hands right_hands; do [ -f $f.jpg ] || curl -sSfO https://storage.googleapis.com/mediapipe-assets/$f.jpg; done
# pointage : la main balaie lentement
ffmpeg -loglevel error -y -f lavfi -i color=0x9a9a96:s=640x480:r=30:d=8 -loop 1 -i pointing_up.jpg -filter_complex "[1]scale=300:-1[h];[0][h]overlay=x='177+16*sin(t*0.6)':y=140:shortest=1" -t 8 -q:v 3 -pix_fmt yuvj420p point.mjpeg
# écartement : deux mains droites, de proches à éloignées (6 s), puis retour
ffmpeg -loglevel error -y -f lavfi -i color=white:s=640x480:r=30:d=12 -loop 1 -i left_hands.jpg -loop 1 -i right_hands.jpg -filter_complex "[1]crop=350:382:0:0,scale=200:-1[a];[2]crop=350:382:370:0,scale=200:-1[b];[0][a]overlay=x='60+60*cos(t*PI/6)':y=130:shortest=1[c];[c][b]overlay=x='380-60*cos(t*PI/6)':y=130:shortest=1" -t 12 -q:v 3 -pix_fmt yuvj420p spread.mjpeg
