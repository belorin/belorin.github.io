import {validArchiveDate,dateGapDays,dateBounds} from "./archive-dates.mjs";
// Deterministic research proposals, not identity facts. No writes in this module.
import {createHash} from "node:crypto";
import {pairKey,family} from "./identity.mjs";
import {buildReverseReview} from "./reverse-review.mjs";
import {normName as norm,titleKey,indexedIds,indexedRosters,lookup as indexLookup} from "./query-index.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const uniq=xs=>[...new Set(xs.filter(Boolean))].sort();
const safe=x=>{check(typeof x==="string"&&/^[a-zA-Z0-9_-]+$/.test(x)&&x!=="index","Invalid ID: "+x);return x};
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0,24);
const page=(rows,o)=>{const limit=o.limit??30,offset=o.offset??0;check(Number.isInteger(limit)&&limit>=1&&limit<=100&&Number.isInteger(offset)&&offset>=0,"Invalid limit/offset");const items=rows.slice(offset,offset+limit);return {total:rows.length,offset,shown:items.length,next_offset:offset+items.length<rows.length?offset+items.length:null,items}};
export function researchContext(read){
 const cat=read("catalog.json"),cm=read("concerts/index.json");
 const concerts=[...cm.production_ids.map(x=>read("concerts/"+safe(x)+".json")),...cm.standalone_ids.map(x=>read("concerts/standalone/"+safe(x)+".json"))].flatMap(g=>g.concerts);
 const byConcert=new Map(concerts.map(c=>[c.id,c])), byEnsemble=new Map(cat.ensembles.map(e=>[e.id,e])), byVenue=new Map((cat.venues||[]).map(v=>[v.id,v]));
 const rosters=cat.roster_ids.map(x=>read("rosters/"+safe(x)+".json"));
 const localText=x=>/^(광주광역시|광주시$|광주$|전남광주)/.test(norm(x));
 function venueLocal(id,seen=new Set()){if(seen.has(id))return false;seen.add(id);const v=byVenue.get(id);return !!v&&(localText(v.address)||localText(v.region)||!!v.parent_id&&venueLocal(v.parent_id,seen))}
 function region(r,c,extra){const e=byEnsemble.get(r.ensemble_id);if(extra.has(r.ensemble_id))return "explicit_local_ensemble";if(localText(e?.profile?.region)||localText(e?.region))return "ensemble_region";if((c?.venue_ids||[]).some(x=>venueLocal(x))||localText(c?.venue))return "performance_region";return null}
 return {cat,concerts,byConcert,byEnsemble,rosters,region};
}
export function identityCandidates(read,o={},context=researchContext(read)){
 const {rosters,byConcert,byEnsemble,region}=context;
 const target=new Set(o.roster_ids||[]), selected=new Set(o.record_ids||[]), extra=new Set(o.local_ensemble_ids||[]);
 check(target.size||selected.size,"Specify roster_ids or record_ids to bound identity search");
 check([...target].every(id=>rosters.some(r=>r.id===id))&&[...extra].every(id=>byEnsemble.has(id)),"Unknown roster/ensemble scope");
 const maxGap=o.max_gap_years??40;check(Number.isInteger(maxGap)&&maxGap>=0&&maxGap<=100,"Invalid max_gap_years");
 const minor=x=>/어린이|아동|청소년|미성년|소년|소녀/.test([x.role,x.source_role,x.category].filter(Boolean).join(" "));
 const rows=[],namesByGroup=new Map();
 for(const r of rosters){const c=byConcert.get(r.concert_id),group=c?.production_id||r.source?.production_id||c?.id||r.id;const date=c?.date||r.season||null;
  const local=region(r,c,extra);
  for(const x of r.records){if(x.category!=="actor"||!norm(x.name)||minor(x))continue;
   const name=norm(x.name);
   if(!namesByGroup.has(group))namesByGroup.set(group,new Set());namesByGroup.get(group).add(name);
   rows.push({x,r,c,group,date,local,name,family:family(x)});
  }
 }
 const allRecords=new Set(rosters.flatMap(r=>r.records.map(x=>x.id)));
 check([...selected].every(x=>allRecords.has(x)),"Unknown record scope");
 const existing=new Set(read("identity-links.json").links.map(x=>pairKey(x.a,x.b)));
 const byName=new Map();for(const x of rows){if(!byName.has(x.name))byName.set(x.name,[]);byName.get(x.name).push(x)}
 const inScope=x=>target.has(x.r.id)||selected.has(x.x.id);
 const candidates=[],commonByGroup=new Map();
 // Enumerate only pairs with at least one selected endpoint. Preserve pair order
 // and the exact candidate details/hash; do not infer transitive links.
 for(const xs of byName.values())for(let i=0;i<xs.length;i++){
  if(!inScope(xs[i]))continue;
  for(let j=0;j<xs.length;j++){
  if(i===j||j<i&&inScope(xs[j]))continue;
  let a=xs[i],b=xs[j];
  if(a.group===b.group||a.family!==b.family||!a.local||!b.local)continue;
  if(a.x.person_id&&b.x.person_id)continue; // already resolved or conflicting; do not create a new hypothesis
  if(existing.has(pairKey(a.x.id,b.x.id)))continue; // all explicit statuses, including distinct
  if(a.x.id>b.x.id)[a,b]=[b,a];
  const ay=Number(String(a.date||"").match(/^\d{4}/)?.[0]),by=Number(String(b.date||"").match(/^\d{4}/)?.[0]);
  const gap=Number.isFinite(ay)&&Number.isFinite(by)?Math.abs(ay-by):null;
  if(gap!==null&&gap>maxGap)continue;
  const groupPair=JSON.stringify([a.group,b.group].sort());
  if(!commonByGroup.has(groupPair))commonByGroup.set(groupPair,uniq([...namesByGroup.get(a.group)].filter(n=>namesByGroup.get(b.group).has(n))));
  const common=commonByGroup.get(groupPair).filter(n=>n!==a.name);
  const same=a.r.ensemble_id===b.r.ensemble_id;
  const sameSource=!!a.r.source?.url&&a.r.source.url===b.r.source?.url;
  const status=!sameSource&&gap!==null&&(same||common.length>=2)?"likely":"possible";
  const brief=x=>({id:x.x.id,roster:x.r.id,production:x.group,date:x.date,ensemble:x.r.ensemble_id,part:x.x.part,region_basis:x.local,source:x.r.source?.url||x.r.source?.label||null,person_id:x.x.person_id??null});
  const details={name:a.name,field:a.family,a:brief(a),b:brief(b),same_ensemble:same,shared_source:sameSource,gap_years:gap,common_cast_names:common,recommended:status};
  const candidate_id=hash(details);
  candidates.push({candidate_id,...details});
 }}
 return candidates.sort((a,b)=>Number(b.recommended==="likely")-Number(a.recommended==="likely")||b.common_cast_names.length-a.common_cast_names.length||a.candidate_id.localeCompare(b.candidate_id));
}
export function suggestIdentityLinks(read,o={},context=researchContext(read)){
 const p=page(identityCandidates(read,o,context),o);
 const meta={total:p.total,offset:p.offset,shown:p.shown,next_offset:p.next_offset,review_token:hash(p.items.map(x=>x.candidate_id)),notice:"Candidate only; shared names are not confirmed identities; no attendance or person_id changes."};
 if(o.detail===true)return {...meta,items:p.items};
 // Dictionary encoding: repeat neither roster metadata nor record IDs for dense pair sets.
 const rosters=[],records=[],ri=new Map(),xi=new Map();
 function ref(x,name){
  const roster=[x.roster,x.production,x.date,x.ensemble,x.region_basis,x.source];
  const key=JSON.stringify(roster);
  if(!ri.has(key)){ri.set(key,rosters.length);rosters.push(roster)}
  if(!xi.has(x.id)){xi.set(x.id,records.length);records.push([x.id,name,x.part,ri.get(key),x.person_id])}
  return xi.get(x.id);
 }
 const items=p.items.map(x=>[x.candidate_id,ref(x.a,x.name),ref(x.b,x.name),x.recommended,x.common_cast_names.length,x.common_cast_names.slice(0,8),x.gap_years,x.shared_source]);
 return {...meta,fields:{rosters:["roster_id","production_id","date","ensemble_id","region_basis","source"],records:["record_id","name","part","roster_index","person_id"],items:["candidate_id","record_a_index","record_b_index","recommended","common_name_count","common_names_sample","gap_years","shared_source"]},rosters,records,items};
}
export function identityApproval(read,o={},context=researchContext(read)){
 const rows=identityCandidates(read,o,context),byId=new Map(rows.map(x=>[x.candidate_id,x]));
 let ids=o.candidate_ids;
 if(o.review_token!==undefined){check(ids===undefined,"Use candidate_ids or review_token");const p=page(rows,o);check(o.review_token===hash(p.items.map(x=>x.candidate_id)),"Stale review page");ids=p.items.map(x=>x.candidate_id)}
 check(Array.isArray(ids)&&ids.length>0&&ids.length<=100&&new Set(ids).size===ids.length,"Approve 1–100 unique reviewed candidates");
 return ids.map(key=>{
  const c=byId.get(key);check(c,"Unknown or stale identity candidate: "+key);
  return {a:c.a.id,b:c.b.id,status:c.recommended,reason:"지역 공연/단체 근거·동일 이름·연기 분야 일치"+(c.same_ensemble?"·동일 단체":"")+(c.common_cast_names.length?"·공통 명부 표기 이름 "+c.common_cast_names.length+"개":""),evidence:[
   {type:"roster_comparison",label:"명부 비교",roster_ids:[c.a.roster,c.b.roster],sources:[c.a.source,c.b.source],region_basis:[c.a.region_basis,c.b.region_basis],gap_years:c.gap_years,common_cast_names:c.common_cast_names,note:"공통 이름은 별도 동일인 확정 아님. 실제 출연 미확정."}
  ]};
 });
}
export function findResearchTasks(read,o={},context=researchContext(read)){
 const {cat,concerts,rosters,byEnsemble}=context;
 const kinds=new Set(o.kinds||["missing_cast","reverse_lead","profile_work"]);
 check([...kinds].every(k=>["missing_cast","reverse_lead","profile_work","missing_date"].includes(k)),"Unknown research task kind");
 const from=o.from_year??null,to=o.to_year??null;
 check((from===null||Number.isInteger(from))&&(to===null||Number.isInteger(to))&&(from===null||to===null||from<=to),"Invalid year range");
 const ensemble=o.ensemble_id;check(!ensemble||byEnsemble.has(ensemble),"Unknown ensemble");
 const target=o.target_id;check(target===undefined||typeof target==="string"&&target.trim(),"Invalid target_id");
 const selected=o.record_ids===undefined?null:new Set(o.record_ids);
 check(!selected||Array.isArray(o.record_ids)&&o.record_ids.every(x=>typeof x==="string"&&x.trim()),"Invalid record_ids");
 const matchesTarget=x=>target===undefined||x===target;
 const rows=[],byGroup=new Map(),byConcert=new Map(concerts.map(c=>[c.id,c]));
 const matchYear=dates=>{if(from===null&&to===null)return true;return dates.some(d=>{const y=Number(String(d||"").match(/^\d{4}/)?.[0]);return Number.isFinite(y)&&(from===null||y>=from)&&(to===null||y<=to)})};
 for(const c of concerts){const k=c.production_id||c.id;if(!byGroup.has(k))byGroup.set(k,[]);byGroup.get(k).push(c)}
 const covered=new Set();for(const r of rosters)if(r.records.some(x=>x.category==="actor"))for(const cid of r.applies_to_concert_ids||[r.concert_id])if(cid)covered.add(cid+"|"+r.ensemble_id);
 if(kinds.has("missing_cast"))for(const [group,cs] of byGroup){if(!matchesTarget(group))continue;const theatre=cs.filter(c=>["theatre","musical"].includes(c.genre));if(!theatre.length)continue;
  const missing=theatre.filter(c=>matchYear([c.date])).flatMap(c=>c.ensemble_ids.filter(e=>(!ensemble||e===ensemble)&&!covered.has(c.id+"|"+e)).map(e=>({concert_id:c.id,ensemble_id:e})));
  // The same production/ensemble scope keeps its task key when switching
  // between a global and a single-ensemble query.
  const perEnsemble=new Map();for(const x of missing){if(!perEnsemble.has(x.ensemble_id))perEnsemble.set(x.ensemble_id,[]);perEnsemble.get(x.ensemble_id).push(x)}
  for(const [ensemble_id,items] of perEnsemble)rows.push({kind:"missing_cast",id:group,ensemble_id,title:cs[0].title,dates:uniq(cs.filter(c=>items.some(x=>x.concert_id===c.id)).map(c=>c.date)),missing_count:items.length,goal_key:goalKey("missing_cast",[group,ensemble_id]),task_key:taskKey("missing_cast",group,items.map(x=>x.concert_id+"|"+x.ensemble_id).sort()),missing:items.slice(0,12),note:"No actor record in linked roster for these concert/ensemble pairs; not proof of no cast."});
 }
 if(kinds.has("missing_date"))for(const [group,cs] of byGroup){if(!matchesTarget(group))continue;
  const missing=cs.filter(c=>matchYear([c.date])&&dateBounds(c.date)?.precision!=="day"&&(!ensemble||c.ensemble_ids.includes(ensemble)));
  if(missing.length)rows.push({kind:"missing_date",id:group,title:cs[0].title,ensemble_ids:uniq(missing.flatMap(c=>c.ensemble_ids)),dates:uniq(missing.map(c=>c.date)),missing_count:missing.length,goal_key:goalKey("missing_date",group),task_key:taskKey("missing_date",group,missing.map(c=>[c.id,c.date])),missing:missing.slice(0,12).map(c=>({concert_id:c.id,date:c.date,precision:dateBounds(c.date)?.precision})),note:"Registered production; exact date remains a research target, not missing evidence of existence."});
 }
 if(kinds.has("reverse_lead")||kinds.has("profile_work")){
  const m=read("reverse-index/index.json"),batches=m.batch_ids.map(x=>read("reverse-index/"+safe(x)+".json"));
  const ledger={...cat,concerts,profile_reverse_index:{version:m.version,batches}};
  const review=buildReverseReview(ledger,read("reverse-review.json"));
  const entries=new Map(batches.flatMap(b=>[[...(b.unresolved_leads||[])].map((x,i)=>[b.id+":lead:"+i,x]),[...(b.productions||[])].map((x,i)=>[b.id+":production:"+i,x])].flat()));
  const rosterByRecord=new Map(rosters.flatMap(r=>r.records.map(x=>[x.id,r])));
  if(kinds.has("reverse_lead"))for(const l of review.leads){if(!["open","unreviewed"].includes(l.status)||!matchesTarget(l.id)||selected&&!l.links.some(x=>selected.has(x.record_id)))continue;const es=l.refs.map(x=>entries.get(x)).filter(Boolean);const dates=uniq(es.flatMap(x=>[x.start_date,x.end_date]));
   if(!matchYear(dates)||ensemble&&!l.links.some(x=>rosterByRecord.get(x.record_id)?.ensemble_id===ensemble))continue;
   rows.push({kind:"reverse_lead",id:l.id,goal_key:goalKey("reverse_lead",l.id),task_key:taskKey("reverse_lead",l.id,[[...l.refs].sort(),l.status,l.remaining??null]),titles:l.titles,status:l.status,dates,remaining:l.remaining??null,refs:l.refs,source:l.sources[0]??null,names:uniq(l.links.map(x=>x.name)).slice(0,8)});
  }
  if(kinds.has("profile_work")){
   const seen=new Set(batches.flatMap(b=>[...(b.productions||[]),...(b.unresolved_leads||[])].flatMap(x=>x.links||[]).filter(x=>x.status!=="chronology_excludes_profile_match").map(x=>x.record_id+"|"+x.title)));
   for(const r of rosters){if(ensemble&&r.ensemble_id!==ensemble)continue;const c=byConcert.get(r.concert_id);if(!matchYear([c?.date,r.season]))continue;
    for(const x of r.records)if(x.category==="actor"&&matchesTarget(x.id)&&(!selected||selected.has(x.id))){const works=uniq((x.profile_note?.works||[]).map(w=>w.title)).filter(t=>!seen.has(x.id+"|"+t));if(works.length)rows.push({kind:"profile_work",id:x.id,goal_key:goalKey("profile_work",x.id),task_key:taskKey("profile_work",x.id,works),roster_id:r.id,name:x.name,ensemble_id:r.ensemble_id,as_of:c?.date||r.season||null,works:works.slice(0,12),unresearched_count:works.length})}
   }
  }
 }
 const asOf=o.as_of??new Date().toISOString().slice(0,10);
 check(validDate(asOf),"Invalid as_of date");
 const ledger=read("research-outcomes.json");validateResearchOutcomes(ledger,read("sources/index.json").source_ids);
 const latest=new Map(),byGoal=new Map();
 for(const x of ledger.attempts){
  if(x.checked_on>asOf)continue;
  const old=latest.get(x.task_key);if(!old||x.checked_on>=old.checked_on)latest.set(x.task_key,x);
  if(x.goal_key){const group=byGoal.get(x.goal_key)||new Map();const prior=group.get(x.task_key);if(!prior||x.checked_on>=prior.checked_on)group.set(x.task_key,x);byGoal.set(x.goal_key,group)}
 }
 const summarize=a=>({id:a.id,task_key:a.task_key,status:a.status,checked_on:a.checked_on,retry_on:a.retry_on,note:a.note,queries:a.queries});
 const scoped=rows.filter(x=>(o.task_key===undefined||x.task_key===o.task_key)&&(o.goal_key===undefined||x.goal_key===o.goal_key));
 const annotated=scoped.map(x=>{
  const attempt=latest.get(x.task_key);
  const related=[...(byGoal.get(x.goal_key)?.values()||[])].filter(a=>a.task_key!==x.task_key).sort((a,b)=>b.checked_on.localeCompare(a.checked_on)||b.id.localeCompare(a.id));
  const deferred=!!attempt&&["not_found","blocked","needs_user"].includes(attempt.status)&&(!attempt.retry_on||attempt.retry_on>asOf);
  return {...x,...(attempt?{last_attempt:summarize(attempt)}:{}),...(related.length?{related_attempt_count:related.length,related_attempt:summarize(related[0]),related_scope_note:"Same goal, different scope; overlap is unverified and this does not defer the current task."}:{}),deferred};
 });
 const deferred=annotated.filter(x=>x.deferred).length;
 // Prior attempts are advisory by default. Only an explicit filter hides
 // temporarily deferred tasks; it never prevents research or registration.
 check(o.include_deferred===undefined||typeof o.include_deferred==="boolean","include_deferred must be boolean");
 const includeDeferred=o.include_deferred!==false;
 return {...page(includeDeferred?annotated:annotated.filter(x=>!x.deferred),o),deferred,all_total:scoped.length,include_deferred:includeDeferred,as_of:asOf};
}

