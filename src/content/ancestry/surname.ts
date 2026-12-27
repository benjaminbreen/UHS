export type Prefix = "o" | "mac" | "de" | null;
export type OriginHint = { origin: string; weight: number; rule: string };

const PARTICLE_WORDS = new Set(["de", "del", "la", "las", "los", "della", "da", "das", "do", "dos", "du", "des", "di", "y"]);
// Words that start with "mac" but are not Gaelic Mac names.
const NOT_MAC = new Set(["machado", "macchi", "macchia", "machin", "machen", "macario", "macri", "macek", "machala", "machuca"]);

function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’ʼ`´]/g, "'")
    .trim();
}

export function normalizeSurname(raw: string): { key: string; prefix: Prefix } {
  let s = fold(raw);
  let prefix: Prefix = null;

  // CamelCase particles and Mac only count when the next letter is a capital: DeLuca, DaSilva, MacDonald.
  const camelDe = s.match(/^(Della|Dos|Del|Des|De|Da|Di|Du)(?=[A-Z])/);
  const camelMac = s.match(/^(Mac|Mc)(?=[A-Z])/);
  if (camelDe) {
    prefix = "de";
    s = s.slice(camelDe[1].length);
  } else if (camelMac) {
    prefix = "mac";
    s = s.slice(camelMac[1].length);
  }
  s = s.toLowerCase();

  if (!prefix) {
    let m: RegExpMatchArray | null;
    if ((m = s.match(/^o(?:'\s*|\s+)(?=[a-z])/))) {
      prefix = "o";
      s = s.slice(m[0].length);
    } else if ((m = s.match(/^ma?c(?:'\s*|\s+)(?=[a-z])/))) {
      prefix = "mac";
      s = s.slice(m[0].length);
    } else if ((m = s.match(/^mc(?=[a-z]{2})/))) {
      prefix = "mac";
      s = s.slice(m[0].length);
    } else if (/^mac[a-z]{4,}/.test(s) && !NOT_MAC.has(s.split(/[\s-]/)[0])) {
      prefix = "mac";
      s = s.slice(3);
    } else if ((m = s.match(/^(?:de\s+la[s]?|de\s+los|della|del|des|de|das|dos|da|do|du|di)\s+(?=[a-z])/) ?? s.match(/^d'\s*(?=[a-z])/))) {
      prefix = "de";
      s = s.slice(m[0].length);
    }
  }

  const words = s.split(/[\s\-]+/).filter(Boolean);
  const kept = words.filter((w, i) => i === 0 || !PARTICLE_WORDS.has(w.replace(/'$/, "")));
  const key = kept.join("").replace(/[^a-z]/g, "");
  return { key, prefix };
}

// A string made only of Hepburn-romanised Japanese syllables.
const MORA = "(?:(?:kk|ss|tt|pp|tch)?(?:ky|gy|sh|ch|ny|hy|by|py|my|ry|ts|[kgsztdnhbpmyrwjf])?[aiueo]|n(?![aiueoy])|m(?=[bpm]))";
const JAPANESE_SHAPE = new RegExp(`^${MORA}+$`);
const JAPANESE_STRONG = /(moto|mura|yama|kawa|gawa|hashi|bashi|shita|saki|zaki|shima|jima|hara|bara|mori|uchi|guchi|kami|gami|naka|sawa|zawa|numa|tani|nishi|kubo|ishi|hata|bata|oka|kura|gura|fuji|matsu|sugi)$/;
const JAPANESE_WEAK = /(da|ta|no|to|ki|gi|ka|be|ue)$/;

type Rule = { test: (key: string, prefix: Prefix) => boolean; hints: [string, number][]; rule: string };

const ARMENIAN_FALSE = new Set(["brian", "bryan", "ryan", "julian", "christian", "adrian", "vivian", "lillian", "killian", "kilian", "gillian", "damian", "fabian", "marian", "dorian", "florian", "trojan"]);

const RULES: Rule[] = [
  { rule: "O' prefix", test: (_k, p) => p === "o", hints: [["irish", 0.9]] },
  { rule: "Mac/Mc prefix", test: (_k, p) => p === "mac", hints: [["scottish", 0.5], ["irish", 0.45]] },
  { rule: "-opoulos/-poulos", test: (k) => /poulos$/.test(k), hints: [["greek", 0.95]] },
  { rule: "-akis/-idis/-ides/-akos/-oglou", test: (k) => /(akis|idis|ides|iadis|akos|oglou)$/.test(k) && k.length >= 6, hints: [["greek", 0.8]] },
  { rule: "-oglu", test: (k) => /oglu$/.test(k), hints: [["turkish", 0.7]] },
  { rule: "-ian/-yan", test: (k) => /[^aeiou](ian|yan)$|jian$/.test(k) && k.length >= 6 && !ARMENIAN_FALSE.has(k), hints: [["armenian", 0.85]] },
  { rule: "-ez", test: (k) => /ez$/.test(k) && k.length >= 4, hints: [["spanish", 0.85]] },
  { rule: "-es where Spanish has -ez (Fernandes, Rodrigues, Soares)", test: (k) => /(ndes|rigues|nriques|aes|oes|ares|ires|eves|nunes|antunes|gomes|lopes|alves|marques)$/.test(k) && k.length >= 5, hints: [["portuguese", 0.8]] },
  { rule: "-eira/-eiro", test: (k) => /eir[ao]$/.test(k), hints: [["portuguese", 0.75]] },
  { rule: "-inho/-inha", test: (k) => /inh[ao]$/.test(k), hints: [["portuguese", 0.8]] },
  { rule: "-czyk/-czak/-wicz", test: (k) => /(czyk|czak|wicz|wiecz)$/.test(k), hints: [["polish", 0.85]] },
  { rule: "-ski/-ska/-cki/-cka/-dzki", test: (k) => /(sk|ck|dzk)[ia]$/.test(k) && k.length >= 5, hints: [["polish", 0.75]] },
  { rule: "-sky/-skiy", test: (k) => /sk(y|iy|yi)$/.test(k) && k.length >= 5, hints: [["east-slavic-or-jewish", 0.55]] },
  { rule: "-enko", test: (k) => /enko$/.test(k), hints: [["ukrainian", 0.85]] },
  { rule: "-ov/-ev/-ova/-eva", test: (k) => /[^aeiou](ov|ev|ova|eva)$/.test(k) && k.length >= 5, hints: [["russian-or-bulgarian", 0.55]] },
  { rule: "-ic/-ich/-vic", test: (k) => /[^aeiou](ic|ich)$/.test(k) && k.length >= 5, hints: [["south-slavic", 0.5]] },
  { rule: "-auskas/-aitis/-ius", test: (k) => /(auskas|aitis|evicius|avicius)$/.test(k), hints: [["lithuanian", 0.9]] },
  { rule: "-nen", test: (k) => /[aeiouy]nen$/.test(k), hints: [["finnish", 0.85]] },
  { rule: "-dottir", test: (k) => /dottir$/.test(k), hints: [["icelandic", 0.95]] },
  { rule: "-sson", test: (k) => /sson$/.test(k), hints: [["scandinavian", 0.8]] },
  { rule: "-sen", test: (k) => /[^s]sen$/.test(k) && k.length >= 5, hints: [["scandinavian", 0.65], ["north-german", 0.2]] },
  { rule: "-son (weak: English, Scottish or anglicised Scandinavian)", test: (k) => /[^s]son$/.test(k) && k.length >= 5, hints: [["english", 0.25], ["scandinavian", 0.15]] },
  { rule: "-ucci/-elli/-etti/-acci", test: (k) => /(ucci|elli|etti|acci|ozzi)$/.test(k), hints: [["italian", 0.8]] },
  { rule: "-ini/-ino", test: (k) => /[^aeiou]in[io]$/.test(k) && k.length >= 6, hints: [["italian", 0.45]] },
  { rule: "-mann", test: (k) => /mann$/.test(k), hints: [["german", 0.6]] },
  { rule: "-berg/-stein/-baum/-feld/-thal", test: (k) => /(berg|stein|baum|feld|thal)$/.test(k), hints: [["german-or-ashkenazi", 0.5]] },
  { rule: "-shiro/-bukuro (Okinawan)", test: (k) => JAPANESE_SHAPE.test(k) && /(shiro|bukuro|gusuku)$/.test(k), hints: [["okinawan", 0.6], ["japanese", 0.3]] },
  { rule: "Japanese syllables with a common place ending (-moto, -mura, -yama, -kawa...)", test: (k) => JAPANESE_SHAPE.test(k) && JAPANESE_STRONG.test(k) && k.length >= 5, hints: [["japanese", 0.85]] },
  { rule: "Japanese syllables with a short ending (-da, -ta, -no...); Spanish and Italian names can match", test: (k) => JAPANESE_SHAPE.test(k) && !JAPANESE_STRONG.test(k) && JAPANESE_WEAK.test(k) && k.length >= 4, hints: [["japanese", 0.3]] },
];

export function originHints(raw: string): OriginHint[] {
  const { key, prefix } = normalizeSurname(raw);
  if (!key) return [];
  const out: OriginHint[] = [];
  for (const r of RULES) {
    if (!r.test(key, prefix)) continue;
    for (const [origin, weight] of r.hints) out.push({ origin, weight, rule: r.rule });
  }
  return out.sort((a, b) => b.weight - a.weight);
}


// The Census table's spelling: letters only, prefixes kept (OBRIEN, DELACRUZ).
export function censusKey(raw: string): string {
  return fold(raw).toLowerCase().replace(/[^a-z]/g, "");
}
