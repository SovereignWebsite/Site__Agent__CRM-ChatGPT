// Node 24. Build a single offline HTML file, preserving the reviewed module.
import {createReviewer,examples} from './review.mjs'
import {writeFileSync} from 'node:fs'

function demonstrate() {
  const {orchard,harbour}=examples()
  const el=id=>document.getElementById(id)
  const captured=orchard.exportJSON()
  const changes={
    newer:()=>({...orchard.readTarget(),recordRevision:'v2',task:{...orchard.readTarget().task,updated_at:'2026-12-16T01:01:00Z'}}),
    sameTime:()=>({...orchard.readTarget(),recordRevision:'v2'})
  }
  // Select complete test cases. A user-entered dataset name never supplies identity.
  const cases=[
    [orchard, null, orchard.readTarget, 'Unknown','Orchard','Request the original handover. JSON alone does not establish its source.'],
    [orchard, orchard, harbour.readTarget,'Orchard','Harbour','Open the original dataset. The matching task and timestamp are insufficient.'],
    [orchard, orchard, orchard.readTarget,'Orchard','Orchard','The owner can compare the proposed change. A fresh check is still required before any save.'],
    [orchard, orchard, changes.newer,'Orchard','Orchard','The task advanced to 01:01. Review the latest task and prepare a new proposal.'],
    [orchard, orchard, changes.sameTime,'Orchard','Orchard','The version changed even though the timestamp stayed at 01:00. Prepare a new proposal.'],
    [harbour, orchard, orchard.readTarget,'Orchard','Orchard','The Harbour operation does not belong to this Orchard handover. Obtain the original proposal.'],
    [harbour, harbour, harbour.readTarget,'Harbour','Harbour','The Harbour proposal matches its own source record. The owner can now review it.']
  ]
  const gate=createReviewer({readOrigin:()=>activeOrigin?.readOrigin(),readTarget:()=>activeTarget()})
  let activeOrigin,activeTarget
  async function render(){
    const [payload,origin,target,from,to,advice]=cases[Number(el('scenario').value)]
    activeOrigin=origin
    activeTarget=target
    const proposal=JSON.parse(payload.exportJSON())
    el('state').textContent='Checking…'
    el('result').dataset.ready='false'
    el('advice').textContent=''
    el('from').textContent=from
    el('to').textContent=to
    el('version').textContent=target().recordRevision+' · '+target().task.updated_at.slice(11,16)+' UTC'
    el('json').textContent=JSON.stringify(proposal,null,2)
    el('operation').textContent=proposal.operation
    el('compare').textContent=payload.exportJSON()===captured?'Original Orchard example':'Same edit with the Harbour operation ID'
    const result=await gate.review(proposal)
    if(result.state==='Review superseded')return
    el('state').textContent=result.state
    el('advice').textContent=advice
    el('result').dataset.ready=String(result.ready)
  }
  el('scenario').onchange=render
  el('again').onclick=render
  return render()
}

const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CRM · Review a detached proposal</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f5ef;color:#183a32;font:16px/1.5 system-ui}
main{max-width:780px;margin:auto;padding:clamp(16px,4vw,36px)}
h1{font:600 clamp(28px,5vw,40px)/1.15 Georgia;margin:12px 0}h2{font-size:21px;margin:0 0 5px}
p{margin:6px 0 14px}small,dt{font-size:14px;color:#486359}header small{letter-spacing:.09em;font-weight:700}
label{font-weight:650}select,button{font:inherit;border:1px solid #7b9186;border-radius:7px;padding:10px;max-width:100%;background:white;color:inherit}
select{display:block;width:100%;margin:6px 0 14px}button{background:#184d42;color:white;cursor:pointer}
:focus-visible{outline:3px solid #bc620f;outline-offset:3px}
section,details{border-radius:12px;padding:17px;background:white;margin:12px 0;border:1px solid #d8dfd8}
#result{background:#fff0d9;border-color:#e3c392;color:#663908}
#result[data-ready=true]{background:#def1e5;border-color:#a2c9b4;color:#174734}
dl{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0}dd{margin:0;font-weight:650}
summary{cursor:pointer;font-weight:650}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}
</style>
<main><header><small>CRM / T-0004 · OFFLINE EXAMPLE</small>
<h1>Which dataset owns this proposal?</h1>
<p>Orchard and Harbour both have T1 at 01:00 UTC with the same owner and edit. The receiver checks a separate source record before owner review.</p></header>
<label for="scenario">Example handover</label>
<select id="scenario"><option value="0">JSON only</option><option value="1">Different dataset</option><option value="2">Matching Orchard record</option><option value="3">Newer timestamp</option><option value="4">New version, same time</option><option value="5">Swapped operation</option><option value="6">Matching Harbour record</option></select>
<section id="result" role="status" aria-live="polite"><h2 id="state">Checking…</h2><p id="advice"></p><button id="again">Check again</button></section>
<section><h2>T1 · Check layout</h2><small id="compare"></small>
<dl><div><dt>Source record</dt><dd id="from"></dd></div><div><dt>Open dataset</dt><dd id="to"></dd></div>
<div><dt>Proposal base</dt><dd>01:00 UTC</dd></div><div><dt>Current version</dt><dd id="version"></dd></div></dl>
<small>Operation · <span id="operation"></span></small></section>
<details><summary>Inspect proposal JSON</summary><pre id="json"></pre></details>
<small>Read-only synthetic data. The selector changes test fixtures. A real host must independently establish the source and destination. No approvals, saves or sends.</small></main>
<script>
${createReviewer.toString()}
${examples.toString()}
(${demonstrate.toString()})();
</script></html>\n`
writeFileSync(new URL('./review.html',import.meta.url),html)
