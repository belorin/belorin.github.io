import {loadBrowserCatalog} from "../catalog-loader.mjs";
import {buildPeople,basisLabels,domainLabels} from "../people.mjs";
const $=id=>document.getElementById(id);
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n};
const base=new URL("../data/",import.meta.url);
const get=async p=>{const r=await fetch(new URL(p,base));if(!r.ok)throw Error(p+" "+r.status);return r.json()};
async function load(){
  const r=await fetch(new URL("people.view.json",base));
  if(r.ok)return r.json();
  if(r.status!==404)throw Error("people.view.json "+r.status);
  // Local checkout: compute the same derived groups in the browser.
  const cat=await loadBrowserCatalog(base);
  const [rs,ps,ledger]=await Promise.all([Promise.all(cat.roster_ids.map(id=>get("rosters/"+id+".json"))),Promise.all((cat.production_credit_ids||[]).map(id=>get("productions/"+id+".json"))),get("identity-links.json")]);
  return buildPeople(cat,rs,ps,ledger);
}
const data=await load().catch(e=>{$("status").textContent="불러오기 실패: "+e.message;throw e});
const groups=data.groups,byId=new Map(groups.map(g=>[g.id,g]));
const kindLabels={cast:"출연",member:"단원·소속 명부",staff_roster:"기관 명부",credit:"제작 크레딧"};
const years=g=>g.first_year?(g.first_year===g.last_year?g.first_year:g.first_year+"–"+g.last_year):"연도 미상";
const basisText=g=>Object.entries(g.basis).filter(([,v])=>v).map(([k,v])=>basisLabels[k]+" "+v).join(" · ")||"단독 기록";
for(const [label,v] of [["인물 묶음",data.counts.groups],["2건 이상 묶음",data.counts.multi],["묶인 기록",data.counts.nodes]]){const m=el("div",undefined,"metric");m.append(el("strong",v.toLocaleString("ko-KR")),label);$("metrics").append(m)}
const hay=new Map(groups.map(g=>[g.id,[...g.names,...g.ensembles,...g.entries.map(e=>e.title||"")].join(" ").toLowerCase()]));
function render(){
  const q=$("q").value.trim().toLowerCase(),d=$("domain").value,min=+$("min").value;
  const hits=groups.filter(g=>g.counts.entries>=min&&(!d||g.domains.includes(d))&&(!q||hay.get(g.id).includes(q)));
  $("status").textContent=hits.length.toLocaleString("ko-KR")+"개 묶음";
  $("rows").replaceChildren(...hits.slice(0,200).map(g=>{
    const tr=el("tr"),a=el("a",g.names.join(" / "));a.href="#"+g.id;
    const name=el("td");name.append(a);if(g.flags.length)name.append(" ",el("span","⚠","flag"));
    const ens=g.ensembles.slice(0,3).join(", ")+(g.ensembles.length>3?" 외 "+(g.ensembles.length-3):"");
    tr.append(name,el("td",g.domains.map(x=>domainLabels[x]).join(", ")),el("td",years(g),"n"),el("td",String(g.counts.productions),"n"),el("td",ens),el("td",basisText(g),"muted"));return tr}));
  $("more").textContent=hits.length>200?"상위 200개만 표시합니다. 검색으로 좁혀 보세요.":"";
}
function detail(){
  const g=byId.get(decodeURIComponent(location.hash.slice(1)));const box=$("detail");
  if(!g){box.hidden=true;return}
  box.hidden=false;box.replaceChildren();
  box.append(el("h2",g.names.join(" / ")));
  box.append(el("p",[g.domains.map(x=>domainLabels[x]).join(", "),years(g),g.counts.productions+"개 제작·명부",`출연 ${g.counts.cast} · 소속 ${g.counts.member} · 크레딧 ${g.counts.credit}`].join(" · ")));
  const basis=el("p","묶음 근거: "+basisText(g)+". 이름·분야 일치는 탐색용 가정입니다.");box.append(basis);
  for(const f of g.flags)box.append(el("p","⚠ "+f,"flag"));
  if(g.same_name.length){const p=el("p","같은 이름의 다른 묶음: ");g.same_name.forEach((id,i)=>{const o=byId.get(id);const a=el("a",o.names[0]+" ("+o.domains.map(x=>domainLabels[x]).join(", ")+", "+years(o)+")");a.href="#"+id;if(i)p.append(" · ");p.append(a)});box.append(p)}
  const t=el("table"),body=el("tbody");t.append(body);
  let last=null;
  for(const e of g.entries){
    const y=e.year||"연도 미상",yearCell=el("td",y!==last?y:"","year n");last=y;
    const when=e.date_from?(e.date_to&&e.date_to!==e.date_from?e.date_from.slice(5)+"–"+e.date_to.slice(5):e.date_from.slice(5)):"";
    const src=el("td",undefined,"muted");const a=el("a",kindLabels[e.kind]||e.kind);a.href=e.roster_id?"../data/rosters/"+e.roster_id+".json":"../data/productions/"+e.production_id+".json";src.append(a);
    const tr=el("tr");const roleCell=el("td",[e.part,e.role].filter(Boolean).join(" · "));
    if(e.ensemble){roleCell.append(" — ");if(e.ensemble_id){const a=el("a",e.ensemble);a.href="../ensembles/#"+e.ensemble_id;roleCell.append(a)}else roleCell.append(e.ensemble)}
    tr.append(yearCell,el("td",when,"n"),el("td",e.title||""),roleCell,src);body.append(tr);
  }
  const wrap=el("div",undefined,"table");wrap.append(t);box.append(wrap);
  const pr=g.profile;
  if(pr.works.length||pr.awards.length||pr.affiliations.length){
    box.append(el("h3","프로그램북 약력에 적힌 내용"),el("p","약력의 작품은 공연 일시·단체 확인 전이므로 연보에 넣지 않았습니다."));
    for(const [k,label] of [["works","작품"],["awards","수상"],["affiliations","소속"]])if(pr[k].length){const p=el("p");p.append(el("b",label+": "),pr[k].join(", "));box.append(p)}
  }
  box.scrollIntoView({block:"start"});
}
for(const id of ["q","domain","min"])$(id).addEventListener("input",render);
addEventListener("hashchange",detail);
render();detail();
