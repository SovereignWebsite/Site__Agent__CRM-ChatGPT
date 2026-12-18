// In-memory experiment for PR 14. Keep the full redacted step outside a
// button that could not fit in the drawer with its focus ring.
export function study(source){
  function edit(from,to){
    if(source.split(from).length!==2)throw Error('Recheck pinned viewer before applying study')
    source=source.replace(from,()=>to)
  }
  edit('const choices = ready.map((target, i) =>',`const extraSteps = new Map();
      function fitStep(choice, i) {
        if (extraSteps.has(choice) || !choice.offsetHeight ||
            choice.offsetHeight + 16 <= panel.clientHeight) return;
        const id = 'ask-next-step-' + rows[i].number;
        const extra = el('p', { id, class: 'ask-step-detail',
          style: 'overflow-wrap:anywhere;max-width:100%' }, 'Next step · ' + steps[i]);
        choice.textContent = 'Review ' + labelCopy(ready[i], i, false);
        choice.after(extra);
        choice.setAttribute('aria-describedby', id);
        extraSteps.set(choice, extra);
      }
      function checkSize() {
        if (!reviewCopy.contains(choices[0]) ||
            reviewCopy.querySelector('.ask-full-steps')?.getAttribute('aria-expanded') !== 'true') return;
        choices.forEach(fitStep);
      }
      const choices = ready.map((target, i) =>`)
  edit('if (group) group.open = true;\n                choice.focus();',`if (group) group.open = true;
                checkSize();
                choice.focus();
                choice.scrollIntoView?.({ block: 'nearest' });`)
  edit("if (ready.length > 1 && steps.some((step, i) => step !== short[i])) {",`reviewCopy.querySelector('details')?.addEventListener('toggle', checkSize);
      if (ready.length > 1 && steps.some((step, i) => step !== short[i])) {`)
  edit("choice.textContent = 'Review ' + labelCopy(ready[i], i, full);",`extraSteps.get(choice)?.remove();
              extraSteps.delete(choice);
              choice.removeAttribute('aria-describedby');
              choice.textContent = 'Review ' + labelCopy(ready[i], i, full);`)
  edit('if (doc.activeElement === expand)', 'checkSize();\n            if (doc.activeElement === expand)')
  return source
}
