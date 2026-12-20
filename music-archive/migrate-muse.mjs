// One-time migration from PR #241. Dry run by default. See imports/muse-2026-12-13.md.
import {actionEngine} from './archive-actions.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeChanges} from './archive-actions.mjs'
import {mkdirSync,rmdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {validArchiveDate} from './archive-dates.mjs'
import {normalizeSourceReview,validateSourceReviews} from './source-reviews.mjs'
const root=fileURLToPath(new URL('./data/',import.meta.url))
const e=actionEngine(root),read=e.read,cat=read('catalog.json'),cm=read('concerts/index.json'),sm=read('sources/index.json')
const load=(dir,ids)=>new Map(ids.map(id=>[id,read(dir+'/'+id+'.json')]))
console.time('load')
let groups=load('concerts',cm.production_ids),sources=load('sources',sm.source_ids),rosters=load('rosters',cat.roster_ids),credits=load('productions',cat.production_credit_ids)
console.timeEnd('load')
console.log(cm.concert_ids.length,groups.size,sources.size,rosters.size,[...rosters.values()].flatMap(r=>r.records).length,credits.size,[...credits.values()].flatMap(p=>p.credits).length)
const reviews=read('source-reviews.json').reviews, history=new Map(), latest=new Map()
function push(map,key,v){
  if(!map.has(key)) map.set(key,[])
  map.get(key).push(v)
}
for(const r of reviews) for(const l of r.leads){
  push(history,l.id,{r,l})
  if(!latest.has(l.id)||latest.get(l.id).r.checked_on<=r.checked_on)latest.set(l.id,{r,l})
}
const muse=[...latest.values()].filter(({r,l})=>/^muse-/.test(l.id)||/^muse-/.test(r.id))
const norm=s=>(s||'').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'')
const title=s=>norm(s.split(/\s+—\s+\d+(회차|일차)|\s*\([a-zA-Z]/)[0]).replace(/^(창작뮤지컬|뮤지컬|연극)(?=.{2})/,'')
const indexed=new Map(), byYear=new Map(), targets=new Map()
const alias=new Map(cm.merged_productions.map(m=>[m.from,m.to]))
const urlId=new Map([...sources].map(([id,s])=>[s.url,id]))
function index(g){
  const dates=g.concerts.map(c=>c.date).sort()
  const refs=new Set(JSON.stringify(g.citations).match(/src-\d+/g))
  const rows=[...rosters.values()].filter(r=>g.concerts.some(c=>r.concert_id===c.id))
  const crew=credits.get(g.id)
  for(const row of rows.concat(crew||[]))if(urlId.has(row.source.url))refs.add(urlId.get(row.source.url))
  const info={g,dates,refs,rows,crew,names:[...rows.flatMap(r=>r.records),...crew?.credits||[]].map(x=>x.name),
    ensembles:g.concerts.flatMap(c=>c.ensemble_ids).map(id=>norm(cat.ensembles.find(x=>x.id===id)?.name)),
    venues:g.concerts.map(c=>norm(c.venue)).filter(Boolean),titles:g.concerts.map(c=>title(c.title))}
  indexed.set(g.id,info)
  for(const year of new Set(dates.map(d=>d.slice(0,4))))push(byYear,year,info)
}
for(const g of groups.values())index(g)
function parse(l){
  const fields=Object.fromEntries(l.note.split('; ').map(x=>[x.split(': ')[0],x.slice(x.indexOf(': ')+2)]))
  const range=fields['일정 단서']||'',date=range.match(/^\d{4}(?:-\d\d){0,2}/)?.[0]
  const end=range.match(/\d{4}-\d\d-\d\d/g)?.at(-1)||date
  return {date,end,range,t:title(l.title),org:norm(fields['단체']),venue:fields['장소 단서'],cast:fields['배우 표기'],scope:fields['명부 범위'],kind:fields['조사 분류']}
}
function match({r,l}){
  const {date,end,t,org,venue,range}=parse(l)
  if(!date||!t||/시즌.*시즌|전국.*예선|예선.*전국/.test(range))return []
  return (byYear.get(date.slice(0,4))||[]).filter(x=>{
    const exact=x.titles.includes(t), close=x.titles.some(u=>u&&Math.min(t.length,u.length)>=2&&(u.includes(t)||t.includes(u)))
    if(!exact&&!close)return false
    const ref=r.source_ids.some(s=>x.refs.has(s)), team=org&&x.ensembles.includes(org), place=venue&&x.venues.includes(norm(venue))
    const person=x.names.some(n=>n.length>=2&&l.note.includes(n))
    const day=date.length===10&&x.dates.includes(date)
    const overlap=x.dates.some(d=>d<=end.padEnd(10,'9')&&date<=d.padEnd(10,'9'))
    if(!overlap||!exact&&!ref&&!day)return false
    if(venue&&x.venues.length&&!place&&!ref&&!team)return false
    return day&&(ref||team||place||exact&&person)||exact&&(ref||team&&place||person&&(team||place))&&date.length>=7
  })
}
const free=[]
for(const a of muse){
  const {l}=a
  const ids=[...new Set(l.production_ids.map(id=>alias.get(id)||id))]
  if(ids.length&&ids.every(id=>indexed.has(id)))targets.set(l.id,ids)
  else {
    const options=match(a)
    if(options.length===1)targets.set(l.id,[options[0].g.id])
    else free.push(a)
  }
}
console.log('muse/targets/free',muse.length,targets.size,free.length)
const run=a=>e.run([a]).at(-1).id
const digest=s=>createHash('sha256').update(s).digest('hex')
const snapshot=digest(JSON.stringify(reviews))
if(alias.has('book-gjjn-p290-seon-14') && cm.concert_ids.includes('2020-10-06-muse-28abe4791de9-5') && cm.production_ids.some(id=>id.endsWith('40f69c'))){console.log('Already transferred');process.exit(0)}
assert.equal(snapshot,'65fecb747358ea88c1f9b6c82e88778fb9b2e4c5b67ec98f253872e7f65d50dd','Reassess changed review snapshot')
// Reviewed first observations, grouped by schedule. Suffixes must be unique in this snapshot.
const selected={
  ballet:'8ae992',
  music:'ab1a11 8bdeb5 9cb0c4 e0b8bf 4cb622 beeff6 947404 6caa69 fa922f caa595 7bdf08 efffc3 1d54a4',
  musical:'4a846b 6260f9 4b0468 452f7e 244ba2 139339 a6ab5a d4d362 94c402 131cfc 2e15f9 2e1d02 d441a4 4df9e6 902910 c10979 0487c8 ccba4f 6f06aa a96bb0 dec6b6 42d4d2 392376 199b22 04e597 8e1fd9 515208 14e180 954195 9b1c29 db84a6',
  dance:'2153c2 ac44f5 4d3f97 9c300e',
  performance:'791de9 4b0f96 6520cf c3baa3 e0f66b 9de84a a10ba1 e99478 1804da fc87d3 33f6b4 505aed 32f6e0 5b0dcc 7b77be f711d3 d6bd97 5987d1 440dbb ae2293 f1f4b8 d44934 cfa4a7 568a91 c02df5 dc2449 932798 f5180c 161901 b1bd9e',
  theatre:'e1cd0b 84ac06 70f0b8 64ee44 8c1bb8 7ea5ee 5d8897 207e5c 0a7e0a 2bcef7 55a739 70829b e573e6 53982e 21439c eba077 c218ce 10991d cb51c5 f3f4ed 7d23f6 1ec024 07bd7a f311f0 aed66e e10e02 eb4064 a46cd0 c57949 46e311 fc6e52 43af6f c43a72 fb13eb a2a462 3dbdd0 9cba1d 5f8d39 adf1c3 4008de bdb009 bb080b 2a8bf3 3217ee 2fdfac 8a6ab3 9c1a16 5373c8 496ab9 367057 03e621 052429 7fb38d 5f1d43 1ed83d f1022b 2e3526 c63941 8ed0f5 cb7bac b0723c 9ff3d6 78c1b0 c574f9 2bde95 4cf31e de4792 5f5ec2 71996f 4b8e9e 19c3f1 3222e7 14adc8 793856 15398c c2f0f0 7556ef 01cdd5 70e92e b4c7ea c302c1 87482e 6ba968 be37e7 d1bacb 9c11f5 9db89b 8695cc 3859c6 dbc25c 18ea00 3f6f7f 9ea0f7 9836be bbafa7 da65dd 03b1c1 686d22 e55e8b 6708d5 136295'
}
const additions=new Map()
function select(key){
  const xs=free.filter(a=>a.l.id.endsWith(key))
  assert.equal(xs.length,1,key)
  return xs[0]
}
for(const [genre,list] of Object.entries(selected))for(const key of list.split(' ')){
  const a=select(key),{r,l}=a,x=parse(l)
  assert(['new','supplement','lead','correction'].includes(x.kind)&&validArchiveDate(x.date)&&x.date.length===10&&!/약력|프로필/.test(l.note),key)
  const id=x.date+'-muse-'+l.id.slice(-12)
  const teams=cat.ensembles.filter(o=>norm(o.name)===x.org||x.org==='극단푸른연극마을'&&o.id==='pureun-theatre')
  const venues=cat.venues.filter(o=>[o.name,...o.aliases||[]].some(n=>norm(n)===norm(x.venue)))
  if(key==='6260f9')x.venue='LG아트센터(서울)'
  const shared={genre,ensemble_ids:teams.length===1?[teams[0].id]:[],work_ids:[],venue:x.venue??null,
    venue_ids:venues.length===1?[venues[0].id]:[],performance_status:'historical_schedule_unverified',session_count_unknown:true}
  const joint={
    e1cd0b:['acc-production','theatre-mabangjin','imculture'],
    '84ac06':['national-theatre-company-korea','theatre-hattangse'],
    '9de84a':['gwangju-city-opera'],beeff6:['gwangju-choir'],
    e573e6:['acc-production','theatre-mabangjin'],bb080b:['acc-production','theatre-mabangjin'],
    '161901':['gwangju-city-changgeuk'],e0f66b:['gwangju-city-changgeuk']
  }
  if(joint[key])shared.ensemble_ids=joint[key]
  const source=sources.get(r.source_ids[0])
  additions.set(id,{id,title:key==='84ac06'?'동양극장 2020 (온라인 상영)':l.title,source,shared,sessions:[{date:x.date}]})
  targets.set(l.id,[id])
  if(process.argv.includes('--inspect'))console.log(key,l.title,x.range.slice(0,31),shared.ensemble_ids.join(),r.title.slice(0,23))
}
for(const [key,id] of [['45e87b','2024-05-25893651'],['4ec18b','2026-11-acc-may-mothers'],['1cfdd1','2018-09-acc-free-marriage'],['ce5fd0','2026-05-acc54d16f'],['daf6ec','gwangju-opera-2021-8']])targets.set(select(key).l.id,[id])
for(const {l} of free){
  const x=parse(l)
  if(x.date==='2016-06-15'&&x.t==='전우치'&&x.venue?.includes('금남공원'))targets.set(l.id,['2016-06-jeonwoochi4'])
  if(x.date==='2016-03-23'&&l.title==='가족愛 탄생')targets.set(l.id,['2016-gjfest-family-birth'])
  if(x.date==='1992-05-21'&&l.title==='꽃며느리'&&x.venue?.includes('제주'))targets.set(l.id,['thesis-body-seonchang-flower-national-1992'])
}
for(const a of free){
  const {l}=a
  if(targets.has(l.id))continue
  const x=parse(l)
  if(!x.date||x.date.length!==10||!x.venue||!x.t)continue
  const found=[...additions.values()].filter(p=>p.sessions[0].date===x.date&&
    (title(p.title)===x.t||x.t.startsWith(title(p.title))||title(p.title).startsWith(x.t))&&
    (norm(x.venue)===norm(p.shared.venue)||['나는광주에없었다','동양극장2020','금조이야기','레드올랜더스','시아와친구들트레저헌터즈'].includes(x.t)||a.r.source_ids.includes(urlId.get(p.source.url))))
  if(found.length===1){
    targets.set(l.id,[found[0].id])
    if(process.argv.includes('--inspect')&&title(found[0].title)!==x.t)console.log('variant',l.title,found[0].title)
  }
}

const byTarget=new Map()
for(const [key,ids] of targets)for(const id of ids)push(byTarget,id,latest.get(key))
const text=(r,l)=>'['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
const markers=[]
for(const [key,ids] of targets){
  if(latest.get(key).l.status==='registered')continue
  markers.push({id:key,title:latest.get(key).l.title,status:'registered',production_ids:ids,note:'관측 이관 완료. 미확인·상충 내용은 인용 범위로 한정.'})
}
const markerGroups=new Map()
for(const l of markers)push(markerGroups,latest.get(l.id).r.id,l)
for(const leads of markerGroups.values()){

  const r={id:'muse-transfer-'+digest(JSON.stringify(leads)).slice(0,16),checked_on:'2026-12-20',
    title:'Muse 이관 검수',scope:'정본 인용 대조',note:'아래 출처 ID는 기존 관측 출처. 별도 열람 아님.',source_ids:latest.get(leads[0].id).r.source_ids,leads}
  reviews.push(normalizeSourceReview(r))
  for(const l of leads)push(history,l.id,{r,l})
}
const disclaimer='Muse 조사 보고의 전사. 원문 독립 재열람 전이며 약력·후보·상충 표기는 비교 자료로만 보존한다. 동일인·개별 회차 출연·배역을 확정하지 않는다.'
for(const [id,items] of byTarget){
  const lines=new Set()
  for(const {l} of items)for(const a of history.get(l.id)){
    lines.add(a.r.title+' ['+a.l.id+' / '+a.l.status+'] '+text(a.r,a.l))
  }
  const p=additions.get(id)
  const note=[disclaimer,...lines].join('\n')
  if(p){
    p.shared.documentation_note='조사 일정의 시작일 기준. 기간과 장소는 보고 범위이며 실제 회차 수 미상. '+note
    run({op:'registerPerformance',value:p})
  }else{
    const g=groups.get(id),c=g.concerts[0]
    const old=g.citations.find(x=>x.id===c.citation_id)?.evidence.documentation_note
    assert(!old||old.kind==='literal')
    run({op:'updateConcert',id:c.id,expectCitation:c.citation_id??null,evidence:{documentation_note:[old?.value,note].filter(Boolean).join('\n\n')}})
  }
}

for(const [id,p] of additions){
  const preferred=id.endsWith('e1cd0b')?'3c5e86':id.endsWith('64ee44')?'ded677':null
  const {l,r}=preferred?select(preferred):byTarget.get(id)[0], x=parse(l)
  assert(targets.get(l.id).includes(id)&&r.source_ids.includes(p.source.id))
  const source={label:r.title,wiki:null,page:null,url:p.source.url,type:p.source.type,accessed_on:p.source.accessed_on,
    note:'Muse 전사 보고 일부. '+(x.scope||'')+' 원문 독립 재열람 전. 제작 단위 표기이며 실제 출연·동일인 미확인. '+l.id}
  const rows=[]
  if((p.shared.ensemble_ids.length===1||preferred||id.endsWith('84ac06'))&&x.cast&&p.shared.genre==='theatre'&&!/스니펫|추정|약력|로마자|음차/.test(x.scope||'')){
    for(const item of x.cast.split(/, (?![^()]*\))/)){
      const m=item.match(/^([가-힣]{2,5})(?:\(([^()]+|사물놀이\([가-힣]+\)|바다\(주인공\))\))?$/)
      if(!m||/추정|미상|미확인|동일인|교대(?!생)|실제|시즌/.test(m[2]||'')){console.log('skipped',item);continue}
      for(const part of (m[2]||'미표기').split(/, |·|\//)){
        rows.push({id:id+'-cast-'+(rows.length+1),name:m[1],part,category:part.startsWith('사물놀이(')?'instrumentalist':'actor'})
      }
    }
    if(id.endsWith('6ba968'))assert.equal(new Set(rows.map(o=>o.name)).size,11)
    if(preferred||id.endsWith('84ac06'))assert.equal(new Set(rows.map(o=>o.name)).size,id.endsWith('e1cd0b')?42:preferred?13:30)
    if(rows.length)run({op:'addRoster',value:{id:id+'-cast',ensemble_id:p.shared.ensemble_ids[0],concert_id:id+'-1',source,records:rows}})
  }
  const staff=l.note.match(/제작진 표기: ([^;]+)/)?.[1]||''
  const entries=[]
  for(const item of staff.split(', ')){
    const m=item.match(/^([^()]+)\(([^()]+)\)$/)
    if(!m||m[1]==='공동연출'||/가야금|거문고|기타|추정|미확인/.test(item))continue
    entries.push({id:id+'-credit-'+(entries.length+1),name:m[1],role:m[2],scope:'production',entity_type:'person',person_id:null})
  }
  if(entries.length)run({op:'addProductionCredits',value:{id,title:p.title,source:{...source,note:'Muse 제작진 표기 전사. 독립 재열람 전. '+l.id},transcription_review:'pending',credits:entries}})
}
validateSourceReviews(read('source-reviews.json'),sm.source_ids,[...cm.production_ids,...alias.keys(),...cm.standalone_ids])
const keys=[...targets.keys()]
for(let i=0;i<keys.length;i+=100)run({op:'retireTransferredLeads',value:{lead_ids:keys.slice(i,i+100)}})
const after=read('source-reviews.json').reviews
assert.deepEqual(after,reviews.slice(0,-markerGroups.size).map(r=>({...r,leads:r.leads.filter(l=>!targets.has(l.id))})).filter((r,i)=>r.leads.length||r.identifiers.length||!reviews[i].leads.length))
// Same troupe, play, director and year. Keep the thesis venue and refine the date from the troupe chronology.
const from='book-gjjn-p290-seon-14',to='mokpo-thesis-098',old=indexed.get(from),rep=indexed.get(to)
assert(!old.rows.length&&!rep.rows.length&&old.dates.length===1&&rep.dates.length===1)
assert.deepEqual(old.ensembles,rep.ensembles)
assert.deepEqual(old.titles,rep.titles)
assert.deepEqual(old.names,['사무엘베케트','손종환'])
assert.deepEqual(rep.names,['사뮈엘 베케트','손종환'])
const prev=rep.g.concerts[0],other=old.g.concerts[0]
const reason='1993년 극단 선창 고도를 기다리며. 작가 베케트 표기 이형, 연출 손종환 일치. 강대흠의 연도·장소와 한옥근의 제28회 일자 상호 보완.'
run({op:'updateConcert',id:prev.id,expect:{date:'1993',series_number:null},changes:{date:other.date,series_number:other.series_number},
  expectCitation:'cite-001',evidence:{documentation_note:rep.g.citations[0].evidence.documentation_note.value+'\n'+reason+' ['+from+'] [src-001886] '+old.g.citations[0].evidence.documentation_note.value}})
cm.merged_productions.push({from,to,concerts:[{from:other.id,to:prev.id}],merged_on:'2026-12-20',reason,archived_credit:true})
cm.production_ids=cm.production_ids.filter(x=>x!==from)
cm.concert_ids=cm.concert_ids.filter(x=>x!==other.id)
cat.production_credit_ids=cat.production_credit_ids.filter(x=>x!==from)
function refine(extra){
  const links=extra||{
    '02b04b':'2018-yeinbang-hongmae-tour',c6fcec:'2010-gjfest-csv-swallow',b4cbef:'2016-gjfest-family-birth',
    '12660b':'2013-08-jeonwoochi','06f5cf':'2023-08-hello-frankenstein',
    '7c6f59':'2017-05-23-muse-42ca074b8e9e',a1f44e:'2024-03-02-muse-f185084a846b',
    '2d1284':'2024-03-02-muse-f185084a846b','45c544':'2024-10-24-muse-d312942e1d02',
    aa16e2:'2019-05-09-muse-e0cf498bdeb5','01dcf2':'2021-07-23-muse-81333a6caa69','25a101':'2020-10-06-muse-28abe4791de9'
  }
  const ids=[]
  for(const [key,id] of Object.entries(links)){
    const {l,r}=select(key),g=read('concerts/'+id+'.json'),c=g.concerts[0]
    const status={...l,status:'registered',production_ids:[id],note:'정본 인용 이관. 사실 확정 범위는 원관측 참조.'}
    const marker={id:'muse-schedule-check-'+key,checked_on:'2026-12-20',title:'일정 대조',scope:'정본 인용 대조',note:'원관측 보존',source_ids:r.source_ids,leads:[status]}
    run({op:'recordSourceReview',value:marker})
    const old=g.citations.find(x=>x.id===c.citation_id).evidence.documentation_note?.value
    const next=[old,...history.get(l.id).map(a=>a.r.title+' ['+l.id+' / '+a.l.status+'] '+text(a.r,a.l)),text(marker,status)].join('\n')
    run({op:'updateConcert',id:c.id,expectCitation:c.citation_id,evidence:{documentation_note:next}})
    ids.push(l.id)
    targets.set(l.id,[id])
    if(key==='aa16e2')run({op:'updateConcert',id:c.id,expect:{venue:c.venue,venue_ids:c.venue_ids},changes:{venue:'광주문화예술회관',venue_ids:['gwangju-arts-center']}})
    const times=key==='01dcf2'?['23 15:00','24 15:00','25 15:00']:key==='25a101'?['06 19:30','07 15:00','07 19:30','08 15:00','08 19:30']:[]
    for(const [i,t] of times.entries()){
      const [day,time]=t.split(' ')
      if(!i)run({op:'updateConcert',id:c.id,expect:{session_count_unknown:true,time:null},changes:{time,session_count_unknown:false}})
      else {const {citation_id,...facts}=c;run({op:'addConcert',value:{...facts,source_url:sources.get(g.citations[0].evidence.source_url.source_id).url,documentation_note:next,id:id+'-'+(i+1),session_number:i+1,date:c.date.slice(0,8)+day,time}})}
    }
  }
  run({op:'retireTransferredLeads',value:{lead_ids:ids}})
}
refine()

// Reviewed programme listings with variant titles and corrected schedules.
function webzine(){
  const schedule={
    '40f69c':['21','22','23','24','24','25'],'3f7b9b':['16 19:30','17 15:00'],
    '4d2f4a':['09 19:30','10 14:00'],'551bb7':['26 11:00','26 14:00','26 16:30'],
    '19e6d2':['20 19:30'],d232f2:['20 19:30'],d5e6b7:['14 19:30'],f91b4d:['06 19:00'],'3ac19f':['04 19:30'],'83ecba':['30']
  }
  const names={'807e9d':'GAC 기획공연 포커스 Ⅶ 뮤지컬 라흐마니노프','4d2f4a':'광주시립발레단 제128회 정기공연 오월바람',
    '6719d6':'광주시립교향악단 GSO 11시 클래식 바르샤바의 가을, 1830',b84484:'기획공연 포시즌 미디어아트 뮤지컬 파랑새'}
  const programme={
    theatre:'239dfa c7d994 da7f28 f7e928 9006bf cf9567',
    musical:'7c7db3 a1fa82 42d7e3 807e9d 551bb7 f91b4d b84484',
    performance:'a08351 fd0d02 11d59c f6971a 45420b',
    ballet:'a6a1a5 4d2f4a b03ae2 57d6a6 d3f167 afe867 3f7b9b 40f69c',
    music:'770ee3 f4b8ea 1bbea8 5d7d3a c9eb59 6a429c 0c7e78 38c94b c9aa65 34ec17 19e6d2 d232f2 cf8ba8 3183a4 6719d6 d5e6b7 745483 1b14ef 0f4b47 7d623b 13f9b4 4cdb78 bdcc33 a27168 f9c6de cbec2e 91f7c6 3ac19f 83ecba'
  }
  const links={'334211':'2022-06-yanglim-reading','5f0621':'2022-06-yanglim-reading',
    '8fad3d':'gwangju-opera-2021-7','7b4263':'gwangju-opera-2022-9','97cf9e':'gwangju-opera-2024-15',
    b87214:'gwangju-opera-2018-2',f19ab4:'gwangju-opera-2020-6',e021b5:'2017-12-kkachinol-memorial'}
  const variants={c7d994:'a728ab 179d73 5a59ee 02363b be55de ecfd8b',da7f28:'14b011 357fb8',
    f7e928:'79cddf ce2ffc','9006bf':'cd20ee','7c7db3':'781bc6','45420b':'949916','42d7e3':'c83d58 5dae2c',
    fd0d02:'7b8cbb',d3f167:'4b83e6',b84484:'a39a62'}
  const mapped={광주시립교향악단:'gso',광주시립발레단:'gwangju-ballet',광주시립창극단:'gwangju-city-changgeuk',
    광주시립오페라단:'gwangju-city-opera',광주시립국악관현악단:'gwangju-city-gugak-orchestra',광주시립소년소녀합창단:'gwangju-city-youth-choir'}
  const ids=[]
  const items=key=>{
    const rows=muse.filter(a=>a.l.id.endsWith(key))
    assert.equal(rows.length,1,key)
    assert(!targets.has(rows[0].l.id),key)
    return rows[0]
  }
  for(const [genre,list] of Object.entries({...programme,existing:Object.keys(links).join(' ')}))for(const key of list.split(' ')){
    const {l,r}=items(key),x=parse(l),id=links[key]||x.date+'-muse-'+l.id.slice(-12)
    const observations=[key,...variants[key]?.split(' ')||[]].map(items)
    const lines=[]
    for(const a of observations){
      assert.equal(parse(a.l).date,x.date)
      const status={...a.l,status:'registered',production_ids:[id],note:'관측·일정 대조 결과 이관. 미확인 범위 유지.'}
      const marker={id:'muse-gac-check-'+a.l.id,checked_on:'2026-12-20',title:'웹진 대조',scope:'정본 인용 검수',note:'독립 재열람 아님',source_ids:a.r.source_ids,leads:[status]}
      reviewsForBatch.push(normalizeSourceReview(marker))
      for(const o of history.get(a.l.id))lines.push(o.r.title+' ['+o.l.id+' / '+o.l.status+'] '+text(o.r,o.l))
      lines.push(text(marker,status))
      ids.push(a.l.id)
      targets.set(a.l.id,[id])
      push(byTarget,id,a)
    }
    const note=[disclaimer,...lines].join('\n')
    if(links[key]){
      const g=read('concerts/'+id+'.json'),c=g.concerts[0]
      assert(g.concerts.some(c=>c.date===x.date),key)
      const old=g.citations.find(a=>a.id===c.citation_id).evidence.documentation_note?.value
      run({op:'updateConcert',id:c.id,expectCitation:c.citation_id,evidence:{documentation_note:[old,note].filter(Boolean).join('\n\n')}})
      continue
    }
    const venue=cat.venues.filter(v=>[v.name,...v.aliases||[]].some(n=>norm(n)===norm(x.venue)))
    const team=key==='57d6a6'?'gwangju-ballet':mapped[x.org]||cat.ensembles.find(o=>norm(o.name)===x.org)?.id
    const sessions=schedule[key]?.map(s=>{
      const [day,time]=s.split(' ')
      return {date:x.date.slice(0,8)+day,...time?{time}:{}}
    })||[{date:x.date,session_count_unknown:true}]
    const source=sources.get(r.source_ids[0])
    const p={id,title:names[key]||l.title,source,sessions,shared:{genre,ensemble_ids:team?[team]:[],work_ids:[],
      venue:x.venue,venue_ids:venue.length===1?[venue[0].id]:[],performance_status:'historical_schedule_unverified',
      documentation_note:(schedule[key]?'공개 일정 기준. ':'기간 시작일 기준. 회차 수 미상. ')+note}}
    assert(x.venue&&validArchiveDate(x.date),key)
    const ref={label:r.title,wiki:null,page:null,url:source.url,type:source.type,accessed_on:source.accessed_on,note:'Muse 전사. '+x.scope+' 독립 재열람 전. '+l.id}
    if(key==='40f69c'){
      const cast=[['강은혜','보그단 M.플로피뉴'],['강민지','박관우'],['공유민','우건희'],['조희원','이택영']]
      p.rosters=[0,1,2,3,0,1].map((j,i)=>({id:id+'-cast-'+(i+1),ensemble_id:team,concert_id:id+'-'+(i+1),source:ref,
        entries:[[cast[j][0],'클라라','dancer'],[cast[j][1],'호두까기 왕자','dancer']]}))
    }
    if(['40f69c','3f7b9b','7d623b','d5e6b7'].includes(key)){
      const staff=l.note.match(/제작진 표기: ([^;]+)/)[1]
      p.credits={source:ref,credits:staff.split(', ').map((s,i)=>{
        const [,name,role]=s.match(/^([^()]+)\(([^()]+)\)$/)
        return {id:id+'-credit-'+(i+1),scope:'production',entity_type:'person',person_id:null,name,role}
      })}
    }
    if(process.argv.includes('--inspect'))console.log(key,p.title,x.venue,team,source.id)
    run({op:'registerPerformance',value:p})
    additions.set(id,p)
  }
  validateSourceReviews(read('source-reviews.json'),sm.source_ids,[...cm.production_ids,...alias.keys(),...cm.standalone_ids])
  for(let i=0;i<ids.length;i+=100)run({op:'retireTransferredLeads',value:{lead_ids:ids.slice(i,i+100)}})
}
const reviewsForBatch=read('source-reviews.json').reviews
webzine()

const linkedSchedules={
  c03af0:'2019-12-12-muse-adaf6442d7e3','080717':'2019-12-12-muse-adaf6442d7e3',
  '235479':'2018-08-31-muse-419cb1a1fa82','636317':'2018-08-31-muse-419cb1a1fa82',
  ca4a3c:'2023-06-24-muse-460d14afe867',a1987f:'2016-10-20-muse-1af15938c94b',
  '1c6928':'2019-04-16-muse-63651734ec17',d42feb:'2019-04-17-muse-af28c511d59c'
}
refine(linkedSchedules)
const changes=e.changes()
console.log({transferred:targets.size,productions:byTarget.size,added:additions.size,reviewCount:read('source-reviews.json').reviews.length,remaining:read('source-reviews.json').reviews.flatMap(r=>r.leads).length,files:changes.length})
if(process.argv.includes('--apply')){
  const lock=fileURLToPath(new URL('./.archive-action-lock',import.meta.url))
  mkdirSync(lock)
  try{writeChanges(root,changes)}finally{rmdirSync(lock)}
}
