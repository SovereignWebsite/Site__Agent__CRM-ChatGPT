#!/usr/bin/env bash
set -euo pipefail
export here179=$(cd "$(dirname "$0")" && pwd)
export prior179="$here179/../round-178"
(cd "$prior179" && sha256sum -c <<'HASH'
46ddb1bae3cceb39eb5a0fafbfdc2d6cd071683b999aeec1d85dbfa199f5528d  pilot.sh
3f9aae576355464c63f422f3be72bc46951f15383813a70bb75c38081a06f728  history.patch
HASH
)
# Insert the new tests only in the pinned scratch assembly.
{
  sed -e 's/^export here178=.*/export here178="$prior179"/' -e '/^node check.mjs/,$d' "$prior179/pilot.sh"
  cat "$here179/extend.inc"
  sed -n '/^node check.mjs/,$p' "$prior179/pilot.sh"
} | bash -s -- "$@"
