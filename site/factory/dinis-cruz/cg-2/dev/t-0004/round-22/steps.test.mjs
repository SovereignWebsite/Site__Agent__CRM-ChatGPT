import test from 'node:test'
import assert from 'node:assert/strict'
import {excerpts} from './steps.mjs'
import {unsecret} from './compat/crm/llm/llm.mjs'
const prefix='Confirm the meeting details with the events team before choosing '
const length=s=>Array.from(new Intl.Segmenter('en',{granularity:'grapheme'}).segment(s)).length

test('unrelated steps keep their leading text',()=>{
  const full=['', 'a'.repeat(48),'b'.repeat(49)]
  assert.deepEqual(excerpts(full),['',full[1],'b'.repeat(47)+'…'])
})
test('nested shared prefixes, repeats and reversed arrival',()=>{
  const middle='Wednesday '+prefix.repeat(4)
  const steps=['Tuesday',middle+'morning',middle+'afternoon','Tuesday'].map(s=>prefix+s)
  const orig=Object.freeze(steps)
  const labels=excerpts(orig)
  assert.match(labels[0],/Tuesday/)
  assert.match(labels[1],/morning/)
  assert.match(labels[2],/afternoon/)
  assert.equal(labels[3],labels[0])
  assert.deepEqual(excerpts([...steps].reverse()),[...labels].reverse())
  assert.ok(labels.every(s=>length(s)<=48))
})
test('a shorter complete step and a longer continuation',()=>{
  const result=excerpts([prefix+'Tuesday',prefix+'Tuesday afternoon'])
  assert.notEqual(...result)
  assert.match(result[1],/afternoon/)
})
test('preserve combining marks and joined emoji at the clip',()=>{
  for(const g of ['a\u0301','👩‍💻']){
    const text=g.repeat(51)
    assert.equal(excerpts([text])[0],g.repeat(47)+'…')
    const result=excerpts([text+' A',text+' B'])
    assert.ok(result.every(s=>length(s)<=48))
    assert.notEqual(...result)
  }
})
test('only compare redacted values, with proposal numbers as fallback',()=>{
  const fake=s=>prefix+'github_'+'pat_'+s.repeat(32)
  const values=['A','B'].map(c=>unsecret(fake(c)))
  assert.deepEqual(values,[prefix+'[hidden]',prefix+'[hidden]'])
  const [a,b]=excerpts(values)
  assert.equal(a,b)
})
test('bounded output when a difference occurs late',()=>{
  for(let i=48;i<190;i++){
    const result=excerpts(['A','B'].map(v=>'q'.repeat(i)+v+'z'.repeat(150)))
    assert.ok(result.every(s=>length(s)<=48))
    assert.match(result[0],/A/)
    assert.match(result[1],/B/)
  }
})
