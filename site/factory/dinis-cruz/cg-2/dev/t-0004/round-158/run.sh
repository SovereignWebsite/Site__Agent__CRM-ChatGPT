#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/title.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-157" && sha256sum -c <<'HASH'
62634c16aadb49ceccd30d040a365bdde45d73e248a81ba699b591ff93ac8445  badge.patch
04deaa7e4f16dfa68bdbc8cde1b3a23b94b693594b5b63855b883770b451abf5  replay.patch
81164e164de409f7013f8d126d7bfbea0fdef4f32d4a9c05731afe6469d3e8a5  sample.patch
c3bd44d96be11f57bae7632d08acb580d8052f6b3949ecacad4a9cc70077fd63  run.sh
HASH
)
export ALIGN=1
if [[ ${1:-} == --previous ]]; then
  export ALIGN=0
  shift
fi
export TITLE_MODE=long
if [[ ${1:-} == --short ]]; then
  export TITLE_MODE=short
  shift
fi
export ALIGN_MODULE="$here/align.mjs"
cp -R "$here/../"round-{152,153,154,155,156,157} "$tmp/"
trial="$tmp/round-157"
cat "$here/sample.patch" >> "$trial/sample.patch"
sed -i 's/badge-$BADGE/$TITLE_MODE-title-$ALIGN/' "$trial/run.sh"
bash "$trial/run.sh" --sample "$@"
