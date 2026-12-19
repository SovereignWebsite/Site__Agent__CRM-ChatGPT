"""Measure actual calendar labels in the two dev copies. Local synthetic VFS only."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from move import setup


def fixture(root, linked, folder):
    return setup(root, linked, folder, 'same') + """
    ;(()=>{
      const read=sg.vfs.readText
      window.changeDate=(due,stamp)=>{
        window.snapshot={...testRoute.retry,[testRoute.old]:{
          ...testRoute.retry[testRoute.old],next_step_due:due}}
        window.stamp=stamp
      }
      changeDate('2028-02-29','2028-02-29T00:00:00Z')
      sg.vfs.readText=async path=>{
        const raw=await read(path)
        return path==='manifest.json'?
          JSON.stringify({...JSON.parse(raw),generated_at:window.stamp}):raw
      }
    })()
    """


def trial(page, build, linked, folder):
    root = Path(build)/'vov'
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked, folder))
    page.goto((root/('loader' if linked else 'crm-ui')/'index.html').resolve().as_uri())
    refresh = page.locator('.task-panel button')
    row = page.locator(f'details[data-path="{folder}/tasks/t-0043.json"] summary')
    expect(row).to_be_visible()
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    expect(row.locator('time')).to_have_text('Due 29 Feb 2028')
    key = page.keyboard.press
    refresh.focus()
    key('Tab')
    expect(row).to_be_focused()
    key('Enter')
    key('Shift+Tab')
    expect(refresh).to_be_focused()
    day = '2028-02-29'
    late = 'Overdue · 29 Feb 2028'
    next_day = '2028-03-01T00:00:00.000Z'
    for due,stamp,label in [
        (day,day+'T23:59:59.000Z','Due 29 Feb 2028'),
        (day,day+'T23:59:59.001Z','Due 29 Feb 2028' if build=='study' else late),
        (day,day+'T23:59:59.999Z','Due 29 Feb 2028' if build=='study' else late),
        (day,next_day,late),
        ('2027-02-29',next_day,'Check due date'),
        ('0000-01-01',next_day,'Check due date' if build=='study' else None),
        ('2028-03-02',next_day,'Due 2 Mar 2028')]:
        page.evaluate('args=>changeDate(...args)',[due,stamp])
        key('Enter')
        expect(row).to_be_focused()
        expect(page.locator('.task-list details[open]')).to_have_count(0)
        expect(row).to_contain_text('Owner Dev · Waiting on Design')
        deadline = row.locator('.task-due')
        if label is None:
            print('Observed year zero', deadline.inner_text())
        else:
            expect(deadline).to_have_text(label)
            if label=='Check due date':
                expect(row.locator('time')).to_have_count(0)
            else:
                expect(row.locator('time')).to_have_attribute('datetime',due)
        assert deadline.evaluate("""el=>getComputedStyle(el).padding==='0px' &&
          document.documentElement.scrollWidth<=innerWidth""")
        key('Enter')
        key('Shift+Tab')
        expect(refresh).to_be_focused()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ['dated','study']:
            for linked in [False,True]:
                for folder in ['crm','board']:
                    for zone in ['UTC','America/Los_Angeles','Pacific/Auckland']:
                        page=browser.new_page(timezone_id=zone, viewport={'width':320,'height':640})
                        try:
                            trial(page,build,linked,folder)
                            print(build,linked,folder,zone,'seven refreshes passed')
                        finally:
                            page.close()
        browser.close()
