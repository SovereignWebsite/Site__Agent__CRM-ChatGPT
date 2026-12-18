"""Measure real button geometry in Chromium on local exercises only."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, height, close):
    page = browser.new_page(viewport=dict(width=width, height=height))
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
    if close:
        enter('.ask-head button')
    else:
        key('Escape')
    expect(loc('#ask-toggle')).to_be_focused()
    enter('#fail' if close else '#last')
    enter('#ask-toggle')
    expect(loc('#ask-q')).to_be_focused()
    group = loc('.ask-copy-choices details')
    enter('.ask-copy-choices summary')
    key('Tab')
    target = group.locator('button')
    expect(target).to_be_focused()
    key('Tab')
    expect(loc('.ask-full-steps')).to_be_focused()
    key('Enter')
    expect(loc('.ask-full-steps')).to_have_attribute('aria-expanded','true')
    choices = loc('.ask-copy-choices button:not(.ask-full-steps)')
    for i in range(3):
        button = choices.nth(2-i)
        label = button.inner_text().strip()
        assert 'Draft '+str(i+1) in label
        expect(button).to_have_accessible_name(label)
        expect(loc('.ask-copy').nth(i)).to_have_accessible_name('Task path and draft JSON · '+label.removeprefix('Review '))
        if variant=='fitted':
            expect(button).to_have_accessible_description('Next step · Review '+'W'*720+' [hidden]')
    key('Shift+Tab')
    expect(target).to_be_focused()
    key('Enter')
    expect(loc('.ask-copy').first).to_be_focused()
    group.evaluate('el => el.open=false')
    key('Tab')
    expect(loc('.ask-back-to-drafts')).to_be_focused()
    key('Enter')
    expect(target).to_be_focused()
    assert group.evaluate('el => el.open')
    # Measure before any action that might scroll the target.
    bounds = target.evaluate("""el => {
      const r=el.getBoundingClientRect(), p=document.querySelector('#ask')
      return [r.top,innerHeight-r.bottom,r.left,innerWidth-r.right,p.scrollWidth-p.clientWidth]
    }""")
    print(variant,width,height,'Close' if close else 'Escape',bounds,flush=True)
    if variant=='fitted':
        assert min(bounds[:4])>=5 and bounds[4]<=1
    assert loc('.ask-copy').all_text_contents()==before
    key('Escape')
    enter('.task-panel button')
    expect(loc('.ask-step-detail,.ask-copy,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors,errors
    page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for variant in ['original','fitted']:
            for width,height in [(320,480),(390,480),(320,568)]:
                for close in [False,True]:
                    trial(browser,variant,width,height,close)
        browser.close()
