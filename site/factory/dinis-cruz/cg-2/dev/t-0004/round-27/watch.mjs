// Apply to pinned disposable viewer strings only. A direct copy has no
// review toolbar observer to notice a resize of the enclosing drawer.
export function study(source){
  const needle='observer.observe(copy);'
  if(source.split(needle).length!==2)throw Error('Recheck the copy observer')
  return source.replace(needle,needle+'\n    if (!draftObserver) observer.observe(panel);')
}
