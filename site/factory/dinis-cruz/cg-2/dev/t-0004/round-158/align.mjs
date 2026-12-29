// Keep the first line readable when a summary cannot fit below the sticky menu.
function revealTaskSummary(summary) {
  if (document.activeElement !== summary) return
  const top = document.querySelector('#nav').getBoundingClientRect().bottom + 8
  const box = summary.getBoundingClientRect()
  if (box.height > innerHeight - top - 8)
    scrollBy(0, Math.round(box.top - top))
  else if (box.top < top || box.bottom > innerHeight - 8)
    summary.scrollIntoView({block:'center'})
}

// Apply only to the assembled synthetic viewer before the ViV build.
export function align(html) {
  function replaceOnce(before, after) {
    const parts = html.split(before)
    if (parts.length !== 2) throw Error('Unexpected viewer source')
    html = parts.join(after)
  }
  const start='function taskPanel(countHeading)'
  replaceOnce(start,revealTaskSummary.toString()+'\n'+start)
  replaceOnce("title.scrollIntoView({block:'center'})","revealTaskSummary(title)")
  replaceOnce('restoreFocus(summary);','restoreFocus(summary);\n        revealTaskSummary(summary);')
  return html
}
