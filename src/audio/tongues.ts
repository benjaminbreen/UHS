import { languageWindow } from "../content/history/languages";

/** What a language family sounds like from across a street: its commonest
 * sounds, how syllables are built, and how pitch and time move. Typological
 * sketches for wordless speech, not phonologies; no real words are in here.
 * Sounds are listed commonest first, and picked in that proportion. */
export interface Tongue {
  /** Consonants that open a syllable, and clusters written "s.t". */
  onset: string;
  cluster?: string;
  clusters?: number;
  /** A list of two sets is vowel harmony: a word keeps to one of them. */
  vowels: string | [string, string];
  coda?: string;
  /** How often a syllable is closed, opens on a vowel, or has a long vowel. */
  closed?: number;
  bare?: number;
  long?: number;
  /** Syllables to a word. */
  words: [number, number];
  /** Syllables a second in easy talk. */
  rate: number;
  /** "stress" squeezes the weak syllables and blurs their vowels. */
  beat: "even" | "stress";
  stress?: "first" | "penult" | "last" | "free";
  /** Lexical tones as pitch paths in semitones. */
  tones?: number[][];
  /** Semitones a stressed syllable rises, and how far a phrase sinks. */
  lift: number;
  fall: number;
}

const romance: Tongue = {
  onset: "s d k t l n r p m b v ɾ tʃ g f ʎ", cluster: "p.r t.r k.r g.r b.l s.t s.p", clusters: 0.12,
  vowels: "a e o i u ɛ ɔ", coda: "n s r l", closed: 0.25, bare: 0.1,
  words: [1, 4], rate: 7, beat: "even", stress: "penult", lift: 3.5, fall: 4,
};
const germanic: Tongue = {
  onset: "d t n h s v r b m l f g k ʃ j ts", cluster: "s.t ʃ.t f.r g.r b.r k.l ʃ.p t.r", clusters: 0.25,
  vowels: "ə a ɪ e ɛ i o ʊ u ɔ y ø", coda: "n t r s x ç l m k f", closed: 0.6, bare: 0.12, long: 0.2,
  words: [1, 3], rate: 5.8, beat: "stress", stress: "first", lift: 4, fall: 5,
};
const semitic: Tongue = {
  onset: "l m b ʔ n r k t h ʕ ħ d s q f j w ʃ x ɣ z", vowels: "a i u a æ e", coda: "n l r m t h b s ħ", closed: 0.45, long: 0.3,
  words: [2, 4], rate: 6, beat: "stress", stress: "penult", lift: 3.5, fall: 4,
};
const turkic: Tongue = {
  onset: "d k l m b s t j n g ʃ tʃ r q", vowels: ["e i ø y", "a ɯ o u"], coda: "n r l k m z t ʃ", closed: 0.5, bare: 0.12,
  words: [2, 5], rate: 6.8, beat: "even", stress: "last", lift: 3, fall: 3,
};
const isolate: Tongue = {
  onset: "t k r n d b s l g tʃ ts m ʃ", vowels: "a e i u o a", coda: "n r s k l", closed: 0.35, bare: 0.2,
  words: [2, 4], rate: 6.3, beat: "even", stress: "penult", lift: 3, fall: 3,
};
const indic: Tongue = {
  onset: "k h t m s n r b p d j l ʈ g dʒ kh ɖ bɦ th tʃ dɦ ʃ", cluster: "p.r t.r s.t k.j", clusters: 0.06,
  vowels: "ə a e i o u ɪ ʊ ã", coda: "n r m t s ɳ k l", closed: 0.35, bare: 0.08, long: 0.3,
  words: [1, 4], rate: 6.5, beat: "even", stress: "penult", lift: 3, fall: 3,
};
const austronesian: Tongue = {
  onset: "n m k t b s l p d r g ŋ h j dʒ", vowels: "a a i u ə e o", coda: "n ŋ k t r h s", closed: 0.35, bare: 0.1,
  words: [2, 4], rate: 6.6, beat: "even", stress: "penult", lift: 2.5, fall: 3,
};
const westAfrican: Tongue = {
  onset: "k n m b l w d t s f j g gb kp ɲ p", cluster: "n.d m.b ŋ.g", clusters: 0.12,
  vowels: "a i e o u ɛ ɔ ã ĩ", bare: 0.14, words: [1, 3], rate: 6.6, beat: "even",
  tones: [[3, 3], [-2, -2.5], [0.5, 0.5], [3, -2], [-2, 3]], lift: 0, fall: 5,
};
const mesoTonal: Tongue = {
  onset: "n t k r l s ts tʃ j b d g w ʃ ɲ", cluster: "n.d n.g ʃ.t", clusters: 0.1,
  vowels: "a i e u o ã ĩ", coda: "ʔ n", closed: 0.35, words: [1, 3], rate: 6, beat: "even",
  tones: [[3, 3], [0, 0], [-3, -3], [-2, 2.5], [2.5, -2]], lift: 1, fall: 3,
};
const mandarin: Tongue = {
  onset: "ʂ t j k l tɕ ɕ n m x p ts tʂ kh th tɕh w f tsh tʂh", vowels: "ə i a u ai ou ɤ ei au y ia uo",
  coda: "n ŋ", closed: 0.4, bare: 0.06, words: [1, 2], rate: 5.2, beat: "even",
  tones: [[4, 4], [-1, 4], [-2, -4, 0], [5, -4], [0, -1]], lift: 1, fall: 3,
};

