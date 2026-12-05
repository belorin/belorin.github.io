import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {actionEngine,search,classifyActions} from "./archive-actions.mjs";
import {loadCatalog} from "./catalog-loader.mjs";
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),"archive-action-test-"));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const put=(p,v)=>{const f=join(root,p);mkdirSync(join(f,".."),{recursive:true});writeFileSync(f,JSON.stringify(v))};
 put("catalog.json",{schema_version:1,ensembles:[{id:"e",name:"극단"}],works:[{id:"w",title:"작품"}],persons:[],venues:[],roster_ids:[],concerts:{manifest:"concerts/index.json"},sources:{manifest:"sources/index.json"}});
 put("sources/index.json",{version:1,source_ids:["src-000001"],withdrawn_source_ids:["src-000009"]});
 put("sources/src-000001.json",{id:"src-000001",url:"https://example.org/old",type:null,accessed_on:null});
 put("concerts/index.json",{version:1,production_ids:[],standalone_ids:[],concert_ids:[]});
 put("research-outcomes.json",{version:1,attempts:[]});
 put("source-reviews.json",{version:1,reviews:[]});
 put("reverse-index/index.json",{version:1,batch_ids:[]});put("reverse-review.json",{version:1,cases:[]});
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
 assert.equal(again.read("rosters/new-cast.json").records[0].id,"new-cast-001");assert.equal(again.read("rosters/new-cast.json").records[0].printed_mark,null);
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
 const advisory=e.run([{op:"suggestIdentityLinks",...options,response_budget_bytes:256}]).at(-1).id;
 assert.equal(advisory.response_budget.exceeded,true);assert.equal(advisory.review_token,suggested.review_token);assert.deepEqual(advisory.items,suggested.items);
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

test("human and discarded reverse leads retain evidence but leave every normal query",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 put("reverse-index/index.json",{version:1,batch_ids:["b"]});
 put("reverse-index/b.json",{id:"b",source_roster_ids:[],productions:[],unresolved_leads:["보류 문헌","범위 밖","온라인 조사"].map(title=>({title,source_url:"https://example.org/source",links:[]}))});
 put("reverse-review.json",{version:1,cases:[{id:"human",refs:["b:lead:0"],status:"human",human_category:"H2",remaining:"도서관 확인"},{id:"discard",refs:["b:lead:1"],status:"discarded",remaining:"광주 연구 범위 밖"}]});
 for(const include_deferred of [true,false]){
  const result=e.run([{op:"findResearchTasks",kinds:["reverse_lead"],include_deferred}]).at(-1).id;
  assert.equal(result.total,1);assert.equal(result.all_total,1);assert.equal(result.items[0].id,"b:lead:2");
 }
 assert.equal(e.read("reverse-index/b.json").unresolved_leads.length,3);
 put("reverse-review.json",{version:1,cases:[{id:"bad",refs:["b:lead:0"],status:"human",remaining:"누락"}]});
 assert.throws(()=>actionEngine(root).run([{op:"findResearchTasks",kinds:["reverse_lead"]}]),/missing human category/);
});

