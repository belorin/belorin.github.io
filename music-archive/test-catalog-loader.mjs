import assert from "node:assert/strict";
import {loadCatalog} from "./catalog-loader.mjs";
const raw={schema_version:1,concerts:{manifest:"concerts/index.json"},sources:{manifest:"sources/index.json"}};
const docs={"sources/index.json":{version:1,source_ids:["src-1"]},"sources/src-1.json":{id:"src-1",url:"https://example.org/a"},"concerts/index.json":{version:1,production_ids:["p"],standalone_ids:["s"],concert_ids:["b","s","a"]},"concerts/p.json":{id:"p",kind:"production",citations:[{id:"c-1",evidence:{source_url:{kind:"url",source_id:"src-1"},venue_source:{kind:"object",source_id:"src-1",fields:{note:null}},documentation_note:{kind:"literal",value:null}}}],concerts:[{id:"a",production_id:"p",citation_id:"c-1"},{id:"b",production_id:"p"}]},"concerts/standalone/s.json":{id:"s",kind:"standalone",citations:[],concerts:[{id:"s"}]}};
const read=p=>{if(!(p in docs))throw Error("missing "+p);return docs[p]};
const c=await loadCatalog(raw,read,{strict:true});
assert.deepEqual(c.concerts,[{id:"b",production_id:"p"},{id:"s"},{id:"a",production_id:"p",source_url:"https://example.org/a",venue_source:{note:null,url:"https://example.org/a"},documentation_note:null}]);
assert(!Object.hasOwn(c.concerts[0],"source_url"));assert(!Object.hasOwn(c.concerts[1],"production_id"));
await assert.rejects(()=>loadCatalog({...raw,concerts:[]},read,{strict:true}),/embedded concerts/);
for(const [mutate,pattern] of [[d=>d["concerts/p.json"].concerts[1].citation_id="unknown",/citation reference/],[d=>d["concerts/p.json"].concerts[1].source_url="x",/inline evidence/],[d=>d["sources/index.json"].source_ids.push("src-1"),/source IDs/],[d=>d["concerts/index.json"].concert_ids.pop(),/order mismatch/],[d=>d["concerts/p.json"].citations[0].evidence.source_url.source_id="missing",/source ref/]]){
  const bad=structuredClone(docs);mutate(bad);await assert.rejects(()=>loadCatalog(raw,p=>bad[p]),pattern)
}
console.log("Catalog loader tests passed");

const merged=structuredClone(docs);
merged["concerts/index.json"].merged_productions=[{from:"old-p",to:"p",concerts:[{from:"old-a",to:"a"}],merged_on:"2026-12-20",reason:"same performance",archived_credit:false}];
merged["concerts/old-p.json"]={id:"old-p",kind:"production",citations:[],concerts:[{id:"old-a",production_id:"old-p"}]};
const mergedRead=()=>loadCatalog(raw,p=>merged[p],{strict:true});
const resolved=await mergedRead();
assert.equal(resolved.concerts.length,3);
assert.equal(resolved.production_aliases["old-p"],"p");
assert.equal(resolved.concert_aliases["old-a"],"a");
merged["concerts/index.json"].merged_productions[0].concerts[0].to="s";
await assert.rejects(mergedRead,/merged production archive mismatch/);
console.log("Merged production count and archive validation passed");
