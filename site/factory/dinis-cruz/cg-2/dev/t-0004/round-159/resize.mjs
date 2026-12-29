// Install once per viewer, outside taskPanel, so refreshing adds no listeners.
function watchTaskSize() {
  let frame, width = innerWidth
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame)
    const title = document.activeElement
    if (!title?.matches('.task-list summary')) {
      width = innerWidth
      return
    }
    frame = requestAnimationFrame(() => {
      const widthChanged = innerWidth !== width
      width = innerWidth
      if (!title.isConnected || document.activeElement !== title) return
      // The menu may still be below its sticky position before scrolling.
      const top = document.querySelector('#nav').offsetHeight + 8
      const box = title.getBoundingClientRect()
      // A phone toolbar may move while someone is reading the bottom
      // of a tall summary. Leave that scroll position alone.
      if (!widthChanged && box.top < top && box.bottom > top) return
      if (box.top < top - 1 || box.bottom > innerHeight - 8)
        scrollBy(0, Math.round(box.top - top))
    })
  })
}

export function install(html) {
  const marker = 'function taskPanel(countHeading)'
  if (html.split(marker).length !== 2) throw Error('Unexpected viewer source')
  return html.replace(marker, () => ';(' + watchTaskSize.toString() + ')();\n' + marker)
}
