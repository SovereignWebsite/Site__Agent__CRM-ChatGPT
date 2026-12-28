// Dependencies are the viewer's own model, text filter, DOM helpers and task row.
export function addEvidence(row, refs, {CRM, unsecret, h, link}) {
  if (refs == null || (Array.isArray(refs) && !refs.length)) return
  const values = Array.isArray(refs) ? refs : [null]
  function label(value) {
    if (typeof value !== 'string' || value !== value.trim() || unsecret(value) !== value)
      return 'Unsupported or hidden reference'
    const ref = CRM.parseRecordRef(value)
    if (!ref) return 'Unsupported or hidden reference'
    if (ref.kind !== 'https') return value
    const url = new URL(ref.url)
    return url.origin + url.pathname + (/[?#]/.test(value) ? ' (query or fragment hidden)' : '')
  }
  const title = row.querySelector('summary')
  const back = () => {
    title.focus({preventScroll:true})
    title.scrollIntoView({block:'center'})
  }
  const list = h('ol', {tabindex:'0', 'aria-label':'Evidence'},
    values.map(value => h('li', {}, h('bdi', {dir:'ltr'}, label(value)))))
  const block = h('div', {class:'task-evidence'},
    h('h3', {}, 'Evidence'), list, link('Back to task', back))
  block.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    back()
  })
  list.addEventListener('focus', () => list.scrollIntoView({block:'start'}))
  row.append(block)
}

export const styles = `
.task-evidence{margin:0 12px 8px}
.task-evidence h3{font-size:1rem;margin:12px 0 6px}
.task-evidence ol{padding-inline-start:1.6rem;margin:0;scroll-margin-top:calc(var(--nav-h,0px) + 10px)}
.task-evidence li{padding-block:4px;overflow-wrap:anywhere}
.task-evidence .link{min-height:44px}
`