test("outcome cooldown is scope-specific, expires, and never declares a missing cast resolved",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:{...concert(1),genre:"theatre"}},{op:"addConcert",value:{...concert(2),genre:"theatre"}}]);
 const find=(opts={})=>e.run([{op:"findResearchTasks",kinds:["missing_cast"],as_of:"2026-01-01",...opts}]).at(-1).id;
 const task=find().items[0],attempt={id:"attempt-1",task_key:task.task_key,goal_key:task.goal_key,status:"not_found",checked_on:"2026-01-01",note:"검색했으나 자료 미확보",queries:["작품 배우"]};
 e.run([{op:"recordResearchOutcome",value:attempt},{op:"recordResearchOutcome",value:attempt}]);
 assert.equal(e.read("research-outcomes.json").attempts.length,1);
 assert.equal(find().total,1);assert.equal(find().deferred,1);assert.equal(find().items[0].deferred,true);
 assert.equal(find({include_deferred:false}).total,0);assert.equal(find({include_deferred:false}).all_total,1);
 assert.equal(find({include_deferred:true}).items[0].last_attempt.retry_on,"2026-01-31");
 assert.equal(find({as_of:"2026-01-31"}).total,1);
 assert.equal(find({as_of:"2025-12-31"}).total,1);
 e.run([{op:"recordResearchOutcome",value:{...attempt,id:"attempt-2",status:"found",checked_on:"2026-01-02"}}]);
 assert.equal(find({as_of:"2026-01-02"}).total,1);
 e.run([{op:"recordResearchOutcome",value:{...attempt,id:"attempt-3",status:"needs_user",checked_on:"2026-01-03"}}]);
 assert.equal(find({as_of:"2026-01-04"}).total,1);assert.equal(find({as_of:"2026-01-04"}).items[0].deferred,true);
 assert.equal(find({as_of:"2026-01-04",include_deferred:false}).total,0);
 e.run([{op:"addRoster",value:{id:"r",ensemble_id:"e",concert_id:"p-1",source:{label:"자료",wiki:null},records:[{id:"r-1",name:"배우",part:"역",category:"actor"}]}}]);
 const changed=find({as_of:"2026-01-04"}).items[0];
 assert.notEqual(changed.task_key,task.task_key);assert.equal(changed.goal_key,task.goal_key);
 assert.equal(changed.related_attempt.id,"attempt-3");assert.deepEqual(changed.related_attempt.queries,["작품 배우"]);assert.equal(changed.deferred,false);
 assert.throws(()=>e.run([{op:"recordResearchOutcome",value:{...attempt,id:"bad-goal",goal_key:"goal-profile_work-"+"a".repeat(24)}}]),/matching goal_key/);
 assert.throws(()=>e.run([{op:"recordResearchOutcome",value:{...attempt,id:"bad-date",checked_on:"2026-02-30"}}]),/Invalid outcome status/);
 assert.throws(()=>e.run([{op:"recordResearchOutcome",value:{...attempt,id:"bad-src",source_ids:["src-999999"]}}]),/not active/);
});
test("context is bounded and separates season membership from cast; production candidates preserve identity uncertainty",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:{...concert(1),title:"작품 — 1회차",genre:"theatre"}},{op:"addConcert",value:{...concert(2),title:"작품 — 2회차",genre:"theatre"}},{op:"addRoster",value:{id:"season",ensemble_id:"e",season:"2020년",source:{label:"단원",wiki:null},records:[{id:"s-1",name:"단원",part:"연극",category:"actor",role:"상근"}]}},{op:"addRoster",value:{id:"cast",ensemble_id:"e",concert_id:"p-1",source:{label:"명부",wiki:null},records:[{id:"c-1",name:"배우",part:"역",category:"actor"}]}}]);
 const c=e.run([{op:"getResearchContext",ensemble_id:"e",limit:1}]).at(-1).id;
 assert.equal(c.counts.productions,1);assert.equal(c.counts.schedules,2);assert.equal(c.counts.season_rosters,1);assert.equal(c.counts.cast_rosters,1);
 assert.deepEqual(c.frequent_actor_names,[{name:"배우",productions:1}]);assert.equal(c.season_snapshots[0].records[0][0],"단원");
 const m=e.run([{op:"suggestProductionMatches",title:"작품",ensemble_id:"e",date:"2026-01-01"}]).at(-1).id;
 assert.equal(m.total,1);assert.equal(m.items[0].id,"p");assert.equal(m.items[0].exact_title,true);assert.equal(m.items[0].date_gap_days,0);
});
test("append note is replayable, source registered, shared concert citation not overwritten",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:concert(1)},{op:"addConcert",value:concert(2)},{op:"addRoster",value:{id:"r",ensemble_id:"e",concert_id:"p-1",source:{label:"자료",wiki:null,note:"기존"},records:[{id:"r-1",name:"배우",part:"역",category:"actor",profile_note:{notes:["기존 약력"]}}]}}]);
 const source={url:"https://example.org/additional",type:"news"};
 const actions=[{op:"appendNote",target:"concert",id:"p-1",text:"새 발견",source},{op:"appendNote",target:"roster",id:"r",text:"단원 관측",source},{op:"appendNote",target:"record",roster_id:"r",id:"r-1",text:"추가 약력",source}];
 e.run(actions);e.run(actions);
 const g=e.read("concerts/p.json");assert.equal(g.citations.length,2);assert.notEqual(g.concerts[0].citation_id,g.concerts[1].citation_id);
 assert.equal(e.read("rosters/r.json").source.note,"기존\n\n단원 관측 [src-000011]");
 assert.deepEqual(e.read("rosters/r.json").records[0].profile_note.notes,["기존 약력","추가 약력 [src-000011]"]);
});

