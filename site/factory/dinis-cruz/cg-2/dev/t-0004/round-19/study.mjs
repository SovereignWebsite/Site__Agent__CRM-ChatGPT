// Experimental transformation for the pinned read-only ViV builds only.
// The actual writer's lifetime must never depend on whether a drawer is open.
export function study(source){
  function edit(from,to){
    if(source.split(from).length!==2)throw Error('Check the pinned panel before replay: '+from)
    source=source.replace(from,()=>to)
  }
  const close='function close({ focus = false } = {}) { if (panel.hidden) return;'
  edit(close,`const pendingTaskCopies = new Set();
  ${close}
    for (const leave of pendingTaskCopies) leave();
    pendingTaskCopies.clear();
   `)
  const start='const r = agent.onConfirm ? await agent.onConfirm(p) : null;'
  edit(start,`let r;
        if (p.kind === 'task' && signal) {
          let left = false;
          const leave = () => {
            left = true;
            if (!signal.aborted) result.textContent = 'Task text dismissed. Ask again for a new draft.';
          };
          pendingTaskCopies.add(leave);
          const expirePending = () => pendingTaskCopies.delete(leave);
          signal.addEventListener('abort', expirePending, { once: true });
          try {
            r = agent.onConfirm ? await agent.onConfirm(p) : null;
          } catch (e) {
            if (left || signal.aborted) return;
            throw e;
          } finally {
            expirePending();
            signal.removeEventListener('abort', expirePending);
          }
          if (left) return;
        } else {
          r = agent.onConfirm ? await agent.onConfirm(p) : null;
        }`)
  return source
}

// Test seam. Hold the already constructed return value at the host boundary.
export function delayCopy(source){
  const lines=source.split('\n').filter(s=>s.includes('return { copy: `${p.path'))
  if(lines.length!==1)throw Error('Review the copy callback')
  const [line]=lines
  const delayed=line.replace('return {','return window.delayed({').replace('};','});')
  if(!delayed.includes('window.delayed(')||!delayed.endsWith('});'))throw Error('Unexpected return')
  return source.replace(line,()=>delayed)
}
