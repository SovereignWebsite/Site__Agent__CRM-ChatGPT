#!/usr/bin/env bash
# Run after round 92 build.sh in a fresh scratch directory.
set -euo pipefail
# Only the viewer hunk from Design's public comment is needed.
echo '6bf1b1264e5b8062e72a4b4725755849c03beba330cbda7db075296dc8ce7796  design.patch' | sha256sum -c -
mkdir design grouped
cp -R current/crm design/
cp -R fixed/crm grouped/
for d in design grouped; do
  patch -d "$d" --batch --forward --fuzz=0 -p1 <"$d.patch"
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
for f in accessible draft switch close; do
  src=$f
  if [[ $f == draft || $f == switch ]]; then src=check-$f; fi
  sed -e 's/e2b0ce4b73273f3a/eccabecc229d5ea3/g;s/b51e1bf7d1038602/927347ca8b800019/g' \
      -e 's/ff0b64afd07f8bb8/ffb68c2e9bfd63a9/g;s/508f7c6f151cb2cc/9e0015b975bc07e9/g' \
      -e "s/fixed:/grouped:/g;s/'fixed'/'grouped'/g;s/current:/design:/g;s/'current'/'design'/g" \
      "$src.mjs" >"new-$f.mjs"
done
