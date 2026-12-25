#!/usr/bin/env bash
# Use a fresh directory with dev/ as described in the README.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bash "$here/../round-106/replay.sh"
bash "$here/walk.sh"
