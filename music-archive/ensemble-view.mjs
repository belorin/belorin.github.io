// Ensemble chronology: a generated read model joining the registry with productions, rosters, credits and people groups.
// Observed leadership is collected from existing records; it is a reading aid, not a registered term of office.
import {relationsOf,lifecycleLabels,firstEvent} from "./ensembles.mjs";

const LEADER_ROLE=/^(대표|예술감독|단장|상임연출|상임지휘자|예술감독 겸 상임지휘자|부지휘자|지휘자|운영실장|단무장|회장)$/;
const cleanTitle=t=>String(t||"").replace(/\s*[—-]\s*\d+회차$/,"").replace(/\s*\(\d+회\)$/,"");

export function buildEnsembleView(cat,rosters,productions=[],people=null){
  const ensById=new Map(cat.ensembles.map(e=>[e.id,e]));
  const venues=new Map((cat.venues||[]).map(v=>[v.id,v.name]));
  const prodFiles=new Map(productions.map(p=>[p.id,p]));
  const byEns=new Map(cat.ensembles.map(e=>[e.id,{concerts:[],rosters:[],leaders:[],partners:new Map(),venues:new Map(),people:new Map()}]));
  const prodEnsembles=new Map();
  for(const c of cat.concerts){
    for(const id of c.ensemble_ids){
      const b=byEns.get(id);if(!b)continue;b.concerts.push(c);
      for(const o of c.ensemble_ids)if(o!==id)b.partners.set(o,(b.partners.get(o)||0)+1);
      for(const v of c.venue_ids||[])b.venues.set(v,(b.venues.get(v)||0)+1);
    }
    if(c.production_id){if(!prodEnsembles.has(c.production_id))prodEnsembles.set(c.production_id,new Set());c.ensemble_ids.forEach(id=>prodEnsembles.get(c.production_id).add(id))}
  }
  const concertsById=new Map(cat.concerts.map(c=>[c.id,c]));
  const rosterEnsemble=new Map(rosters.map(r=>[r.id,r.ensemble_id]));
  for(const r of rosters){
    const b=byEns.get(r.ensemble_id);if(!b)continue;
    const anchor=concertsById.get(r.concert_id);
    b.rosters.push({id:r.id,season:r.season||null,date:anchor?.date||null,concert_id:r.concert_id||null,type:r.source?.type||null,records:r.records.length,label:r.source?.label||null});
    for(const x of r.records)if(x.category==="leadership"||LEADER_ROLE.test(x.part||"")||LEADER_ROLE.test(x.role||"")){
      const y=(anchor?.date||(String(r.season||"").match(/\d{4}(-\d{2})?/)||[null])[0]);
      b.leaders.push({name:x.name,role:x.role&&x.role!=="창립 구성원"?x.role:x.part,date:y,via:"roster",ref:r.id});
    }
  }
  for(const p of productions){
    const ens=[...(prodEnsembles.get(p.id)||[])];
    const dates=cat.concerts.filter(c=>c.production_id===p.id).map(c=>c.date).sort();
    for(const c of p.credits){
      if(c.entity_type!=="person"||!LEADER_ROLE.test(c.role||""))continue;
      // Organization rosters name their organization; production credits count only when the production has one ensemble.
      const target=c.scope==="organization_roster"?ens.find(id=>ensById.get(id)?.name===c.organization)||(ens.length===1?ens[0]:null):ens.length===1?ens[0]:null;
      if(target)byEns.get(target)?.leaders.push({name:c.name,role:c.role,date:dates[0]||null,via:"credit",ref:p.id});
    }
  }
  for(const ev of cat.career_events||[]){const b=byEns.get(ev.ensemble_id);if(b)b.leaders.push({name:ev.name,role:ev.part||ev.type,date:ev.date,via:"career_event",ref:ev.id})}
  if(people)for(const g of people.groups){
    const touched=new Map();
    for(const e of g.entries){
      const ids=e.roster_id?[rosterEnsemble.get(e.roster_id)]:[...(prodEnsembles.get(e.production_id)||[])];
      for(const id of ids)if(id)touched.set(id,(touched.get(id)||0)+1);
    }
    for(const [id,n] of touched){const b=byEns.get(id);if(b)b.people.set(g.id,{id:g.id,name:g.names.join(" / "),entries:n,years:[g.first_year,g.last_year]})}
  }

  const out=cat.ensembles.map(e=>{
    const b=byEns.get(e.id);
    const groups=new Map();
    for(const c of b.concerts){const k=c.production_id||c.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(c)}
    const prods=[...groups].map(([k,cs])=>{cs.sort((x,y)=>x.date.localeCompare(y.date));const p=prodFiles.get(k);
      return {id:k,title:p?.title||cleanTitle(cs[0].title),date_from:cs[0].date,date_to:cs.at(-1).date,sessions:cs.length,genre:cs[0].genre||"music",
        partners:[...new Set(cs.flatMap(c=>c.ensemble_ids))].filter(x=>x!==e.id),credits:p?p.credits.filter(c=>c.entity_type==="person").length:0,
        rostered:rosters.some(r=>r.ensemble_id===e.id&&(r.applies_to_concert_ids||[r.concert_id]).some(id=>cs.some(c=>c.id===id)))}})
      .sort((x,y)=>x.date_from.localeCompare(y.date_from));
    const years=b.concerts.map(c=>c.date.slice(0,4)).sort();
    const byYear={};for(const p of prods){const y=p.date_from.slice(0,4);byYear[y]=(byYear[y]||0)+1}
    // One line per person and role, spanning the first and last record that shows it.
    const agg=new Map();
    for(const l of b.leaders){const k=l.name+"|"+l.role;const a=agg.get(k)||{name:l.name,role:l.role,first:null,last:null,count:0,via:new Set(),refs:[]};
      if(l.date){if(!a.first||l.date<a.first)a.first=l.date;if(!a.last||l.date>a.last)a.last=l.date}a.count++;a.via.add(l.via);if(a.refs.length<5)a.refs.push(l.ref);agg.set(k,a)}
    const leaders=[...agg.values()].map(a=>({...a,via:[...a.via]})).sort((x,y)=>String(x.first||"9999").localeCompare(String(y.first||"9999")));
    return {
      id:e.id,name:e.name,type:e.type,aliases:e.aliases||[],region:e.region??null,note:e.note||null,
      founded:firstEvent(e,"founded"),lifecycle:(e.lifecycle||[]).map(x=>({...x,label:lifecycleLabels[x.event]})),
      leadership:e.leadership||[],observed_leadership:leaders,
      venue_links:(e.venue_links||[]).map(v=>({...v,venue:venues.get(v.venue_id)})),
      wiki_ids:e.wiki_ids||[],profile:e.profile||null,
      relations:relationsOf(cat,e.id).map(r=>({...r,other_name:ensById.get(r.other)?.name||r.other})),
      activity:{first_year:years[0]||null,last_year:years.at(-1)||null,concerts:b.concerts.length,productions:prods.length,rostered_productions:prods.filter(p=>p.rostered).length,by_year:byYear},
      productions:prods,
      rosters:b.rosters.filter(r=>!r.concert_id).sort((x,y)=>String(x.season).localeCompare(String(y.season))),
      partners:[...b.partners].map(([id,n])=>({id,name:ensById.get(id)?.name||id,concerts:n})).sort((x,y)=>y.concerts-x.concerts).slice(0,15),
      venues:[...b.venues].map(([id,n])=>({id,name:venues.get(id)||id,concerts:n})).sort((x,y)=>y.concerts-x.concerts).slice(0,8),
      people:[...b.people.values()].sort((x,y)=>y.entries-x.entries||x.name.localeCompare(y.name,"ko")).slice(0,40),
      people_total:b.people.size,
    };
  }).sort((x,y)=>y.activity.productions-x.activity.productions||x.name.localeCompare(y.name,"ko"));
  return {version:1,note:"극단·단체 연보. 등록부의 구조화 필드와 공연·명부·크레딧·인물 묶음을 결합한 파생물이다. 관측된 대표·감독은 기록에서 모은 것이며 임기 확정이 아니다.",
    counts:{ensembles:out.length,structured:cat.ensembles.filter(e=>e.lifecycle||e.leadership||e.venue_links||e.region).length,relations:(cat.ensemble_relations||[]).length},ensembles:out};
}
