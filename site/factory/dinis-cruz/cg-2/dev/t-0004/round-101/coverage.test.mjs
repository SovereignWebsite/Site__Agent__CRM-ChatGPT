import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {previewTitle as legacy} from './old.mjs'
import {previewTitle, taskCoverage} from './title-preview.mjs'

function change(x, path, delta) {
  x.files[path] = JSON.stringify({...JSON.parse(x.files[path]), ...delta})
}
const zero = {state:'empty', open:0, done:0, parked:0, deleted:0}
const pair = {...zero, state:'complete', open:2}
for (const root of ['crm', 'board']) {
  for (const delta of [{stage:'unknown'}, {title:' '}, {owner:''}, {history:[{}]},
                       {about:'missing-company'}, {next_step_due:'tomorrow'}]) {
    test(root + ' invalid sibling ' + Object.keys(delta)[0], () => {
      const x = copy(root)
      const before = structuredClone(x)
      const good = legacy(crm, x, x.request)
      change(x, x.other, delta)
      const invalid = structuredClone(x)
      assert.deepEqual(legacy(crm, x, x.request), good)
      assert.deepEqual(taskCoverage(crm, x), {state:'incomplete'})
      assert.throws(() => previewTitle(crm, x, x.request), /Invalid source/)
      assert.deepEqual(x, invalid)
      x.files[x.other] = before.files[x.other]
      assert.deepEqual(taskCoverage(crm, x), pair)
      assert.deepEqual(previewTitle(crm, x, x.request), good)
      assert.deepEqual(x, before)
    })
  }

  test(root + ' missing listing, failed reads and empty listing', () => {
    const x = copy(root)
    for (const list of [null, undefined, [undefined], Array(1), ['']]) {
      assert.deepEqual(taskCoverage(crm, {...x, list}), {state:'unavailable'})
    }
    for (const files of [undefined, {}, {[x.path]:x.files[x.path]}, {[x.other]:x.files[x.other]}]) {
      assert.deepEqual(taskCoverage(crm, {...x, files}), {state:'incomplete'})
      assert.throws(() => previewTitle(crm, {...x, files}, x.request), /Incomplete/)
    }
    assert.deepEqual(taskCoverage(crm, {list:[], files:{}}), zero)
    assert.deepEqual(taskCoverage(crm, {...x, list:[]}), {state:'incomplete'})
    assert.deepEqual(taskCoverage(crm, {...x, list:[...x.list, x.path]}), {state:'incomplete'})
    const nested = root + '/tasks/t-0042/evidence/task.json'
    assert.deepEqual(taskCoverage(crm, {list:[nested], files:{[nested]:x.files[x.path]}}), zero)
  })

  test(root + ' completion, parking and tombstones are distinct', () => {
    const x = copy(root)
    change(x, x.path, {stage:'done'})
    change(x, x.other, {stage:'parked'})
    assert.deepEqual(taskCoverage(crm, x), {...pair, open:0, done:1, parked:1})
    const deleted = {by:'Design', at:x.request.at}
    change(x, x.path, {deleted})
    assert.deepEqual(taskCoverage(crm, x), {...pair, open:0, parked:1, deleted:1})
    change(x, x.other, {deleted})
    assert.deepEqual(taskCoverage(crm, x), {...pair, open:0, deleted:2})
  })

  test(root + ' retry cannot revive a stale proposal', () => {
    const x = copy(root)
    const sibling = x.files[x.other]
    change(x, x.other, {stage:'unknown'})
    assert.throws(() => previewTitle(crm, x, x.request), /Invalid source/)
    x.files[x.other] = sibling
    x.files[x.path] = x.files[x.path].replace('r2', 'r3')
    assert.deepEqual(taskCoverage(crm, x), pair)
    assert.throws(() => previewTitle(crm, x, x.request), /Stale/)
    const fresh = previewTitle(crm, x, {...x.request, baseText:x.files[x.path]})
    assert.equal(JSON.parse(fresh.text).x_evidence.revision, 'r3')
  })
}
