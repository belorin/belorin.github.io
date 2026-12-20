"""Read the same split catalog contract without a Node runtime."""
import json
import re
from pathlib import Path

EVIDENCE = {"source_url", "documentation_note", "venue_source", "completion_source", "time_source", "ensemble_source"}

def load_catalog(root, strict=True):
    root = Path(root)
    def read(p): return json.loads((root/p).read_text(encoding="utf-8"))
    def require(ok, msg):
        if not ok: raise ValueError("Catalog: "+msg)
    def safe(i): return isinstance(i,str) and re.fullmatch(r"[a-zA-Z0-9_-]+",i) and i!="index"
    def ids(a):
        require(isinstance(a,list) and all(safe(i) for i in a) and len(set(a))==len(a),"invalid IDs")
        return a
    def url(u): return isinstance(u,str) and u.startswith(("https://","http://"))
    c=read("catalog.json")
    if isinstance(c.get("concerts"),list):
        require(not strict,"embedded concerts forbidden")
        return c
    require(c.get("concerts",{}).get("manifest")=="concerts/index.json" and c.get("sources",{}).get("manifest")=="sources/index.json","manifest pointers")
    sm,cm=read("sources/index.json"),read("concerts/index.json")
    require(sm["version"]==cm["version"]==1,"manifest versions")
    ss,pp,ii,order=map(ids,(sm["source_ids"],cm["production_ids"],cm["standalone_ids"],cm["concert_ids"]))
    merges=cm.get("merged_productions",[])
    require(isinstance(merges,list),"merged productions array")
    production_aliases,concert_aliases={},{}
    for m in merges:
        a,b=m["from"],m["to"]
        require(safe(a) and safe(b) and a not in pp and a not in ii and b in pp and a not in production_aliases and isinstance(m.get("reason"),str) and m["reason"].strip() and re.fullmatch(r"\d{4}-\d{2}-\d{2}",m["merged_on"]) and isinstance(m.get("archived_credit"),bool) and isinstance(m.get("concerts"),list) and m["concerts"],"invalid merged production")
        production_aliases[a]=b
        for pair in m["concerts"]:
            x,y=pair["from"],pair["to"]
            require(safe(x) and safe(y) and x not in order and y in order and x not in concert_aliases,"invalid merged concert")
            concert_aliases[x]=y
    for folder,expected in [("sources",{"index.json",*(i+".json" for i in ss)}),("concerts",{"index.json","standalone",*(i+".json" for i in pp),*(i+".json" for i in production_aliases)}),("concerts/standalone",{i+".json" for i in ii})]:
        require({p.name for p in (root/folder).iterdir()}==expected,"unindexed or missing files "+folder)
    sources={}
    seen=set()
    for i in ss:
        s=read("sources/"+i+".json")
        require(s["id"]==i and url(s["url"]) and s["url"] not in seen,"source ID/URL")
        sources[i]=s["url"];seen.add(s["url"])
    def decode(v,k):
        require(isinstance(v,dict),"invalid evidence")
        if v.get("kind")=="literal":
            require(set(v)=={"kind","value"},"literal fields")
            x=v["value"]
            require(k=="documentation_note" or not (url(x) or isinstance(x,dict) and url(x.get("url"))),"unregistered URL")
            return x
        require(k!="documentation_note" and v.get("source_id") in sources,"invalid source reference")
        u=sources[v["source_id"]]
        if v.get("kind")=="url":
            require(set(v)=={"kind","source_id"},"url fields")
            return u
        require(v.get("kind")=="object" and set(v)=={"kind","source_id","fields"} and isinstance(v["fields"],dict) and "url" not in v["fields"],"object fields")
        return {**v["fields"],"url":u}
    concerts={}
    for i,production in [(i,True) for i in pp]+[(i,False) for i in ii]:
        g=read("concerts/"+("" if production else "standalone/")+i+".json")
        require(g["id"]==i and g["kind"]==("production" if production else "standalone") and isinstance(g["citations"],list) and isinstance(g["concerts"],list) and len(g["concerts"])>0 and (production or len(g["concerts"])==1),"group")
        citations={}
        for v in g["citations"]:
            require(safe(v["id"]) and v["id"] not in citations and isinstance(v["evidence"],dict) and v["evidence"] and set(v["evidence"])<=EVIDENCE,"citation")
            citations[v["id"]]={k:decode(x,k) for k,x in v["evidence"].items()}
        for v in g["concerts"]:
            require(safe(v["id"]) and v["id"] not in concerts and not EVIDENCE.intersection(v),"duplicate or inline evidence")
            require(v.get("production_id")==i if production else "production_id" not in v and v["id"]==i,"group membership")
            require("citation_id" not in v or v["citation_id"] in citations,"citation reference")
            concerts[v["id"]]={**{k:x for k,x in v.items() if k!="citation_id"},**(citations[v["citation_id"]] if "citation_id" in v else {})}
    require(len(order)==len(concerts) and set(order)==set(concerts),"concert order")
    for m in merges:
        g=read("concerts/"+m["from"]+".json")
        require(g["id"]==m["from"] and g["kind"]=="production" and len(g["concerts"])==len(m["concerts"]) and all(any(x["id"]==p["from"] and x.get("production_id")==m["from"] for x in g["concerts"]) and concerts[p["to"]].get("production_id")==m["to"] for p in m["concerts"]),"merged production archive mismatch")
        for v in g["citations"]:
            for k,x in v["evidence"].items():
                require(k in EVIDENCE,"merged evidence field")
                decode(x,k)
    if merges:
        c["production_aliases"]=production_aliases
        c["concert_aliases"]=concert_aliases
    del c["sources"]
    c["concerts"]=[concerts[i] for i in order]
    return c
