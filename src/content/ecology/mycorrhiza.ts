/**
 * The fungi in a tree's roots: which kind it partners with, which named
 * fungi those are likely to be here, which neighbours share them, and the
 * rough sizes of the trade. Figures are drawn inside ranges measured in real
 * soils, seeded by the tree, so the panel and the drawn web agree.
 */
import { random } from "../../core/random";
import { TILE_METRES } from "../../core/types";
import type { FloraRegion } from "./flora";
import type { Ecology } from "./profiles";
import { plantClass } from "./vegetation";

/** `ecto` fungi sheathe root tips and make mushrooms; `arbuscular` fungi live
 * inside root cells and make none; `dual` trees take both; `none` keep no partner. */
export type Guild = "ecto" | "arbuscular" | "dual" | "none";
type Host =
  | "pine"
  | "spruce"
  | "fir"
  | "larch"
  | "cedar"
  | "birch"
  | "oak"
  | "beech"
  | "chestnut"
  | "willow"
  | "sal"
  | "dipterocarp"
  | "eucalyptus"
  | "lime"
  | "hornbeam"
  | "hazel"
  | "alder"
  | "aspen"
  | "hickory"
  | "miombo"
  | "southern-beech";
type Tree = { label: string; latin?: string; guild: Guild; host?: Host; fixer?: "rhizobia" | "frankia"; old?: boolean };

const t = (label: string, guild: Guild, host?: Host, extra: Partial<Tree> = {}): Tree => ({ label, guild, host, ...extra });
const A = "arbuscular" as const;
const trees: Record<string, Tree> = {
  "nature-spreading-pine": t("pine", "ecto", "pine", { latin: "Pinus" }),
  "nature-stone-pine": t("stone pine", "ecto", "pine", { latin: "Pinus pinea" }),
  "nature-boreal-spruce": t("spruce", "ecto", "spruce", { latin: "Picea" }),
  "nature-douglas-fir": t("Douglas fir", "ecto", "fir", { latin: "Pseudotsuga menziesii" }),
  "nature-larch": t("larch", "ecto", "larch", { latin: "Larix" }),
  "nature-cedar": t("cedar", "ecto", "cedar", { latin: "Cedrus" }),
  "nature-silver-birch": t("birch", "ecto", "birch", { latin: "Betula pendula" }),
  "nature-oak": t("oak", "ecto", "oak", { old: true, latin: "Quercus" }),
  "nature-beech": t("beech", "ecto", "beech", { latin: "Fagus" }),
  "nature-chestnut": t("chestnut", "ecto", "chestnut", { latin: "Castanea sativa" }),
  "nature-sal": t("sal", "ecto", "sal", { latin: "Shorea robusta" }),
  "nature-riverside-willow": t("willow", "dual", "willow", { latin: "Salix" }),
  "nature-lombardy-poplar": t("poplar", "dual", "willow", { latin: "Populus nigra" }),
  "nature-cottonwood": t("cottonwood", "dual", "willow", { latin: "Populus deltoides" }),
  "nature-eucalyptus": t("eucalyptus", "dual", "eucalyptus", { latin: "Eucalyptus" }),
  "nature-casuarina": t("she-oak", A, undefined, { fixer: "frankia", latin: "Casuarina" }),
  "nature-acacia": t("acacia", A, undefined, { fixer: "rhizobia", latin: "Vachellia" }),
  "nature-sahel-thorn": t("thorn tree", A, undefined, { fixer: "rhizobia", latin: "Vachellia tortilis" }),
  "nature-mesquite": t("mesquite", A, undefined, { fixer: "rhizobia", latin: "Prosopis" }),
  "nature-protea": t("protea", "none", undefined, { latin: "Protea" }),
  "nature-mangrove": t("mangrove", A, undefined, { latin: "Rhizophora" }),
  "nature-baobab": t("baobab", A, undefined, { old: true, latin: "Adansonia digitata" }),
  "nature-redwood": t("redwood", A, undefined, { old: true, latin: "Sequoia sempervirens" }),
  "nature-yew": t("yew", A, undefined, { old: true, latin: "Taxus baccata" }),
  "nature-banyan": t("banyan", A, undefined, { old: true, latin: "Ficus benghalensis" }),
  "nature-ceiba": t("kapok", A, undefined, { old: true, latin: "Ceiba pentandra" }),
  "nature-olive": t("olive", A, undefined, { old: true, latin: "Olea europaea" }),
  "nature-teak": t("teak", A, undefined, { latin: "Tectona grandis" }),
  "nature-mango": t("mango", A, undefined, { latin: "Mangifera indica" }),
  "nature-neem": t("neem", A, undefined, { latin: "Azadirachta indica" }),
  "nature-fig": t("fig", A, undefined, { latin: "Ficus" }),
  "nature-mahogany": t("mahogany", A, undefined, { latin: "Swietenia" }),
  "nature-maple": t("maple", A, undefined, { latin: "Acer" }),
  "nature-plane": t("plane", A, undefined, { latin: "Platanus" }),
  "nature-ginkgo": t("ginkgo", A, undefined, { latin: "Ginkgo biloba" }),
  "nature-cherry": t("cherry", A, undefined, { latin: "Prunus serrulata" }),
  "nature-japanese-maple": t("Japanese maple", A, undefined, { latin: "Acer palmatum" }),
  "nature-coconut-palm": t("coconut palm", A, undefined, { latin: "Cocos nucifera" }),
  "nature-oil-palm": t("oil palm", A, undefined, { latin: "Elaeis guineensis" }),
  "nature-date-palm": t("date palm", A, undefined, { latin: "Phoenix dactylifera" }),
  "nature-feather-palm": t("palm", A, undefined, { latin: "Arecaceae" }),
  "nature-banana": t("banana", A, undefined, { latin: "Musa" }),
  "nature-breadfruit": t("breadfruit", A, undefined, { latin: "Artocarpus altilis" }),
  "nature-shea": t("shea", A, undefined, { latin: "Vitellaria paradoxa" }),
  "nature-juniper": t("juniper", A, undefined, { latin: "Juniperus" }),
  "nature-cypress": t("cypress", A, undefined, { latin: "Cupressus sempervirens" }),
  "nature-araucaria": t("araucaria", A, undefined, { latin: "Araucaria" }),
  "nature-tamarisk": t("tamarisk", A, undefined, { latin: "Tamarix" }),
  "nature-sugi": t("sugi", A, undefined, { latin: "Cryptomeria japonica" }),
  "nature-red-cedar": t("red cedar", A, undefined, { latin: "Thuja plicata" }),
  "nature-bamboo-clump": t("bamboo", A, undefined, { latin: "Bambusoideae" }),
  "nature-ombu": t("ombú", A, undefined, { latin: "Phytolacca dioica" }),
  "nature-doum-palm": t("doum palm", A, undefined, { latin: "Hyphaene thebaica" }),
  "nature-pandanus": t("pandanus", A, undefined, { latin: "Pandanus" }),
  "nature-polylepis": t("queñua", A, undefined, { latin: "Polylepis" }),
  "nature-tree-fern": t("tree fern", A, undefined, { latin: "Cyatheales" }),
  "nature-umbrella-tree": t("umbrella tree", A, undefined, { latin: "Musanga cecropioides" }),
  "nature-enset": t("enset", A, undefined, { latin: "Ensete ventricosum" }),
  "nature-ahuehuete": t("Montezuma cypress", A, undefined, { old: true, latin: "Taxodium mucronatum" }),
};
/** Most of the world's plants keep arbuscular fungi; a named tree not listed above is one of them. */
const named = (sprite: string) =>
  sprite.replace(/^nature-/, "").replace(/-(sapling|young|mature|giant)$/, "").replaceAll("-", " ");

