import {venueConcerts,venueCoverage} from "../venues.mjs";
const $=id=>document.getElementById(id), el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const link=(url,label)=>{const a=el("a",label);a.href=url;return a};
const response=await fetch("../data/catalog.json");if(!response.ok)throw Error("catalog "+response.status);
const c=await response.json(),map=new Map(c.venues.map(v=>[v.id,v]));
const format=x=>[x.date,x.time,x.title,x.venue||"장소 미확인"].filter(Boolean).join(" · ");
function item(x){const li=el("li",format(x));const u=x.venue_source?.url||x.source_url;if(u)li.append(" ",link(u,"출처"));return li}
function render(){
  const q=$("q").value.trim().toLowerCase(),g=$("genre").value,match=x=>!g||(x.genre||"music")===g;
  const coverage=venueCoverage(c);$("status").textContent=coverage.venues+"개 장소 객체 · "+coverage.linked+"/"+c.concerts.length+"개 일정 연결 · 미기재 "+coverage.missing+" · 미연결 "+coverage.unresolved;
  $("rows").replaceChildren();$("missing").replaceChildren();
  for(const v of c.venues){
    const parents=[];let p=map.get(v.parent_id);while(p){parents.push(p.name,...p.aliases);p=map.get(p.parent_id)}
    if(![v.name,v.address,...v.aliases,...parents,...v.name_history.map(h=>h.name)].join(" ").toLowerCase().includes(q))continue;
    const cs=venueConcerts(c,v.id).filter(match);if(g&&!cs.length)continue;
    const d=el("details");d.open=!!q;d.append(el("summary",v.name+" · "+cs.length+"개 일정"));
    if(v.parent_id)d.append(el("p","상위 시설: "+map.get(v.parent_id).name));
    d.append(el("p",[v.address&&"주소 "+v.address,v.opened_on&&"개관 "+v.opened_on,v.closed_on&&"폐관 "+v.closed_on,v.seat_capacity&&"객석 "+v.seat_capacity+"석"].filter(Boolean).join(" · ")||"시설 세부 정보 미확인"));
    if(v.aliases.length)d.append(el("p","기존 표기: "+v.aliases.join(" / ")));
    if(v.note)d.append(el("p",v.note));
    for(const h of v.name_history){const p=el("p",h.name+" ("+(h.from||"시작 미확인")+" ~ "+(h.to||"종료 미확인/현재")+") ");if(h.source_url)p.append(link(h.source_url,"출처"));d.append(p)}
    for(const s of v.sources){const p=el("p");p.append(link(s.url,s.label));d.append(p)}
    const ul=el("ul");for(const x of cs.sort((a,b)=>a.date.localeCompare(b.date)))ul.append(item(x));d.append(ul);$("rows").append(d);
  }
  const missing=c.concerts.filter(x=>!x.venue_ids?.length&&match(x));const ul=el("ul");for(const x of missing)ul.append(item(x));$("missing").append(missing.length?ul:el("p","현재 해당 일정 없음"));
}
$("q").addEventListener("input",render);$("genre").addEventListener("change",render);render();
