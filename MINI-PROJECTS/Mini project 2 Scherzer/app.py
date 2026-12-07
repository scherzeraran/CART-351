"""
PLEASE DON'T LIE (v2)  -  CART 351 Mini-Project Two
A bureaucratic intake form that asks for your data, watches HOW you type it,
then rewards you for corrupting it. Every file is kept in a MongoDB archive
that anyone can search.

What is new since Mini-Project One:
  1. Storage moved from a JSON file to MongoDB Atlas (the old JSON file now seeds the database).
  2. Typing surveillance: pauses, deletions, pasting and speed are recorded for every field,
     scored as "hesitation", and turned into accusations.
  3. The Archive: visitors search every stored file with their own conditions (MongoDB query).
  4. A living machine: the hesitation threshold is learned from the most recent visitors,
     so the machine is stricter or more lenient depending on who came before you,
     and old files visibly yellow over time.

   References and citations:
     - Hito Steyerl, "A Sea of Data: Apophenia and Pattern (Mis-)Recognition", e-flux journal #72 (2016)
     - Mimi Onuoha, "The Point of Collection", Data & Society: Points (2016)
     - CART 351 Fall 2026 lecture notes: "Flask III & Fetch" (sessions, fetch GET/POST, JSON)
       and the MongoDB lecture (Atlas, .env, Flask-PyMongo, find / sort / limit / $regex / $gte)
     - Flask documentation: https://flask.palletsprojects.com/
     - PyMongo documentation: https://pymongo.readthedocs.io/
     - Classmate feedback from the Mini-Project One presentation (memory of the user, reading
       the "type" of person) and Nat's project (tracking what people type, keystrokes and pauses)
     - AI assistance: Claude (Anthropic) was used to help write and debug parts of this code.
       The concept, design decisions and final edits are the author's.

Run:  pip install -r requirements.txt  ->  put your .env next to this file  ->  python app.py
      ->  http://127.0.0.1:5050
"""
import hashlib, json, os, re, time, uuid
from collections import Counter
from statistics import mean, pstdev

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, session
from flask_pymongo import PyMongo

# ---------- setup (MongoDB lecture: .env + Flask-PyMongo) ----------
load_dotenv()
uri = os.getenv("MONGODB_URI")
db_name = os.getenv("DATABASE_NAME")
if not uri or not db_name:
    raise SystemExit("Missing MONGODB_URI or DATABASE_NAME. Put your .env file next to app.py.")

app = Flask(__name__)
app.secret_key = "CHANGE_ME_BAD_SECRET_KEY"  # signs the session cookie (only holds entry ids)
app.config["MONGO_URI"] = uri + f"/{db_name}?retryWrites=true&w=majority"
mongo = PyMongo(app)
files = mongo.db.pleaseDontLie  # one collection = the department's file cabinet

SEED_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "submissions.json")

# The machine's idea of a probable person. Anything outside is cleansed.
NUMERIC = {"age": (18, 85, 35, 15), "sleep": (4, 10, 7, 2), "mood": (1, 10, 6, 3)}
ADJ = ["Probable", "Latent", "Compliant", "Frequent", "Seasonal", "Unverified"]
NOUN = ["Consumer", "Claimant", "Commuter", "Sleeper", "Taxpayer", "Visitor"]

# fields that are watched while typing, and how the accusations name them
WATCHED = {"name": "name", "occupation": "occupation", "city": "city",
           "age": "age", "sleep": "hours of sleep", "statement": "true statement"}

# never send names or Mongo's internal _id to the browser
PUBLIC = {"_id": 0, "name": 0}


def seed_from_json():
    """The JSON file from Mini-Project One becomes the first files in the archive (runs once)."""
    if files.count_documents({}) > 0:
        return
    try:
        with open(SEED_FILE, encoding="utf-8") as f:
            rows = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return
    for r in rows:
        r["source"] = "mini-project-one"  # these early files were collected before surveillance existed
    if rows:
        files.insert_many(rows)
        print(f"Seeded the archive with {len(rows)} files from {SEED_FILE}")


# ---------- the "algorithm" (from Mini-Project One) ----------
def dirt_score(e, accepted):
    """0-100: how far this person sits from the 'average citizen' (numbers) and how rare their words are."""
    devs = []
    for k, (_, _, fm, fs) in NUMERIC.items():
        vals = [r[k] for r in accepted]
        m = mean(vals) if vals else fm
        s = max(pstdev(vals) if len(vals) > 1 else fs, fs / 2)
        devs.append(min(abs(e[k] - m) / s / 3, 1))
    rarity = []
    for k in ("occupation", "city"):
        vals = [r[k].lower() for r in accepted]
        rarity.append(1 - (vals.count(e[k].lower()) / len(vals) if vals else 0))
    return round(100 * (0.6 * mean(devs) + 0.4 * mean(rarity)))


