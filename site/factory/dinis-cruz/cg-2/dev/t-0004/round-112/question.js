// Synthetic viewer trial. Run once after the existing Ask drawer has mounted.
(() => {
  const drawer = document.getElementById('ask')
  const question = drawer.querySelector('#ask-q')
  const viewport = window.visualViewport
  function reveal() {
    if (document.activeElement !== question || drawer.hidden) return
    const box = question.getBoundingClientRect()
    const panel = drawer.getBoundingClientRect()
    const style = getComputedStyle(question)
    const edge = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
    const y = viewport?.offsetTop ?? 0
    const top = Math.max(panel.top, y)
    const bottom = Math.min(panel.bottom, y + (viewport?.height ?? innerHeight))
    if (bottom <= top || (box.top - edge >= top && box.bottom + edge <= bottom)) return
    // Scroll only the drawer. Do not refocus, select text or move the page.
    drawer.scrollTop += Math.round((box.top + box.bottom - top - bottom) / 2)
  }
  const layout = new ResizeObserver(reveal)
  question.addEventListener('focus', () => {
    layout.observe(drawer)
    layout.observe(question)
    for (const child of drawer.children) {
      if (child.contains(question)) break
      layout.observe(child)
    }
    viewport?.addEventListener('resize', reveal)
  })
  question.addEventListener('blur', () => {
    layout.disconnect()
    viewport?.removeEventListener('resize', reveal)
  })
})()
