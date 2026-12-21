import {execFileSync} from 'node:child_process'
import {readData} from './catalog-fs.mjs'
import {findSourceWorks,validateWorkCitations} from './source-reviews.mjs'
import assert from 'node:assert/strict'

// Offline audit against the pre-transfer main tree. Rebuild the original wording independently.
const base='eecc74b9e34b36560250df865b94fcd9d8be196a'
const old=path=>JSON.parse(execFileSync('git',['show',base+':music-archive/data/'+path],{maxBuffer:32e6}))
const before=old('source-reviews.json').reviews,after=JSON.parse(execFileSync('git',['show','b005215b:music-archive/data/source-reviews.json'],{maxBuffer:32e6})).reviews
const live=new Set(after.flatMap(r=>r.leads.map(l=>l.id)))
const baselineIds=new Set(before.flatMap(r=>r.leads.map(l=>l.id)))
const notes=new Map(),works=new Map(),seen=new Set()
const cm=readData('concerts/index.json'),sm=readData('sources/index.json'),cat=readData('catalog.json')
assert.deepEqual(sm,old('sources/index.json'))
const sourceIds=new Set(sm.source_ids),allIds=new Set()
for(const sid of sourceIds){
  const source=readData('sources/'+sid+'.json')
  validateWorkCitations(source,allIds,sourceIds)
  for(const g of source.work_citations||[])for(const w of g.works)if(!g.evidence_kind){seen.add(w.id);works.set(w.id,{sid,g,w})}
}
const labels={reported_as:'조사 분류',title:'제목',company_text:'단체',date_text:'일정 단서',venue_text:'장소 단서',
  basis:'명부 범위',cast_text:'배우 표기',crew_text:'제작진 표기',conflict:'상충',unknown:'미확인',evidence_levels:'제공 조사 출처별 확인 수준'}
const groups=cm.production_ids.map(id=>readData('concerts/'+id+'.json'))
const original=new Set(old('concerts/index.json').production_ids)
for(const g of groups)for(const c of g.concerts){
  const n=g.citations.find(x=>x.id===c.citation_id)?.evidence.documentation_note?.value
  if(typeof n!=='string')continue
  for(const m of n.matchAll(/\[([\w-]+) \/ open\]/g)){
    if(!baselineIds.has(m[1])||live.has(m[1]))continue
    if(notes.has(m[1]))assert.equal(notes.get(m[1]).id,g.id)
    notes.set(m[1],{id:g.id,n})
  }
}
const retired=new Set(),destinations=new Set()
let removed=0,performances=0
for(const r of before)for(const l of r.leads)if(!live.has(l.id)){
  removed++
  retired.add(l.id)
  assert.equal(l.status,'open')
  assert(!l.production_ids.length)
  assert(/^muse-/.test(r.id)||/^muse-/.test(l.id))
  if(works.has(l.id)){
    assert(!notes.has(l.id))
    const {sid,g,w}=works.get(l.id)
    assert.deepEqual([sid,...g.additional_source_ids||[]],r.source_ids)
    assert.deepEqual([g.label,g.scope,g.note,g.checked_on,w.title],[r.title,r.scope,r.note,r.checked_on,l.title])
    const restored=Object.entries(w).filter(([k])=>k!=='id'&&k!=='notice_status').map(([k,v])=>labels[k]+': '+v).join('; ')
    assert.equal(restored,l.note,l.id)
    works.delete(l.id)
  }else{
    const entry=notes.get(l.id)
    const text=r.title+' ['+l.id+' / open] ['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
    assert(entry?.n.includes(text),l.id)
    destinations.add(entry.id)
    performances++
  }
}
assert.equal(works.size,0)
assert.deepEqual(after,before.flatMap(r=>{
  const leads=r.leads.filter(l=>!retired.has(l.id))
  return !leads.length&&r.leads.length&&!r.identifiers.length?[]:[{...r,leads}]
}))
const prior=old('catalog.json')
assert.deepEqual(cat.persons,prior.persons)
const roster=cat.roster_ids.filter(id=>!prior.roster_ids.includes(id)).map(id=>readData('rosters/'+id+'.json'))
const credits=cat.production_credit_ids.filter(id=>!prior.production_credit_ids.includes(id)).flatMap(id=>readData('productions/'+id+'.json').credits)
const cast=roster.filter(r=>destinations.has(r.concert_id.replace(/-\d+$/,''))).flatMap(r=>r.records)
assert(cast.every(x=>x.person_id===null&&x.attendance==='unverified'))
assert(credits.every(x=>x.person_id===null))
const prod=suffix=>groups.find(g=>g.id.endsWith(suffix))
for(const key of ['df66c2','4ef9a2'])assert(!prod(key))
assert.equal(findSourceWorks(readData,{query:'cancelled'}).items.filter(x=>x.notice_status==='cancelled').length,9)
const quixote=prod('cf46df')
assert.equal(quixote.concerts.length,5)
assert(quixote.concerts.every(c=>c.venue_ids[0]==='acc-theater-2'))
assert.deepEqual(roster.find(r=>r.concert_id===quixote.concerts[2].id).records.map(r=>r.name),['Gong Yoo-min'])
assert.deepEqual(prod('abac9b').concerts.map(c=>roster.find(r=>r.concert_id===c.id).records.find(x=>x.part==='Angustias').name),
  ['Kim Ji-yoo','Lee Ji-hyeon','Lee Ji-hyeon'])
assert.equal(prod('810713').concerts[0].date,'2002-10-08')
assert.equal(prod('2002-jnfest-yi-baegun').concerts[0].date,'2002-04-18')
assert.equal(prod('1123fe').concerts[0].date,'2017')
const s=readData('sources/src-001322.json')
assert.equal(findSourceWorks(readData,{source_id:s.id,query:'최준서',limit:1}).total,3)
assert.throws(()=>validateWorkCitations(s,new Set(),new Set()),/additional sources/)
assert.throws(()=>validateWorkCitations(s,seen,sourceIds),/Invalid source work/)
const counts={removed,unique:retired.size,reviews:before.length-after.length,works:seen.size,performances,destinations:destinations.size,
  added:[...destinations].filter(id=>!original.has(id)).length,cast:cast.length,credits:credits.filter(c=>destinations.has(c.id.split('-credit-')[0])).length}
console.log(counts)
assert.deepEqual(Object.values(counts),[2653,2653,412,2317,336,256,227,94,212])
