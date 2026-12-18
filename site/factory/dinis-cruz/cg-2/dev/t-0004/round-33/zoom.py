"""Local Playwright comparison. Viewport and raster scale emulate 2× layout.
The script does not change browser zoom. Also check the browser's 200% command.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from navigation import fixture, targets

labels = json.loads(Path('labels.json').read_text())
sizes = [(700,501),(701,500),(701,501),(720,540),(800,600),(1366,768)]


def translated(root, linked):
    return fixture(root, linked) + """
    ;(()=>{
      const original=sg.vfs.readText
      const sections=""" + json.dumps(labels) + """
      sg.vfs.readText=async path=>{
        const raw=await original(path)
        return path==='manifest.json' && window.reorder ?
          JSON.stringify({...JSON.parse(raw),sections}) : raw
      }
    })()
    """


def check(page, root, linked, case, mode):
    page.set_default_timeout(4000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=translated(root, linked))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    key = page.keyboard.press
    refresh = page.locator('.task-panel button')
    rows = page.locator('.task-list details')
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    refresh.focus()
    key('Tab')
    key('Tab')
    expect(rows.nth(1).locator('summary')).to_be_focused()
    key('Enter')
    key('Shift+Tab')
    key('Shift+Tab')
    expect(refresh).to_be_focused()
    page.evaluate('mode=>startTrial(mode)', mode)
    key('Enter')
    page.wait_for_function('window.delay.waiting')
    page.locator('#ask-toggle').focus()
    target = page.locator(targets[case])
    for _ in range(36):
        if target.evaluate('el=>el===document.activeElement'):
            break
        key('Tab')
    expect(target).to_be_focused()
    page.evaluate('delay.release()')
    expect(page.locator('#task-status')).to_contain_text(
        '2 open tasks' if mode == 'same' else 'total unavailable')
    expect(rows).to_have_count(2 if mode == 'same' else 0)
    expect(page.locator('nav button')).to_have_count(len(labels))
    for i, section in enumerate(labels):
        expect(page.locator('nav button').nth(i)).to_contain_text(section['title'])
    await_layout = """async()=>{await document.fonts.ready
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))}"""
    page.evaluate(await_layout)
    # Do not use scroll_into_view or locator screenshots before measuring.
    return target.evaluate("""el=>{
      const nav=document.querySelector('nav'),nr=nav.getBoundingClientRect()
      const r=el.getBoundingClientRect(), x=r.left+r.width/2
      const hits=[r.top+1,r.top+r.height/2,r.bottom-1]
        .map(y=>el.contains(document.elementFromPoint(x,y)))
      const inNav=nav.contains(el)
      const clear=inNav||r.top>=nr.bottom+5||r.bottom<=nr.top-5
      const fits=r.left>=5&&r.top>=5&&r.right<=innerWidth-5&&r.bottom<=innerHeight-5
      const overflow=document.documentElement.scrollWidth>innerWidth+1
      return {focus:el===document.activeElement,hits,clear,fits,overflow,
        sticky:getComputedStyle(nav).position==='sticky',height:nr.height,
        top:r.top,bottom:r.bottom,width:innerWidth,viewportHeight:innerHeight}
    }""")


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ['isolated','compact']:
            flags = total = 0
            for w,h in sizes:
                context = browser.new_context(viewport={'width':w,'height':h}, device_scale_factor=2)
                for linked in [False, True]:
                    for case in ['card','people','files']:
                        for mode in ['same','offline']:
                            page = context.new_page()
                            try:
                                state = check(page, Path(build)/'vov', linked, case, mode)
                                ok = all(state[k] for k in ['focus','clear','fits'])
                                ok = ok and all(state['hits']) and not state['overflow']
                                print(build, linked, case, mode, 'PASS' if ok else 'CHECK',
                                      json.dumps(state), flush=True)
                                flags += int(not ok)
                                total += 1
                            except Exception:
                                print('Interrupted', build, linked, w, h, case, mode)
                                raise
                            finally:
                                page.close()
                context.close()
            print(build, total, 'trials', flags, 'flags')
        browser.close()
