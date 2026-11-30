import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readData} from "./catalog-fs.mjs";
const base=process.argv[2];if(!base)throw Error("Baseline SHA required");
const old=p=>JSON.parse(execFileSync("git",["show",base+":music-archive/data/"+p],{encoding:"utf8",maxBuffer:16*1024*1024}));
if(Array.isArray(old("catalog.json").concerts)){console.log("Pre-v0.8 baseline; migration checked separately");process.exit(0)}
const beforeSources=old("sources/index.json"),afterSources=readData("sources/index.json");
const beforeConcerts=old("concerts/index.json"),afterConcerts=readData("concerts/index.json");
const prefix=(a,b,label)=>assert.deepEqual(b.slice(0,a.length),a,"IDs must append only: "+label);
prefix(beforeSources.source_ids,afterSources.source_ids,"source_ids");
for(const k of ["production_ids","standalone_ids","concert_ids"])prefix(beforeConcerts[k],afterConcerts[k],k);
for(const [ids,dir] of [[beforeConcerts.production_ids,"concerts/"],[beforeConcerts.standalone_ids,"concerts/standalone/"]]){
  for(const id of ids){const p=dir+id+".json";prefix(old(p).citations.map(c=>c.id),readData(p).citations.map(c=>c.id),p+" citations")}
}
console.log("Stable manifest and existing citation ID prefixes verified");
