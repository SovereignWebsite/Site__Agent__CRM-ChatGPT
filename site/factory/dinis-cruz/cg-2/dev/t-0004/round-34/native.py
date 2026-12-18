"""Use real Chromium tab zoom in a disposable Playwright profile.
Only run on trusted local fixture exports. No user profile or live vault.
"""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from zoom import translated, targets, labels

# This URL is fulfilled entirely in memory. All other page requests abort.
URL = 'https://queue.invalid/'
SIZES = [(700,501),(701,500),(701,501),(720,540)]


def helper(path):
    path.mkdir()
    manifest = {'manifest_version':3, 'version':'1.0', 'name':'Local zoom check',
                'background':{'service_worker':'worker.js'}}
    (path/'manifest.json').write_text(json.dumps(manifest))
    (path/'worker.js').write_text('chrome.runtime.onInstalled.addListener(()=>{})')
    (path/'control.html').write_text('<title>Local zoom check</title>')


def zoom(control, page, factor):
    page.bring_to_front()
    value = control.evaluate("""async factor=>{
      const tabs=await chrome.tabs.query({active:true,currentWindow:true})
      if(tabs.length!==1)throw Error('One foreground tab required')
      const id=tabs[0].id
      if(id===(await chrome.tabs.getCurrent()).id)throw Error('Fixture not foreground')
      await chrome.tabs.setZoom(id,factor)
      return chrome.tabs.getZoom(id)
    }""", factor)
    if value != factor:
        raise RuntimeError(f'Browser reported {value} instead of {factor}')


def trial(control, page, build, linked, w, h, case, mode):
    root = Path(build)/'vov'
    content = (root/('loader' if linked else 'crm-ui')/'index.html').read_bytes()
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.fulfill(body=content, content_type='text/html; charset=utf-8')
               if r.request.url == URL and r.request.is_navigation_request() else r.abort())
    page.add_init_script(script=translated(root, linked))
    page.set_viewport_size({'width':2*w, 'height':2*h})
    page.goto(URL)
    zoom(control,page,1)
    page.wait_for_function('([w,h])=>innerWidth===2*w && innerHeight===2*h',arg=[w,h])
    initial = page.evaluate('devicePixelRatio')
    zoom(control,page,2)
    page.wait_for_function("""([w,h,d])=>innerWidth===w && innerHeight===h &&
      Math.abs(devicePixelRatio/d-2)<0.01 && visualViewport.scale===1""",arg=[w,h,initial])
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
    if build == 'queue' and mode == 'same':
        expect(page.locator('.task-identity')).to_have_count(2)
        expect(rows.first.locator('summary')).to_contain_text('t-0043 · Owner Dev · Waiting on Design')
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


def run(context):
    worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
    control = context.pages[0] if context.pages else context.new_page()
    control.goto(worker.url.rsplit('/',1)[0]+'/control.html')
    for build in ['isolated','compact','queue']:
        total = flags = 0
        for w,h in SIZES:
            for linked in [False,True]:
                for case in ['card','people','files']:
                    for mode in ['same','offline']:
                        page = context.new_page()
                        try:
                            state = trial(control,page,build,linked,w,h,case,mode)
                            if (state['width'],state['viewportHeight']) != (w,h):
                                raise RuntimeError('Viewport changed')
                            ok = all(state[k] for k in ['focus','clear','fits'])
                            ok = ok and all(state['hits']) and not state['overflow']
                            print(build,linked,case,mode,'PASS' if ok else 'CHECK',
                                  json.dumps(state),flush=True)
                            flags += int(not ok)
                            total += 1
                        except Exception:
                            print('Incomplete',build,linked,w,h,case,mode)
                            raise
                        finally:
                            page.close()
        print(build,total,'native zoom trials',flags,'flags')


if __name__=='__main__':
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        root = Path(folder).resolve()
        ext = root/'zoom'
        helper(ext)
        context = pw.chromium.launch_persistent_context(
            str(root/'profile'),channel='chromium',executable_path=os.getenv('CHROMIUM') or None,
            headless=True,args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
        try:
            run(context)
        finally:
            context.close()
