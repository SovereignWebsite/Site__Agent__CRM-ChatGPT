import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {captureTask, previewCaptured, compareCaptured, previewTitle} from './title-preview.mjs'

const A = 'alpha001', B = 'bravo002'
const roundTrip = value => JSON.parse(JSON.stringify(value))

for (const root of ['board', 'crm']) {
  const alternate = root === 'board' ? 'crm' : 'board'
  const original = copy(root)
  const {path, other, request} = original
  const base = captureTask(crm, A, original, path)
  const draft = previewCaptured(crm, A, original, base, request)
  const readBack = () => {
    const x = copy(root)
    x.files[path] = draft.text
    return x
  }

  test(root + ' exact twin, first without a reference and then with one', () => {
    const twin = copy(root)
    assert.deepEqual(previewTitle(crm, twin, request), {path, text:draft.text})
    assert.equal(base.ref, 'crm:alpha001/task/t-0042')
    assert.equal(crm.refExists(crm.readVault(twin.files, {vault_id:B}), base.ref), null)
    assert.throws(() => previewCaptured(crm, B, twin, base, request), /Different source/)
    assert.equal(compareCaptured(crm, A, twin, draft), 'different text')
    const same = readBack()
    assert.equal(same.files[path], draft.text)
    assert.throws(() => compareCaptured(crm, B, same, draft), /Different source/)
    assert.equal(compareCaptured(crm, A, same, roundTrip(draft)), 'same text')
    assert.throws(() => previewCaptured(crm, A, same, base, request), /Stale/)
    assert.deepEqual(original, copy(root))
  })

  test(root + ' missing identity, manifest and pasted IDs supply no authority', () => {
    const x = readBack()
    x.files['manifest.json'] = JSON.stringify({vault_id:A})
    x.list.push('manifest.json')
    for (const id of [null, undefined, '', 'bad id', B]) {
      assert.throws(() => compareCaptured(crm, id, x, {...draft, vault_id:A}), /source/i)
      assert.throws(() => previewCaptured(crm, id, x, base, request), /source/i)
    }
    for (const id of [undefined, '', 'abc', 'alpha001/path', 'alpha001 ']) {
      assert.throws(() => captureTask(crm, id, original, path))
    }
    const unread = {get list() {assert.fail('foreign snapshot inspected')}}
    assert.throws(() => compareCaptured(crm, B, unread, draft), /Different source/)
  })

  test(root + ' identical titles and timestamps, changed list order and mismatched IDs', () => {
    const x = copy(root)
    const first = JSON.parse(x.files[path])
    x.files[other] = JSON.stringify({...first, id:'t-0043'})
    x.list.reverse()
    assert.deepEqual(previewCaptured(crm, A, x, roundTrip(base), {...request, path:other}), draft)
    for (const ref of [base.ref.replace('0042','0043'), base.ref.replace('task','org'),
                       ' '+base.ref, 't-0042', null]) {
      assert.throws(() => previewCaptured(crm, A, x, {...base, ref}, request), /reference/i)
      assert.throws(() => compareCaptured(crm, A, x, {...draft, ref}), /reference/i)
    }
    assert.throws(() => compareCaptured(crm, A, x, {...draft, text:x.files[other]}), /disagree/)
    const moved = copy(alternate)
    assert.throws(() => compareCaptured(crm, A, moved, draft), /original path/)
    assert.throws(() => previewCaptured(crm, A, moved, base, request), /original path/)
    x.files[moved.path] = moved.files[moved.path]
    x.list.push(moved.path)
    assert.throws(() => compareCaptured(crm, A, x, draft), /Duplicate/)
    assert.throws(() => previewCaptured(crm, A, x, base, request), /Duplicate/)
  })

  test(root + ' unavailable, empty and deleted give no comparison', () => {
    const x = readBack()
    x.files[path] = JSON.stringify({...JSON.parse(draft.text), deleted:{by:request.by, at:request.at}})
    for (const snapshot of [x, {list:[], files:{}}, {list:null, files:{}}]) {
      assert.throws(() => compareCaptured(crm, A, snapshot, draft), /original path|unavailable/)
      assert.throws(() => captureTask(crm, A, snapshot, path), /original path|unavailable/)
    }
  })

  test(root + ' partial and invalid siblings, retry with newer evidence', () => {
    const x = copy(root)
    const valid = x.files[other]
    for (const change of [undefined, null, JSON.stringify({...JSON.parse(valid), stage:'unknown'})]) {
      x.files[other] = change
      assert.throws(() => previewCaptured(crm, A, x, base, request), /Invalid source|Incomplete/)
      assert.throws(() => compareCaptured(crm, A, x, draft), /Invalid source|Incomplete/)
    }
    x.files[other] = valid
    x.files[path] = x.files[path].replace('r2', 'r3')
    assert.throws(() => previewCaptured(crm, A, x, base, request), /Stale/)
    const fresh = previewCaptured(crm, A, x, captureTask(crm, A, x, path), request)
    assert.equal(JSON.parse(fresh.text).x_evidence.revision, 'r3')
    const next = readBack()
    next.files[path] = fresh.text
    assert.equal(compareCaptured(crm, A, next, draft), 'different text')
    assert.equal(compareCaptured(crm, A, next, fresh), 'same text')
    assert.equal(compareCaptured(crm, A, next, {...fresh, text:fresh.text+' '}), 'different text')
  })
}
