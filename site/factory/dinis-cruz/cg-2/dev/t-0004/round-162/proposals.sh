#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-158"
(cd "$previous" && echo '762fbb075b168045db7c417bec2f1328350f1f44e476f4cb729ab8fa8867db48  proposals.sh' | sha256sum -c -)
tmp=$(mktemp -d "$PWD/draft.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
# Run the extra case in the pinned runner's disposable model directory.
export PREVIOUS="$previous" EXTRA="$here/long-ref.mjs"
sed -e 's/^here=.*/here="$PREVIOUS"/' -e '/^node revisions.mjs$/a\cp "$EXTRA" long-ref.mjs\nnode long-ref.mjs' "$previous/proposals.sh" > "$tmp/test.sh"
bash "$tmp/test.sh" "$@"
