#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?New scratch directory required}
bash "$here/../round-170/build.sh" "$out"
cd "$out/round-168"
echo '76259da82f6b052bcbbf5befd25f255cc3c17868cedbdee086ed21984a965ba9  index.html' | sha256sum -c -
mv index.html before.html
python3 - "$here" <<'PY'
import sys
from pathlib import Path
here=Path(sys.argv[1])
s=Path('before.html').read_text()
start=s.index('// Only follow a visible')
end=s.index('import {practice,sample}')
s=s[:start]+(here/'follow.mjs').read_text()+s[end:]
s=s.replace('</style>',(here/'compact.css').read_text()+'</style>')
Path('index.html').write_text(s)
PY
