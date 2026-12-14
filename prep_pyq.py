#!/usr/bin/env python3
"""Make data/planner.json and data/repeats.json from a local assam-exam-pyq checkout (env PYQ).
Run after the PYQ dataset changes: python3 prep_pyq.py && python3 build.py"""
import csv, json, os, re, collections
from pathlib import Path
ROOT = Path(__file__).parent
PYQ = Path(os.environ.get("PYQ", ROOT.parent / "assam-exam-pyq"))
rows = list(csv.DictReader(open(PYQ / "dataset/analysis/classified.csv", encoding="utf-8")))

def family(e):  # same grouping as assam-exam-pyq/pipeline/analysis/metrics.py
    if e == "ADRE": return "ADRE (Grade III/IV)"
    if e == "APSC-CCE-Prelims": return "APSC CCE Prelims"
    if e.startswith("Assam-Police"): return "Assam Police"
    if e in ("TET", "HS-TET", "TET-cum-Recruitment"): return "Teacher eligibility"
    if "BEd" in e: return "B.Ed entrance"
    if e in ("DHS-Grade-III", "DME"): return "Health (DHS/DME)"
    if e in ("Gauhati-High-Court-JAA", "Secretariat-JAA", "APSC-Junior-Administrative-Assistant", "APSC-Stenographer", "APSC-Computer-Operator", "APSC-Grade-IV"): return "Clerical & court"
    if e.startswith("APSC-"): return "APSC departmental posts"
    return "Other state bodies"

# ---- planner: General-scope subtopic counts per family, with recency
gen = [r for r in rows if r["scope"] == "General"]
fam = collections.defaultdict(list)
for r in gen: fam[family(r["exam"])].append(r)
planner = {}
for f, rs in fam.items():
    papers = {(r["exam"], r["cycle"], r["paper"]) for r in rs}
    years = sorted({int(r["cycle"]) for r in rs if r["cycle"].isdigit()})
    recent = set(years[-3:])
    c = collections.Counter((r["subject"], r["topic"], r["subtopic"]) for r in rs)
    cr = collections.Counter((r["subject"], r["topic"], r["subtopic"]) for r in rs if r["cycle"].isdigit() and int(r["cycle"]) in recent)
    nrec = sum(cr.values()) or 1
    items = [{"s": s, "t": t, "st": st, "n": n, "pct": round(100 * n / len(rs), 2), "rec": round(100 * cr[(s, t, st)] / nrec, 2)}
             for (s, t, st), n in c.items() if st and n >= 2]
    items.sort(key=lambda x: -(x["pct"] + x["rec"]))
    planner[f] = {"questions": len(rs), "papers": len(papers), "years": [years[0], years[-1]] if years else [], "topics": items}

# ---- repeats: the same (or nearly the same, >= 85% similar) question with the same correct answer in 2+ exam cycles
from difflib import SequenceMatcher
norm = lambda s: re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()
GENERIC = re.compile(r"^(which of the following|consider the following|match|choose|select|find|identify|pick|what is the|read the|fill in|in the following|the following)\b.{0,40}$")
by_ans = collections.defaultdict(list)
for r in rows:
    q = norm(r["question"]); a = (r["answer"] or "").strip().upper()
    if len(q) < 18 or GENERIC.match(q) or a not in ("A", "B", "C", "D") or sum(bool(norm(r[k])) for k in "abcd") < 4: continue
    ans = norm(r["abcd"["ABCD".index(a)]])
    if ans: by_ans[ans].append((q, r))
repeats = []
for ans, items in by_ans.items():
    used = [False] * len(items)
    for i, (qi, ri) in enumerate(items):
        if used[i]: continue
        grp = [ri]; used[i] = True
        for j in range(i + 1, len(items)):
            qj, rj = items[j]
            if not used[j] and (qj == qi or SequenceMatcher(None, qi, qj).ratio() >= 0.85):
                grp.append(rj); used[j] = True
        cycles = {(r["exam"], r["cycle"]) for r in grp}
        if len(cycles) < 2: continue
        r0 = grp[-1]; opts = [r0[k] for k in "abcd"]
        repeats.append({"q": r0["question"], "o": opts, "a": [norm(o) for o in opts].index(ans), "s": r0["subject"], "t": r0["subtopic"] or r0["topic"],
                        "times": len(cycles), "where": sorted({f'{e.replace("-", " ")} {c}' for e, c in cycles})})
repeats.sort(key=lambda x: (-x["times"], x["s"]))
(ROOT / "data/planner.json").write_text(json.dumps(planner, ensure_ascii=False, separators=(",", ":")))
(ROOT / "data/repeats.json").write_text(json.dumps(repeats, ensure_ascii=False, separators=(",", ":")))
print({f: (v["questions"], len(v["topics"])) for f, v in planner.items()})
print("repeats", len(repeats), collections.Counter(r["times"] for r in repeats).most_common(6), collections.Counter(r["s"] for r in repeats).most_common(8))
