"""Pack the Yale Bright Star Catalogue (V/50, 5th revised ed., Hoffleit & Warren 1991) for the night sky.

Usage: python3 scripts/pack-stars.py <bsc5.tsv>
The table comes from VizieR: asu-tsv?-source=V/50/catalog, columns HR Name RAJ2000 DEJ2000 Vmag B-V pmRA pmDE.
"""
import json, re, sys

FAINTEST = 5.4
rows = []
for line in open(sys.argv[1], encoding="ascii"):
    f = line.rstrip("\n").split("\t")
    if len(f) != 8 or not f[0].strip().isdigit():
        continue
    name, ra, dec, mag = f[1], f[2].split(), f[3].split(), float(f[4])
    if mag > FAINTEST or not ra:
        continue
    a = (int(ra[0]) + int(ra[1]) / 60 + float(ra[2]) / 3600) * 15
    d = (abs(int(dec[0])) + int(dec[1]) / 60 + int(dec[2]) / 3600) * (-1 if dec[0][0] == "-" else 1)
    m = re.match(r"\s*(\d+)?\s*([A-Z][a-z]{1,2})?\s*(\d)?\s*([A-Z][A-Za-z]{2})\s*$", name)
    key = ""
    if m:
        flam, greek, n, con = m.groups()
        key = f"{greek}{n or ''} {con}" if greek else f"{flam} {con}"
    num = lambda s: float(s) if s.strip() else 0.0
    rows.append([round(a * 1e4), round(d * 1e4), round(mag * 100), round((num(f[5]) if f[5].strip() else 0.4) * 100),
                 round(num(f[6]) * 1000), round(num(f[7]) * 1000), key])
rows.sort(key=lambda r: r[2])
out = {"source": "Yale Bright Star Catalogue, 5th revised edition (Hoffleit & Warren 1991), VizieR V/50",
       "units": "J2000 right ascension and declination in 1e-4 degrees, magnitude and B-V in 1e-2, proper motion in milliarcseconds a year, designation",
       "stars": rows}
path = "src/content/sky/stars.generated.json"
with open(path, "w") as fh:
    fh.write(json.dumps(out, separators=(",", ":")).replace("],[", "],\n["))
print(len(rows), "stars;", sum(1 for r in rows if r[6]), "named")
