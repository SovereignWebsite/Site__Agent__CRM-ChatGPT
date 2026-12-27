// Only the known round 142 synthetic board exercises are accepted.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const inputs={
  "dev": "102ab8955322076efe13c2267104c7b913f67da2760d98e78919218030533f6a",
  "focus-fallback": "7d23c93433bc84aaffae45a91828dbd1f47189f2593c5c9ab0b495bd8368ac7d",
  "dev-fallback": "805e9d6a8b34aef176a751196e60f815ddb2ee61cc3eb46ebe373721c5ee3a54",
  "focus": "538a5ec5f0df5609f7fd8784f2bc3968d4fbde7ba2d0d0eb725a2b529fed4500"
}
const folder='round142/phone'
mkdirSync(folder,{recursive:true})
const panel=readFileSync(new URL('../round-140/panel.html',import.meta.url),'utf8')
const script=readFileSync(new URL('../round-140/phone.js',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(panel).digest('hex'),'2e5ef3c0ca9b3328f67a85f3fc2aec5db295ea5d5b1608e040afcb29439d7093','panel.html')
assert.equal(createHash('sha256').update(script).digest('hex'),'a7ea1ae58d6c9b7781355f06c84cb41d960c11ca725eb8fcaa4754943e106c94','phone.js')
for(const [variant,digest] of Object.entries(inputs)){
  const html=readFileSync('round142/'+variant+'/exercise/board-r3.html','utf8')
  assert.equal(createHash('sha256').update(html).digest('hex'),digest,variant)
  assert.ok(html.includes("default-src 'none'"))
  assert.equal(html.split('</body>').length,2)
  const label='Trial · '+(variant.startsWith('dev')?'Tool dev':'PR #25')+' · '+(variant.endsWith('fallback')?'fallback':'linked')+' · board r3'
  const extra=panel.replace('BUILD_LABEL',label)+'<script>'+script+'</script>'
  writeFileSync(folder+'/'+variant+'.html',html.replace('</body>',()=>extra+'</body>'),{flag:'wx'})
}
