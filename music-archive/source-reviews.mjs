// Research memory, not a restriction on discovery or a second performance catalog.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]+$/.test(x)&&x!=="index";
const str=(x,max=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
const norm=x=>String(x??"").normalize("NFKC").toLowerCase().trim();
const unique=a=>new Set(a).size===a.length;
const list=(a,p)=>Array.isArray(a)&&unique(a)&&a.every(p);
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const statuses=["registered","partial","open","human","discarded"];
export function normalizeIdentifier(x){
 const s=norm(x);
 if(s.startsWith("isbn:")){const n=s.slice(5).replace(/[\s-]/g,"");check(/^(?:\d{13}|\d{9}[\dx])$/.test(n),"Invalid ISBN");return "isbn:"+n}
 if(s.startsWith("doi:")){const n=s.slice(4).trim();check(/^10\.\d{4,9}\/.+/.test(n),"Invalid DOI");return "doi:"+n}
 throw Error("Identifier must start with isbn: or doi:");
}
export function normalizeSourceReview(v){
 check(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(k=>["id","title","source_ids","identifiers","checked_on","scope","note","leads"].includes(k)),"Invalid source review fields");
 check(id(v.id)&&str(v.title,300)&&date(v.checked_on)&&str(v.scope,500)&&str(v.note),"Invalid source review metadata");
 check(list(v.source_ids,x=>typeof x==="string"&&/^src-\d+$/.test(x))&&v.source_ids.length>0&&v.source_ids.length<=30,"Source review requires known source IDs");
 check(Array.isArray(v.identifiers??[]),"Identifiers must be an array");
 const identifiers=(v.identifiers??[]).map(normalizeIdentifier);
 check(unique(identifiers)&&identifiers.length<=20,"Invalid identifiers");
 check(Array.isArray(v.leads)&&v.leads.length<=100&&unique(v.leads.map(x=>x.id)),"Invalid source review leads");
 const leads=v.leads.map(x=>{
  check(x&&Object.keys(x).every(k=>["id","title","status","production_ids","note"].includes(k))&&id(x.id)&&str(x.title,300)&&statuses.includes(x.status)&&str(x.note),"Invalid lead");
  const production_ids=x.production_ids??[];
  check(list(production_ids,id)&&production_ids.length<=50&&(x.status!=="registered"||production_ids.length>0),"Registered lead requires production reference");
  return {id:x.id,title:x.title,status:x.status,production_ids,note:x.note};
 });
 return {id:v.id,title:v.title,source_ids:v.source_ids,identifiers,checked_on:v.checked_on,scope:v.scope,note:v.note,leads};
}
export function validateSourceReviews(ledger,sourceIds,productionIds){
 check(ledger?.version===1&&Array.isArray(ledger.reviews)&&unique(ledger.reviews.map(x=>x.id)),"Invalid source review ledger");
 const s=new Set(sourceIds),p=new Set(productionIds);
 for(const r of ledger.reviews){
  const n=normalizeSourceReview(r);
  check(JSON.stringify(n)===JSON.stringify(r),"Noncanonical source review: "+r.id);
  check(r.source_ids.every(x=>s.has(x)),"Unknown source in source review: "+r.id);
  check(r.leads.every(l=>l.production_ids.every(x=>p.has(x))),"Unknown production in source review: "+r.id);
 }
 return {reviews:ledger.reviews.length,leads:latestLeads(ledger.reviews).length};
}
function latestLeads(reviews){
 const out=new Map();
 for(const r of reviews)for(const l of r.leads){
  const old=out.get(l.id);
  if(!old||r.checked_on>=old.checked_on)out.set(l.id,{...l,review_id:r.id,checked_on:r.checked_on,source_ids:r.source_ids,source_title:r.title});
 }
 return [...out.values()].sort((a,b)=>b.checked_on.localeCompare(a.checked_on)||a.id.localeCompare(b.id));
}
function page(items,o){
 const limit=o.limit??20,offset=o.offset??0;check(Number.isInteger(limit)&&limit>=1&&limit<=100&&Number.isInteger(offset)&&offset>=0,"Invalid limit/offset");
 return {total:items.length,offset,shown:Math.min(limit,Math.max(0,items.length-offset)),next_offset:offset+limit<items.length?offset+limit:null,items:items.slice(offset,offset+limit)};
}
export function getSourceContext(read,o={}){
 const selectors=["source_id","url","identifier","query"].filter(k=>o[k]!==undefined);
 check(selectors.length===1&&str(o[selectors[0]],1000),"Specify exactly one source_id, url, identifier, or query");
 const all=read("source-reviews.json").reviews;
 const key=selectors[0],q=key==="identifier"?normalizeIdentifier(o.identifier):norm(o[key]);
 let matched=all.filter(r=>key==="source_id"?r.source_ids.includes(o.source_id):key==="identifier"?r.identifiers.includes(q):key==="url"?r.source_ids.some(id=>read("sources/"+id+".json").url===o.url):norm(r.title).includes(q)||r.leads.some(l=>norm(l.title).includes(q)));
 // Expand exact shared bibliographic identifiers, including different URLs of a book.
 const ids=new Set(matched.flatMap(r=>r.source_ids)),identifiers=new Set(matched.flatMap(r=>r.identifiers));
 let changed=true;
 while(changed){changed=false;for(const r of all){if(!matched.includes(r)&&(r.source_ids.some(x=>ids.has(x))||r.identifiers.some(x=>identifiers.has(x)))){matched.push(r);r.source_ids.forEach(x=>ids.add(x));r.identifiers.forEach(x=>identifiers.add(x));changed=true}}}
 const selected=new Set(matched.flatMap(r=>r.leads.map(l=>l.id)));
 const leads=latestLeads(all).filter(l=>selected.has(l.id));
 matched=matched.sort((a,b)=>b.checked_on.localeCompare(a.checked_on)||a.id.localeCompare(b.id));
 return {reviews:page(matched,o),leads:page(leads,o),notice:"Prior review only; scope is not proof of exhaustive coverage. Revisit freely when new questions or evidence arise."};
}
export function findResearchLeads(read,o={}){
 const statusesWanted=o.statuses??["open","partial"];
 check(list(statusesWanted,x=>statuses.includes(x)),"Unknown lead status");
 const q=norm(o.query??"");
 return {...page(latestLeads(read("source-reviews.json").reviews).filter(l=>statusesWanted.includes(l.status)&&(!q||norm(l.title+" "+l.note+" "+l.source_title).includes(q))),o),notice:"Advisory queue; human and discarded are excluded by default. No automatic blocking of research."};
}

// Source-bound work references and schedule notices. These never generate appearances or identity links.
const evidenceKinds=["access_failure","date_unresolved","attribution_unresolved","award_reference","broadcast","career_reference","series_reference"]
export function validateWorkCitations(source,seen=new Set(),sourceIds){
  const sections=source.work_citations??[]
  check(Array.isArray(sections),"Invalid work citations")
  for(const group of sections){
    check(group.evidence_kind===undefined||evidenceKinds.includes(group.evidence_kind),"Unknown evidence kind")
    check(list(group.additional_source_ids??[],x=>/^src-\d+$/.test(x)&&x!==source.id&&(!sourceIds||sourceIds.has(x))),"Invalid additional sources")
    check(str(group.label,300)&&date(group.checked_on)&&str(group.scope,500)&&str(group.note)&&
      group.transcription_review==="pending"&&Array.isArray(group.works)&&group.works.length,"Invalid citation scope")
    for(const w of group.works){
      check((w.notice_status===undefined||["cancelled","postponed"].includes(w.notice_status))&&id(w.id)&&!seen.has(w.id)&&str(w.title,300)&&str(w.basis)&&str(w.reported_as)&&
        Object.entries(w).every(([key,v])=>["id","title","reported_as","company_text","date_text","venue_text","basis",
          "cast_text","crew_text","conflict","unknown","evidence_levels","notice_status"].includes(key)&&typeof v==="string"&&v.length<=2000),
        "Invalid source work "+w.id)
      seen.add(w.id)
    }
  }
  return seen
}
export function findSourceWorks(read,o={}){
  const q=norm(o.query)
  if(o.evidence_kind!==undefined)check(evidenceKinds.includes(o.evidence_kind),"Unknown evidence kind")
  check(q||o.source_id||o.evidence_kind,"Specify query, source_id or evidence_kind")
  const ids=read("sources/index.json").source_ids
  if(o.source_id)check(ids.includes(o.source_id),"Unknown source")
  const out=[]
  for(const sid of o.source_id?[o.source_id]:ids){
    const s=read("sources/"+sid+".json")
    for(const section of s.work_citations||[]){
      if(o.evidence_kind&&section.evidence_kind!==o.evidence_kind)continue
      const {works,...evidence}=section
      for(const w of works){
        if(q&&!norm([section.label,w.title,w.company_text,w.date_text,w.venue_text,w.cast_text,w.crew_text,w.basis,w.conflict,w.unknown,w.notice_status].join(" ")).includes(q))continue
        out.push({source_id:sid,url:s.url,...evidence,...w})
      }
    }
  }
  return {...page(out,o),notice:"출처 대조 기록. 열람 실패·미확인 표기 포함. 특정 제작, 동일인, 실제 출연을 확정하지 않음."}
}
