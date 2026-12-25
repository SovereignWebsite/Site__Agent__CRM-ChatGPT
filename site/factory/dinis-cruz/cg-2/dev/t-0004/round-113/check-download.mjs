import {compareCaptured, previewCaptured} from './title-preview.mjs'

// Read-only comparison of the exact practice download. The trusted source ID
// and complete fresh snapshot come from the caller, never from the download.
export function checkDownload(crm, vaultId, fresh, json) {
  const draft = JSON.parse(json)
  if (!draft || typeof draft !== 'object' ||
      Object.keys(draft).sort().join('|') !== 'baseText|path|ref|text' ||
      !Object.values(draft).every(value => typeof value === 'string') ||
      JSON.stringify(draft, null, 2) + '\n' !== json)
    throw Error('Expected an unmodified practice file format')

  const current = compareCaptured(crm, vaultId, fresh, draft)
  const base = compareCaptured(crm, vaultId, fresh, {...draft, text:draft.baseText})
  // An obsolete base cannot establish anything about the current task.
  if (current !== 'same text' && base !== 'same text') return 'source changed'

  // Replay the narrow model edit even when the current text equals the draft.
  // Agreement proves consistency only. This cannot authenticate a requester.
  const record = JSON.parse(draft.text)
  const initial = {...fresh, files:{...fresh.files, [draft.path]:draft.baseText}}
  const expected = previewCaptured(crm, vaultId, initial, draft, {
    title:record.title, by:'Design', at:record.updated_at
  })
  if (expected.text !== draft.text) throw Error('Unexpected draft delta')
  return current === 'same text' ? 'same text' : 'same base'
}
