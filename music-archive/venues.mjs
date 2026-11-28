// Place identity is independent of its historical display label.
export function venueCoverage(c) {
  return {venues:c.venues.length, linked:c.concerts.filter(x=>x.venue_ids?.length).length, missing:c.concerts.filter(x=>!x.venue).length, unresolved:c.concerts.filter(x=>x.venue&&!x.venue_ids?.length).length};
}
export function venueConcerts(c,id) {
  const ids=new Set([id]);let changed=true;
  while(changed){changed=false;for(const v of c.venues)if(v.parent_id&&ids.has(v.parent_id)&&!ids.has(v.id)){ids.add(v.id);changed=true}}
  return c.concerts.filter(x=>x.venue_ids?.some(v=>ids.has(v)));
}
export function validateVenues(c) {
  const assert=(ok,msg)=>{if(!ok)throw Error("Venue registry: "+msg)};
  assert(Array.isArray(c.venues),"registry missing");
  const ids=new Map(c.venues.map(x=>[x.id,x]));assert(ids.size===c.venues.length,"duplicate IDs");
  const names=new Map();
  for(const v of c.venues){
    assert(v.id&&v.name&&["facility","hall","outdoor","space"].includes(v.kind),"fields "+v.id);
    assert(Array.isArray(v.aliases)&&Array.isArray(v.name_history)&&Array.isArray(v.sources),"metadata "+v.id);
    for(const a of v.aliases){assert(a&&!names.has(a),"duplicate alias "+a);names.set(a,v.id)}
    let p=v, seen=new Set();while(p){assert(!seen.has(p.id),"parent cycle "+v.id);seen.add(p.id);if(!p.parent_id)break;assert(ids.has(p.parent_id),"parent missing "+p.parent_id);p=ids.get(p.parent_id)}
    assert(v.seat_capacity===null||Number.isInteger(v.seat_capacity)&&v.seat_capacity>0,"capacity "+v.id);
    assert((v.latitude===null&&v.longitude===null)||(Number.isFinite(v.latitude)&&Math.abs(v.latitude)<=90&&Number.isFinite(v.longitude)&&Math.abs(v.longitude)<=180),"coordinates "+v.id);
  }
  for(const x of c.concerts){
    assert(Array.isArray(x.venue_ids),"missing venue_ids "+x.id);
    assert(new Set(x.venue_ids).size===x.venue_ids.length&&x.venue_ids.every(id=>ids.has(id)),"invalid venue ref "+x.id);
    assert(x.venue||!x.venue_ids.length,"linked without source label "+x.id);
    if(names.has(x.venue))assert(x.venue_ids.length===1&&x.venue_ids[0]===names.get(x.venue),"alias mismatch "+x.id);
  }
  return venueCoverage(c);
}
