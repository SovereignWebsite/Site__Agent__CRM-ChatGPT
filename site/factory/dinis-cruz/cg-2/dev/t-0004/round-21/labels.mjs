// Use the existing redactor before clipping. A panel-local number identifies
// the proposal even when the title, suggested file and visible excerpt repeat.
export function draftLabel(number,task,redact){
  function excerpt(value,limit){
    const chars=Array.from(redact(String(value??'')).replace(/\s+/gu,' ').trim())
    return chars.length>limit?chars.slice(0,limit-1).join('')+'…':chars.join('')
  }
  const title=excerpt(task.title,42)||'Task'
  const next=excerpt(task.next_step,48)
  return ['Draft '+number,title,next&&'Next step · '+next].filter(Boolean).join(' · ')
}

// Apply only to disposable viewer strings. Do not edit a source checkout.
export function study(source){
  function edit(from,to){
    if(source.split(from).length!==2)throw Error('Recheck pinned panel: '+from)
    source=source.replace(from,()=>to)
  }
  edit('let reviewTarget = null;',draftLabel.toString()+`
  let taskNumber = 0;
  let reviewTarget = null;
  const otherCopies = el('div', { hidden: true, style: 'max-width:100%;min-width:0' });
  const buttonStyle = 'min-height:44px;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:left';
  `)
  edit("class: 'ask-buttons' }, reviewCopy, go, stop","class: 'ask-buttons' }, reviewCopy, otherCopies, go, stop")
  edit('reviewCopy.hidden = !reviewTarget;',`reviewCopy.hidden = !reviewTarget;
    otherCopies.replaceChildren();
    otherCopies.hidden = ready.length < 2;
    reviewCopy.setAttribute('style', buttonStyle);
    reviewCopy.textContent = 'Review draft';
    if (ready.length > 1) {
      reviewCopy.textContent = 'Review ' + reviewTarget.getAttribute('data-task-title');
      const links = Array.from(ready).slice(0,-1).reverse().map(target =>
        el('button', { class: 'quiet review-other', type: 'button', style: buttonStyle,
          onclick: event => { if (otherCopies.contains(event.currentTarget) && !otherCopies.hidden && answers.contains(target)) target.focus(); } },
          'Review ' + target.getAttribute('data-task-title')));
      if (links.length === 1) otherCopies.append(links[0]);
      else otherCopies.append(el('details', {}, el('summary', {}, 'Earlier drafts (' + links.length + ')'), ...links));
    }`)
  edit("const dismissed = () => signal", "const number = signal ? ++taskNumber : 0;\n    const dismissed = () => signal")
  edit("signal ? llm.unsecret(p.after?.title || 'Task') : null","signal ? draftLabel(number, p.after || {}, llm.unsecret) : null")
  return source
}
