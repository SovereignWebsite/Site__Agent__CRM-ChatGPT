// Bundle only this rehearsal's static module graph. No hosted storage or network.
const fs=require('node:fs')
const imports={}
const rewrite=source=>source.replace(/^(import .+? from )'\.\/([\w-]+\.mjs)'/gm,(_,start,name)=>{
  const key='pilot/'+name
  if(!Object.hasOwn(imports,key)){
    imports[key]=null
    const code=rewrite(fs.readFileSync(name,'utf8'))
    imports[key]='data:text/javascript;base64,'+Buffer.from(code).toString('base64')
  }
  return start+"'"+key+"'"
})
const page=rewrite(fs.readFileSync('index.html','utf8'))
const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">`
// Open the standalone demonstration on the new scenario.
const html=page.replace('<option value="neighbour">','<option value="neighbour" selected>')
  .replace('<title>',policy+'\n<title>').replace('<script type="module">','<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">')
fs.writeFileSync('CRM-Copy-Check.html',html,{flag:'wx'})
