"""Keyboard check on trusted disposable exports. Only synthetic VFS reads."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from move import setup


def fixture(root, linked):
    return setup(root, linked, 'board', 'same') + """
    ;(()=>{
      window.mode='offline'
      const read=sg.vfs.readText
      const list=sg.vfs.list
      sg.vfs.list=async prefix=>(await list(prefix)).filter(e=>
        mode!=='absent'||e.path!=='manifest.json')
      sg.vfs.readText=async path=>{
        if(path!=='manifest.json')return read(path)
        if(mode==='offline')throw Error('synthetic-host-detail')
        return JSON.stringify({...JSON.parse(await read(path)),layout:'board/1'})
      }
    })()
    """


def trial(page, build, linked):
    root = Path(build) / 'vov'
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    guarded = build == 'study'
    press = page.keyboard.press
    retry = page.get_by_role('button', name='Retry opening vault')
    ask = page.locator('#ask-toggle')
    refresh = page.locator('.task-panel button')
    status = page.locator('#task-status')
    rows = page.locator('.task-list details')
    summary = page.locator('details[data-path="board/tasks/t-0043.json"] summary')
    if guarded:
        expect(retry).to_be_visible()
        expect(ask).to_be_hidden()
        press('Tab')
        expect(retry).to_be_focused()
        press('Enter')
        expect(page.locator('main')).to_contain_text('still unavailable')
        expect(page.locator('main')).not_to_contain_text('synthetic-host-detail')
        expect(retry).to_be_focused()
        page.evaluate("window.mode='ok'")
        press('Enter')
        expect(page.locator('nav [aria-current="page"]')).to_be_focused()
    else:
        expect(rows).to_have_count(2)
        page.evaluate("window.mode='ok'")
        refresh.press('Enter')
        expect(page.locator('#title')).to_contain_text('Sample')
    expect(ask).to_be_visible()
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    for mode in ['offline', 'absent']:
        expect(rows).to_have_count(2)
        refresh.focus()
        press('Tab')
        press('Tab')
        expect(summary).to_be_focused()
        press('Enter')
        expect(page.locator('details[open]')).to_have_count(1)
        press('Shift+Tab')
        press('Shift+Tab')
        expect(refresh).to_be_focused()
        page.evaluate('m => { window.mode=m }', mode)
        press('Enter')
        if guarded:
            expect(status).to_contain_text('total unavailable')
            expect(rows).to_have_count(0)
            expect(refresh).to_be_focused()
        else:
            expect(page.locator('#title')).not_to_contain_text('Sample')
            expect(status).to_contain_text('2 open tasks')
            expect(summary).to_be_focused()
        page.evaluate("window.mode='ok'")
        refresh.press('Enter')
        expect(page.locator('#title')).to_contain_text('Sample')
        expect(rows).to_have_count(2)
        expect(summary if guarded else refresh).to_be_focused()
        expect(page.locator('details[open]')).to_have_count(0)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ['revised', 'study']:
            for linked in [False, True]:
                for width in [320, 390, 1366]:
                    page = browser.new_page(viewport={'width': width, 'height': 700})
                    try:
                        trial(page, build, linked)
                        print(build, linked, width, 'passed')
                    finally:
                        page.close()
        browser.close()
