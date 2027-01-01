#!/usr/bin/env bash
# Rebuild in a new scratch directory. The optional team path supplies read-only inputs.
set -euo pipefail
src=$(cd "$(dirname "$0")/.." && pwd)
tool=$(cd "${1:?Supply a Tool dev checkout}" && pwd)
if (( $# > 2 )); then echo 'Expected Tool dev and optional team checkout' >&2; exit 1; fi
if (( $# == 2 )); then team=$(cd "$2" && pwd); fi
scratch=$(mktemp -d "$PWD/outline.XXXXXXXX")
echo "Scratch builds in $scratch"
cd "$scratch"
build_copy(){
  local out=$1
  if [[ $out == practice ]]; then
    bash "$src/round-183/practice.sh" "$tool" "$out"
  else
    bash "$src/round-183/build.sh" "$tool" "$team" "$out"
  fi
  bash "$src/round-184/build.sh" "$out"
  if [[ $out == practice ]]; then
    bash "$src/round-185/build.sh" "$out" "$tool"
  else
    bash "$src/round-185/build.sh" "$out" "$tool" "$team"
  fi
  for r in 186 187 188 189 190 191; do
    bash "$src/round-$r/build.sh" "$out"
  done
  node "$src/round-191/outline.cjs" "$out"
}
build_copy practice
if (( $# == 2 )); then
  build_copy trial
  node "$src/round-183/parity.mjs" trial practice
  bash "$src/round-163/proposals.sh" "$tool" "$team/design/t-0005/round-8/data.json"
fi
