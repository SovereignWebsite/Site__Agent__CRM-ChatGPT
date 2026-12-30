#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/../round-173"
(cd "$src" && echo '43af6ff23a11a4fd19ff91d2237050850e664a3ca756e5f1242fbb68c1d4c9c5  text.cjs' | sha256sum -c -)
tmp=$(mktemp -d "$PWD/compare.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
# Same page, both sequences. Classify control clipping by text size.
sed -e "s/for(const order of \['first','last'\])/for(const order of (design?['last']:['first','last']))/" \
    -e '/^const dir=/i const design=process.argv[3]==="design"' \
    -e 's/for(const percent of \[125,150\])/for(const percent of (design?[100,125,150,100]:[125,150]))/' \
    -e '/^                controls++/a\                assert.equal(m.top<0 || m.bottom>height,percent>100,JSON.stringify({width,height,percent,m}))' \
    -e 's/assert.ok(failed>0)/assert.deepEqual([controls,failed,passed,manual],[64,design?32:64,64,8])/' \
    "$src/text.cjs" > "$tmp/text.cjs"
for mode in design dev; do
  echo "$mode"
  node "$tmp/text.cjs" "${1:?Round 173 trial directory required}" "$mode"
done
