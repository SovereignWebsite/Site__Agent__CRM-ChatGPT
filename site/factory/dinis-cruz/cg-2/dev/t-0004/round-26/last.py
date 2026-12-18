"""Check the last field, closing brace and keyboard recovery in local viewers."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, mode, draft, zoom):
    page = browser.new_page(viewport=dict(width=width, height=480))
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path(variant+'.html').resolve().as_uri())
    if zoom==2:
        page.evaluate('document.body.style.zoom=2')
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
    close = width==390
    if close:
        enter('.ask-head button')
    else:
        key('Escape')
    expect(loc('#ask-toggle')).to_be_focused()
    enter('#fail' if close else '#last')
    enter('#ask-toggle')
    expect(loc('#ask-q')).to_be_focused()
    group = loc('.ask-copy-choices details')
    choices = loc('.ask-copy-choices button:not(.ask-full-steps)')
    target = choices.nth(3-draft)
    expand = loc('.ask-full-steps')
    copies = loc('.ask-copy')
    back = loc('.ask-back-to-drafts')
    steps = ['Review '+'W'*600+' [hidden]', 'Check availability', 'Review '+'W'*1100+' [hidden]']

    def tab(control, reverse=False):
        key('Shift+Tab' if reverse else 'Tab')
        expect(control).to_be_focused()

    def settle():
        page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))')

    tab(choices.first)
    tab(choices.nth(1))
    tab(group.locator('summary'))
    key('Enter')
    tab(group.locator('button'))
    tab(expand)
    if mode!='compact':
        key('Enter')
        expect(expand).to_have_attribute('aria-expanded','true')
        if mode=='shortened':
            key('Space')
            expect(expand).to_have_attribute('aria-expanded','false')
    tab(group.locator('button'), True)
    if draft==3:
        tab(group.locator('summary'), True)
        tab(choices.nth(1), True)
        tab(choices.first, True)
    expect(target).to_be_focused()
    key('Enter')
    copy = copies.nth(draft-1)
    expect(copy).to_be_focused()
    settle()
    assert steps[draft-1] in before[draft-1]
    # Check the final history entry, even if it wraps to another line.
    node = copy.evaluate_handle("el=>el.firstChild")

    def measure(label):
        settle()
        expect(copy).to_be_focused()
        state = copy.evaluate("""(el,n)=>{
          const p=document.querySelector('#ask'), panel=p.getBoundingClientRect()
          const r=el.getBoundingClientRect(), text=n.data
          const at=text.lastIndexOf('"by": '), end=text.indexOf(String.fromCharCode(10),at)
          if(n!==el.firstChild || at<0 || end<0 || !text.endsWith('}')) throw Error('Recheck final field')
          function visible(start,stop) {
            const a=document.createRange()
            a.setStart(n,start)
            a.setEnd(n,stop)
            const rects=Array.from(a.getClientRects())
            return rects.length>0 && rects.every(c=>c.height>0 &&
              c.top>=Math.max(r.top,panel.top)-1 && c.bottom<=Math.min(r.bottom,panel.bottom)+1 &&
              c.left>=Math.max(r.left,panel.left)-1 && c.right<=Math.min(r.right,panel.right)+1)
          }
          const style=getComputedStyle(el)
          return {distance:el.scrollHeight-el.clientHeight-el.scrollTop,top:el.scrollTop,
            field:visible(at,end),valueEnd:visible(end-2,end-1),brace:visible(text.length-1,text.length),
            clearance:Math.min(r.top-panel.top,panel.bottom-r.bottom,r.left-panel.left,panel.right-r.right),
            outline:style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3,
            overflow:Math.max(el.scrollWidth-el.clientWidth,p.scrollWidth-p.clientWidth)}
        }""",node)
        print(variant,width,zoom,mode,draft,label,state,flush=True)
        assert state['outline'] and state['clearance']>=5*zoom and state['overflow']<=1, state
        assert copies.all_text_contents()==before
        return state

    def jump(command):
        # Issue keys only when the copy has room to move.
        if copy.evaluate("e=>e.scrollHeight>e.clientHeight+2") is False:
            raise AssertionError('Long copy expected')
        copy.evaluate("""el=>{
          window.jumpDone = new Promise(resolve=>{
            el.addEventListener('scrollend',()=>resolve(true),{once:true})
            setTimeout(()=>resolve(false),3000)
          })
        }""")
        key(command)
        assert page.evaluate('() => window.jumpDone'),command
        state=measure(command)
        if command=='End':
            assert abs(state['distance'])<=1 and state['brace'],state
        elif command=='Home':
            assert abs(state['top'])<=1,state
        return state

    jump('End')
    for height in [480,320,256,249,240,200]:
        page.set_viewport_size(dict(width=width,height=height))
        state=measure(height)
        if variant=='anchored':
            assert abs(state['distance'])<=1 and state['brace'],state
    # A visible brace alone cannot establish that the last field is readable.
    if not state['field']:
        for _ in range(8):
            if state['top']<=1:
                break
            state=jump('ArrowUp')
            if state['field']:
                break
        assert state['field'],state
    jump('Home')
    jump('End')
    page.set_viewport_size(dict(width=width,height=480))
    state=measure('restore')
    assert state['field'] and state['brace'],state
    # Moving off the bottom must release it before the next shrink.
    jump('Home')
    page.set_viewport_size(dict(width=width,height=200))
    assert abs(measure('home-shrink')['top'])<=1
    page.set_viewport_size(dict(width=width,height=480))
    settle()
    node.dispose()
    tab(back)
    group.evaluate('el=>el.open=false')
    key('Enter')
    settle()
    expect(target).to_be_focused()
    if draft==1:
        assert group.evaluate('el=>el.open')
    assert copies.all_text_contents()==before
    key('Escape')
    enter('.task-panel button')
    expect(loc('.ask-copy,.ask-step-detail,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors,errors
    page.close()

if __name__=='__main__':
    variants={'adapted':'d248d7ab08dcfdf1','anchored':'a566549965e5ad4a'}
    for name,prefix in variants.items():
        assert hashlib.sha256(Path(name+'.html').read_bytes()).hexdigest().startswith(prefix)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        failed=[]
        for variant in variants:
            for width,zoom in [(320,1),(390,1),(1366,1),(1366,2)]:
                for mode in ['expanded','compact','shortened']:
                    for draft in [1,3]:
                        try:
                            trial(browser,variant,width,mode,draft,zoom)
                        except Exception as error:
                            failed.append((variant,width,zoom,mode,draft,str(error)))
                            for context in browser.contexts:
                                context.close()
        browser.close()
        assert not failed,failed
