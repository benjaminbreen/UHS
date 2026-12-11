# Sources: https://www2.census.gov/topics/genealogy/2010surnames/names.zip (Names_2010Census.csv) and https://libraryireland.com/matheson/report/contents.php (prov-{leinster,munster,ulster,connaught}.html).
# The 1890 births index letter pages (index-*.html) are read from the same matheson-dir.
# Run: python3 scripts/ancestry/build_tables.py Names_2010Census.csv matheson-dir   (writes src/content/ancestry/*.generated.json)
import csv, html, json, re, sys, unicodedata
from pathlib import Path

census_csv, matheson_dir = Path(sys.argv[1]), Path(sys.argv[2])
out = Path(__file__).resolve().parents[2] / "src/content/ancestry"

def pct(s):
    return 0.0 if s.strip().startswith("(") else float(s)

surnames = {}
with open(census_csv, newline="", encoding="utf-8", errors="replace") as f:
    for row in csv.DictReader(f):
        if len(surnames) >= 30000:
            break
        name = re.sub(r"[^a-z]", "", row["name"].lower())
        five = [pct(row[k]) for k in ("pctwhite", "pctblack", "pctapi", "pctaian", "pcthispanic")]
        total = sum(five)
        if not name or name in surnames or total <= 0:
            continue
        surnames[name] = [round(v * 100 / total) for v in five]
(out / "surnames.generated.json").write_text(json.dumps(surnames, separators=(",", ":")), encoding="utf-8")

def strip_prefix(name):
    name = unicodedata.normalize("NFD", name)
    name = "".join(c for c in name if not unicodedata.combining(c))
    name = re.sub(r"^(O['’‘`]\s*|Ma?c\s+|Ma?c(?=[A-Z]))", "", name.strip())
    return re.sub(r"[^a-z]", "", name.lower())

matheson = {}
for province in ("leinster", "munster", "ulster", "connaught"):
    page = (matheson_dir / f"prov-{province}.html").read_text(encoding="utf-8", errors="replace")
    key = "connacht" if province == "connaught" else province
    for row in re.findall(r"<tr><td><p>.*?</p></td><td><p>(.*?)</p></td></tr>", page, re.S)[1:]:
        text = html.unescape(re.sub(r"<[^>]+>", "", row)).replace("\xa0", " ")
        for entry in text.split(","):
            m = re.match(r"^\s*(.+?)\s+(\d+)\.?\s*$", entry)
            if not m:
                continue
            name = strip_prefix(m.group(1))
            if name:
                by = matheson.setdefault(name, {})
                by[key] = by.get(key, 0) + int(m.group(2))
index = set()
for page in sorted(matheson_dir.glob("index-*.html")):
    text = page.read_text(encoding="utf-8", errors="replace").split("Birth Indexes of 1890", 1)[-1]
    for name in re.findall(r'<div class="index-alt"><a href="[^"]+">([^<]+)</a>', text):
        key = strip_prefix(html.unescape(name))
        if key:
            index.add(key)
(out / "matheson.generated.json").write_text(json.dumps({"counts": matheson, "index": sorted(index)}, separators=(",", ":"), sort_keys=True), encoding="utf-8")
print(len(surnames), "census surnames,", len(matheson), "Matheson surnames,", len(index), "in the 1890 index")
