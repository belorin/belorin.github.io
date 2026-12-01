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
