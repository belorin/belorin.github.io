import {loadBrowserCatalog} from "../catalog-loader.mjs";
import {loadReverseCatalog} from "../reverse-loader.mjs";
import {reverseEntries,reverseLabels} from "../reverse-index.mjs";
const $=id=>document.getElementById(id);
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const source=(url,label)=>{const a=el("a",label);try{const u=new URL(url,location.href);if(["https:","http:"].includes(u.protocol))a.href=u.href}catch{}return a};
const cat=await loadReverseCatalog(await loadBrowserCatalog(new URL("../data/",import.meta.url)),async path=>{
  const r=await fetch("../data/"+path);if(!r.ok)throw Error(path+" "+r.status);return r.json();
}).catch(err=>{ $("status").textContent="역추적 장부 로드 실패: "+err.message;throw err; });
const ens=new Map(cat.ensembles.map(x=>[x.id,x.name]));
const entries=reverseEntries(cat);
const grouped=new Map();
for(const c of cat.concerts.filter(c=>["theatre","musical"].includes(c.genre))){
  const id=c.production_id||c.id;
  if(!grouped.has(id))grouped.set(id,[]);
  grouped.get(id).push(c);
}
const groups=[...grouped].map(([id,cs])=>({id,cs:cs.sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||""))),entries:entries.filter(e=>e.kind==="production"&&e.production_id===id)})).sort((a,b)=>b.cs[0].date.localeCompare(a.cs[0].date));
const leads=entries.filter(e=>e.kind==="lead");
for(const t of [groups.length+"개 제작",groups.reduce((n,g)=>n+g.cs.length,0)+"개 일정 기록",leads.length+"개 기간 조사 후보",entries.reduce((n,e)=>n+e.links.length,0)+"개 역추적 연결"]){$("summary").append(el("span",t))}
const match=(hay,q)=>hay.toLowerCase().includes(q);
function appendEvidence(parent,e,links){
  const line=el("p",e.note||"");parent.append(line);
  const u=e.schedule_source||e.source_url;
  if(u)line.append(" ",source(u,"일정 출처"));
  if(e.cast_source)line.append(" · ",source(e.cast_source,"명부 출처"));
  if(e.roster_id)line.append(" · ",source("../data/rosters/"+e.roster_id+".json","명부 JSON"));
  const ul=el("ul");for(const l of links){const li=el("li",l.name+" · "+l.title+" — "+reverseLabels[l.status]);if(l.source_url)li.append(" ",source(l.source_url,"근거"));li.append(el("small"," · "+l.record_id));ul.append(li)}parent.append(ul);
}
function render(){
  const q=$("query").value.trim().toLowerCase(), mode=$("mode").value;
  $("productions").replaceChildren();$("leads").replaceChildren();
  let n=0,m=0;
  for(const g of groups){
    const c=g.cs[0],title=c.title.replace(/ — \d+회차$/,"");
    const names=g.cs.flatMap(x=>x.ensemble_ids.map(id=>ens.get(id))).join(" ");
    const all=g.entries.flatMap(e=>e.links);
    const hay=[title,names,...all.map(l=>l.name+" "+l.title)].join(" ");
    if(!match(hay,q)||mode&&!all.some(l=>l.status===mode))continue;
    const d=el("details");d.open=!!q;
    d.append(el("summary",c.date+" · "+title+" · "+[...new Set(c.ensemble_ids.map(id=>ens.get(id)))].join(" / ")));
    const ul=el("ul");
    for(const s of g.cs){const li=el("li",s.date+" "+(s.time||"시각 미확인")+" · "+(s.venue||"장소 미확인")+(s.session_count_unknown?" · 전체 회차 수 미확인":""));if(s.source_url)li.append(" ",source(s.source_url,"출처"));ul.append(li)}d.append(ul);
    for(const e of g.entries){const ll=e.links.filter(l=>!mode||l.status===mode);if(ll.length||!mode)appendEvidence(d,e,ll)}
    $("productions").append(d);n++;
  }
  for(const e of leads){if(!match([e.title,...e.links.map(l=>l.name+" "+l.title)].join(" "),q)||mode&&!e.links.some(l=>l.status===mode))continue;
    const d=el("details");d.open=!!q;d.append(el("summary",[e.start_date,e.end_date,e.title].filter(Boolean).join(" · ")));appendEvidence(d,e,e.links.filter(l=>!mode||l.status===mode));$("leads").append(d);m++}
  $("status").textContent=n+"개 제작 및 "+m+"개 기간 후보 표시. 검색은 작품명과 역추적 장부의 이름을 대상으로 하며 전체 출연 명부 검색은 통합 아카이브에서 제공합니다.";
}
$("query").addEventListener("input",render);$("mode").addEventListener("change",render);render();
