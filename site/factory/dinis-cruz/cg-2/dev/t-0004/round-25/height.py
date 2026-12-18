"""Track a character inside a long draft during height-only Chromium resizes."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, mode, draft):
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
    # Anchor by text node and UTF-16 offset, never by matching repeated glyphs.
    anchor = copy.evaluate_handle("""el => {
      const text=el.firstChild, start=text.data.indexOf('W'.repeat(100))
      if(start<0 || text.nextSibling || el.scrollHeight<=el.clientHeight) throw Error('Expected one long text node')
      const offset=start+Math.floor(text.data.match(/W{100,}/)[0].length*0.4)
      const range=document.createRange()
      range.setStart(text,offset)
      range.setEnd(text,offset+1)
      el.scrollTop += range.getBoundingClientRect().top-el.getBoundingClientRect().top-36
      return {text,offset,range}
    }""")
    settle()
    first = copy.evaluate('el=>el.scrollTop')
    assert first>0
    original_y = None
    for height in [480,320,256,249,240,200,320,480]:
        page.set_viewport_size(dict(width=width,height=height))
        settle()
        expect(copy).to_be_focused()
        # No input or auto-scrolling locator action before measurement.
        state = copy.evaluate("""(el,a) => {
          const panel=document.querySelector('#ask'), p=panel.getBoundingClientRect()
          const r=el.getBoundingClientRect(), c=a.range.getBoundingClientRect()
          const same=a.text===el.firstChild && a.range.startContainer===a.text &&
                     a.range.startOffset===a.offset && a.range.toString()==='W'
          const style=getComputedStyle(el)
          return {same,top:el.scrollTop,h:r.height,dy:c.top-r.top,
            outline:style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3,
            gap:Math.min(r.top-p.top,p.bottom-r.bottom,r.left-p.left,p.right-r.right),
            readable:c.height>0 && c.top>=Math.max(r.top,p.top) && c.bottom<=Math.min(r.bottom,p.bottom)
              && c.left>=Math.max(r.left,p.left) && c.right<=Math.min(r.right,p.right),
            overflow:Math.max(panel.scrollWidth-panel.clientWidth,el.scrollWidth-el.clientWidth)}
        }""",anchor)
        print(variant,width,mode,draft,height,state,flush=True)
        assert copies.all_text_contents()==before
        if original_y is None:
            original_y = state['dy']
        assert state['same'] and abs(state['top']-first)<=1 and abs(state['dy']-original_y)<=1
        if variant=='fitted' or height>=256:
            assert state['outline'] and state['gap']>=5 and state['readable'] and state['overflow']<=1
        if variant=='revised' and height<250:
            assert state['gap']<5 and state['h']==240
    anchor.dispose()
    tab(back)
    group.evaluate('el=>el.open=false')
    key('Enter')
    settle()
    expect(target).to_be_focused()
    assert copies.all_text_contents()==before
    key('Escape')
    enter('.task-panel button')
    expect(loc('.ask-copy,.ask-step-detail,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors, errors
    page.close()

if __name__=='__main__':
    variants={'revised':'9dcb3f0b8c8c5ac5','fitted':'38d69750d54aead1'}
    for name,prefix in variants.items():
        assert hashlib.sha256(Path(name+'.html').read_bytes()).hexdigest().startswith(prefix)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        failed = []
        for variant in variants:
            for width in [320,390]:
                for mode in ['expanded','compact','shortened']:
                    for draft in [1,3]:
                        try:
                            trial(browser,variant,width,mode,draft)
                        except Exception as error:
                            failed.append((variant,width,mode,draft,str(error)))
                            for context in browser.contexts:
                                context.close()
        browser.close()
        assert not failed, failed
