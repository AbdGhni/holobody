#!/bin/sh
# Suite navigateur sur la version de production. Exige Playwright + Chromium et ffmpeg. Captures dans tests/out/.
set -e; cd "$(dirname "$0")/.."; mkdir -p tests/out; npm run build; sh tests/make-fake-cam.sh
node node_modules/vite/bin/vite.js preview --port 4174 --strictPort > /dev/null 2>&1 & P=$!; trap "kill $P" EXIT; sleep 2; export BASE=http://localhost:4174
for t in step1 step5 fallbacks step3; do echo "== $t"; node tests/$t.mjs; done
