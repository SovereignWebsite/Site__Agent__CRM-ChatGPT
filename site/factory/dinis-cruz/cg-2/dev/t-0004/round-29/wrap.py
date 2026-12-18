"""Measure the complete author field and outline on both legs of a resize."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def trial(browser, variant, width, wide, route, mode):
    page = browser.new_page(viewport=dict(width=width, height=480))
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path(variant+'.html').resolve().as_uri())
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
    copies=loc('.ask-copy')
    copy=copies.nth(1)
    assert before[1].startswith('crm/tasks/org-task0002.json\n')
    assert 'Check availability' in before[1]
    def settle():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')

    if route=='review':
        key('Escape')
        enter('#fail' if width==390 else '#last')
        enter('#ask-toggle')
        expect(loc('#ask-q')).to_be_focused()
        choices=loc('.ask-copy-choices button:not(.ask-full-steps)')
        key('Tab')
        expect(choices.first).to_be_focused()
        key('Tab')
        expect(choices.nth(1)).to_be_focused()
        key('Enter')
    else:
        copy.focus()
    settle()
    expect(copy).to_be_focused()
    turn=loc('.ask-agent-turn').nth(1)
    names=['Read aloud','Replay','Export the log']
    if route=='review':
        names.insert(0,'Back to drafts')
    actions=[turn.get_by_role('button',name=n,exact=True) for n in names]
    # No action is invoked. Count calls to the copy while it lacks focus.
    node=copy.evaluate_handle("""el=>{
      window.stale=[]
      for(const name of ['focus','scrollIntoView']){
        const fn=el[name].bind(el)
        el[name]=(...args)=>{
          if(document.activeElement!==el) window.stale.push(name)
          return fn(...args)
        }
      }
      return el.firstChild
    }""")
    original=copy.evaluate("""(el,mode)=>{
      el.scrollTop=mode==='middle'?40:el.scrollHeight
      return el.scrollTop
    }""",mode)
    assert original>1
    settle()

    def rows():
        return turn.locator(':scope > .ask-buttons > button').evaluate_all(
            'els=>new Set(els.map(b=>Math.round(b.getBoundingClientRect().top))).size')

    def outline(control,phase):
        settle()
        state=control.evaluate("""el=>{
          const panel=document.querySelector('#ask'),p=panel.getBoundingClientRect()
          const r=el.getBoundingClientRect(),style=getComputedStyle(el)
          return {active:document.activeElement===el,stale:window.stale,
            gap:Math.min(r.top-p.top,p.bottom-r.bottom,r.left-p.left,p.right-r.right),
            outline:style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3,
            overflow:panel.scrollWidth-panel.clientWidth}
        }""")
        assert state['active'] and not state['stale'],(phase,state)
        assert state['gap']>=5 and state['outline'] and state['overflow']<=1,(phase,state)
        return state['gap']

    for target in [wide,width]:
        for button in actions:
            key('Tab')
            expect(button).to_be_focused()
        settle()
        start_rows=rows()
        page.set_viewport_size(dict(width=target,height=480))
        export_gap=outline(actions[-1],'Export after resize')
        end_rows=rows()
        if target==wide:
            assert end_rows==1
            if width==320:
                assert start_rows>1
        if target==width and mode=='manual':
            copy.evaluate('el=>el.scrollTop=56')
            settle()
        for button in reversed(actions[:-1]):
            key('Shift+Tab')
            expect(button).to_be_focused()
        key('Shift+Tab')
        gap=outline(copy,'Return to copy')
        info=copy.evaluate("""(el,n)=>{
          if(el.firstChild!==n)throw Error('Replaced draft text node')
          const r=el.getBoundingClientRect(),p=document.querySelector('#ask').getBoundingClientRect()
          const i=n.data.lastIndexOf('"by": '),j=n.data.indexOf(String.fromCharCode(10),i)
          if(i<0||j<0||!n.data.endsWith('}'))throw Error('Recheck history field')
          function visible(start,end){
            const a=document.createRange()
            a.setStart(n,start);a.setEnd(n,end)
            const rects=Array.from(a.getClientRects())
            return rects.length>0 && rects.every(b=>b.height>0 &&
              b.top>=Math.max(r.top,p.top)-1 && b.bottom<=Math.min(r.bottom,p.bottom)+1 &&
              b.left>=Math.max(r.left,p.left)-1 && b.right<=Math.min(r.right,p.right)+1)
          }
          return {field:visible(i,j),brace:visible(n.length-1,n.length),
            top:el.scrollTop,distance:el.scrollHeight-el.clientHeight-el.scrollTop}
        }""", node)
        print(variant,width,wide,route,mode,target,start_rows,end_rows,export_gap,gap,info,flush=True)
        assert copies.all_text_contents()==before
        if mode=='middle':
            assert abs(info['top']-original)<=1
        elif target==wide or (mode=='end' and variant=='return'):
            assert abs(info['distance'])<=1 and info['field'] and info['brace'],info
        elif mode=='near':
            assert abs(info['top']-near)<=1,info
        elif mode=='manual':
            assert abs(info['top']-56)<=1,info
        if target==wide and mode=='near':
            near=copy.evaluate('el=>{el.scrollTop-=12;return el.scrollTop}')
            settle()
    node.dispose()
    if route=='review':
        key('Tab')
        expect(loc('.ask-back-to-drafts')).to_be_focused()
        key('Enter')
        expect(choices.nth(1)).to_be_focused()
    key('Escape')
    if route=='direct':
        enter('#last')
    enter('.task-panel button')
    expect(loc('.ask-copy,.ask-back-to-drafts,.ask-copy-choices button')).to_have_count(0)
    assert not errors,errors
    page.close()

if __name__=='__main__':
    variants={'candidate':'55f1fb59493abbd5','return':'9e95082fbf0138f5'}
    for name,prefix in variants.items():
        assert hashlib.sha256(Path(name+'.html').read_bytes()).hexdigest().startswith(prefix)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        failed=[]
        for variant in variants:
            for width,wide in [(320,390),(320,1366),(390,1366)]:
                for route in ['direct','review']:
                    for mode in ['end','middle','near','manual']:
                        try:
                            trial(browser,variant,width,wide,route,mode)
                        except Exception as error:
                            failed.append((variant,width,wide,route,mode,str(error)))
                            for context in browser.contexts:
                                context.close()
        browser.close()
        assert not failed,failed
