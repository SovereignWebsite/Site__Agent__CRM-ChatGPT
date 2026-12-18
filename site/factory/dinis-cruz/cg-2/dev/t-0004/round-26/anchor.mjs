// Disposable Ask study. Track only dimensions, never the JSON or scroll events.
export function endTracker() {
  let previous
  return function measure(copy, opening = false) {
    const old = previous
    previous = null
    if (!copy || !copy.clientHeight) return
    const {clientWidth: width, clientHeight: height, scrollHeight: total} = copy
    previous = {copy, width, height, total}
    if (opening || old?.copy !== copy || old.width !== width ||
        old.total !== total || old.height <= height) return
    // A reader who already chose End should still see the bottom. A copy
    // that fit without scrolling has no evidence of this preference.
    const oldEnd = total - old.height
    if (oldEnd > 1 && Math.abs(copy.scrollTop - oldEnd) <= 1) {
      copy.scrollTop = total // The browser clamps to the true fractional limit.
    }
  }
}

// Apply only to pinned local viewer strings. No files or host data modified.
export function study(source) {
  function after(needle, extra) {
    if (source.split(needle).length !== 2) throw Error('Recheck viewer around '+needle)
    source = source.replace(needle, () => needle+'\n'+extra)
  }
  after('const details = new Map();', '      const trackEnd = ('+endTracker.toString()+')();')
  after('target.focus();', '          trackEnd(target, true);')
  after('const active = doc.activeElement;', '          trackEnd(ready.includes(active) ? active : null);')
  return source
}
