#!/usr/bin/env bash
set -euo pipefail
export here178=$(cd "$(dirname "$0")" && pwd)
src="$here178/.."
tmp=$(mktemp -d "$PWD/history.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$src"/round-{7,69,78,101,102,106,108,166,167,168,176,177} "$tmp/"
(cd "$tmp/round-177" && sha256sum -c <<'HASH'
99d63123863273db88dc5926d5306066d1143b706b6744deb49d48f48fb72bb7  extend.inc
2c7ae88a1729a55bc8b6e407f986c75ebfc29ffddc38ba8193d73ebb41d5ffea  pilot.sh
4c8ac5bb1e9afe25bd77082254c15c466b0ef4552cb0d28e088f7471857b9880  count.patch
HASH
)
# Extend only the copy. Use a new directory for exclusive-create fixtures.
cat >>"$tmp/round-177/extend.inc" <<'RUN'
mkdir history
cp ./*.mjs ./*.cjs history/
cd history
cp readback.mjs baseline.mjs
patch --batch --fuzz=0 -p1 <"$here178/history.patch"
cp "$here178/history.mjs" .
sed -i '1i import {checkHistory} from "./history.mjs"
  /await checkReuse(input,accepted)/a\  checkHistory(accepted)
' check.mjs
node check.mjs "$fixture"
RUN
bash "$tmp/round-177/pilot.sh" "$@"
