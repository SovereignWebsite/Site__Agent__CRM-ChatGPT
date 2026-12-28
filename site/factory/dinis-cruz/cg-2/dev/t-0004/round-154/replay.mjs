// Appended to the round 152 fixture and its trial() helper by run.sh.
import {pathToFileURL} from 'node:url'
const refined=process.env.REFINED==='1'
const folder=process.env.PROPOSALS
const moduleAt=name=>import(pathToFileURL(folder+'/'+name+'.mjs').href)
const {captureTask,previewCaptured}=folder?await moduleAt('title-preview'):{}
const {checkDownload}=folder?await moduleAt('check-download'):{}
const addr='https://example.org/minutes'
urls.splice(0,urls.length,addr+'?edition=ONE',addr+'?edition=TWO',addr+'#part-THREE')
const out='viewer'
function checker(fixture){
  if(!folder) return ()=>{}
  const {path,files}=fixture
  const id='alpha001'
  const snap=bytes=>({list:Object.keys(files),files:{...files,[path]:bytes}})
  const original=snap(files[path])
  const base=captureTask(crm,id,original,path)
  const draft=previewCaptured(crm,id,original,base,{title:'Review dates',by:'Design',at:'2026-12-22T09:00:00Z'})
  const download=JSON.stringify({...base,text:draft.text},null,2)+'\n'
  return (bytes,expected)=>assert.equal(checkDownload(crm,id,snap(bytes),download),expected)
}
async function check(fixture,root,base,width,height){
  const {files,path}=fixture
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  const errors=[]
  page.setDefaultTimeout(8000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const ui=Object.fromEntries(['app.js','app.css'].map(n=>[base+n,read(out+'/crm-ui/'+n)]))
  const init='('+host.toString()+')('+JSON.stringify([files,ui,true]).replaceAll('<','\\u003c')+');'
  const row=page.locator('details[data-path="'+path+'"]')
  const title=row.locator('summary')
  const refresh=page.getByRole('button',{name:'Refresh tasks'})
  const list=row.getByRole('list',{name:'Evidence'})
  const badge=title.locator('.badge')
  const key=k=>page.keyboard.press(k)
  const active=el=>el.evaluate(n=>n===document.activeElement)
  const visible=el=>el.evaluate(n=>{
    const rect=n.getBoundingClientRect()
    return rect.top>=document.querySelector('#nav').getBoundingClientRect().bottom && rect.bottom<=innerHeight
  })
  const compare=checker(fixture)
  let step='load'
  try{
    await page.setContent(insert(read(out+'/loader/index.html'),'<script>','<script>'+init+'</script>'))
    await title.press('Enter')
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),base)
    const original=await list.ariaSnapshot()
    assert.equal(original.match(/Same visible address as reference 1/g)?.length,2)
    const session=await page.context().newCDPSession(page)
    const first=files[path]
    compare(first,'same base')
    const task=JSON.parse(first)
    const json=fields=>JSON.stringify({...task,...fields},null,2)+'\n'
    assert.equal(json({}),first)
    const hiddenValues=/edition=|part-THREE|part-FOUR/
    async function load(name,bytes,kind,identical=true){
      step=name
      await page.evaluate(({path,bytes})=>{
        const v=sg.vfs
        window.savedRead??=v.readText
        v.readText=async p=>{
          if(bytes===null && p.endsWith('t-0043.json')) throw Error('Missing sibling')
          return p===path && bytes!==null?bytes:savedRead(p)
        }
      },{path,bytes})
      await refresh.press('Enter')
      if(bytes===null){
        await page.locator('#task-status').filter({hasText:'Task total unavailable'}).waitFor()
        assert.ok(await active(refresh))
        assert.equal(await page.locator('.task-list details, #task-comparison').count(),0)
        return
      }
      await title.waitFor()
      assert.ok(await active(title),'selection')
      const expected={refs:refined?'References changed':'File changed',file:'File changed',
        same:refined?'Same as last read':'Same text in this copy',none:''}[kind]
      assert.equal((await badge.allTextContents()).join(''),expected)
      const {nodes}=await session.send('Accessibility.getFullAXTree')
      const node=nodes.find(n=>n.properties?.some(p=>p.name==='focused' && p.value.value) &&
        n.name?.value?.includes(task.title))
      assert.ok(node,'focused task')
      const description=node.description?.value||''
      assert.doesNotMatch(description,hiddenValues)
      if(kind==='none'){
        assert.equal(await page.locator('#task-comparison').count(),0)
        assert.doesNotMatch(description,/earlier draft|verify a save/)
      }else{
        const note=await page.locator('#task-comparison').textContent()
        assert.ok(description.includes(note))
        if(kind==='same') assert.match(note,refined?/last two reads/:/this copy only/)
        else assert.match(note,kind==='refs' && refined?/Evidence references changed/:/task file changed/)
      }
      assert.ok(await visible(title),'collapsed title')
      await key('Enter')
      if(identical) assert.equal(await list.ariaSnapshot(),original)
      assert.doesNotMatch(await row.innerText(),hiddenValues)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if(identical){
        await key('Tab')
        assert.ok(await active(list))
        await key('Escape')
        assert.ok(await active(title) && await visible(title),'return')
      }
    }
    await load('unchanged',first,'same')
    const query=json({refs:[addr+'?edition=NEW',urls[1],urls[2]]})
    const fragment=json({refs:[addr+'?edition=NEW',urls[1],addr+'#part-FOUR']})
    const order=json({refs:[...JSON.parse(fragment).refs].reverse()})
    for(const [name,bytes] of [['query',query],['fragment',fragment],['order',order]]){
      await load(name,bytes,'refs')
      compare(bytes,'source changed')
      await load(name+' again',bytes,'same')
      compare(bytes,'source changed')
    }
    await load('format',order+'\n','file')
    await load('next step',json({refs:JSON.parse(order).refs,next_step:'Review later'}),'file')
    await load('invalid list',json({refs:'invalid'}),'file',false)
    await load('valid again',first,'file')
    await load('remove',json({refs:undefined}),'refs',false)
    assert.equal(await list.count(),0)
    await load('restore',first,'refs')
    await load('failed read',null,'none')
    await load('retry',query,'none')
    compare(query,'source changed')
    assert.equal(read(path),first)
    assert.deepEqual(errors,[])
    console.log(refined?'PASS':'CONTROL',root,base,width,folder?'draft checked':'UI only')
  }catch(error){console.error(root,base,width,step,errors);throw error}
  finally{await page.close()}
}
try{
  writeFileSync('crm/vault-app/app.html',trial(read('dev.html')))
  buildVoV(out)
  for(const root of ['crm','board']){
    mkdirSync(root+'/tasks',{recursive:true})
    const fixture=save(root)
    for(const base of ['subvaults/crm-ui/','crm-ui-fallback/'])
      for(const [width,height] of [[320,568],[390,844],[683,390],[1366,780]]) await check(fixture,root,base,width,height)
  }
}finally{await browser.close()}
