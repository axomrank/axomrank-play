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
print(f"{len(out)} districts, map {W}x{H}, {len((OUT / 'districts/map.js').read_text()) // 1024} KB")
