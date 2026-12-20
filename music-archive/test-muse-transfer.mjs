import {execFileSync} from 'node:child_process'
import {readData} from './catalog-fs.mjs'
import assert from 'node:assert/strict'
const base='a9b3fbdea84b4a133bd66f0a375e8975d1222249'
const before=JSON.parse(execFileSync('git',['show',base+':music-archive/data/source-reviews.json'],{maxBuffer:32e6})).reviews
// This audit measures the #241 to #242 interval only.
const after=JSON.parse(execFileSync('git',['show','428575d8:music-archive/data/source-reviews.json'],{maxBuffer:32e6})).reviews
const live=new Set(after.flatMap(r=>r.leads.map(l=>l.id)))
const groups=readData('concerts/index.json').production_ids.map(id=>readData('concerts/'+id+'.json'))
const notes=new Map(),removed=new Set(),prods=new Set()
for(const g of groups)for(const c of g.concerts){
  const n=g.citations.find(a=>a.id===c.citation_id)?.evidence.documentation_note?.value
  if(typeof n!=='string')continue
  for(const m of n.matchAll(/\[(muse-[\w-]+) \/ (?:registered|open|partial)\]/g)){
    if(!notes.has(m[1]))notes.set(m[1],new Map())
    notes.get(m[1]).set(g.id,n)
  }
}
let rows=0
for(const r of before)for(const l of r.leads)if(!live.has(l.id)){
  const expected='['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
  const copies=notes.get(l.id)
  assert(copies?.size,l.id)
  for(const [id,n] of copies){assert(n.includes(expected),l.id);prods.add(id)}
  removed.add(l.id);rows++
}
assert.deepEqual(after,before.map(r=>({...r,leads:r.leads.filter(l=>live.has(l.id))})).filter((r,i)=>r.leads.length||r.identifiers.length||!before[i].leads.length))
console.log({rows,retired:removed.size,targets:prods.size,emptyReviews:before.length-after.length})
assert.equal(rows,1631)
assert.equal(removed.size,1573)
assert.equal(before.length-after.length,933)
