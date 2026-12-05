import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readData} from "./catalog-fs.mjs";
const base=process.argv[2];if(!base)throw Error("Baseline SHA required");
const full=process.argv.includes("--full");
// Compare against the working tree (including index changes); no rename detection so deletions remain visible.
const changed=new Set(execFileSync("git",["diff","--no-renames","--name-only","-z",base,"--","music-archive/data/concerts/"],{encoding:"utf8",maxBuffer:32*1024*1024}).split("\0").filter(Boolean));
const old=p=>JSON.parse(execFileSync("git",["show",base+":music-archive/data/"+p],{encoding:"utf8",maxBuffer:16*1024*1024}));
if(Array.isArray(old("catalog.json").concerts)){console.log("Pre-v0.8 baseline; migration checked separately");process.exit(0)}
const beforeSources=old("sources/index.json"),afterSources=readData("sources/index.json");
const beforeConcerts=old("concerts/index.json"),afterConcerts=readData("concerts/index.json");
const prefix=(a,b,label)=>assert.deepEqual(b.slice(0,a.length),a,"IDs must append only: "+label);
// Rights-related withdrawals retire IDs permanently without retaining restricted URLs.
const withdrawn=afterSources.withdrawn_source_ids||[],oldWithdrawn=beforeSources.withdrawn_source_ids||[];
prefix(oldWithdrawn,withdrawn,"withdrawn_source_ids");
assert.equal(new Set(withdrawn).size,withdrawn.length,"duplicate withdrawn source ID");
assert(withdrawn.every(id=>oldWithdrawn.includes(id)||beforeSources.source_ids.includes(id)),"withdrawal must refer to existing source");
assert(withdrawn.every(id=>!afterSources.source_ids.includes(id)),"withdrawn source ID reused");
prefix(beforeSources.source_ids.filter(id=>!withdrawn.includes(id)),afterSources.source_ids,"source_ids");
for(const k of ["production_ids","standalone_ids","concert_ids"])prefix(beforeConcerts[k],afterConcerts[k],k);
let checked=0,total=0;
for(const [ids,dir] of [[beforeConcerts.production_ids,"concerts/"],[beforeConcerts.standalone_ids,"concerts/standalone/"]]){
  for(const id of ids){const p=dir+id+".json";total++;if(!full&&!changed.has("music-archive/data/"+p))continue;prefix(old(p).citations.map(c=>c.id),readData(p).citations.map(c=>c.id),p+" citations");checked++}
}
console.log(`Stable manifest and existing citation ID prefixes verified: ${checked}/${total} existing files checked (${full?"full":"changed only"})`);
