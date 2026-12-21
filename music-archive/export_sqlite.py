"""Rebuild a read-only analysis copy of the JSON archive into a new SQLite file."""
import hashlib, json, os, sqlite3, sys
from pathlib import Path
from catalog_loader import load_catalog
root = Path(__file__).resolve().parent / "data"
def load(p): return json.loads((root / p).read_text(encoding="utf-8"))
def main():
    if len(sys.argv) != 2: raise SystemExit("Usage: export_sqlite.py OUTPUT.sqlite")
    out = Path(sys.argv[1])
    if out.exists(): raise SystemExit("Refusing to overwrite an existing database.")
    c = load_catalog(root)
    ledger = c.get("profile_reverse_index", {})
    if "manifest" in ledger:
        import re
        if ledger["manifest"] != "reverse-index/index.json":
            raise ValueError("Invalid reverse manifest path")
        manifest = load(ledger["manifest"])
        ids = manifest["batch_ids"]
        if manifest["version"] != 1 or not isinstance(ids,list) or any(not isinstance(i,str) or not re.fullmatch(r"[a-zA-Z0-9_-]+",i) or i=="index" for i in ids) or len(set(ids)) != len(ids):
            raise ValueError("Invalid reverse batch manifest")
        batches = [load("reverse-index/"+i+".json") for i in ids]
        if [b["id"] for b in batches] != ids:
            raise ValueError("Reverse batch ID mismatch")
        if {p.name for p in (root/"reverse-index").glob("*.json")} != {"index.json", *(i+".json" for i in ids)}:
            raise ValueError("Unindexed or missing reverse batch files")
        c["profile_reverse_index"] = {"version":manifest["version"],"method":manifest["method"],"batches":batches}
    db = sqlite3.connect(out)
    try:
        db.execute("PRAGMA foreign_keys = ON")
        db.executescript("""
        CREATE TABLE ensemble(id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL);
        CREATE TABLE venue(id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, parent_id TEXT REFERENCES venue(id) DEFERRABLE INITIALLY DEFERRED, address TEXT, latitude REAL, longitude REAL, opened_on TEXT, closed_on TEXT, seat_capacity INTEGER, data_json TEXT NOT NULL);
        CREATE TABLE venue_alias(venue_id TEXT REFERENCES venue(id), label TEXT NOT NULL UNIQUE, PRIMARY KEY(venue_id,label));
        CREATE TABLE venue_name_history(venue_id TEXT REFERENCES venue(id), ordinal INTEGER NOT NULL, name TEXT NOT NULL, valid_from TEXT, valid_to TEXT, source_url TEXT, PRIMARY KEY(venue_id,ordinal));
        CREATE TABLE concert(id TEXT PRIMARY KEY, date TEXT NOT NULL, title TEXT NOT NULL, venue TEXT, conductor TEXT, soloists_json TEXT, documentation_note TEXT, ensemble_source TEXT, genre TEXT NOT NULL, performance_time TEXT, production_id TEXT, session_number INTEGER);
        CREATE TABLE concert_venue(concert_id TEXT REFERENCES concert(id),venue_id TEXT REFERENCES venue(id),source_json TEXT,PRIMARY KEY(concert_id,venue_id));
        CREATE INDEX concert_venue_venue ON concert_venue(venue_id);
        CREATE TABLE work(id TEXT PRIMARY KEY, composer TEXT, title TEXT);
        CREATE TABLE concert_ensemble(concert_id TEXT REFERENCES concert(id), ensemble_id TEXT REFERENCES ensemble(id), event_label TEXT, PRIMARY KEY(concert_id,ensemble_id));
        CREATE TABLE concert_work(concert_id TEXT REFERENCES concert(id), work_id TEXT REFERENCES work(id), PRIMARY KEY(concert_id,work_id));
        CREATE TABLE career_event(id TEXT PRIMARY KEY, date TEXT NOT NULL, name TEXT NOT NULL, ensemble_id TEXT REFERENCES ensemble(id), concert_id TEXT REFERENCES concert(id), type TEXT NOT NULL, data_json TEXT NOT NULL);
        CREATE TABLE person(id TEXT PRIMARY KEY, data_json TEXT NOT NULL);
        CREATE TABLE roster(id TEXT PRIMARY KEY, ensemble_id TEXT NOT NULL REFERENCES ensemble(id), concert_id TEXT REFERENCES concert(id), season TEXT, source_json TEXT NOT NULL, transcription_review TEXT NOT NULL, CHECK((concert_id IS NULL) != (season IS NULL)));
        CREATE TABLE roster_session(roster_id TEXT REFERENCES roster(id), concert_id TEXT REFERENCES concert(id), PRIMARY KEY(roster_id,concert_id));
        CREATE TABLE appearance(id TEXT PRIMARY KEY, roster_id TEXT NOT NULL REFERENCES roster(id), position INTEGER NOT NULL, name TEXT NOT NULL, part TEXT NOT NULL, role TEXT, printed_mark TEXT, category TEXT NOT NULL, person_id TEXT REFERENCES person(id), attendance TEXT NOT NULL, casting_scope TEXT, profile_note_json TEXT, UNIQUE(roster_id,position));
        CREATE TABLE production_credit_source(id TEXT PRIMARY KEY,title TEXT,source_json TEXT,transcription_review TEXT);
        CREATE TABLE production_credit(id TEXT PRIMARY KEY,production_id TEXT REFERENCES production_credit_source(id),scope TEXT,organization TEXT,department TEXT,role TEXT,name TEXT,entity_type TEXT,person_id TEXT REFERENCES person(id),ensemble_id TEXT REFERENCES ensemble(id),extra_json TEXT);

        CREATE TABLE profile_work(id INTEGER PRIMARY KEY, appearance_id TEXT REFERENCES appearance(id), credit_id TEXT REFERENCES production_credit(id), ordinal INTEGER NOT NULL, genre TEXT, title TEXT NOT NULL, CHECK((appearance_id IS NULL) != (credit_id IS NULL)));
        CREATE INDEX profile_work_title ON profile_work(title);
        CREATE TABLE reverse_entry(id TEXT PRIMARY KEY,batch_id TEXT NOT NULL,kind TEXT NOT NULL,production_id TEXT,title TEXT NOT NULL,start_date TEXT,end_date TEXT,roster_id TEXT REFERENCES roster(id),source_url TEXT,data_json TEXT NOT NULL);
        CREATE TABLE reverse_link(entry_id TEXT NOT NULL REFERENCES reverse_entry(id),ordinal INTEGER NOT NULL,source_record_id TEXT NOT NULL REFERENCES appearance(id),target_record_id TEXT REFERENCES appearance(id),name TEXT NOT NULL,profile_title TEXT NOT NULL,status TEXT NOT NULL,source_url TEXT,data_json TEXT NOT NULL,PRIMARY KEY(entry_id,ordinal));
        CREATE INDEX reverse_link_name ON reverse_link(name);
        CREATE VIEW concert_date_bounds AS SELECT id AS concert_id,date,
          CASE length(date) WHEN 4 THEN 'year' WHEN 7 THEN 'month' ELSE 'day' END AS date_precision,
          CASE length(date) WHEN 4 THEN date||'-01-01' WHEN 7 THEN date||'-01' ELSE date END AS earliest_possible_date,
          CASE length(date) WHEN 4 THEN date||'-12-31' WHEN 7 THEN date(date||'-01','+1 month','-1 day') ELSE date END AS latest_possible_date
          FROM concert;
        CREATE VIEW production_summary AS SELECT production_id,MIN(date) AS first_known_date,MAX(date) AS last_known_date,COUNT(*) AS schedule_records,COUNT(performance_time) AS timed_records FROM concert WHERE production_id IS NOT NULL GROUP BY production_id;
        CREATE INDEX production_credit_name ON production_credit(name);
        CREATE INDEX appearance_name_part ON appearance(name,part);
        CREATE INDEX roster_concert ON roster(concert_id);
        """)
        db.executemany("INSERT INTO ensemble VALUES (?,?,?)",[(x["id"],x["name"],x["type"]) for x in c["ensembles"]])
        db.executemany("INSERT INTO concert VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",[(x["id"],x["date"],x["title"],x.get("venue"),x.get("conductor"),json.dumps(x.get("soloists"),ensure_ascii=False),x.get("documentation_note"),x.get("ensemble_source"),x.get("genre","music"),x.get("time"),x.get("production_id"),x.get("session_number")) for x in c["concerts"]])
        for v in c.get("venues", []):
            db.execute("INSERT INTO venue VALUES (?,?,?,?,?,?,?,?,?,?,?)",(v["id"],v["name"],v["kind"],v.get("parent_id"),v.get("address"),v.get("latitude"),v.get("longitude"),v.get("opened_on"),v.get("closed_on"),v.get("seat_capacity"),json.dumps(v,ensure_ascii=False)))
            db.executemany("INSERT INTO venue_alias VALUES (?,?)",[(v["id"],a) for a in v.get("aliases",[])])
            db.executemany("INSERT INTO venue_name_history VALUES (?,?,?,?,?,?)",[(v["id"],i,h["name"],h.get("from"),h.get("to"),h.get("source_url")) for i,h in enumerate(v.get("name_history",[]))])
        db.executemany("INSERT INTO concert_venue VALUES (?,?,?)",[(x["id"],v,json.dumps(x.get("venue_source") or {"url":x.get("source_url"),"label":x.get("venue")},ensure_ascii=False)) for x in c["concerts"] for v in x.get("venue_ids",[])])
        db.executemany("INSERT INTO work VALUES (?,?,?)",[(x["id"],x.get("composer"),x["title"]) for x in c["works"]])
        db.executemany("INSERT INTO concert_ensemble VALUES (?,?,?)",[(x["id"],e,x.get("ensemble_labels",{}).get(e)) for x in c["concerts"] for e in x["ensemble_ids"]])
        db.executemany("INSERT INTO concert_work VALUES (?,?)",[(x["id"],w) for x in c["concerts"] for w in x["work_ids"]])
        db.executemany("INSERT INTO person VALUES (?,?)",[(x["id"],json.dumps(x,ensure_ascii=False)) for x in c["persons"]])
        for rid in c["roster_ids"]:
            r = load("rosters/"+rid+".json")
            db.execute("INSERT INTO roster VALUES (?,?,?,?,?,?)",(rid,r["ensemble_id"],r.get("concert_id"),r.get("season"),json.dumps(r["source"],ensure_ascii=False),r["transcription_review"]))
            db.executemany("INSERT INTO roster_session VALUES (?,?)",[(rid,e) for e in r.get("applies_to_concert_ids",[r.get("concert_id")] if r.get("concert_id") else [])])
            db.executemany("INSERT INTO appearance VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",[(x["id"],rid,i,x["name"],x["part"],x["role"],x["printed_mark"],x["category"],x["person_id"],x["attendance"],x.get("casting_scope"),json.dumps(x.get("profile_note"),ensure_ascii=False)) for i,x in enumerate(r["records"],1)])
        for pid in c.get("production_credit_ids",[]):
            p = load("productions/"+pid+".json")
            db.execute("INSERT INTO production_credit_source VALUES (?,?,?,?)",(pid,p["title"],json.dumps(p["source"],ensure_ascii=False),p["transcription_review"]))
            db.executemany("INSERT INTO production_credit VALUES (?,?,?,?,?,?,?,?,?,?,?)",[(x["id"],pid,x["scope"],x.get("organization"),x.get("department"),x["role"],x["name"],x["entity_type"],x.get("person_id"),x.get("ensemble_id"),json.dumps(x,ensure_ascii=False)) for x in p["credits"]])
        db.executemany("INSERT INTO career_event VALUES (?,?,?,?,?,?,?)",[(x["id"],x["date"],x["name"],x["ensemble_id"],x.get("concert_id"),x["type"],json.dumps(x,ensure_ascii=False)) for x in c.get("career_events",[])])
        # Flatten profile claims, not verified participation.
        for table, key in [("appearance", "appearance_id"), ("production_credit", "credit_id")]:
            query = "SELECT id,profile_note_json FROM appearance" if table == "appearance" else "SELECT id,extra_json FROM production_credit"
            for rid, raw in db.execute(query).fetchall():
                profile = json.loads(raw) if raw else None
                if table == "production_credit":
                    profile = (profile or {}).get("profile_note")
                for i, work in enumerate((profile or {}).get("works", [])):
                    db.execute("INSERT INTO profile_work("+key+",ordinal,genre,title) VALUES (?,?,?,?)",(rid,i,work.get("genre"),work["title"]))
        for b in c.get("profile_reverse_index", {}).get("batches", []):
            for kind, items in [("production",b.get("productions",[])),("lead",b.get("unresolved_leads",[]))]:
                for i,p in enumerate(items):
                    eid = f'{b["id"]}:{kind}:{i}'
                    db.execute("INSERT INTO reverse_entry VALUES (?,?,?,?,?,?,?,?,?,?)",(eid,b["id"],kind,p.get("production_id"),p["title"],p.get("start_date"),p.get("end_date"),p.get("roster_id"),p.get("schedule_source") or p.get("source_url"),json.dumps(p,ensure_ascii=False)))
                    for j,l in enumerate(p.get("links",[])):
                        db.execute("INSERT INTO reverse_link VALUES (?,?,?,?,?,?,?,?,?)",(eid,j,l["record_id"],l.get("target_record_id"),l["name"],l["title"],l["status"],l.get("source_url"),json.dumps(l,ensure_ascii=False)))

        # Preserve every original JSON document byte-for-byte, including fields
        # not yet projected into relational tables. This is a migration snapshot,
        # not a second independently writable source of truth.
        db.execute("CREATE TABLE source_document(path TEXT PRIMARY KEY, sha256 TEXT NOT NULL, content BLOB NOT NULL)")
        db.execute("CREATE TABLE archive_metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        db.executemany("INSERT INTO archive_metadata VALUES (?,?)", [
            ("source_commit", os.environ.get("GITHUB_SHA", "unknown")),
            ("snapshot_schema", "2"), ("authority", "json_snapshot")])
        expected_paths = set()
        for path in sorted(root.rglob("*.json")):
            rel = path.relative_to(root).as_posix()
            raw = path.read_bytes()
            json.loads(raw)
            expected_paths.add(rel)
            db.execute("INSERT INTO source_document VALUES (?,?,?)",
                       (rel, hashlib.sha256(raw).hexdigest(), raw))
        for rel, digest, raw in db.execute("SELECT path,sha256,content FROM source_document"):
            if raw != (root / rel).read_bytes() or hashlib.sha256(raw).hexdigest() != digest:
                raise ValueError("Source roundtrip mismatch: " + rel)
        if {r[0] for r in db.execute("SELECT path FROM source_document")} != expected_paths:
            raise ValueError("Missing source documents")
        # Biographical work references stay separate from appearances and attributed profiles.
        db.execute("""CREATE VIEW source_work_citation AS
          SELECT json_extract(w.value,'$.id') AS id, json_extract(CAST(d.content AS TEXT),'$.id') AS source_id,
                 json_extract(g.value,'$.label') AS label, json_extract(g.value,'$.checked_on') AS checked_on,
                 json_extract(g.value,'$.evidence_kind') AS evidence_kind,
                 json_extract(w.value,'$.title') AS title, json_extract(w.value,'$.date_text') AS date_text,
                 json_extract(w.value,'$.cast_text') AS cast_text, json_extract(w.value,'$.crew_text') AS crew_text,
                 json_extract(w.value,'$.basis') AS basis, json_extract(w.value,'$.notice_status') AS notice_status, w.value AS citation_json
          FROM source_document d, json_each(CAST(d.content AS TEXT),'$.work_citations') g, json_each(g.value,'$.works') w
          WHERE d.path LIKE 'sources/src-%.json'""")
        def enrich(table, rows, columns=()):
            db.execute(f"ALTER TABLE {table} ADD COLUMN data_json TEXT")
            for name in columns:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {name} TEXT")
            fields = ["data_json", *columns]
            statement = f"UPDATE {table} SET " + ",".join(f"{f}=?" for f in fields) + " WHERE id=?"
            for row in rows:
                values = [json.dumps(row, ensure_ascii=False)]
                values += [row.get({"performance_status":"performance_status"}.get(name,name)) for name in columns]
                if db.execute(statement, (*values,row["id"])).rowcount != 1:
                    raise ValueError(f"Missing {table} record {row['id']}")
            if db.execute(f"SELECT COUNT(*) FROM {table} WHERE data_json IS NULL").fetchone()[0]:
                raise ValueError("Missing record payloads: " + table)
        enrich("ensemble", c["ensembles"], ("region",))
        enrich("concert", c["concerts"], ("source_url","series_number","performance_status"))
        enrich("work", c["works"], ("author","genre"))
        rosters = [load("rosters/"+rid+".json") for rid in c["roster_ids"]]
        productions = [load("productions/"+pid+".json") for pid in c.get("production_credit_ids",[])]
        enrich("roster", rosters)
        enrich("appearance", [row for r in rosters for row in r["records"]])
        enrich("production_credit_source", productions)
        db.execute("CREATE TABLE reverse_batch(id TEXT PRIMARY KEY, ordinal INTEGER NOT NULL UNIQUE, data_json TEXT NOT NULL)")
        db.executemany("INSERT INTO reverse_batch VALUES (?,?,?)", [
            (b["id"],i,json.dumps(b,ensure_ascii=False))
            for i,b in enumerate(c.get("profile_reverse_index",{}).get("batches",[]))])
        db.execute("""CREATE TABLE identity_link(
            a TEXT REFERENCES appearance(id), b TEXT REFERENCES appearance(id),
            status TEXT NOT NULL, reason TEXT NOT NULL, evidence_json TEXT NOT NULL,
            data_json TEXT NOT NULL, PRIMARY KEY(a,b), CHECK(a<b))""")
        identity = load("identity-links.json").get("links",[])
        for link in identity:
            a,b = sorted((link["a"],link["b"]))
            db.execute("INSERT INTO identity_link VALUES (?,?,?,?,?,?)",
                (a,b,link["status"],link["reason"],json.dumps(link["evidence"],ensure_ascii=False),
                 json.dumps(link,ensure_ascii=False)))
        # Structured ensemble registry; the verbatim profile stays in ensemble.data_json.
        db.executescript("""
        CREATE TABLE ensemble_lifecycle(ensemble_id TEXT NOT NULL REFERENCES ensemble(id), ordinal INTEGER NOT NULL, event TEXT NOT NULL, date TEXT, name TEXT, status TEXT, data_json TEXT NOT NULL, PRIMARY KEY(ensemble_id,ordinal));
        CREATE TABLE ensemble_leadership(ensemble_id TEXT NOT NULL REFERENCES ensemble(id), ordinal INTEGER NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, from_date TEXT, to_date TEXT, as_of TEXT, data_json TEXT NOT NULL, PRIMARY KEY(ensemble_id,ordinal));
        CREATE TABLE ensemble_venue(ensemble_id TEXT NOT NULL REFERENCES ensemble(id), venue_id TEXT NOT NULL REFERENCES venue(id), role TEXT NOT NULL, from_date TEXT, to_date TEXT, data_json TEXT NOT NULL);
        CREATE TABLE ensemble_relation(id TEXT PRIMARY KEY, type TEXT NOT NULL, a TEXT NOT NULL REFERENCES ensemble(id), b TEXT NOT NULL REFERENCES ensemble(id), status TEXT NOT NULL, date TEXT, data_json TEXT NOT NULL);
        CREATE INDEX ensemble_leadership_name ON ensemble_leadership(name);
        """)
        for e in c["ensembles"]:
            db.executemany("INSERT INTO ensemble_lifecycle VALUES (?,?,?,?,?,?,?)",[(e["id"],i,x["event"],x.get("date"),x.get("name"),x.get("status"),json.dumps(x,ensure_ascii=False)) for i,x in enumerate(e.get("lifecycle",[]))])
            db.executemany("INSERT INTO ensemble_leadership VALUES (?,?,?,?,?,?,?,?)",[(e["id"],i,x["name"],x["role"],x.get("from"),x.get("to"),x.get("as_of"),json.dumps(x,ensure_ascii=False)) for i,x in enumerate(e.get("leadership",[]))])
            db.executemany("INSERT INTO ensemble_venue VALUES (?,?,?,?,?,?)",[(e["id"],x["venue_id"],x["role"],x.get("from"),x.get("to"),json.dumps(x,ensure_ascii=False)) for x in e.get("venue_links",[])])
        db.executemany("INSERT INTO ensemble_relation VALUES (?,?,?,?,?,?,?)",[(r["id"],r["type"],r["a"],r["b"],r["status"],r.get("date"),json.dumps(r,ensure_ascii=False)) for r in c.get("ensemble_relations",[])])
        db.execute("CREATE INDEX concert_date ON concert(date)")
        db.execute("CREATE INDEX concert_production ON concert(production_id)")
        db.execute("CREATE INDEX work_title ON work(title)")
        db.execute("CREATE INDEX identity_link_b ON identity_link(b)")
        counts = {
            "ensemble":len(c["ensembles"]), "concert":len(c["concerts"]),
            "work":len(c["works"]), "venue":len(c.get("venues",[])),
            "person":len(c["persons"]), "career_event":len(c.get("career_events",[])),
            "roster":len(rosters), "appearance":sum(len(r["records"]) for r in rosters),
            "production_credit_source":len(productions),
            "production_credit":sum(len(p["credits"]) for p in productions),
            "reverse_batch":len(c.get("profile_reverse_index",{}).get("batches",[])),
            "identity_link":len(identity), "source_document":len(expected_paths),
            "ensemble_lifecycle":sum(len(e.get("lifecycle",[])) for e in c["ensembles"]),
            "ensemble_leadership":sum(len(e.get("leadership",[])) for e in c["ensembles"]),
            "ensemble_venue":sum(len(e.get("venue_links",[])) for e in c["ensembles"]),
            "ensemble_relation":len(c.get("ensemble_relations",[]))}
        for table, expected in counts.items():
            actual = db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            if actual != expected:
                raise ValueError(f"Count mismatch {table}: {actual} != {expected}")
        print("Verified counts:", json.dumps(counts, ensure_ascii=False, sort_keys=True))
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite integrity check failed")
        print("Source documents byte-for-byte roundtrip: OK")

        violations = db.execute("PRAGMA foreign_key_check").fetchall()
        if violations:
            raise ValueError(f"Foreign key violations: {violations}")
        db.commit()
        print("SQLite bytes:", out.stat().st_size)
        print("appearances:",db.execute("SELECT COUNT(*) FROM appearance").fetchone()[0])
    finally:
        db.close()
if __name__ == "__main__": main()
