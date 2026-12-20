// Action layer over the v0.8 canonical JSON. No eval, no schema migration.
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync,mkdtempSync,cpSync,rmSync,renameSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {performance} from "node:perf_hooks";
import {isDeepStrictEqual as equal} from "node:util";
import {loadCatalog,evidenceFields} from "./catalog-loader.mjs";
import {loadQueryIndex} from "./query-index.mjs";
import {normalizeSourceReview,validateSourceReviews,getSourceContext,findResearchLeads,findSourceWorks} from "./source-reviews.mjs";
import {researchContext,suggestIdentityLinks,identityApproval,findResearchTasks,getResearchContext,suggestProductionMatches,normalizeResearchOutcome,validateResearchOutcomes,getResearchTask,getResearchGoal,getProductionContext,getPersonContext,indexedProductionContext} from "./research-actions.mjs";
const root=dirname(fileURLToPath(import.meta.url));
const readOps=new Set(["findSourceWorks","getSourceContext","findResearchLeads","suggestIdentityLinks","findResearchTasks","getResearchContext","suggestProductionMatches","getResearchTask","getResearchGoal","getProductionContext","getPersonContext"]);
const writeOps=new Set(["retireTransferredLeads","recordSourceReview","recordResearchOutcome","appendNote","acceptIdentityLinks","registerPerformance","addSource","addPerson","addWork","addEnsemble","updateEnsemble","addEnsembleEvent","addEnsembleRelation","addVenue","addConcert","updateConcert","addRoster","addRecord","updateRecord","addProductionCredits","addCredit","addIdentityLink","addReverseBatch"]);
const bytes=x=>Buffer.byteLength(JSON.stringify(x),"utf8");
function bounded(result,a){
  const budget=a.response_budget_bytes;
  if(budget===undefined)return result;
  check(Number.isInteger(budget)&&budget>=256&&budget<=1048576,"response_budget_bytes must be 256–1048576");
  const actual=bytes(result);
  check(a.strict_response_budget===undefined||typeof a.strict_response_budget==="boolean","strict_response_budget must be boolean");
  if(actual<=budget)return result;
  if(a.strict_response_budget===true)throw Error(`Response budget exceeded: ${actual} > ${budget} bytes. Reduce limit or select fewer context sections; no partial result returned.`);
  // A research budget is advice, not a gate. Preserve the full requested page
  // and review token; the caller may freely follow unexpected leads.
  return {...result,response_budget:{requested_bytes:budget,payload_bytes:actual,exceeded:true,notice:"Advisory only; requested result preserved. No extra truncation or retry required."}};
}
export function classifyActions(actions){check(Array.isArray(actions)&&actions.length>0&&actions.length<=500,"Expected 1–500 actions");for(const a of actions)check(obj(a)&&(readOps.has(a.op)||writeOps.has(a.op)),"Unknown action: "+a?.op);return actions.every(a=>readOps.has(a.op))?"query":"write"}
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const id=x=>{check(typeof x==="string"&&/^[a-zA-Z0-9_-]+$/.test(x)&&x!=="index","Invalid ID: "+x);return x};
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const json=x=>JSON.stringify(x,null,2)+"\n";
const url=x=>typeof x==="string"&&/^https?:\/\//.test(x);
const lookup=(xs,key)=>xs.find(x=>x.id===key);
const need=(xs,key)=>{const x=lookup(xs,key);check(x,"Unknown ID: "+key);return x};
const append=(xs,x)=>{id(x.id);const old=lookup(xs,x.id);if(old){check(equal(old,x),"ID collision: "+x.id);return false}xs.push(x);return true};
const patch=(target,changes,expect,blocked=[])=>{
  check(obj(changes)&&Object.keys(changes).length&&obj(expect),"Patch requires changes and expect");
  for(const k of Object.keys(changes)){
    check(!["id","__proto__","constructor","prototype",...blocked].includes(k),"Forbidden patch field: "+k);
    check(Object.hasOwn(expect,k)&&equal(target[k]??null,expect[k]),"Stale/missing expected value: "+k);
    target[k]=changes[k];
  }
};
function freezeJson(value){if(value&&typeof value==="object"){for(const x of Object.values(value))freezeJson(x);Object.freeze(value)}return value}
export function actionEngine(data,metrics=null,{readOnly=false,queryIndex=null}={}){
  const cache=new Map(), originals=new Map(), aliases=new Map(), results=[];
  const file=p=>join(data,p);
  const read=p=>{if(metrics)metrics.read_calls++;if(!cache.has(p)){const raw=readFileSync(file(p),"utf8");if(metrics){metrics.files_read++;metrics.file_bytes+=Buffer.byteLength(raw,"utf8")}if(!readOnly)originals.set(p,raw);const parsed=JSON.parse(raw);cache.set(p,readOnly?freezeJson(parsed):parsed)}else if(metrics)metrics.cache_hits++;return cache.get(p)};
  let derivedContext=null;
  const context=()=>{if(!derivedContext){derivedContext=researchContext(read);if(metrics)metrics.context_builds=(metrics.context_builds??0)+1}else if(metrics)metrics.context_hits=(metrics.context_hits??0)+1;return derivedContext};
  const create=(p,x)=>{check(!readOnly,"Read-only engine cannot create files");check(!existsSync(file(p))&&!cache.has(p),"File already exists: "+p);originals.set(p,null);cache.set(p,x)};
  const cat=()=>read("catalog.json"), cm=()=>read("concerts/index.json"), sm=()=>read("sources/index.json");
  const groups=()=>[...cm().production_ids.map(x=>"concerts/"+id(x)+".json"),...cm().standalone_ids.map(x=>"concerts/standalone/"+id(x)+".json")];
  const sourceIds=new Map();
  function source(u,meta={}){
    check(url(u),"Source must be HTTP(S)");
    if(!sourceIds.size)for(const key of sm().source_ids){const s=read("sources/"+id(key)+".json");sourceIds.set(s.url,s.id)}
    if(sourceIds.has(u))return sourceIds.get(u);
    const n=Math.max(0,...[...sm().source_ids,...(sm().withdrawn_source_ids||[])].map(x=>Number(x.match(/^src-(\d+)$/)?.[1]||0)))+1;
    const key="src-"+String(n).padStart(6,"0");
    create("sources/"+key+".json",{id:key,url:u,type:meta.type??null,accessed_on:meta.accessed_on??null});
    sm().source_ids.push(key);sourceIds.set(u,key);return key;
  }
  function encode(k,v){
    if(k!=="documentation_note"&&url(v))return {kind:"url",source_id:source(v)};
    if(k!=="documentation_note"&&obj(v)&&url(v.url)){const {url:u,...fields}=v;return {kind:"object",source_id:source(u),fields}}
    return {kind:"literal",value:v};
  }
  function citation(g,evidence){
    check(obj(evidence)&&Object.keys(evidence).every(k=>evidenceFields.includes(k)),"Invalid evidence keys");
    const encoded=Object.fromEntries(Object.entries(evidence).map(([k,v])=>[k,encode(k,v)]));
    if(!Object.keys(encoded).length)return undefined;
    const old=g.citations.find(c=>equal(c.evidence,encoded));if(old)return old.id;
    const n=Math.max(0,...g.citations.map(c=>Number(c.id.match(/^cite-(\d+)$/)?.[1]||0)))+1;
    const key="cite-"+String(n).padStart(3,"0");g.citations.push({id:key,evidence:encoded});return key;
  }
  function groupFor(c){
    const prod=c.production_id!==undefined, key=id(prod?c.production_id:c.id);
    const p="concerts/"+(prod?"":"standalone/")+key+".json";
    check(!(cm().merged_productions??[]).some(m=>m.from===key||m.concerts.some(x=>x.from===c.id)),"Retired ID cannot be reused: "+key);
    const ids=prod?cm().production_ids:cm().standalone_ids;
    if(!ids.includes(key)){create(p,{id:key,kind:prod?"production":"standalone",citations:[],concerts:[]});ids.push(key)}
    return read(p);
  }
  function findConcert(key){
    id(key);check(cm().concert_ids.includes(key),"Unknown concert: "+key);
    const m=cm(),guesses=[key];for(let i=key.lastIndexOf("-");i>0;i=key.lastIndexOf("-",i-1))guesses.push(key.slice(0,i));
    const direct=guesses.flatMap(k=>[...(m.production_ids.includes(k)?["concerts/"+k+".json"]:[]),...(m.standalone_ids.includes(k)?["concerts/standalone/"+k+".json"]:[])]);
    const tried=new Set();for(const p of direct){tried.add(p);const g=read(p),c=lookup(g.concerts,key);if(c)return {g,c}}
    for(const p of groups()){if(tried.has(p))continue;const g=read(p),c=lookup(g.concerts,key);if(c)return {g,c}}
    throw Error("Missing concert: "+key);
  }
  function split(value){
    check(obj(value),"Expected record object");
    const facts={...value}, evidence={};
    check(!Object.hasOwn(facts,"citation_id"),"Use evidence fields, not citation_id");
    for(const k of evidenceFields)if(Object.hasOwn(facts,k)){evidence[k]=facts[k];delete facts[k]}
    return {facts,evidence};
  }
  function record(value,roster){
    check(obj(value)&&value.name&&value.part&&value.category,"Record requires name, part, category");
    return {person_id:null,attendance:"unverified",role:null,printed_mark:null,...value,id:id(value.id)};
  }
  function indexedAdd(index,dir,value){
    check(obj(value),"Expected object");const key=id(value.id),p=dir+"/"+key+".json";
    if(index.includes(key)){check(equal(read(p),value),"Existing object differs: "+key);return key}
    create(p,value);index.push(key);return key;
  }
  function run(a){
    check(obj(a)&&typeof a.op==="string","Invalid action");
    if(metrics)metrics.expanded_actions++;
    if(writeOps.has(a.op)){check(!readOnly,"Read-only engine cannot execute writes");derivedContext=null;}
    const v=a.value;
    switch(a.op){
      case "suggestIdentityLinks": return bounded(suggestIdentityLinks(read,a,context()),a);
      case "findResearchTasks": return bounded(findResearchTasks(read,a,context()),a);
      case "getResearchContext": return bounded(getResearchContext(read,a,context()),a);
      case "suggestProductionMatches": return bounded(suggestProductionMatches(read,a,queryIndex&&!derivedContext?indexedProductionContext(read,a,queryIndex):context()),a);
      case "getResearchTask": return bounded(getResearchTask(read,a,derivedContext??undefined,queryIndex),a);
      case "getResearchGoal": return bounded(getResearchGoal(read,a,derivedContext??undefined,queryIndex),a);
      case "getProductionContext": return bounded(getProductionContext(read,a,queryIndex),a);
      case "getPersonContext": return bounded(getPersonContext(read,a,derivedContext??undefined,queryIndex),a);
      case "getSourceContext": return bounded(getSourceContext(read,a),a);
      case "findSourceWorks": return bounded(findSourceWorks(read,a),a);
      case "findResearchLeads": return bounded(findResearchLeads(read,a),a);
      case "recordSourceReview":{
        check(obj(v),"Source review value required");
        const {sources=[],...entry}=v;
        check(Array.isArray(sources)&&sources.length<=30&&sources.every(s=>obj(s)&&url(s.url)),"Invalid review sources");
        const source_ids=[...new Set([...(entry.source_ids??[]),...sources.map(s=>source(s.url,s))])];
        const review=normalizeSourceReview({...entry,source_ids}),ledger=read("source-reviews.json");
        append(ledger.reviews,review);
        validateSourceReviews(ledger,sm().source_ids,[...cm().production_ids,...cm().standalone_ids,...(cm().merged_productions??[]).map(m=>m.from)]);
        return review.id;
      }
      case "retireTransferredLeads":{
        check(Array.isArray(v?.lead_ids)&&v.lead_ids.length>0&&v.lead_ids.length<=100&&new Set(v.lead_ids).size===v.lead_ids.length,"Invalid transferred lead IDs");
        const ledger=read("source-reviews.json"),selected=new Set(v.lead_ids.map(id)),history=new Map(),latest=new Map();
        for(const review of ledger.reviews)for(const lead of review.leads)if(selected.has(lead.id)){
          if(!history.has(lead.id))history.set(lead.id,[]);
          history.get(lead.id).push({review,lead});
          if(!latest.has(lead.id)||review.checked_on>=latest.get(lead.id).review.checked_on)latest.set(lead.id,{review,lead});
        }
        check(latest.size===selected.size,"Unknown transferred lead");
        const alias=new Map((cm().merged_productions??[]).map(m=>[m.from,m.to]));
        for(const [key,{lead}] of latest){
          check(lead.status==="registered"&&lead.production_ids.length,"Only registered leads may be retired: "+key);
          for(const target of new Set(lead.production_ids.map(p=>alias.get(p)??p))){
            check(cm().production_ids.includes(target),"Unknown target "+target);
            const g=read("concerts/"+id(target)+".json");
            const notes=g.concerts.map(c=>lookup(g.citations,c.citation_id)?.evidence?.documentation_note?.value??"");
            for(const {review:r,lead:l} of history.get(key)){
              const transferred="["+r.checked_on+" / "+r.source_ids.map(s=>"["+s+"]").join(" ")+"] "+l.title+": "+l.note+" (자료 범위: "+r.scope+"; 검토: "+r.note+")";
              check(notes.some(n=>typeof n==="string"&&n.includes(transferred)),"Missing canonical transfer: "+key+" → "+target);
            }
          }
        }
        let removed=0,reviewsRemoved=0;
        ledger.reviews=ledger.reviews.flatMap(r=>{
          const leads=r.leads.filter(l=>!selected.has(l.id));removed+=r.leads.length-leads.length;
          if(r.leads.length&&leads.length===0&&!r.identifiers.length){reviewsRemoved++;return []}
          return [{...r,leads}];
        });
        validateSourceReviews(ledger,sm().source_ids,[...cm().production_ids,...cm().standalone_ids,...(cm().merged_productions??[]).map(m=>m.from)]);
        return {retired_leads:selected.size,removed_observations:removed,removed_reviews:reviewsRemoved};
      }
      case "recordResearchOutcome":{
        const outcome=normalizeResearchOutcome(v),ledger=read("research-outcomes.json");
        append(ledger.attempts,outcome);
        validateResearchOutcomes(ledger,sm().source_ids);
        return outcome.id;
      }
      case "appendNote":{
        check(typeof a.text==="string"&&a.text.trim()&&a.text.length<=4000,"Nonempty note (max 4000 chars)");
        check(obj(a.source)&&url(a.source.url),"Note requires source URL");
        const sid=source(a.source.url,a.source),note=a.text.trim()+" ["+sid+"]";
        const addText=old=>{check(old==null||typeof old==="string","Cannot append to non-text note");return ("\n\n"+(old||"")+"\n\n").includes("\n\n"+note+"\n\n")?old:[old,note].filter(Boolean).join("\n\n")};
        if(a.target==="roster"){
          const r=read("rosters/"+id(a.id)+".json");r.source.note=addText(r.source.note);
        }else if(a.target==="concert"){
          const {g,c}=findConcert(a.id),old=lookup(g.citations,c.citation_id)?.evidence?.documentation_note;
          check(!old||old.kind==="literal","Unexpected documentation note");
          const next=addText(old?.value);
          if(next!==old?.value)run({op:"updateConcert",id:c.id,expectCitation:c.citation_id??null,evidence:{documentation_note:next}});
        }else if(a.target==="record"){
          const r=read("rosters/"+id(a.roster_id)+".json"),x=need(r.records,id(a.id));
          check(obj(x.profile_note),"Record needs an existing profile_note");
          x.profile_note.notes??=[];check(Array.isArray(x.profile_note.notes)&&x.profile_note.notes.every(n=>typeof n==="string"),"Invalid profile notes");
          if(!x.profile_note.notes.includes(note))x.profile_note.notes.push(note);
        }else throw Error("Note target must be roster, concert or record");
        return {id:a.id,source_id:sid};
      }
      case "acceptIdentityLinks":{
        const links=identityApproval(read,a,context());
        for(const link of links)run({op:"addIdentityLink",value:link});
        return {accepted:links.length,likely:links.filter(x=>x.status==="likely").length,possible:links.filter(x=>x.status==="possible").length};
      }
      case "registerPerformance":{
        check(obj(v)&&v.title&&Array.isArray(v.sessions)&&v.sessions.length>0&&v.sessions.length<=100,"Performance title and 1–100 explicit sessions required");
        const production=id(v.id);
        const shared=v.shared||{};
        check(obj(shared)&&!["id","production_id","session_number","date","time"].some(k=>Object.hasOwn(shared,k)),"Shared fields cannot include session-specific IDs/dates");
        for(const [key,op] of [["works","addWork"],["ensembles","addEnsemble"],["venues","addVenue"]])for(const item of v[key]||[])run({op,value:item});
        if(v.source){check(obj(v.source)&&url(v.source.url),"Explicit source URL required");run({op:"addSource",...v.source,op:"addSource"})}
        const sessions=[];
        for(const [i,s] of v.sessions.entries()){
          check(obj(s)&&!Object.hasOwn(s,"production_id"),"Invalid session");
          const number=s.session_number??i+1;
          check(Number.isInteger(number)&&number>0,"Positive session number required");
          const cid=id(s.id??production+"-"+number);
          const facts={title:v.title,...(v.source?{source_url:v.source.url}:{}),...shared,...s,id:cid,production_id:production,session_number:number};
          run({op:"addConcert",value:facts});sessions.push(cid);
        }
        check(new Set(sessions).size===sessions.length,"Duplicate session IDs");
        const rosterIds=[];
        for(const r of v.rosters||[]){
          check(obj(r)&&obj(r.source)&&r.source.label&&sessions.includes(r.concert_id),"Roster requires source and explicit anchor session");
          check(!r.season&&(!r.applies_to_concert_ids||r.applies_to_concert_ids.every(x=>sessions.includes(x))),"Invalid roster session scope");
          const {entries,...rest}=r;
          check((Array.isArray(entries))!==Array.isArray(r.records),"Use entries or records");
          const records=entries?entries.map((row,i)=>{
            check(Array.isArray(row)&&row.length>=2&&row.length<=3&&typeof row[0]==="string"&&typeof row[1]==="string","Cast tuple [name,part,category?]");
            return {id:id(r.id)+"-"+String(i+1).padStart(3,"0"),name:row[0],part:row[1],category:row[2]??"actor"};
          }):r.records;
          run({op:"addRoster",value:{...rest,records}});rosterIds.push(r.id);
        }
        if(v.credits){
          check(obj(v.credits)&&!Object.hasOwn(v.credits,"id")&&obj(v.credits.source)&&v.credits.source.label,"Credits need explicit source; production ID is derived");
          run({op:"addProductionCredits",value:{transcription_review:"pending",title:v.title,...v.credits,id:production}});
        }
        return {production_id:production,sessions,rosters:rosterIds,credits:v.credits?.credits?.length??0};
      }
      case "addSource": return source(a.url,a);
      case "addPerson": case "addWork": case "addEnsemble": case "addVenue":{
        const k={addPerson:"persons",addWork:"works",addEnsemble:"ensembles",addVenue:"venues"}[a.op];
        check(obj(v)&&(k==="works"?v.title:v.name),"Missing name/title");append(cat()[k],v);return v.id;
      }
      case "updateEnsemble":{
        // Scalar registry fields only; dated observations go through addEnsembleEvent.
        const e=need(cat().ensembles,id(a.id));patch(e,a.changes,a.expect,["profile","lifecycle","leadership","venue_links","merged_ids"]);return e.id;
      }
      case "addEnsembleEvent":{
        check(["lifecycle","leadership","venue_links"].includes(a.field)&&obj(v)&&Array.isArray(v.evidence)&&v.evidence.length,"Ensemble event needs field (lifecycle/leadership/venue_links) and evidence");
        const e=need(cat().ensembles,id(a.ensemble_id)),xs=e[a.field]??=[];
        const i=xs.findIndex(x=>equal(x,v));if(i<0)xs.push(v);return a.ensemble_id+"#"+a.field+"/"+(i<0?xs.length-1:i);
      }
      case "addEnsembleRelation":{
        check(obj(v)&&v.type&&v.a&&v.b&&v.status&&Array.isArray(v.evidence),"Relation needs type/a/b/status/evidence");
        const rs=cat().ensemble_relations??=[];
        const same=rs.find(r=>r.type===v.type&&(r.a===v.a&&r.b===v.b||["possibly_same","distinct_from"].includes(v.type)&&r.a===v.b&&r.b===v.a));
        if(same){const {id:_,...rest}=same,{id:__,...body}={...v,a:same.a,b:same.b};check(equal(rest,body),"Existing relation differs: "+same.id);return same.id}
        const n=Math.max(0,...rs.map(r=>Number(r.id.slice(3))))+1,key="er-"+String(n).padStart(4,"0");
        check(!v.id||v.id===key,"Relation IDs are assigned in order; omit id");
        const {id:_,...body}=v;rs.push({id:key,...body});return key;
      }
      case "addConcert":{
        const {facts,evidence}=split(v);id(facts.id);
        check(facts.title&&typeof facts.date==="string"&&Array.isArray(facts.ensemble_ids)&&Array.isArray(facts.work_ids),"Concert requires title/date/ensemble_ids/work_ids");
        check(!(cm().merged_productions??[]).some(m=>m.from===facts.production_id||m.concerts.some(x=>x.from===facts.id)),"Retired concert ID cannot be reused");
        const g=cm().concert_ids.includes(facts.id)?findConcert(facts.id).g:groupFor(facts);
        const ref=citation(g,evidence);if(ref)facts.citation_id=ref;
        if(cm().concert_ids.includes(facts.id)){check(equal(need(g.concerts,facts.id),facts),"Existing concert differs: "+facts.id);return facts.id}
        append(g.concerts,facts);cm().concert_ids.push(facts.id);return facts.id;
      }
      case "updateConcert":{
        const {g,c}=findConcert(a.id);
        if(a.changes)patch(c,a.changes,a.expect,["production_id","citation_id",...evidenceFields]);
        if(a.evidence){
          // Updating evidence is explicit and never edits a shared citation in place.
          check(Object.hasOwn(a,"expectCitation")&&(c.citation_id??null)===a.expectCitation,"Stale citation");
          const prev=lookup(g.citations,c.citation_id)?.evidence||{};
          const next={...prev,...Object.fromEntries(Object.entries(a.evidence).map(([k,x])=>{check(evidenceFields.includes(k),"Unknown evidence field");return [k,encode(k,x)]}))};
          const old=g.citations.find(x=>equal(x.evidence,next));
          if(old)c.citation_id=old.id;
          else {const n=Math.max(0,...g.citations.map(x=>Number(x.id.match(/^cite-(\d+)$/)?.[1]||0)))+1;const key="cite-"+String(n).padStart(3,"0");g.citations.push({id:key,evidence:next});c.citation_id=key}
        }
        return c.id;
      }
      case "addRoster":{
        check(obj(v)&&Array.isArray(v.records)&&v.records.length>0,"Nonempty roster required");
        const r={transcription_review:"pending",...v,records:v.records.map(x=>record(x,v))};
        return indexedAdd(cat().roster_ids,"rosters",r);
      }
      case "addRecord":{
        const r=read("rosters/"+id(a.roster_id)+".json");const x=record(v,r);append(r.records,x);return x.id;
      }
      case "updateRecord":{
        const r=read("rosters/"+id(a.roster_id)+".json"),x=need(r.records,id(a.id));patch(x,a.changes,a.expect);return x.id;
      }
      case "addProductionCredits":{
        check(obj(v)&&typeof v.title==="string"&&v.title.trim()&&Array.isArray(v.credits)&&v.credits.length>0,"Production title and nonempty credits required");
        cat().production_credit_ids??=[];return indexedAdd(cat().production_credit_ids,"productions",v);
      }
      case "addCredit":{
        const p=read("productions/"+id(a.production_id)+".json");check(obj(v)&&v.name&&v.role,"Credit name/role required");append(p.credits,{person_id:null,...v});return v.id;
      }
      case "addIdentityLink":{
        check(obj(v)&&v.a!==v.b&&v.reason&&["possible","likely","confirmed","distinct"].includes(v.status)&&Array.isArray(v.evidence),"Invalid identity link");
        const xs=read("identity-links.json").links, old=xs.find(x=>[x.a,x.b].sort().join("|")===[v.a,v.b].sort().join("|"));
        if(old){check(equal(old,{...v,a:old.a,b:old.b}),"Existing identity judgment differs");return [old.a,old.b]}
        xs.push(v);return [v.a,v.b];
      }
      case "addReverseBatch": return indexedAdd(read("reverse-index/index.json").batch_ids,"reverse-index",v);
      default: throw Error("Unknown action: "+a.op);
    }
  }
  function resolveAliases(x){
    if(typeof x==="string"&&/^\$[a-zA-Z0-9_-]+$/.test(x)){check(aliases.has(x.slice(1)),"Unknown alias: "+x);return aliases.get(x.slice(1))}
    if(Array.isArray(x))return x.map(resolveAliases);
    if(obj(x))return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,resolveAliases(v)]));
    return x;
  }
  return {
    run(actions){check(Array.isArray(actions)&&actions.length>0&&actions.length<=500,"Expected 1–500 actions");for(const [i,a] of actions.entries()){try{const r=run(resolveAliases(a));if(a.as!==undefined){id(a.as);check(!aliases.has(a.as),"Alias already exists");aliases.set(a.as,r)}results.push({op:a.op,id:r})}catch(e){throw Error("Action "+(i+1)+": "+e.message)}}return results},
    changes(){if(readOnly)return [];return [...cache].filter(([p,v])=>{if(originals.get(p)===null)return true;if(metrics)metrics.preimage_reparses=(metrics.preimage_reparses??0)+1;return !equal(JSON.parse(originals.get(p)),v)}).map(([p,v])=>({path:p,before:originals.get(p),after:json(v)}))},
    read
  };
}
export async function search(data,kind,query,limit=20){
  check(query.trim()&&Number.isInteger(limit)&&limit>=1&&limit<=100,"Query and limit 1–100 required");
  const read=p=>JSON.parse(readFileSync(join(data,p),"utf8"));
  const cat=read("catalog.json"), q=query.normalize("NFKC").toLowerCase(), match=x=>typeof x==="string"&&x.normalize("NFKC").toLowerCase().includes(q);
  let rows=[];
  if(kind==="source"){rows=read("sources/index.json").source_ids.map(x=>read("sources/"+id(x)+".json")).filter(x=>match(x.url)||match(x.id))}
  else if(["person","record","credit"].includes(kind)){
    if(kind==="person")rows=cat.persons.filter(x=>match(x.name)||match(x.id)).map(x=>({kind:"person",id:x.id,name:x.name}));
    if(kind!=="credit")for(const key of cat.roster_ids){const r=read("rosters/"+id(key)+".json");for(const x of r.records)if(match(x.name)||match(x.id))rows.push({kind:"record",roster_id:key,id:x.id,name:x.name,part:x.part,person_id:x.person_id,concert_id:r.concert_id,ensemble_id:r.ensemble_id})}
    if(kind!=="record")for(const key of cat.production_credit_ids||[]){const p=read("productions/"+id(key)+".json");for(const x of p.credits)if(x.entity_type==="person"&&(match(x.name)||match(x.id)))rows.push({kind:"credit",production_id:key,id:x.id,name:x.name,role:x.role,person_id:x.person_id})}
  }else if(kind==="concert"){
    const full=await loadCatalog(cat,read,{strict:true});
    rows=full.concerts.filter(x=>[x.id,x.title,x.production_id,x.date,...x.ensemble_ids,...x.work_ids].some(match)).map(x=>({id:x.id,title:x.title,date:x.date,time:x.time,production_id:x.production_id,ensemble_ids:x.ensemble_ids,work_ids:x.work_ids}));
  }else if(["work","ensemble","venue"].includes(kind)){
    rows=cat[{work:"works",ensemble:"ensembles",venue:"venues"}[kind]].filter(x=>[x.id,x.title,x.name,...(x.aliases||[])].some(match)).map(x=>({id:x.id,name:x.name,title:x.title,aliases:x.aliases}));
  }else throw Error("Unknown search kind");
  return {total:rows.length,shown:Math.min(rows.length,limit),matches:rows.slice(0,limit)};
}
function validate(stage,metrics,validateSqlite=false){
  let t=performance.now();
  const r=spawnSync(process.execPath,[join(stage,"validate.mjs")],{encoding:"utf8",maxBuffer:16*1024*1024});
  check(r.status===0,"Validation failed: "+(r.stderr||r.stdout||String(r.error)).slice(-3000));
  metrics.phase_ms.validate=Math.round(performance.now()-t);
  if(!validateSqlite)return;
  t=performance.now();
  const sql=spawnSync(process.env.ARCHIVE_PYTHON||"python3",[join(stage,"export_sqlite.py"),join(stage,"validation.sqlite")],{encoding:"utf8",maxBuffer:16*1024*1024});
  metrics.phase_ms.export=Math.round(performance.now()-t);
  check(sql.status===0,"SQLite validation failed: "+(sql.stderr||sql.stdout||String(sql.error)).slice(-3000));
}
export function writeChanges(data,changes){
  // Local lock protects other action processes, not arbitrary manual editors.
  // Validate all changed file preimages before replacement and rollback on failure.
  for(const c of changes){const p=join(data,c.path);check((existsSync(p)?readFileSync(p,"utf8"):null)===c.before,"Concurrent change: "+c.path)}
  const done=[];
  try{for(const c of changes){const p=join(data,c.path),tmp=p+".archive-action-tmp";mkdirSync(dirname(p),{recursive:true});writeFileSync(tmp,c.after,{flag:"wx"});try{renameSync(tmp,p)}catch(e){rmSync(tmp,{force:true});throw e}done.push(c)}}
  catch(e){for(const c of done.reverse()){const p=join(data,c.path);if(c.before===null)rmSync(p);else writeFileSync(p,c.before)}throw e}
}
export async function executeBatch(archiveRoot,actions,apply=false,{forceStagedQuery=false,requestBytes=null,validateSqlite=false,queryIndexFile,queryIndexRemote}={}){
  const started=performance.now(), metrics={schema:1,revision:process.env.GITHUB_SHA||null,kind:null,input_actions:Array.isArray(actions)?actions.length:null,expanded_actions:0,request_bytes:requestBytes??bytes(actions),result_bytes:null,files_read:0,read_calls:0,cache_hits:0,file_bytes:0,context_builds:0,context_hits:0,preimage_reparses:0,query_index_used:false,changed_files:0,phase_ms:{},model_tokens:null,status:"failed"};
  const data=join(archiveRoot,"data"), lock=join(archiveRoot,".archive-action-lock");
  let stage,locked=false;
  try{
    metrics.kind=classifyActions(actions);
    const fast=metrics.kind==="query"&&!forceStagedQuery&&!validateSqlite;
    let t=performance.now();
    if(apply&&!fast){mkdirSync(lock);locked=true}
    if(!fast){
      stage=mkdtempSync(join(tmpdir(),"archive-action-"));
      cpSync(data,join(stage,"data"),{recursive:true});
      for(const f of readdirSync(archiveRoot))if(f.endsWith(".mjs")||f.endsWith(".py"))cpSync(join(archiveRoot,f),join(stage,f));
    }
    metrics.phase_ms.stage=Math.round(performance.now()-t);
    t=performance.now();
    const focused=fast&&actions.some(a=>["getProductionContext","getPersonContext","getResearchTask","getResearchGoal","suggestProductionMatches"].includes(a.op));
    const queryIndex=focused?await loadQueryIndex(archiveRoot,{file:queryIndexFile,remote:queryIndexRemote}):null;
    metrics.query_index_used=!!queryIndex;
    const e=actionEngine(fast?data:join(stage,"data"),metrics,{readOnly:fast,queryIndex}),results=e.run(actions),changes=e.changes();
    metrics.phase_ms.compute=Math.round(performance.now()-t);
    metrics.changed_files=changes.length;
    if(metrics.kind==="query")check(changes.length===0,"Read-only request attempted a data change");
    if(!fast){
      writeChanges(join(stage,"data"),changes);
      validate(stage,metrics,validateSqlite);
      t=performance.now();if(apply)writeChanges(data,changes);
      metrics.phase_ms.write=Math.round(performance.now()-t);
    }
    metrics.status=changes.length?"success":metrics.kind==="query"?"success":"no-op";
    const result={ok:true,mode:apply?"applied":"dry-run",actions:results.length,changed_files:changes.map(c=>c.path),results};
    metrics.result_bytes=bytes(result); // payload without metrics, not API billed tokens
    return {...result,metrics};
  }catch(e){e.metrics=metrics;throw e}
  finally{if(stage)rmSync(stage,{recursive:true,force:true});if(locked)rmSync(lock,{recursive:true,force:true});metrics.elapsed_ms=Math.round(performance.now()-started)}
}
async function main(){
  const [cmd,...args]=process.argv.slice(2);
  if(cmd==="find"){check(args.length===2||args.length===3,"find KIND QUERY [LIMIT]");return search(join(root,"data"),args[0],args[1],args[2]===undefined?20:Number(args[2]))}
  if(["suggestIdentityLinks","findResearchTasks","getResearchContext","suggestProductionMatches","getSourceContext","findResearchLeads","findSourceWorks"].includes(cmd)){check(args.length===1,"Provide options JSON file or -");const o=JSON.parse(readFileSync(args[0]==="-"?0:resolve(args[0]),"utf8"));const out=await executeBatch(root,[{...o,op:cmd}]);return out.results[0].id}
  if(cmd==="classify"){check(args.length===1,"classify FILE|-");return {kind:classifyActions(JSON.parse(readFileSync(args[0]==="-"?0:resolve(args[0]),"utf8")))}}
  if(cmd==="batch"){const flags=args.slice(1);check(args.length>=1&&flags.every(x=>["--apply","--validate-sqlite"].includes(x))&&new Set(flags).size===flags.length,"batch FILE|- [--apply] [--validate-sqlite]");const raw=readFileSync(args[0]==="-"?0:resolve(args[0]),"utf8");return executeBatch(root,JSON.parse(raw),flags.includes("--apply"),{requestBytes:Buffer.byteLength(raw,"utf8"),validateSqlite:flags.includes("--validate-sqlite")})}
  throw Error("Usage: archive-actions.mjs find KIND QUERY [LIMIT] | batch FILE|- [--apply] [--validate-sqlite]");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))try{console.log(JSON.stringify(await main()))}catch(e){console.error(JSON.stringify({ok:false,error:e.message,...(e.metrics?{metrics:e.metrics}:{})}));process.exitCode=1}
