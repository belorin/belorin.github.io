import assert from "node:assert/strict";
import {validateEnsembles,relationsOf} from "./ensembles.mjs";
import {buildEnsembleView} from "./ensemble-view.mjs";
import {buildPeople} from "./people.mjs";
import {loadFileCatalog,readData} from "./catalog-fs.mjs";
const base=()=>({ensembles:[{id:"a",name:"극단 가",type:"theatre",profile:{source:"x"}},{id:"b",name:"극단 나",type:"theatre"},{id:"c",name:"극단 다",type:"theatre"}],venues:[{id:"v"}],concerts:[],ensemble_relations:[]});
const ev=[{ensemble:"a"}];
let c=base();c.ensembles[0].lifecycle=[{event:"founded",date:"1985",evidence:ev}];c.ensembles[0].leadership=[{name:"홍길동",role:"대표",as_of:"2018",evidence:ev}];
c.ensemble_relations=[{id:"er-0001",type:"split_from",a:"b",b:"a",status:"reported",evidence:ev}];
assert.deepEqual(validateEnsembles(c),{ensembles:3,structured:1,relations:1});
assert.equal(relationsOf(c,"a")[0].label,"분화해 나간 단체");assert.equal(relationsOf(c,"b")[0].label,"분화");
const bad=(f,re)=>{const x=base();f(x);assert.throws(()=>validateEnsembles(x),re)};
bad(x=>x.ensembles[0].lifecycle=[{event:"founded",date:"85",evidence:ev}],/date/);
bad(x=>x.ensembles[0].lifecycle=[{event:"founded",date:"1985",evidence:[]}],/evidence/);
bad(x=>x.ensembles[0].lifecycle=[{event:"founded",date:"1985",evidence:[{ensemble:"b"}]}],/without profile/);
bad(x=>x.ensembles[0].leadership=[{name:"갑",role:"대표",evidence:ev}],/from or as_of/);
bad(x=>x.ensembles[0].venue_links=[{venue_id:"nope",role:"resident",evidence:ev}],/venue ref/);
bad(x=>x.ensemble_relations=[{id:"er-0001",type:"split_from",a:"a",b:"zz",status:"reported",evidence:ev}],/endpoints/);
bad(x=>x.ensemble_relations=[{id:"er-0001",type:"possibly_same",a:"a",b:"b",status:"candidate",evidence:ev},{id:"er-0002",type:"distinct_from",a:"b",b:"a",status:"reported",evidence:ev}],/contradictory/);
bad(x=>x.ensemble_relations=[{id:"er-0001",type:"part_of",a:"a",b:"b",status:"reported",evidence:ev},{id:"er-0002",type:"part_of",a:"b",b:"a",status:"reported",evidence:ev}],/cycle/);
// Real data: view covers every ensemble and stays consistent with concert links.
const cat=await loadFileCatalog();
const rs=cat.roster_ids.map(id=>readData("rosters/"+id+".json")),ps=(cat.production_credit_ids||[]).map(id=>readData("productions/"+id+".json"));
const v=buildEnsembleView(cat,rs,ps,buildPeople(cat,rs,ps,readData("identity-links.json")));
assert.equal(v.ensembles.length,cat.ensembles.length);
for(const e of v.ensembles){
  assert.equal(e.activity.concerts,cat.concerts.filter(c=>c.ensemble_ids.includes(e.id)).length,e.id);
  assert.equal(e.productions.reduce((n,p)=>n+p.sessions,0),e.activity.concerts,e.id);
  assert(e.activity.rostered_productions<=e.activity.productions,e.id);
}
console.log("ensemble tests passed",v.counts);
