    // After the existing Ask focus logic, keep the focus ring inside the drawer.
    if (doc.activeElement === q) {
      const rect = q.getBoundingClientRect();
      const frame = panel.getBoundingClientRect();
      const style = doc.defaultView.getComputedStyle(q);
      const ring = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
      const top = Math.max(0, frame.top + panel.clientTop);
      const bottom = Math.min(doc.defaultView.innerHeight, frame.top + panel.clientTop + panel.clientHeight);
      if (rect.top - ring < top || rect.bottom + ring > bottom) {
        panel.scrollTop += (rect.top + rect.bottom - top - bottom) / 2;
      }
    }
