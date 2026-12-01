import {reverseEntries} from "./reverse-index.mjs";
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const key=x=>JSON.stringify(stable(x));
const unique=x=>[...new Set(x.filter(Boolean))];
export function buildReverseReview(cat,review){
  const entries=reverseEntries(cat), byId=new Map(entries.map(e=>[e.id,e]));
  const check=(v,msg)=>{if(!v)throw Error("Reverse review: "+msg)};
  check(review.version===1&&Array.isArray(review.cases),"version/cases");
  const productionIds=new Set(cat.concerts.map(c=>c.production_id).filter(Boolean));
  const prod=new Map(), leads=[], used=new Set(), caseIds=new Set();
  function aggregate(es){
    const observations=new Map(), links=new Map();
    for(const e of es){
      const {id,batch_id,kind,links:ls,...rest}=e;
      const k=key({kind,...rest,links:ls});
      if(!observations.has(k))observations.set(k,[]);
      observations.get(k).push(id);
      for(const [i,l] of ls.entries()){
        const k=key(l);
        if(!links.has(k))links.set(k,{name:l.name,title:l.title,status:l.status,record_id:l.record_id,target_record_id:l.target_record_id,refs:[]});
        links.get(k).refs.push({entry:id,ordinal:i})
      }
    }
    return {refs:es.map(e=>e.id),titles:unique(es.map(e=>e.title)),sources:unique(es.flatMap(e=>[e.schedule_source,e.cast_source,e.source_url,...e.links.map(l=>l.source_url)])),roster_ids:unique(es.map(e=>e.roster_id)),observation_refs:[...observations.values()],links:[...links.values()]}
  }
  for(const e of entries.filter(e=>e.kind==="production")){
    if(!prod.has(e.production_id))prod.set(e.production_id,[]);
    prod.get(e.production_id).push(e)
  }
  for(const c of review.cases){
    check(typeof c.id==="string"&&!caseIds.has(c.id)&&Array.isArray(c.refs)&&c.refs.length&&["registered","open","human","discarded"].includes(c.status)&&typeof c.remaining==="string"&&c.remaining,"invalid case "+c.id);caseIds.add(c.id);
    check(c.status!=="human"||["H1","H2","H3"].includes(c.human_category),"missing human category "+c.id);
    check(c.status==="human"||!Object.hasOwn(c,"human_category"),"unexpected human category "+c.id);
    const es=c.refs.map(id=>{check(byId.get(id)?.kind==="lead"&&!used.has(id),"unknown/reused lead "+id);used.add(id);return byId.get(id)});
    check(c.status!=="registered"||(Array.isArray(c.production_ids)&&c.production_ids.length&&c.production_ids.every(id=>productionIds.has(id))),"missing registered production "+c.id);
    leads.push({...c,...aggregate(es)})
  }
  for(const e of entries.filter(e=>e.kind==="lead"&&!used.has(e.id)))leads.push({id:e.id,status:"unreviewed",...aggregate([e])});
  const productions=[...prod].map(([production_id,es])=>({production_id,...aggregate(es)}));
  const groups=[...productions,...leads];
  const refs=groups.flatMap(g=>g.refs);
  check(refs.length===entries.length&&new Set(refs).size===entries.length&&refs.every(id=>byId.has(id)),"entry coverage");
  const linkRefs=groups.flatMap(g=>g.links.flatMap(l=>l.refs));
  check(linkRefs.length===entries.reduce((n,e)=>n+e.links.length,0),"link coverage");
  const names=new Map();for(const g of groups)for(const l of g.links){if(!names.has(l.name))names.set(l.name,new Set());names.get(l.name).add(g.production_id||g.id)}
  const counts={batches:cat.profile_reverse_index.batches.length,entries:entries.length,production_entries:entries.filter(e=>e.kind==="production").length,productions:productions.length,repeat_productions:productions.filter(g=>g.refs.length>1).length,lead_entries:entries.filter(e=>e.kind==="lead").length,lead_groups:leads.length,registered_lead_groups:leads.filter(g=>g.status==="registered").length,registered_lead_entries:leads.filter(g=>g.status==="registered").reduce((n,g)=>n+g.refs.length,0),open_lead_groups:leads.filter(g=>["open","unreviewed"].includes(g.status)).length,human_lead_groups:leads.filter(g=>g.status==="human").length,discarded_lead_groups:leads.filter(g=>g.status==="discarded").length,exact_repeated_observations:entries.length-groups.reduce((n,g)=>n+g.observation_refs.length,0),links:linkRefs.length,distinct_link_payloads:groups.reduce((n,g)=>n+g.links.length,0)};
  return {version:1,counts,productions,leads,names:Object.fromEntries([...names].map(([n,s])=>[n,[...s]]))};
}
