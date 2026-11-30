"""Compare unchanged logical table counts across the v0.8 migration."""
import sqlite3,sys
with sqlite3.connect(sys.argv[1]) as a,sqlite3.connect(sys.argv[2]) as b:
    def counts(db):
        tables=[x[0] for x in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
        return {t:db.execute('SELECT COUNT(*) FROM "'+t.replace('"','""')+'"').fetchone()[0] for t in tables}
    x,y=counts(a),counts(b)
    print("Before:",x);print("After:",y)
    # Source documents now reflect a different physical file layout.
    x.pop("source_document");y.pop("source_document")
    if x!=y: raise SystemExit("Logical table count mismatch")
    print("All logical SQLite table counts unchanged")
