// Presentation controls for the two fixed, synthetic review copies only.
const assert=require('node:assert/strict')

function presentations(files){
  const minimal=JSON.parse(JSON.stringify(files))
  const manifest=JSON.parse(minimal['manifest.json'])
  const named={...minimal,'manifest.json':JSON.stringify({
    ...manifest,schema:'crm.vault/1',name:'Practice CRM',synthetic:true
  },null,2)+'\n'}
  assert.deepEqual(Object.keys(named).filter(key=>named[key]!==minimal[key]),['manifest.json'])
  return [{named:false,data:minimal},{named:true,data:named}]
}

async function expectTitle(page,named){
  const observed=await page.evaluate(()=>{
    const header=document.getElementById('title')
    const badge=header.querySelector('.badge')
    return {
      title:document.title,name:header.firstChild.textContent,
      badges:Array.from(header.querySelectorAll('.badge'),e=>e.innerText),
      visible:[header,badge].every(e=>e && e.getClientRects().length && getComputedStyle(e).visibility==='visible'),
      overflow:document.documentElement.scrollWidth>innerWidth
    }
  })
  const title=named?'Practice CRM':'Vault'
  assert.deepEqual(observed,{title,name:title,
    badges:[named?'made up':'not marked as a CRM vault'],visible:true,overflow:false})
}

module.exports={presentations,expectTitle}
