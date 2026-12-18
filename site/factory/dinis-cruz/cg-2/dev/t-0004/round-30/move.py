"""Keyboard checks on trusted local exports. Run node move.mjs first."""
from pathlib import Path
import json
import os

from playwright.sync_api import expect, sync_playwright


def setup(root, linked, source, result):
    routes = Path('routes.mjs').read_text().replace('export function route', 'function route')
    files = json.loads(Path('data.json').read_text())['files']
    tasks = {p: t for p, t in files.items() if p in (
        'crm/tasks/t-0042.json', 'crm/tasks/t-0043.json')}
    script = routes + f"""
    window.testRoute = route({json.dumps(tasks)}, {json.dumps(source)}, {json.dumps(result)})
    window.snapshot = testRoute.initial
    """ + """
    window.sg = {app:{writable:false},vfs:{
      list:async()=>[...Object.keys(snapshot),'manifest.json'].map(path=>({path})),
      readText:async path=>{
        if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',
          name:'Sample',owner:'Dev',synthetic:true,confidential:false})
        if(!snapshot[path])throw Error('offline')
        return JSON.stringify(snapshot[path])
      }
    }}
    """
    if linked:
        for kind, tag in [('Css', 'style'), ('Js', 'script')]:
            name = 'app.' + kind.lower()
            body = (root / 'crm-ui' / name).read_text()
            script += f"""
            sg.load{kind}=async path=>{{
              if(path!=='subvaults/crm-ui/{name}') throw Error('Unexpected path')
              const el=document.createElement('{tag}')
              el.textContent={json.dumps(body)}
              document.head.append(el)
            }}
            """
    return script


def exercise(page, root, linked, source, result, failure):
    page.add_init_script(script=setup(root, linked, source, result))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    refresh = page.locator('.task-panel button')
    status = page.locator('#task-status')
    rows = page.locator('.task-list details')
    first = rows.first.locator('summary')
    press = page.keyboard.press
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    old, new = page.evaluate('[testRoute.old, testRoute.next]')
    expect(rows.nth(1)).to_have_attribute('data-path', old)
    refresh.focus()
    press('Tab')
    press('Tab')
    expect(rows.nth(1).locator('summary')).to_be_focused()
    press('Enter')
    expect(rows.nth(1).locator('summary')).to_be_visible()
    expect(page.locator('.task-list details[open]')).to_have_count(1)
    press('Shift+Tab')
    press('Shift+Tab')
    expect(refresh).to_be_focused()
    page.evaluate('k => { window.snapshot = testRoute.failed[k] }', failure)
    press('Enter')
    expect(status).to_contain_text('total unavailable')
    expect(rows).to_have_count(0)
    expect(refresh).to_be_focused()
    page.evaluate('window.snapshot = testRoute.retry')
    press('Enter')
    expect(status).to_contain_text('2 open tasks')
    expect(rows.first).to_have_attribute('data-path', new)
    expect(page.locator('.task-list details[open]')).to_have_count(0)
    expect(page.locator('.task-identity')).to_have_count(2)
    expect(first).to_contain_text('t-0043 · Owner Dev · Waiting on Design')
    if result == 'move':
        expect(refresh).to_be_focused()
        press('Tab')
    expect(first).to_be_focused()
    assert page.evaluate("""[...document.querySelectorAll('.task-list summary,.task-panel button')]
        .every(el=>{const r=el.getBoundingClientRect()
          return r.height>=44 && r.left>=0 && r.right<=innerWidth && el.scrollWidth<=el.clientWidth+1})""")
    press('Enter')
    expect(rows.first.get_by_text(new, exact=True)).to_be_visible()


if __name__ == '__main__':
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ['candidate', 'combined', 'compat']:
            for linked in [False, True]:
                count = 0
                for width in [320, 390, 1366]:
                    for source in ['crm', 'board']:
                        for result in ['same', 'move']:
                            for failure in ['other', 'selected', 'both', 'duplicate']:
                                case = (width, source, result, failure)
                                page = browser.new_page(viewport={'width': width, 'height': 640})
                                try:
                                    exercise(page, Path(build) / 'out', linked, *case[1:])
                                    count += 1
                                except Exception:
                                    print('Failed', build, linked, case)
                                    raise
                                finally:
                                    page.close()
                print(build, 'linked' if linked else 'standalone', count, 'keyboard sequences passed')
        browser.close()
