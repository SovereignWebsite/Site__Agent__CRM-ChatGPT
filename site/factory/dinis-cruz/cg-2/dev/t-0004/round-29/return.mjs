// Disposable vault viewer experiment. Keep an end position only during a
// trip through this turn's actions. Never move an unfocused draft.
export function trackReturn(drawer) {
  const drafts = new WeakMap()
  const row = '.ask-agent-turn > .ask-buttons > button, .ask-back-to-drafts'
  const selector = '.ask-copy[data-draft-label]'
  drawer.addEventListener('focusout', event => {
    const from = event.target, to = event.relatedTarget
    const turn = from.closest('.ask-agent-turn')
    if (!turn) return
    if (from.matches(selector)) {
      drafts.delete(from)
      const end = from.scrollHeight - from.clientHeight
      if (to?.matches?.(row) && turn.contains(to) && end > 1 && Math.abs(from.scrollTop - end) <= 1) {
        drafts.set(from, {top: from.scrollTop, width: from.clientWidth, height: from.clientHeight})
      }
    } else if (!to?.matches?.(row + ', ' + selector) || !turn.contains(to)) {
      for (const copy of turn.querySelectorAll(selector)) drafts.delete(copy)
    }
  })
  drawer.addEventListener('focusin', event => {
    const copy = event.target
    if (!copy.matches(selector)) return
    const turn = copy.closest('.ask-agent-turn')
    const old = drafts.get(copy)
    drafts.delete(copy)
    if (!old || !turn || !event.relatedTarget?.matches?.(row) ||
        !turn.contains(event.relatedTarget) || copy.clientWidth >= old.width ||
        copy.clientHeight !== old.height || Math.abs(copy.scrollTop - old.top) > 1) return
    copy.scrollTop = copy.scrollHeight
  })
}
export function study(js) {
  const needle="const drawer = document.getElementById('ask');"
  if (js.split(needle).length !== 2) throw Error('Recheck drawer mount')
  return js.replace(needle, () => needle+'\n  ('+trackReturn.toString()+')(drawer);')
}
