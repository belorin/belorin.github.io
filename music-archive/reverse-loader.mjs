// The compact catalog points to an independent, ordered evidence ledger.
export async function loadReverseCatalog(cat, readJson) {
  const pointer=cat.profile_reverse_index;
  if(!pointer || Array.isArray(pointer.batches)) return cat; // legacy snapshots
  if(pointer.manifest!=="reverse-index/index.json") throw Error("Invalid reverse manifest path");
  const manifest=await readJson(pointer.manifest);
  const ids=manifest.batch_ids;
  if(manifest.version!==1 || !Array.isArray(ids) || ids.some(id=>typeof id!=="string"||!(/^[a-zA-Z0-9_-]+$/).test(id)||id==="index") || new Set(ids).size!==ids.length) throw Error("Invalid reverse batch manifest");
  const batches=await Promise.all(ids.map(async id=>{
    const batch=await readJson("reverse-index/"+id+".json");
    if(batch.id!==id) throw Error("Reverse batch ID mismatch: "+id);
    return batch;
  }));
  return {...cat,profile_reverse_index:{version:manifest.version,method:manifest.method,batches}};
}
