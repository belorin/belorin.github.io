import {validArchiveDate,dateBounds} from "./archive-dates.mjs";
import {buildReverseReview} from "./reverse-review.mjs";
import {validateResearchOutcomes} from "./research-actions.mjs";
import {validateSourceReviews} from "./source-reviews.mjs";
import {loadFileCatalog} from "./catalog-fs.mjs";
import {loadReverseCatalog} from "./reverse-loader.mjs";
import {readdirSync} from "node:fs";
import {validateVenues} from "./venues.mjs";
import {buildIdentity} from "./identity.mjs";
import {validateReverse} from "./reverse-index.mjs";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
function validate(cat,rs){const assert=(x,m)=>{if(!x)throw Error(m)};const unique=(a,m)=>assert(new Set(a).size===a.length,m);assert(cat.schema_version===1,"schema");for(let k of ["ensembles","concerts","works","persons"])unique(cat[k].map(x=>x.id),k+" IDs");unique(cat.roster_ids,"roster IDs");assert(rs.length===cat.roster_ids.length,"roster count");unique(rs.map(x=>x.id),"loaded roster IDs");unique(rs.flatMap(x=>x.records.map(y=>y.id)),"record IDs");for(let e of cat.concerts){assert(validArchiveDate(e.date),"concert date "+e.id);if(dateBounds(e.date).precision!=="day"){assert(e.time===undefined,"partial concert date cannot have time "+e.id);assert(e.session_count_unknown===true,"partial concert date requires unknown session count "+e.id);}if(e.time!==undefined)assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time),"performance time");if(e.production_id!==undefined)assert(Number.isInteger(e.session_number)&&e.session_number>0,"session number");assert(e.ensemble_ids.every(id=>cat.ensembles.some(x=>x.id===id)),"concert ensemble");assert(e.work_ids.every(id=>cat.works.some(x=>x.id===id)),"concert work")}for(let x of rs){assert(cat.roster_ids.includes(x.id),"roster index");assert(cat.ensembles.some(e=>e.id===x.ensemble_id),"roster ensemble");assert(Boolean(x.season)!==Boolean(x.concert_id),"season or concert");if(x.concert_id)assert(cat.concerts.some(e=>e.id===x.concert_id&&e.ensemble_ids.includes(x.ensemble_id)),"roster concert");if(x.applies_to_concert_ids){assert(x.concert_id&&x.applies_to_concert_ids.includes(x.concert_id),"shared roster anchor");unique(x.applies_to_concert_ids,"shared sessions");assert(x.applies_to_concert_ids.every(id=>cat.concerts.some(e=>e.id===id&&e.ensemble_ids.includes(x.ensemble_id)&&e.production_id===cat.concerts.find(c=>c.id===x.concert_id).production_id)),"shared roster sessions")}assert(["pending","user_reviewed","source_reviewed"].includes(x.transcription_review),"review");assert(x.source.label&&(x.source.wiki===null||typeof x.source.wiki==="string"),"source");for(let y of x.records){assert(y.name&&y.part&&y.id,"record fields");assert(["instrumentalist","chorister","staff","leadership","accompanist","dancer","actor","stage_crew"].includes(y.category),"category");assert(["unverified","confirmed","absent"].includes(y.attendance),"attendance");assert(y.person_id===null||cat.persons.some(p=>p.id===y.person_id),"person ref")}}return {rosters:rs.length,records:rs.reduce((s,x)=>s+x.records.length,0),concerts:cat.concerts.length,ensembles:cat.ensembles.length}}
const rawCatalog=read("./data/catalog.json");
const cat=await loadReverseCatalog(await loadFileCatalog(),p=>read("./data/"+p));
if(rawCatalog.profile_reverse_index?.manifest){
  const actual=readdirSync(new URL("./data/reverse-index/",import.meta.url)).filter(p=>p.endsWith(".json")).sort();
  const expected=["index.json",...cat.profile_reverse_index.batches.map(b=>b.id+".json")].sort();
  if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("Unindexed or missing reverse batch files");
}
console.log("Reverse split catalog loaded:",cat.profile_reverse_index?.batches.length||0);
const sm=read("./data/sources/index.json"),cm=read("./data/concerts/index.json");
import {validateWorkCitations} from "./source-reviews.mjs";
const workRefs=new Set(),workSources=new Set(sm.source_ids);
for(const id of sm.source_ids)validateWorkCitations(read("./data/sources/"+id+".json"),workRefs,workSources);
console.log("Source work citations validated:",workRefs.size);
console.log("Research outcomes validated:",validateResearchOutcomes(read("./data/research-outcomes.json"),sm.source_ids));
console.log("Source reviews validated:",validateSourceReviews(read("./data/source-reviews.json"),sm.source_ids,[...cm.production_ids,...cm.standalone_ids,...(cm.merged_productions??[]).map(m=>m.from)]));
console.log("Canonical catalog:",{sources:sm.source_ids.length,productions:cm.production_ids.length,merged_productions:(cm.merged_productions??[]).length,standalone:cm.standalone_ids.length,citations:[...cm.production_ids.map(id=>"concerts/"+id+".json"),...cm.standalone_ids.map(id=>"concerts/standalone/"+id+".json")].reduce((n,p)=>n+read("./data/"+p).citations.length,0),works:cat.works.length,persons:cat.persons.length});
console.log("Venue registry validated:",validateVenues(cat));
const rs=cat.roster_ids.map(id=>read("./data/rosters/"+id+".json"));
console.log("Music archive validated:",validate(cat,rs));

