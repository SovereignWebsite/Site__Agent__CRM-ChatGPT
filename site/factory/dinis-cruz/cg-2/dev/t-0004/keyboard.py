"""Keyboard acceptance checks for the two offline t-0004 HTML copies.

Run python3 keyboard.py --check to verify hashes only. For browser testing,
run python3 keyboard.py with Python Playwright and a local Chromium. Set
CHROMIUM to the executable path if needed. No vault or network required.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DRAFT = ROOT / 'round-3/preview.html'
ACTIVITY = ROOT / 'round-6/activity.html'
DIGESTS = {
    DRAFT: 'ee4ef28437614f8e797d88aa750a60b5ee68fc1b1b058135a71e14455cb1855b',
    ACTIVITY: '9ff8c3227c56ab83f2f3597e94c12f231c2e387a1fc849a1e6ee22b9684b8884',
}


def preflight():
    if not __debug__:
        raise RuntimeError('Run without Python optimization so assertions execute')
    for path, expected in DIGESTS.items():
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        if actual != expected:
            raise ValueError(f'Review changed {path.name} before testing ({actual})')
        print(path.name, actual, flush=True)


def tab_to(page, selector, backwards=False):
    for _ in range(48):
        if page.locator(selector + ':focus').count():
            return
        page.keyboard.press('Shift+Tab' if backwards else 'Tab')
    raise AssertionError(f'Cannot reach {selector} by keyboard')


def enter(page, selector):
    tab_to(page, selector)
    page.keyboard.press('Enter')


def choose(page, selector, key, expected, backwards=False):
    tab_to(page, selector, backwards)
    page.keyboard.press(key)
    assert page.input_value(selector) == expected, selector


def draft(page, minute):
    page.goto(DRAFT.as_uri())
    p = page.keyboard.press
    ops = set()

    def edit():
        enter(page, '[data-id=t1]')
        enter(page, '#change summary')

    def closed():
        page.locator('dialog').wait_for(state='hidden')
        page.locator('#change').wait_for(state='detached')
        assert page.locator('[data-id=t1]:focus').count() == 1

    def prepare(name, rev):
        edit()
        assert page.inner_text('dialog h2') == name + ' review'
        assert page.input_value('#requester') == page.input_value('#why') == ''
        assert page.input_value('#out') == '' and page.locator('#out').is_hidden()
        assert page.input_value('#newStage') == 'working'
        next_step = f'Check {name} at 01:{rev}'
        assert page.input_value('#next') == next_step
        tab_to(page, '#requester')
        page.keyboard.type(name + ' tester')
        tab_to(page, '#why')
        page.keyboard.type(name + ' only')
        enter(page, '#make')
        first = page.input_value('#out')
        assert page.locator('#out').is_visible()
        enter(page, '#make')
        assert page.input_value('#out') == first
        result = json.loads(first)
        op = result.pop('operation')
        assert op and op not in ops
        ops.add(op)
        assert result == dict(schema='crm.change-proposal/1', id='t1', owner='Example owner',
                              requester=name + ' tester', stage='working', next_step=next_step,
                              reason=name + ' only', base=f'2026-12-16T01:{rev}:00Z')
        assert page.locator('dialog').evaluate('el => el.scrollWidth <= el.clientWidth')
        p('Escape')
        closed()
        return first

    initial = prepare('Orchard', '00')
    enter(page, '#refresh')
    edit()
    enter(page, '#make')
    assert page.input_value('#out') == initial
    p('Escape')
    closed()
    choose(page, '#source', 'End', 'b')
    choose(page, '#revision', 'End' if minute == '01' else 'Home', minute)
    prepare('Harbour', minute)
    choose(page, '#source', 'Home', 'a')
    choose(page, '#revision', 'Home', '00')
    prepare('Orchard', '00')
    choose(page, '#revision', 'End', '01')
    edit()
    assert 'Source changed' in page.inner_text('#feedback')
    assert page.locator('#make').is_disabled() and page.input_value('#out') == ''
    assert page.input_value('#why') == 'Orchard only'
    enter(page, '#change button:not(#make)')
    closed()
    prepare('Orchard', '01')
    assert len(ops) == 4
    return ops


def recovery(page, first, leave):
    page.goto(ACTIVITY.as_uri())
    p = page.keyboard.press
    enter(page, '#toggle')
    row = page.locator('#result details').nth(2)
    summary = row.locator('summary')
    summary.wait_for()
    tab_to(page, '#result details:nth-of-type(3) summary')
    p('Enter')
    assert row.evaluate('r => r.open') and '02:00' in summary.inner_text()
    assert 'dev · unreadable' in summary.inner_text()
    assert row.locator('.read-failure').count() == 1
    assert row.locator('article:visible').count() == 1
    readable = row.locator('article').inner_text()
    assert 'Next · dev' in readable
    choose(page, '#scenario', 'ArrowDown' if first == 'dev' else 'End', first, True)
    enter(page, '#sync')
    p('Enter')
    if leave:
        p('Shift+Tab')
    assert page.locator('#result').get_attribute('aria-busy') == 'true'
    assert row.locator('article:visible').count() == 1
    assert row.locator('article').inner_text() == readable
    page.locator('#result[aria-busy]').wait_for(state='detached')
    assert page.locator(('#hours' if leave else '#sync') + ':focus').count() == 1
    assert row.evaluate('r => r.open')
    assert row.locator('.read-failure').count() == 0
    cards = row.locator('article:visible')
    assert cards.count() == 2
    assert cards.nth(0).inner_text() == readable
    assert cards.nth(1).locator('.next b').inner_text() == 'Next · conductor'
    label = ' '.join(summary.inner_text().split())
    assert 'design → Next · dev / dev → Next · conductor' in label
    assert 'conductor · no report' in label
    return label, tuple(cards.all_text_contents())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify both HTML revisions only')
    args = parser.parse_args()
    preflight()
    if args.check:
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        print('Chromium', browser.version)
        for width, height in ((390, 844), (1366, 900)):
            outcomes = set()
            operations = set()
            for test, inputs in [(draft, ('00',)), (draft, ('01',))] + [
                (recovery, (role, leave)) for role in ('dev', 'design') for leave in (False, True)
            ]:
                page = browser.new_page(viewport={'width': width, 'height': height})
                page.set_default_timeout(4000)
                page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                result = test(page, *inputs)
                assert not errors, errors
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                if test is recovery:
                    outcomes.add(result)
                else:
                    operations.update(result)
                print(width, test.__name__, inputs, 'PASS')
                page.close()
            assert len(outcomes) == 1 and len(operations) == 8
        browser.close()


if __name__ == '__main__':
    main()
