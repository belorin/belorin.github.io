// Deterministic research proposals, not identity facts. No writes in this module.
import {createHash} from "node:crypto";
import {pairKey,family} from "./identity.mjs";
import {buildReverseReview} from "./reverse-review.mjs";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const norm=x=>typeof x==="string"?x.normalize("NFC").trim().replace(/\s+/g," "):"";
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
export function identityCandidates(read,o={}){
 const {cat,rosters,byConcert,byEnsemble,region}=researchContext(read);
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
 const candidates=[];
 for(const xs of byName.values())for(let i=0;i<xs.length;i++)for(let j=i+1;j<xs.length;j++){
  let a=xs[i],b=xs[j];
  if(!inScope(a)&&!inScope(b)||a.group===b.group||a.family!==b.family||!a.local||!b.local)continue;
  if(a.x.person_id&&b.x.person_id)continue; // already resolved or conflicting; do not create a new hypothesis
  if(existing.has(pairKey(a.x.id,b.x.id)))continue; // all explicit statuses, including distinct
  if(a.x.id>b.x.id)[a,b]=[b,a];
  const ay=Number(String(a.date||"").match(/^\d{4}/)?.[0]),by=Number(String(b.date||"").match(/^\d{4}/)?.[0]);
  const gap=Number.isFinite(ay)&&Number.isFinite(by)?Math.abs(ay-by):null;
  if(gap!==null&&gap>maxGap)continue;
  const common=uniq([...namesByGroup.get(a.group)].filter(n=>n!==a.name&&namesByGroup.get(b.group).has(n)));
  const same=a.r.ensemble_id===b.r.ensemble_id;
  const sameSource=!!a.r.source?.url&&a.r.source.url===b.r.source?.url;
  const status=!sameSource&&gap!==null&&(same||common.length>=2)?"likely":"possible";
  const brief=x=>({id:x.x.id,roster:x.r.id,production:x.group,date:x.date,ensemble:x.r.ensemble_id,part:x.x.part,region_basis:x.local,source:x.r.source?.url||x.r.source?.label||null,person_id:x.x.person_id??null});
  const details={name:a.name,field:a.family,a:brief(a),b:brief(b),same_ensemble:same,shared_source:sameSource,gap_years:gap,common_cast_names:common,recommended:status};
  const candidate_id=hash(details);
  candidates.push({candidate_id,...details});
 }
 return candidates.sort((a,b)=>Number(b.recommended==="likely")-Number(a.recommended==="likely")||b.common_cast_names.length-a.common_cast_names.length||a.candidate_id.localeCompare(b.candidate_id));
}
export function suggestIdentityLinks(read,o={}){
 const p=page(identityCandidates(read,o),o);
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
export function identityApproval(read,o={}){
 const rows=identityCandidates(read,o),byId=new Map(rows.map(x=>[x.candidate_id,x]));
 let ids=o.candidate_ids;
 if(o.review_token!==undefined){check(ids===undefined,"Use candidate_ids or review_token");const p=page(rows,o);check(o.review_token===hash(p.items.map(x=>x.candidate_id)),"Stale review page");ids=p.items.map(x=>x.candidate_id)}
 check(Array.isArray(ids)&&ids.length>0&&ids.length<=100&&new Set(ids).size===ids.length,"Approve 1–100 unique reviewed candidates");
 return ids.map(key=>{
  const c=byId.get(key);check(c,"Unknown or stale identity candidate: "+key);
  return {a:c.a.id,b:c.b.id,status:c.recommended,reason:"지역 공연/단체 근거·동일 이름·연기 분야 일치"+(c.same_ensemble?"·동일 단체":"")+(c.common_cast_names.length?"·공통 출연 표기 이름 "+c.common_cast_names.length+"개":""),evidence:[
   {type:"roster_comparison",label:"출연 명부 비교",roster_ids:[c.a.roster,c.b.roster],sources:[c.a.source,c.b.source],region_basis:[c.a.region_basis,c.b.region_basis],gap_years:c.gap_years,common_cast_names:c.common_cast_names,note:"공통 이름은 별도 동일인 확정 아님. 실제 출연 미확정."}
  ]};
 });
}
export function findResearchTasks(read,o={}){
 const {cat,concerts,rosters,byEnsemble}=researchContext(read);
 const kinds=new Set(o.kinds||["missing_cast","reverse_lead","profile_work"]);
 check([...kinds].every(k=>["missing_cast","reverse_lead","profile_work"].includes(k)),"Unknown research task kind");
 const from=o.from_year??null,to=o.to_year??null;
 check((from===null||Number.isInteger(from))&&(to===null||Number.isInteger(to))&&(from===null||to===null||from<=to),"Invalid year range");
 const ensemble=o.ensemble_id;check(!ensemble||byEnsemble.has(ensemble),"Unknown ensemble");
 const rows=[],byGroup=new Map(),byConcert=new Map(concerts.map(c=>[c.id,c]));
 const matchYear=dates=>{if(from===null&&to===null)return true;return dates.some(d=>{const y=Number(String(d||"").match(/^\d{4}/)?.[0]);return Number.isFinite(y)&&(from===null||y>=from)&&(to===null||y<=to)})};
 for(const c of concerts){const k=c.production_id||c.id;if(!byGroup.has(k))byGroup.set(k,[]);byGroup.get(k).push(c)}
 const covered=new Set();for(const r of rosters)if(r.records.some(x=>x.category==="actor"))for(const cid of r.applies_to_concert_ids||[r.concert_id])if(cid)covered.add(cid+"|"+r.ensemble_id);
 if(kinds.has("missing_cast"))for(const [group,cs] of byGroup){const theatre=cs.filter(c=>["theatre","musical"].includes(c.genre));if(!theatre.length)continue;
  const missing=theatre.filter(c=>matchYear([c.date])).flatMap(c=>c.ensemble_ids.filter(e=>(!ensemble||e===ensemble)&&!covered.has(c.id+"|"+e)).map(e=>({concert_id:c.id,ensemble_id:e})));
  if(missing.length)rows.push({kind:"missing_cast",id:group,title:cs[0].title,dates:uniq(cs.map(c=>c.date)),missing_count:missing.length,missing:missing.slice(0,12),note:"No actor record in linked roster for these concert/ensemble pairs; not proof of no cast."});
 }
 if(kinds.has("reverse_lead")||kinds.has("profile_work")){
  const m=read("reverse-index/index.json"),batches=m.batch_ids.map(x=>read("reverse-index/"+safe(x)+".json"));
  const ledger={...cat,concerts,profile_reverse_index:{version:m.version,batches}};
  const review=buildReverseReview(ledger,read("reverse-review.json"));
  const entries=new Map(batches.flatMap(b=>[[...(b.unresolved_leads||[])].map((x,i)=>[b.id+":lead:"+i,x]),[...(b.productions||[])].map((x,i)=>[b.id+":production:"+i,x])].flat()));
  const rosterByRecord=new Map(rosters.flatMap(r=>r.records.map(x=>[x.id,r])));
  if(kinds.has("reverse_lead"))for(const l of review.leads){if(l.status==="registered")continue;const es=l.refs.map(x=>entries.get(x)).filter(Boolean);const dates=uniq(es.flatMap(x=>[x.start_date,x.end_date]));
   if(!matchYear(dates)||ensemble&&!l.links.some(x=>rosterByRecord.get(x.record_id)?.ensemble_id===ensemble))continue;
   rows.push({kind:"reverse_lead",id:l.id,titles:l.titles,status:l.status,dates,remaining:l.remaining??null,refs:l.refs,source:l.sources[0]??null,names:uniq(l.links.map(x=>x.name)).slice(0,8)});
  }
  if(kinds.has("profile_work")){
   const seen=new Set(batches.flatMap(b=>[...(b.productions||[]),...(b.unresolved_leads||[])].flatMap(x=>x.links||[]).filter(x=>x.status!=="chronology_excludes_profile_match").map(x=>x.record_id+"|"+x.title)));
   for(const r of rosters){if(ensemble&&r.ensemble_id!==ensemble)continue;const c=byConcert.get(r.concert_id);if(!matchYear([c?.date,r.season]))continue;
    for(const x of r.records)if(x.category==="actor"){const works=uniq((x.profile_note?.works||[]).map(w=>w.title)).filter(t=>!seen.has(x.id+"|"+t));if(works.length)rows.push({kind:"profile_work",id:x.id,roster_id:r.id,name:x.name,ensemble_id:r.ensemble_id,as_of:c?.date||r.season||null,works:works.slice(0,12),unresearched_count:works.length})}
   }
  }
 }
 return page(rows,o);
}
