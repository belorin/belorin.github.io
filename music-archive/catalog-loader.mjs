// Restore the legacy read model; only the split files are authoritative.
export const evidenceFields=["source_url","documentation_note","venue_source","completion_source","time_source","ensemble_source"];
const check=(ok,msg)=>{if(!ok)throw Error("Catalog: "+msg)};
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const safe=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]+$/.test(id)&&id!=="index";
const list=(xs,label)=>{check(Array.isArray(xs)&&xs.every(safe)&&new Set(xs).size===xs.length,label);return xs};
const url=x=>typeof x==="string"&&/^https?:\/\//.test(x);
export async function loadCatalog(raw,readJson,{strict=false}={}){
  if(Array.isArray(raw.concerts)){check(!strict,"embedded concerts forbidden");return raw}
  check(raw.concerts?.manifest==="concerts/index.json"&&raw.sources?.manifest==="sources/index.json","manifest pointers");
  const [sm,cm]=await Promise.all([readJson(raw.sources.manifest),readJson(raw.concerts.manifest)]);
  check(sm.version===1&&cm.version===1,"manifest versions");
  const sourceIds=list(sm.source_ids,"source IDs"),pids=list(cm.production_ids,"production IDs"),sids=list(cm.standalone_ids,"standalone IDs"),order=list(cm.concert_ids,"concert order");
  const sources=new Map(), urls=new Set();
  for(const [i,s] of (await Promise.all(sourceIds.map(id=>readJson("sources/"+id+".json")))).entries()){
    check(s.id===sourceIds[i]&&url(s.url)&&!urls.has(s.url),"source ID/URL "+sourceIds[i]);sources.set(s.id,s);urls.add(s.url)
  }
  function decode(ref,field){
    check(obj(ref),"invalid evidence "+field);
    if(ref.kind==="literal"){check(Object.hasOwn(ref,"value")&&Object.keys(ref).length===2,"literal "+field);check(field==="documentation_note"||!(url(ref.value)||obj(ref.value)&&url(ref.value.url)),"unregistered URL "+field);return ref.value}
    check(field!=="documentation_note"&&sources.has(ref.source_id),"invalid source ref "+field);
    const u=sources.get(ref.source_id).url;
    if(ref.kind==="url"){check(Object.keys(ref).length===2,"url fields");return u}
    check(ref.kind==="object"&&obj(ref.fields)&&!Object.hasOwn(ref.fields,"url")&&Object.keys(ref).length===3,"object fields");
    return {...ref.fields,url:u}
  }
  const paths=[...pids.map(id=>["concerts/"+id+".json",id,true]),...sids.map(id=>["concerts/standalone/"+id+".json",id,false])];
  const concerts=new Map();
  for(const [i,g] of (await Promise.all(paths.map(([p])=>readJson(p)))).entries()){
    const [p,id,production]=paths[i];check(g.id===id&&g.kind===(production?"production":"standalone")&&Array.isArray(g.citations)&&Array.isArray(g.concerts)&&g.concerts.length>0,p);
    check(production||g.concerts.length===1,p+" standalone count");
    const citations=new Map();
    for(const c of g.citations){
      check(safe(c.id)&&!citations.has(c.id)&&obj(c.evidence)&&Object.keys(c.evidence).length>0,p+" citation");
      const restored={};for(const [k,v] of Object.entries(c.evidence)){check(evidenceFields.includes(k),p+" evidence field "+k);restored[k]=decode(v,k)}citations.set(c.id,restored)
    }
    for(const c of g.concerts){
      check(safe(c.id)&&!concerts.has(c.id)&&!evidenceFields.some(k=>Object.hasOwn(c,k)),p+" duplicate or inline evidence");
      check(production?c.production_id===id:!Object.hasOwn(c,"production_id")&&c.id===id,p+" production membership");
      const {citation_id,...facts}=c;
      if(Object.hasOwn(c,"citation_id"))check(citations.has(citation_id),p+" citation reference");
      concerts.set(c.id,{...facts,...(Object.hasOwn(c,"citation_id")?citations.get(citation_id):{})})
    }
  }
  check(order.length===concerts.size&&order.every(id=>concerts.has(id)),"concert order mismatch");
  const {sources:_,...rest}=raw;
  return {...rest,concerts:order.map(id=>concerts.get(id))}
}
// Deployed site has a generated read model, local checkout falls back to split files.
// A damaged generated file is an error, not a silent fallback.
export async function loadBrowserCatalog(base){
  const read=async p=>{const r=await fetch(new URL(p,base));if(!r.ok)throw Error(p+" "+r.status);return r.json()};
  const r=await fetch(new URL("catalog.view.json",base));
  if(r.ok){const c=await r.json();check(Array.isArray(c.concerts),"invalid generated view");return c}
  check(r.status===404,"view HTTP "+r.status);
  return loadCatalog(await read("catalog.json"),read)
}
