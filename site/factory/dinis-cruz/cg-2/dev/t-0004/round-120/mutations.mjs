// Local replay only. Change the in-memory JSON in an isolated tab.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium} = createRequire(import.meta.url)('playwright')
const baseline = process.argv[2] === '--baseline'
const url = baseline ? pathToFileURL(process.argv[3]).href : new URL('./report.html',import.meta.url).href
const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {})
const errors = []
const counts = {substitutions:0, fields:0, recoveries:0}
try {
  for (const width of [320,390,760,1366]) {
    const page = await browser.newPage({offline:true,viewport:{width,height:820}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if (r.url() !== url) errors.push('Unexpected request')})
    await page.goto(url)
    for (const root of ['crm','board']) {
      await page.getByLabel('Task folder').selectOption(root)
      const stage = page.getByLabel('Replay stage')
      const data = page.locator('#observations')
      const original = await data.textContent()
      const rows = JSON.parse(original)
      const folder = rows.filter(row=>row.root===root)
      assert.equal(folder.length,5)
      const read = () => page.evaluate(()=>({
        verdict:document.querySelector('h1').textContent,
        detail:document.querySelector('#detail').textContent,
        cards:[...document.querySelectorAll('article')].map(a=>a.textContent),
        remote:document.querySelector('footer strong').textContent,
        fits:document.documentElement.scrollWidth <= innerWidth
      }))
      const replace = async (target,changed) => {
        const other = folder.find(r=>r.step!==target.step)
        await stage.selectOption(other.step)
        const json = JSON.stringify(rows.map(row=>row===target ? changed : row))
        await data.evaluate((el,value)=>{el.textContent=value},json)
        await stage.selectOption(target.step)
      }
      if (baseline) {
        const target = folder.find(r=>r.step==='evidence committed')
        const first = folder.find(r=>r.step==='initial')
        await replace(target,{...first,step:target.step})
        const state = await read()
        assert.equal(state.cards.length,2)
        assert.ok(state.cards.every(s=>s.includes('Evidence r2') && s.split('Matches original').length===3))
        assert.match(state.detail,/Both proposals are stale/)
        counts.substitutions++
        await data.evaluate((el,value)=>{el.textContent=value},original)
        continue
      }
      for (const target of folder) {
        await stage.selectOption(target.step)
        const good = await read()
        assert.equal(good.cards.length,2)
        assert.ok(good.detail)
        async function reject(changed,type) {
          await replace(target,changed)
          assert.deepEqual(await read(),{verdict:'Comparison unavailable',detail:'',cards:[],
            remote:'Remote save unverified',fits:true},root+' '+target.step+' '+type)
          counts[type]++
          await data.evaluate((el,value)=>{el.textContent=value},original)
          await stage.selectOption(folder.find(r=>r!==target).step)
          await stage.selectOption(target.step)
          assert.deepEqual(await read(),good)
          counts.recoveries++
        }
        for (const source of folder) if (source!==target)
          await reject({...source,step:target.step},'substitutions')
        for (const side of ['working','committed'])
          await reject({...target,[side]:target[side]==='r2'?'r3':'r2'},'fields')
        for (const index of [0,1]) for (const key of ['local','head','state']) {
          const changed = structuredClone(target)
          const entry = changed.results[index]
          entry[key] = entry[key]==='same base'?'source changed':'same base'
          await reject(changed,'fields')
        }
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(counts,baseline ? {substitutions:8,fields:0,recoveries:0} :
    {substitutions:160,fields:320,recoveries:480})
  console.log(baseline ? 'Reproduced stage 5 contradiction in all 8 cases.' : counts)
} finally { await browser.close() }
