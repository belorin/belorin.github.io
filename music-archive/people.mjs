// Exploratory person groups: a generated read model over immutable records, never canonical identity.
// Deliberately loose: explicit identity edges + same name within the same field are grouped,
// unless a distinct judgement, a minor guest or a same-time conflict separates them.
import {buildIdentity,family} from "./identity.mjs";

export const PEOPLE_RULE_VERSION=1;
export const basisLabels={confirmed:"확인",likely:"유력",possible:"추정",name:"이름·분야 일치"};
export const domainLabels={stage:"연극·뮤지컬",music:"음악",dance:"무용",other:"기타"};
const STAGE=new Set(["theatre","musical","performance"]),DANCE=new Set(["dance","ballet"]);
// Superscripts (서주희¹/서주희²) are printed homonym markers and stay significant.
export const normName=s=>String(s||"").normalize("NFC").replace(/\s+/g,"");
const year=s=>(String(s||"").match(/(1[89]|20)\d{2}/)||[null])[0];
const minor=x=>/어린이|청소년|아역/.test(x.role||"");
// Original authors (셰익스피어 etc.) are works metadata, not participants in the regional production.
const authorOnly=c=>/^원작(자)?$/.test(c.role||"");

function domainOf(category,genres){
  if(["instrumentalist","chorister","accompanist"].includes(category))return "music";
  if(category==="dancer")return "dance";
  if(category==="actor")return genres.some(g=>DANCE.has(g))&&!genres.some(g=>STAGE.has(g))?"dance":"stage";
  if(genres.some(g=>STAGE.has(g)))return "stage";
  if(genres.some(g=>DANCE.has(g)))return "dance";
  if(genres.some(g=>g==="music"))return "music";
  return "other";
}

const compact=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!==""));

