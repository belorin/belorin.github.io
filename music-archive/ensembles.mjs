// Ensemble registry: structured lifecycle, leadership observations, venue links and inter-ensemble relations.
// All structured fields are optional and additive; ensemble.profile remains the verbatim source transcription.
export const lifecycleEvents=["founded","dissolved","refounded","renamed","suspended","resumed"];
export const relationTypes={
  split_from:{label:"분화",inverse:"분화해 나간 단체",symmetric:false},
  successor_of:{label:"후신",inverse:"전신",symmetric:false},
  merged_into:{label:"통합됨",inverse:"통합해 받은 단체",symmetric:false},
  part_of:{label:"하위 조직",inverse:"상위 조직",symmetric:false},
  affiliated_with:{label:"소속·연계",inverse:"연계 단체",symmetric:false},
  co_production_of:{label:"공동제작 참여 단체",inverse:"공동제작 단위",symmetric:false},
  personnel_origin:{label:"주요 인력의 출신 단체",inverse:"인력이 옮겨 간 단체",symmetric:false},
  possibly_same:{label:"동일 조직 후보",inverse:"동일 조직 후보",symmetric:true},
  distinct_from:{label:"별개 조직",inverse:"별개 조직",symmetric:true},
};
export const relationStatuses=["confirmed","reported","candidate"];
export const lifecycleLabels={founded:"창단",dissolved:"해단",refounded:"재창단",renamed:"명칭 변경",suspended:"활동 중단",resumed:"활동 재개"};
const DATE=/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
// `ensemble` points to a registry entry's own profile/note (the transcribed source it carries).
const evidenceKeys=["source_id","wiki","roster_id","production_id","ensemble","label"];

