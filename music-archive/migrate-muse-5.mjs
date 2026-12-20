// Batch 5. Only operates on the reviewed PR #242 archive.
import {actionEngine,writeChanges} from './archive-actions.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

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
load('concerts/standalone',cm.standalone_ids)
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

import {validateWorkCitations} from './source-reviews.mjs'
const field=(l,s)=>l.note.split('; '+s+': ')[1]?.split('; ')[0]||''
function isReference({l,r}){
  const basis=field(l,'명부 범위')
  return l.note.startsWith('조사 분류: ')&&basis&&
    (/약력|프로필|필모|출연작|역대 참여 배우 표|역대 참여 표|시즌 제작 공통 공개 명단|참여작|아티스트 페이지|경력 목록|연극 목록|개인 이력|뮤지컬 목록|출연 표|무대표|위키백과|나무위키|경력표|이력 표|stage list|시즌별 출연 목록/.test(basis+' '+r.title))&&
    !/약력 (외|아님)|약력과 무관/.test(basis)
}
const dateCandidates=a=>{
  const x=parse(a.l),options=byYear.get(x.date?.slice(0,4))||[]
  return options.filter(z=>{
    const same=z.dates.includes(x.date)
    const close=z.titles.some(t=>t&&x.t&&Math.min(t.length,x.t.length)>=2&&(t.includes(x.t)||x.t.includes(t)||t.slice(-5)===x.t.slice(-5)))
    return close||same&&(z.venues.includes(norm(x.venue))||z.ensembles.includes(x.org)||a.r.source_ids.some(id=>z.refs.has(id)))
  })
}
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const snapshot=digest(reviews)
if(snapshot!=='b6e86aa64db1e12895f443ac9c21597bc5453d17e88f5d4da755778fb83ee991'){
  if(cm.production_ids.some(id=>id.endsWith('cf46df'))&&[...sources.values()].some(s=>s.work_citations)){
    console.log('Batch already applied');process.exit(0)
  }
  throw Error('Review snapshot changed. Reassess before applying.')
}
const run=a=>e.run([a]).at(-1).id
const one=k=>{
  const xs=muse.filter(a=>a.l.id.endsWith(k))
  assert.equal(xs.length,1,k)
  return xs[0]
}
function link(a,id){
  assert(!targets.has(a.l.id),a.l.id)
  targets.set(a.l.id,id)
}
const related={
  'yb-theatre-53906':'e463e3',
  '2022-09-midsummer':'09ded6','2016-06-17-muse-71bafa244ba2':'a0a1d1',
  '2002-jnfest-yi-baegun':'0e062b','2018-gjfest-father-hongmae':'2f5cd2',
  '2002-jnfest-awkward-people':'38fd6b','2019-04-16-muse-63651734ec17':'5f06a3',
  '2022-clown-spring-promise':'bc5846 b32094','2017-clown-mother-letter':'741565',

  '2022-gjfest-friend':'7c4428','2018-a6-c6b5abfb':'383393',
  '2023-01-13-muse-3d9dddbb080b':'e17475',
  '2017-12-kkachinol-memorial':'0180cb 63fba9','2026-11-20-muse-2c65243222e7':'0b9bd3',
  '2020-10-09-muse-a8dfddc10979':'206da7 cbfc9a','2022-04-15-muse-f3907b0487c8':'093bb9',
  '2023-05-16-muse-6ba5e9ccba4f':'ef3eb4','2019-06-14-muse-61c1ca139339':'f97330',
  '2024-11-yanglim':'2b735e','2021-11-05-muse-20c7fb161901':'f7af4e',
  '2022-childfest-tiger':'5ceab5','2022-childfest-mouse':'37cde3','2026-jnfest-miam':'46a591',
  '2022-10-17-muse-b242d54cdb78':'fce0dc','2025-11-acc-let-them-know':'d04d38',
  '2020-10-20-muse-e00631d232f2':'aae375','2019-11-23-muse-d400bade4792':'30f67d',
  'gwangju-opera-2022-11':'97d828',
  '2020-10-16-muse-bd7f06807e9d':'67d681'
}
for(const [id,keys] of Object.entries(related)){
  assert(indexed.has(id),id)
  for(const k of keys.split(' '))link(one(k),id)
}
const selected={
  theatre:'8c1d11 1ca57f de05a6 f79e47 1fa08c 98cc95 adc935 275ba8 9d7fb4 648de1 1e193b 687ea2 004196 41bd86 2a8183 601abd f4a511 fe2c97 77c745 932851 fb13f3 a531be d0c56a 72640d 9d6c47 ffae33 407136 c68539 b3929a 19e14d 92ed60 868f2f f8c75a 91b818 547cc9 a6f847 f9a086 346567 3cc40c 20444a a95f74 4eca5b 47dc79 fd429e',
  musical:'894211 58167a b7ee97 f3a1c4 fd99ae 08679d 3b7b6d fec1f4',
  performance:'542d15 7517bf 228eb9 ac5d34 a04f17 dd55e9 a0b854 d5fa4c 2e83b4 5dcdcc d412c7 98bb8e 0e6b6e 555722 cc8ec6 3d8bab 23e768 130328 69ade0 9d4092 533036 4943e7 d545fa',
  dance:'b6f781 91c453', ballet:'cf46df 2a0669',
  music:'c1af81 1b2207 1b8de1 73b0ac 0c7e5f 46e787 289c5a c81163 b3f0fb'
}
const more={
  theatre:'1679fd 810713 3f6ec1 74f857 207202 10c4af 2f08d0 3dee57 523317 9bab6b 6469ca e889ff a94e0b 25cd1d 8986d0 724d61 6dde79 7a9ad6',
  ballet:'18fe29 79c955 b0b877 345983 9d55f3 6e93fa 2e3f0a a27e6d 408304 9d6d9f',
  music:'d09ef5 4e8293 9fc67f 13325c 5ef8f4 dde7e6 4fb744 4528ac 79601f 62a95e 858139 72916a af954a bf0ba9 5799a9 356049 01f35d 48fc7c 0e134b c82dcd 09ead1 0e7c58 af0ea1 f5c25f d1145f a681e3 08eeac 52947a 613da1 d6d727 a4105f a2096e bf17b9 680fda a72fa8 dc5c29 19c441 5a1ac3 5a39ef c5b1d0 a632b8 2c2abb cadb32 e96015 e6b1ba 890aec cf8c96 5af17f',
  performance:'0bc5c2 b563e7 e46ab1 a3aca7 3fea84 6f2eda 11d6ca 29eb0a b1415e',
  musical:'846dbb abac9b'
}
const reviewed={
  theatre:'722851 1123fe c31d11 3dec80 a4a160 4a7811 8d7241 1c0a56 6a359c 2eafb0 ca8794 2e050e 4f6750 861183 f3f411 78dbe6 f688a5 98408b 243a56 74c68f d5d2fd 420b1a 604ce8 c3468f 839522 11f98e',
  musical:'4bb1ff 3f962b 30de6c 2af6a0 fcf3f8 7b6186 97c7e2 2202f1',
  performance:'118314 ad563b 9be9d1 40941e 6e5527 f09de3 e6b723 cd938e',
  music:'d7baae 8158af 6b3cd6 b6de2e 1b0afb 3ebf86 a3edfd 181733 6d310e 1162ca'
}
for(const [k,v] of Object.entries(reviewed))more[k]+=' '+v
for(const [k,v] of Object.entries(more))selected[k]+=' '+v
const seeds=new Map()
for(const [genre,list] of Object.entries(selected))for(const key of list.split(' ')){
  const a=one(key),x=parse(a.l)
  assert(validArchiveDate(x.date),key)
  const id=(key==='810713'?'2002-10-08':x.date)+'-muse-'+a.l.id.slice(-12)
  link(a,id)
  seeds.set(id,{...a,key,genre,x})
  if(process.argv.includes('--inspect'))console.log(key,x.date,a.l.title.slice(0,19),x.venue||'-',a.r.title.slice(0,14),field(a.l,'상충').slice(0,32))
}

