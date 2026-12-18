"""Test focus release without activating speech, replay or export."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, route, label):
    page = browser.new_page(viewport=dict(width=width, height=480))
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
    expect(copy).to_be_focused()
    # Move to End before Tab. A stale copy callback would follow the bottom.
    previous=copy.evaluate('e=>{e.scrollTop=e.scrollHeight; return e.scrollTop}')
    assert previous>1
    settle()
    names=['Read aloud','Replay','Export the log']
    if route=='review':
        names.insert(0,'Back to drafts')
    turn=loc('.ask-agent-turn').nth(1)
    for name in names:
        key('Tab')
        target=turn.get_by_role('button',name=name,exact=True)
        expect(target).to_be_focused()
        if name==label:
            break
    settle()
    # Instrument the former copy only after the new control owns focus.
    copy.evaluate("""el=>{
      const scroll=el.scrollIntoView.bind(el), focus=el.focus.bind(el)
      window.oldCalls=[]
      el.scrollIntoView=(...args)=>{window.oldCalls.push('scroll');return scroll(...args)}
      el.focus=(...args)=>{window.oldCalls.push('focus');return focus(...args)}
    }""")
    target.evaluate("""el=>{
      const p=document.querySelector('#ask')
      p.scrollTop+=el.getBoundingClientRect().bottom-p.getBoundingClientRect().bottom+12
    }""")
    settle()
    for height in [480,300,200]:
        if height!=480:
            resize(height)
        # No focus or keyboard repair before taking this reading.
        state=target.evaluate("""el=>{
          const p=document.querySelector('#ask'),r=el.getBoundingClientRect(),b=p.getBoundingClientRect()
          const style=getComputedStyle(el)
          return {active:el===document.activeElement,oldCalls:window.oldCalls,
            top:document.querySelectorAll('.ask-copy')[1].scrollTop,
            bottom:b.bottom-r.bottom,outer:p.scrollTop,
            gap:Math.min(r.top-b.top,b.bottom-r.bottom,r.left-b.left,b.right-r.right),
            outline:style.outlineStyle!=='none'&&parseFloat(style.outlineWidth)>=3,
            overflow:p.scrollWidth-p.clientWidth}
        }""")
        print(variant,width,route,label,height,state,flush=True)
        assert state['active'] and state['oldCalls']==[], state
        assert abs(state['top']-previous)<=1 and copies.all_text_contents()==before
        assert state['overflow']<=1 and state['outline']
        if height==480:
            assert abs(state['bottom']-12)<=1,state
        if variant=='actions' or label=='Back to drafts' or height==480:
            assert state['gap']>=5,state
    # Shift+Tab through controls without invoking them.
    for _ in range(names.index(label)+1):
        key('Shift+Tab')
    expect(copy).to_be_focused()
    settle()
    assert abs(copy.evaluate('el=>el.scrollTop')-previous)<=1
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
    page.close()

if __name__=='__main__':
    variants={'revised':'af906c13f7ebe343','actions':'72e0ae1cdf3f62c9'}
    for name,prefix in variants.items():
        assert hashlib.sha256(Path(name+'.html').read_bytes()).hexdigest().startswith(prefix)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        failed=[]
        for variant in variants:
            for width in [320,390,1366]:
                for route in ['direct','review']:
                    labels=['Read aloud','Replay','Export the log']
                    if route=='review':
                        labels.append('Back to drafts')
                    for label in labels:
                        try:
                            trial(browser,variant,width,route,label)
                        except Exception as error:
                            failed.append((variant,width,route,label,str(error)))
                            for context in browser.contexts:
                                context.close()
        browser.close()
        assert not failed,failed
