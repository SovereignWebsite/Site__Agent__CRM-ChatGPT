"""Native keyboard check for trusted local copies with a synthetic read-only VFS."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from move import setup


def fixture(root, linked, folder):
    return setup(root, linked, folder, 'same') + """
    ;(()=>{
      const read=sg.vfs.readText
      const other='crm/tasks/t-0042.json'
      const {retry,old}=testRoute
      window.changeDate=due=>{
        window.snapshot={...retry,
          [other]:{...retry[other],next_step_due:'2028-03-01'},
          [old]:{...retry[old],next_step_due:due}}
      }
      changeDate('2028-02-30')
      sg.vfs.readText=async path=>{
        const raw=await read(path)
        return path==='manifest.json'?
          JSON.stringify({...JSON.parse(raw),generated_at:'2028-03-01T00:00:00Z'}):raw
      }
    })()
    """


def trial(page, build, linked, folder):
    root = Path(build) / 'vov'
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked, folder))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    refresh = page.locator('.task-panel button')
    rows = page.locator('.task-list details')
    path = f'{folder}/tasks/t-0043.json'
    selected = page.locator(f'details[data-path="{path}"]')
    summary = selected.locator('summary')
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    pos = 1 if build == 'study' else 0
    expect(rows.nth(pos)).to_have_attribute('data-path', path)
    expect(summary.locator('.task-due')).to_have_text('Check due date')
    expect(summary).not_to_contain_text('2028-02-30')
    press = page.keyboard.press
    refresh.focus()
    for _ in range(pos + 1):
        press('Tab')
    expect(summary).to_be_focused()
    press('Enter')
    warning = selected.locator('dd .task-due-warning')
    expect(warning).to_be_visible()
    expect(warning).to_contain_text('2028-02-30')
    expect(selected.locator('dd').last).to_have_text(path)
    for _ in range(pos + 1):
        press('Shift+Tab')
    expect(refresh).to_be_focused()
    page.evaluate("changeDate('2028-02-29')")
    press('Enter')
    expect(summary.locator('time')).to_have_text('Overdue · 29 Feb 2028')
    expect(rows.first).to_have_attribute('data-path', path)
    expect(summary).to_be_focused()
    expect(page.locator('.task-list details[open]')).to_have_count(0)
    expect(warning).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ['revised', 'study']:
            for linked in [False, True]:
                for folder in ['crm', 'board']:
                    for zone in ['UTC', 'America/Los_Angeles', 'Pacific/Auckland']:
                        page = browser.new_page(timezone_id=zone, viewport={'width': 320, 'height': 640})
                        try:
                            trial(page, build, linked, folder)
                            print(build, linked, folder, zone, 'passed')
                        finally:
                            page.close()
        browser.close()