const taskKey=(kind,id,scope)=>kind+"-"+hash([id,scope]);
const goalKey=(kind,id)=>"goal-"+kind+"-"+hash(id);
const outcomeStatuses=["not_found","blocked","needs_user","found","retry"];
const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
const shiftDate=(x,n)=>{const d=new Date(x+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function normalizeResearchOutcome(v){
 check(v&&typeof v==="object"&&!Array.isArray(v),"Outcome object required");
 check(Object.keys(v).every(k=>["id","task_key","goal_key","status","checked_on","retry_on","note","queries","source_ids"].includes(k)),"Unknown outcome field");
 safe(v.id);check(typeof v.task_key==="string"&&/^(missing_cast|reverse_lead|profile_work|missing_date)-[a-f0-9]{24}$/.test(v.task_key),"Use a task_key returned by findResearchTasks");
 if(v.goal_key!==undefined){const kind=v.task_key.slice(0,v.task_key.lastIndexOf("-"));check(typeof v.goal_key==="string"&&new RegExp("^goal-"+kind+"-[a-f0-9]{24}$").test(v.goal_key),"Use a matching goal_key returned by findResearchTasks")}
 check(outcomeStatuses.includes(v.status)&&validDate(v.checked_on),"Invalid outcome status/date");
 check(typeof v.note==="string"&&v.note.trim()&&v.note.length<=2000,"Outcome note required (max 2000 chars)");
 const retry=v.retry_on??(v.status==="not_found"?shiftDate(v.checked_on,30):v.status==="blocked"?shiftDate(v.checked_on,7):null);
 check(retry===null||validDate(retry)&&retry>=v.checked_on,"Invalid retry_on");
 check(!["found","retry"].includes(v.status)||retry===null,"Found/retry do not defer");
 const queries=v.queries??[],source_ids=v.source_ids??[];
 check(Array.isArray(queries)&&queries.length<=20&&queries.every(x=>typeof x==="string"&&x.trim()&&x.length<=300),"Invalid outcome queries");
 check(Array.isArray(source_ids)&&source_ids.length<=20&&source_ids.every(x=>typeof x==="string"&&/^src-\d+$/.test(x))&&new Set(source_ids).size===source_ids.length,"Invalid outcome sources");
 return {id:v.id,task_key:v.task_key,...(v.goal_key!==undefined?{goal_key:v.goal_key}:{}),status:v.status,checked_on:v.checked_on,retry_on:retry,note:v.note,queries,source_ids};
}
export function validateResearchOutcomes(ledger,activeSources){
 check(ledger?.version===1&&Array.isArray(ledger.attempts),"Invalid research outcome ledger");
 const ids=new Set(),sources=new Set(activeSources);
 for(const a of ledger.attempts){const n=normalizeResearchOutcome(a);check(!ids.has(a.id),"Duplicate outcome ID");ids.add(a.id);
  check(Object.keys(n).every(k=>JSON.stringify(n[k])===JSON.stringify(a[k])),"Noncanonical research outcome");
  check(a.source_ids.every(x=>sources.has(x)),"Outcome source not active");
 }
 return {attempts:ids.size,tasks:new Set(ledger.attempts.map(x=>x.task_key)).size};
}
function productionGroups(concerts){
 const groups=new Map();for(const c of concerts){const key=c.production_id||c.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c)}return groups;
}
function groupSummary(id,cs){
 const ordered=[...cs].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||"").localeCompare(b.time||""));
 const dates=uniq(cs.map(c=>c.date));
 return {id,title:ordered[0].title,from:dates[0],to:dates.at(-1),schedules:cs.length,ensemble_ids:uniq(cs.flatMap(c=>c.ensemble_ids)),work_ids:uniq(cs.flatMap(c=>c.work_ids)),venue_ids:uniq(cs.flatMap(c=>c.venue_ids||[])),path:"concerts/"+(ordered[0].production_id?"":"standalone/")+id+".json"};
}
export function getResearchContext(read,o={},ctx=researchContext(read)){
 const {concerts,rosters,byEnsemble,byConcert}=ctx;
 const e=byEnsemble.get(o.ensemble_id);check(e,"Known ensemble_id required");
 const limit=o.limit??12;check(Number.isInteger(limit)&&limit>=1&&limit<=30,"Context limit 1–30");
 const allowed=["recent_productions","frequent_actor_names","season_snapshots","tasks"];
 const sections=o.sections??allowed;
 check(Array.isArray(sections)&&sections.every(s=>allowed.includes(s))&&new Set(sections).size===sections.length,"Unknown or duplicate context section");
 const want=s=>sections.includes(s);
 const groups=productionGroups(concerts),productions=[...groups].filter(([_,cs])=>cs.some(c=>c.ensemble_ids.includes(e.id))).map(([id,cs])=>groupSummary(id,cs)).sort((a,b)=>b.to.localeCompare(a.to)||a.id.localeCompare(b.id));
 const relevant=rosters.filter(r=>r.ensemble_id===e.id),cast=relevant.filter(r=>r.concert_id),snapshots=relevant.filter(r=>r.season);
 const names=new Map();for(const r of cast){const c=byConcert.get(r.concert_id);for(const x of r.records)if(x.category==="actor"){const n=norm(x.name);if(!names.has(n))names.set(n,new Set());names.get(n).add(c?.production_id||c?.id||r.id)}}
 const frequent=[...names].map(([name,ps])=>({name,productions:ps.size})).sort((a,b)=>b.productions-a.productions||a.name.localeCompare(b.name)).slice(0,limit);
 const snapshotRows=snapshots.map(r=>({id:r.id,season:r.season,source:r.source?.url||r.source?.label||null,type:r.source?.type??null,count:r.records.length,records:r.records.slice(0,limit).map(x=>[x.name,x.role??null,x.part])})).sort((a,b)=>b.season.localeCompare(a.season)||a.id.localeCompare(b.id));
 const recent=productions.slice(0,limit).map(p=>({...p,roster_ids:cast.filter(r=>{const c=byConcert.get(r.concert_id);return (c?.production_id||c?.id)===p.id}).map(r=>r.id)}));
 const tasks=want("tasks")?findResearchTasks(read,{ensemble_id:e.id,limit,as_of:o.as_of,include_deferred:o.include_deferred},ctx):null;
 return {ensemble:{id:e.id,name:e.name,type:e.type??null,region:e.profile?.region??e.region??null},counts:{productions:productions.length,schedules:concerts.filter(c=>c.ensemble_ids.includes(e.id)).length,cast_rosters:cast.length,season_rosters:snapshots.length,actor_name_strings:names.size},...(want("recent_productions")?{recent_productions:recent}:{}),...(want("frequent_actor_names")?{frequent_actor_names:frequent}:{}),...(want("season_snapshots")?{season_snapshots:snapshotRows.slice(0,limit)}:{}),...(want("tasks")?{tasks}:{}),notice:"Printed actor names are not resolved identities or membership. Season snapshots preserve their own scope; partial lists remain partial."};
}
export function indexedProductionContext(read,o,index){
 const key=titleKey(o.title),cat=read("catalog.json"),manifest=read("concerts/index.json");
 const matched=new Set(index.groups.filter(g=>g.titles.some(t=>t===key||t.length>=2&&(t.includes(key)||key.includes(t)))).map(g=>g.id));
 const paths=[...manifest.production_ids.filter(id=>matched.has(id)).map(id=>"concerts/"+safe(id)+".json"),...manifest.standalone_ids.filter(id=>matched.has(id)).map(id=>"concerts/standalone/"+safe(id)+".json")];
 const concerts=paths.flatMap(p=>read(p).concerts);
 const byConcert=new Map(concerts.map(c=>[c.id,c])),byEnsemble=new Map(cat.ensembles.map(e=>[e.id,e]));
 const rosters=indexedRosters(index,[...byConcert.keys()],cat.roster_ids).map(x=>read("rosters/"+safe(x)+".json"));
 return {cat,concerts,byConcert,byEnsemble,rosters};
}
export function suggestProductionMatches(read,o={},context=researchContext(read)){
 const {cat,concerts,byEnsemble,rosters,byConcert}=context,key=titleKey(o.title);
 check(key.length>=2,"Title of at least two normalized characters required");
 check(o.ensemble_id===undefined||byEnsemble.has(o.ensemble_id),"Unknown ensemble");
 check(o.date===undefined||validArchiveDate(o.date),"Invalid candidate date");
 const workById=new Map(cat.works.map(w=>[w.id,w])),castCounts=new Map();
 for(const r of rosters){const c=byConcert.get(r.concert_id);if(c&&r.records.some(x=>x.category==="actor")){const k=c.production_id||c.id;castCounts.set(k,(castCounts.get(k)||0)+1)}}
 const rows=[];for(const [id,cs] of productionGroups(concerts)){
  const p=groupSummary(id,cs),titles=uniq([...cs.map(c=>c.title),...p.work_ids.map(id=>workById.get(id)?.title)]).map(titleKey).filter(Boolean);
  const exact=titles.includes(key),partial=titles.some(t=>t.length>=2&&(t.includes(key)||key.includes(t)));
  if(!exact&&!partial)continue;
  const sameEnsemble=o.ensemble_id===undefined?null:p.ensemble_ids.includes(o.ensemble_id);
  const gap=o.date===undefined?null:Math.min(...cs.map(c=>dateGapDays(c.date,o.date)).filter(x=>x!==null));
  rows.push({...p,exact_title:exact,same_ensemble:sameEnsemble,date_gap_days:gap,date_overlap_only:gap===0&&o.date!==undefined&&(o.date.length<10||cs.some(c=>c.date.length<10&&dateGapDays(c.date,o.date)===0)),actor_rosters:castCounts.get(id)||0});
 }
 rows.sort((a,b)=>Number(b.exact_title)-Number(a.exact_title)||Number(b.same_ensemble===true)-Number(a.same_ensemble===true)||(a.date_gap_days??0)-(b.date_gap_days??0)||b.to.localeCompare(a.to)||a.id.localeCompare(b.id));
 return {...page(rows,o),notice:"Candidates only: shared title, ensemble or date is not production identity. Inspect the canonical file and sources before registration."};
}

