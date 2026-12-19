"""Keyboard check for trusted synthetic exports, with no host or provider calls."""
import ast
from hashlib import sha256
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def fixture(root, linked):
    script = (root / 'crm/tests/browser-vault-task-refresh.py').read_bytes()
    if sha256(script).hexdigest() != '6c7a9200f674f23aadb0389ac20ca97d758194060cc5da26a9714089630bb7e5':
        raise ValueError('Expected the PR refresh fixture at 1c6585c')
    mock, = [ast.literal_eval(n.value) for n in ast.parse(script).body
             if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'mock']
    mock += """
    window.boardTest = true
    window.proposalFields = {title:'Review <pilot>',next_step:'Compare dates',next_step_due:'2028-03-02'}
    const originalRead=sg.vfs.readText
    sg.vfs.readText=async path=>{
      const raw=await originalRead(path)
      if(mode==='edited' && path.endsWith('t-0042.json'))
        return JSON.stringify({...JSON.parse(raw),next_step:'Changed without a new timestamp'})
      return raw
    }
    """
    if linked:
        for suffix, tag in [('Js', 'script'), ('Css', 'style')]:
            name = 'app.' + suffix.lower()
            body = (root / 'vov/crm-ui' / name).read_text()
            mock += f"""
            sg.load{suffix}=async path=>{{
              if(path!=='subvaults/crm-ui/{name}') throw Error('Unexpected path')
              const el=document.createElement('{tag}')
              el.textContent={json.dumps(body)}
              document.head.append(el)
            }}
            """
    return mock


def trial(page, build, linked, mode):
    root = Path(build)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    page.add_init_script(script=fixture(root, linked))
    page.goto((root / 'vov' / ('loader' if linked else 'crm-ui') / 'index.html').resolve().as_uri())
    status = page.locator('#task-status')
    expect(status).to_contain_text('2 open tasks')
    if linked:
        assert page.evaluate('window.__crmUiFrom') == 'subvaults/crm-ui/'
    toggle = page.locator('#ask-toggle')
    q = page.locator('#ask-q')
    copy = page.locator('.ask-copy')
    action = page.locator('.ask-confirm').last

    def propose():
        toggle.press('Enter')
        agent = page.locator('#ask-agent')
        if not agent.is_checked():
            agent.press('Space')
        q.fill('Draft a task for review')
        q.press('Enter')
        expect(action).to_be_enabled()
        expect(page.locator('.ask-brief h3').last).to_have_text('Review <pilot>')

    propose()
    expect(page.locator('.ask-brief code')).to_have_text('board/tasks/org-task0001.json')
    page.evaluate('m=>{ window.mode=m }', mode)
    action.press('Enter')
    next_id = '0001'
    if build == 'study' and mode != 'nested':
        notice = page.locator('.ask-proposal .ask-earlier')
        expect(notice).to_be_focused()
        expect(status).to_contain_text('unavailable')
        expect(copy).to_have_count(0)
        page.keyboard.press('Escape')
        expect(toggle).to_be_focused()
        if mode == 'changed':
            next_id = '0002'
        else:
            page.evaluate("window.mode='normal'")
        page.locator('.task-panel button').press('Enter')
        expect(status).to_contain_text('3 open tasks' if mode == 'changed' else '2 open tasks')
        propose()
        action.press('Enter')
    expect(copy).to_be_visible()
    expect(page.locator('.ask-result').last).to_be_focused()
    page.keyboard.press('Tab')
    expect(copy).to_be_focused()
    path, raw = copy.inner_text().split('\n', 1)
    assert path == f'board/tasks/org-task{next_id}.json'
    assert json.loads(raw)['title'] == 'Review <pilot>'
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
        for build in ('revised', 'study'):
            for linked in (False, True):
                for width in (320, 390, 1366):
                    for mode in ('changed', 'edited', 'one', 'nested'):
                        page = browser.new_page(viewport={'width': width, 'height': 844})
                        try:
                            trial(page, build, linked, mode)
                            print(build, linked, width, mode, 'PASS')
                        finally:
                            page.close()
        browser.close()
