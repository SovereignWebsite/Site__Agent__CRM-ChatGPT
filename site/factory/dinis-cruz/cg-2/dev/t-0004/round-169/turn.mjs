// Keep the focused check visible when the screen turns. Ignore same-orientation
// toolbar changes and leave the user's focus and manual scroll alone otherwise.
const checkRegion = document.querySelector('main > section')
const draftBox = document.querySelector('form aside')
const landscape = matchMedia('(orientation: landscape)')
landscape.addEventListener('change', () => {
  requestAnimationFrame(() => {
    if (!checkRegion || checkRegion.hidden || document.activeElement !== checkRegion) return
    const {top,bottom} = checkRegion.getBoundingClientRect()
    const start = draftBox.getBoundingClientRect().top
    const height = document.documentElement.clientHeight
    const space = height - 16
    // If both cannot fit, prioritise the result. Never truncate long text.
    const first = bottom - start <= space ? start : top
    const delta = bottom - first > space || first < 8 ? first - 8
      : Math.max(0,bottom + 8 - height)
    if (delta) window.scrollBy({top:delta,behavior:'instant'})
  })
})
