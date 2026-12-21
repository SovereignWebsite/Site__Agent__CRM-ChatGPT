// Run from the disposable directory after building target/vov.
// Uses the existing inline viewer and its linked loader. No hosted calls.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
function read(path, sha) {
  const data = readFileSync(path, 'utf8');
  assert.ok(createHash('sha256').update(data).digest('hex').startsWith(sha), path);
  return data;
}
const root = 'target/vov/';
const ui = root + 'crm-ui/';
const fixture = JSON.parse(read('team/data.json','bd38e6ffcf5357bf')).files;
const tasks = Object.fromEntries(Object.entries(fixture).filter(([p])=>p.startsWith('crm/tasks/')));
assert.equal(Object.keys(tasks).length, 2);
const css = read(ui + 'app.css', '41a57286a5a54269');
const js = read(ui + 'app.js', 'b59bd62cc83f89a8');
read(root + 'loader/index.html','0409f435dba4d16d');
read(ui + 'index.html','9e9e8890937d8b16');

async function session(browser, width, height, linked) {
  const p = await browser.newPage({viewport:{width,height},colorScheme:width===390?'dark':'light'});
  const tag = width + (linked ? ' linked' : ' direct');
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', e=>errors.push(e.message));
  const url = pathToFileURL(resolve(root + (linked?'loader/':'crm-ui/') + 'index.html')).href;
  await p.route('**/*', r=>r.request().url()===url?r.continue():r.abort());
  await p.addInitScript(({tasks,js,css})=>{
    window.attempt = 0;
    window.calls = 0;
    window.sg = {
      app:{writable:false},
      vfs:{
        list:async ()=>{
          window.attempt++;
          const paths = Object.keys(tasks);
          if (window.attempt!==2) paths.push('manifest.json');
          return paths.map(path=>({path}));
        },
        readText:async path=>{
          if (path==='manifest.json') {
            if (window.attempt===1) throw Error('synthetic read failure');
            return JSON.stringify({schema:'crm.vault/1',synthetic:true,name:'Sample',owner:'Design',layout:'board/1',confidential:false});
          }
          return JSON.stringify(tasks[path]);
        }
      },
      llm:{available:async()=>({ok:true}),models:async()=>[],chat:async()=>{window.calls++;throw Error('unexpected submission');}},
      loadCss:async path=>{
        if (path!=='subvaults/crm-ui/app.css') throw Error('wrong CSS source');
        const el=document.createElement('style'); el.textContent=css; document.head.append(el);
      },
      loadJs:async path=>{
        if (path!=='subvaults/crm-ui/app.js') throw Error('wrong JS source');
        const el=document.createElement('script'); el.textContent=js; document.body.append(el);
      }
    };
  },{tasks,js,css});
  await p.goto(url);
  const retry=p.getByRole('button',{name:'Retry opening vault',exact:true});
  await retry.waitFor();
  if (linked) assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/');
  await p.keyboard.press('Tab');
  for (const attempt of [1,2]) {
    const data=await retry.evaluate((el,zoom)=>{
      el.style.fontSize=zoom?'200%':'';
      const rect=el.getBoundingClientRect(), style=getComputedStyle(el);
      return {width:rect.width,height:rect.height,focus:document.activeElement===el,
        outline:style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3,
        fits:rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight &&
          document.documentElement.scrollWidth<=innerWidth,
        disabled:document.getElementById('ask-toggle').disabled,attempt:window.attempt};
    },attempt===2);
    console.log(tag, data);
    assert.equal(data.attempt,attempt);
    assert.ok(data.width>=44 && data.height>=44 && data.focus && data.outline && data.fits && data.disabled,tag);
    const prior=await retry.elementHandle();
    await p.keyboard.press('Enter');
    await prior.waitForElementState('hidden');
  }
  await p.waitForFunction(()=>document.activeElement?.id==='ask-toggle');
  assert.equal(await p.locator('.task-list summary').count(),2);
  assert.deepEqual(await p.evaluate(()=>[window.attempt,window.calls]),[3,0]);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
  try {
    for (const [w,h] of [[320,568],[390,844],[1366,900]]) {
      for (const linked of [false,true]) await session(browser,w,h,linked);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