export function validateEnsembles(cat,{sourceIds=null,wikiIds=null,rosterIds=null,productionIds=null}={}){
  const fail=m=>{throw Error("Ensemble registry: "+m)};
  const assert=(ok,m)=>{if(!ok)fail(m)};
  const ids=new Map(cat.ensembles.map(e=>[e.id,e]));
  assert(ids.size===cat.ensembles.length,"duplicate IDs");
  const venues=new Set((cat.venues||[]).map(v=>v.id));
  const date=(d,where)=>assert(d===null||d===undefined||typeof d==="string"&&DATE.test(d),"date "+where);
  const evidence=(xs,where,{required=true}={})=>{
    assert(Array.isArray(xs)&&(!required||xs.length>0),"evidence "+where);
    for(const ev of xs){
      const keys=Object.keys(ev).filter(k=>evidenceKeys.includes(k));
      assert(keys.length===1,"evidence locator "+where);
      const k=keys[0];
      assert(Object.keys(ev).every(x=>evidenceKeys.includes(x)||["page","note","accessed_on"].includes(x)),"evidence fields "+where);
      assert(typeof ev[k]==="string"&&ev[k],"evidence value "+where);
      if(k==="ensemble")assert(ids.has(ev.ensemble)&&(ids.get(ev.ensemble).profile||ids.get(ev.ensemble).note),"ensemble evidence without profile/note "+where);
      if(k==="source_id"&&sourceIds)assert(sourceIds.has(ev.source_id),"unknown source "+ev.source_id+" "+where);
      if(k==="wiki"&&wikiIds)assert(wikiIds.has(ev.wiki),"unknown wiki "+ev.wiki+" "+where);
      if(k==="roster_id"&&rosterIds)assert(rosterIds.has(ev.roster_id),"unknown roster "+ev.roster_id+" "+where);
      if(k==="production_id"&&productionIds)assert(productionIds.has(ev.production_id),"unknown production "+ev.production_id+" "+where);
    }
  };
  const aliases=new Map();
  let structured=0;
  for(const e of cat.ensembles){
    const w=e.id;
    assert(typeof e.id==="string"&&e.name&&e.type,"fields "+w);
    for(const a of e.aliases||[]){assert(typeof a==="string"&&a&&a!==e.name&&!aliases.has(a),"alias "+a);aliases.set(a,w)}
    if(e.region!==undefined)assert(e.region===null||typeof e.region==="string"&&e.region.trim(),"region "+w);
    for(const id of e.merged_ids||[])assert(!ids.has(id),"merged id still active "+id);
    for(const id of e.wiki_ids||[])assert(!wikiIds||wikiIds.has(id),"wiki "+id+" "+w);
    const life=e.lifecycle||[];assert(Array.isArray(life),"lifecycle "+w);
    for(const [i,x] of life.entries()){
      const where=w+" lifecycle "+i;
      assert(lifecycleEvents.includes(x.event),"event "+where);date(x.date,where);
      assert(!x.status||relationStatuses.includes(x.status),"status "+where);
      if(x.event==="renamed")assert(x.name&&typeof x.name==="string","renamed needs name "+where);
      evidence(x.evidence,where);
    }
    const leaders=e.leadership||[];assert(Array.isArray(leaders),"leadership "+w);
    for(const [i,x] of leaders.entries()){
      const where=w+" leadership "+i;
      assert(x.name&&x.role,"leader fields "+where);
      for(const k of ["from","to","as_of"])date(x[k],where+" "+k);
      assert(x.from||x.as_of,"leader needs from or as_of "+where);
      assert(!x.from||!x.to||x.from<=x.to,"leader order "+where);
      assert(x.ordinal===undefined||Number.isInteger(x.ordinal)&&x.ordinal>0,"ordinal "+where);
      assert(!x.status||relationStatuses.includes(x.status),"status "+where);
      evidence(x.evidence,where);
    }
    const vs=e.venue_links||[];assert(Array.isArray(vs),"venue_links "+w);
    for(const [i,x] of vs.entries()){
      const where=w+" venue "+i;
      assert(venues.has(x.venue_id),"venue ref "+where);assert(["resident","operated","base"].includes(x.role),"venue role "+where);
      for(const k of ["from","to"])date(x[k],where);evidence(x.evidence,where);
      assert(!x.status||relationStatuses.includes(x.status),"status "+where);
    }
    if(life.length||leaders.length||vs.length||e.region)structured++;
  }
  const rels=cat.ensemble_relations||[];assert(Array.isArray(rels),"relations");
  const relIds=new Set(),pairs=new Map();
  for(const r of rels){
    const where="relation "+r.id;
    assert(typeof r.id==="string"&&/^er-\d{4}$/.test(r.id)&&!relIds.has(r.id),"relation id "+r.id);relIds.add(r.id);
    assert(relationTypes[r.type],"type "+where);assert(relationStatuses.includes(r.status),"status "+where);
    assert(ids.has(r.a)&&ids.has(r.b)&&r.a!==r.b,"endpoints "+where);date(r.date,where);
    evidence(r.evidence,where);
    const sym=relationTypes[r.type].symmetric,key=r.type+"|"+(sym?[r.a,r.b].sort().join("|"):r.a+"|"+r.b);
    assert(!pairs.has(key),"duplicate relation "+where);pairs.set(key,r.id);
    if(r.type==="possibly_same"||r.type==="distinct_from"){
      const other=(r.type==="possibly_same"?"distinct_from":"possibly_same")+"|"+[r.a,r.b].sort().join("|");
      assert(!pairs.has(other),"contradictory identity relations "+where);
    }
  }
  // Hierarchies must not loop.
  for(const t of ["part_of","merged_into"]){
    const up=new Map(rels.filter(r=>r.type===t).map(r=>[r.a,r.b]));
    for(const start of up.keys()){let x=start,seen=new Set();while(up.has(x)){assert(!seen.has(x),t+" cycle "+start);seen.add(x);x=up.get(x)}}
  }
  return {ensembles:cat.ensembles.length,structured,relations:rels.length};
}

// Relations seen from one ensemble, with direction-aware labels.
export function relationsOf(cat,id){
  return (cat.ensemble_relations||[]).filter(r=>r.a===id||r.b===id).map(r=>{
    const t=relationTypes[r.type],out=r.a===id;
    return {...r,other:out?r.b:r.a,label:out||t.symmetric?t.label:t.inverse};
  });
}
export const firstEvent=(e,event)=>(e.lifecycle||[]).filter(x=>x.event===event&&x.date).map(x=>x.date).sort()[0]||null;
