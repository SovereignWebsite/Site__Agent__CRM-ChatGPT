// Only follow a visible, focused check. A reader may deliberately scroll away.
const panel = document.querySelector('main > section')
const reason = document.querySelector('form aside')
let lastHeight = innerHeight
let lastWidth = innerWidth
let wasLandscape = innerWidth > innerHeight
let anchor
let reading = false
let frame
function rememberCheck() {
  anchor = scrollY
  reading = false
}
// Ignore browser scroll adjustments during a resize. Between resizes the
// reader can scroll away and return to the last position or check again.
window.addEventListener('scroll', () => {
  if (document.activeElement === panel && innerWidth === lastWidth && innerHeight === lastHeight && !frame)
    reading = Math.abs(scrollY - anchor) > 1
}, {passive:true})
function placeCheck() {
  const height = innerHeight
  const landscape = innerWidth > height
  const turned = landscape !== wasLandscape
  const sameWidth = innerWidth === lastWidth
  const reduced = height < lastHeight || innerWidth < lastWidth
  frame = 0
  lastHeight = height
  lastWidth = innerWidth
  wasLandscape = landscape
  if (panel.hidden || document.activeElement !== panel) return
  const {top,bottom} = panel.getBoundingClientRect()
  if (!turned && (!reduced || reading || (sameWidth && scrollY < anchor - 1))) return
  const start = reason.getBoundingClientRect().top
  const space = height - 16
  const first = bottom - start <= space ? start : top
  const delta = bottom - first > space || first < 8 ? first - 8
    : Math.max(0,bottom + 8 - height)
  if (delta) window.scrollBy({top:delta,behavior:'instant'})
  rememberCheck()
}
window.addEventListener('resize', () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(placeCheck)
})
