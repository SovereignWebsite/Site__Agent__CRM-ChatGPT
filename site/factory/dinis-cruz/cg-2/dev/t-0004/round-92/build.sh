#!/usr/bin/env bash
# Work in a new scratch directory containing the public exports and test inputs.
set -euo pipefail
sha256sum --check <<'HASHES'
40ed1e77b3384d99252f7a89d44a6282c4691a16455aa06dfc0b7d4441d8cc08  viewer.html
1393516fccd5797903eef53c86ce61e57c32715a3372c63e4447ab936d269752  current.html
HASHES
bash prepare.sh
mkdir viewer current editor only trial fixed
for d in viewer current editor; do
  cp -R dev/crm "$d/"
  mkdir -p "$d/crm/team/keys"
  cp "$d.html" "$d/crm/vault-app/app.html"
done
cp -R editor/crm only/
cp -R revised/crm trial/
patch -d trial --batch --forward --fuzz=0 -p1 <collapse.patch
cp -R trial/crm fixed/
for d in only fixed; do
  patch -d "$d" --batch --forward --no-backup-if-mismatch --fuzz=0 -p1 <clear.patch
done
for d in viewer current editor only trial fixed; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
patch --batch --fuzz=0 -o accessible.mjs compare.mjs <accessible.patch
patch --batch --fuzz=0 -o draft.mjs switch.mjs <draft.patch
for n in switch draft; do
  sed -e '/^  combined:/d' -e '/^  latest:/d' \
    -e 's/c8d9e9ae92e9af27/e2b0ce4b73273f3a/g;s/b8ed0eee79e8b152/b51e1bf7d1038602/g;s/c18206d265befd0b/42d19afbf8184c97/g' \
    -e 's/f2de7b3f6ec0592c/ff0b64afd07f8bb8/g;s/7662a538ffd3365d/508f7c6f151cb2cc/g' \
    -e 's/trial/fixed/g;s/design/current/g' "$n.mjs" >"check-$n.mjs"
done
sed -e 's/bf8448179dd388fa/ff0b64afd07f8bb8/' -e 's/4511f0cb0106f20d/508f7c6f151cb2cc/' -e 's/viewer/current/g' open.mjs >opening.mjs
