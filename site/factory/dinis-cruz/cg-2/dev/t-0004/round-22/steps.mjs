// Synthetic UI experiment. Inputs have already passed through CRM's unsecret.
// Keep the existing prefix unless multiple different steps share it.
export function excerpts(steps){
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'grapheme'}):null
  const parts=steps.map(s=>segmenter?Array.from(segmenter.segment(s),x=>x.segment):Array.from(s))
  const labels=parts.map(a=>a.length<=48?a.join(''):a.slice(0,47).join('')+'…')
  const buckets=new Map()
  for(const [i,label] of labels.entries()){
    if(!buckets.has(label))buckets.set(label,[])
    buckets.get(label).push(i)
  }
  for(const group of buckets.values()){
    if(group.length<2)continue
    // Adjacent distinct strings in sorted order give the longest shared
    // prefix for each step, even when two diverge much later than a third.
    const unique=new Map(group.map(i=>[steps[i],i]))
    const sorted=[...unique.keys()].sort()
    if(sorted.length===1)continue
    const common=new Map()
    for(let j=1;j<sorted.length;j++){
      const left=sorted[j-1],right=sorted[j]
      const a=parts[unique.get(left)],b=parts[unique.get(right)]
      let n=0
      while(n<a.length&&a[n]===b[n])n++
      common.set(left,Math.max(common.get(left)||0,n))
      common.set(right,n)
    }
    for(const i of group){
      const a=parts[i],n=common.get(steps[i])
      let start=Math.max(0,n-12)
      while(start>0&&n-start<20&&!/\s/u.test(a[start-1]))start--
      const from=Math.max(0,Math.min(start,a.length-47))
      const end=from?from+46:47
      labels[i]=(from?'…':'')+a.slice(from,a.length<=end+1?end+1:end).join('')+(a.length>end+1?'…':'')
    }
  }
  return labels
}

export function study(source){
  function edit(from,to){
    if(source.split(from).length!==2)throw Error('Recheck panel revision: '+from)
    source=source.replace(from,()=>to)
  }
  edit('let draftNumber = 0;',excerpts.toString()+`
  const fullSteps = new WeakMap();
  let draftNumber = 0;`)
  edit('function draftLabel(number, task) {','function draftLabel(number, task, excerptOverride) {')
  edit('const next = excerpt(task.next_step, 48);','const next = excerptOverride ?? excerpt(task.next_step, 48);')
  edit('}, r.copy));\n          if (doc.activeElement',`}, r.copy));
          if (signal) fullSteps.set(box.lastElementChild, {
            number, title: llm.unsecret(p.after.title), next_step: llm.unsecret(p.after.next_step || '')
          });
          if (doc.activeElement`)
  edit('if (ready.length) {',`if (ready.length) {
      const rows = ready.map(target => fullSteps.get(target));
      const steps = rows.map(row => row.next_step.replace(/\\s+/gu, ' ').trim());
      const short = excerpts(steps);
      function name(i, expanded) {
        const row = rows[i];
        return draftLabel(row.number, row, expanded ? row.next_step : short[i]);
      }
      function setLabel(target, i, expanded) {
        const label = name(i, expanded);
        target.setAttribute('data-draft-label', label);
        target.setAttribute('aria-label', 'Task path and draft JSON · ' + label);
        return label;
      }
      ready.forEach((target, i) => setLabel(target, i, false));`)
  edit('reviewCopy.hidden = false;',`if (ready.length > 1 && steps.some((s,i) => short[i] !== s || s !== rows[i].next_step)) {
        let expanded = false;
        const toggleSteps = el('button', { type: 'button', class: 'quiet ask-full-steps',
          onclick: () => {
            if (!reviewCopy.contains(toggleSteps)) return;
            expanded = !expanded;
            choices.forEach((choice,i) => {
              choice.textContent = 'Review ' + setLabel(ready[i], i, expanded);
            });
            toggleSteps.textContent = expanded ? 'Shorten next steps' : 'Show full next steps';
          } }, 'Show full next steps');
        reviewCopy.append(toggleSteps);
      }
      reviewCopy.hidden = false;`)
  edit('onclick: () => choice.focus()',`onclick: event => {
                if (event.currentTarget !== backToDrafts || !reviewCopy.contains(choice)) return;
                const group = choice.closest('details');
                if (group) group.open = true;
                choice.focus();
              }`)
  return source
}