/* Focused read APIs. Canonical observations remain separate from identities. */
const taskKinds=["missing_cast","missing_date","reverse_lead","profile_work"];
function taskKind(key,goal=false){
 const prefix=goal?"goal-":"";
 check(typeof key==="string","Research key required");
 const kind=taskKinds.find(k=>new RegExp("^"+prefix+k+"-[a-f0-9]{24}$").test(key));
 check(kind,"Invalid research key");return kind;
}
function focusedSections(o,allowed,defaults){
 const sections=o.sections??defaults;
 check(Array.isArray(sections)&&sections.every(x=>allowed.includes(x))&&new Set(sections).size===sections.length,"Unknown or duplicate context section");
 return x=>sections.includes(x);
}
function groupReader(read,index){
 const manifest=read("concerts/index.json"),prod=new Set(manifest.production_ids),single=new Set(manifest.standalone_ids);
 const merged=manifest.merged_productions??[],productionAliases=new Map(merged.map(m=>[m.from,m.to])),concertAliases=new Map(merged.flatMap(m=>m.concerts.map(c=>[c.from,c.to])));
 const loaded=new Map();
 const get=key=>{key=productionAliases.get(key)??key;if(!prod.has(key)&&!single.has(key))return null;if(!loaded.has(key))loaded.set(key,read("concerts/"+(prod.has(key)?"":"standalone/")+safe(key)+".json"));return loaded.get(key)};
 const byConcert=key=>{
  if(!key)return null;
  key=concertAliases.get(key)??key;
  // Prefer conventional IDs but verify membership, then fall back to canonical manifest.
  const guessed=[index?indexLookup(index.concert_group,key):undefined,key].filter(Boolean);for(let i=key.lastIndexOf("-");i>0;i=key.lastIndexOf("-",i-1))guessed.push(key.slice(0,i));
  const tried=new Set();
  for(const g of [...guessed,...prod,...single]){if(tried.has(g))continue;tried.add(g);const found=get(g)?.concerts.find(c=>c.id===key);if(found)return found}
  return null;
 };
 return {get,byConcert};
}
function productionScope(read,production_id,index){
 const cat=read("catalog.json"),g=groupReader(read,index).get(safe(production_id));
 check(g,"Unknown production_id: "+production_id);
 const ids=new Set(g.concerts.map(c=>c.id));
 const rosters=indexedRosters(index,[...ids],cat.roster_ids).map(x=>read("rosters/"+safe(x)+".json")).filter(r=>ids.has(r.concert_id)||(r.applies_to_concert_ids||[]).some(x=>ids.has(x)));
 return {g,cat,rosters,concerts:g.concerts,byEnsemble:new Map(cat.ensembles.map(e=>[e.id,e]))};
}
export function getResearchTask(read,o={},context,index){
 const kind=taskKind(o.task_key);
 const ctx=context??(o.target_id&&["missing_cast","missing_date"].includes(kind)?productionScope(read,o.target_id,index):researchContext(read));
 const result=findResearchTasks(read,{...o,kinds:[kind],include_deferred:true,limit:1,offset:0},ctx);
 const history=read("research-outcomes.json").attempts.filter(a=>a.task_key===o.task_key&&a.checked_on<=result.as_of).sort((a,b)=>b.checked_on.localeCompare(a.checked_on)||b.id.localeCompare(a.id));
 return {task_key:o.task_key,task:result.items[0]??null,last_attempt:history[0]??null,notice:result.total?"Current task at requested scope.":"No current exact key at requested scope; may be changed, resolved, or outside filters. Not proof of resolution."};
}
export function getResearchGoal(read,o={},context,index){
 const kind=taskKind(o.goal_key,true);
 const ctx=context??(o.target_id&&["missing_cast","missing_date"].includes(kind)?productionScope(read,o.target_id,index):researchContext(read));
 const current=findResearchTasks(read,{...o,kinds:[kind],include_deferred:true},ctx);
 const attempts=read("research-outcomes.json").attempts.filter(a=>a.goal_key===o.goal_key&&a.checked_on<=current.as_of).sort((a,b)=>b.checked_on.localeCompare(a.checked_on)||b.id.localeCompare(a.id));
 return {goal_key:o.goal_key,current,attempts:page(attempts,{limit:o.history_limit??10,offset:o.history_offset??0}),notice:"Prior scopes remain advisory; absence of a current task does not prove all facts are resolved."};
}
export function getProductionContext(read,o={},index){
 const ctx=productionScope(read,o.production_id,index),{cat,g,rosters,concerts}=ctx;
 const want=focusedSections(o,["schedules","cast","credits","sources","tasks"],["schedules","cast"]);
 const p=groupSummary(g.id,concerts),limit=o.limit??20,offset=o.offset??0;
 const ro=rosters.filter(r=>!o.ensemble_id||r.ensemble_id===o.ensemble_id);
 check(!o.ensemble_id||ctx.byEnsemble.has(o.ensemble_id),"Unknown ensemble");
 const records=ro.flatMap(r=>r.records.map(x=>({roster_id:r.id,ensemble_id:r.ensemble_id,concert_id:r.concert_id,applies_to_concert_ids:r.applies_to_concert_ids??[r.concert_id],id:x.id,name:x.name,part:x.part,category:x.category,person_id:x.person_id??null,attendance:x.attendance,source:r.source?.url??r.source?.label??null})));
 const credits=want("credits")&&cat.production_credit_ids?.includes(g.id)?read("productions/"+safe(g.id)+".json"):null;
 const sourceIds=want("sources")?uniq(g.citations.flatMap(c=>Object.values(c.evidence).map(e=>e.source_id))):[];
 return {production:p,counts:{schedules:concerts.length,rosters:ro.length,actor_records:records.filter(x=>x.category==="actor").length},
 ...(want("schedules")?{schedules:page(concerts,{limit,offset})}:{}),
 ...(want("cast")?{cast:page(records,{limit,offset})}:{}),
 ...(want("credits")?{credits:page(credits?.credits??[],{limit,offset})}:{}),
 ...(want("sources")?{citations:page(g.citations,{limit,offset}),sources:sourceIds.map(id=>read("sources/"+safe(id)+".json"))}:{}),
 ...(want("tasks")?{tasks:findResearchTasks(read,{target_id:g.id,ensemble_id:o.ensemble_id,kinds:["missing_cast","missing_date"],limit,offset,as_of:o.as_of},ctx)}:{}),
 notice:"Roster and schedule observations are not confirmed attendance."};
}
export function getPersonContext(read,o={},context,index){
 check([o.name,o.person_id,o.record_id].filter(x=>x!==undefined).length===1,"Specify exactly one of name, person_id, record_id");
 check(o.name===undefined||norm(o.name),"Name required");
 if(o.person_id!==undefined)safe(o.person_id);if(o.record_id!==undefined)safe(o.record_id);
 const cat=read("catalog.json"),want=focusedSections(o,["appearances","gaps","profiles","credits","tasks","memberships"],["appearances","gaps"]);
 const match=x=>o.name!==undefined?norm(x.name)===norm(o.name):o.person_id!==undefined?x.person_id===o.person_id:x.id===o.record_id;
 const matchPerson=x=>o.name!==undefined?norm(x.name)===norm(o.name):x.id===o.person_id;
 check(!o.ensemble_id||cat.ensembles.some(x=>x.id===o.ensemble_id),"Unknown ensemble");
 const from=o.from_year??null,to=o.to_year??null;
 check((from===null||Number.isInteger(from))&&(to===null||Number.isInteger(to))&&(from===null||to===null||from<=to),"Invalid year range");
 const year=d=>{const m=String(d??"").match(/^\d{4}/);return m?Number(m[0]):null};
 const inRange=d=>{const y=year(d);return (from===null&&to===null)||y!==null&&(from===null||y>=from)&&(to===null||y<=to)};
 const reader=groupReader(read,index),rosters=context?.rosters??indexedIds(index,"roster",o,cat.roster_ids).map(x=>read("rosters/"+safe(x)+".json"));
 const appearances=[],profiles=[],memberships=[],recordIds=[];
 for(const r of rosters){
  if(o.ensemble_id&&r.ensemble_id!==o.ensemble_id)continue;
  const xs=r.records.filter(match);if(!xs.length)continue;
  const c=context?.byConcert.get(r.concert_id)??reader.byConcert(r.concert_id);
  const date=c?.date??r.season??null;
  for(const x of xs){
   const row={record_id:x.id,roster_id:r.id,name:x.name,person_id:x.person_id??null,ensemble_id:r.ensemble_id,date,part:x.part,category:x.category,source:r.source?.url??r.source?.label??null};
   if(!inRange(date))continue;recordIds.push(x.id);
   if(c&&x.category==="actor")appearances.push({...row,production_id:c.production_id??c.id,concert_id:c.id,title:c.title,attendance:x.attendance,applies_to_concert_ids:r.applies_to_concert_ids??[c.id]});
   if(r.season)memberships.push({...row,role:x.role??null});
   if(x.profile_note)profiles.push({...row,profile_note:x.profile_note});
  }
 }
 const asc=(a,b)=>(a.date??"").localeCompare(b.date??"")||a.record_id.localeCompare(b.record_id);
 appearances.sort(asc);memberships.sort(asc);profiles.sort(asc);
 // Gaps use the entire filtered observation set, not just the returned page.
 const years=[...new Set(appearances.map(x=>year(x.date)).filter(x=>x!==null))].sort((a,b)=>a-b);
 const gaps=years.slice(1).map((y,i)=>({after:years[i],before:y,unobserved_years:y-years[i]-1})).filter(x=>x.unobserved_years>0).sort((a,b)=>b.unobserved_years-a.unobserved_years||a.after-b.after);
 const creditRows=[];
 if(want("credits"))for(const id of indexedIds(index,"credit",o,cat.production_credit_ids??[])){
  const p=read("productions/"+safe(id)+".json");const xs=p.credits.filter(x=>x.entity_type==="person"&&match(x));if(!xs.length)continue;
  const g=reader.get(id),dates=g?.concerts.map(c=>c.date)??[];
  if(o.ensemble_id&&!g?.concerts.some(c=>c.ensemble_ids.includes(o.ensemble_id)))continue;
  if((from!==null||to!==null)&&!dates.some(inRange))continue;
  for(const x of xs)creditRows.push({production_id:id,title:g?.concerts[0]?.title??p.title??null,dates:uniq(dates),credit_id:x.id,name:x.name,role:x.role,person_id:x.person_id??null,source:p.source?.url??p.source?.label??null});
 }
 const paging={limit:o.limit??20,offset:o.offset??0};
 const tasks=want("tasks")?findResearchTasks(read,{kinds:["reverse_lead","profile_work"],record_ids:recordIds,ensemble_id:o.ensemble_id,limit:paging.limit,offset:paging.offset,as_of:o.as_of},context??researchContext(read)):null;
 return {selector:{name:o.name??null,person_id:o.person_id??null,record_id:o.record_id??null,ensemble_id:o.ensemble_id??null,from_year:from,to_year:to},registered_people:cat.persons.filter(matchPerson).map(x=>({id:x.id,name:x.name})),counts:{actor_observations:appearances.length,productions:new Set(appearances.map(x=>x.production_id)).size,membership_observations:memberships.length,profile_observations:profiles.length},first_year:years[0]??null,last_year:years.at(-1)??null,
 ...(want("appearances")?{appearances:page(appearances,paging)}:{}),...(want("gaps")?{gaps:page(gaps,paging)}:{}),...(want("profiles")?{profiles:page(profiles,paging)}:{}),...(want("memberships")?{memberships:page(memberships,paging)}:{}),...(want("credits")?{credits:page(creditRows,paging)}:{}),...(want("tasks")?{tasks}:{}),notice:"Exact printed name matches are not resolved identities. Gaps are unobserved years, not inactivity; membership and credits are separate."};
}