test("missing cast task key is stable across global and ensemble queries without hiding a co-producing troupe",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addEnsemble",value:{id:"e2",name:"다른 극단"}},{op:"addConcert",value:{...concert(1),genre:"theatre",ensemble_ids:["e","e2"]}}]);
 const find=(opts={})=>e.run([{op:"findResearchTasks",kinds:["missing_cast"],as_of:"2026-01-01",...opts}]).at(-1).id;
 const global=find(),one=find({ensemble_id:"e"});
 assert.equal(global.total,2);assert.equal(global.items.find(x=>x.ensemble_id==="e").task_key,one.items[0].task_key);
 e.run([{op:"recordResearchOutcome",value:{id:"tried-e",task_key:one.items[0].task_key,status:"not_found",checked_on:"2026-01-01",note:"극단 e 자료 검색"}}]);
 assert.equal(find().total,2);assert.equal(find().items.find(x=>x.ensemble_id==="e").deferred,true);
 assert.equal(find({include_deferred:false}).total,1);assert.equal(find({include_deferred:false}).items[0].ensemble_id,"e2");
 const context=e.run([{op:"getResearchContext",ensemble_id:"e",as_of:"2026-01-01"}]).at(-1).id;
 assert.equal(context.tasks.total,1);assert.equal(context.tasks.items[0].deferred,true);
});
test("ensemble registry actions append observations and number relations",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 const cat=()=>e.read("catalog.json");
 e.run([{op:"addEnsemble",value:{id:"f",name:"극단 둘",type:"theatre"}}]);
 e.run([{op:"updateEnsemble",id:"e",changes:{region:"광주"},expect:{region:null}}]);
 assert.equal(cat().ensembles[0].region,"광주");
 assert.throws(()=>e.run([{op:"updateEnsemble",id:"e",changes:{lifecycle:[]},expect:{lifecycle:null}}]),/Forbidden/);
 const ev={event:"founded",date:"1985",status:"reported",evidence:[{label:"공개 약력"}]};
 e.run([{op:"addEnsembleEvent",ensemble_id:"e",field:"lifecycle",value:ev},{op:"addEnsembleEvent",ensemble_id:"e",field:"lifecycle",value:ev}]);
 assert.equal(cat().ensembles[0].lifecycle.length,1);
 assert.throws(()=>e.run([{op:"addEnsembleEvent",ensemble_id:"e",field:"lifecycle",value:{event:"founded"}}]),/evidence/);
 const rel={type:"possibly_same",a:"e",b:"f",status:"candidate",evidence:[{label:"편람"}]};
 const [r1]=e.run([{op:"addEnsembleRelation",value:rel}]).slice(-1);assert.equal(r1.id,"er-0001");
 assert.equal(e.run([{op:"addEnsembleRelation",value:{...rel,a:"f",b:"e"}}]).at(-1).id,"er-0001");
 assert.throws(()=>e.run([{op:"addEnsembleRelation",value:{...rel,status:"confirmed"}}]),/differs/);
 assert.equal(e.run([{op:"addEnsembleRelation",value:{...rel,type:"split_from"}}]).at(-1).id,"er-0002");
});