function validateProductionCredits(cat,ps){const ids=cat.production_credit_ids||[];const assert=(x,m)=>{if(!x)throw Error(m)};assert(new Set(ids).size===ids.length&&ps.length===ids.length,"production credit index");const seen=new Set();for(const p of ps){assert(ids.includes(p.id)&&cat.concerts.some(c=>c.production_id===p.id),"production reference");assert(["pending","user_reviewed","source_reviewed"].includes(p.transcription_review),"production review");assert(p.source?.label,"production source");for(const c of p.credits){assert(c.id&&c.name&&c.role&&!seen.has(c.id),"credit fields");seen.add(c.id);assert(["production","organization_roster"].includes(c.scope),"credit scope");assert(["person","vendor","ensemble"].includes(c.entity_type),"credit entity type");assert(c.scope!=="organization_roster"||c.organization,"organization roster reference");assert(c.entity_type!=="ensemble"||cat.ensembles.some(e=>e.id===c.ensemble_id),"credit ensemble");assert(c.person_id===null||cat.persons.some(x=>x.id===c.person_id),"credit person")}}return seen.size}
const ps=(cat.production_credit_ids||[]).map(id=>read("./data/productions/"+id+".json"));
console.log("Production credits validated:",validateProductionCredits(cat,ps));

const identityOverrides=read("./data/identity-links.json");
const identity=buildIdentity(cat,rs,identityOverrides);
const identityKeys=new Set();for(const l of identityOverrides.links){if(!identity.byId.has(l.a)||!identity.byId.has(l.b)||l.a===l.b||!["possible","likely","confirmed","distinct"].includes(l.status)||!l.reason||!Array.isArray(l.evidence)||(l.status==="confirmed"&&!l.evidence.length))throw Error("Invalid identity link");const k=[l.a,l.b].sort().join("|");if(identityKeys.has(k))throw Error("Duplicate identity link");identityKeys.add(k)}
console.log("Identity candidates:",identity.edges.length,"network:",identity.network());

console.log("Profile reverse index validated:",validateReverse(cat,rs));

console.log("Reverse review validated:",buildReverseReview(cat,read("./data/reverse-review.json")).counts);

import {validateEnsembles} from "./ensembles.mjs";
import {existsSync} from "node:fs";
// Staged action runs copy only the archive; the wiki manifest check runs in the full checkout.
const wikiManifest=new URL("../wiki/manifest.json",import.meta.url);
const wikiIds=existsSync(wikiManifest)?new Set(JSON.parse(readFileSync(wikiManifest,"utf8")).documents.map(d=>d.id)):null;
console.log("Ensemble registry validated:",validateEnsembles(cat,{sourceIds:new Set(sm.source_ids),wikiIds,rosterIds:new Set(cat.roster_ids),productionIds:new Set([...cm.production_ids,...(cm.merged_productions??[]).map(m=>m.from),...(cat.production_credit_ids||[])])}));
