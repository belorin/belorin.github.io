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
