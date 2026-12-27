// Towns and cities of the travel gazetteer that a start prompt can name, for
// the places the prompt gazetteer lacks: Uruk, Babylon, Carthage, Pompeii.
// Run after scripts/prepare-settlements.py: node scripts/prepare-historic-places.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const at = (path) => new URL(`../src/content/geography/${path}`, import.meta.url);
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const known = new Set(
  JSON.parse(readFileSync(at("places.generated.json"), "utf8")).flatMap((p) => [p.name, ...p.aliases]).map(norm),
);
const rows = [];
for (const file of readdirSync(at("travel/generated/settlements/")).sort((a, b) => parseInt(a) - parseInt(b)))
  for (const [lon, lat, name, phases, source] of JSON.parse(readFileSync(at(`travel/generated/settlements/${file}`), "utf8"))) {
    // Authored, Chandler, Pleiades and al-Thurayya rows are dated from evidence;
    // Wikidata and GeoNames are modern towns whose names would shadow older ones.
    const trust = "acpt".indexOf(source);
    const rank = Math.max(...phases.filter((_, k) => k % 2));
    // Pleiades does not rank its places, so Sparta and Delphi come through as villages.
    if (trust >= 0 && (rank >= 2 || source === "p") && norm(name).length >= 4 && !known.has(norm(name))) rows.push([trust, name, lon, lat, phases]);
  }
rows.sort((a, b) => a[0] - b[0]);
writeFileSync(at("historic-places.generated.json"), `[\n${rows.map(([, ...row]) => JSON.stringify(row)).join(",\n")}\n]\n`);
console.log(`${rows.length} historic places`);
