import raw from "./communities.json";
import { originHints, normalizeSurname, censusKey } from "./surname";
import { placeKeys, placeLabel } from "./places";

type Group = "w" | "b" | "a" | "i" | "h";
export type Community = Omit<(typeof raw)[number], "census"> & { census: Group };
export type Suggestion = { community: Community; p: number; reasons: string[] };

const COMMUNITIES = raw as Community[];
const GROUP_NAME: Record<Group, string> = { w: "white", b: "Black", a: "Asian or Pacific Islander", i: "American Indian or Alaska Native", h: "Hispanic" };
const FAMILY_NAME: Record<string, string> = {
  "scots-irish": "Scots-Irish", "anglo-american": "Anglo-American", "french-canadian": "French Canadian", "african-american": "African American",
  "gullah-geechee": "Gullah Geechee", "puerto-rican": "Puerto Rican", dine: "Diné", ashkenazi: "Ashkenazi Jewish", levantine: "Lebanese and Syrian",
  rusyn: "Rusyn and Ukrainian", sikh: "Punjabi Sikh", croatian: "Croatian and Slovene", "west-indian": "West Indian",
};
// Which families a spelling-pattern origin from originHints points to.
const ORIGIN_FAMILIES: Record<string, string[]> = {
  irish: ["irish"], scottish: ["scottish", "scots-irish"], english: ["english", "anglo-american"], spanish: ["mexican", "tejano", "hispano", "puerto-rican", "cuban", "dominican", "salvadoran"],
  portuguese: ["portuguese"], polish: ["polish"], greek: ["greek"], armenian: ["armenian"], japanese: ["japanese"], okinawan: ["okinawan"],
  scandinavian: ["swedish", "norwegian", "danish"], german: ["german"], "north-german": ["german", "danish"], finnish: ["finnish"], "south-slavic": ["croatian"], "german-or-ashkenazi": ["german", "ashkenazi"],
  italian: ["italian", "sicilian"], ukrainian: ["rusyn", "russian"], "east-slavic-or-jewish": ["ashkenazi", "russian", "rusyn"], "russian-or-bulgarian": ["russian"],
  lithuanian: ["lithuanian"],
};

// Applied when a community gets no surname evidence: a distinctive group is a poor guess for a name that does not fit it.
const NO_NAME_FIT: Record<string, number> = {
  armenian: 0.15, greek: 0.15, italian: 0.15, sicilian: 0.15, polish: 0.15, lithuanian: 0.15, rusyn: 0.15, japanese: 0.15, okinawan: 0.15, chinese: 0.15,
  korean: 0.15, filipino: 0.15, portuguese: 0.15, sikh: 0.15, czech: 0.15, dutch: 0.15, levantine: 0.15,
  finnish: 0.15, hungarian: 0.15, slovak: 0.15, croatian: 0.15, basque: 0.15, assyrian: 0.15, vietnamese: 0.15, hmong: 0.15, indian: 0.15,
  ashkenazi: 0.4, russian: 0.4, swedish: 0.4, norwegian: 0.4, danish: 0.4, haitian: 0.4, dominican: 0.4, salvadoran: 0.4, "west-indian": 0.4,
};
const an = (s: string) => (/^[aeiou]/i.test(s) ? "an" : "a");

const family = (c: Community) => c.key.split(":")[0];
const groupName = (c: Community) => FAMILY_NAME[family(c)] ?? family(c).replace(/^./, (s) => s.toUpperCase());
const irishProvince = (c: Community) => (family(c) === "irish" ? c.key.split(":")[1].split("-")[0] : null);
const cap = (s: string) => s.replace(/^./, (x) => x.toUpperCase());

