import {loadBrowserCatalog} from "../catalog-loader.mjs";
import {buildPeople} from "../people.mjs";
import {buildEnsembleView} from "../ensemble-view.mjs";
const $=id=>document.getElementById(id);
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n};
const link=(href,t)=>{const a=el("a",t);a.href=href;return a};
const base=new URL("../data/",import.meta.url);
const get=async p=>{const r=await fetch(new URL(p,base));if(!r.ok)throw Error(p+" "+r.status);return r.json()};
async function load(){
  const r=await fetch(new URL("ensembles.view.json",base));
  if(r.ok)return r.json();
  if(r.status!==404)throw Error("ensembles.view.json "+r.status);
  // Local checkout: compute the same derived view in the browser.
  const cat=await loadBrowserCatalog(base);
  const [rs,ps,ledger]=await Promise.all([Promise.all(cat.roster_ids.map(id=>get("rosters/"+id+".json"))),Promise.all((cat.production_credit_ids||[]).map(id=>get("productions/"+id+".json"))),get("identity-links.json")]);
  return buildEnsembleView(cat,rs,ps,buildPeople(cat,rs,ps,ledger));
}
const data=await load().catch(e=>{$("status").textContent="불러오기 실패: "+e.message;throw e});
const list=data.ensembles,byId=new Map(list.map(e=>[e.id,e]));
const typeLabels={theatre:"극단",university_theatre:"대학 극회",project_cast:"제작 단위 출연진",music:"음악 단체",orchestra:"관현악단",choir:"합창단",dance:"무용단",ballet:"발레단",performance:"공연 단체",musical:"뮤지컬 단체",jazz_big_band:"재즈 빅밴드",chamber_ensemble:"실내악단"};
const statusLabels={confirmed:"확인",reported:"자료 기재",candidate:"후보"};
const tl=t=>typeLabels[t]||t;
const span=a=>a.first_year?(a.first_year===a.last_year?a.first_year:a.first_year+"–"+a.last_year):"—";
for(const t of [...new Set(list.map(e=>e.type))].sort()){const o=el("option",tl(t));o.value=t;$("type").append(o)}
const theatres=list.filter(e=>["theatre","university_theatre"].includes(e.type));
for(const [label,v] of [["등록 단체",data.counts.ensembles],["극단·대학 극회",theatres.length],["구조화된 단체 정보",data.counts.structured],["단체 간 관계",data.counts.relations]]){const m=el("div",undefined,"metric");m.append(el("strong",v.toLocaleString("ko-KR")),label);$("metrics").append(m)}
const hay=new Map(list.map(e=>[e.id,[e.name,...e.aliases,e.region||"",...e.people.map(p=>p.name),...e.productions.map(p=>p.title)].join(" ").toLowerCase()]));
function render(){
  const q=$("q").value.trim().toLowerCase(),t=$("type").value,min=+$("min").value;
  const hits=list.filter(e=>e.activity.productions>=min&&(!t||e.type===t)&&(!q||hay.get(e.id).includes(q)));
  $("status").textContent=hits.length+"개 단체";
  $("rows").replaceChildren(...hits.map(e=>{
    const tr=el("tr"),td=el("td");td.append(link("#"+e.id,e.name));if(e.relations.length)td.append(" ",el("span","↔","muted"));
    tr.append(td,el("td",tl(e.type)),el("td",e.region||"—"),el("td",e.founded||"—","n"),el("td",span(e.activity),"n"),el("td",String(e.activity.productions),"n"),el("td",e.activity.productions?e.activity.rostered_productions+"/"+e.activity.productions:"—","n"));return tr}));
}
const evidenceText=xs=>(xs||[]).map(x=>x.wiki?"위키 "+x.wiki:x.ensemble?"등록부 소개":x.roster_id?"명부 "+x.roster_id:x.production_id?"제작 "+x.production_id:x.source_id?x.source_id:x.label||"").filter(Boolean).join(", ");
function section(box,title,nodes){if(!nodes.length)return;box.append(el("h3",title));const ul=el("ul");for(const n of nodes){const li=el("li");li.append(...[n].flat());ul.append(li)}box.append(ul)}
function detail(){
  const e=byId.get(decodeURIComponent(location.hash.slice(1)));const box=$("detail");
  if(!e){box.hidden=true;return}
  box.hidden=false;box.replaceChildren();
  box.append(el("h2",e.name));
  box.append(el("p",[tl(e.type),e.region,e.aliases.length?"별칭: "+e.aliases.join(", "):null,"공연 기록 "+span(e.activity),`제작 ${e.activity.productions} · 회차 ${e.activity.concerts} · 출연 명부 확보 ${e.activity.rostered_productions}`].filter(Boolean).join(" · ")));
  if(e.note)box.append(el("p",e.note,"muted"));
  for(const w of e.wiki_ids){const p=el("p");p.append(link("../../#"+w,"위키 문서: "+w));box.append(p)}
  section(box,"연혁",e.lifecycle.map(x=>`${x.date||"시점 미상"} ${x.label}${x.name?" ("+x.name+")":""}${x.note?" — "+x.note:""} [${statusLabels[x.status||"reported"]}; ${evidenceText(x.evidence)}]`));
  section(box,"대표·감독 (등록)",e.leadership.map(x=>`${x.ordinal?x.ordinal+"대 ":""}${x.role} ${x.name} · ${x.from?x.from+"–"+(x.to||""):x.as_of+" 기준"}${x.note?" — "+x.note:""} [${evidenceText(x.evidence)}]`));
  section(box,"기록에서 관측된 대표·감독·운영 직책",e.observed_leadership.map(x=>`${x.first?(x.first===x.last?x.first:x.first+" ~ "+x.last):"시점 미상"} ${x.role} ${x.name} · 기록 ${x.count}건 (${x.via.map(v=>({roster:"명부",credit:"제작 크레딧",career_event:"경력 사건"})[v]).join(", ")})`));
  section(box,"다른 단체와의 관계",e.relations.map(r=>{const a=link("#"+r.other,r.other_name);return [r.label+": ",a,` [${statusLabels[r.status]}]${r.note?" — "+r.note:""}`]}));
  section(box,"상주·운영 공연장",e.venue_links.map(v=>`${v.venue||v.venue_id} · ${{resident:"상주",operated:"운영",base:"활동 거점"}[v.role]}${v.from?" "+v.from+"–"+(v.to||""):""} [${statusLabels[v.status||"reported"]}]${v.note?" — "+v.note:""}`));
  const years=Object.keys(e.activity.by_year);
  if(years.length>1){
    box.append(el("h3","연도별 제작 수"));
    const from=+years[0],to=+years.at(-1),max=Math.max(...Object.values(e.activity.by_year)),bars=el("div",undefined,"bars");
    for(let y=from;y<=to;y++){const n=e.activity.by_year[y]||0,s=el("span");s.style.height=(n?Math.max(6,n/max*100):1)+"%";s.title=y+": "+n;bars.append(s)}
    const axis=el("div",undefined,"axis");axis.append(el("span",String(from)),el("span",String(to)));box.append(bars,axis);
  }
  if(e.productions.length){
    box.append(el("h3","제작 목록"));
    const t=el("table"),body=el("tbody");t.append(body);
    for(const p of [...e.productions].reverse()){
      const tr=el("tr");const when=p.date_from+(p.date_to!==p.date_from?"–"+p.date_to.slice(5):"");
      const partners=el("td");p.partners.forEach((id,i)=>{if(i)partners.append(", ");partners.append(link("#"+id,byId.get(id)?.name||id))});
      tr.append(el("td",when,"n"),el("td",p.title),el("td",p.sessions+"회"+(p.rostered?" · 명부":"")+(p.credits?" · 크레딧 "+p.credits:""),"muted"),partners);body.append(tr);
    }
    const wrap=el("div",undefined,"table");wrap.append(t);box.append(wrap);
  }
  if(e.people.length){
    box.append(el("h3",`자주 함께한 사람 (인물 묶음 ${e.people_total}개 중 상위)`));
    const p=el("p");e.people.forEach((x,i)=>{if(i)p.append(" · ");p.append(link("../people/#"+x.id,x.name),` ${x.entries}`)});box.append(p);
  }
  section(box,"공동 출연·제작 단체",e.partners.map(x=>[link("#"+x.id,x.name),` ${x.concerts}회`]));
  section(box,"자주 쓴 공연장",e.venues.map(x=>`${x.name} ${x.concerts}회`));
  section(box,"소속 명부 스냅샷",e.rosters.map(r=>`${r.season} · ${r.records}명 · ${r.label||""}`));
  if(e.profile){const d=el("details");d.append(el("summary","단체 소개 원문 전사"));const pre=el("pre",JSON.stringify(e.profile,null,1));pre.style.whiteSpace="pre-wrap";d.append(pre);box.append(d)}
  box.scrollIntoView({block:"start"});
}
for(const id of ["q","type","min"])$(id).addEventListener("input",render);
addEventListener("hashchange",detail);
render();detail();
