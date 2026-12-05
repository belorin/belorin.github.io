// Exercise the documented short entries path against the real archive in a temporary dry-run.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync,existsSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {executeBatch,actionEngine} from "./archive-actions.mjs";
const root=dirname(fileURLToPath(import.meta.url));
test("staged compact performance passes full JSON validation without SQLite export without writing canonical data",async()=>{
 const c=JSON.parse(readFileSync(join(root,"data/catalog.json"),"utf8"));
 const id="archive-action-integration-fixture";
 const out=await executeBatch(root,[{op:"registerPerformance",value:{id,title:"검증 전용 가상 공연",source:{url:"https://example.invalid/archive-action-fixture"},shared:{genre:"theatre",ensemble_ids:[c.ensembles[0].id],work_ids:[c.works[0].id],venue:null,venue_ids:[],conductor:null,soloists:null,performance_status:"historical_schedule_unverified"},sessions:[{date:"2026-01-01"}],rosters:[{id:id+"-cast",ensemble_id:c.ensembles[0].id,concert_id:id+"-1",source:{label:"검증용",wiki:null},entries:[["가상 배우","역"]]}]}}],false);
 assert.equal(out.ok,true);assert.equal(out.mode,"dry-run");assert.equal(out.metrics.phase_ms.export,undefined);assert(Number.isInteger(out.metrics.phase_ms.validate));assert.equal(existsSync(join(root,"data/concerts",id+".json")),false);
});

test("research context and candidate reads on the canonical archive stay read-only",()=>{
 const e=actionEngine(join(root,"data"));
 const results=e.run([{op:"getResearchContext",ensemble_id:"theatre-tobagi",limit:5},{op:"suggestProductionMatches",title:"금희의 오월",ensemble_id:"theatre-tobagi",date:"2022-05-20",limit:5}]);
 assert(results[0].id.counts.season_rosters>0);assert(results[0].id.counts.cast_rosters>0);
 assert(results[1].id.items.some(x=>x.id==="2022-tobagi-kumhi"));assert.equal(e.changes().length,0);
});

test("fast read batch equals staged validation and emits measured bytes",async()=>{
 const actions=[{op:"getResearchContext",ensemble_id:"theatre-tobagi",limit:3,as_of:"2026-12-01"},{op:"suggestProductionMatches",title:"금희의 오월",limit:3}];
 const fast=await executeBatch(root,actions,false);
 const slow=await executeBatch(root,actions,false,{forceStagedQuery:true});
 assert.deepEqual(fast.results,slow.results);
 assert.equal(fast.metrics.kind,"query");
 assert.equal(fast.metrics.phase_ms.export,undefined);
 assert.equal(slow.metrics.phase_ms.export,undefined);
 assert(Number.isInteger(slow.metrics.phase_ms.validate));
 assert.equal(fast.metrics.changed_files,0);
 assert.equal(fast.metrics.model_tokens,null);
 assert(fast.metrics.files_read>0&&fast.metrics.result_bytes>0&&fast.metrics.context_hits>0);
 assert.equal(fast.metrics.read_calls,fast.metrics.files_read+fast.metrics.cache_hits);
 await assert.rejects(executeBatch(root,[{op:"unknown"}]),/Unknown action/);
});

test("P1 shared context and bounded sections preserve query results",async()=>{
 const common={op:"getResearchContext",ensemble_id:"theatre-tobagi",limit:3,as_of:"2026-12-01"};
 const full=await executeBatch(root,[common],false);
 const multi=await executeBatch(root,[common,{...common,sections:[],response_budget_bytes:2048},{op:"suggestProductionMatches",title:"금희의 오월",limit:3}],false);
 assert.deepEqual(multi.results[0],full.results[0]);
 assert.equal(multi.metrics.context_builds,1);assert.equal(multi.metrics.context_hits,2);
 const partial=multi.results[1].id;
 assert.deepEqual(partial.counts,full.results[0].id.counts);
 assert(!Object.hasOwn(partial,"tasks")&&!Object.hasOwn(partial,"recent_productions"));
 const advisory=await executeBatch(root,[{...common,response_budget_bytes:256}],false);
 const {response_budget,...unchanged}=advisory.results[0].id;
 assert.equal(response_budget.exceeded,true);assert.equal(response_budget.requested_bytes,256);
 assert.deepEqual(unchanged,full.results[0].id);
 await assert.rejects(executeBatch(root,[{...common,response_budget_bytes:256,strict_response_budget:true}],false),/Response budget exceeded/);
});
test("P1 derived context is invalidated across writes",()=>{
 const e=actionEngine(join(root,"data")),cat=e.read("catalog.json"),ens=cat.ensembles[0],work=cat.works[0];
 const op={op:"suggestProductionMatches",title:"최적화검증용가상공연",limit:3};
 const out=e.run([op,{op:"addConcert",value:{id:"p1-context-fixture",title:op.title,date:"2026-01-01",ensemble_ids:[ens.id],work_ids:[work.id]}},op]);
 assert.equal(out[0].id.total,0);assert.equal(out[2].id.items[0].id,"p1-context-fixture");
});

import {dateBounds,dateGapDays,definitelyAfter} from "./archive-dates.mjs";
test("partial historical dates retain precision and validate through JSON",async()=>{
 const c=JSON.parse(readFileSync(join(root,"data/catalog.json"),"utf8"));
 const id="archive-partial-date-fixture";
 const value={id,title:"검증용 부분 날짜 공연",source:{url:"https://example.invalid/partial-date-fixture"},shared:{genre:"theatre",ensemble_ids:[c.ensembles[0].id],work_ids:[c.works[0].id],venue:null,venue_ids:[],session_count_unknown:true},sessions:[{date:"1994"},{date:"1995-02"}]};
 const out=await executeBatch(root,[{op:"registerPerformance",value}],false);assert.equal(out.ok,true);assert.equal(existsSync(join(root,"data/concerts",id+".json")),false);
 const e=actionEngine(join(root,"data"));e.run([{op:"registerPerformance",value}]);
 const m=e.run([{op:"suggestProductionMatches",title:value.title,date:"1994-07-21"}]).at(-1).id.items.find(x=>x.id===id);assert.equal(m.date_gap_days,0);assert.equal(m.date_overlap_only,true);
 const tasks=e.run([{op:"findResearchTasks",kinds:["missing_date"],from_year:1994,to_year:1995,ensemble_id:c.ensembles[0].id,limit:100}]).at(-1).id;assert(tasks.items.some(x=>x.id===id&&x.missing_count===2));
 assert.deepEqual(dateBounds("2000-02"),{precision:"month",start:"2000-02-01",end:"2000-02-29"});assert.equal(dateBounds("1900-02-29"),null);assert.equal(dateBounds("1994-13"),null);assert.equal(dateGapDays("1994","1995-01-01"),1);assert.equal(definitelyAfter("1994-12","1994"),false);assert.equal(definitelyAfter("1995","1994"),true);
});
