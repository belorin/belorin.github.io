import assert from "node:assert/strict";
import {validateReverse,reverseEntries} from "./reverse-index.mjs";
const cat={concerts:[{id:"new",date:"2026-11-01",production_id:"new-p"},{id:"old",date:"2023-04-01",production_id:"old-p"}],profile_reverse_index:{version:1,batches:[{id:"b",source_roster_ids:["src"],productions:[{production_id:"old-p",title:"작품",schedule_source:"https://example.org",roster_id:"target",links:[{record_id:"a",name:"배우",title:"작품",status:"matching_cast",target_record_id:"b"}]}]}]}};
const rosters=[{id:"src",concert_id:"new",records:[{id:"a",name:"배우",profile_note:{works:[{title:"작품"}]}}]},{id:"target",concert_id:"old",records:[{id:"b",name:"배우"}]}];
assert.equal(validateReverse(cat,rosters).links,1);
assert.equal(reverseEntries(cat)[0].kind,"production");
const bad=structuredClone(cat);
bad.profile_reverse_index.batches[0].productions[0].links[0].target_record_id="a";
assert.throws(()=>validateReverse(bad,rosters),/cast target/);
const typo=structuredClone(cat);
typo.profile_reverse_index.batches[0].productions[0].links[0].title="오류";
assert.throws(()=>validateReverse(typo,rosters),/transcription mismatch/);
const future=structuredClone(cat);future.concerts[1].date="2027-01-01";
assert.throws(()=>validateReverse(future,rosters),/future production/);
console.log("reverse-index tests passed");

// Split manifest loading: preserve order and reject mismatched/missing IDs.
const {loadReverseCatalog}=await import("./reverse-loader.mjs");
const pointer={...cat,profile_reverse_index:{manifest:"reverse-index/index.json"}};
const docs={"reverse-index/index.json":{version:1,method:"test",batch_ids:["b"]},"reverse-index/b.json":cat.profile_reverse_index.batches[0]};
const read=async p=>{if(!(p in docs))throw Error("missing "+p);return docs[p]};
const loaded=await loadReverseCatalog(pointer,read);
assert.deepEqual(loaded.profile_reverse_index.batches,cat.profile_reverse_index.batches);
assert.deepEqual(reverseEntries(loaded),reverseEntries(cat));
assert.equal(validateReverse(loaded,rosters).links,1);
await assert.rejects(()=>loadReverseCatalog(pointer,async p=>p.endsWith("index.json")?docs[p]:{id:"wrong"}),/ID mismatch/);
