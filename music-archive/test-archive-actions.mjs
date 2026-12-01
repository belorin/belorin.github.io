import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {actionEngine,search} from "./archive-actions.mjs";
import {loadCatalog} from "./catalog-loader.mjs";
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),"archive-action-test-"));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const put=(p,v)=>{const f=join(root,p);mkdirSync(join(f,".."),{recursive:true});writeFileSync(f,JSON.stringify(v))};
 put("catalog.json",{schema_version:1,ensembles:[{id:"e",name:"극단"}],works:[{id:"w",title:"작품"}],persons:[],venues:[],roster_ids:[],concerts:{manifest:"concerts/index.json"},sources:{manifest:"sources/index.json"}});
 put("sources/index.json",{version:1,source_ids:["src-000001"],withdrawn_source_ids:["src-000009"]});
 put("sources/src-000001.json",{id:"src-000001",url:"https://example.org/old",type:null,accessed_on:null});
 put("concerts/index.json",{version:1,production_ids:[],standalone_ids:[],concert_ids:[]});
 return {root,put};
}
const concert=(i)=>({id:"p-"+i,production_id:"p",session_number:i,date:"2026-01-01",title:"작품",ensemble_ids:["e"],work_ids:["w"],source_url:"https://example.org/new"});
test("batch deduplicates source and shared citation; withdrawn ID never reused",async t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 const actions=[{op:"addSource",url:"https://example.org/new",as:"source"},{op:"addConcert",value:concert(1)},{op:"addConcert",value:concert(2)}];
 assert.equal(e.run(actions)[0].id,"src-000010");
 const changes=e.changes();assert.equal(changes.length,4);
 for(const c of changes)put(c.path,JSON.parse(c.after));
 const read=p=>JSON.parse(readFileSync(join(root,p),"utf8"));
 assert.equal(read("concerts/p.json").citations.length,1);
 const restored=await loadCatalog(read("catalog.json"),read,{strict:true});
 assert.equal(restored.concerts.length,2);assert.equal(restored.concerts[1].source_url,"https://example.org/new");
 const repeat=actionEngine(root);repeat.run(actions);assert.equal(repeat.changes().length,0);
 assert.equal((await search(root,"concert","작품",1)).total,2);
 const patch=actionEngine(root);patch.run([{op:"updateConcert",id:"p-1",expectCitation:"cite-001",evidence:{documentation_note:"새 근거"}}]);
 const g=patch.read("concerts/p.json");assert.notEqual(g.concerts[0].citation_id,g.concerts[1].citation_id);assert.equal(g.citations.length,2);
});
test("rejects stale patch, ID collision, path traversal; no disk writes",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:concert(1)}]);
 assert.throws(()=>e.run([{op:"updateConcert",id:"p-1",changes:{title:"new"},expect:{title:"wrong"}}]),/Stale/);
 assert.throws(()=>e.run([{op:"addConcert",value:{...concert(1),title:"different"}}]),/Existing concert differs/);
 assert.throws(()=>e.run([{op:"addRecord",roster_id:"../catalog",value:{}}]),/Invalid ID/);
 assert.deepEqual(JSON.parse(readFileSync(join(root,"concerts/index.json"),"utf8")).concert_ids,[]);
});
test("roster defaults and no automatic identity assignment",async t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:concert(1)},{op:"addRoster",value:{id:"r",ensemble_id:"e",concert_id:"p-1",source:{label:"자료",wiki:null},records:[{id:"r-1",name:"배우",part:"배역",category:"actor"}]}}]);
 for(const c of e.changes())put(c.path,JSON.parse(c.after));
 const found=await search(root,"person","배우");assert.equal(found.total,1);assert.equal(found.matches[0].person_id,null);
 const repeat=actionEngine(root);repeat.run([{op:"addRecord",roster_id:"r",value:{id:"r-1",name:"배우",part:"배역",category:"actor"}}]);assert.equal(repeat.changes().length,0);
});

