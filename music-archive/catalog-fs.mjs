import {readFileSync,readdirSync} from "node:fs";
import {loadCatalog} from "./catalog-loader.mjs";
export const dataRoot=new URL("./data/",import.meta.url);
export const readData=p=>JSON.parse(readFileSync(new URL(p,dataRoot),"utf8"));
export async function loadFileCatalog({strict=true}={}){
  const raw=readData("catalog.json");
  const cat=await loadCatalog(raw,readData,{strict});
  if(!Array.isArray(raw.concerts)){
    const sm=readData("sources/index.json"),cm=readData("concerts/index.json");
    const check=(dir,ids,extra=[])=>{
      const actual=readdirSync(new URL(dir+"/",dataRoot),{withFileTypes:true}).map(e=>e.name).sort();
      const expected=[...ids.map(id=>id+".json"),...extra].sort();
      if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("Unindexed or missing files: "+dir)
    };
    check("sources",sm.source_ids,["index.json"]);
    check("concerts",[...cm.production_ids,...(cm.merged_productions??[]).map(m=>m.from)],["index.json","standalone"]);
    check("concerts/standalone",cm.standalone_ids)
  }
  return cat
}