export async function suggestAncestors(input: { surname: string; place?: string; decade?: number }): Promise<Suggestion[]> {
  const [{ default: census }, { default: matheson }] = await Promise.all([
    import("./surnames.generated.json"),
    import("./matheson.generated.json"),
  ]);
  const shares = (census as Record<string, number[]>)[censusKey(input.surname)];
  const irish = (matheson.counts as Record<string, Record<string, number>>)[normalizeSurname(input.surname).key];
  const irishIndexed = (matheson.index as string[]).includes(normalizeSurname(input.surname).key);
  const hints = originHints(input.surname);
  const keys = input.place ? placeKeys(input.place) : [];
  const name = input.surname.trim();

  const scored = COMMUNITIES.map((c) => {
    const reasons: string[] = [];

    let place = 1;
    let placed = false;
    if (keys.length) {
      let best: { weight: number; place: string; from: number } | null = null;
      for (const d of c.destinations) {
        if (!keys.includes(d.place)) continue;
        if (input.decade && (input.decade < d.from - 10 || input.decade > d.to + 10)) continue;
        if (!best || d.weight > best.weight) best = { weight: d.weight, place: d.place, from: d.from };
      }
      place = best?.weight ?? 0.02;
      placed = !!best;
      if (best && best.weight >= 0.03) {
        const when = input.decade ? ` in the ${Math.floor(input.decade / 10) * 10}s` : "";
        const group = groupName(c);
        reasons.push(`${cap(placeLabel(best.place))}${when} had ${best.weight >= 0.1 ? `a large ${group}` : `${an(group)} ${group}`} community`);
      }
    }

    let census_ = 0.2;
    if (shares) {
      const share = shares["wbaih".indexOf(c.census)] / 100;
      census_ = Math.max(0.01, share);
      if (share >= 0.5) reasons.push(`In the 2010 Census, ${Math.round(share * 100)}% of people named ${cap(name)} are ${GROUP_NAME[c.census]}`);
    }

    let evidence = 1, listed = false;
    if (!c.placeOnly) {
      if (irishProvince(c) && irishIndexed) {
        evidence = 2.5;
        reasons.push(`${cap(name)} appears in Ireland's 1890 birth registers`);
      }
      const { key } = normalizeSurname(input.surname);
      if (c.surnames.includes(key)) {
        listed = true;
        evidence = 1 + 3 * c.surnameStrength;
        reasons.push(`${cap(name)} is a common surname among ${groupName(c)} families`);
      }
      const province = irishProvince(c);
      if (province && irish) {
        const total = Object.values(irish).reduce((a, b) => a + b, 0);
        const share = (irish[province] ?? 0) / total;
        if (1 + 2 * share > evidence) {
          evidence = 1 + 2 * share;
          const top = Object.entries(irish).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([p]) => cap(p));
          reasons.push(`${cap(name)} is mostly in ${top.join(" and ")} in Ireland's 1890 birth records`);
        }
      }
      const hint = hints.find((h) => ORIGIN_FAMILIES[h.origin]?.includes(family(c)));
      if (hint && 1 + 2 * hint.weight > evidence) {
        evidence = 1 + 2 * hint.weight;
        reasons.push(`The spelling of ${cap(name)} (${hint.rule}) is typical of ${groupName(c)} names`);
      }
    }

    const named = evidence > 1;
    const supported = keys.length ? placed || named : named;
    return { community: c, named, score: place * census_ * evidence * (named ? 1 : NO_NAME_FIT[family(c)] ?? 1), reasons, supported, listed };
  }).filter((s) => s.supported);
  // Once some community lists the name, a guess that rests on the place alone is a weaker one.
  if (scored.some((s) => s.listed)) for (const s of scored) if (!s.named && !s.community.placeOnly) s.score *= 0.4;

  const total = scored.reduce((a, s) => a + s.score, 0);
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .filter((s, _, top) => s.score >= top[0].score / 5)
    .map((s) => ({
      community: s.community,
      p: Math.round((s.score / total) * 100) / 100,
      reasons: s.reasons.length ? s.reasons : ["Nothing in the name or place rules this out"],
    }));
}
