#!/usr/bin/env bash
# Two injected timing controls, only on the disposable linked board sample.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/guard.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/round-160" "$tmp/round-165"
cp "$here/../round-160/check.mjs" "$tmp/round-160/"
cp "$here/../round-165/check.sh" "$tmp/round-165/"
cat >"$tmp/inject" <<'JS'
      await page.evaluate(delay=>{
        window.addEventListener('keydown',event=>{
          if(event.key!=='ArrowDown') return
          event.preventDefault()
          if(delay) setTimeout(()=>scrollBy(0,40),450)
        },{once:true,capture:true})
      },process.argv[2]==='delay')
JS
sed -e "s/^    const modes=.*/    const modes=['ArrowDown']/" \
    -e '/^      const by=/r '"$tmp"'/inject' \
    -e '/Let keyboard scrolling/r '"$here"'/scroll.inc' \
    -e '/Let keyboard scrolling/d' -e '/await page.waitForTimeout(300)/d' \
    -e '/^  for(const trial of/,$d' "$here/../round-165/turn.inc" > "$tmp/round-165/turn.inc"
cat >>"$tmp/round-165/turn.inc" <<'JS'
  const replay=()=>check(browser,tmp,false,'board',linked,'pair',320,568)
  if(process.argv[2]==='delay') assert.equal(await replay(),1)
  else await assert.rejects(replay,/waitForFunction: Timeout 3000ms exceeded/)
  console.log('PASS injected',process.argv[2])
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
JS
bash "$tmp/round-165/check.sh" delay
bash "$tmp/round-165/check.sh" blocked
