#!/usr/bin/env python3
"""Build play.axomrank.com: small learning games. Run: python3 build.py"""
import json, math, shutil
from pathlib import Path
ROOT = Path(__file__).parent; OUT = ROOT / "dist"
# Map names follow axomrank/assam-maps; display names and headquarters are added here and should be rechecked when districts change.
FIX = {"Kamrup  Metropolitan": "Kamrup Metropolitan", "South Salmara- Mankachar": "South Salmara-Mankachar", "West Karbi  Anglong": "West Karbi Anglong",
       "Shivsagar": "Sivasagar", "Karimganj": "Sribhumi"}
HQ = {"Bajali": "Pathsala", "Baksa": "Mushalpur", "Barpeta": "Barpeta", "Biswanath": "Biswanath Chariali", "Bongaigaon": "Bongaigaon", "Cachar": "Silchar",
  "Charaideo": "Sonari", "Chirang": "Kajalgaon", "Darrang": "Mangaldai", "Dhemaji": "Dhemaji", "Dhubri": "Dhubri", "Dibrugarh": "Dibrugarh", "Dima Hasao": "Haflong",
  "Goalpara": "Goalpara", "Golaghat": "Golaghat", "Hailakandi": "Hailakandi", "Hojai": "Hojai", "Jorhat": "Jorhat", "Kamrup Metropolitan": "Guwahati",
  "Kamrup": "Amingaon", "Karbi Anglong": "Diphu", "Sribhumi": "Karimganj", "Kokrajhar": "Kokrajhar", "Lakhimpur": "North Lakhimpur", "Majuli": "Garamur",
  "Morigaon": "Morigaon", "Nagaon": "Nagaon", "Nalbari": "Nalbari", "Sivasagar": "Sivasagar", "Sonitpur": "Tezpur", "South Salmara-Mankachar": "Hatsingimari",
  "Tamulpur": "Tamulpur", "Tinsukia": "Tinsukia", "Udalguri": "Udalguri", "West Karbi Anglong": "Hamren"}
NOTE = {"Sribhumi": "Renamed from Karimganj in 2024."}
fs = json.loads((ROOT / "data/districts-simple.geojson").read_text())["features"]
rings = lambda g: [r for poly in (g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]) for r in poly[:1]]
pts = [p for f in fs for r in rings(f["geometry"]) for p in r]
lon0, lon1 = min(p[0] for p in pts), max(p[0] for p in pts); lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
k = math.cos(math.radians((lat0 + lat1) / 2)); W = 1000; S = W / ((lon1 - lon0) * k); H = round((lat1 - lat0) * S)
xy = lambda p: (round((p[0] - lon0) * k * S, 1), round((lat1 - p[1]) * S, 1))
out = []
for f in fs:
    name = FIX.get(f["properties"]["name"], f["properties"]["name"])
    d = " ".join("M" + " L".join(f"{x},{y}" for x, y in map(xy, r)) + "Z" for r in rings(f["geometry"]))
    out.append({"name": name, "hq": HQ[name], "note": NOTE.get(name, ""), "d": d})
assert len(out) == 35 and all(o["hq"] for o in out)
shutil.rmtree(OUT, ignore_errors=True); shutil.copytree(ROOT / "static", OUT)
(OUT / "districts/map.js").write_text("window.MAP=" + json.dumps({"w": W, "h": H, "districts": sorted(out, key=lambda o: o["name"])}, separators=(",", ":")) + ";")
shutil.copytree(ROOT / "assets", OUT / "assets"); (OUT / ".nojekyll").write_text("")

# ---- Map Master packs (same projection as the districts map)
def simplify(pts, tol):
    """Douglas-Peucker on projected points."""
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
    i, dmax = 0, 0
    for k in range(1, len(pts) - 1):
        d = abs(dy * pts[k][0] - dx * pts[k][1] + x2 * y1 - y2 * x1) / L
        if d > dmax: i, dmax = k, d
    if dmax <= tol: return [pts[0], pts[-1]]
    return simplify(pts[:i + 1], tol)[:-1] + simplify(pts[i:], tol)
drf = json.loads((ROOT / "data/rivers-refineries.geojson").read_text())["features"]
RIVER_NAME = {"SonKosh\xa0": "Sankosh", "Teok River": "Teok", "Pachoni River": "Pachoni", "Puthimari/ Bornadi": "Puthimari / Bornadi", "Dhansiri(S)/Doyang": "Dhansiri (South) / Doyang"}
rivers = []
for f in drf:
    n = f["properties"].get("name", "")
    if not f["properties"].get("folder_path", "").endswith("Assam Rivers") or n.startswith("Line ") or n == "Dihang": continue
    pts = simplify([xy(c) for c in f["geometry"]["coordinates"]], 1.2)
    rivers.append({"name": RIVER_NAME.get(n, n).strip(), "d": "M" + " L".join(f"{x},{y}" for x, y in pts)})
