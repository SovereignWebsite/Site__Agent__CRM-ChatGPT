"""Playwright companion for late.mjs. Use trusted local copies from the README."""
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright
from move import setup


def mock(root, linked, source):
    delay = Path('hold.mjs').read_text().replace('export function hold', 'function hold')
    return setup(root, linked, source, 'move') + '\n' + delay + """
    window.beginDelay = mode => {
      window.snapshot = testRoute.retry
      window.delay = hold(sg.vfs, mode)
    }
    window.chooseResult = result => {
      const a = 'crm/tasks/t-0042.json'
      const r = testRoute
      window.snapshot = {
        move:r.retry,
        same:{[a]:r.retry[a],[r.old]:{...r.retry[r.next],owner:'Review'}},
        missing:{[a]:r.retry[a]},
        failed:r.failed.both
      }[result]
    }
    window.releaseAndCheck = async () => {
      const panel = document.querySelector('.task-panel')
      const active = document.activeElement
      const markup = panel.outerHTML
      let focusEvents=0, mutations=0
      const count=()=>{focusEvents++}
      const observer=new MutationObserver(records=>{mutations+=records.length})
      observer.observe(panel,{subtree:true,childList:true,characterData:true,attributes:true})
      document.addEventListener('focusin',count,true)
      delay.release()
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      observer.disconnect()
      document.removeEventListener('focusin',count,true)
      return [delay.finished, panel===document.querySelector('.task-panel'),
        markup===panel.outerHTML, active===document.activeElement, focusEvents, mutations]
    }
    """


def exercise(page, root, linked, source, mode, result):
    page.add_init_script(script=mock(root, linked, source))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    refresh = page.locator('.task-panel button')
    status = page.locator('#task-status')
    rows = page.locator('.task-list details')
    marker = page.locator('.task-source')
    key = page.keyboard.press
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    old, new = page.evaluate('[testRoute.old,testRoute.next]')

    def select_second():
        refresh.focus()
        key('Tab')
        key('Tab')
        expect(rows.nth(1)).to_have_attribute('data-path', old)
        expect(rows.nth(1).locator('summary')).to_be_focused()
        key('Enter')
        expect(page.locator('.task-list details[open]')).to_have_count(1)
        key('Shift+Tab')
        key('Shift+Tab')
        expect(refresh).to_be_focused()

    select_second()
    page.evaluate('window.snapshot = testRoute.failed.other')
    key('Enter')
    expect(status).to_contain_text('total unavailable')
    expect(refresh).to_be_focused()
    page.evaluate('mode => beginDelay(mode)', mode)
    key('Enter')
    page.wait_for_function('window.delay.waiting && !window.delay.finished')
    expect(refresh).to_be_disabled()
    page.locator('nav button[data-view=files]').press('Enter')
    expect(refresh).to_have_count(0)
    page.locator('nav button[data-view=overview]').press('Enter')
    expect(status).to_contain_text('total unavailable')
    expect(rows).to_have_count(0)
    page.evaluate('window.snapshot = testRoute.initial')
    refresh.press('Enter')
    expect(rows).to_have_count(2)
    expect(refresh).to_be_focused()
    select_second()
    page.evaluate('result => chooseResult(result)', result)
    key('Enter')
    expected = {'same':'2 open tasks', 'move':'different folder',
                'missing':'no longer', 'failed':'total unavailable'}
    expect(status).to_contain_text(expected[result])
    expect(rows).to_have_count({'same':2, 'move':2, 'missing':1, 'failed':0}[result])
    expect(marker).to_have_count(int(result == 'move'))
    if result == 'move':
        expect(marker).to_have_text('Check source · ' + new)
    if result == 'same':
        expect(rows.first.locator('summary')).to_be_focused()
        expect(rows.first.locator('summary')).to_contain_text('Owner Review')
        key('Tab')
    else:
        expect(refresh).to_be_focused()
        if result != 'failed':
            key('Tab')
    reader = refresh if result == 'failed' else rows.nth(int(result == 'same')).locator('summary')
    expect(reader).to_be_focused()
    observed = page.evaluate('releaseAndCheck()')
    assert observed == [True, True, True, True, 0, 0], observed
    expect(reader).to_be_focused()
    if result == 'failed':
        page.evaluate('window.snapshot = testRoute.initial')
        key('Enter')
        expect(rows.nth(1).locator('summary')).to_be_focused()
    else:
        key('Enter')
        path = new if result == 'move' else 'crm/tasks/t-0042.json'
        expect(page.locator('.task-list details[open] dd').last).to_have_text(path)


if __name__ == '__main__':
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for linked in [False, True]:
            count = 0
            for width in [320, 390, 1366]:
                for source in ['crm', 'board']:
                    for mode in ['move', 'offline', 'listing']:
                        for result in ['same', 'move', 'missing', 'failed']:
                            page = browser.new_page(viewport={'width': width, 'height': 640})
                            try:
                                exercise(page, Path('compat/out'), linked, source, mode, result)
                                count += 1
                            except Exception:
                                print('Failed', linked, width, source, mode, result)
                                raise
                            finally:
                                page.close()
            print('linked' if linked else 'standalone', count, 'late keyboard sequences passed')
        browser.close()