test("composite performance is replayable and retains explicit roster scope",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 const a={op:"registerPerformance",value:{id:"new",title:"새 작품",source:{url:"https://example.org/show"},shared:{genre:"theatre",ensemble_ids:["e"],work_ids:["w"]},sessions:[{date:"2026-01-01",time:"14:00"},{date:"2026-01-01",time:"19:00"}],rosters:[{id:"new-cast",ensemble_id:"e",concert_id:"new-1",source:{label:"출연표",wiki:null},entries:[["배우","역"]]}],credits:{source:{label:"제작표"},credits:[{id:"new-credit-1",name:"연출자",role:"연출",scope:"production",entity_type:"person",person_id:null}]}}};
 e.run([a]);for(const c of e.changes())put(c.path,JSON.parse(c.after));
 const again=actionEngine(root);again.run([a]);assert.equal(again.changes().length,0);
 assert.equal(again.read("rosters/new-cast.json").records[0].id,"new-cast-001");
 assert.equal(again.read("rosters/new-cast.json").applies_to_concert_ids,undefined);
 assert.equal(again.read("productions/new.json").title,"새 작품");
 const tasks=again.run([{op:"findResearchTasks",kinds:["missing_cast"]}]).at(-1).id;
 assert.deepEqual(tasks.items[0].missing,[{concert_id:"new-2",ensemble_id:"e"}]);
});
test("regional actor proposals compare co-cast names and require explicit review; no overwrite",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 put("identity-links.json",{version:1,links:[]});
 function perf(p,ensemble,people){
  return {op:"registerPerformance",value:{id:p,title:p,source:{url:"https://example.org/"+p},shared:{genre:"theatre",ensemble_ids:[ensemble],work_ids:["w"]},sessions:[{date:"2020-01-01"}],rosters:[{id:p+"-cast",ensemble_id:ensemble,concert_id:p+"-1",source:{label:p,wiki:null,url:"https://example.org/"+p},records:people.map(([name,role],i)=>({id:p+"-r"+i,name,part:"역",category:"actor",role:role??null}))}]}};
 }
 const people=[["가나다"],["공통1"],["공통2"],["어린이","어린이객원"]];
 e.run([{op:"addEnsemble",value:{id:"e2",name:"다른 극단",profile:{region:"광주"}}},{op:"addEnsemble",value:{id:"outside",name:"외지 극단",profile:{region:"서울"}}},perf("p1","e",people),perf("p2","e2",people),perf("p3","outside",people)]);
 const options={roster_ids:["p1-cast"],local_ensemble_ids:["e"],detail:true};
 const suggested=e.run([{op:"suggestIdentityLinks",...options}]).at(-1).id;
 assert.equal(suggested.total,3);
 const compact=e.run([{op:"suggestIdentityLinks",...options,detail:false}]).at(-1).id;
 assert.equal(compact.review_token,suggested.review_token);assert.equal(compact.records.length,6);assert.equal(compact.rosters.length,2);assert.equal(compact.items.length,3);
 assert(suggested.items.every(x=>x.recommended==="likely"&&x.common_cast_names.length===2));
 assert.equal(e.read("identity-links.json").links.length,0);
 assert.throws(()=>e.run([{op:"acceptIdentityLinks",...options,review_token:"bad"}]),/Stale review page/);
 const one=suggested.items[0];
 e.run([{op:"addIdentityLink",value:{a:one.a.id,b:one.b.id,status:"distinct",reason:"별개 확인",evidence:[]}}]);
 assert.throws(()=>e.run([{op:"acceptIdentityLinks",...options,review_token:suggested.review_token}]),/Stale review page/);
 const rest=e.run([{op:"suggestIdentityLinks",...options}]).at(-1).id;
 const approved=e.run([{op:"acceptIdentityLinks",...options,review_token:rest.review_token}]).at(-1).id;
 assert.equal(approved.accepted,2);
 assert.equal(e.read("identity-links.json").links[0].status,"distinct");
 assert.equal(e.read("rosters/p1-cast.json").records[0].person_id,null);
 assert.equal(e.run([{op:"suggestIdentityLinks",...options}]).at(-1).id.total,0);
});
test("research tasks exclude previously researched profile works and registered leads",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 put("reverse-index/index.json",{version:1,batch_ids:["b"]});
 put("reverse-index/b.json",{id:"b",source_roster_ids:["r"],productions:[],unresolved_leads:[{title:"기존 후보",source_url:"https://example.org/old",links:[{record_id:"r1",name:"배우",title:"기존 후보",status:"candidate"}]},{title:"해결 후보",source_url:"https://example.org/old",links:[]}]});
 put("reverse-review.json",{version:1,cases:[{id:"done",refs:["b:lead:1"],status:"registered",remaining:"명부 확인",production_ids:["p"]}]});
 e.run([{op:"addConcert",value:concert(1)},{op:"addRoster",value:{id:"r",ensemble_id:"e",concert_id:"p-1",source:{label:"자료",wiki:null},records:[{id:"r1",name:"배우",part:"역",category:"actor",profile_note:{works:[{title:"기존 후보"},{title:"새 후보"}]}}]}}]);
 const result=e.run([{op:"findResearchTasks",kinds:["reverse_lead","profile_work"]}]).at(-1).id;
 assert.equal(result.total,2);assert.deepEqual(result.items.find(x=>x.kind==="profile_work").works,["새 후보"]);assert.equal(result.items.find(x=>x.kind==="reverse_lead").id,"b:lead:0");
});
