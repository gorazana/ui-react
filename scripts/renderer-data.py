"""Serial JSONL SQLite worker used only by the synthetic renderer proof host."""
import base64
import hashlib
import json
import sqlite3
import sys

db = sqlite3.connect(sys.argv[1])
db.row_factory = sqlite3.Row
fixtures = json.load(open(sys.argv[2], encoding="utf-8"))
columns = {"name", "email", "status", "count", "date", "amount"}
filters = {"filter_name": ("name", {"eq", "contains"}), "filter_status": ("status", {"eq"}),
           "filter_date": ("date", {"eq", "before", "after"}), "filter_active": ("active", {"eq"})}


def initialize():
    with db:
        db.execute("CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, name TEXT COLLATE NOCASE, email TEXT, status TEXT, count INTEGER, date TEXT, active INTEGER, amount INTEGER)")
        if db.execute("SELECT count(*) FROM records").fetchone()[0] == 1_000_000:
            return
        db.execute("DELETE FROM records")
        for i, row in enumerate(fixtures["list"]["response"]["data"]["rows"], 1):
            db.execute("INSERT INTO records VALUES (?,?,?,?,?,?,?,?)", (i, row["name"], row["email"], row["status"], row["count"], row["date"], int(row["active"]), round(float(row["amount"]["amount"]) * 100)))
        # SQLite inserts in batches; no million-element Python list is materialised.
        for start in range(4, 1_000_001, 20_000):
            db.execute("""WITH RECURSIVE seq(n) AS (SELECT ? UNION ALL SELECT n+1 FROM seq WHERE n<?)
                INSERT INTO records SELECT n, printf('Person %07d', n), printf('person%07d@example.test', n),
                CASE n%2 WHEN 0 THEN 'active' ELSE 'pending' END, n%100, printf('2026-%02d-%02d', 1+n%12, 1+n%27), n%2=0, n%1000000 FROM seq""", (start, min(start + 19_999, 1_000_000)))
        for col in sorted(columns | {"active"}):
            db.execute(f"CREATE INDEX IF NOT EXISTS records_{col} ON records({col},id)")
        db.execute("CREATE INDEX IF NOT EXISTS records_status_name ON records(status,name,id)")
        db.execute("ANALYZE")


def escape_like(value):
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def dto(row):
    return {key: row[key] for key in ("name", "email", "status", "count", "date")} | {
        "key": f"rec_{row['id']:02d}", "active": bool(row["active"]),
        "amount": {"amount": f"{row['amount'] // 100}.{row['amount'] % 100:02d}", "currency": "USD"}}


def record_id(key):
    if not isinstance(key, str) or not key.startswith("rec_") or not key[4:].isascii() or not key[4:].isdigit():
        raise ValueError("Invalid record key")
    return int(key[4:])


def select(request):
    if "record" in request:
        row = db.execute("SELECT * FROM records WHERE id=?", (record_id(request["record"]),)).fetchone()
        if not row:
            raise ValueError("Unknown record")
        return dto(row)
    q = request["query"]
    limit = int(q["limit"])
    if limit < 1 or limit > (1000 if request.get("export") else 25):
        raise ValueError("Invalid query limit")
    sort, = q["sort"]
    col, direction = sort["column"], sort["direction"]
    if col not in columns or direction not in {"asc", "desc"}:
        raise ValueError("Invalid sort")
    predicates, args = [], []
    search = q.get("search", "").strip()
    if search:
        predicates.append("name LIKE ? ESCAPE '\\'")
        args.append(escape_like(search) + "%")
    for f in q["filters"]:
        column, valid = filters[f["id"]]
        op = f["operator"]
        if op not in valid:
            raise ValueError("Invalid operator")
        val = f["value"]
        if column == "active":
            if val not in {"true", "false"}:
                raise ValueError("Invalid boolean value")
            val = int(val == "true")
        if op == "contains":
            predicates.append(f"{column} LIKE ? ESCAPE '\\'")
            args.append("%" + escape_like(val) + "%")
        else:
            operator = {"eq": "=", "before": "<", "after": ">"}[op]
            predicates.append(f"{column} {operator} ?")
            args.append(val)
    excluded = [record_id(key) for key in request.get("excluded", [])]
    if excluded:
        predicates.append("id NOT IN (" + ",".join("?" for _ in excluded) + ")")
        args.extend(excluded)
    if request.get("empty"):
        predicates.append("0")
    if request.get("keys") is not None:
        ids = [record_id(key) for key in request["keys"]]
        predicates.append("id IN (" + ",".join("?" for _ in ids) + ")")
        args.extend(ids)
    where = (" WHERE " + " AND ".join(predicates)) if predicates else ""
    total = None if request.get("export") else db.execute("SELECT count(*) FROM records" + where, args).fetchone()[0]
    fingerprint = hashlib.sha256(json.dumps([predicates, args, col, direction]).encode()).hexdigest()[:16]
    if q.get("cursor"):
        mark, value, key = json.loads(base64.urlsafe_b64decode(q["cursor"]))
        if fingerprint != mark:
            raise ValueError("Cursor does not match query")
        operator = ">" if direction == "asc" else "<"
        predicates.append(f"({col},id) {operator} (?,?)")
        args.extend((value, key))
    where = (" WHERE " + " AND ".join(predicates)) if predicates else ""
    statement = f"SELECT * FROM records{where} ORDER BY {col} {direction},id {direction} LIMIT ?"
    args.append(limit + 1)
    rows = db.execute(statement, args).fetchall()
    plan = [r["detail"] for r in db.execute("EXPLAIN QUERY PLAN " + statement, args)]
    cursor = None
    if len(rows) > limit:
        rows.pop()
        row = rows[-1]
        cursor = base64.urlsafe_b64encode(json.dumps([fingerprint, row[col], row["id"]]).encode()).decode()
    return {"rows": [dto(row) for row in rows], "total": total, "cursor": cursor, "plan": plan}


initialize()
print(json.dumps({"ready": True, "sqlite": sqlite3.sqlite_version, "records": db.execute("SELECT count(*) FROM records").fetchone()[0]}), flush=True)
for line in sys.stdin:
    try:
        result = {"data": select(json.loads(line))}
    except (ValueError, KeyError, TypeError, sqlite3.Error) as error:
        result = {"error": str(error)}
    print(json.dumps(result, separators=(",", ":")), flush=True)
