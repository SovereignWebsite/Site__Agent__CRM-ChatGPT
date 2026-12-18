"""Measure real button geometry in Chromium on local exercises only."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, width, close, stage):
    page = browser.new_page(viewport=dict(width=width, height=480))
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path('mixed.html').resolve().as_uri())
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
    choices = loc('.ask-copy-choices button:not(.ask-full-steps)')
    target = group.locator('button')
    expand = loc('.ask-full-steps')
    copies = loc('.ask-copy')
    back = loc('.ask-back-to-drafts')
    steps = ['Review '+'W'*600+' [hidden]', 'Check availability', 'Review '+'W'*1100+' [hidden]']

    def tab(control, reverse=False):
        key('Shift+Tab' if reverse else 'Tab')
        expect(control).to_be_focused()

    def settle():
        page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))')

    def inspect():
        settle()
        separated = []
        for i, step in enumerate(steps):
            button = choices.nth(2-i)
            label = button.inner_text().strip()
            assert label.startswith('Review Draft '+str(i+1)+' · Choose dates')
            expect(button).to_have_accessible_name(label)
            expect(copies.nth(i)).to_have_accessible_name('Task path and draft JSON · '+label.removeprefix('Review '))
            if button.get_attribute('aria-describedby'):
                separated.append(i+1)
                expect(button).to_have_accessible_description('Next step · '+step)
            else:
                assert label.endswith(step)
        assert 2 not in separated
        assert copies.all_text_contents()==before
        overflow = loc('#ask,.ask-answers,.ask-steps li').evaluate_all(
            'els => Math.max(...els.map(el=>el.scrollWidth-el.clientWidth))')
        assert overflow<=1, overflow
        return separated

    def bounds():
        settle()
        expect(target).to_be_focused()
        margins = target.evaluate("""el => {
          const r=el.getBoundingClientRect(), p=document.querySelector('#ask').getBoundingClientRect()
          return [r.top-p.top,p.bottom-r.bottom,r.left-p.left,p.right-r.right]
        }""")
        assert min(margins)>=5, margins
        return margins

    tab(choices.nth(0))
    tab(choices.nth(1))
    tab(group.locator('summary'))
    key('Enter')
    tab(target)
    tab(expand)
    key('Enter')
    expect(expand).to_have_attribute('aria-expanded','true')
    phone = inspect()
    assert 3 in phone
    tab(target, True)

    def widen(control):
        page.set_viewport_size(dict(width=1366,height=768))
        assert inspect()==phone
        expect(control).to_be_focused()

    if stage=='choice':
        widen(target)
        bounds()
        tab(expand)
        tab(target, True)
    key('Enter')
    expect(copies.first).to_be_focused()
    if stage=='copy':
        widen(copies.first)
    tab(back)
    if stage=='back':
        widen(back)
    group.evaluate('el => el.open=false')
    key('Enter')
    returned = bounds()
    assert group.evaluate('el => el.open')
    assert inspect()==phone
    tab(expand)
    key('Enter')
    expect(loc('.ask-step-detail')).to_have_count(0)
    key('Enter')
    desktop = inspect()
    tab(target, True)
    page.set_viewport_size(dict(width=width,height=480))
    assert inspect()==phone
    again = bounds()
    tab(expand)
    print(width,stage,'Close' if close else 'Escape',phone,desktop,returned,again,flush=True)
    key('Escape')
    enter('.task-panel button')
    expect(loc('.ask-step-detail,.ask-copy,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors,errors
    page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in [320,390]:
            for stage in ['choice','copy','back']:
                for close in [False,True]:
                    trial(browser,width,close,stage)
        browser.close()