def classify(eid):
    """Confident nonsense: a deterministic pseudo-category + fake confidence from a hash."""
    h = int(hashlib.sha256(eid.encode()).hexdigest(), 16)
    return f"{ADJ[h % 6]} {NOUN[(h // 7) % 6]}", 80 + (h // 49) % 20


def cleanse_reasons(e):
    """The machine's filters. Any hit = CLEANSED (removed from the model, but kept on file)."""
    r = []
    if not NUMERIC["age"][0] <= e["age"] <= NUMERIC["age"][1]: r.append("improbable age")
    if not NUMERIC["sleep"][0] <= e["sleep"] <= NUMERIC["sleep"][1]: r.append("improbable sleep")
    if e["mood"] in (1, 10): r.append("implausible mood")
    if len(e["name"].split()) < 2: r.append("incomplete name")
    if any(ch.isdigit() for k in ("name", "occupation", "city") for ch in e[k]): r.append("digits in text")
    if any(re.search(r"(.)\1{3,}", e[k]) for k in ("name", "occupation", "city")): r.append("keyboard mash")
    return r


def verdict(dirt):
    if dirt < 25: return "Suspiciously honest. Please lie more."
    if dirt < 60: return "Adequately unreliable. Thank you for your cooperation."
    return "Magnificently dirty. The model is confused."


# ---------- NEW: typing surveillance ----------
def clean_typing(raw):
    """Keep only the numbers we expect from the browser (never trust the client)."""
    out = {}
    raw = raw if isinstance(raw, dict) else {}
    for f in WATCHED:
        t = raw.get(f) if isinstance(raw.get(f), dict) else {}
        num = lambda k, hi: max(0, min(int(float(t.get(k, 0) or 0)), hi))
        out[f] = {"ms": num("ms", 600000), "longest": num("longest", 600000),
                  "keys": num("keys", 5000), "back": num("back", 5000), "pasted": bool(t.get("pasted"))}
    return out


def clean_replay(raw):
    """The keystroke rhythm of the statement: [[delay_ms, key], ...] (key = one character, '⌫', or pasted text)."""
    out = []
    for item in (raw if isinstance(raw, list) else [])[:400]:
        if isinstance(item, list) and len(item) == 2:
            try:
                out.append([max(0, min(int(item[0]), 5000)), str(item[1])[:140]])
            except (ValueError, TypeError):
                pass
    return out


def field_score(t):
    """0-100 suspicion for one field: long pauses, deletions and pasting all look like lying."""
    s = t["longest"] / 80                 # a 4 second pause = 50 points
    s += t["back"] * 6                    # every deleted character = 6 points
    s += 25 if t["pasted"] else 0         # prepared in advance?
    return min(round(s), 100)


def hesitation(typing):
    scores = [field_score(t) for t in typing.values()]
    return round(0.6 * mean(scores) + 0.4 * max(scores)) if scores else 0


def accusations(typing):
    """Turn the numbers into the machine's suspicious sentences (most suspicious fields first)."""
    lines = []
    ranked = sorted(typing.items(), key=lambda kv: field_score(kv[1]), reverse=True)
    for f, t in ranked:
        label = WATCHED[f]
        if t["pasted"]:
            lines.append(f"Your {label} was pasted, not typed. Prepared in advance?")
        elif t["longest"] >= 1500:
            lines.append(f"You hesitated {t['longest'] / 1000:.1f} seconds while entering your {label}.")
        elif t["back"] >= 3:
            lines.append(f"You deleted {t['back']} characters from your {label}.")
        elif t["keys"] >= 6 and t["ms"] / t["keys"] < 90:
            lines.append(f"Your {label} came out suspiciously fast. Rehearsed?")
        if len(lines) == 3:
            break
    return lines or ["Your typing was unremarkable. Suspiciously unremarkable."]


def threshold():
    """LIVING PART: the line between 'normal' and 'hesitant' is learned from the last 30 watched visitors
    (average + one standard deviation). The machine is never the same two days in a row.
    Returns (threshold, how many visitors it was learned from)."""
    recent = list(files.find({"hesitation": {"$exists": True}}, {"hesitation": 1, "_id": 0})
                  .sort("time", -1).limit(30))
    vals = [r["hesitation"] for r in recent]
    if not vals:
        return 60, 0  # nobody watched yet: the department's starting line
    return max(35, min(round(mean(vals) + pstdev(vals)), 85)), len(vals)


def mood_of_machine(limit):
    if limit < 45: return "PARANOID"
    if limit < 65: return "WATCHFUL"
    return "LENIENT"


def composite():
    """The 'Average Person', built ONLY from accepted entries (MongoDB query: status == accepted)."""
    ok = list(files.find({"status": "accepted"}, PUBLIC))
    avg = lambda k: round(mean(r[k] for r in ok), 1) if ok else None
    tally = lambda k: Counter(r[k].lower() for r in ok).most_common(8)
    return {"age": avg("age"), "sleep": avg("sleep"), "mood": avg("mood"),
            "occupations": tally("occupation"), "cities": tally("city"), "n": len(ok),
            "moods": [[str(m), sum(1 for r in ok if r["mood"] == m)] for m in range(1, 11)]}


# ---------- routes ----------
@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/submit")  # FETCH #1: the form + how it was typed -> saved permanently in MongoDB
def submit():
    p = request.get_json(silent=True) or {}
    try:
        e = {k: str(p.get(k, "")).strip()[:80] for k in ("name", "occupation", "city")}
        e["statement"] = str(p.get("statement", "")).strip()[:140]
        e["age"], e["sleep"], e["mood"] = int(float(p["age"])), float(p["sleep"]), int(float(p["mood"]))
    except (KeyError, ValueError, TypeError, OverflowError):
        return jsonify(error="Form incomplete. Fill every box (a lie counts as filling it)."), 400
    if not all(e[k] for k in ("name", "occupation", "city")):
        return jsonify(error="Name, occupation and city are required."), 400
    if not (0 <= e["age"] <= 120 and 0 <= e["sleep"] <= 24 and 1 <= e["mood"] <= 10):
        return jsonify(error="Even lies must fit on the form: age 0-120, sleep 0-24, mood 1-10."), 400

    accepted = list(files.find({"status": "accepted"}, PUBLIC))
    e["id"], e["time"] = uuid.uuid4().hex[:10], int(time.time())
    e["dirt"] = dirt_score(e, accepted)
    e["reasons"] = cleanse_reasons(e)

    # NEW: behavioural analysis
    e["typing"] = clean_typing(p.get("typing"))
    e["replay"] = clean_replay(p.get("replay"))
    e["hesitation"] = hesitation(e["typing"])
    e["accusations"] = accusations(e["typing"])
    limit, _ = threshold()  # computed BEFORE this file is added, from the people who came before
    if e["hesitation"] > limit:
        e["reasons"].append("hesitation above department average")

    e["status"] = "cleansed" if e["reasons"] else "accepted"
    e["label"], e["confidence"] = classify(e["id"])
    e["source"] = "mini-project-two"
    files.insert_one(e)

    session["mine"] = session.get("mine", [])[-20:] + [e["id"]]
    return jsonify(id=e["id"], dirt=e["dirt"], status=e["status"], label=e["label"],
                   confidence=e["confidence"], verdict=verdict(e["dirt"]), reasons=e["reasons"],
                   hesitation=e["hesitation"], threshold=limit, accusations=e["accusations"])


@app.get("/api/data")  # FETCH #2: the collective picture (same as Mini-Project One, now from MongoDB)
def data():
    rows = list(files.find({}, PUBLIC).sort("time", 1))
    limit, watched = threshold()
    return jsonify(
        composite=composite(),
        points=[{"id": r["id"], "mood": r["mood"], "age": r["age"], "sleep": r["sleep"], "status": r["status"],
                 "dirt": r["dirt"], "reasons": r.get("reasons", [])} for r in rows],
        statements=[r["statement"] for r in rows[-5:][::-1] if r.get("statement")],
        mine=session.get("mine", []), total=len(rows), cleansed=sum(r["status"] == "cleansed" for r in rows),
        threshold=limit, watched=watched, machine=mood_of_machine(limit),
    )


@app.get("/api/archive")  # FETCH #3 (NEW): search the archive with the visitor's own conditions
def archive():
    """Builds a MongoDB filter from the search form:
       q        -> occupation OR city contains the text ($regex, case-insensitive)
       status   -> accepted / cleansed
       min_dirt -> dirt score >= value ($gte)
       hesitant -> only files whose hesitation is above today's threshold ($gt)
       sort     -> newest / dirtiest / most hesitant"""
    query = {}
    q = request.args.get("q", "").strip()[:40]
    if q:
        pattern = {"$regex": re.escape(q), "$options": "i"}  # escape so visitors can't inject regex
        query["$or"] = [{"occupation": pattern}, {"city": pattern}]
    if request.args.get("status") in ("accepted", "cleansed"):
        query["status"] = request.args["status"]
    try:
        min_dirt = max(0, min(int(request.args.get("min_dirt", 0)), 100))
    except ValueError:
        min_dirt = 0
    if min_dirt:
        query["dirt"] = {"$gte": min_dirt}
    if request.args.get("hesitant") == "1":
        query["hesitation"] = {"$gt": threshold()[0]}

    sorts = {"newest": ("time", -1), "dirtiest": ("dirt", -1), "hesitant": ("hesitation", -1)}
    field, direction = sorts.get(request.args.get("sort"), sorts["newest"])
    found = list(files.find(query, PUBLIC).sort(field, direction).limit(40))
    return jsonify(count=files.count_documents(query), files=found, now=int(time.time()))


seed_from_json()

if __name__ == "__main__":
    app.run(debug=True, port=5050)
