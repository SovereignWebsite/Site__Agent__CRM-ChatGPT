#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/boundary.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-150" && sha256sum -c <<'HASH'
1ca17a0d9e15c2038ce14a8995a6ca4100660d4f36753ac7bf5bcbc78c6655d2  run.sh
cb0b59417fa95fb8c634b24e98740d3a816f2e1a42e8d995125df13e88953b92  check.mjs
906bb0dbb2e66600ce0780d065f885ec184ca1b6ce7ab55cbfbda665d129bad9  owner.patch
5411138a998a42066bce3770337afaff9408d999a3f313695a6c195d766972fe  restore.patch
HASH
)
cp -R "$here/../"round-{144,145,146,147,148,149,150} "$tmp/"
export CHANNEL=0
if [[ ${1:-} == --channel ]]; then
  shift
  export CHANNEL=1
  cat "$here/withdraw.patch" >> "$tmp/round-150/restore.patch"
fi
if [[ ${1:-} == --single ]]; then
  shift
  cp "$here/channel.mjs" "$tmp/round-150/check.mjs"
else
  cp "$here/check.mjs" "$tmp/round-150/check.mjs"
fi
if [[ ${1:-} == --previous && $CHANNEL == 1 ]]; then exit 2; fi
bash "$tmp/round-150/run.sh" "$@"
