import {checkDownload} from './check-download.mjs'

// The caller obtains both source IDs independently from its readers. Each
// snapshot needs the full listing and original text, including both tasks.
export function readbackState(crm, working, committed, json) {
  if (!working?.id || working.id !== committed?.id) return {state:'unavailable'}
  try {
    const local = checkDownload(crm, working.id, working, json)
    const head = checkDownload(crm, committed.id, committed, json)
    const {path} = JSON.parse(json)
    // Two different revisions can both have the same "source changed" label.
    const equal = working.files[path] === committed.files[path]
    return {local, head, state:equal ? head : 'copies differ'}
  } catch {
    return {state:'unavailable'}
  }
}
