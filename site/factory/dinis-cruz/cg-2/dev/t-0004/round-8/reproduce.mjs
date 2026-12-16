import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {parseHTML}=await import(process.env.DOM_MODULE || 'linkedom/worker')
import {stories} from './site/newsroom-model.mjs'
const {window}=parseHTML(readFileSync('site/newsroom.html','utf8'))
const {document}=window
Object.assign(globalThis,{window,document,location:{hash:''}})
await import('./site/newsroom.mjs')
const lead=()=>document.querySelector('.lead').textContent
assert.match(lead(),/Offer two pilot dates/)
stories[0].taskId='t-0042'
stories.push({...stories[0],taskId:'t-0043',title:'Check agenda',due:'12:30',messages:[['09:05','Maya','Confirm the agenda.']]})
window.onhashchange()
assert.match(lead(),/Check agenda/)
const link=document.querySelector('a.primary')
console.log(lead(),link.href)
location.hash=link.href
window.onhashchange()
assert.equal(document.querySelector('h1').textContent,'Offer two pilot dates')
console.log('Reproduced agenda → dates')
