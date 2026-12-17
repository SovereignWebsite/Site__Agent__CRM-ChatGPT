// Proposed allocator for synthetic comparisons only. A deleted record may
// still have a path and be restored. Never use this as a write reservation.
export function nextTaskId(v) {
  let max = 0n
  function include(id) {
    const match = /^org-task(\d{4,})$/.exec(id)
    if (match) {
      const value = BigInt(match[1])
      if (value > max) max = value
    }
  }
  for (const item of v.tasks || []) include(item.id)
  for (const item of v.gone?.task || []) include(item.id)
  for (const id of v.board_paths?.tasks?.keys() || []) include(id)
  return 'org-task' + String(max + 1n).padStart(4, '0')
}
