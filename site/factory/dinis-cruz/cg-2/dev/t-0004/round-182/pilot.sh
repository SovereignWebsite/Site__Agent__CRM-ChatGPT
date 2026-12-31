#!/usr/bin/env bash
set -euo pipefail
export here182=$(cd "$(dirname "$0")" && pwd)
export here181="$here182/../round-181"
(cd "$here181" && sha256sum -c <<'HASH'
8e2cd49e5201aa48b2f8f7b1c4183a61f6cf92ad972cb970cf2091cd33de0606  decision.patch
4211b66a2b01b2fad9ec9c733c2c22be737fea9f80d86195bfc37f9a012b4b2b  stage.mjs
HASH
)
tmp=$(mktemp -d "$PWD/stage.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$here181"/../round-{7,69,78,101,102,106,108,166,167,168,176,177,178,179,180} "$tmp/"
(cd "$tmp/round-180" && sha256sum -c <<'HASH'
4be49f1e365889e5f1f2557a06d2b1afa917a3945dbc4501710a3a61559b2dd5  pilot.sh
0a27a16846123b78e154e286bd61dfe5be0202b82214fc05af83709e350459b6  extend.inc
fb3ffc259fffa927c408acc331d52f8ef1375df6c8748e45fa116b57f84670a4  owner.patch
HASH
)
# Extend only the disposable assembly.
cat >>"$tmp/round-180/extend.inc" <<'RUN'
cp readback.mjs prior-stage.mjs
patch --batch --fuzz=0 -p1 <"$here181/decision.patch"
cp "$here181/stage.mjs" .
patch --batch --fuzz=0 -p1 <"$here182/receipt.patch"
patch --batch --fuzz=0 combined.mjs <"$here182/expected.patch"
cp "$here182/verify.mjs" .
sed -i '1i import {verifyStages} from "./verify.mjs"
  1i import {checkStage,checkCompletion} from "./stage.mjs"
  /checkOwner(accepted,/a\  checkStage(accepted,{crm,files,other}); await checkCompletion(input,plan,crm); await verifyStages(input,plan,crm,other)
' check.mjs
RUN
bash "$tmp/round-180/pilot.sh" "$@"
