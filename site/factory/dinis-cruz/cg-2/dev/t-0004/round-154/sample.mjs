// Offline walkthrough. Only the synthetic read response changes.
import {pathToFileURL} from 'node:url'
function scenario(path){
  const {readText}=sg.vfs
  const button=document.querySelector('#edition')
  const status=document.querySelector('#edition-status')
  button.onclick=()=>{
    sg.vfs.readText=async p=>{
      const text=await readText(p)
      if(p!==path) return text
      const task=JSON.parse(text)
      task.refs[1]='https://example.org/minutes?edition=NEW'
      return JSON.stringify(task,null,2)+'\n'
    }
    status.textContent='Edition changed in memory. Refresh tasks, reopen the task and refresh again.'
    button.setAttribute('aria-disabled','true')
    button.onclick=null
  }
}
try{
  urls.splice(0,urls.length,...['?edition=ONE','?edition=TWO','#part-THREE'].map(s=>'https://example.org/minutes'+s))
  mkdirSync('crm/tasks',{recursive:true})
  const {files,path}=save('crm')
  writeFileSync('crm/vault-app/app.html',trial(read('dev.html')))
  buildVoV('viewer')
  const ui=Object.fromEntries(['app.js','app.css'].map(n=>['subvaults/crm-ui/'+n,read('viewer/crm-ui/'+n)]))
  const init='('+host.toString()+')('+JSON.stringify([files,ui,true]).replaceAll('<','\\u003c')+');('+scenario.toString()+')('+JSON.stringify(path)+');'
  const policy="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
  const panel=`<section style="padding:12px 16px;background:var(--chip)" aria-label="Refresh practice">
  <strong>Offline practice · synthetic records</strong>
  <p id="edition-status" role="status" style="margin:4px 0">Open “Offer two pilot dates”. Change the hidden edition below, then choose Refresh tasks.</p>
  <button type="button" class="link" style="min-height:44px" id="edition">Change hidden edition</button>
  </section>`
  let html=insert(read('viewer/loader/index.html'),'<nav id="nav"',panel)
  html=insert(html,'<title>', '<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
  html=insert(html,'<script>','<script>'+init+'</script>')
  html=html.replace(/<footer>.*?<\/footer>/,'<footer>Reload to start over. No changes are saved or sent.</footer>')
  writeFileSync(process.env.SAMPLE,html,{flag:'wx'})
  const url=pathToFileURL(process.env.SAMPLE).href
  for(const [width,height] of [[320,568],[683,390],[1366,780]]){
    const page=await browser.newPage({offline:true,viewport:{width,height}})
    page.setDefaultTimeout(6000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url()!==url) errors.push('unexpected request')})
    await page.goto(url)
    const row=page.locator('details[data-path="'+path+'"]')
    const title=row.locator('summary')
    const list=row.locator('ol')
    await title.press('Enter')
    const initial=await list.ariaSnapshot()
    assert.match(initial,/Same visible address as reference 1/)
    await page.locator('#edition').press('Enter')
    const revised=JSON.parse(await page.evaluate(p=>sg.vfs.readText(p),path))
    assert.deepEqual(revised,{...JSON.parse(files[path]),refs:[urls[0],'https://example.org/minutes?edition=NEW',urls[2]]})
    const expected=process.env.REFINED==='1'?['References changed','Same as last read']:['File changed','Same text in this copy']
    for(const label of expected){
      await page.getByRole('button',{name:'Refresh tasks'}).press('Enter')
      assert.equal(await title.locator('.badge').textContent(),label)
      assert.ok(await title.evaluate(n=>n===document.activeElement))
      await page.keyboard.press('Enter')
      assert.equal(await list.ariaSnapshot(),initial)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.reload()
    await title.waitFor()
    assert.equal(await title.locator('.badge').count(),0)
    assert.equal(await page.evaluate(p=>sg.vfs.readText(p),path),files[path])
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Sample passed',width)
  }
}finally{await browser.close()}
