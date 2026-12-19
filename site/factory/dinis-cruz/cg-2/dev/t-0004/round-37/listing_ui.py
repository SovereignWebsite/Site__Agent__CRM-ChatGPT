"""Keyboard replay on trusted local builds with synthetic folder listings."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
from move import setup


def fixture(root, linked):
    return setup(root, linked, 'board', 'same') + """
    ;(()=>{
      window.mode='ok'
      snapshot[testRoute.old].next_step_due='2028-02-30'
      sg.vfs.list=async prefix=>{
        if(!prefix)return [{name:'manifest.json'},{name:'crm',dir:true},{name:'board',dir:true}]
        if(prefix==='board/'||prefix==='crm/')return [{name:'tasks',dir:true}]
        if(prefix==='crm/tasks/')return [{name:'t-0042.json'}]
        if(prefix!=='board/tasks/')throw Error('unexpected folder')
        if(mode==='missing')return null
        if(mode==='empty')return []
        return [{name:'t-0043.json'}]
      }
    })()
    """


def trial(page, build, linked):
    root = Path(build) / 'vov'
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    refresh = page.locator('.task-panel button')
    rows = page.locator('.task-list details')
    status = page.locator('#task-status')
    selected = page.locator('details[data-path="board/tasks/t-0043.json"] summary')
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    press = page.keyboard.press
    refresh.focus()
    press('Tab')
    press('Tab')
    expect(selected).to_be_focused()
    press('Enter')
    expect(page.locator('details[open] dd .task-due-warning')).to_contain_text('2028-02-30')
    press('Shift+Tab')
    press('Shift+Tab')
    expect(refresh).to_be_focused()
    page.evaluate("window.mode='missing'")
    press('Enter')
    guarded = build == 'study'
    expect(status).to_contain_text('total unavailable' if guarded else '1 open task')
    expect(rows).to_have_count(0 if guarded else 1)
    expect(status).not_to_contain_text('needs checking')
    expect(refresh).to_be_focused()
    page.evaluate("window.mode='ok'")
    press('Enter')
    expect(rows).to_have_count(2)
    expect(status).to_contain_text('1 due date needs checking')
    expect(selected if guarded else refresh).to_be_focused()
    expect(page.locator('.task-list details[open]')).to_have_count(0)
    refresh.focus()
    page.evaluate("window.mode='empty'")
    press('Enter')
    expect(status).to_contain_text('1 open task')
    expect(rows).to_have_count(1)
    expect(status).not_to_contain_text('needs checking')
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
