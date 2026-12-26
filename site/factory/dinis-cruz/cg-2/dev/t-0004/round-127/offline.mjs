// Focused main-view replay without a local vault. This makes no save claim.
import {checkMain} from './main-view.mjs'
import {splitFixture} from './split-fixture.mjs'
for(const root of ['crm','board']){
  const seed=splitFixture(root)
  const snapshot={id:'alpha001',files:{...seed.files}}
  await checkMain(snapshot,seed,'initial')
  const record=JSON.parse(snapshot.files[seed.path])
  record.x_evidence.revision='r3'
  snapshot.files[seed.path]=JSON.stringify(record,null,2)+'\n'
  await checkMain(snapshot,seed,'evidence committed')
}
