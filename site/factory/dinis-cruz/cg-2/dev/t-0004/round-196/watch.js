// Copy-only Ask drawer experiment. One watcher per open, removed on close.
function watchQuestion(panel, question) {
  const doc = panel.ownerDocument;
  const win = doc.defaultView;
  const viewport = win.visualViewport;
  const original = { top: panel.style.top, bottom: panel.style.bottom };
  let frame = 0;

  function reveal() {
    if (panel.hidden || doc.activeElement !== question) return;
    const box = question.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    const style = win.getComputedStyle(question);
    const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
    const top = Math.max(0, bounds.top + panel.clientTop);
    const bottom = Math.min(win.innerHeight, bounds.top + panel.clientTop + panel.clientHeight);
    if (box.top - ring < top || box.bottom + ring > bottom) {
      panel.scrollTop += (box.top + box.bottom - top - bottom) / 2;
    }
  }

  function fit() {
    frame = 0;
    if (panel.hidden) return;
    // Keep the drawer scrollable above an overlay keyboard. Leave pinch zoom alone.
    const inset = viewport && viewport.scale === 1 && viewport.height < win.innerHeight;
    panel.style.top = inset ? viewport.offsetTop + 'px' : original.top;
    panel.style.bottom = inset ? Math.max(0, win.innerHeight - viewport.offsetTop - viewport.height) + 'px' : original.bottom;
    reveal();
  }

  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(fit);
  }

  const observer = win.ResizeObserver && new win.ResizeObserver(schedule);
  observer?.observe(panel);
  win.addEventListener('resize', schedule);
  viewport?.addEventListener('resize', schedule);
  viewport?.addEventListener('scroll', schedule);
  question.addEventListener('focus', schedule);
  fit();
  return () => {
    observer?.disconnect();
    win.removeEventListener('resize', schedule);
    viewport?.removeEventListener('resize', schedule);
    viewport?.removeEventListener('scroll', schedule);
    question.removeEventListener('focus', schedule);
    if (frame) win.cancelAnimationFrame(frame);
    Object.assign(panel.style, original);
  };
}
