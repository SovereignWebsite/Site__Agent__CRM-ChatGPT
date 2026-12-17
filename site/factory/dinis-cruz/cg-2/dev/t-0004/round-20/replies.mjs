// Test seam. Hold the already constructed return value at the host boundary.
export function delayCopy(source){
  const lines=source.split('\n').filter(s=>s.includes('return { copy: `${p.path'))
  if(lines.length!==1)throw Error('Review the copy callback')
  const [line]=lines
  const delayed=line.replace('return {','return window.delayed({').replace('};','});')
  if(!delayed.includes('window.delayed(')||!delayed.endsWith('});'))throw Error('Unexpected return')
  return source.replace(line,()=>delayed)
}

// Test-only callback control. A path can repeat, so identify each request
// by its position in the confirmation sequence, never by task ID.
export function holdReplies(){
  const slots=[]
  function hold(value){
    return new Promise((resolve,reject)=>slots.push({value,resolve,reject}))
  }
  function release(index,fail=false){
    const item=slots[index]
    if(!item)throw Error('No waiting reply in that slot')
    slots[index]=null
    if(fail)item.reject(Error('Synthetic error '+(index+1)))
    else item.resolve(item.value)
  }
  return {hold,release,count:()=>slots.filter(Boolean).length}
}
