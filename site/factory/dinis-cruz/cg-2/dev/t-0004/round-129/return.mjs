import assert from 'node:assert/strict'

// The full path must win over display order, a shared basename or a partial hit.
export async function checkReturn(app,path,record,original,extended){
  const filter=app.getByLabel('Filter files')
  const rows=app.locator('main table button.link')
  const back=app.locator('main .crumbs button')
  const nav=app.locator('#nav [data-view="files"]')
  const file=p=>app.getByRole('button',{name:p,exact:true})
  const note=app.locator('#file-return-note')
  const reads=()=>app.evaluate(()=>[window.__lists.length,window.textReads])
  async function visible(target){
    assert.ok(await target.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return el===document.activeElement &&
        box.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
        box.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
    }),'Focus missing or obscured')
  }
  async function returnToList(query,expected,count){
    const before=await reads()
    await back.press('Enter')
    assert.deepEqual(await reads(),before,'Back must not read the vault')
    assert.equal(await filter.inputValue(),query)
    assert.equal(await rows.count(),count)
    assert.equal(await note.count(),expected?0:1)
    if(!expected) assert.equal(await filter.getAttribute('aria-describedby'),'file-return-note')
    await visible(expected?file(expected):filter)
  }
  // The calling replay already pressed Shift+Tab from the task-file heading.
  assert.ok(await back.evaluate(b=>b===document.activeElement))
  if(original){
    await back.press('Enter')
    assert.equal(await filter.inputValue(),'')
    assert.equal(await rows.count(),3)
    assert.equal(await app.evaluate(()=>document.activeElement.tagName),'BODY')
    return
  }
  await returnToList('t-0042',path,1)
  await file(path).press('Enter')
  await returnToList('t-0042',path,1)
  await nav.press('Enter')
  assert.equal(await filter.inputValue(),'')
  assert.equal(await rows.count(),3)
  const raw='  TASKS/  '
  await filter.fill(raw)
  await file(path).press('Enter')
  await returnToList(raw,path,2)
  if(!extended) return

  // In a disposable host only, install a new listing before Back. Use the
  // viewer's real loader to replace the snapshot, never modify its DOM rows.
  for(const mode of ['removed','renamed','moved','revised']){
    const destination=mode==='moved'?path.replace(/^(board|crm)/,x=>x==='board'?'crm':'board'):
      mode==='renamed'?path.replace('t-0042.json','t-0042-copy.json'):path
    const query=mode==='moved'?'t-0042':'  T-0042  '
    await filter.fill(query)
    await file(path).press('Enter')
    const next=structuredClone(record)
    if(mode==='revised') next.x_evidence.revision='r4'
    if(mode==='renamed') next.id='t-0042-copy'
    await app.evaluate(async ({path,destination,mode,next})=>{
      const vfs=window.sg.vfs
      const {list,readText}=vfs
      window.undoFixture=async ()=>{
        Object.assign(vfs,{list,readText})
        delete window.undoFixture
        await start()
      }
      const text=JSON.stringify(next,null,2)+'\n'
      vfs.list=async prefix=>(await list(prefix)).flatMap(entry=>{
        if(entry.path!==path) return [entry]
        if(mode==='removed') return []
        return [{...entry,path:destination,name:destination,size:text.length}]
      })
      vfs.readText=async p=>{
        if(p!==destination || mode==='removed') return readText(p)
        window.textReads++
        return text
      }
      await start()
    },{path,destination,mode,next})
    const same=mode==='revised'
    await returnToList(query,same?path:null,mode==='removed'?0:1)
    if(mode!=='removed') assert.equal(await rows.first().textContent(),destination)
    if(same){
      await file(path).press('Enter')
      assert.deepEqual(JSON.parse(await app.locator('main pre').innerText()),next)
      await returnToList(query,path,1)
    }else{
      await filter.fill('t-0043')
      assert.equal(await note.count(),0)
      assert.equal(await filter.getAttribute('aria-describedby'),null)
      assert.equal(await rows.count(),1)
    }
    await app.evaluate(()=>window.undoFixture())
  }
}
