// The two synthetic records consumed by the retry replay, in fixture order.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync, readFileSync } = require('node:fs');
const digest = data => createHash('sha256').update(data).digest('hex');
module.exports = function fixture(path) {
  const pair = {};
  for (const [id,title,stage,owner,next_step,time] of [
    ['t-0042','Offer two pilot dates','working','Design','Select two dates before review.','09:00'],
    ['t-0043','Check agenda','waiting','Dev','Confirm the review slot.','09:05']
  ]) {
    pair['crm/tasks/'+id+'.json'] = {schema:'crm.task/1',id,title,stage,owner,next_step,updated_at:'2026-12-16T'+time+':00Z'};
  }
  const expected = '38e27c65b133968f087b497fd48dea75e8bf36ade92c0a8da74d9e5aa0b1cca7';
  assert.equal(digest(JSON.stringify(pair)),expected);
  if (path === undefined && existsSync('team/data.json')) path = 'team/data.json';
  if (path !== undefined) {
    const bytes = readFileSync(path);
    assert.equal(digest(bytes),'bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f');
    const fromFile = Object.fromEntries(Object.entries(JSON.parse(bytes).files).filter(([p])=>p.startsWith('crm/tasks/')));
    assert.deepEqual(fromFile,pair);
    assert.equal(digest(JSON.stringify(fromFile)),expected);
    return fromFile;
  }
  return pair;
};
