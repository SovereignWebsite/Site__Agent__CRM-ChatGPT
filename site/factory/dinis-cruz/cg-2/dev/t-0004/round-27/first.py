"""Check initial overflow and focus before another key can move the drawer."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, route, uncapped):
    page = browser.new_page(viewport=dict(width=width, height=900 if uncapped else 480))
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path(variant+'.html').resolve().as_uri())
    key = page.keyboard.press
    loc = page.locator

    def enter(selector):
        loc(selector).focus()
        key('Enter')

    enter('#ask-toggle')
    loc('#ask-agent').focus()
    key('Space')
    for i in range(4):
        loc('#ask-q').fill('Question '+str(i+1))
        key('Enter')
        loc('.ask-confirm').nth(i).wait_for()
    for i in range(4):
        loc('.ask-confirm').nth(i).focus()
        key('Enter')
    key('F8')
    expect(loc('.ask-copy')).to_have_count(3)
    before = loc('.ask-copy').all_text_contents()
    copies=loc('.ask-copy')
    copy=copies.nth(1)
    assert before[1].startswith('crm/tasks/org-task0002.json\n')
    assert 'Check availability' in before[1]
    if uncapped:
        # Change only the initial height limit. Restore stock CSS at 256 px.
        copy.evaluate("e=>e.style.maxHeight='calc(100vh - 16px)'")

    def settle():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')

    def resize(h):
        page.set_viewport_size(dict(width=width,height=h))
        settle()

    if route=='review':
        key('Escape')
        enter('#fail' if width==390 else '#last')
        enter('#ask-toggle')
        expect(loc('#ask-q')).to_be_focused()
        choices=loc('.ask-copy-choices button:not(.ask-full-steps)')
        key('Tab')
        expect(choices.first).to_be_focused()
        key('Tab')
        expect(choices.nth(1)).to_be_focused()
        key('Enter')
    else:
        copy.focus()
    settle()
    node=copy.evaluate_handle('el=>el.firstChild')

    def measure(phase):
        settle()
        expect(copy).to_be_focused()
        state=copy.evaluate("""(el,node)=>{
          const drawer=document.querySelector('#ask'),p=drawer.getBoundingClientRect()
          const r=el.getBoundingClientRect()
          if(node!==el.firstChild) throw Error('Text node replaced')
          const range=document.createRange()
          range.setStart(node,0)
          range.setEnd(node,node.data.indexOf(String.fromCharCode(10)))
          const path=range.getBoundingClientRect()
          const style=getComputedStyle(el)
          return {box:el.clientHeight,max:el.scrollHeight-el.clientHeight,top:el.scrollTop,
            first:path.height>0 && path.top>=Math.max(r.top,p.top)-1 && path.bottom<=Math.min(r.bottom,p.bottom)+1
              && path.left>=Math.max(r.left,p.left)-1 && path.right<=Math.min(r.right,p.right)+1,
            gap:Math.min(r.top-p.top,p.bottom-r.bottom,r.left-p.left,p.right-r.right),
            outline:style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3,
            overflow:Math.max(el.scrollWidth-el.clientWidth,drawer.scrollWidth-drawer.clientWidth)}
        }""",node)
        print(variant,width,route,'raised' if uncapped else 'stock',phase,state,flush=True)
        assert copies.all_text_contents()==before and state['overflow']<=1
        if not (variant=='candidate' and route=='direct' and phase=='drawer-only'):
            assert state['outline'] and state['gap']>=5,state
        return state

    def jump(command):
        copy.evaluate("""el=>{
          window.done=new Promise(resolve=>{
            el.addEventListener('scrollend',()=>resolve(true),{once:true})
            setTimeout(()=>resolve(false),3000)
          })
        }""")
        key(command)
        assert page.evaluate('()=>window.done')
        state=measure(command)
        if command=='Home':
            assert state['top']<=1 and state['first']
        else:
            assert abs(state['max']-state['top'])<=1

    # Set up a valid starting position just inside the lower edge.
    copy.evaluate("""el=>{
      const p=document.querySelector('#ask')
      p.scrollTop+=el.getBoundingClientRect().bottom-p.getBoundingClientRect().bottom+12
    }""")
    initial=measure('initial')
    assert initial['first'] and initial['top']<=1
    assert (initial['max']==0)==uncapped
    resize(700 if uncapped else 300)
    stable=measure('drawer-only')
    assert stable['box']==initial['box'] and stable['top']<=1 and stable['first']
    resize(256 if uncapped else 240)
    if uncapped:
        copy.evaluate("e=>e.style.removeProperty('max-height')")
    new=measure('before-End')
    assert new['max']>2 and new['first'] and new['top']<=1
    jump('End')
    resize(200)
    end=measure('follow')
    assert abs(end['max']-end['top'])<=1
    jump('Home')
    resize(480)
    resize(200)
    home=measure('home-shrink')
    assert home['top']<=1 and home['first']
    resize(480)
    if route=='review':
        key('Tab')
        expect(loc('.ask-back-to-drafts')).to_be_focused()
        key('Enter')
        expect(choices.nth(1)).to_be_focused()
    key('Escape')
    if route=='direct':
        enter('#last')
    enter('.task-panel button')
    expect(loc('.ask-copy,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors,errors
    node.dispose()
    page.close()

if __name__=='__main__':
    variants={'candidate':'56d2c80b47b776b1','watch':'80b8101b216a59ae'}
    for name,prefix in variants.items():
        assert hashlib.sha256(Path(name+'.html').read_bytes()).hexdigest().startswith(prefix)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        failed=[]
        for variant in variants:
            for width in [320,390,1366]:
                for route in ['direct','review']:
                    for uncapped in [False,True]:
                        try:
                            trial(browser,variant,width,route,uncapped)
                        except Exception as error:
                            failed.append((variant,width,route,uncapped,str(error)))
                            for context in browser.contexts:
                                context.close()
        browser.close()
        assert not failed,failed
