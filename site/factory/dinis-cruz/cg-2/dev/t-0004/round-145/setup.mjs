import {visits,sharedPreview} from './lifetime.mjs'
import {hostSource,childSource} from './fixture.mjs'
import {rememberOpener,modalHost} from './focus.mjs'

export function setupChild(){
  return childSource
    .replace('('+rememberOpener.toString()+')()', '('+visits.toString()+')(('+rememberOpener.toString()+')())')
    .replace("forget=remember(id,payload.path)","forget=remember(id,payload)")
}
export function setupHost(mode,oneWay=false){
  const source=hostSource(mode)
  if(mode!=='modal') return source
  return source
    .replace("const frame=document.querySelector('iframe')","const frames=Array.from(document.querySelectorAll('iframe'))")
    .replace('('+modalHost.toString()+')(frame,self)','('+sharedPreview.toString()+')(frames,self)')
    .replace('if(e.source!==frame.contentWindow', 'const frame=frames.find(f=>f.contentWindow===e.source);if(!frame')
    .replace('const request=capture(e)','const request=capture(frame,e)')
    .replace('pvBytes.then(function (buf)', 'pvBytes.then(async function (buf)')
    .replace('if(turn!==self.turn)',oneWay?'if(!request.current() || turn!==self.turn)':
      'if(turn!==self.turn || !await request.confirm())')
    .replace('reads.lastId=e.data.__sgCmdId','reads.lastId=e.data.__sgCmdId;window.trace.push([frames.indexOf(frame),e.data.previewVisit])')
    .replace('const reads=window.reads','window.trace=[];const reads=window.reads')
}