const extra={
  '1123fe':'fb2fba 4374c3 1fb4b9 0b473a',c31d11:'69d7ce e4e402 7ef0bc 165d2d',
  f688a5:'da6924','74c68f':'0ac7c0','9be9d1':'83ed1f','40941e':'985061','1b0afb':'d3d700',
  '1679fd':'nflict',cadb32:'6237a5','207202':'dcaaf2','8986d0':'9aecbe 2bf42f',
  '724d61':'62fbc5','7a9ad6':'adef9b 38f377 c679fe 572360 882d66','18fe29':'7bd1b9',
  d09ef5:'cfc5b4 7ba6b4','62a95e':'e6018f',

  de05a6:'2f8c11 475176 7c1cdd 04ba20 e5dac7 a743c4','1ca57f':'2a2f5c 8ab3c1','542d15':'dc96b8 cb0174 d14609 beb9b3 f32309',
  b7ee97:'62bf65','275ba8':'bd184c','1e193b':'ce4acf','004196':'a4b958','1fa08c':'f76d17 ec1624 feeb0f',a531be:'b6ad0d',
  d0c56a:'e4daa9 faf8cc 5923fb 970710',c68539:'aa40d5','932851':'50600a f4aeb8 f6136c','547cc9':'09566c 0f9b7c',
  '1b2207':'6f1a9e','69ade0':'3d964e',ac5d34:'078057','555722':'a174f4','9d4092':'d272d6',f8c75a:'9e1f45','7517bf':'92f5c8','894211':'db1914',c81163:'cad4bc',
  '9d7fb4':'551d0a b36178 3459a0 811704 990650','cf46df':'332a8d','98cc95':'bde8fa 165ef7','b3f0fb':'1530d8'
}
for(const [k,keys] of Object.entries(extra))for(const t of keys.split(' '))link(one(t),targets.get(one(k).l.id))
if(process.argv.includes('--inspect')){
  for(const a of muse.filter(a=>!targets.has(a.l.id)&&!isReference(a))){
    const x=parse(a.l)
    const match=[...seeds.values()].filter(s=>x.date===s.x.date||x.t===s.x.t)
    if(match.length)console.log('match',match.map(s=>s.key).join(','),a.l.id.slice(-6),x.date,a.l.title.slice(0,19),x.venue?.slice(-10))
  }
  for(const s of seeds.values()){
    const same=dateCandidates(s).filter(z=>z.dates.includes(s.x.date)||z.titles.includes(s.x.t))
    if(same.length)console.log('prior',s.key,same.map(z=>z.g.id+' '+z.titles[0]).join(' ').slice(0,120))
    if(field(s.l,'제작진 표기'))console.log('crew',s.key,s.x.org?.slice(0,12),field(s.l,'제작진 표기').slice(0,55))
  }
  process.exit(0)
}


