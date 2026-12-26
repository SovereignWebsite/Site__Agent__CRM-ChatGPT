// Create offline exercises from the disposable Tool build. No vault input.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {splitFixture} from './split-fixture.mjs'
import host from './host.cjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {fileFocus,rapid} from './interaction.mjs'

const read=name=>readFileSync('main/'+name,'utf8')
const loader=read('loader/index.html')
const ui={'subvaults/crm-ui/app.css':read('crm-ui/app.css'),'subvaults/crm-ui/app.js':read('crm-ui/app.js')}
assert.equal(loader.split('<script>').length,2)
assert.ok(ui['subvaults/crm-ui/app.js'].includes("name: 'crm-overview-task'"))
mkdirSync('phone')
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const errors=[]
try {
  for(const root of ['crm','board']) for(const revision of ['r2','r3']){
    const {path,files}=splitFixture(root)
    const task=JSON.parse(files[path])
    task.title='Confirm Monday'
    task.x_evidence.revision=revision
    files[path]=JSON.stringify(task,null,2)+'\n'
    const label='Offline practice · '+root+' · '+revision
    files['manifest.json']=JSON.stringify({...JSON.parse(files['manifest.json']),name:label})
    const args=JSON.stringify([files,ui,true]).replaceAll('<','\\u003c')
    const init='('+host.toString()+')('+args+');window.sg.app.vaultId="alpha001";'
    const html=loader.replace('<title>CRM vault</title>',()=>'<title>'+label+'</title>')
      .replace('<head>',()=>`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`)
      .replace('<script>',()=>'<script>'+init+'<\/script>\n<script>')
      .replace(/<footer>.*?<\/footer>/,()=>'<footer>Offline exercise with synthetic files. Nothing is saved or sent.</footer>')
    const file='phone/'+root+'-'+revision+'.html'
    writeFileSync(file,html,{flag:'wx'})
    const url=pathToFileURL(file).href
    for(const [width,height] of [[320,568],[390,844],[760,390],[1366,780]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,offline:true})
      page.setDefaultTimeout(4500)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
      await page.goto(url)
      const rows=page.locator('details[data-path]')
      await rows.first().waitFor()
      assert.ok((await page.locator('#title').innerText()).includes(label))
      await rapid(rows,false,false)
      const target=page.locator('details[data-path="'+path+'"]')
      await target.locator('summary').tap()
      assert.ok(await target.evaluate(el=>el.open))
      await page.locator('#nav [data-view="files"]').tap()
      await page.getByLabel('Filter files').fill('t-0042')
      await page.getByRole('button',{name:path,exact:true}).tap()
      await fileFocus(page,path,false)
      assert.deepEqual(JSON.parse(await page.locator('main pre').innerText()),task)
      assert.deepEqual(errors,[])
      await page.close()
    }
    console.log(file,'passed four viewports')
  }
} finally {await browser.close()}
