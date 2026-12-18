"""Measure focus on local compatibility exports. No navigation link is activated."""
from pathlib import Path
import os
from playwright.sync_api import expect, sync_playwright
from late import mock

targets = {
    'files': 'nav button[data-view=files]',
    'people': 'nav button[data-view=people]',
    'admin': 'nav a.admin-link',
    'card': '.grid button.stat:last-child',
    'gone': 'nav button[data-view=decisions]',
    'ask': '#ask-toggle'
}


def fixture(root, linked):
    return mock(root, linked, 'crm') + """
    ;(()=>{
      const {list,readText}=sg.vfs
      sg.vfs.list=async p=>[...await list(p),{path:'admin/index.html'}]
      sg.vfs.readText=async p=>{
        const raw=await readText(p)
        if(p!=='manifest.json'||!window.reorder)return raw
        return JSON.stringify({...JSON.parse(raw),
          sections:[{id:'contacts',title:'Directory'},{id:'today',title:'Start'}]})
      }
      window.startTrial=mode=>{
        window.reorder=true
        if(mode==='same'){
          const r=testRoute
          r.retry[r.old]=r.retry[r.next]
          delete r.retry[r.next]
        }
        beginDelay(mode==='same'?'move':mode)
      }
    })()
    """


def trial(page, root, linked, mode, case):
    page.set_default_timeout(4000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked))
    page.goto((root / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    key = page.keyboard.press
    refresh = page.locator('.task-panel button')
    status = page.locator('#task-status')
    rows = page.locator('.task-list details')
    expect(rows).to_have_count(2)
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    refresh.focus()
    key('Tab')
    key('Tab')
    expect(rows.nth(1).locator('summary')).to_be_focused()
    key('Enter')
    expect(page.locator('.task-list details[open]')).to_have_count(1)
    key('Shift+Tab')
    key('Shift+Tab')
    expect(refresh).to_be_focused()
    page.evaluate('mode=>startTrial(mode)', mode)
    key('Enter')
    page.wait_for_function('window.delay.waiting')
    expect(refresh).to_be_disabled()
    if case != 'body':
        # Tab from the stable header button. Do not activate Admin or Ask.
        page.locator('#ask-toggle').focus()
        target = page.locator(targets[case])
        for _ in range(36):
            if target.evaluate('el=>el===document.activeElement'):
                break
            key('Tab')
        expect(target).to_be_focused()
    else:
        target = rows.first.locator('summary') if mode == 'same' else refresh
    page.evaluate('delay.release()')
    label = {'same':'2 open tasks', 'move':'different folder',
             'offline':'total unavailable', 'listing':'total unavailable'}[mode]
    expect(status).to_contain_text(label)
    expect(rows).to_have_count(0 if mode in ('offline', 'listing') else 2)
    expect(page.locator('.task-source')).to_have_count(int(mode == 'move'))
    if mode != 'listing':
        expect(page.locator('nav button').first).to_have_attribute('data-view', 'people')
        expect(page.locator(targets['gone'])).to_have_count(0)
        if case == 'gone':
            target = page.locator('nav button[data-view=overview]')
    expect(page.locator('nav button[data-view=overview]')).to_have_attribute('aria-current', 'page')
    page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
    state = target.evaluate("""el=>{
      const a=document.activeElement,r=a.getBoundingClientRect()
      const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
      return [el===a,a.dataset.view||a.id||a.tagName,
        r.top>=0 && r.bottom<=innerHeight && a.contains(at),
        document.documentElement.scrollWidth<=innerWidth]
    }""")
    return state


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for folder in ['compat/out', 'study']:
            mismatches = obscured = total = 0
            for linked in [False, True]:
                for width in [320, 390, 1366]:
                    for mode in ['same', 'move', 'offline', 'listing']:
                        for case in [*targets, 'body']:
                            page = browser.new_page(viewport={'width': width, 'height': 640})
                            try:
                                state = trial(page, Path(folder), linked, mode, case)
                                total += 1
                                mismatches += int(not state[0])
                                obscured += int(not all(state[2:]))
                                if not state[0] or not all(state[2:]):
                                    print(folder, linked, width, mode, case, state, flush=True)
                            except Exception:
                                print('Interrupted', folder, linked, width, mode, case)
                                raise
                            finally:
                                page.close()
            print(folder, total, 'trials', mismatches, 'focus mismatches', obscured, 'geometry flags')
            if folder == 'study':
                assert not mismatches and not obscured
        browser.close()
