const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const root=path.resolve(process.argv[2])
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const p=await browser.newPage({viewport:{width:320,height:683}})
    const files=['/round-168/index.html','/round-168/result.mjs','/round-168/practice.mjs','/round-167/readback.mjs']
    await p.route('**/*',r=>{
      const f=new URL(r.request().url()).pathname
      return files.includes(f)?r.fulfill({path:path.join(root,f),
        contentType:f.endsWith('.html')?'text/html':'text/javascript'}):r.abort()
    })
    await p.addInitScript(()=>{
      window.moves=[]
      const original=window.scrollBy.bind(window)
      window.scrollBy=options=>{window.moves.push(options.top);original(options)}
    })
    await p.goto('https://practice.invalid/round-168/index.html')
    const button=p.locator('button')
    await button.click()
    await settle(p)
    await p.evaluate(()=>window.scrollTo(0,0))
    await p.setViewportSize({width:320,height:620})
    await settle(p)
    assert.equal(await p.evaluate(()=>scrollY),0)
    await button.focus()
    await p.setViewportSize({width:683,height:320})
    await settle(p)
    assert.ok(await button.evaluate(b=>b===document.activeElement))
    await p.selectOption('[name=root]','board')
    await p.setViewportSize({width:320,height:683})
    await settle(p)
    assert.ok(await p.locator('section').isHidden())
    assert.deepEqual(await p.evaluate(()=>window.moves),[])
    // A long reason cannot fit together with the result. Keep the text scrollable.
    await p.evaluate(()=>document.querySelector('#draft').textContent='Practice '.repeat(150))
    await button.click()
    await settle(p)
    await p.setViewportSize({width:683,height:320})
    await settle(p)
    assert.ok(await p.locator('section').evaluate(s=>s===document.activeElement &&
      s.getBoundingClientRect().top>=6 && s.getBoundingClientRect().bottom<=innerHeight-6))
    assert.equal(await p.locator('#draft').textContent(),'Practice '.repeat(150))
    assert.ok(await p.evaluate(()=>window.moves.length>0))
    console.log('PASS manual scroll, other focus, hidden result, long draft')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
