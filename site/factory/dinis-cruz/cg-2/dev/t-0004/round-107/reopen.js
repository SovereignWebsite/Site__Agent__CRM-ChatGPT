// Synthetic walkthrough only. The bundler places this inside the copied viewer.
const attachTitleTrial = (() => {
  let ended
  const snapshot = () => {
    if (taskIssues || !taskLoad || !V.vault_id || V.vault_id !== window.sg.app.vaultId) return null
    return {id: V.vault_id, signal: taskLoad.signal, list: ALL.map(f => f.path), files: RAWTEXT}
  }

  return row => {
    const source = snapshot()
    if (!row) { ended = null; return }
    const path = row.dataset.path
    if (!source || !/^(crm|board)\/tasks\/t-0042\.json$/.test(path)) return
    const summary = row.querySelector('summary')
    const hint = h('span', {class:'review-hint'}, 'Review ended. Reopen this task to check the evidence and start again.')
    if (ended?.id === source.id && ended.path === path) summary.append(hint)
    let clear
    row.addEventListener('toggle', () => {
      clear?.()
      if (!row.open || !row.isConnected || source.signal.aborted) return
      const panel = h('div', {class:'title-trial'})
      row.append(panel)
      const stop = () => {
        ended = {id: source.id, path}
        panel.remove()
        if (row.isConnected) summary.append(hint)
      }
      clear = () => {
        source.signal.removeEventListener('abort', stop)
        panel.remove()
      }
      let review
      try {
        review = trialApi.beginTitleReview(CRM, snapshot, path)
      } catch {
        panel.textContent = 'Review unavailable. Check the source and refresh tasks.'
        return
      }
      source.signal.addEventListener('abort', stop, {once:true})
      ended = null
      hint.remove()
      const task = JSON.parse(source.files[path])
      const field = h('input', {type:'text', autocomplete:'off'})
      const action = h('button', {type:'button'}, 'Preview title')
      const result = h('p', {role:'status'})
      panel.append(h('strong', {}, 'Evidence revision ' + unsecret(task.x_evidence?.revision || 'unknown')),
        h('p', {}, 'Practice only. Closing or refreshing clears this draft. Nothing is saved.'),
        h('label', {}, 'Proposed title', field), action, result)
      field.addEventListener('input', () => { result.textContent = '' })
      action.addEventListener('click', () => {
        if (!row.isConnected || !row.open || !panel.isConnected) return
        if (!field.value.trim()) {
          result.textContent = 'Enter a title to preview.'
          field.focus()
          return
        }
        try {
          const draft = review.preview({title:field.value, by:'Design', at:new Date().toISOString()})
          const after = JSON.parse(draft.text)
          result.textContent = 'Current title — ' + unsecret(task.title) + '. Proposed title — ' + unsecret(after.title) + '.'
        } catch {
          clear()
          summary.append(h('span', {class:'review-hint'}, 'Review unavailable. Refresh tasks and check the source.'))
          summary.focus()
        }
      })
    })
  }
})()