// A source list is evidence for its printed wording, not an event or person link.
const labels={reported_as:'조사 분류',title:'제목',company_text:'단체',date_text:'일정 단서',venue_text:'장소 단서',
  basis:'명부 범위',cast_text:'배우 표기',crew_text:'제작진 표기',conflict:'상충',unknown:'미확인',evidence_levels:'제공 조사 출처별 확인 수준'}
const keysByLabel=new Map(Object.entries(labels).map(([k,v])=>[v,k]))
const sep=new RegExp('; (?=(?:'+[...keysByLabel.keys()].join('|')+'): )')
const cancelled=new Set('df66c2 4ef9a2 7fdf79 c29efb e4ccd9 903a6a e78231 5007bf bd60be'.split(' '))
const noticeKind=l=>cancelled.has(l.id.slice(-6))?'cancelled':l.id.endsWith('3a3353')?'postponed':null
const cited=new Set()
const museIds=new Set(muse.map(a=>a.l.id))
const before=structuredClone(reviews)
for(const r of reviews){
  if(r.identifiers.length)continue
  const profileSources=r.source_ids.length===1||['src-001322','src-000627','src-001719'].includes(r.source_ids[0])
  const works=[]
  for(const l of r.leads){
    if(!museIds.has(l.id)||targets.has(l.id)||!(noticeKind(l)||profileSources&&isReference({l,r}))||
       history.get(l.id).length!==1||l.status!=='open'||l.production_ids.length)continue
    const w={id:l.id}
    for(const entry of l.note.split(sep)){
      const pos=entry.indexOf(': '),key=keysByLabel.get(entry.slice(0,pos))
      if(!key||Object.hasOwn(w,key))break
      w[key]=entry.slice(pos+2)
    }
    const restored=Object.keys(w).slice(1).map(k=>labels[k]+': '+w[k]).join('; ')
    if(!w.basis||w.title!==l.title||l.note!==restored||w.reported_as==='failure')continue
    if(noticeKind(l))w.notice_status=noticeKind(l)
    works.push(w)
    cited.add(l.id)
  }
  if(!works.length)continue
  const s=sources.get(r.source_ids[0])
  ;(s.work_citations??=[]).push({label:r.title,...r.source_ids.length>1?{additional_source_ids:r.source_ids.slice(1)}:{},checked_on:r.checked_on,scope:r.scope,note:r.note,transcription_review:'pending',works})
}
const validated=new Set()
for(const s of sources.values())validateWorkCitations(s,validated)
assert.deepEqual(validated,cited)
console.log('Source citations',cited.size,'sources',[...sources.values()].filter(s=>s.work_citations).length)
if(process.argv.includes('--check')){
  for(const {r,l} of muse.filter(a=>!targets.has(a.l.id)&&!cited.has(a.l.id))){
    const x=parse(l)
    console.log(l.id.slice(-6),x.kind,x.date||'-',l.title.slice(0,22),x.scope?.slice(0,11)||'-',r.title.slice(0,12))
  }
  process.exit(0)
}


