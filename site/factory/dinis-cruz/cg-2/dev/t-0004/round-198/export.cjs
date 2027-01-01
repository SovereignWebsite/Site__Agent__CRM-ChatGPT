const { fs, path, assert, tmp, host, linked, namedDone } = require('./setup.cjs')

// Stringified into the local file before the upstream loader runs.
function rehearsal() {
  const prevent = e => { e.preventDefault(); e.stopImmediatePropagation() }
  document.addEventListener('submit', prevent, true)
  document.addEventListener('click', e => {
    if (e.target.closest('a, #ask-go, #ask-hello, #ask-download')) prevent(e)
  }, true)
  document.addEventListener('keydown', e => {
    if (e.target.id === 'ask-q' && e.key === 'Enter' && !e.shiftKey) prevent(e)
  }, true)
  // Upstream refresh can re-enable the submit button after focus.
  const disableActions = () => {
    for (const button of document.querySelectorAll('#ask-go,#ask-hello,#ask-download')) {
      if (!button.disabled) button.disabled = true
    }
  }
  new MutationObserver(disableActions).observe(document.getElementById('ask'), {
    childList:true, subtree:true, attributes:true, attributeFilter:['disabled']
  })
  let seeded = false
  document.addEventListener('focus', e => {
    const q = e.target
    if (q.id !== 'ask-q' || seeded) return
    seeded = true
    q.value = 'Sample words for a long question. '.repeat(25) + 'Example'
    q.dispatchEvent(new Event('input', {bubbles:true}))
    q.setSelectionRange(q.value.length - 1, q.value.length, 'backward')
    q.scrollTop = q.scrollHeight
    disableActions()
  }, true)
}

async function build() {
  const data = await namedDone('board')
  assert.deepEqual(Object.keys(data).sort(), ['board/tasks/t-0042.json','board/tasks/t-0043.json','manifest.json'])
  const read = file => fs.readFileSync(path.join(tmp,'watched','vov',file),'utf8')
  const assets = Object.fromEntries(['app.css','app.js','version.json'].map(name => [linked + name,read('crm-ui/' + name)]))
  // The mock always supplies its own records. Omit the unrelated embedded demo
  // and published signature roster so the portable file carries only this exercise.
  const js = linked + 'app.js'
  assets[js] = assets[js].replace(/^const DEMO = .*;$/m, 'const DEMO = {};')
    .replace(/^const KEYS = .*;$/m, 'const KEYS = [];')
  assert.ok(assets[js].includes('const DEMO = {};') && assets[js].includes('const KEYS = [];'))
  assert.doesNotMatch(assets[js], /sgit_public_read_[a-f0-9]{64}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[km]1\.[A-Za-z0-9_.-]{60,}/)
  const args = JSON.stringify([data,assets,true]).replaceAll('<','\\u003c')
  const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">'
  const intro = '<div style="padding:12px 16px;background:#173f40;color:white;font:16px/1.45 system-ui"><strong>Offline practice</strong> · Open Ask, then rotate your phone. Check the selected e in Example. Sending is disabled.</div>'
  const bootstrap = '<script>('+host.toString()+')('+args+');('+rehearsal.toString()+')();</script>'
  const loader = read('loader/index.html')
  assert.equal(loader.split('<script>').length,2)
  const output = loader.replace('<head>', () => '<head>'+policy)
    .replace('<body>', () => '<body>'+intro)
    .replace(/<footer>.*?<\/footer>/, '<footer>Made-up tasks only. Reload to reset the sample draft.</footer>')
    .replace('<script>', () => bootstrap+'<script>')
  assert.ok(output.includes(policy) && output.includes(intro))
  fs.writeFileSync(process.env.PHONE_OUTPUT,output,{flag:'wx'})
}
build().catch(e => {console.error(e);process.exitCode=1})
