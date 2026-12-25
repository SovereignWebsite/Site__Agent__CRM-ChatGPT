// Compare display strings only. Never normalize the proposed record or its evidence.
export function spacingNote(before, after) {
  const a = before.trim().split(/(\s+)/u)
  const b = after.trim().split(/(\s+)/u)
  if (a.length !== b.length) return ''
  let first, changed = 0
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue
    if (i % 2 === 0) return ''
    first ??= i
    changed++
  }
  if (!changed) return ''
  const prefix = 'Only spacing changed. '
  if (changed > 1) return prefix + changed + ' gaps changed. '
  function describe(gap) {
    const kind = /^ +$/.test(gap) ? 'space' : /^\u00a0+$/.test(gap) ? 'nonbreaking space' : null
    if (!kind) return null
    return gap.length + ' ' + kind + (gap.length === 1 ? '' : 's')
  }
  const was = describe(a[first]), now = describe(b[first])
  const word = (first + 1) / 2
  return prefix + (was && now ? 'After word ' + word + ', ' + was + ' became ' + now + '. '
    : 'The gap after word ' + word + ' changed. ')
}