type Native = Tree & { range: FloraRegion[]; eco?: Ecology[]; weight: number };
const n = (label: string, latin: string, guild: Guild, range: FloraRegion[], weight: number, extra: Partial<Native> = {}): Native =>
  ({ label, latin, guild, range, weight, ...extra });
const E = "ecto" as const;
const wood: Ecology[] = ["temperate-woodland", "boreal-woodland"];
const wet: Ecology[] = ["wetland"];
const dry: Ecology[] = ["savanna", "dry-scrub", "grassland", "desert"];
const tropic: Ecology[] = ["tropical-woodland", "wetland"];
/** What the generic broadleaf art stands for, region by region: the common
 * trees of each place that have no art of their own. */
const natives: Native[] = [
  n("small-leaved lime", "Tilia cordata", E, ["europe", "northasia"], 3, { host: "lime", eco: wood }),
  n("hornbeam", "Carpinus betulus", E, ["europe"], 3, { host: "hornbeam", eco: wood }),
  n("ash", "Fraxinus excelsior", A, ["europe"], 3),
  n("field maple", "Acer campestre", A, ["europe"], 1, { eco: [...wood, "grassland"] }),
  n("wych elm", "Ulmus glabra", A, ["europe"], 2),
  n("wild cherry", "Prunus avium", A, ["europe"], 1),
  n("hazel", "Corylus avellana", E, ["europe", "med"], 2, { host: "hazel" }),
  n("alder", "Alnus glutinosa", E, ["europe", "med", "westasia"], 4, { host: "alder", fixer: "frankia", eco: wet }),
  n("aspen", "Populus tremula", "dual", ["europe", "northasia"], 2, { host: "aspen", eco: [...wood, "tundra"] }),
  n("rowan", "Sorbus aucuparia", A, ["europe", "northasia"], 1, { eco: [...wood, "tundra"] }),
  n("holm oak", "Quercus ilex", E, ["med"], 4, { host: "oak" }),
  n("carob", "Ceratonia siliqua", A, ["med"], 2, { eco: dry }),
  n("strawberry tree", "Arbutus unedo", E, ["med"], 1),
  n("terebinth", "Pistacia terebinthus", A, ["med", "westasia"], 2),
  n("oriental plane", "Platanus orientalis", A, ["westasia", "med"], 2, { eco: [...wet, "grassland", "temperate-woodland"] }),
  n("walnut", "Juglans regia", A, ["westasia"], 3),
  n("white mulberry", "Morus alba", A, ["westasia", "eastasia"], 2),
  n("pistachio", "Pistacia vera", A, ["westasia"], 2, { eco: dry }),
  n("mahua", "Madhuca longifolia", A, ["southasia"], 4),
  n("tendu", "Diospyros melanoxylon", A, ["southasia"], 3),
  n("palash", "Butea monosperma", A, ["southasia"], 2, { fixer: "rhizobia" }),
  n("sheesham", "Dalbergia sissoo", A, ["southasia"], 2, { fixer: "rhizobia", eco: [...wet, ...dry] }),
  n("arjun", "Terminalia arjuna", A, ["southasia"], 2, { eco: [...wet, "tropical-woodland"] }),
  n("jamun", "Syzygium cumini", A, ["southasia", "seasia"], 2),
  n("kusum", "Schleichera oleosa", A, ["southasia"], 1),
  n("amla", "Phyllanthus emblica", A, ["southasia"], 1),
  n("meranti", "Shorea", E, ["seasia"], 4, { host: "dipterocarp", eco: tropic }),
  n("keruing", "Dipterocarpus", E, ["seasia"], 3, { host: "dipterocarp", eco: tropic }),
  n("durian", "Durio zibethinus", A, ["seasia"], 1),
  n("Borneo ironwood", "Eusideroxylon zwageri", A, ["seasia"], 1),
  n("rambutan", "Nephelium lappaceum", A, ["seasia"], 1),
  n("tualang", "Koompassia excelsa", A, ["seasia"], 1, { old: true }),
  n("camphor laurel", "Cinnamomum camphora", A, ["eastasia"], 2),
  n("zelkova", "Zelkova serrata", A, ["eastasia"], 2),
  n("konara oak", "Quercus serrata", E, ["eastasia"], 3, { host: "oak" }),
  n("chinquapin", "Castanopsis", E, ["eastasia"], 2, { host: "chestnut" }),
  n("Japanese beech", "Fagus crenata", E, ["eastasia"], 2, { host: "beech", eco: wood }),
  n("Mongolian oak", "Quercus mongolica", E, ["northasia", "eastasia"], 2, { host: "oak", eco: wood }),
  n("African mahogany", "Khaya senegalensis", A, ["africa"], 2),
  n("iroko", "Milicia excelsa", A, ["africa"], 2, { eco: tropic }),
  n("African locust bean", "Parkia biglobosa", A, ["africa"], 2, { eco: dry }),
  n("marula", "Sclerocarya birrea", A, ["africa", "safrica"], 3, { eco: dry }),
  n("msasa", "Brachystegia spiciformis", E, ["africa", "safrica"], 3, { host: "miombo" }),
  n("mopane", "Colophospermum mopane", A, ["safrica"], 3, { eco: dry }),
  n("sugar maple", "Acer saccharum", A, ["naeast"], 3),
  n("American beech", "Fagus grandifolia", E, ["naeast"], 2, { host: "beech" }),
  n("shagbark hickory", "Carya ovata", E, ["naeast"], 2, { host: "hickory" }),
  n("tulip tree", "Liriodendron tulipifera", A, ["naeast"], 2),
  n("American chestnut", "Castanea dentata", E, ["naeast"], 2, { host: "chestnut" }),
  n("red maple", "Acer rubrum", A, ["naeast"], 2, { eco: [...wet, ...wood] }),
  n("bigleaf maple", "Acer macrophyllum", A, ["nawest"], 2),
  n("red alder", "Alnus rubra", E, ["nawest"], 3, { host: "alder", fixer: "frankia" }),
  n("tanoak", "Notholithocarpus densiflorus", E, ["nawest"], 2, { host: "oak" }),
  n("Pacific madrone", "Arbutus menziesii", E, ["nawest"], 1),
  n("ramón", "Brosimum alicastrum", A, ["mesoamerica"], 3),
  n("sapodilla", "Manilkara zapota", A, ["mesoamerica"], 2),
  n("guanacaste", "Enterolobium cyclocarpum", A, ["mesoamerica"], 2, { fixer: "rhizobia" }),
  n("Spanish cedar", "Cedrela odorata", A, ["mesoamerica", "samerica"], 2),
  n("Mexican oak", "Quercus", E, ["mesoamerica"], 2, { host: "oak", eco: ["temperate-woodland", "dry-scrub", "grassland"] }),
  n("Brazil nut", "Bertholletia excelsa", A, ["samerica"], 2, { eco: tropic, old: true }),
  n("cecropia", "Cecropia", A, ["samerica", "mesoamerica"], 2, { eco: tropic }),
  n("rubber tree", "Hevea brasiliensis", A, ["samerica"], 2, { eco: tropic }),
  n("ipê", "Handroanthus", A, ["samerica"], 2),
  n("southern beech", "Nothofagus", E, ["samerica", "australia"], 3, { host: "southern-beech", eco: wood }),
  n("wattle", "Acacia", A, ["australia"], 3, { fixer: "rhizobia" }),
  n("brush box", "Lophostemon confertus", "dual", ["australia"], 2, { host: "eucalyptus" }),
  n("lilly pilly", "Syzygium smithii", A, ["australia"], 2),
  n("Australian red cedar", "Toona ciliata", A, ["australia"], 1, { eco: tropic }),
];
/** The broadleaf art's species here, picked by weight among what fits the
 * region and habitat; any habitat will do before none. */
