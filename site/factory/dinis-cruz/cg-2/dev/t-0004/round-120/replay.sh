#!/usr/bin/env bash
# Display tests are offline. Supply a fresh round 119 observations file for parity.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-119"
[[ $(git hash-object "$previous/report.html") == 4f997c9435da88fc36123571d150d8e6a9a7681d ]]
[[ $(git hash-object "$previous/check.mjs") == 07cb97eae6d910343df9e09dd3d441286aef0c4b ]]
if (( $# > 1 )); then echo 'Usage: bash replay.sh [observations.json]' >&2; exit 2; fi
mkdir round120
cp "$here"/{report.html,mutations.mjs} "$previous/check.mjs" round120/
node round120/mutations.mjs --baseline "$previous/report.html"
node round120/check.mjs "$@"
node round120/mutations.mjs
