// Only the known round 139 and 140 synthetic board exercises are accepted.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const prior=process.argv[2]==='--prior'
const inputs=prior?{
  dev:'e01227de8612f94c06969b7dde3c2626e5f7cc250d20222987802fac45efd448',
  'dev-fallback':'261a6cdbfb893d379bc925bed0e6667da0ade769fcbc44ff96a07f5c7fda42d2',
  focus:'e454ecccd6c8f31361e0f75284115c14e50426361968dfe1823e629d072446b9',
  'focus-fallback':'c612f54b35b3cefa022e1a740827c25a8dffe9c85ca5c94a39d4d201d6beaf06'
}:{
  "dev": "1aa055c386c6478b3b75f440118927fbbe88c4f27811dd67dce05a5b8f3e445f",
  "focus-fallback": "47069843c5768125dec4857f6bce298113346fecd066492c07e8c4394bca8930",
  "dev-fallback": "6595d1b7950c562f5351b49d5a0f9af58a303434c96d8f956dcd416e78919d38",
  "focus": "73883c61125a52c0dddc7c3a656e8953097c41d35821c1448fffd52a9f19b893"
}
const folder=prior?'round140/baseline':'round140/phone'
mkdirSync(folder,{recursive:true})
const panel=readFileSync(new URL('panel.html',import.meta.url),'utf8')
const script=readFileSync(new URL('phone.js',import.meta.url),'utf8')
for(const [variant,digest] of Object.entries(inputs)){
  const html=readFileSync((prior?'round139/':'round140/')+variant+'/exercise/board-r3.html','utf8')
  assert.equal(createHash('sha256').update(html).digest('hex'),digest,variant)
  assert.ok(html.includes("default-src 'none'"))
  assert.equal(html.split('</body>').length,2)
  const label=(prior?'Prior · ':'Trial · ')+(variant.startsWith('dev')?'Tool dev':'PR #25')+' · '+(variant.endsWith('fallback')?'fallback':'linked')+' · board r3'
  const extra=panel.replace('BUILD_LABEL',label)+'<script>'+script+'</script>'
  writeFileSync(folder+'/'+variant+'.html',html.replace('</body>',()=>extra+'</body>'),{flag:'wx'})
}
