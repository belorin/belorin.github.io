import {validArchiveDate,definitelyAfter} from "./archive-dates.mjs";
// A read-only projection of the evidence ledger. Never creates appearances or person IDs.
export function reverseEntries(cat) {
  const result=[];
  for(const b of cat.profile_reverse_index?.batches||[]){
    for(const [kind,items] of [["production",b.productions||[]],["lead",b.unresolved_leads||[]]])
      for(const [i,p] of items.entries()) result.push({...p,id:b.id+":"+kind+":"+i,batch_id:b.id,kind});
  }
  return result;
}
export function validateReverse(cat,rosters) {
  const ledger=cat.profile_reverse_index;
  if(!ledger)return {batches:0,entries:0,links:0};
  const assert=(ok,msg)=>{if(!ok)throw Error("Reverse index: "+msg)};
  assert(ledger.version===1&&Array.isArray(ledger.batches),"version/batches");
  const rosterMap=new Map(rosters.map(r=>[r.id,r]));
  const recordMap=new Map(rosters.flatMap(r=>r.records.map(x=>[x.id,{r,x}])));
  const concerts=new Map(cat.concerts.map(c=>[c.id,c]));
  const productions=new Map();
  for(const c of cat.concerts)if(c.production_id){if(!productions.has(c.production_id))productions.set(c.production_id,[]);productions.get(c.production_id).push(c);}
  const batches=new Map();
  for(const b of ledger.batches){
    assert(typeof b.id==="string"&&!batches.has(b.id),"duplicate/empty batch ID");
    assert(Array.isArray(b.source_roster_ids)&&b.source_roster_ids.every(id=>rosterMap.has(id)),b.id+" source rosters");
    assert((b.excluded_roster_ids||[]).every(id=>!b.source_roster_ids.includes(id)),b.id+" excluded source");
    batches.set(b.id,b);
  }
  const statuses=new Set(["matching_cast","candidate","chronology_excludes_profile_match"]);
  let count=0;
  const entries=reverseEntries(cat);
  for(const p of entries){
    const at=p.id+" "+p.title;
    assert(p.title&&Array.isArray(p.links),at+" title/links");
    const sessions=productions.get(p.production_id)||[];
    if(p.kind==="production"){
      assert(sessions.length&&p.schedule_source,at+" production/schedule source");
      if(p.roster_id){
        const r=rosterMap.get(p.roster_id);
        assert(r&&concerts.get(r.concert_id)?.production_id===p.production_id,at+" target roster");
      }
    }else{
      assert(p.source_url,at+" lead source");
      assert(!p.start_date||validArchiveDate(p.start_date),at+" start date");
      assert(!p.end_date||validArchiveDate(p.end_date),at+" end date");
      assert(!p.start_date||!p.end_date||!definitelyAfter(p.start_date,p.end_date),at+" date range");
    }
    const seen=new Set();
    for(const l of p.links){
      count++;
      const k=l.record_id+"|"+l.title+"|"+l.status;
      assert(!seen.has(k),at+" duplicate link "+k);seen.add(k);
      const source=recordMap.get(l.record_id);
      assert(source&&batches.get(p.batch_id).source_roster_ids.includes(source.r.id),at+" unknown profile "+l.record_id);
      assert(source.x.name===l.name&&source.x.profile_note?.works?.some(w=>w.title===l.title),at+" profile transcription mismatch "+l.record_id);
      assert(statuses.has(l.status),at+" unknown status "+l.status);
      if(l.status==="matching_cast"){
        const target=recordMap.get(l.target_record_id);
        assert(p.kind==="production"&&target&&target.r.id===p.roster_id&&target.x.name===l.name,at+" cast target "+l.target_record_id);
      }else assert(!l.target_record_id,at+" candidate must not assert target");
      const anchor=concerts.get(source.r.concert_id)?.date;
      const earliest=sessions.map(c=>c.date).sort()[0]||p.start_date;
      if(anchor&&earliest){
        if(l.status==="chronology_excludes_profile_match")assert(definitelyAfter(earliest,anchor),at+" exclusion chronology");
        else assert(!definitelyAfter(earliest,anchor),at+" future production cannot explain earlier profile");
      }
    }
  }
  return {batches:batches.size,entries:entries.length,links:count};
}
export const reverseLabels={matching_cast:"공개 명부 이름 일치",candidate:"약력 기반 후보",chronology_excludes_profile_match:"시간상 연결 제외"};