export const tongues = {
  romance,
  latin: { ...romance, onset: "t s k r m d n l p v kw f b g h", vowels: "a e i u o e", coda: "s m t r n k", closed: 0.45, long: 0.25, rate: 6.2 },
  portuguese: { ...romance, onset: "d k s t p m ɾ v l n b ʃ ʒ g f ʁ", vowels: "ə a u e i õ ã ɐ ɛ ĩ", coda: "ʃ ɾ ɫ", beat: "stress", stress: "penult", rate: 6.6 },
  french: { ...romance, onset: "d l s k p t m n ʁ v ʒ b f ʃ g", vowels: "ə e a i ɛ y ã o õ ø u ɔ", coda: "ʁ t l z s k", closed: 0.22, stress: "last", lift: 2.5, fall: 2 },
  germanic,
  english: { ...germanic, onset: "ð h t w s d m b f n j k l ɹ p g ʃ θ", cluster: "s.t p.ɹ t.ɹ g.ɹ f.ɹ b.l", vowels: "ə ɪ ə ɛ æ i ai ei ou ʌ ɔ u ɑ ʊ", coda: "n t d s z r l k m v ŋ", rate: 6 },
  norse: { ...germanic, vowels: "a ə e i ɛ o y ø u ɔ", coda: "r n t k l s ð", tones: [[-1, 3], [3, -2, 2]], lift: 2, rate: 5.9 },
  celtic: { ...germanic, onset: "k g d b s m n l ɾ x t f h v ɣ ʃ", cluster: "k.r g.l s.k b.r", clusters: 0.18, vowels: "ə a i u e o ɛ ai", coda: "x n r s l d ɣ ʃ", rate: 6.2, lift: 4.5 },
  slavic: {
    onset: "n v s p t k d m r l j z b x ʃ ʒ ts tʃ g ʂ", cluster: "p.r s.t v.z k.r z.d s.v p.ʃ m.n s.l", clusters: 0.28,
    vowels: "a o ə i e ɨ u ɛ", coda: "t j l n m x s v k ʃ", closed: 0.4, bare: 0.08, words: [1, 4], rate: 6.2, beat: "stress", stress: "free", lift: 4, fall: 5,
  },
  greek: { ...romance, onset: "t s n k p m r l θ ð j ɣ f x v", cluster: "s.t p.r k.s t.r s.k", vowels: "i e a o i u", coda: "s n s r", closed: 0.3, bare: 0.16, rate: 7.4, stress: "free" },
  semitic,
  ethiopic: { ...semitic, onset: "n l t w m k b s j r d g h ʃ t' k' tʃ' ʔ", vowels: "ə a ɨ e i u o", stress: "free", lift: 2, rate: 6.4 },
  iranian: {
    onset: "m d b n r s h k t z ʃ x v j g dʒ q f", vowels: "æ e ɑ i o u", coda: "n r m d s t z ʃ x", closed: 0.42, bare: 0.08, long: 0.2,
    words: [1, 4], rate: 6.6, beat: "even", stress: "last", lift: 3.5, fall: 3,
  },
  indic,
  protoIndoEuropean: { ...indic, onset: "t s d h k n m r w p kw l j dɦ bɦ gɦ x g", cluster: "s.t p.r t.r d.w s.m k.l", clusters: 0.22, vowels: "e o e i u a", coda: "s n t r m x l", closed: 0.5, words: [1, 3], stress: "free", lift: 4.5, rate: 6 },
  dravidian: { ...indic, onset: "k n p t m v r l ɳ ʈ tʃ j ŋ ɖ g ɭ", cluster: "k.k t.t n.d ʈ.ʈ m.b", clusters: 0.22, vowels: "a i u ɛ a o e", coda: "n ɭ m r l", closed: 0.25, long: 0.25, words: [2, 5], rate: 7.4, stress: "first", lift: 2.5 },
  turkic,
  mongolic: { ...turkic, onset: "x t b j n g s d m ɬ r ts tʃ dʒ", coda: "n x r g ɬ s t", stress: "first", long: 0.25 },
  uralic: { ...turkic, onset: "t s n k m v l h j p r", vowels: ["e i æ ø y", "a o u i e"], coda: "n s t l k r", closed: 0.45, long: 0.25, stress: "first", rate: 6.7, fall: 4 },
  mandarin,
  cantonese: { ...mandarin, onset: "k h j l m ts t s p w ŋ f kh tsh th n kw", vowels: "a i ɔ ou ei ɛ ai y u ɐ ou", coda: "ŋ n k m t p", closed: 0.6, tones: [[4, 4], [0, 3], [1, 1], [-2, -5], [-3, 0], [-2, -2]], rate: 5.6 },
  oldChinese: { ...mandarin, onset: "k t l p m g d n s r ʔ ŋ b kh ts h", cluster: "k.r p.r s.l g.r", clusters: 0.15, vowels: "a ə i o u e a", coda: "ŋ k n ʔ s t m", closed: 0.7, tones: [[1, 0], [2, 3], [0, -3]], rate: 4.8 },
  southeastTonal: { ...mandarin, onset: "k d t l n m b x h ŋ ɲ s th v tɕ p kh", vowels: "a ə i ɔ u ɛ o ɯ ai au", coda: "ŋ n k t m p ʔ", closed: 0.6, tones: [[1, 1], [0, 5], [-1, -4], [0, -3, 2], [2, 0, 5], [-2, -5]], rate: 5.4 },
  tibetan: { ...mandarin, onset: "l t k n m s p r ŋ j tɕ kh th ts ɕ ɲ dʒ", vowels: "a i o u e ø y", coda: "ŋ k m n p r", closed: 0.4, tones: [[3, 2.5], [-2, -1], [2, -2]], words: [1, 3] },
  khmer: {
    onset: "k t n p m s r l tʃ j b d h ŋ ʔ th", cluster: "k.r p.r t.m k.l s.r p.n", clusters: 0.25, vowels: "a ə ɔ i u ɛ ɨ iə uə ai", coda: "ŋ n k t p m h", closed: 0.65,
    words: [1, 2], rate: 5.4, beat: "stress", stress: "last", lift: 2.5, fall: 3,
  },
  japonic: {
    onset: "k t n s ɾ m d w ʃ h j g tʃ z ts dʒ b", vowels: "a o i u e a o", coda: "n", closed: 0.12, bare: 0.12, long: 0.14,
    words: [2, 4], rate: 7.8, beat: "even", tones: [[-1.5, 1.5], [2, 2], [2, -2], [-2, -2]], lift: 0, fall: 4,
  },
  koreanic: {
    onset: "k n s h j ɾ m t dʒ b g d tɕh kh p th", vowels: "a i ɯ ə o e u ɛ jə", coda: "n k l ŋ m t", closed: 0.42, bare: 0.18,
    words: [2, 4], rate: 7, beat: "even", stress: "last", lift: 3, fall: 2,
  },
  austronesian,
  polynesian: { ...austronesian, onset: "t k n m h ʔ p l v ɾ f ŋ", vowels: "a e i o u a", coda: "", closed: 0, bare: 0.3, long: 0.25, words: [1, 4], rate: 6.8, lift: 3 },
  papuan: { ...austronesian, onset: "k m n b p w s t l j g ɾ", cluster: "m.b n.d ŋ.g", clusters: 0.18, vowels: "a i e u o ə", coda: "m n k p", closed: 0.25 },
  australian: { ...austronesian, onset: "ŋ m k j w p ɲ ɳ t l ʈ ɟ ɾ ɭ", vowels: "a i u a", coda: "n l ɾ ɲ ɳ", closed: 0.35, bare: 0, stress: "first", rate: 6.2, lift: 3 },
  bantu: {
    onset: "k m n l b t w s j z d h g p f tʃ v", cluster: "m.b n.d ŋ.g n.t m.p n.z", clusters: 0.2, vowels: "a i u a e o",
    bare: 0.14, words: [2, 5], rate: 6.8, beat: "even", stress: "penult", lift: 2.5, fall: 5,
  },
  westAfrican,
  nilotic: { ...westAfrican, onset: "k t n r l j b ŋ d w g m p tʃ s ɲ", vowels: "a ɛ i ɔ o u e", coda: "n k r t ŋ l", closed: 0.4, tones: [[2.5, 2.5], [-2, -2], [2, -2]] },
  khoisan: { ...westAfrican, onset: "ǃ k ǀ x ǂ ǁ h t ǃh n g ǀh s ǁ m kx' ʔ", vowels: "a i o u e ã ĩ õ", coda: "m n", closed: 0.12, words: [1, 2], rate: 5.6, tones: [[3, 3], [-2, -2], [-2, 2], [1, -3]] },
  mayan: {
    onset: "k t n l tʃ ʃ w k' x s h q' b j r tʃ' t' p m q ts", vowels: "a i u e o a", coda: "k l n x ʃ ʔ t h b", closed: 0.6, long: 0.15,
    words: [1, 3], rate: 6.2, beat: "even", stress: "last", lift: 3.5, fall: 2,
  },
  mesoTonal,
  nahuatl: { ...isolate, onset: "k t n m tɬ tʃ p ts s j w kw l ʃ", vowels: "a i e o i", coda: "ʔ n k tɬ ʃ s l", closed: 0.5, long: 0.25, words: [2, 5], rate: 6.4, lift: 3.5 },
  quechuan: { ...isolate, onset: "k t p r s n m tʃ w j q l ʎ ɲ k' t' h", vowels: "a i a u", coda: "n s j q r k", closed: 0.4, bare: 0.06, words: [2, 5], rate: 6.6, lift: 3.5 },
  amazonian: { ...isolate, onset: "k t m n p r j w h s b ɾ ɲ", vowels: "a i ɨ e ã u o ĩ", coda: "n h", closed: 0.1, bare: 0.18, words: [2, 5], rate: 6.6, stress: "last" },
  easternWoodland: { ...isolate, onset: "n k w t m h j s p ʃ tʃ", vowels: "a i ə o e ã", coda: "k n h ʃ t ʔ", closed: 0.4, long: 0.35, words: [2, 6], rate: 5.8, stress: "penult", lift: 3 },
  puebloan: { ...isolate, onset: "k t s h n ʔ m p' k' t' w j ts ʃ l", vowels: "a i e o u ɨ", coda: "ʔ n k s", closed: 0.35, long: 0.25, words: [1, 4], rate: 5.8 },
  northwestern: { ...isolate, onset: "t n k ɬ x s h tɬ' k' q' tɬ χ l j ts' m w ʃ", cluster: "s.x t.s x.w ɬ.k", clusters: 0.2, vowels: "ə a i u e a", coda: "s x k n ʔ ɬ χ t", closed: 0.6, long: 0.2, rate: 5.2 },
  caucasian: { ...isolate, onset: "m r s d k' t' v g q' b l n ts' ʃ tʃ' x ɣ k", cluster: "m.r g.v b.r s.k t.k'", clusters: 0.3, vowels: "a i e o u", coda: "s n r l b d", closed: 0.35, words: [1, 5], rate: 6.6, stress: "first", lift: 2 },
  isolate,
} satisfies Record<string, Tongue>;
export type TongueId = keyof typeof tongues;

