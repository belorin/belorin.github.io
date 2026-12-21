import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readData} from './catalog-fs.mjs'
import {findSourceWorks} from './source-reviews.mjs'
const base=path=>JSON.parse(execFileSync('git',['show','b005215b381ccc4b1501bade4773ce6ae74e8bc3:music-archive/data/'+path],{maxBuffer:32e6}))
const before=base('source-reviews.json').reviews,after=readData('source-reviews.json').reviews
const removed=[]
const kept=before.flatMap(r=>{
  const leads=r.leads.filter(l=>{
    if(!/^muse-/.test(r.id)&&!/^muse-/.test(l.id))return true
    assert.equal(l.status,'open')
    assert.deepEqual(l.production_ids,[])
    removed.push({r,l})
    return false
  })
  return !leads.length&&r.leads.length&&!r.identifiers.length?[]:[{...r,leads}]
})
assert.deepEqual(after,kept)
assert.equal(removed.length,213)
assert.equal(new Set(removed.map(a=>a.l.id)).size,212)
const refs=new Map(),notes=new Map()
const sm=readData('sources/index.json')
assert.deepEqual(sm,base('sources/index.json'))
for(const sid of sm.source_ids){
  for(const g of readData('sources/'+sid+'.json').work_citations||[])if(g.evidence_kind){
    for(const w of g.works){
      assert(!refs.has(w.id))
      refs.set(w.id,{g,w,sid})
    }
  }
}
const cm=readData('concerts/index.json')
const old=new Set(base('concerts/index.json').production_ids)
const added=cm.production_ids.filter(id=>!old.has(id))
for(const id of cm.production_ids){
  const group=readData('concerts/'+id+'.json')
  for(const c of group.concerts){
    const n=group.citations.find(a=>a.id===c.citation_id)?.evidence.documentation_note?.value
    if(typeof n!=='string')continue
    for(const m of n.matchAll(/\[(muse-[\w-]+) \/ open\]/g)){
      if(!notes.has(m[1]))notes.set(m[1],new Map())
      notes.get(m[1]).set(id,n)
    }
  }
}
const fields={reported_as:'조사 분류',title:'제목',company_text:'단체',date_text:'일정 단서',venue_text:'장소 단서',basis:'명부 범위',cast_text:'배우 표기',crew_text:'제작진 표기',conflict:'상충',unknown:'미확인',evidence_levels:'제공 조사 출처별 확인 수준'}
const initial={company_text:'단체 표기: ',venue_text:'장소 표기: ',cast_text:'보고된 출연 표기 ',crew_text:'보고된 제작 표기 ',conflict:'상충: ',unknown:'미확인: '}
const destinations=new Set()
let events=0
for(const {r,l} of removed){
  const key=l.id==='muse-pm-unmatched-5f0a7aec'&&l.note.startsWith('최균')?l.id+'-award':l.id
  if(!refs.has(key)){
    const expected=r.title+' ['+l.id+' / open] ['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
    assert(notes.has(l.id),l.id)
    for(const [id,n] of notes.get(l.id)){assert(n.includes(expected),l.id);destinations.add(id)}
    events++
    continue
  }
  const {sid,g,w}=refs.get(key)
  assert.deepEqual([sid,...g.additional_source_ids||[]],r.source_ids)
  assert.deepEqual([g.label,g.note,g.scope,g.checked_on,w.title],[r.title,r.note,r.scope,r.checked_on,l.title])
  const entries=Object.entries(w).filter(([k])=>k!=='id')
  const restored=key.endsWith('-award')?w.conflict:w.basis==='초기 전사'?
    '뮤즈 합본에서 '+w.reported_as+'로 보고; 정본의 기존 제작과 동일성 또는 신규 등록 여부 미판정. '+entries.filter(([k])=>initial[k]).map(([k,v])=>initial[k]+v).join(' ')+' 기존 공연 검색 및 원자료 대조 후만 정본에 반영.':
    entries.map(([k,v])=>fields[k]+': '+v).join('; ')
  assert.equal(restored,l.note,key)
  refs.delete(key)
}
assert.equal(refs.size,0)
assert.equal(events,61)
assert.equal(added.length,49)
assert(added.every(id=>destinations.has(id)))
assert.equal(findSourceWorks(readData,{evidence_kind:'access_failure'}).total,14)
assert.throws(()=>findSourceWorks(readData,{evidence_kind:'invalid'}))
const prev=base('catalog.json'),cat=readData('catalog.json')
assert.deepEqual(cat.persons,prev.persons)
const cast=cat.roster_ids.filter(id=>!prev.roster_ids.includes(id)).flatMap(id=>readData('rosters/'+id+'.json').records)
const credits=cat.production_credit_ids.filter(id=>!prev.production_credit_ids.includes(id)).flatMap(id=>readData('productions/'+id+'.json').credits)
assert(cast.every(x=>x.person_id===null&&x.attendance==='unverified'))
assert(credits.every(x=>x.person_id===null))
assert.deepEqual([cast.length,credits.length],[8,23])
console.log({events,destinations:destinations.size,sourceCitations:removed.length-events,emptyReviews:before.length-after.length})
