import {addEvidence,styles} from './evidence.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildVoV} from './crm/vault-app/build.mjs'
import * as crm from './crm/model/crm.mjs'
import host from './host.cjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const read=file=>readFileSync(file,'utf8')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const urls=['https://example.org/dates/first','https://example.org/dates/second']
const typed=['crm:alpha001/task/t-0043','vault:alpha001/meeting.md','gh:example/notes/dates.md#first','git:example/notes@abc1234']
const bad=['http://example.org/unsafe','javascript:void(0)','<img src=x>','https://localhost/private',
  'https://name@example.org/x','https://example.org/k1.'+'a'.repeat(72),null,{},42]
const hidden='Unsupported or hidden reference'
const extra=['https://example.org/'+'a'.repeat(240),'https://example.org/minutes?hide=1#note']
const mixed=[...typed,...extra,...bad]
const labels=[...typed,extra[0],'https://example.org/minutes (query or fragment hidden)',...bad.map(()=>hidden)]
const at='2026-12-16T09:00:00Z'
function save(root){
  const manifest={schema:'crm.vault/1',name:'Practice',synthetic:true}
  if(root==='board') manifest.layout=crm.BOARD_LAYOUT
  const files={'manifest.json':JSON.stringify(manifest)}
  const model=()=>crm.readVault(files,{vault_id:'alpha001'})
  const task={id:'t-0042',stage:'working',title:'Offer two pilot dates',owner:'Dev',next_step:'Check the revised dates',at}
  for(const t of [{...task,refs:urls},{...task,id:'t-0043',title:'Check agenda'}]){
    const [change]=crm.taskFile(model(),t)
    assert.equal(change.path,root+'/tasks/'+t.id+'.json')
    writeFileSync(change.path,change.text,{flag:'wx'})
    files[change.path]=read(change.path)
  }
  const path=root+'/tasks/t-0042.json'
  assert.deepEqual(crm.taskBoard(model(),0).find(t=>t.id===task.id).refs,urls)
  return {path,files}
}
function insert(html,marker,code){
  assert.equal(html.split(marker).length,2,marker)
  return html.replace(marker,()=>code+marker)
}
function trial(html){
  html=insert(html,'.task-list summary{border-top:',styles)
  html=insert(html,'function taskPanel(countHeading)',addEvidence.toString()+'\n')
  return insert(html,"      row.addEventListener('toggle'",'      addEvidence(row, task.refs, {CRM, unsecret, h, link})\n')
}
async function check(build,patched,out,root,base,width){
  const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height:width===320?568:780}})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const {path,files}=fixtures[root]
  const ui=Object.fromEntries(['app.js','app.css'].map(n=>[base+n,read(out+'/crm-ui/'+n)]))
  const init='('+host.toString()+')('+JSON.stringify([files,ui,true]).replaceAll('<','\\u003c')+');'
  const loader=read(out+'/loader/index.html')
  const row=page.locator('details[data-path="'+path+'"]')
  const title=row.locator('summary')
  const items=row.locator('.task-evidence li')
  const key=k=>page.keyboard.press(k)
  const focused=el=>el.evaluate(e=>document.activeElement===e)
  const visible=el=>el.evaluate(e=>{
    const r=e.getBoundingClientRect()
    return r.top>=document.querySelector('#nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
  })
  const meta=[build,root,width,base]
  try{
    await page.setContent(insert(loader,'<script>','<script>'+init+'</script>'))
    await title.press('Enter')
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),base)
    const text=await row.innerText()
    for(const part of [path,'Dev','Check the revised dates']) assert.ok(text.includes(part),part)
    for(const url of urls) assert.equal(text.includes(url),patched)
    if(!patched){
      assert.deepEqual(errors,[])
      console.log('OMITTED',...meta)
      return
    }
    assert.deepEqual(await items.allTextContents(),urls)
    assert.equal(await page.locator('details[data-path$="t-0043.json"] .task-evidence').count(),0)
    const list=row.getByRole('list',{name:'Evidence'})
    const back=row.getByRole('button',{name:'Back to task'})
    async function keyboard(){
      await key('Tab')
      assert.ok(await focused(list))
      assert.ok(await visible(items.first()))
      await key('Escape')
      assert.ok(await focused(title) && await visible(title))
      await key('Tab')
      await key('Tab')
      assert.ok(await focused(back) && await visible(back))
      await key('Enter')
      assert.ok(await focused(title) && await visible(title))
    }
    await keyboard()
    const refresh=page.getByRole('button',{name:'Refresh tasks'})
    async function replace(refs){
      await page.evaluate(({path,refs,original})=>{
        const v=sg.vfs
        window.originalRead??=v.readText
        v.readText=p=>p===path?Promise.resolve(JSON.stringify({...original,refs})):originalRead(p)
      },{path,refs,original:JSON.parse(files[path])})
      await refresh.press('Enter')
      await title.waitFor()
      assert.ok(await focused(title))
      await key('Enter')
    }
    await replace(mixed)
    assert.deepEqual(await items.allTextContents(),labels)
    assert.equal(await row.locator('a,img,iframe,script').count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await keyboard()
    await back.tap()
    assert.ok(await focused(title) && await visible(title))
    await replace('broken')
    assert.deepEqual(await items.allTextContents(),[hidden])
    await replace([])
    assert.equal(await row.locator('.task-evidence').count(),0)
    await replace([urls[1]])
    assert.deepEqual(await items.allTextContents(),[urls[1]])
    // Losing only the sibling must also retire the previously rendered list.
    for(const count of [1,2]){
      await page.evaluate(({path,count})=>{
        sg.vfs.readText=async p=>{
          if(p.endsWith('t-0043.json') || (count===2 && p===path)) throw Error('Fixture unavailable')
          return originalRead(p)
        }
      },{path,count})
      await refresh.press('Enter')
      await page.locator('#task-status').filter({hasText:'Task total unavailable'}).waitFor()
      assert.equal(await page.locator('.task-list details, .task-evidence').count(),0)
      assert.ok(await focused(refresh))
      await replace(urls)
      assert.deepEqual(await items.allTextContents(),urls)
      assert.match(await page.locator('#task-status').innerText(),/^2 open tasks/)
    }
    assert.equal(read(path),files[path])
    assert.deepEqual(errors,[])
    console.log('PASS',...meta)
  }catch(e){console.error(meta,errors);throw e}
  finally{await page.close()}
}
const fixtures={}
try{
  for(const root of ['crm','board']){
    mkdirSync(root+'/tasks',{recursive:true})
    fixtures[root]=save(root)
  }
  for(const build of ['dev','focus']){
    if(!existsSync(build+'.html')) continue
    const html=read(build+'.html')
    for(const patched of [false,true]){
      const out=build+(patched?'-trial':'-original')
      writeFileSync('crm/vault-app/app.html',patched?trial(html):html)
      buildVoV(out)
      const snapshot=['app.js','app.css'].map(name=>read(out+'/crm-ui/'+name))
      for(const root of ['crm','board']) for(const base of ['subvaults/crm-ui/','crm-ui-fallback/'])
        for(const width of [320,1366]) await check(build,patched,out,root,base,width)
      assert.deepEqual(['app.js','app.css'].map(name=>read(out+'/crm-ui/'+name)),snapshot)
    }
  }
}finally{await browser.close()}