/** Language names to families, first match wins: the labels of
 * content/history/languages and the names replies come back with. */
const named: [RegExp, TongueId][] = [
  [/click|khoisan|khoe|san\b/i, "khoisan"],
  [/pre-(?!proto)|substrate|unrelated lost|eteo|palaeo-(european|balkan)|paleolithic|north eurasian|steppe language|steppe forager|botai|vasconic|basque|aquitanian|iberian \(unread|tartess|minoan|etruscan|tyrsen|sumerian|elamit|unrecorded olmec|ligurian|sican|anatolian farmer|non-indo/i, "isolate"],
  [/hatti|hurri|urart|georgian|caucas|kartvel/i, "caucasian"],
  [/portuguese|galician/i, "portuguese"],
  [/french/i, "french"],
  [/romance|spanish|castilian|italian|tuscan|venetian|catalan|occitan|romanian/i, "romance"],
  [/latin|italic|oscan|umbrian|sicel/i, "latin"],
  [/english|scots\b/i, "english"],
  [/kriol/i, "english"],
  [/norse|swedish|danish|norwegian|icelandic/i, "norse"],
  [/german|dutch|frisian|frank|gothic|lombard|yiddish/i, "germanic"],
  [/celti|belgic|goidel|lusitan|britton|irish|gaul|welsh|breton|gaelic|pict/i, "celtic"],
  [/slav|baltic|russian|polish|czech|serb|bulgar|ukrain|thrac|dacia|illyr|pannon/i, "slavic"],
  [/greek|hellenic|albano|phryg|lydian|luwian|anatolian \(/i, "greek"],
  [/cushit|omotic|ethiop|amhar|ge'ez/i, "ethiopic"],
  [/turk|kipchak|tungus|uyghur|kazakh/i, "turkic"],
  [/mongol/i, "mongolic"],
  [/arab|semitic|akkad|aram|hebrew|phoenic|canaan|egypt|coptic|demotic|berber|libyan|afroasiatic|chadic|mozarab|ubaid/i, "semitic"],
  [/iran|avest|pers|scyth|sarmat|saka|sogd|oxus|kurd|pasht/i, "iranian"],
  [/dravid|tamil|kannada|telugu|malayalam|harapp/i, "dravidian"],
  [/indo-aryan|sanskrit|prakrit|hind|bengal|urdu|punjab|marath|gujarat/i, "indic"],
  [/indo-european|anatolian|hittite/i, "protoIndoEuropean"],
  [/ural|ugric|finn|sámi|samoyed|hungar|eston|lapland/i, "uralic"],
  [/japon|japanese|jōmon|ainu|ryukyu/i, "japonic"],
  [/korean/i, "koreanic"],
  [/mandarin|middle chinese/i, "mandarin"],
  [/cantonese|\byue\b|\bmin\b|hokkien/i, "cantonese"],
  [/tai-kadai|\btai\b|\bthai\b|viet|hmong|lao\b/i, "southeastTonal"],
  [/chinese|sinitic|sino-/i, "oldChinese"],
  [/tibet/i, "tibetan"],
  [/khmer|austroasiatic|munda|\bmon\b/i, "khmer"],
  [/malayo-polynes/i, "austronesian"],
  [/polynes|oceanic|central pacific|rapa nui|hawai|māori/i, "polynesian"],
  [/papuan|new guinea/i, "papuan"],
  [/austrones|malay|javan|formosan|tagalog/i, "austronesian"],
  [/nyungan|austral|arrernte|yolngu|warlpiri|western desert|tasman/i, "australian"],
  [/bantu|swahili|zulu|shona/i, "bantu"],
  [/nilo|nubian|songhay/i, "nilotic"],
  [/kwa|mande|gur\b|atlantic|niger-congo|west african|yoruba|hausa/i, "westAfrican"],
  [/maya|mixe|xinkan|lencan/i, "mayan"],
  [/oto-?mang|zapotec|mixtec|otomí/i, "mesoTonal"],
  [/nahua|uto-aztecan/i, "nahuatl"],
  [/quech|aymar|puquina|uru-|mapudung|yaghan|chonan|paiján|monte verde/i, "quechuan"],
  [/tup|arawak|macro-jê|nadahup|tucano|carib|guaycur|matagua|zamuc|chibch/i, "amazonian"],
  [/alg(onq|ic)|iroquo|siouan|muskog|caddo|dalton|indigenous/i, "easternWoodland"],
  [/tanoan|keresan|zuni|stemmed/i, "puebloan"],
  [/na-dene|salish|penut|hokan|californ|wakash|cordiller|arctic|eskimo|yenis|nivkh|chukot|amur|siberian|pacific-margin/i, "northwestern"],
];
export const tongueNamed = (label: string) => named.find(([is]) => is.test(label))?.[1];

/** [west, south, east, north] for centuries the language content does not yet
 * reach, and for colonial speech it leaves out. First match wins. */
type Region = [TongueId, number, number, number, number];
const colonial: Region[] = [
  ["quechuan", -79, -20, -68.5, -5], ["mayan", -92.5, 14, -86, 21.7], ["mesoTonal", -98.6, 15.6, -94.6, 18.6],
  ["portuguese", -57, -34, -34, 3], ["romance", -118, -56, -53, 32],
];
const modern: Region[] = [
  ["celtic", -10.7, 51.3, -5.4, 55.5], ["english", -8, 49.8, 2, 61], ["portuguese", -10, 36.8, -6.8, 42.2], ["french", -5, 42.4, 7.5, 51],
  ["romance", -7, 36, 3.4, 43.8], ["romance", 7, 36.5, 13.8, 46.6], ["romance", 13, 37, 18.6, 42],
  ["uralic", 20.5, 59.5, 31, 70], ["norse", 4, 55, 20.5, 71], ["uralic", 16.5, 45.8, 22.5, 48.5], ["germanic", 3, 46.5, 14.8, 55],
  ["romance", 22, 43.7, 29, 48], ["greek", 19.5, 34.5, 26, 40.8], ["turkic", 26, 36, 42, 42], ["caucasian", 40, 41, 48, 43.6],
  ["slavic", 13, 41, 60, 71], ["slavic", 60, 53, 180, 72],
  ["ethiopic", 34, 3, 51, 16], ["westAfrican", -18, 4, 14, 18], ["semitic", -17, 14, 48, 37.3], ["semitic", 34, 12, 60, 26.5], ["iranian", 44, 25, 72, 38.5], ["turkic", 48, 36, 88, 53],
  ["tibetan", 78, 27.8, 100, 36.5], ["dravidian", 74, 6, 81, 18], ["indic", 66, 18, 92.5, 35], ["mongolic", 88, 41.5, 120, 53],
  ["japonic", 128.5, 24, 146, 46], ["koreanic", 124, 33, 131, 43], ["khmer", 102.4, 10.3, 106.2, 14.6],
  ["southeastTonal", 97.3, 5.8, 102.4, 20.5], ["southeastTonal", 102, 8, 110, 23.4], ["cantonese", 105, 18, 122.5, 27], ["mandarin", 73, 20, 135, 54], ["tibetan", 92, 9, 101, 28],
  ["papuan", 130, -11, 156, 0], ["austronesian", 94, -11, 131, 20], ["english", 112, -44, 180, -10], ["polynesian", -180, -30, -120, 24], ["polynesian", 150, -30, 180, 20],
  ["nilotic", 14, 4, 35, 14], ["bantu", 8, -35, 52, 5], ["indic", 42, -26, 60, 5],
  ["amazonian", -82, -56, -34, 13], ["english", -170, 24, -52, 72],
];
const within = (regions: Region[], lon: number, lat: number) =>
  regions.find(([, w, s, e, n]) => lon >= w && lon <= e && lat >= s && lat <= n)?.[0];

/** The likeliest family heard in a place and year. */
export function tongueAt(lon = 0, lat = 0, year = 0): TongueId {
  if (year >= 1550) {
    const settlers = within(colonial, lon, lat);
    if (settlers) return settlers;
  }
  const window = languageWindow(lon, lat, year);
  const likeliest = window && "hypotheses" in window ? [...window.hypotheses].sort((a, b) => b.probability - a.probability)[0].label : "";
  return tongueNamed(likeliest) ?? within(modern, lon, lat) ?? "isolate";
}
