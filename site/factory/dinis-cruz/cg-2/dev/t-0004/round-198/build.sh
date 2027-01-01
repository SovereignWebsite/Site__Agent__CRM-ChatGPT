#!/usr/bin/env bash
# Build and check a single local HTML rehearsal from the pinned copy-only experiment.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
(cd "$src/round-197" && sha256sum -c - <<'HASH'
08f17e4155017b44c06c934e68715d6f89b1a30094998ea5affd15993837a5c9  replay.sh
e115505172e3d548e3d2ed0e8d9808e163eacd6a2c88abd0f2460b3e1d073799  end.patch
81a998d84386e1d8b05314c1f5fa0b071db9fcbb233fc8e6de5ba63ea2a9f32e  build.patch
HASH
)
[[ $# == 5 ]] || { echo 'Supply Tool checkout, build, header diff, drawer diff and new HTML path'; exit 2; }
test ! -e "$5"
export PHONE_OUTPUT=$(realpath -m "$5")
export PHONE_HERE="$here"
stage=$(mktemp -d "$PWD/phone.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
cp -R "$src"/round-{193,195,196,197} "$stage/"
# Reuse the original build steps. Replace the last two test invocations only
# in this temporary runner with the exporter and its file-based smoke test.
cp "$here/export.cjs" "$stage/round-197/ending.cjs"
sed -i '/^patch .*build.patch/a cp "$PHONE_HERE/check.cjs" "$run/resize.cjs"' "$stage/round-197/replay.sh"
bash "$stage/round-197/replay.sh" "$1" "$2" "$3" "$4"
test -s "$PHONE_OUTPUT"
