// Derived lookup only. JSON canonical files remain authoritative.
// The index is usable only for the exact clean Git data tree and matching schema.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {dirname,join} from "node:path";
export const INDEX_VERSION=1;
export const normName=x=>typeof x==="string"?x.normalize("NFC").trim().replace(/\s+/g," "):"";
export const titleKey=x=>normName(x).normalize("NFKC").toLowerCase().replace(/\s*[—–-]\s*\d+\s*회차\s*$/u,"").replace(/[\s\p{P}\p{S}]/gu,"");
const map=()=>Object.create(null);
function add(o,k,v){if(typeof k!=="string"||!k)return;const a=o[k]??(o[k]=[]);if(a.at(-1)!==v&&!a.includes(v))a.push(v)}
export function dataTree(archiveRoot){
  try{
    const cwd=dirname(archiveRoot),git=(...args)=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trim();
    if(git("status","--porcelain","--untracked-files=all","--","music-archive/data"))return null;
    const sha=git("rev-parse","HEAD:music-archive/data");
    return /^[a-f0-9]{40,64}$/.test(sha)?sha:null;
  }catch{return null}
}
export function buildQueryIndex(cat,rosters,credits,tree){
  const concertGroup=map(),groups=map(),workTitles=new Map(cat.works.map(w=>[w.id,w.title]));
  for(const c of cat.concerts){
    const id=c.production_id||c.id;
    concertGroup[c.id]=id;
    const g=groups[id]??(groups[id]={id,path:"concerts/"+(c.production_id?"":"standalone/")+id+".json",concert_ids:[],titles:[]});
    g.concert_ids.push(c.id);
    for(const t of [c.title,...c.work_ids.map(id=>workTitles.get(id))].map(titleKey).filter(Boolean))if(!g.titles.includes(t))g.titles.push(t);
  }
  const roster={concert:map(),name:map(),person:map(),record:map()},credit={name:map(),person:map(),record:map()};
  for(const r of rosters){
    for(const cid of new Set([r.concert_id,...(r.applies_to_concert_ids||[])]))add(roster.concert,cid,r.id);
    for(const x of r.records){add(roster.name,normName(x.name),r.id);add(roster.person,x.person_id,r.id);add(roster.record,x.id,r.id)}
  }
  for(const p of credits)for(const x of p.credits)if(x.entity_type==="person"){add(credit.name,normName(x.name),p.id);add(credit.person,x.person_id,p.id);add(credit.record,x.id,p.id)}
  return {version:INDEX_VERSION,data_tree:tree,concert_group:concertGroup,groups:Object.values(groups),roster,credit};
}
export const lookup=(map,key)=>typeof key==="string"&&Object.hasOwn(map,key)?map[key]:undefined;
export function indexedIds(index,kind,o,canonicalIds){
  if(!index)return canonicalIds;
  const key=o.name!==undefined?"name":o.person_id!==undefined?"person":"record";
  const value=key==="name"?normName(o.name):key==="person"?o.person_id:o.record_id;
  const ids=new Set(lookup(index[kind][key],value)||[]);
  // Preserve canonical manifest order and never allow a derived path outside it.
  return canonicalIds.filter(id=>ids.has(id));
}
export function indexedRosters(index,concertIds,canonicalIds){
  if(!index)return canonicalIds;
  const ids=new Set(concertIds.flatMap(cid=>lookup(index.roster.concert,cid)||[]));
  return canonicalIds.filter(id=>ids.has(id));
}
function usable(x,tree){
  const object=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
  const listMap=o=>object(o)&&Object.values(o).every(a=>Array.isArray(a)&&a.every(v=>typeof v==="string"));
  return tree&&x?.version===INDEX_VERSION&&x.data_tree===tree&&object(x.concert_group)&&Object.values(x.concert_group).every(v=>typeof v==="string")&&Array.isArray(x.groups)&&x.groups.every(g=>typeof g.id==="string"&&typeof g.path==="string"&&Array.isArray(g.titles)&&g.titles.every(v=>typeof v==="string")&&Array.isArray(g.concert_ids)&&g.concert_ids.every(v=>typeof v==="string"))&&["concert","name","person","record"].every(k=>listMap(x.roster?.[k]))&&["name","person","record"].every(k=>listMap(x.credit?.[k]));
}
export async function loadQueryIndex(archiveRoot,{file=process.env.ARCHIVE_QUERY_INDEX_FILE,remote=process.env.ARCHIVE_QUERY_INDEX_REMOTE==="1"}={}){
  if(!file&&!remote)return null;
  const tree=dataTree(archiveRoot);if(!tree)return null;
  try{
    const x=file?JSON.parse(readFileSync(file,"utf8")):await (async()=>{
      const r=await fetch("https://belorin.github.io/music-archive/data/query-index.json",{signal:AbortSignal.timeout(2500),redirect:"error"});
      if(!r.ok)throw Error("Index HTTP "+r.status);
      return r.json();
    })();
    return usable(x,tree)?x:null;
  }catch{return null}
}