function broadleaf(region: FloraRegion, ecology: Ecology, roll: number): Tree {
  const local = natives.filter((t) => t.range.includes(region));
  const fits = local.filter((t) => !t.eco || t.eco.includes(ecology));
  const pool = fits.length ? fits : local.filter((t) => !t.eco);
  if (!pool.length) return t("broadleaf", A);
  let r = roll * pool.reduce((sum, t) => sum + t.weight, 0);
  return pool.find((t) => (r -= t.weight) < 0) ?? pool[pool.length - 1];
}

export function treeKind(sprite: string, region: FloraRegion, ecology: Ecology, roll: number): Tree {
  const base = sprite.replace(/-(sapling|young|mature|giant)$/, "");
  if (trees[base]) return trees[base];
  if (/broadleaf/.test(sprite)) return broadleaf(region, ecology, roll);
  return t(named(sprite), A);
}

/** Whether a low plant's roots take arbuscular fungi. Sedges, rushes and
 * waterlogged reeds mostly do without; heath keeps a fungus of its own. */
const takesArbuscular = (sprite: string) => !/sedge|reed|heath|rock|fungi/.test(sprite);

type Fungus = {
  common: string;
  latin: string;
  note: string;
  hosts: Host[] | "arbuscular";
  range: (FloraRegion | "*")[];
  /** Cap colour for the drawn mushroom; none for fungi that fruit underground or not at all. */
  cap?: string;
  climate?: "tropical" | "cold" | "dry";
};
const fungi: Fungus[] = [
  { common: "Fly agaric", latin: "Amanita muscaria", cap: "#c8302a", hosts: ["birch", "pine", "spruce", "fir"], range: ["europe", "northasia", "naeast", "nawest", "eastasia"], note: "The red toadstool with white spots. Poisonous." },
  { common: "Birch bolete", latin: "Leccinum scabrum", cap: "#8a5a3a", hosts: ["birch"], range: ["europe", "northasia", "naeast", "nawest"], note: "Grows only with birch." },
  { common: "Larch bolete", latin: "Suillus grevillei", cap: "#d08a2a", hosts: ["larch"], range: ["europe", "northasia", "naeast", "nawest", "eastasia"], note: "Grows only with larch, and follows it wherever it is planted." },
  { common: "Slippery jack", latin: "Suillus luteus", cap: "#7a4a28", hosts: ["pine"], range: ["europe", "northasia", "med", "westasia"], note: "A slimy brown cap that comes up under pines on poor, sandy ground." },
  { common: "Saffron milk cap", latin: "Lactarius deliciosus", cap: "#d0702a", hosts: ["pine"], range: ["europe", "med", "westasia"], note: "Bleeds bright orange milk when cut. Good to eat." },
  { common: "Matsutake", latin: "Tricholoma matsutake", cap: "#a8784a", hosts: ["pine"], range: ["eastasia", "northasia"], note: "A spicy-smelling mushroom of old pine woods, prized for food." },
  { common: "False truffle", latin: "Rhizopogon vinicolor", hosts: ["fir", "pine"], range: ["nawest", "naeast"], note: "Fruits underground. Squirrels and voles dig it up and carry the spores. The fungus mapped in the first studies of tree-to-tree networks." },
  { common: "Porcini", latin: "Boletus edulis", cap: "#8a5a2e", hosts: ["pine", "spruce", "oak", "beech", "birch", "chestnut"], range: ["europe", "northasia", "naeast", "nawest", "med"], note: "A fat brown bolete, one of the best wild foods in the woods." },
  { common: "Oakbug milkcap", latin: "Lactarius quietus", cap: "#a0583a", hosts: ["oak"], range: ["europe"], note: "Grows only with oak and smells faintly of bedbugs." },
  { common: "Death cap", latin: "Amanita phalloides", cap: "#b8b878", hosts: ["oak", "beech", "chestnut"], range: ["europe", "med"], note: "The deadliest mushroom known. Half a cap can kill." },
  { common: "Chanterelle", latin: "Cantharellus cibarius", cap: "#e8a830", hosts: ["oak", "beech", "birch", "spruce", "pine", "hornbeam", "hazel", "hickory"], range: ["europe", "northasia", "naeast", "nawest"], note: "Egg-yolk yellow with ridges instead of gills. Smells of apricots." },
  { common: "Summer truffle", latin: "Tuber aestivum", hosts: ["oak", "beech", "lime", "hazel", "hornbeam"], range: ["europe", "med"], note: "Fruits underground. Its smell draws boar, which dig it up and spread it." },
  { common: "Black truffle", latin: "Tuber melanosporum", hosts: ["oak"], range: ["med"], note: "Fruits underground in limey soil. It can kill the grass around its tree, leaving a bare 'burnt' ring." },
  { common: "Beechwood sickener", latin: "Russula nobilis", cap: "#d03838", hosts: ["beech"], range: ["europe"], note: "A red cap found only under beech. It makes people vomit." },
  { common: "Amethyst deceiver", latin: "Laccaria amethystina", cap: "#8050a0", hosts: ["beech", "oak"], range: ["europe", "eastasia", "naeast"], note: "Small and violet, fading to buff as it dries." },
  { common: "Brown rollrim", latin: "Paxillus involutus", cap: "#9a6a3a", hosts: ["birch", "pine", "spruce"], range: ["europe", "northasia"], note: "Common under birch. Poisonous over time: it can turn the body against its own blood." },
  { common: "Hygroscopic earthstar", latin: "Astraeus hygrometricus", cap: "#6a5a4a", hosts: ["sal"], range: ["southasia"], note: "A round puffball whose star-shaped skin opens in wet weather and shuts in dry. In the sal forests it is dug up and cooked in the first monsoon rains." },
  { common: "Brittlegill", latin: "Russula", cap: "#c84838", hosts: ["sal", "dipterocarp", "cedar", "oak", "pine", "hornbeam", "lime", "chestnut", "hickory", "miombo", "southern-beech", "aspen"], range: ["*"], note: "A big family of brittle, bright caps that snap like chalk." },
  { common: "Earthball", latin: "Scleroderma", cap: "#c0a060", hosts: ["sal", "dipterocarp", "eucalyptus", "pine", "oak"], range: ["*"], note: "A hard, scaly ball full of black spore dust. Not edible." },
  { common: "Dyeball", latin: "Pisolithus", cap: "#8a7a40", hosts: ["eucalyptus", "pine"], range: ["australia", "*"], note: "Thrives in hot, poor, dry soil where other fungi fail. Boiled, it dyes cloth brown." },
  { common: "Poisonpie", latin: "Hebeloma", cap: "#c8a878", hosts: ["willow", "birch", "alder", "aspen", "hazel"], range: ["*"], note: "A pale cap that smells of radish." },
  { common: "Deceiver", latin: "Laccaria laccata", cap: "#c87850", hosts: ["willow", "birch", "pine", "spruce", "alder", "aspen", "hazel", "southern-beech"], range: ["*"], note: "So variable in shape and colour that it fools mushroom hunters." },
  { common: "Black root fungus", latin: "Cenococcum geophilum", hosts: ["pine", "spruce", "fir", "larch", "cedar", "birch", "oak", "beech", "chestnut", "willow", "sal", "dipterocarp", "eucalyptus", "lime", "hornbeam", "hazel", "alder", "aspen", "hickory", "miombo", "southern-beech"], range: ["*"], note: "The most widespread root partner on Earth, and it never makes a mushroom. It wraps root tips in black, bristly sheaths that help trees through drought." },
  { common: "Hornbeam milkcap", latin: "Lactarius circellatus", cap: "#a89070", hosts: ["hornbeam"], range: ["europe"], note: "Grows only with hornbeam. Its cap has faint rings, like a tree stump." },
  { common: "Alder milkcap", latin: "Lactarius obscuratus", cap: "#a06838", hosts: ["alder"], range: ["europe"], note: "A tiny brown cap found only under alder, in wet ground." },
  { common: "Alder roll-rim", latin: "Paxillus rubicundulus", cap: "#a8784a", hosts: ["alder"], range: ["europe", "nawest"], note: "Alders keep few fungi, and this is one of the few that will take them." },
  { common: "Orange birch bolete", latin: "Leccinum aurantiacum", cap: "#d06a2a", hosts: ["aspen"], range: ["europe", "northasia", "naeast"], note: "A bright orange cap on a stem flecked with black, mostly under aspen." },
  { common: "Miombo chanterelle", latin: "Cantharellus", cap: "#e8a030", hosts: ["miombo"], range: ["africa", "safrica"], note: "Sold by the basketful along the roads of the miombo woodland in the rains." },
  { common: "Zambian amanita", latin: "Amanita zambiana", cap: "#c89a50", hosts: ["miombo"], range: ["africa", "safrica"], note: "A large edible amanita of the miombo, picked and dried in the rainy season." },
  { common: "Webcap", latin: "Cortinarius", cap: "#8a5a38", hosts: ["southern-beech", "birch", "spruce", "oak", "eucalyptus", "hickory", "beech"], range: ["*"], note: "The biggest mushroom family on Earth, with over 2,000 species. A cobweb veil hides the young gills." },
  { common: "Common root glomus", latin: "Rhizophagus irregularis", hosts: "arbuscular", range: ["*"], note: "Found on every continent but Antarctica, inside the roots of most crops and wild plants." },
  { common: "Funnel glomus", latin: "Funneliformis mosseae", hosts: "arbuscular", range: ["*"], climate: "dry", note: "Common in open, dry and grazed ground." },
  { common: "Giant-spored glomus", latin: "Gigaspora margarita", hosts: "arbuscular", range: ["*"], climate: "tropical", note: "Its spores are among the largest of any fungus, just visible as grains of sand." },
  { common: "Acaulospora", latin: "Acaulospora", hosts: "arbuscular", range: ["*"], climate: "tropical", note: "Common in warm, acid forest soils." },
  { common: "Cold-soil glomus", latin: "Claroideoglomus", hosts: "arbuscular", range: ["*"], climate: "cold", note: "Holds on in cold, short-summer soils." },
];

