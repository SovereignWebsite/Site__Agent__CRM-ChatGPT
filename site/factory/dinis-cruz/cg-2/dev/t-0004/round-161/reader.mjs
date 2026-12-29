// One listener set per viewer. Hold a DOM node only for the focused list.
function watchTaskSize() {
  let frame, width = innerWidth, anchor
  const listSelector = '.task-evidence ol'
  const menu = () => document.querySelector('#nav').offsetHeight

  function remember() {
    // A scroll event caused by reflow can arrive before the resize handler.
    if (width !== innerWidth) return
    const list = document.activeElement
    anchor = null
    if (!list?.matches(listSelector)) return
    const edge = menu()
    if (list.getBoundingClientRect().top >= edge) return
    for (const item of list.children) {
      const box = item.getBoundingClientRect()
      if (box.top >= innerHeight) break
      if (box.top >= edge && box.bottom <= innerHeight) {
        anchor = item
        break
      }
    }
  }

  window.addEventListener('scroll', remember, {passive:true})
  document.addEventListener('focusout', () => {
    cancelAnimationFrame(frame)
    anchor = null
    width = innerWidth
  })
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame)
    const target = document.activeElement
    const evidence = target?.matches(listSelector)
    if (!evidence && !target?.matches('.task-list summary')) {
      width = innerWidth
      return
    }
    const saved = evidence && anchor
    frame = requestAnimationFrame(() => {
      const widthChanged = innerWidth !== width
      width = innerWidth
      if (!target.isConnected || document.activeElement !== target) return
      const gap = evidence ? 10 : 8
      const top = menu() + gap
      if (widthChanged && saved && saved.parentElement === target) {
        const item = saved.getBoundingClientRect()
        // Keep the same first readable item even through consecutive resizes.
        scrollBy(0, Math.round(item.top - top))
        return
      }
      const box = target.getBoundingClientRect()
      if (!widthChanged && box.top < top && box.bottom > top) return
      if (box.top < top - 1 || box.bottom > innerHeight - gap)
        scrollBy(0, Math.round(box.top - top))
    })
  })
}

export function install(html) {
  const marker = 'function taskPanel(countHeading)'
  if (html.split(marker).length !== 2) throw Error('Unexpected viewer source')
  return html.replace(marker, () => ';(' + watchTaskSize.toString() + ')();\n' + marker)
}