test("focused research APIs preserve exact scope, history, pagination and identity uncertainty",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addEnsemble",value:{id:"e2",name:"다른 극단"}},{op:"addConcert",value:{...concert(1),genre:"theatre",date:"1990-01-01",ensemble_ids:["e","e2"]}},{op:"addConcert",value:{...concert(2),genre:"theatre",date:"1990-01-02",ensemble_ids:["e","e2"]}},{op:"addConcert",value:{...concert(1),id:"q-1",production_id:"q",genre:"theatre",date:"2000-01-01"}},{op:"addRoster",value:{id:"r",ensemble_id:"e",concert_id:"p-1",source:{label:"자료",wiki:null},records:[{id:"r-1",name:"배우",part:"역",category:"actor",profile_note:{works:[{title:"새 작품"}]}},{id:"r-2",name:"다른 배우",part:"역",category:"actor",profile_note:{works:[{title:"다른 작품"}]}}]}},{op:"addRoster",value:{id:"s",ensemble_id:"e",concert_id:"q-1",source:{label:"자료",wiki:null},records:[{id:"s-1",name:"배우",part:"역",category:"actor"}]}}]);
 const run=(op,opts={})=>e.run([{op,...opts}]).at(-1).id;
 const base=run("findResearchTasks",{kinds:["missing_cast"],ensemble_id:"e"}).items[0];
 assert.equal(base.id,"p");
 assert.equal(classifyActions([{op:"getPersonContext"},{op:"getProductionContext"},{op:"getResearchTask"},{op:"getResearchGoal"}]),"query");
 const p=run("getProductionContext",{production_id:"p",ensemble_id:"e",sections:["cast","tasks"],limit:1});
 assert.equal(p.counts.schedules,2);assert.equal(p.cast.total,2);assert.equal(p.cast.shown,1);assert.equal(p.tasks.total,1);assert.equal(p.tasks.items[0].task_key,base.task_key);
 assert.equal(p.schedules,undefined);
 const q=run("getResearchTask",{task_key:base.task_key,target_id:"p"});assert.equal(q.task.goal_key,base.goal_key);
 e.run([{op:"recordResearchOutcome",value:{id:"attempt-p",task_key:base.task_key,goal_key:base.goal_key,status:"not_found",checked_on:"2026-01-01",note:"자료 미확보"}}]);
 const goal=run("getResearchGoal",{goal_key:base.goal_key,target_id:"p",as_of:"2026-01-02"});
 assert.equal(goal.current.total,1);assert.equal(goal.attempts.total,1);assert.equal(goal.current.items[0].deferred,true);
 const person=run("getPersonContext",{name:"배우",sections:["appearances","gaps","tasks"],limit:1});
 assert.equal(person.appearances.total,2);assert.equal(person.appearances.shown,1);assert.equal(person.gaps.items[0].unobserved_years,9);assert.equal(person.tasks.total,1);assert.equal(person.tasks.items[0].id,"r-1");
 assert.equal(run("getPersonContext",{name:"배우",from_year:2000}).counts.actor_observations,1);
 assert.equal(run("getPersonContext",{name:"배우"}).registered_people.length,0);
 assert.throws(()=>run("getProductionContext",{production_id:"missing"}),/Unknown production_id/);
 assert.throws(()=>run("getPersonContext",{name:"배우",person_id:"p"}),/exactly one/);
 e.run([{op:"addRoster",value:{id:"r2",ensemble_id:"e",concert_id:"p-2",source:{label:"자료",wiki:null},records:[{id:"r2-1",name:"배우",part:"역",category:"actor"}]}}]);
 assert.equal(run("getResearchTask",{task_key:base.task_key,target_id:"p"}).task,null);
 assert.equal(run("getResearchGoal",{goal_key:base.goal_key,target_id:"p"}).current.total,0);
 assert.equal(run("getResearchGoal",{goal_key:base.goal_key,target_id:"p"}).attempts.total,1);
 assert.equal(run("getProductionContext",{production_id:"p",sections:["tasks"]}).tasks.items[0].ensemble_id,"e2");
});
test("missing date task outcomes accept real missing date keys",t=>{
 const {root}=fixture(t),e=actionEngine(root);
 e.run([{op:"addConcert",value:{...concert(1),date:"1990",genre:"theatre",session_count_unknown:true}}]);
 const task=e.run([{op:"getProductionContext",production_id:"p",sections:["tasks"]}]).at(-1).id.tasks.items.find(x=>x.kind==="missing_date");
 assert.ok(task);
 e.run([{op:"recordResearchOutcome",value:{id:"date-attempt",task_key:task.task_key,goal_key:task.goal_key,status:"not_found",checked_on:"2026-01-01",note:"날짜 미확보"}}]);
 assert.equal(e.run([{op:"getResearchTask",task_key:task.task_key,target_id:"p"}]).at(-1).id.last_attempt.id,"date-attempt");
});