const text=(r,l)=>'['+r.checked_on+' / '+r.source_ids.map(s=>'['+s+']').join(' ')+'] '+l.title+': '+l.note+' (자료 범위: '+r.scope+'; 검토: '+r.note+')'
const evidence=new Map()
for(const [key,id] of targets){
  const {r,l}=latest.get(key)
  const status={...l,status:'registered',production_ids:[id],note:'인용 이관. 상충·미확인 표기 유지.'}
  const marker=normalizeSourceReview({id:'muse5-transfer-'+key,checked_on:'2026-12-21',title:'Muse 이관 검수',
    scope:'정본 인용 대조',note:'독립 재열람 아님',source_ids:r.source_ids,leads:[status]})
  reviews.push(marker)
  for(const a of history.get(key))push(evidence,id,a.r.title+' ['+key+' / '+a.l.status+'] '+text(a.r,a.l))
  push(evidence,id,text(marker,status))
}
const times={
  '181733':'16/11:00 16/19:30','40941e':'01/19:00',
  cf46df:'07/14:00 07/19:30 08/14:00 08/19:30 09/14:00','2a0669':'21/19:30 22/15:00 22/19:30 23/15:00',
  '1679fd':'22/19:00','18fe29':'18/19:30 19/14:30 19/19:30 20/14:30','345983':'29/14:00 29/19:30 30/14:00',
  '846dbb':'16/14:00 16/19:00 17/14:00 17/19:00 18/19:30 19/14:00 19/19:30',
  abac9b:'10/19:30 11/14:00 11/18:00',d6d727:'02/19:30 03/11:00 03/15:00 04/15:00',
  a4105f:'16/10:40 17/10:40 17/19:30 18/14:00','19c441':'16/16:00','5a1ac3':'24/15:00',
  '0bc5c2':'25/17:00','62a95e':'02/19:30',af954a:'31/19:30',f5c25f:'11/19:30','555722':'19/19:30'
}
const renames={
  c31d11:'감성 4D 씨어터북 의리도 괴리도 업시 3부 (온라인 낭독공연)',
  '6e5527':'공명유희','40941e':'춘향탈옥 (ACC 영상상영)','9be9d1':'접시꽃 길 85번지 (ACC 영상상영)','23e768':'호모 루피엔스 (VOD)',
  '18fe29':'광주시립발레단 제127회 정기공연 잠자는 숲속의 미녀','6e93fa':'광주시립발레단 수시공연 발레 살롱콘서트Ⅰ',
  '0e134b':'제372회 Titan',d1145f:'광주시립국악관현악단 제126회 정기연주회 청소년 협연의 밤',
  b3f0fb:'광주시립오페라단 5·18 40주년 기념오페라 박하사탕 (무관중 온라인)',a94e0b:'Suzy Stork',
  '13325c':'광주시립교향악단 2020 송년음악회'
}
const places={'181733':'광주예술의전당 소극장','11f98e':'ACC 예술극장','23e768':'온라인(VOD)',cf46df:'ACC 예술극장 극장2','810713':'전주 한국소리문화의전당','5a1ac3':'광주예술의전당 대극장',
 '2f08d0':'ACC 예술극장 극장1','5ef8f4':'광주문화예술회관 소극장','9bab6b':'ACC 예술극장 극장2',
 '523317':'ACC 예술극장 극장2','6469ca':'ACC 예술극장 극장1',e889ff:'ACC 예술극장 극장2'}