const fruitingTimes: Partial<Record<FloraRegion, [string, string[]]>> = {
  med: ["autumn and winter, after the first rains", ["autumn", "winter"]],
  southasia: ["the first weeks of the monsoon rains", ["summer"]],
  seasia: ["the rainy season", ["summer", "autumn"]],
  africa: ["the rainy season", ["summer"]],
  mesoamerica: ["the rainy season", ["summer", "autumn"]],
  samerica: ["the rainy season", ["summer", "autumn"]],
  australia: ["autumn and winter, after rain", ["autumn", "winter"]],
  safrica: ["the summer rains", ["summer"]],
};

export type UndergroundFungus = { common: string; latin: string; note: string; cap?: string };
export type UndergroundLink = { x: number; y: number; tree: boolean; shared: "strong" | "weak" };
export type Underground = {
  tree: string;
  latin?: string;
  guild: Guild;
  fixer?: "rhizobia" | "frankia";
  summary: string;
  fungi: UndergroundFungus[];
  /** Plants the drawn web joins, nearest first. */
  links: UndergroundLink[];
  /** Nearby trees on the other kind of fungus: in the same soil, not in the same web. */
  apart: { x: number; y: number }[];
  /** Metres. */
  rootReach: number;
  webReach: number;
  age: number;
  /** Share of fine roots with fungus in or on them, 0-1. */
  colonised: number;
  /** Metres of fungal thread in a teaspoon (5 g) of topsoil here. */
  teaspoon: number;
  /** Kilograms of sugar a year paid to the fungi. */
  sugar: number;
  /** What the fungi bring back: share of the tree's uptake, 0-1. */
  returns: { nutrient: "nitrogen" | "phosphorus"; share: number };
  fruiting: { now: boolean; when: string } | undefined;
  hub: boolean;
  facts: string[];
};