test("direct concert lookup reads only guessed group and falls back for unconventional IDs",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 const values=Array.from({length:50},(_,i)=>({...concert(1),id:"prod-"+i+"-1",production_id:"prod-"+i}));
 values.push({...concert(1),id:"unconventional-id",production_id:"different-group"});
 e.run(values.map(value=>({op:"addConcert",value})));
 for(const x of e.changes())put(x.path,JSON.parse(x.after));
 const metrics={files_read:0,read_calls:0,cache_hits:0,file_bytes:0,expanded_actions:0};
 const direct=actionEngine(root,metrics);
 direct.run([{op:"updateConcert",id:"prod-49-1",changes:{title:"정정"},expect:{title:"작품"}}]);
 assert.equal(metrics.files_read,2); // manifest and exact group
 assert.deepEqual(direct.changes().map(x=>x.path),["concerts/prod-49.json"]);
 const fallback=actionEngine(root);
 fallback.run([{op:"updateConcert",id:"unconventional-id",changes:{title:"정정"},expect:{title:"작품"}}]);
 assert.deepEqual(fallback.changes().map(x=>x.path),["concerts/different-group.json"]);
});

test("source review history deduplicates source references and keeps unresolved leads advisory",t=>{
 const {root,put}=fixture(t),e=actionEngine(root);
 const rev={id:"book-toc",title:"평론집",identifiers:["ISBN:978-8957863930"],checked_on:"2026-12-06",scope:"목차",note:"본문 미확보",sources:[{url:"https://example.org/book"}],leads:[{id:"lead-a",title:"공연 A",status:"open",note:"날짜 미확인"}]};
 const initial=e.run([{op:"recordSourceReview",value:rev},{op:"getSourceContext",identifier:"isbn:9788957863930"},{op:"findResearchLeads"}]);
 assert.equal(initial[1].id.reviews.total,1);
 assert.equal(initial[2].id.total,1);
 assert.deepEqual(initial[1].id.leads.items[0].production_ids,[]);
 e.run([{op:"recordSourceReview",value:rev}]);
 e.run([{op:"addConcert",value:concert(1)},{op:"recordSourceReview",value:{...rev,id:"book-resolution",sources:[{url:"https://example.org/other-edition"}],leads:[{id:"lead-a",title:"공연 A",status:"registered",production_ids:["p"],note:"정본 연결"}]}}]);
 const after=e.run([{op:"getSourceContext",url:"https://example.org/book"},{op:"findResearchLeads"},{op:"findResearchLeads",statuses:["registered"]}]).slice(-3);
 assert.equal(after[0].id.reviews.total,2);
 assert.equal(after[0].id.leads.items[0].status,"registered");
 assert.equal(after[1].id.total,0);
 assert.equal(after[2].id.total,1);
 assert.throws(()=>e.run([{op:"recordSourceReview",value:{...rev,id:"invalid",leads:[{id:"bad",title:"공연",status:"registered",production_ids:["missing"],note:"bad"}]}}]),/Unknown production/);
 for(const c of e.changes())if(c.path!=="source-reviews.json")put(c.path,JSON.parse(c.after));
 // The failed action is confined to this uncommitted test engine, not the canonical data.
});
