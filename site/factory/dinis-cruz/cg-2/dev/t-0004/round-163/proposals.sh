#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-158"
source_dir="$here/../round-162"
(cd "$previous" && echo '762fbb075b168045db7c417bec2f1328350f1f44e476f4cb729ab8fa8867db48  proposals.sh' | sha256sum -c -)
(cd "$source_dir" && echo '1b9ffb8be493bd30771cdbc1c8d00b3099385796520490e186cf1a3eedb7d426  long-ref.mjs' | sha256sum -c -)
tmp=$(mktemp -d "$PWD/adjacent.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
# Repeat the disk test with two distinct references differing only at the
# final character. Swapping them changes two bytes without changing the set.
sed -e '/^  record.refs\[11\]+=/a\  record.refs[12]=record.refs[11].slice(0,-1)+"y"' \
    -e '/^  \/\/ Change just/d' \
    -e '/^  edited.refs\[11\]=/c\  edited.refs.splice(11,2,edited.refs[12],edited.refs[11])' \
    -e 's/length,1)/length,2)/' \
    -e 's/one changed character at the end of reference 12/adjacent long references swapped/' \
    "$source_dir/long-ref.mjs" > "$tmp/swap.mjs"
export PREVIOUS="$previous" EXTRA="$source_dir/long-ref.mjs" SWAP="$tmp/swap.mjs"
sed -e 's/^here=.*/here="$PREVIOUS"/' \
    -e '/^node revisions.mjs$/a\cp "$EXTRA" long-ref.mjs\ncp "$SWAP" swap.mjs\nnode long-ref.mjs\nmkdir swap\n(cd swap && node ../swap.mjs)' \
    "$previous/proposals.sh" > "$tmp/test.sh"
bash "$tmp/test.sh" "$@"
