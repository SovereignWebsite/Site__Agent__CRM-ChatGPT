// Only the known round 140 and 141 synthetic board exercises are accepted.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const prior=process.argv[2]==='--prior'
const inputs=prior?{
  "dev": "1aa055c386c6478b3b75f440118927fbbe88c4f27811dd67dce05a5b8f3e445f",
  "focus-fallback": "47069843c5768125dec4857f6bce298113346fecd066492c07e8c4394bca8930",
  "dev-fallback": "6595d1b7950c562f5351b49d5a0f9af58a303434c96d8f956dcd416e78919d38",
  "focus": "73883c61125a52c0dddc7c3a656e8953097c41d35821c1448fffd52a9f19b893"
}:{
  "dev": "5c332012b0731403e30f329e7688f19200a93b406a5fa3525fc5e8afb065b545",
  "focus-fallback": "cc8d216a8ddfb06e892a30b63985a596a50e37e5c8f8403130c8c4722df62624",
  "dev-fallback": "89a162d0891fc0e2d281d6815f669bc02b1c9dcfab09273d482feb045c311c4f",
  "focus": "93ca8f1bf6d6800f11b019281ba69b118fb2164718d38a67692b69149d39f94d"
}
const folder=prior?'round141/baseline':'round141/phone'
mkdirSync(folder,{recursive:true})
const panel=readFileSync(new URL('../round-140/panel.html',import.meta.url),'utf8')
const script=readFileSync(new URL('../round-140/phone.js',import.meta.url),'utf8')
for(const [variant,digest] of Object.entries(inputs)){
  const html=readFileSync((prior?'round140/':'round141/')+variant+'/exercise/board-r3.html','utf8')
  assert.equal(createHash('sha256').update(html).digest('hex'),digest,variant)
  assert.ok(html.includes("default-src 'none'"))
  assert.equal(html.split('</body>').length,2)
  const label=(prior?'Prior · ':'Trial · ')+(variant.startsWith('dev')?'Tool dev':'PR #25')+' · '+(variant.endsWith('fallback')?'fallback':'linked')+' · board r3'
  const extra=panel.replace('BUILD_LABEL',label)+'<script>'+script+'</script>'
  writeFileSync(folder+'/'+variant+'.html',html.replace('</body>',()=>extra+'</body>'),{flag:'wx'})
}
