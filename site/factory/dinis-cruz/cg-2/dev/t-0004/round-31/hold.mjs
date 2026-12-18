// Wrap a synthetic host in a deterministic one-shot delay. Capture the read
// when requested so a later fixture change cannot alter its return value.
export function hold(vfs,mode) {
  if (!['move','offline','listing'].includes(mode)) throw Error('unknown mode')
  let release,waiting=false,finished=false
  const gate=new Promise(resolve=>{release=resolve})
  const read=vfs.readText.bind(vfs), list=vfs.list.bind(vfs)
  const check={
    get waiting(){return waiting},
    get finished(){return finished},
    release(){
      if(!waiting||finished) throw Error('no pending read')
      release()
    }
  }
  if(mode==='listing'){
    // The pinned viewer retries list('') as list('/'). Let the first call
    // reject normally and block only the fallback. New lists remain usable.
    vfs.list=async prefix=>{
      if(waiting)return list(prefix)
      if(prefix==='')throw Error('first list failed')
      if(prefix!=='/')throw Error('unexpected prefix')
      waiting=true
      await gate
      finished=true
      throw Error('fallback failed')
    }
  }else{
    vfs.readText=async path=>{
      if(waiting||!path.endsWith('/t-0043.json'))return read(path)
      const captured=await read(path)
      waiting=true
      await gate
      finished=true
      if(mode==='offline')throw Error('record offline')
      return captured
    }
  }
  return check
}
