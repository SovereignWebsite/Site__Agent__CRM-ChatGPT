#!/usr/bin/env bash
# Run in a fresh directory with dev/ and pr19.html. No network or vault access needed.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bash "$here/build.sh"
bash "$here/headers.sh"
bash "$here/regression.sh"
