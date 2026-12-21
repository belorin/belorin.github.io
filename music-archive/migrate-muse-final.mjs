// Final review of PR #243. Row numbers below are zero-based within the hash-locked Muse subset.
import {actionEngine,writeChanges} from './archive-actions.mjs'
import {normalizeSourceReview,validateSourceReviews,validateWorkCitations} from './source-reviews.mjs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {mkdirSync,rmdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('./data/',import.meta.url)),e=actionEngine(root),read=e.read
const run=a=>e.run([a]).at(-1).id
const ledger=read('source-reviews.json'),before=structuredClone(ledger.reviews)
const rows=before.flatMap(r=>r.leads.filter(l=>/^muse-/.test(l.id)||/^muse-/.test(r.id)).map(l=>({l,r})))
if(!rows.length){console.log('No active Muse observations');process.exit(0)}
assert.equal(createHash('sha256').update(JSON.stringify(rows.map(x=>x.l))).digest('hex'),'81538ab7334322aff19d3f68deafec9c8b55046777440759b6d392709d9b9eae')
const cat=read('catalog.json'),cm=read('concerts/index.json'),sm=read('sources/index.json')
const sources=new Map(sm.source_ids.map(id=>[id,read('sources/'+id+'.json')]))
const groups=new Map(cm.production_ids.map(id=>[id,read('concerts/'+id+'.json')]))
const ids=new Set(sm.source_ids)
const fmt=(r,l)=>'['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
const field=(l,label)=>l.note.split('; '+label+': ')[1]?.split('; ')[0]
const byVenue=new Map(cat.venues.flatMap(v=>v.aliases.map(n=>[n,v.id])))
const names=new Map(cat.ensembles.map(x=>[x.name,x.id]))
const note='Muse 제공 자료의 전사. 대조 범위와 원문 열람 수준은 각 인용에 따름. 동일인·실제 출연은 확정하지 않음.'
const links=new Map(),markers=new Map()
function cite(key,id){
  const {r,l}=rows[key]
  assert(!links.has(l.id)&&l.status==='open'&&!l.production_ids.length,l.id)
  links.set(l.id,id)
  const status={...l,status:'registered',production_ids:[id],note:'인용 대조 완료. 상충·미확인 사항은 인용에 보존.'}
  const marker=normalizeSourceReview({id:'muse-end-'+key,title:'이관 검증',source_ids:r.source_ids,checked_on:'2026-12-21',scope:'인용 대조',note:'별도 열람 아님',leads:[status]})
  ledger.reviews.push(marker)
  markers.set(key,[r.title+' ['+l.id+' / open] '+fmt(r,l),fmt(marker,status)].join('\n'))
  return markers.get(key)
}
const existing={
  9:'2002-10-08-muse-028de6810713',86:'2018-10-25-muse-e6c0914df9e6',
  131:'2023-12-02-muse-c5ccec9de84a',187:'thesis-pureun-t4-backlog-079',
  193:'2024-shin-father-liberation',198:'2019-07-03-muse-1ab866686d22',
  202:'2020-10-16-muse-bd7f06807e9d',208:'2026-jnfest-cheongja',210:'2019-07-05-muse-0609b8d412c7'
}
for(const [k,id] of Object.entries(existing)){
  const g=groups.get(id),c=g.concerts[0]
  const prev=g.citations.find(v=>v.id===c.citation_id)?.evidence.documentation_note?.value
  const qualification=({86:'서울 시즌 명단을 광주 회차에 적용하지 않음.',187:'같은 해의 축제 참가 자료. 8월 회차와 동일성 미확인.',193:'초연 관련 약력. 날짜·회차별 출연 미확인.',198:'후보 명단 대조만 보존. 인물 연결 없음.',208:'2023 선정 기록과 2026 공연의 관계 미확인.',202:'9월 예고와 10월 일정의 동일성 미확인. 9월 별도 실연으로 세지 않음.'})[k]
  run({op:'updateConcert',id:c.id,expectCitation:c.citation_id??null,evidence:{documentation_note:[prev,note,qualification,cite(+k,id)].filter(Boolean).join('\n')}})
}
const same={50:[51],78:[68,77],139:[140]}
const teams={66:'national-theatre-company-korea',93:'gwangju-city-changgeuk',136:'gwangju-city-changgeuk',137:'gwangju-choir',138:'gwangju-ballet',139:'gso',142:'gwangju-city-gugak-orchestra',143:'gwangju-choir',178:'gwangju-city-opera',184:'gwangju-city-opera',203:'theatre-saramsai'}
const venues={63:'대학로예술극장 소극장',66:'온라인 극장',67:null,78:'두산아트센터',81:null,127:'빛고을시민문화관',209:'ACC 어린이극장',211:'ACC 어린이극장',212:'문화창조원 복합전시1관 외'}
const dates={63:'2020-06',66:'2020-12-18',127:'2025-05-14',209:'2019-07-13',211:'2018-11-03',212:'2018-11-23'}
const titles={197:"광주오페라단 제50회 정기공연 돈죠반니",32:'Jjin : Wls',66:'SWEAT 스웨트: 땀, 힘겨운 노동 (온라인 극장)',139:'광주시립교향악단 미국 초청공연'}
const tours={
  137:['05','06','07','12','14'].map(d=>['2022-04-'+d,d==='12'?'전일빌딩245 다목적강당':null]),
  85:[['2017-01-18','세종문화회관 대극장(서울)'],['2017-03-24','광주문화예술회관 대극장']],
  87:[['2016-06-17','블루스퀘어 삼성전자홀(서울)'],['2016-12-09','광주문화예술회관 대극장']],
  128:['03','17','24'].map(day=>['2017-09-'+day,'겔젠키르헨 레비어 음악극장']),
  139:[['2023-02-05','샌안토니오 토빈센터'],['2023-02-09','휴스턴대학교 컬렌홀']],
  142:['04-11','04-19','05-10','05-24'].map(day=>['2025-'+day,'야외(5개 자치구 공원)']),
  209:[['2019-07-13','ACC 어린이극장'],['2019-12-14','ACC 어린이극장']]
}
const crewKeys=new Set([34,48,56,63,78,82,83,84,128,139,155,185,199,203])
const selection={
  theatre:[34,47,48,54,56,63,64,66,67,78,79,127,185,203,209,211],
  musical:[32,49,50,52,85,87,161],dance:[82,83,84,111,113],
  performance:[93,98,121,136,138,155,212],music:[81,104,122,128,135,137,139,142,178,184,197,199]
}
const newIds=[]
function register(k,genre,variant){
  const {r,l}=rows[k]
  const date=variant?.date||dates[k]||field(l,'일정 단서').match(/^\d{4}(?:-\d\d){0,2}/)[0]
  const id=date+'-muse-'+l.id.slice(-12)
  const venue=variant?.venue??(Object.hasOwn(venues,k)?venues[k]:field(l,'장소 단서')||null)
  const source=sources.get(r.source_ids.find(s=>l.note.includes(sources.get(s).url))||r.source_ids[0])
  const team=teams[k]||names.get(field(l,'단체'))
  const details=variant?.second?markers.get(k):[k,...same[k]||[]].map(i=>cite(i,id)).join('\n')
  const sessions=(tours[k]||[[date,venue]]).map(([d,v])=>({date:d,venue:v,venue_ids:byVenue.has(v)?[byVenue.get(v)]:[],session_count_unknown:true}))
  const qualifier=({63:'개막일 상충으로 월까지만 기록.',66:'9월 개막 연기. 12월 온라인 일정만 기록.',78:'두산아트랩 극장 버전. 이전 온라인 공연과 구별.',85:'서울과 광주 기간별 시작일. 시즌 배역의 회차 배정 미확인.',87:'서울과 광주 기간별 시작일. 광주 회차 배역 미확인.',104:'12월 31일 취소 회차 제외.',142:'상반기 일정만 기록. 날짜별 공원 대응 미확인.',143:'두 기획연주회는 별개 제작. 명단을 공유하지 않음.'})[k]
  const p={id,title:variant?.title||titles[k]||l.title,source,sessions,shared:{genre,ensemble_ids:team?[team]:[],work_ids:[],
    performance_status:date>'2026-12-21'?'scheduled':'historical_schedule_unverified',
    documentation_note:[note,'자료상 기간 또는 시작일 기준. 세부 회차 수 미상.',qualifier,details].filter(Boolean).join('\n')}}
  const ref={label:r.title,url:source.url,type:source.type,accessed_on:source.accessed_on,wiki:null,page:null,note:note+' '+l.id}
  if(crewKeys.has(k)){
    const items=field(l,'제작진 표기').split(', ').map((item,i)=>{
      const [,name,role]=item.match(/^([^()]+)\(([^()]+)\)$/)
      return {id:id+'-credit-'+(i+1),name,role,scope:'production',entity_type:'person',person_id:null}
    })
    p.credits={source:ref,credits:items}
  }
  if([82,83,48].includes(k)){
    const group=id+'-ensemble'
    p.ensembles=[{id:group,name:l.title+' 공개 출연진 ('+date+')',type:'project_cast',note:'해당 제작에 기명된 부분 명단. 고정 단체 소속 미확인.'}]
    p.shared.ensemble_ids.push(group)
    const entries=field(l,'배우 표기').split(', ').map(item=>{
      const [,name,part]=item.match(/^([^()]+)\(([^()]+)\)$/)
      return [name,part,k===48?'actor':'dancer']
    })
    p.rosters=[{id:id+'-cast',ensemble_id:group,concert_id:id+'-1',source:ref,entries}]
  }
  run({op:'registerPerformance',value:p})
  newIds.push(id)
}
for(const [genre,list] of Object.entries(selection))for(const k of list)register(k,genre)
register(143,'music',{date:'2025-04-10',venue:'광주예술의전당 소극장',title:'광주시립합창단 기획연주회Ⅰ 칭구야~ 노올~자'})
register(143,'musical',{second:true,date:'2025-05-23',venue:'광주예술의전당 대극장',title:'광주시립합창단 기획연주회Ⅱ 합창뮤지컬 피터팬과 후크선장'})
run({op:'retireTransferredLeads',value:{lead_ids:[...links.keys()]}})
console.log(links.size,newIds.length,cm.concert_ids.length)