export type UndergroundSite = {
  seed: string;
  sprite: string;
  x: number;
  y: number;
  region: FloraRegion;
  ecology: Ecology;
  season: string;
  /** 0-1 soil moisture. */
  moisture: number;
  /** Ground that sits in water most of the year. */
  waterlogged: boolean;
  /** Plants around, any size, with the trees among them marked. */
  around: { x: number; y: number; sprite: string; tree: boolean }[];
};

/** Reach of the drawn web, in tiles. Real shared networks span tens of metres. */
export const WEB_REACH = 11;
const round = (n: number, to: number) => Math.round(n / to) * to;
const kindRoll = (seed: string, x: number, y: number) => random(seed, "tree-kind", x, y);
/** The tree a sprite stands for at this cell, as the panel names it. */
export const treeAt = (seed: string, sprite: string, region: FloraRegion, ecology: Ecology, x: number, y: number) =>
  treeKind(sprite, region, ecology, kindRoll(seed, x, y));

export function underground(site: UndergroundSite): Underground {
  const { seed, x, y, region, ecology } = site;
  let n = 0;
  const r = () => random(seed, "underground", x, y, n++);
  const between = (lo: number, hi: number) => lo + (hi - lo) * r();
  const kind = treeKind(site.sprite, region, ecology, kindRoll(seed, x, y));
  const guild = kind.guild;
  const size = plantClass(site.sprite);
  const stage = /-(sapling|young|mature|giant)$/.exec(site.sprite)?.[1];
  // Palms, bananas and bamboos never thicken: no taproot, only a mass of
  // same-sized roots from the base, and shorter lives.
  const palmlike = /palm|banana|enset|pandanus|bamboo|joshua|grass-tree|tree-fern/.test(site.sprite);
  const shortLived = /banana|enset/.test(site.sprite);
  const crown = { shrub: 1.5, small: 2.5, medium: 4, large: 6.5, none: 2, grass: 1 }[size] * (stage === "giant" ? 1.4 : stage === "sapling" ? 0.5 : 1) * (palmlike ? 0.65 : 1) * between(0.85, 1.15);
  const ages: Record<string, [number, number]> = { sapling: [4, 12], young: [15, 40], mature: [50, 120], giant: [150, 350] };
  const [lo, hi] = shortLived ? [1, 4] : palmlike ? [15, 80] : ages[stage ?? ""] ?? (kind.old ? [80, 400] : size === "large" ? [60, 180] : size === "small" ? [15, 50] : [30, 100]);
  const age = shortLived ? Math.round(between(lo, hi)) : round(between(lo, hi), 5);
  // Roots usually spread two to three times the crown's radius; a palm's less.
  const rootReach = Math.round(crown * (palmlike ? between(1.3, 2) : between(2, 3)));

  const cold = ecology === "boreal-woodland" || ecology === "tundra";
  const tropical = ecology === "tropical-woodland" || ["seasia", "samerica", "mesoamerica", "africa"].includes(region);
  const dry = ecology === "desert" || ecology === "dry-scrub" || site.moisture < 0.3;
  // Fungi need air and water both: drought and flooding each thin them.
  const wetness = 1 - Math.min(1, Math.abs(site.moisture - 0.55) * 1.6);
  const drowned = site.waterlogged ? 0.35 : 1;
  const winter = site.season === "winter" && !tropical ? 0.6 : 1;
  const ecto = guild === "ecto" || guild === "dual";

  const colonised = guild === "none" ? 0 : Math.min(0.97, (ecto ? between(0.7, 0.95) : between(0.3, 0.75)) * drowned * (0.75 + 0.25 * wetness));
  // Measured lengths: arbuscular fungi run 3-100 m per gram of grassland soil, ecto fungi up to 200 in forest.
  const perGram = guild === "none" ? 0 : (ecto ? between(30, 150) : between(5, 45)) * (0.5 + 0.5 * wetness) * drowned * winter;
  const teaspoon = Math.round(perGram * 5);
  // Gross photosynthesis per square metre of crown, kg of carbon a year.
  const gpp = tropical ? 3 : cold ? 0.9 : dry ? 0.6 : ecology === "temperate-woodland" ? 1.5 : 1.1;
  const share = guild === "none" ? 0 : ecto ? between(0.12, 0.25) : between(0.05, 0.15);
  // Sugar is about 40% carbon by weight.
  const sugar = Math.max(1, Math.round(Math.PI * crown * crown * gpp * share * 2.5));
  const returns = ecto
    ? { nutrient: "nitrogen" as const, share: between(0.5, 0.8) }
    : { nutrient: "phosphorus" as const, share: guild === "none" ? 0 : between(0.5, 0.85) };

  const links: UndergroundLink[] = [];
  const apart: { x: number; y: number }[] = [];
  const near = site.around
    .filter((p) => !(p.x === x && p.y === y))
    .map((p) => ({ ...p, d: Math.hypot(p.x - x, p.y - y) }))
    .filter((p) => p.d <= WEB_REACH)
    .sort((a, b) => a.d - b.d);
  for (const p of near) {
    if (!p.tree) {
      if (guild !== "ecto" && guild !== "none" && takesArbuscular(p.sprite) && links.filter((l) => !l.tree).length < 6)
        links.push({ x: p.x, y: p.y, tree: false, shared: "weak" });
      continue;
    }
    const other = treeKind(p.sprite, region, ecology, kindRoll(seed, p.x, p.y));
    const shareEcto = ecto && (other.guild === "ecto" || other.guild === "dual");
    const shareArb = (guild === "arbuscular" || guild === "dual") && (other.guild === "arbuscular" || other.guild === "dual");
    if (shareEcto || shareArb)
      links.push({ x: p.x, y: p.y, tree: true, shared: shareEcto && other.host === kind.host ? "strong" : shareArb && !shareEcto ? "strong" : "weak" });
    else apart.push({ x: p.x, y: p.y });
  }
  const treeLinks = links.filter((l) => l.tree);
  const furthest = links.reduce((m, l) => Math.max(m, Math.hypot(l.x - x, l.y - y)), 0) * TILE_METRES;
  const webReach = guild === "none" ? 0 : Math.round(Math.max(rootReach + between(4, 10), furthest + between(3, 8)));

  const climate = cold ? "cold" : dry || ecology === "savanna" ? "dry" : tropical ? "tropical" : undefined;
  const fits = (f: Fungus) => f.range.includes("*") || f.range.includes(region);
  const pool = fungi.filter((f) =>
    f.hosts === "arbuscular"
      ? guild === "arbuscular" || guild === "dual"
      : ecto && !!kind.host && f.hosts.includes(kind.host) && fits(f));
  const own = pool.filter((f) => f.hosts !== "arbuscular" && !f.range.includes("*"));
  const wide = pool.filter((f) => f.hosts !== "arbuscular" && f.range.includes("*"));
  const arb = pool.filter((f) => f.hosts === "arbuscular" && (!f.climate || f.climate === climate || (!climate && f.climate === "dry")));
  const pick = (list: Fungus[], k: number) =>
    list.map((f) => [r(), f] as const).sort((a, b) => a[0] - b[0]).slice(0, k).map(([, f]) => f);
  const chosen = [
    ...pick(own, guild === "dual" ? 1 : 2),
    ...pick(wide, own.length ? 1 : 2),
    ...(guild === "ecto" ? [] : pick(arb, guild === "dual" ? 1 : 2)),
  ].slice(0, 3);
  const caps = chosen.some((f) => f.cap);
  const [when, months] = fruitingTimes[region] ?? ["late summer and autumn", ["autumn"]];
  const fruiting = caps ? { now: months.includes(site.season) && !site.waterlogged, when } : undefined;

  const hub = treeLinks.length >= 6 && age >= 100;
  const name = kind.label;
  const summary =
    guild === "none"
      ? `This ${name} keeps no root fungus. It grows clusters of fine roots instead, which leak acids that free phosphorus from poor soil.`
      : guild === "ecto"
        ? `This ${name}'s root tips are wrapped in fungus. The fungus threads spread far beyond the roots and bring back nitrogen, phosphorus and water. In return the tree pays it in sugar. ${treeLinks.length ? `The same fungi reach ${treeLinks.length} nearby tree${treeLinks.length > 1 ? "s" : ""}.` : "No other tree nearby takes the same fungi."}`
        : guild === "dual"
          ? `This ${name} keeps two kinds of fungus at once: one that wraps its root tips and one that lives inside its root cells. That lets it join the webs of very different neighbours.`
          : `This ${name}'s fungus lives inside its root cells, where it trades phosphorus and water for sugar. It never makes a mushroom. The same fungi live in most grasses and herbs, so the web runs through ${links.length ? "the plants around it" : "the soil around it"}.`;

  const facts: string[] = [];
  if (kind.fixer === "rhizobia") facts.push("Its roots also carry pink nodules full of bacteria that take nitrogen from the air. The fungus brings the phosphorus they need to do it.");
  if (kind.fixer === "frankia") facts.push("Its roots also carry nodules of Frankia bacteria that take nitrogen from the air, so it can grow on bare sand.");
  if (shortLived) facts.push("Each stem fruits once and dies within a year or two, but the rootstock below sends up new ones for decades, and keeps its fungi.");
  else if (palmlike) facts.push("A palm has no taproot. Thousands of thin roots, all about the same thickness, fan out from the base, and the fungus reaches past them.");
  if (ecto) facts.push(`Each fungal thread is about a tenth as thick as a human hair, thin enough to enter soil pores no root can.`);
  else if (guild === "arbuscular") facts.push("Inside a root cell the fungus branches into a tiny tree shape, the arbuscule, where the trade happens. Partnerships like this helped the first plants onto land over 400 million years ago.");
  if (apart.length && guild !== "none") facts.push(`${apart.length} nearby tree${apart.length > 1 ? "s use" : " uses"} the other kind of fungus. They share this soil but not this web.`);
  if (hub) facts.push("Big old trees tend to be the best-connected in a web. In one Canadian forest the largest Douglas firs were joined to as many as 47 others.");
  if (site.waterlogged) facts.push("Waterlogged soil holds little air, and the fungi need it, so the web here is thin.");
  else if (dry && guild !== "none") facts.push("In dry soil the threads carry water as well as food, and help the tree last out a drought.");
  if (fruiting && !fruiting.now) facts.push(`The fungi are here all year; the mushrooms only come up in ${when}.`);

  return {
    tree: name,
    latin: kind.latin,
    guild,
    fixer: kind.fixer,
    summary,
    fungi: chosen.map(({ common, latin, note, cap }) => ({ common, latin, note, cap })),
    links,
    apart,
    rootReach,
    webReach,
    age,
    colonised,
    teaspoon,
    sugar,
    returns,
    fruiting,
    hub,
    facts,
  };
}

/** One line for the focus card: how old, and what it is joined to below. */
export function undergroundLine(at: Underground) {
  const trees = at.links.filter((l) => l.tree).length;
  const plants = at.links.length - trees;
  const age = at.age < 5 ? `${at.age} years old` : `About ${at.age} years old`;
  if (at.guild === "none") return `${age}. Keeps no root fungus.`;
  const joined = [trees && `${trees} tree${trees > 1 ? "s" : ""}`, plants && `${plants} smaller plant${plants > 1 ? "s" : ""}`].filter(Boolean).join(" and ");
  return `${age}. ${joined ? `Joined underground to ${joined}.` : "Nothing nearby shares its fungi."}`;
}