export function buildPeople(cat,rosters,productions=[],ledger={links:[]}){
  const concerts=new Map(cat.concerts.map(c=>[c.id,c])),ens=new Map(cat.ensembles.map(e=>[e.id,e.name]));
  const byProduction=new Map();for(const c of cat.concerts)if(c.production_id){if(!byProduction.has(c.production_id))byProduction.set(c.production_id,[]);byProduction.get(c.production_id).push(c)}
  const cleanTitle=t=>String(t||"").replace(/\s*[—-]\s*\d+회차$/,"").replace(/\s*\(\d+회\)$/,"");
  const nodes=new Map();
  for(const r of rosters){
    const sessions=(r.applies_to_concert_ids||(r.concert_id?[r.concert_id]:[])).map(id=>concerts.get(id)).filter(Boolean);
    const genres=[...new Set(sessions.map(c=>c.genre||"music"))];
    const ensType=cat.ensembles.find(e=>e.id===r.ensemble_id)?.type;
    if(!genres.length&&ensType)genres.push(["theatre","university_theatre","project_cast"].includes(ensType)?"theatre":["dance","ballet"].includes(ensType)?"dance":ensType==="performance"?"performance":"music");
    const dates=sessions.map(c=>c.date).sort();
    for(const x of r.records){
      nodes.set(x.id,{id:x.id,kind:r.concert_id?(r.source?.type==="booklet_membership_snapshot"?"member":"cast"):"member",name:x.name,key:normName(x.name),category:x.category,family:family(x),part:x.part,role:x.role??null,minor:minor(x),
        domain:domainOf(x.category,genres),ensemble_id:r.ensemble_id,ensemble:ens.get(r.ensemble_id)||r.ensemble_id,roster_id:r.id,
        production_id:r.source?.production_id||sessions[0]?.production_id||null,title:sessions.length?cleanTitle(sessions[0].title):r.season,
        date_from:dates[0]||null,date_to:dates.at(-1)||null,year:dates[0]?.slice(0,4)||year(r.season),sessions:sessions.map(c=>({date:c.date,time:c.time||c.performance_time||null,id:c.id})),
        profile:x.profile_note||null,source_label:r.source?.label||null})
    }
  }
  for(const p of productions){
    const sessions=(byProduction.get(p.id)||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
    const genres=[...new Set(sessions.map(c=>c.genre||"music"))],dates=sessions.map(c=>c.date);
    const ensembleIds=[...new Set(sessions.flatMap(c=>c.ensemble_ids))];
    for(const c of p.credits){
      if(c.entity_type!=="person"||authorOnly(c))continue;
      nodes.set(c.id,{id:c.id,kind:c.scope==="organization_roster"?"staff_roster":"credit",name:c.name,key:normName(c.name),category:"credit",family:null,part:c.role,role:c.department||c.section||null,minor:false,
        domain:domainOf("credit",genres),ensemble_id:ensembleIds[0]||null,ensemble:c.organization||ensembleIds.map(id=>ens.get(id)||id).join(", ")||p.organizer||null,roster_id:null,
        production_id:p.id,title:p.title||cleanTitle(sessions[0]?.title),date_from:dates[0]||null,date_to:dates.at(-1)||null,year:dates[0]?.slice(0,4)||null,sessions:[],
        profile:c.profile_note||null,source_label:p.source?.label||null})
    }
  }

  // Union-find with cannot-link (distinct) protection.
  const parent=new Map([...nodes.keys()].map(id=>[id,id]));
  const find=x=>{while(parent.get(x)!==x){parent.set(x,parent.get(parent.get(x)));x=parent.get(x)}return x};
  const members=new Map([...nodes.keys()].map(id=>[id,new Set([id])]));
  const distinct=new Map();
  const edgeBasis=[];
  const identity=buildIdentity(cat,rosters,ledger);
  const explicit=[...identity.edges,...productions.flatMap(p=>p.related_credit_candidates||[])];
  for(const e of explicit)if(e.status==="distinct"&&nodes.has(e.a)&&nodes.has(e.b)){for(const [a,b] of [[e.a,e.b],[e.b,e.a]]){if(!distinct.has(a))distinct.set(a,new Set());distinct.get(a).add(b)}}
  const blocked=(ra,rb)=>{const [small,big]=members.get(ra).size<members.get(rb).size?[ra,rb]:[rb,ra];for(const id of members.get(small))for(const d of distinct.get(id)||[])if(find(d)===big)return true;return false};
  const union=(a,b,basis)=>{
    if(!nodes.has(a)||!nodes.has(b))return false;
    let ra=find(a),rb=find(b);if(ra===rb)return true
    if(blocked(ra,rb))return false;
    if(members.get(ra).size<members.get(rb).size)[ra,rb]=[rb,ra];
    parent.set(rb,ra);for(const id of members.get(rb))members.get(ra).add(id);members.delete(rb);edgeBasis.push({a,b,basis});return true
  };
  const rank={confirmed:3,likely:2,possible:1};
  for(const e of explicit.filter(e=>rank[e.status]).sort((a,b)=>rank[b.status]-rank[a.status])){
    const a=nodes.get(e.a),b=nodes.get(e.b);
    // Child guests stay inside an explicit link only.
    if(a&&b&&(a.minor||b.minor)&&!(e.status==="confirmed"||ledger.links?.some(l=>[l.a,l.b].sort().join("|")===[e.a,e.b].sort().join("|"))))continue;
    union(e.a,e.b,e.status);
  }

  // Loose grouping: same normalized name and same field; instruments keep their family.
  const looseKey=n=>{
    if(n.minor||n.key.length<2)return null;
    if(n.domain==="music"){if(n.category==="instrumentalist")return n.family?n.key+"|music|"+n.family:null;if(n.category==="chorister")return n.key+"|music|choir";if(n.category==="accompanist")return n.key+"|music|반주";return n.key+"|music|staff"}
    return n.key+"|"+n.domain;
  };
  const buckets=new Map();
  for(const n of nodes.values()){const k=looseKey(n);if(!k)continue;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(n)}
  // Same-time appearance in two different productions is treated as a homonym signal.
  const slots=n=>new Set(n.sessions.filter(s=>s.time).map(s=>s.date+" "+s.time));
  const conflictsWith=(ra,rb)=>{
    const sa=new Map();for(const id of members.get(ra)){const n=nodes.get(id);for(const s of slots(n))sa.set(s,n.production_id||n.roster_id)}
    for(const id of members.get(rb)){const n=nodes.get(id);for(const s of slots(n))if(sa.has(s)&&sa.get(s)!==(n.production_id||n.roster_id))return s}
    return null;
  };
  const splitNotes=new Map();
  for(const xs of buckets.values()){
    xs.sort((a,b)=>String(a.date_from||a.year||"9999").localeCompare(String(b.date_from||b.year||"9999"))||a.id.localeCompare(b.id));
    for(let i=1;i<xs.length;i++){
      const ra=find(xs[0].id),rb=find(xs[i].id);if(ra===rb)continue;
      const clash=conflictsWith(ra,rb);
      if(clash){const k=xs[0].key;if(!splitNotes.has(k))splitNotes.set(k,[]);splitNotes.get(k).push(clash);continue}
      union(xs[0].id,xs[i].id,"name");
    }
  }

  // Materialize groups.
  const groups=[];
  const edgesByRoot=new Map();for(const e of edgeBasis){const r=find(e.a);if(!edgesByRoot.has(r))edgesByRoot.set(r,[]);edgesByRoot.get(r).push(e)}
  for(const [root,memberIds] of members){
    const ns=[...memberIds].map(id=>nodes.get(id)).sort((a,b)=>String(a.date_from||(a.year?a.year+"-99":"9999")).localeCompare(String(b.date_from||(b.year?b.year+"-99":"9999")))||a.id.localeCompare(b.id));
    const basis={confirmed:0,likely:0,possible:0,name:0};for(const e of edgesByRoot.get(root)||[])basis[e.basis]++;
    const names=[...new Set(ns.map(n=>n.name))];
    const years=ns.map(n=>n.year).filter(Boolean).sort();
    const flags=[];
    if(years.length&&years.at(-1)-years[0]>=45)flags.push("활동 기간 "+(years.at(-1)-years[0])+"년: 동명이인 가능성 검토");
    const ensembles=[...new Set(ns.map(n=>n.ensemble).filter(Boolean))];
    if(ns.length>1&&basis.name===ns.length-1&&ensembles.length>1)flags.push("이름·분야 일치만으로 여러 단체를 묶음");
    if(splitNotes.has(ns[0].key))flags.push("같은 이름의 동시간 출연이 있어 별도 묶음으로 분리됨");
    const profile={works:[],awards:[],affiliations:[]};
    for(const n of ns)if(n.profile)for(const k of Object.keys(profile))for(const v of n.profile[k]||[]){const s=typeof v==="string"?v:[v.genre,v.title].filter(Boolean).join(" · ");if(s&&!profile[k].includes(s))profile[k].push(s)}
    const ids=ns.map(n=>n.id).sort();
    groups.push({
      id:"pg-"+ids[0],name:names[0],names,
      domains:[...new Set(ns.map(n=>n.domain))],
      categories:[...new Set(ns.map(n=>n.category))],
      ensembles,first_year:years[0]||null,last_year:years.at(-1)||null,
      counts:{entries:ns.length,cast:ns.filter(n=>n.kind==="cast").length,member:ns.filter(n=>n.kind==="member"||n.kind==="staff_roster").length,credit:ns.filter(n=>n.kind==="credit").length,productions:new Set(ns.map(n=>n.production_id||n.roster_id)).size},
      basis,flags,profile,
      entries:ns.map(n=>compact({id:n.id,kind:n.kind,year:n.year,date_from:n.date_from,date_to:n.date_to,title:n.title,ensemble:n.ensemble,ensemble_id:n.ensemble_id,part:n.part,role:n.role,category:n.category,production_id:n.production_id,roster_id:n.roster_id,sessions:n.sessions.length||undefined}))
    });
  }
  groups.sort((a,b)=>b.counts.productions-a.counts.productions||b.counts.entries-a.counts.entries||a.name.localeCompare(b.name,"ko"));
  const homonyms=new Map();for(const g of groups)for(const n of g.names){const k=normName(n);if(!homonyms.has(k))homonyms.set(k,[]);homonyms.get(k).push(g.id)}
  for(const g of groups)g.same_name=[...new Set(g.names.flatMap(n=>homonyms.get(normName(n))))].filter(id=>id!==g.id);
  return {version:1,rule_version:PEOPLE_RULE_VERSION,
    note:"탐색용 인물 묶음. 명시 동일인 장부와 같은 이름·분야 일치로 느슨하게 묶은 파생물이며 정본 person_id, 실제 출연, 동일인 확정이 아니다.",
    counts:{groups:groups.length,multi:groups.filter(g=>g.counts.entries>1).length,nodes:nodes.size},
    groups};
}