const ensembles={'1123fe':'pureun-theatre','8d7241':'theatre-tobagi','4528ac':'gwangju-city-gugak-orchestra',af0ea1:'gwangju-city-gugak-orchestra','181733':'gso','6d310e':'gso','1679fd':'theatre-seonchang','810713':'theatre-baegun','3f6ec1':'aekkunun-clown-project',
 '2e3f0a':'gwangju-ballet','a27e6d':'gwangju-ballet',d1145f:'gwangju-city-gugak-orchestra',
 '79601f':'gso','0e134b':'gso','01f35d':'gso',a681e3:'gso',dc5c29:'gwangju-city-gugak-orchestra'}
const notes={
  'yb-theatre-53906':'2004년 푸른연극마을 작품 목록과의 대조. 공주 회차·출연진에 대한 증거로 사용하지 않음.',
  '810713':'전주 전국 본선만 등록. 4월 광양 지역 예선은 2002-jnfest-yi-baegun. 임정찬 수상은 예선 출연 근거로 쓰지 않음.',
  '1679fd':'연합뉴스의 선창 출품작과 공연 시각을 채택. 마술가게는 상충 표기.',
  '2002-jnfest-yi-baegun':'광양 예선에 한정. 전국 본선 연기상으로 이 회차의 출연을 추정하지 않음.',
  '2016-06-17-muse-71bafa244ba2':'광주 일정에 한정. 서울 공연과 명부를 구별.',
  '2017-clown-mother-letter':'5월 첫 무대와 기등록 하반기 일정을 분리. 출연진을 다른 회차에 복사하지 않음.',
  cf46df:'ACC 정정에 따라 극장2. 10월 8일 14시 Basilio는 출처 상충으로 명부에서 유보. 11월 일정 제외.',
  '555722':'바리톤 성명은 상충으로 유보.',b3f0fb:'10월 8일 녹화와 10월 31일 온라인 공개 구별.',
  '345983':'4월 29일 14시는 특별초청.',d09ef5:'10월 평화를 위한 미사만 등록. 취소된 달의 춤과 구별.',
  '9d6c47':'11월 광주 예고만 등록. 9월 일정과 동일성 미확인.'
}
const castKeys=new Set('1123fe c31d11 f79e47 1ca57f 1fa08c de05a6 58167a ffae33 19e14d 92ed60 20444a a95f74'.split(' '))
const noCredits=new Set('6a359c e6b723 9be9d1 40941e 11f98e 604ce8 6b3cd6 1162ca 74c68f 1b0afb 3ebf86 de05a6 9d7fb4 3d8bab 73b0ac cadb32 228eb9 74f857 10c4af 3dee57 724d61 f8c75a 4943e7'.split(' '))
function creditList(id,l,key){
  if(noCredits.has(key))return []
  const items=field(l,'제작진 표기').split(/, (?=[^(),]+\()/)
  return items.flatMap(item=>{
    const match=item.match(/^([^(),]+)\((.+)\)$/)
    if(!match||/추정|스니펫|미확인|후보|불명|변경|상충|단체|\?|\[|등$/.test(item))return []
    const [,name,role]=match
    return [{name:name.trim(),role,scope:'production',entity_type:'person',person_id:null}]
  }).map((c,i)=>({...c,id:id+'-credit-'+(i+1)}))
}
const disclaimer='Muse 조사 전사. 원문 독립 재열람 전. 출연 표기는 공개 명단 범위이며 동일인·실제 출연을 확정하지 않는다.'
function roster(p,i,entries,ref){
  const [ensemble_id]=p.shared.ensemble_ids
  assert(ensemble_id,p.id)
  ;(p.rosters??=[]).push({id:p.id+'-cast-'+i,concert_id:p.id+'-'+i,ensemble_id,source:ref,entries})
}
for(const [id,lines] of evidence){
  const seed=seeds.get(id)
  const note=[disclaimer,notes[seed?.key||id],...lines].filter(Boolean).join('\n')
  if(!seed){
    const g=groups.get(id),c=g.concerts[0]
    const old=g.citations.find(a=>a.id===c.citation_id)?.evidence.documentation_note?.value
    run({op:'updateConcert',id:c.id,expectCitation:c.citation_id??null,evidence:{documentation_note:[old,note].filter(Boolean).join('\n\n')}})
    if(['2022-clown-spring-promise','2017-clown-mother-letter'].includes(id)){
      const spring=id.startsWith('2022')
      const a=one(spring?'bc5846':'741565')
      for(const date of spring?['2022-06-14','2022-06-15','2022-06-16','2022-07-12','2022-07-13','2022-07-14']:['2017-05-17']){
        assert(a.l.note.includes(date)&&!g.concerts.some(c=>c.date===date))
        const n=g.concerts.length+1
        run({op:'addConcert',value:{id:id+'-'+n,date,session_count_unknown:true,production_id:id,session_number:n,
          title:c.title,genre:c.genre,ensemble_ids:c.ensemble_ids,work_ids:c.work_ids,
          venue:parse(a.l).venue,venue_ids:spring?c.venue_ids:[],performance_status:'historical_schedule_unverified',
          source_url:sources.get(a.r.source_ids[0]).url,documentation_note:disclaimer+' '+text(a.r,a.l)}})
      }
    }
    continue
  }
  const {r,l,key,x,genre}=seed
  const exact=cat.ensembles.filter(t=>x.org&&norm(t.name)===x.org)
  const mapped={광주시립합창단:'gwangju-choir',광주시립발레단:'gwangju-ballet',광주시립창극단:'gwangju-city-changgeuk',광주시립오페라단:'gwangju-city-opera'}
  let team=ensembles[key]||mapped[x.org]||(exact.length===1?exact[0].id:null)
  const venue=places[key]||x.venue||null
  const halls=cat.venues.filter(v=>venue&&[v.name,...v.aliases||[]].some(n=>norm(n)===norm(venue)))
  const sessions=times[key]?.split(' ').map(slot=>{
    const [day,time]=slot.split('/')
    return {date:x.date.slice(0,8)+day,time}
  })||[{date:key==='810713'?'2002-10-08':x.date,session_count_unknown:true}]
  if(key==='3ebf86'){
    sessions[0].venue='광주북구문화센터'
    sessions.push({date:'2024-04-16',venue:'전일빌딩245 다목적강당',session_count_unknown:true},{date:'2024-04-30',venue:'광산문화예술회관',venue_ids:['gwangsan-culture'],session_count_unknown:true})
  }
  if(key==='b7ee97'){
    sessions[0].venue='서울 CTS아트홀'
    sessions.push({date:'2016-01-22',venue:'광주교육연수원 한빛관 대강당',session_count_unknown:true})
  }
  const source=sources.get(r.source_ids.find(sid=>l.note.includes(sources.get(sid).url))||r.source_ids[0])
  const p={id,title:renames[key]||l.title,source,sessions,shared:{genre,venue,venue_ids:halls.length===1?[halls[0].id]:[],
    ensemble_ids:team?[team]:[],work_ids:[],performance_status:'historical_schedule_unverified',
    documentation_note:(times[key]?'공개 일정 기준. ':'일정 시작 기준, 회차 수 미상. ')+note}}
  const ref={label:r.title,wiki:null,page:null,url:source.url,type:source.type,accessed_on:source.accessed_on,
    note:disclaimer+' '+x.scope+' '+l.id}
  if(key==='abac9b'){
    team=id+'-cast'
    p.ensembles=[{id:team,name:'베르나르다 알바 2023 ACC 공연 출연진',type:'project_cast',note:'국립정동극장·빅타이틀 공연의 회차별 출연진. 소속 미확인.'}]
    p.shared.ensemble_ids=[team]
    for(const [i,s] of sessions.entries()){
      const entries=x.cast.split(', ').flatMap(item=>{
        const [,name,part,day]=item.match(/^([^()]+)\(([^()]+?)(?: \(11-(\d+) [^()]+\))?\)$/)
        return !day||s.date.endsWith(day)?[[name,part,'actor']]:[]
      })
      assert.equal(entries.length,10)
      roster(p,i+1,entries,ref)
    }
  }
  if(key==='cf46df'){
    const pairs=[['Kang Min-ji','Park Gwanu'],['Kang Eun-hye','Bogdan M. Plopeanu'],['Gong Yoo-min',null],
      ['Cho Hee-won','Lee Taek-yeong'],['Kang Min-ji','Park Gwanu']]
    pairs.forEach(([a,b],i)=>roster(p,i+1,[[a,'Kitri','dancer'],...[b?[b,'Basilio','dancer']:null].filter(Boolean)],ref))
  }
  if(castKeys.has(key)){
    roster(p,1,x.cast.split(', ').map(item=>{
      const [,name,part]=item.match(/^([가-힣]+)(?:\(([^()]+)\))?$/)
      return [name,part||'배역 미확인','actor']
    }),ref)
  }
  const people=creditList(id,l,key)
  if(people.length)p.credits={source:ref,credits:people}
  if(process.argv.includes('--audit'))console.log(key,team||'-',p.title.slice(0,13),people.map(x=>x.name).join(','))
  run({op:'registerPerformance',value:p})
}

const ledger=read('source-reviews.json')
const validate=()=>validateSourceReviews(ledger,sm.source_ids,[...cm.production_ids,...alias.keys(),...cm.standalone_ids])
validate()
const keys=[...targets.keys()]
for(let i=0;i<keys.length;i+=100)run({op:'retireTransferredLeads',value:{lead_ids:keys.slice(i,i+100)}})
// Source-only references have no production ID. Check original scope, source and wording before removal.
for(const [sid,s] of sources)for(const group of s.work_citations||[])for(const w of group.works){
  const {r,l}=latest.get(w.id)
  assert.deepEqual([sid,...group.additional_source_ids||[]],r.source_ids)
  assert.deepEqual([group.label,group.scope,group.checked_on,group.note],[r.title,r.scope,r.checked_on,r.note])
  assert.equal(w.title,l.title)
  assert.equal(Object.keys(w).filter(k=>k in labels).map(k=>labels[k]+': '+w[k]).join('; '),l.note)
}
function without(rows,done){
  return rows.flatMap(r=>{
    const leads=r.leads.filter(l=>!done.has(l.id))
    return r.leads.length&&!leads.length&&!r.identifiers.length?[]:[{...r,leads}]
  })
}
ledger.reviews=without(ledger.reviews,cited)
assert.deepEqual(ledger.reviews,without(before,new Set([...keys,...cited])))
const changes=e.changes()
console.log({performanceLeads:targets.size,productions:evidence.size,new:seeds.size,remaining:muse.length-keys.length-cited.size,
  ...validate(),observations:ledger.reviews.flatMap(r=>r.leads).length,concerts:cm.concert_ids.length,files:changes.length})
if(process.argv.includes('--apply')){
  const lock=fileURLToPath(new URL('./.archive-action-lock',import.meta.url))
  mkdirSync(lock)
  try{writeChanges(root,changes)}finally{rmdirSync(lock)}
}
