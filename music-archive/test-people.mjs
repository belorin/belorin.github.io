import assert from "node:assert/strict";
import {buildPeople} from "./people.mjs";
import {loadFileCatalog,readData} from "./catalog-fs.mjs";
const rec=(id,name,part,category="actor",role=null)=>({id,name,part,category,role});
const cat={ensembles:[{id:"a",name:"극단 A"},{id:"b",name:"극단 B"},{id:"o",name:"관현악단"}],concerts:[
 {id:"c1",date:"2001-05-01",time:"19:00",title:"가",genre:"theatre",ensemble_ids:["a"]},
 {id:"c2",date:"2010-05-01",time:"19:00",title:"나",genre:"theatre",ensemble_ids:["b"]},
 {id:"c3",date:"2010-05-01",time:"19:00",title:"다",genre:"theatre",ensemble_ids:["a"]},
 {id:"c4",date:"2012-01-01",title:"라",genre:"music",ensemble_ids:["o"]},
 {id:"c5",date:"2013-01-01",title:"마",genre:"theatre",production_id:"p5",ensemble_ids:["a"]}]};
const ros=(id,ens,cid,records)=>({id,ensemble_id:ens,concert_id:cid,source:{},records});
const rs=[ros("r1","a","c1",[rec("1","홍길동","갑"),rec("5","김아이","아이","actor","어린이객원"),rec("10","이순신","정")]),ros("r2","b","c2",[rec("2","홍 길동","을"),rec("6","김아이","아이","actor","어린이객원"),rec("9","이순신","무")]),
 ros("r3","a","c3",[rec("3","홍길동","병")]),ros("r4","o","c4",[rec("7","박연주","첼로","instrumentalist"),rec("8","박연주","플루트","instrumentalist")])];
const ps=[{id:"p5",title:"마",credits:[{id:"k1",name:"홍길동",role:"연출",entity_type:"person",scope:"production"},{id:"k2",name:"셰익스피어",role:"원작",entity_type:"person",scope:"production"}]}];
let out=buildPeople(cat,rs,ps,{links:[]});
const group=id=>out.groups.find(g=>g.entries.some(e=>e.id===id));
// Same name across troupes is grouped loosely, and credits join the same person.
assert.equal(group("9").id,group("10").id);assert.equal(group("1").id,group("3").id);assert.equal(group("1").id,group("k1").id);
// Same-time appearance in another production stays separate.
assert.notEqual(group("2").id,group("3").id);assert.ok(group("1").flags.some(f=>f.includes("동시간")));
// Child guests and different instruments are never grouped by name.
assert.notEqual(group("5").id,group("6").id);assert.notEqual(group("7").id,group("8").id);
assert.equal(group("k2"),undefined);
// A distinct judgement blocks the loose grouping.
out=buildPeople(cat,rs,ps,{links:[{a:"9",b:"10",status:"distinct",reason:"테스트",evidence:[]}]});
assert.notEqual(group("9").id,group("10").id);

// Real data invariants.
const real=await loadFileCatalog();
const rrs=real.roster_ids.map(id=>readData("rosters/"+id+".json")),rps=(real.production_credit_ids||[]).map(id=>readData("productions/"+id+".json")),ledger=readData("identity-links.json");
const p=buildPeople(real,rrs,rps,ledger);
const seen=new Map();for(const g of p.groups)for(const e of g.entries){assert(!seen.has(e.id),"entry in two groups "+e.id);seen.set(e.id,g.id)}
assert.equal(seen.size,rrs.reduce((n,r)=>n+r.records.length,0)+rps.reduce((n,r)=>n+r.credits.filter(c=>c.entity_type==="person"&&!/^원작(자)?$/.test(c.role||"")).length,0));
for(const l of ledger.links)if(l.status==="distinct")assert.notEqual(seen.get(l.a),seen.get(l.b),"distinct pair grouped");
for(const g of p.groups)assert.equal(Object.values(g.basis).reduce((a,b)=>a+b,0),g.entries.length-1,"spanning basis "+g.id);
console.log("people tests passed",p.counts);

/* Temporary read-only photo transcription audit; not intended for main. */
{
const norm=s=>(s??"").normalize("NFC").toLowerCase().replace(/[\s.,·?!()\-]/g,"");
const names=new Map(real.ensembles.map(e=>[e.id,norm(e.name)]));
const wmap=new Map(real.works.map(w=>[w.id,w]));
const isBook=c=>c.id.startsWith("book-gjjn");
const rows=real.concerts.filter(c=>c.genre==="theatre"||isBook(c));
const groups=new Map();
for(const c of rows){for(const e of c.ensemble_ids??[]){for(const t of new Set([norm(c.title),...(c.work_ids??[]).map(id=>norm(wmap.get(id)?.title))].filter(Boolean))){const key=names.get(e)+"|"+t;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c);}}}
const pairs=new Map();
function interval(s){if(!/^\d{4}(-\d{2})?(-\d{2})?$/.test(s??""))return null;const a=s.split("-").map(Number),[y,m=1,d=1]=a;return [Date.UTC(y,m-1,d),a.length===1?Date.UTC(y+1,0,1)-86400000:a.length===2?Date.UTC(y,m,1)-86400000:Date.UTC(y,m-1,d)];}
for(const g of groups.values()){for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const a=g[i],b=g[j];if(a.id===b.id||(!isBook(a)&&!isBook(b))||(a.production_id&&a.production_id===b.production_id))continue;const x=interval(a.date),y=interval(b.date);if(!x||!y)continue;const gap=Math.max(0,x[0]-y[1],y[0]-x[1])/86400000;if(gap>31)continue;const key=[a.id,b.id].sort().join("|");pairs.set(key,{a:a.id,b:b.id,title:a.title,other:b.title,da:a.date,db:b.date,ensemble:(a.ensemble_ids??[]).join(","),gap,score:(gap===0?4:0)+(a.date===b.date?3:0)+(a.date.length===10&&b.date.length===10?2:0)+(a.title===b.title?1:0)});}}
const sorted=[...pairs.values()].sort((a,b)=>b.score-a.score||a.gap-b.gap||a.a.localeCompare(b.a));
const missingNames=[];
for(const x of rps.filter(x=>x.id?.startsWith("book-gjjn"))){for(const c of x.credits??[]){if(!c.name||/[?？�]/.test(c.name))missingNames.push([x.id,c.role,c.name]);}}
const refs=new Map();
for(const c of rows)for(const w of c.work_ids??[]){if(!refs.has(w))refs.set(w,new Set());refs.get(w).add(c.production_id??c.id);}
const wg=new Map();
for(const w of real.works){const key=norm(w.title)+"|"+norm(w.author);if(!wg.has(key))wg.set(key,[]);wg.get(key).push(w);}
const duplicates=[...wg.values()].filter(g=>g.length>1&&g.some(w=>w.id.startsWith("book-gjjn"))).map(g=>g.map(w=>[w.id,w.title,w.author,[...(refs.get(w.id)??[])].slice(0,12)]));
console.log("GJJN_AUDIT_SUMMARY "+JSON.stringify({theatre:rows.length,book:rows.filter(isBook).length,pairs:sorted.length,overlap:sorted.filter(x=>x.gap===0).length,exactDate:sorted.filter(x=>x.da===x.db).length,workGroups:duplicates.length,uncertainNames:missingNames.length}));
for(const x of sorted.slice(0,100))console.log("GJJN_PAIR "+JSON.stringify(x));
for(const x of duplicates)console.log("GJJN_WORK "+JSON.stringify(x));
for(const x of missingNames.slice(0,30))console.log("GJJN_NAME "+JSON.stringify(x));
}