// Source-level assertions only. No event, date or individual implied by an unverified title.
const labels={reported_as:'조사 분류',title:'제목',company_text:'단체',date_text:'일정 단서',venue_text:'장소 단서',
  basis:'명부 범위',cast_text:'배우 표기',crew_text:'제작진 표기',conflict:'상충',unknown:'미확인',evidence_levels:'제공 조사 출처별 확인 수준'}
const legacy={company_text:'단체 표기: ',venue_text:'장소 표기: ',cast_text:'보고된 출연 표기 ',crew_text:'보고된 제작 표기 ',conflict:'상충: ',unknown:'미확인: '}
const start='뮤즈 합본에서 lead로 보고; 정본의 기존 제작과 동일성 또는 신규 등록 여부 미판정. '
const end=' 기존 공연 검색 및 원자료 대조 후만 정본에 반영.'
function parse(text,prefixes,sep){
  const out={}
  for(const part of text.split(new RegExp(sep+'(?='+Object.values(prefixes).join('|')+')'))){
    const key=Object.keys(prefixes).find(k=>part.startsWith(prefixes[k]))
    assert(key&&!Object.hasOwn(out,key),part.slice(0,60))
    out[key]=part.slice(prefixes[key].length)
  }
  return out
}
const prefixes=Object.fromEntries(Object.entries(labels).map(([k,v])=>[k,v+': ']))
const join=(w,p,sep)=>Object.entries(w).filter(([k])=>k in p).map(([k,v])=>p[k]+v).join(sep)
function classify(i,l){
  if(l.note.startsWith('조사 분류: failure'))return 'access_failure'
  if([0,1,10,36,39,62,94,96,110,180].includes(i))return 'award_reference'
  if([6,7,8,21,40,41,42,53,80,105,106,107,108,109,126,160,168,194].includes(i))return 'career_reference'
  if([23,125].includes(i))return 'broadcast'
  if([11,27,28,30,44,45,46,69,70,71,72,73,74,75,88,90,91,112,118,119,120,123,129,132,133,134,141,144,147,158].includes(i))return 'series_reference'
  if([3,4,5,12,13,14,15,16,17,18,19,20,22,25,26,29,31,43,55,57,58,59,60,61,65,89,114,117,165,167,179,203].includes(i))return 'date_unresolved'
  return 'attribution_unresolved'
}
const collected=new Map(),retired=new Set(),totals={}
for(const [i,{r,l}] of rows.entries()){
  if(links.has(l.id))continue
  assert(!r.identifiers.length&&!l.production_ids.length&&l.status==='open')
  const evidence_kind=classify(i,l)
  let w={id:l.id,title:l.title}
  if(i<9){
    const reported_as=i===4?'new':'lead',intro=start.replace('lead',reported_as)
    Object.assign(w,{reported_as,basis:'초기 전사',...parse(l.note.slice(intro.length,-end.length),legacy,' ')})
    assert.equal(intro+join(w,legacy,' ')+end,l.note)
  }else if(i===10){
    w={id:l.id+'-award',title:l.title,reported_as:'correction',basis:'개인상 귀속 대조',conflict:l.note}
  }else{
    w={id:l.id,...parse(l.note,prefixes,'; ')}
    assert.equal(join(w,prefixes,'; '),l.note)
    assert.equal(w.title,l.title)
  }
  const sid=r.source_ids[0],key=r.id+'/'+evidence_kind
  if(!collected.has(key)){
    const group={label:r.title,checked_on:r.checked_on,scope:r.scope,note:r.note,transcription_review:'pending',evidence_kind,
      ...r.source_ids.length>1?{additional_source_ids:r.source_ids.slice(1)}:{},works:[]}
    ;(sources.get(sid).work_citations??=[]).push(group)
    collected.set(key,group)
  }
  const g=collected.get(key)
  assert.deepEqual([sid,...g.additional_source_ids||[]],r.source_ids)
  g.works.push(w)
  totals[evidence_kind]=(totals[evidence_kind]||0)+1
  retired.add(l.id)
}
const seen=new Set()
for(const s of sources.values())validateWorkCitations(s,seen,ids)
function without(reviews,done){
  return reviews.flatMap(r=>{
    const leads=r.leads.filter(l=>!done.has(l.id))
    return leads.length||!r.leads.length||r.identifiers.length?[{...r,leads}]:[]
  })
}
ledger.reviews=without(ledger.reviews,retired)
assert.deepEqual(ledger.reviews,without(before,new Set(rows.map(a=>a.l.id))))
console.log(totals,validateSourceReviews(ledger,sm.source_ids,[...cm.production_ids,...cm.standalone_ids,...cm.merged_productions.map(m=>m.from)]),ledger.reviews.flatMap(r=>r.leads).length)
const changes=e.changes()
if(process.argv.includes('--apply')){
  const lock=fileURLToPath(new URL('./.archive-action-lock',import.meta.url))
  mkdirSync(lock)
  try{writeChanges(root,changes)}finally{rmdirSync(lock)}
}
