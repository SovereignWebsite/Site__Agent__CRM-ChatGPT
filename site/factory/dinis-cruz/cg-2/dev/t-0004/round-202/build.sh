#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
[[ $# == 5 && ! -e "$5" ]] || { echo 'Supply Tool, build, header diff, drawer diff, unused target'; exit 2; }
(cd "$src" && sha256sum -c - <<'SUMS'
0f68d030456fa0b1435bd19652bb5f94753e08e35f7f2c1ec58c70938fa805fa  round-200/build.sh
27a06fb4e0ed91927ade4dee0c2ed565b7eeaa20cc00ffe08ad2afe59b78b994  round-200/check.cjs
fa4293c3cc9efdbbef68f2d0c07c747f26747e591acdd1e17c776bca74250a35  round-200/export.patch
fb9939284d15ab44c9bd74de9cd7ce542c7ac4729f6cf2aeafd7d9caaf130d47  round-200/space.patch
b6a057f2ef8d0508eaf6591a725b1fbd501b1d7f254dcc2205c35a5ffeece31a  round-201/reopen.patch
SUMS
)
stage=$(mktemp -d "$PWD/reading.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
cp -R "$src"/round-{193,195,196,197,198,199,200} "$stage/"
export REOPEN_PATCH="$src/round-201/reopen.patch" READ_PATCH="$here/read.patch" READ_CHECK="$here/check.cjs"
# Keep the original negative control and tests. Stage a third copy at round 201.
sed -i "s/'control','candidate'/'control', 'previous', 'candidate'/" "$stage/round-200/export.patch"
sed -i '
/^patch .*space.patch/a patch --batch --fuzz=0 "$stage/run/candidate.js" <"$REOPEN_PATCH"\ncp "$stage/run/candidate.js" "$stage/run/previous.js"\npatch --batch --fuzz=0 "$stage/run/candidate.js" <"$READ_PATCH"
s/for variant in control candidate/for variant in control previous candidate/
/^mkdir "\$5"/i node "$READ_CHECK" "$tmp"
' "$stage/round-200/build.sh"
bash "$stage/round-200/build.sh" "$@"
