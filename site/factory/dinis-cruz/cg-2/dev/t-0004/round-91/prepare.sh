#!/usr/bin/env bash
# Run inside a new scratch directory with the public inputs listed in README.md.
set -euo pipefail
f=crm/vault-app/app.html
sha256sum --check <<'HASHES'
635978d86e39eb7a450cae192a74fccdf7152611e44794d7ae27c97edd0e4106  dev/crm/vault-app/app.html
af52b09c283cd33f6c2531a5c68d23ede3d9cc91cd0ca962494d8b00d8e4ba05  editor.html
187c7ddea38856d44abe8dfe77f8644bcdb0e66cad86df57070919cedc89de2b  evidence.html
HASHES
mkdir stacked revised
cp -R dev/crm stacked/
mkdir -p stacked/crm/team/keys
cp editor.html "stacked/$f"
for p in shared pointer switch fields; do
  patch -d stacked --batch --forward --fuzz=0 -p1 <"$p.patch"
done
diff -U1 --label "a/$f" --label "b/$f" "dev/$f" evidence.html >stacked/evidence.diff || test $? = 1
patch -d stacked --batch --forward --no-backup-if-mismatch --fuzz=0 -p1 <stacked/evidence.diff
cp -R stacked/crm revised/
patch -d revised --batch --forward --fuzz=0 -p1 <newlines.patch
for d in stacked revised; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
