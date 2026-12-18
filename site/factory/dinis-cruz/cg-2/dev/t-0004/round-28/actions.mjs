// Only for disposable copies. Track the focused action, never the JSON.
export function watchActions(copy, panel, doc, signal) {
  const turn = copy.closest('.ask-agent-turn')
  if (!turn || signal.aborted || typeof ResizeObserver !== 'function') return
  function onFocus(event) {
    const action = event.target
    if (!action.matches('.ask-agent-turn > .ask-buttons > button') ||
        turn.querySelector('.ask-copy[data-draft-label]') !== copy) return
    let live = true
    const observer = new ResizeObserver(() => {
      if (!live || signal.aborted || doc.activeElement !== action ||
          !turn.contains(copy) || !panel.contains(action) || panel.hidden) return
      action.scrollIntoView?.({block: 'nearest'})
    })
    function stop() {
      live = false
      observer.disconnect()
      action.removeEventListener('blur', stop)
      signal.removeEventListener('abort', stop)
    }
    action.addEventListener('blur', stop)
    signal.addEventListener('abort', stop)
    observer.observe(panel)
  }
  turn.addEventListener('focusin', onFocus)
  signal.addEventListener('abort', () => turn.removeEventListener('focusin', onFocus), {once: true})
}

export function study(source) {
  const needle='box.append(copy);'
  if (source.split(needle).length!==2) throw Error('Check draft creation')
  return source.replace(needle, () => needle+'\n          if (signal) ('+watchActions.toString()+')(copy, panel, doc, signal);')
}

export const css='.ask-agent-turn > .ask-buttons > button { scroll-margin-block: 8px }'
