import {loadReverseCatalog} from "./reverse-loader.mjs";
import {buildReverseReview} from "./reverse-review.mjs";
// Only deployment output, never an editable canonical file.
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {buildQueryIndex,dataTree} from "./query-index.mjs";
import {loadFileCatalog,readData} from "./catalog-fs.mjs";
import {buildPeople} from "./people.mjs";
import {buildEnsembleView} from "./ensemble-view.mjs";
const out=process.argv[2];if(!out)throw Error("Usage: node music-archive/build-catalog-view.mjs OUTPUT_DIR");
const target=resolve(out);if(target===resolve("music-archive/data"))throw Error("Refuse to write derived data into canonical directory");
mkdirSync(target,{recursive:true});
const write=(name,value)=>writeFileSync(resolve(target,name),JSON.stringify(value)+"\n","utf8");
const cat=await loadFileCatalog();
write("catalog.view.json",cat);
const ens=new Map(cat.ensembles.map(e=>[e.id,e.name]));
const works=new Map(cat.works.map(w=>[w.id,w.title]));
const path=c=>c.production_id?"concerts/"+c.production_id+".json":"concerts/standalone/"+c.id+".json";
const byId=new Map(cat.concerts.map(c=>[c.id,c]));
const byProd=new Map();for(const c of cat.concerts){const p=path(c);if(!byProd.has(p))byProd.set(p,{path:p,concert_ids:[],titles:[],years:[],ensembles:[],works:[],names:[]});const e=byProd.get(p);e.concert_ids.push(c.id);e.titles.push(c.title);e.years.push(c.date.slice(0,4));e.ensembles.push(...c.ensemble_ids.map(id=>ens.get(id)));e.works.push(...c.work_ids.map(id=>works.get(id)))}
const viewRosters=cat.roster_ids.map(id=>readData("rosters/"+id+".json")),viewProductions=(cat.production_credit_ids||[]).map(id=>readData("productions/"+id+".json"));
const people=new Map();
function add(name,ref){if(!name)return;if(!people.has(name))people.set(name,new Set());people.get(name).add(ref)}
for(const r of viewRosters){const id=r.id;for(const x of r.records){add(x.name,"rosters/"+id+".json");for(const cid of r.applies_to_concert_ids||[r.concert_id]){const c=byId.get(cid);if(c){byProd.get(path(c)).names.push(x.name);add(x.name,path(c))}}}}
for(const r of viewProductions){const id=r.id;for(const x of r.credits){if(x.entity_type==="person"){add(x.name,"productions/"+id+".json");const p="concerts/"+id+".json";if(byProd.has(p)){byProd.get(p).names.push(x.name);add(x.name,p)}}}}
const unique=x=>[...new Set(x.filter(Boolean))];
write("search-index.json",{version:1,productions:[...byProd.values()].map(e=>Object.fromEntries(Object.entries(e).map(([k,v])=>[k,Array.isArray(v)?unique(v):v]))),names:Object.fromEntries([...people].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,[...v]]))});
const sm=readData("sources/index.json");write("source-lookup.json",Object.fromEntries(sm.source_ids.map(id=>[readData("sources/"+id+".json").url,id])));
console.log("Generated archive view/search:",cat.concerts.length,"concerts;",byProd.size,"groups;",people.size,"names;",sm.source_ids.length,"sources");

const review=buildReverseReview(await loadReverseCatalog(cat,readData),readData("reverse-review.json"));
write("reverse-review.view.json",review);
console.log("Reverse review:",JSON.stringify(review.counts));
console.log("Repeated production groups:",JSON.stringify(review.productions.filter(g=>g.refs.length>1).map(g=>({id:g.production_id,refs:g.refs.length,observations:g.observation_refs.length}))));

const tree=dataTree(dirname(fileURLToPath(import.meta.url)));
if(tree)write("query-index.json",buildQueryIndex(cat,viewRosters,viewProductions,tree));
const peopleView=buildPeople(cat,viewRosters,viewProductions,readData("identity-links.json"));
write("people.view.json",peopleView);
console.log("Exploratory people groups:",JSON.stringify(peopleView.counts));
const ensembleView=buildEnsembleView(cat,viewRosters,viewProductions,peopleView);
write("ensembles.view.json",ensembleView);
console.log("Ensemble chronology:",JSON.stringify(ensembleView.counts));