REF = {"Indian Oil Corporation Ltd Digboi Refinery": ("Digboi Refinery", "Tinsukia district · oldest refinery in Asia (1901)"), "Numaligarh Refinery Limited": ("Numaligarh Refinery", "Golaghat district"),
       "Guwahati Refinery (IOCL)": ("Guwahati Refinery", "Noonmati, Guwahati · 1962"), "Indian Oil Corporation Ltd Bongaigaon Refinery": ("Bongaigaon Refinery", "Bongaigaon district")}
refs = [dict(zip(("name", "info"), REF[f["properties"]["name"]]), p=xy(f["geometry"]["coordinates"])) for f in drf if f["properties"].get("name") in REF]
TEMPLES = {"Kamakhya": ("Kamakhya Temple", "Nilachal Hill, Guwahati"), "Umananda Temple": ("Umananda Temple", "Peacock Island in the Brahmaputra, Guwahati"),
  "Navagraha Temple": ("Navagraha Temple", "Chitrachal Hill, Guwahati"), "Basistha Temple": ("Basistha Temple", "Guwahati"), "Shri Shri Hayagriva Madhav Temple": ("Hayagriva Madhava Temple", "Hajo"),
  "Madan Kamdev Temple": ("Madan Kamdev", "Baihata Chariali, Kamrup"), "Mahabhairab Temple": ("Mahabhairab Temple", "Tezpur"), "Siva Dol": ("Sivadol", "Sivasagar"),
  "Tamresari Temple": ("Tamreswari Temple", "near Sadiya"), "Rudreswar Devalaya": ("Rudreswar Devalaya", "North Guwahati"), "Da Parbatia Temple": ("Da Parbatia", "near Tezpur"),
  "Deopahar Archaeological Site": ("Deopahar", "near Numaligarh, Golaghat"), "Doul Govinda Mandir": ("Doul Govinda Temple", "North Guwahati"),
  "Shri Shri Aswaklanta Temple": ("Aswaklanta Temple", "North Guwahati"), "Shukreswar Devalay": ("Sukreswar Temple", "Guwahati")}
tf = json.loads((ROOT / "data/assam-temples.geojson").read_text())["features"]
temples = [dict(zip(("name", "info"), TEMPLES[f["properties"]["name"]]), p=xy(f["geometry"]["coordinates"])) for f in tf if f["properties"]["name"] in TEMPLES]
# National parks: approximate centres, added by AxomRank (no layer in assam-maps)
NP = [("Kaziranga", 26.65, 93.37, "Golaghat and Nagaon · one-horned rhino · World Heritage Site"), ("Manas", 26.72, 91.0, "Baksa and Chirang · World Heritage Site"),
      ("Nameri", 26.93, 92.83, "Sonitpur"), ("Orang (Rajiv Gandhi Orang)", 26.55, 92.32, "Darrang and Sonitpur"), ("Dibru-Saikhowa", 27.66, 95.4, "Tinsukia"),
      ("Dehing Patkai", 27.28, 95.53, "Dibrugarh and Tinsukia · became a national park in 2021"), ("Raimona", 26.66, 89.98, "Kokrajhar · became a national park in 2021")]
parks = [{"name": n, "info": i, "p": xy((lo, la))} for n, la, lo, i in NP]
packs = {"rivers": {"title": "Rivers", "kind": "line", "items": rivers}, "parks": {"title": "National parks", "kind": "point", "items": parks, "note": "Locations are approximate."},
         "temples": {"title": "Temples", "kind": "point", "items": temples}, "refineries": {"title": "Oil refineries", "kind": "point", "items": refs}}
(OUT / "mapmaster").mkdir(exist_ok=True)
(OUT / "mapmaster/map.js").write_text("window.MM=" + json.dumps({"w": W, "h": H, "base": [o["d"] for o in out], "packs": packs}, ensure_ascii=False, separators=(",", ":")) + ";")
print({k: len(v["items"]) for k, v in packs.items()}, f'{len((OUT / "mapmaster/map.js").read_text()) // 1024} KB')

# PYQ-based tools: data from prep_pyq.py
(OUT / "planner/planner-data.js").write_text("window.PLANNER=" + (ROOT / "data/planner.json").read_text() + ";")
(OUT / "repeats/repeats-data.js").write_text("window.REPEATS=" + (ROOT / "data/repeats.json").read_text() + ";")
print(f"{len(out)} districts, map {W}x{H}, {len((OUT / 'districts/map.js').read_text()) // 1024} KB")
