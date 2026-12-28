#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/escape.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-147" && sha256sum -c <<'HASH'
87ab6c326cf28cc078859be59d8ebef63b9a50bdbc05400c99fed5b04c3def7e  run.sh
d6431acdde486716071b0ba97decf0003e8161a16f6ff5a525ef44450d7d7083  display.patch
03ca5702610de6fd70d9db38fbf254b3e9f18bd4ff98ffa52cf4e6db941ebf24  capture.mjs
HASH
)
for n in 144 145; do ln -s "$here/../round-$n" "$tmp/round-$n"; done
cp -R "$here/../round-146" "$tmp/round-146"
cp -R "$here/../round-147" "$tmp/trial"
if [[ ${1:-} == --baseline ]]; then
  export ESCAPE_BASELINE=1
  shift
  [[ ${1:-} != --* ]] || exit 2
else
  export ESCAPE_BASELINE=0
  cat "$here/pending.patch" >> "$tmp/trial/display.patch"
fi
if [[ ${1:-} == --replay || ${1:-} == --capture ]]; then
  driver="$here/../round-146/check.mjs"
  if [[ $1 == --capture ]]; then
    driver="$here/../round-147/capture.mjs"
  fi
  shift
  # Local dismissal can settle two promises before the first host reply.
  sed -e '/await page.evaluate(i=>window.reads/i\    const priorReplies=await page.evaluate(()=>replies.length)' \
      -e '/await frame.waitForFunction(n=>window.results/i\    await page.waitForFunction(n=>replies.length===n+1,priorReplies)' \
      -e 's/window.results.length===n/window.results.length>=n/' \
      -e "s/count?'shown':'stale'/mode==='open'?'shown':'stale'/" \
      "$driver" > "$tmp/trial/capture.mjs"
else
  cp "$here/check.mjs" "$tmp/trial/capture.mjs"
fi
bash "$tmp/trial/run.sh" --capture "$@"
