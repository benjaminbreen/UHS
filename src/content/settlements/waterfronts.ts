import type { InteriorProfile, Look } from "../interiors/types";
import { bce } from "../history/dates";
import type { WorldSetting } from "../geography/types";
import { places } from "../geography/places";
import { hullWeights, waterOf, type FishingMethod } from "../economy/fishing";
import { lifeway } from "./lifeways";
import { industrialized } from "./modernity";
import { lifewayHouses, vernacularHouses } from "../graphics/regional-houses";

export type WaterfrontProfile = {
  id:string; years:readonly [number,number]; bounds:readonly [number,number,number,number];
  craft?:"clinker"|"wasen"|"papyrus"; method?:FishingMethod; home:string; gear:string; boat:string; nets:string; sorting:string;
  pier?:boolean; households:readonly [number,number]; waters?:readonly ("sea"|"river"|"lake")[]; revision?:number; cultures?:readonly WorldSetting["culture"][];
  containers?:readonly {prop:string;name:string;fish?:number}[];
  gearInterior?:{wall:Look["wall"];floor:Look["floor"];door:InteriorProfile["door"];windows:InteriorProfile["windowStyle"]};
  practice?:{boat:string; boatDescription:string; homeDescription:string; gearDescription:string;
    nets:string; catch:string; prepare:string; receive:string; landingActivity:"work"|"haul"; sort:string; share:string};
  sources:readonly string[]; note:string;
};
export const waterfrontProfiles:readonly WaterfrontProfile[]=[{
  id:"north-sea-fishing",craft:"clinker",method:"net",years:[1400,1850],bounds:[-11,48,16,62],
  home:"worksite-fishing-cottage",gear:"worksite-fishing-gear",
  boat:"worksite-fishing-boat",nets:"worksite-net-frame",sorting:"worksite-fish-table",
  households:[2,3],sources:["https://www.rmg.co.uk/collections/objects/rmgc-object-66680",
    "https://www.museumnord.no/en/our-venues/"],
  note:"A reconstructed small northern European fishing waterfront: permanent shore households, gear stores, open clinker boats and shared landing access. This is not a surveyed fishing village or seasonal crew lodging. Preservation methods and offshore voyages are not inferred from these buildings.",
},{
  id:"edo-inshore-fishing",pier:true,craft:"wasen",method:"net",revision:6,cultures:["east-asian"],years:[1750,1868],bounds:[129,30,142,41],
  home:"worksite-plank-fishing-house",gear:"worksite-plank-fishing-store",
  boat:"worksite-plank-skiff",nets:"worksite-net-rail",sorting:"worksite-fish-trays",
  containers:[{prop:"taru",name:"Hooped tub for the catch",fish:2},{prop:"liddedBasket",name:"Covered carrying basket"}],
  households:[2,3],sources:["https://www.britishmuseum.org/collection/object/A_1910-0614-0-16-1-3",
    "https://traditionalwoodenboat.jpn.org/"],
  note:"Late Edo inshore and river fishing. Broad-planked open boats with a stern scull, timber shore houses and stores, net repair and fresh-catch handling. A reconstruction of ordinary working spaces, not a surveyed village; it does not generalise specialised whitebait lift nets or offshore fleets to every landing.",
  gearInterior:{wall:"timber",floor:"plank",door:"door",windows:"shutter"},
  practice:{boat:"Open plank-built fishing boat",boatDescription:"A broad-planked, shallow-bottomed wooden boat with a transom stern, removable boards and a long stern scull; lines and nets are stowed inside.",
    homeDescription:"A modest timber fishing household with a boarded lower front, sliding openings and a thatched roof.",
    gearDescription:"A dry timber store for nets, floats, lines and sculling gear.",
    nets:"Nets and float lines on a mending rail",catch:"Fish-sorting trays",
    prepare:"Checking float lines and mending nets",receive:"Landing the inshore catch",landingActivity:"work",
    sort:"Sorting fish into shallow trays",share:"Selling fresh fish to local buyers"},
},{
  id:"middle-kingdom-nile-fishing",craft:"papyrus",method:"seine",waters:["river","lake"],revision:6,cultures:["north-african-west-asian"],years:[bce(2100).year,bce(1650).year],bounds:[29,24,33,31.7],
  home:"worksite-earth-fishing-house",gear:"worksite-reed-gear-shelter",
  boat:"worksite-reed-skiff",nets:"worksite-seine-pegs",sorting:"worksite-fish-mat",
  households:[2,3],sources:["https://www.metmuseum.org/art/collection/search/545402",
    "https://www.metmuseum.org/art/collection/search/544126"],
  note:"Middle Kingdom Nile landing: seine work is documented in Theban reliefs, and light reed boats in funerary models. The modest mudbrick shore house, reed gear shelter and basket/mat handling area are reconstructions. Elite sporting scenes inform boat construction, not the social organisation of an ordinary fishing household. This is not a claim that all Nile fishing used reed craft.",
  gearInterior:{wall:"reed",floor:"earth",door:"opening",windows:"none"},
  practice:{boat:"Lashed reed fishing skiff",boatDescription:"A light skiff of tightly bound reed bundles with rising ends, a low working surface and a small reed mat, with wooden paddles stowed along the bundles.",
    homeDescription:"A modest mudbrick shore house, with an earthen roof over timber and reed matting, a timber door and high ventilation openings.",
    gearDescription:"A shaded reed-mat shelter for seine ropes, nets, paddles and baskets.",
    nets:"Seine net and hauling ropes on low pegs",catch:"Reed sorting mat",
    prepare:"Mending the seine and checking its hauling ropes",receive:"Hauling the seine catch onto the bank",landingActivity:"haul",
    sort:"Sorting the river catch on reed mats",share:"Distributing the day's fish"},
}];
export function waterfrontFor(s:WorldSetting) {
  return (s.worksiteRevision??1)>=4 && s.settlement!=="camp" ? waterfrontProfiles.find(p=>
    (s.worksiteRevision??1)>=(p.revision??4) && (!p.cultures || p.cultures.includes(s.culture)) && s.year>=p.years[0] && s.year<p.years[1] && s.lon>=p.bounds[0] && s.lat>=p.bounds[1] && s.lon<=p.bounds[2] && s.lat<=p.bounds[3]) : undefined;
}

/** An industrial metropolis has docks on its shore: a bulkhead and made
 * ground, not a beach or a fishing landing. */
export const docklands=(s:WorldSetting)=>
  industrialized(s) && (s.settlement==="port" || s.settlement==="city") && (s.population??0)>=(s.settlement==="port" && s.water!=="none" ? 20000 : 100000);

export type PortFamilyId =
  | "ancient-med-nile"
  | "medieval-euro"
  | "indian-ocean-dhow"
  | "east-asian-junk"
  | "atlantic-sail"
  | "industrial-steam"
  | "modern-port";

export type PortShopSpec = {
  kind: string;
  name: string;
  item: string;
  input: string;
  role: string;
  yield?: number;
  limit?: number;
  about: string;
};

export type PortProfile = {
  family: PortFamilyId;
  mode: "steam" | "sailing";
  bulkhead: "none" | "stone" | "timber" | "modern";
  hull: "fluyt" | "dhow" | "freighter";
  /** Target historical vessel silhouette for Phase 2 hull sprites. */
  hullStyle: "roundship" | "cog" | "carrack" | "dhow" | "junk" | "fluyt" | "brig" | "freighter";
  vesselName: string;
  vesselAbout: string;
  cargo: string;
  cargoVisual: "sack" | "bale";
  cargoLabel: string;
  cargoUnit: string;
  secondaryGood?: string;
  warehouseName: string;
  warehouseAbout: string;
  merchantRole: string;
  factorRole: string;
  moored: boolean;
  shops: readonly PortShopSpec[];
};

export function sailingPort(place: string | undefined, year: number) {
  if (year >= 1600 && year < 1800) {
    if (["city-amsterdam","rotterdam","city-hamburg"].includes(place ?? "")) return {hull:"fluyt",cargo:"grain"} as const;
    if (["city-gdansk","city-riga"].includes(place ?? "")) return {hull:"fluyt",cargo:"cloth"} as const;
  }
  if (year >= 1600 && year < 1850 && ["city-surat","city-muscat","city-mombasa","city-zanzibar"].includes(place ?? ""))
    return {hull:"dhow",cargo:"cloth"} as const;
}

const inBox = (lon: number, lat: number, w: number, s: number, e: number, n: number) =>
  lon >= w && lon <= e && lat >= s && lat <= n;

/** Procedural maritime port profile for any coastal or major-river port/city
 * across eras (-2600 to 2060) and global regions. */
export function portProfileFor(s: WorldSetting, place?: string, radius?: number): PortProfile | undefined {
  if (s.settlement === "camp" || s.settlement === "farm" || s.settlement === "village") return undefined;
  if (s.water === "none") return undefined;
  const legacy = sailingPort(place ?? s.placeId, s.year);
  const pop = s.population ?? 0;
  const isPort = s.settlement === "port";
  const majorWater = s.water.startsWith("coast") || s.water === "island" || s.water === "ocean" || s.water.startsWith("river");
  if (!legacy && !docklands(s)) {
    if (!majorWater) return undefined;
    if (!isPort && pop < 15000 && (radius ?? 0) < 62) return undefined;
    if (s.year < -1200) return undefined;
  }

  const { year, lon, lat, culture } = s;
  const steam = year >= 1885 && industrialized(s);

  // Industrial steam (1885–1964) and modern bulk/freight ports (1965+).
  if (steam) {
    const family: PortFamilyId = year >= 1965 ? "modern-port" : "industrial-steam";
    let cargo = "grain", cargoLabel = "grain", cargoUnit = "grain sack", factorRole = "Grain factor";
    if (inBox(lon, lat, -10, 30, 38, 45.5)) {
      cargo = "wine"; cargoLabel = "wine"; cargoUnit = "wine cask"; factorRole = "Wine merchant";
    } else if (culture === "east-asian" || inBox(lon, lat, 100, 18, 146, 44)) {
      cargo = year < 1945 ? "tea" : "grain";
      cargoLabel = cargo === "tea" ? "tea" : "grain";
      cargoUnit = cargo === "tea" ? "tea chest" : "grain sack";
      factorRole = cargo === "tea" ? "Tea broker" : "Grain trader";
    } else if (culture === "south-asian" || culture === "southeast-asian" || inBox(lon, lat, 66, -10, 128, 25)) {
      cargo = "pepper"; cargoLabel = "spice"; cargoUnit = "spice crate"; factorRole = "Spice factor";
    } else if (lon < -30 && lat < 28) {
      cargo = "coffee"; cargoLabel = "coffee"; cargoUnit = "coffee sack"; factorRole = "Coffee broker";
    } else if ((lon < -118 && lat >= 44) || (lon >= 5 && lon <= 32 && lat >= 58)) {
      cargo = "wood"; cargoLabel = "timber"; cargoUnit = "timber load"; factorRole = "Timber merchant";
    }
    return {
      family, mode: "steam", bulkhead: "modern", hull: "freighter", hullStyle: "freighter",
      vesselName: year >= 1965 ? "Coastal cargo freighter" : "Steam coastal freighter",
      vesselAbout: "A steel-hulled freighter working the quay under the wharf crane.",
      cargo, cargoVisual: cargo === "grain" || cargo === "coffee" ? "sack" : "bale",
      cargoLabel, cargoUnit, warehouseName: "Pier freight warehouse",
      warehouseAbout: `The wharf crane lands ${cargoLabel} on the pier. A tally clerk weighs each consignment before dispatch.`,
      merchantRole: factorRole, factorRole, moored: true, shops: [],
    };
  }

  // Legacy authored sailing ports keep their exact historical hulls and cargoes.
  if (legacy) {
    const grain = legacy.cargo === "grain";
    const fluyt = legacy.hull === "fluyt";
    const amsterdam = (place ?? s.placeId) === "city-amsterdam";
    return {
      family: fluyt ? "atlantic-sail" : "indian-ocean-dhow",
      mode: "sailing",
      bulkhead: fluyt ? "stone" : (pop >= 18000 || isPort ? "stone" : "none"),
      hull: legacy.hull,
      hullStyle: fluyt ? "fluyt" : "dhow",
      vesselName: fluyt ? (grain ? "Baltic grain fluyt" : "Cloth-laden fluyt") : "Lateen trading dhow",
      vesselAbout: fluyt
        ? "Three masts carry furled canvas while the lighter comes alongside."
        : "A trading vessel with a lateen yard and a deep cargo hold.",
      cargo: legacy.cargo,
      cargoVisual: grain ? "sack" : "bale",
      cargoLabel: grain ? "Baltic grain" : "cloth",
      cargoUnit: grain ? "grain sack" : "cloth bale",
      secondaryGood: amsterdam ? "pepper" : fluyt ? "salt" : "pepper",
      warehouseName: grain ? "Baltic grain warehouse" : "Cloth warehouse",
      warehouseAbout: grain
        ? "Baltic grain comes ashore in sacks. A hoist under the gable lifts each delivery to the dry loft."
        : "Bales come ashore by lighter. Porters carry them inland to be opened and measured.",
      merchantRole: grain ? "Grain factor" : "Cloth merchant",
      factorRole: grain ? "Grain factor" : "Cloth merchant",
      moored: true,
      shops: amsterdam
        ? [
            { kind: "bakery", name: "Quayside bakery", item: "bread", input: "grain", role: "Baker", yield: 4, limit: 16,
              about: "The baker buys Baltic grain from the warehouse and bakes bread for the neighbourhood." },
            { kind: "grocer", name: "Pepper grocer", item: "pepper", input: "pepper", role: "Grocer", yield: 1, limit: 6,
              about: "The grocer buys pepper from the East Indies consignments at the warehouse and sells it by measure." },
          ]
        : grain
          ? [{ kind: "bakery", name: "Quayside bakery", item: "bread", input: "grain", role: "Baker", yield: 4, limit: 14,
              about: "Fresh loaves baked from sacks landed at the grain quay." }]
          : [{ kind: "draper", name: "Quayside draper", item: "cloth-bolt", input: "cloth-bolt", role: "Cloth merchant", yield: 1, limit: 8,
              about: "Bolts of woven cloth opened from newly landed bales." }],
    };
  }

  const bigQuay = isPort || pop >= 18000 || (radius ?? 0) >= 68;

  // 1. Ancient Mediterranean, Nile & Near Eastern maritime ports (-1200 to 499).
  if (year < 500 && (culture === "european" || culture === "north-african-west-asian" || inBox(lon, lat, -10, 22, 50, 47))) {
    const nile = inBox(lon, lat, 28, 22, 35, 32.5);
    const cargo = nile ? "grain" : "wine";
    return {
      family: "ancient-med-nile",
      mode: "sailing",
      bulkhead: bigQuay ? "stone" : "none",
      hull: "dhow",
      hullStyle: "roundship",
      vesselName: nile ? "Alexandrian grain freighter" : "Mediterranean merchant roundship",
      vesselAbout: nile
        ? "A broad-beamed grain ship riding low in the harbour while lighters ferry sacks to the stone quay."
        : "A deep-bellied merchant hull stacked with terracotta amphorae under a furled square sail.",
      cargo,
      cargoVisual: nile ? "sack" : "bale",
      cargoLabel: nile ? "Nile grain" : "wine",
      cargoUnit: nile ? "grain sack" : "wine amphora",
      secondaryGood: nile ? "cloth-bolt" : "amphora",
      warehouseName: nile ? "Harbour grain horreum" : "Quayside amphora store",
      warehouseAbout: nile
        ? "A stone granary beside the basin where royal scribes tally grain sacks bound for the Mediterranean."
        : "Rows of pitched terracotta amphorae, wine jars and salt stacked in the shade of the quay store.",
      merchantRole: nile ? "Grain merchant" : "Wine merchant",
      factorRole: nile ? "Grain merchant" : "Wine merchant",
      moored: nile,
      shops: nile
        ? [
            { kind: "bakery", name: "Harbour bakery", item: "bread", input: "grain", role: "Baker", yield: 4, limit: 12,
              about: "Flat loaves baked from grain weighed at the harbour horreum." },
            { kind: "linen", name: "Quayside linen stall", item: "cloth-bolt", input: "cloth-bolt", role: "Linen merchant", yield: 1, limit: 6,
              about: "Fine Egyptian linen bolts awaiting coastal traders." },
          ]
        : [
            { kind: "vintner", name: "Quayside wine shop", item: "wine", input: "wine", role: "Wine merchant", yield: 1, limit: 10,
              about: "Amphora wine drawn straight from vessels moored at the stone mole." },
            { kind: "potter", name: "Amphora & salt factor", item: "amphora", input: "amphora", role: "Merchant", yield: 1, limit: 6,
              about: "Sealed shipping jars and sea salt traded along the quay." },
          ],
    };
  }

  // 2. East & Southeast Asian junk ports (-200 to 1884).
  if (culture === "east-asian" || (culture === "southeast-asian" && lon >= 100) || inBox(lon, lat, 100, 10, 146, 44)) {
    const japan = inBox(lon, lat, 129, 30, 146, 44);
    const cargo = japan ? "grain" : "silk";
    const sec = japan ? "rice-wine" : (year >= 600 ? "porcelain-bowl" : "glazed-jar");
    return {
      family: "east-asian-junk",
      mode: "sailing",
      bulkhead: bigQuay ? (japan ? "timber" : "stone") : "none",
      hull: japan ? "fluyt" : "dhow",
      hullStyle: "junk",
      vesselName: japan ? "Coastal rice merchant vessel" : "Ocean trading junk",
      vesselAbout: japan
        ? "A broad cedar coastal freighter built for domain rice bales, sake casks and silk."
        : "A high-sterned trading junk with battened sails and watertight cargo holds.",
      cargo,
      cargoVisual: japan ? "sack" : "bale",
      cargoLabel: japan ? "rice" : "silk",
      cargoUnit: japan ? "rice bale" : "silk bale",
      secondaryGood: sec,
      warehouseName: japan ? "Quayside rice kura" : "Maritime silk & porcelain godown",
      warehouseAbout: japan
        ? "White-plastered storehouse walls keeping tax rice and coastal freight dry beside the timber wharf."
        : "Locked timber-and-brick godowns storing silk bolts, kiln porcelain and tea crates off the junks.",
      merchantRole: japan ? "Rice broker" : "Silk broker",
      factorRole: japan ? "Rice broker" : "Silk broker",
      moored: true,
      shops: japan
        ? [
            { kind: "sake", name: "Wharfside sake dealer", item: "rice-wine", input: "rice-wine", role: "Merchant", yield: 1, limit: 8,
              about: "Casks of brewed rice wine landed from coastal freighters." },
          ]
        : [
            { kind: "porcelain", name: "Kiln porcelain dealer", item: sec, input: sec, role: "Merchant", yield: 1, limit: 8,
              about: "Blue-and-white bowls and glazed jars packed in straw off the coastal junks." },
            ...(year >= 1100 ? [{ kind: "tea", name: "Quayside tea house", item: "tea", input: "tea", role: "Tea merchant", yield: 1, limit: 8,
              about: "Compressed tea bricks and loose leaf weighed beside the harbour." }] : []),
          ],
    };
  }

  // 3. Islamic, Red Sea, Persian Gulf, South Asian & Swahili Indian Ocean dhow ports (500 to 1884).
  if (
    culture === "north-african-west-asian" ||
    culture === "south-asian" ||
    culture === "east-southern-african" ||
    culture === "southeast-asian" ||
    inBox(lon, lat, 32, -16, 108, 36)
  ) {
    const spiceBelt = culture === "south-asian" || culture === "southeast-asian" || inBox(lon, lat, 72, -10, 108, 22);
    const coffeeBelt = year >= 1500 && inBox(lon, lat, 36, 10, 52, 24);
    const cargo = spiceBelt ? "pepper" : coffeeBelt ? "coffee" : "cloth";
    const sec = cargo === "pepper" ? "cloth-bolt" : "pepper";
    return {
      family: "indian-ocean-dhow",
      mode: "sailing",
      bulkhead: bigQuay ? "stone" : "none",
      hull: "dhow",
      hullStyle: "dhow",
      vesselName: "Lateen trading dhow",
      vesselAbout: "A sewn-or-planked Indian Ocean dhow rigged with a sweeping lateen yard for the monsoon winds.",
      cargo,
      cargoVisual: cargo === "coffee" ? "sack" : "bale",
      cargoLabel: cargo === "pepper" ? "black pepper" : cargo === "coffee" ? "coffee" : "cotton cloth",
      cargoUnit: cargo === "pepper" ? "spice sack" : cargo === "coffee" ? "coffee sack" : "cloth bale",
      secondaryGood: sec,
      warehouseName: cargo === "pepper" ? "Monsoon spice godown" : cargo === "coffee" ? "Quayside coffee funduq" : "Monsoon cloth godown",
      warehouseAbout: "Cool stone vaults along the waterfront holding monsoon consignments until the caravans and brokers collect them.",
      merchantRole: cargo === "pepper" ? "Spice merchant" : cargo === "coffee" ? "Coffee merchant" : "Cloth merchant",
      factorRole: cargo === "pepper" ? "Spice factor" : cargo === "coffee" ? "Coffee broker" : "Cloth merchant",
      moored: false,
      shops: [
        { kind: "spice", name: cargo === "pepper" ? "Spice broker's stall" : "Pepper & spice stall", item: "pepper", input: "pepper",
          role: "Spice merchant", yield: 1, limit: 8, about: "Black pepper and aromatics measured from the monsoon dhows." },
        { kind: "draper", name: "Cotton & linen dealer", item: "cloth-bolt", input: "cloth-bolt",
          role: "Cloth merchant", yield: 1, limit: 8, about: "Printed cottons and fine textiles brought ashore by lighter." },
      ],
    };
  }

  // 4. Medieval & Renaissance Europe & Mediterranean (500 to 1599).
  if (year < 1600) {
    const med = lat < 46;
    const northSea = lon >= 4 && lat >= 50;
    const cargo = med ? (year >= 1100 ? "pepper" : "wine") : northSea ? "grain" : "wool";
    const sec = med ? "wine" : "salt";
    return {
      family: "medieval-euro",
      mode: "sailing",
      bulkhead: bigQuay ? (med || year >= 1350 ? "stone" : "timber") : "none",
      hull: med ? "dhow" : "fluyt",
      hullStyle: med ? "carrack" : "cog",
      vesselName: med ? "Mediterranean trading carrack" : "Hanseatic trading cog",
      vesselAbout: med
        ? "A high-sided Mediterranean merchantman unloading Levant spices, silks and casks of wine onto the stone quay."
        : "A clinker-planked northern cog with high castles and a broad hold for grain, wool and salt barrels.",
      cargo,
      cargoVisual: cargo === "grain" ? "sack" : "bale",
      cargoLabel: cargo === "pepper" ? "spices" : cargo === "wine" ? "wine" : cargo === "wool" ? "wool" : "grain",
      cargoUnit: cargo === "grain" ? "grain sack" : cargo === "wine" ? "wine cask" : cargo === "wool" ? "wool pack" : "spice bale",
      secondaryGood: sec,
      warehouseName: med ? "Quayside fondaco warehouse" : "Staple quay warehouse",
      warehouseAbout: med
        ? "A vaulted harbour warehouse and merchants' lodging storing imported spices, silks and wine."
        : "Timber-framed wharf lofts with gable hoists for wool packs, grain sacks and salt barrels.",
      merchantRole: med ? "Spice & wine merchant" : cargo === "wool" ? "Wool stapler" : "Port factor",
      factorRole: med ? "Fondaco factor" : cargo === "wool" ? "Wool stapler" : "Grain factor",
      moored: true,
      shops: med
        ? [
            { kind: "vintner", name: "Quayside wine cellar", item: "wine", input: "wine", role: "Vintner", yield: 1, limit: 10,
              about: "Casks of Malmsey and coastal wine rolled straight off the quay." },
            { kind: "spice", name: "Fondaco spice stall", item: "pepper", input: "pepper", role: "Spice merchant", yield: 1, limit: 6,
              about: "Levant pepper and aromatics weighed by brass balance." },
          ]
        : [
            { kind: "salt", name: "Salt & provisions stall", item: "salt", input: "salt", role: "Merchant", yield: 1, limit: 10,
              about: "Coarse bay salt for curing fish and meat, landed straight from the cog." },
            { kind: "bakery", name: "Wharfside bakery", item: "bread", input: "grain", role: "Baker", yield: 4, limit: 12,
              about: "Hardtack and fresh bread sold to dockhands and ship crews." },
          ],
    };
  }

  // 5. Atlantic & Global Age of Sail (1600 to 1884): Europe, Americas, West/South Africa.
  const americas = lon < -30;
  const warmAtlantic = lat < 36;
  const westAfrica = inBox(lon, lat, -20, -35, 32, 18);
  let cargo = "grain", cargoLabel = "grain", cargoUnit = "grain sack", sec = "pepper";
  let warehouseName = "Quayside merchant warehouse", merchantRole = "Wharf merchant", vesselName = "Atlantic trading brig";
  if (americas && warmAtlantic) {
    cargo = year >= 1740 && lat < 10 ? "coffee" : "pipe-tobacco";
    cargoLabel = cargo === "coffee" ? "coffee" : "cured tobacco";
    cargoUnit = cargo === "coffee" ? "coffee sack" : "tobacco hogshead";
    sec = "wine";
    warehouseName = cargo === "coffee" ? "Quayside coffee warehouse" : "Tobacco inspection warehouse";
    merchantRole = cargo === "coffee" ? "Coffee factor" : "Tobacco factor";
    vesselName = "Atlantic merchant brig";
  } else if (americas) {
    cargo = lat >= 41 ? "wood" : "grain";
    cargoLabel = cargo === "wood" ? "timber" : "grain";
    cargoUnit = cargo === "wood" ? "timber bundle" : "grain sack";
    sec = "pipe-tobacco";
    warehouseName = cargo === "wood" ? "Timber & provisions wharf" : "Atlantic grain warehouse";
    merchantRole = cargo === "wood" ? "Timber merchant" : "Grain factor";
  } else if (westAfrica) {
    cargo = "cloth";
    cargoLabel = "trade cloth";
    cargoUnit = "cloth bale";
    sec = "salt";
    warehouseName = "Coastal trade storehouse";
    merchantRole = "Port trader";
    vesselName = "Coastal merchant brig";
  } else if (lat < 45) {
    cargo = "wine";
    cargoLabel = "wine";
    cargoUnit = "wine pipe";
    sec = "pepper";
    warehouseName = "Harbour wine lodge";
    merchantRole = "Wine merchant";
    vesselName = "Atlantic merchant brig";
  } else {
    cargo = "grain";
    cargoLabel = "grain";
    cargoUnit = "grain sack";
    sec = year >= 1700 ? "tea" : "pepper";
    warehouseName = "Quayside merchant warehouse";
    merchantRole = "Grain factor";
  }

  return {
    family: "atlantic-sail",
    mode: "sailing",
    bulkhead: bigQuay ? (americas && lat >= 41 ? "timber" : "stone") : "none",
    hull: "fluyt",
    hullStyle: year >= 1720 ? "brig" : "fluyt",
    vesselName,
    vesselAbout: "A square-rigged merchantman moored along the wharf with cargo tackle rigged from the mainyard.",
    cargo,
    cargoVisual: cargo === "grain" || cargo === "coffee" || cargo === "salt" ? "sack" : "bale",
    cargoLabel,
    cargoUnit,
    secondaryGood: sec,
    warehouseName,
    warehouseAbout: `Storehouse lofts and tally rooms handling ${cargoLabel} consignments bound across the sea.`,
    merchantRole,
    factorRole: merchantRole,
    moored: true,
    shops: [
      { kind: "secondary", name: sec === "tea" ? "Quayside tea dealer" : sec === "wine" ? "Harbour wine shop" : sec === "pipe-tobacco" ? "Tobacconist's stall" : "Port provisions stall",
        item: sec, input: sec, role: "Merchant", yield: 1, limit: 8,
        about: `Imported goods weighed and sold straight from the merchant warehouse.` },
    ],
  };
}

/** Whether a settlement's shoreline should be engineered with a masonry/timber quay bulkhead. */
export type PortCustomsSpec = {
  customsName: string;
  customsAbout: string;
  officerRole: string;
  guardRole: string;
  tavernName: string;
  tavernAbout: string;
  tavernItem: string;
  chandlerName: string;
  chandlerAbout: string;
  chandlerItem: string;
};

/** Period- and region-authentic customs house, sailors' tavern, and ship chandler metadata for a maritime port. */
export function portCustomsFor(s: WorldSetting, family: PortFamilyId): PortCustomsSpec {
  const lon = s.lon, lat = s.lat, year = s.year;
  const japan = s.culture === "east-asian" && inBox(lon, lat, 128, 30, 146, 46);
  const med = inBox(lon, lat, -6, 30, 36, 46);
  switch (family) {
    case "ancient-med-nile":
      return {
        customsName: "Harbour Portorium & Customs",
        customsAbout: "Limenarchs and customs scribes weigh incoming grain, oil and wine, stamp terracotta seals, and collect harbour dues.",
        officerRole: "Portorium Collector",
        guardRole: "Limenarch's Guard",
        tavernName: "Quayside Sailors' Thermopolium",
        tavernAbout: "Stone-countered wine shop where deckhands and grain pilots drink watered wine and swap sea routes.",
        tavernItem: "wine",
        chandlerName: "Ship Chandler & Cordage Store",
        chandlerAbout: "Coils of hemp hawser, pine pitch, linen sailcloth and spare oars stacked beside the mole.",
        chandlerItem: "wood",
      };
    case "medieval-euro":
      return {
        customsName: med ? "Dogana & Harbour Customs" : "Staple Custom House",
        customsAbout: med
          ? "Venetian-style sea customs house where scribes assess Levantine spices, wine and cloth before release to the city."
          : "Stone weighhouse and customs hall collecting tonnage dues and sealing foreign consignments.",
        officerRole: med ? "Dogana Clerk" : "Harbormaster",
        guardRole: med ? "Dogana Watchman" : "Customs Watchman",
        tavernName: med ? "Osteria del Porto" : "Quayside Mariners' Tavern",
        tavernAbout: "Low-beamed dockside taproom filled with carrack crews, pilots and lightermen coming off watch.",
        tavernItem: "wine",
        chandlerName: "Ship Chandler & Sailmaker",
        chandlerAbout: "Tarred rigging, canvas bolts, wooden blocks and salt provisions for outbound crews.",
        chandlerItem: "cloth-bolt",
      };
    case "indian-ocean-dhow":
      return {
        customsName: "Shahbandar's Customs House",
        customsAbout: "The port master's shaded court where monsoon manifests are tallied, customs duties levied, and merchants assigned berths.",
        officerRole: "Shahbandar's Clerk",
        guardRole: "Diwan Port Watch",
        tavernName: year >= 1500 ? "Monsoon Coffee & Tea House" : "Harbour Sherbet & Tea Court",
        tavernAbout: "Breezy waterfront pavilion where dhow nakhodas, pilots and caravan brokers gather between tides.",
        tavernItem: year >= 1500 ? "coffee" : "tea",
        chandlerName: "Rigging & Coir Chandler",
        chandlerAbout: "Coir rope, shark-oil caulking, teak spars and woven cotton sails for monsoon voyages.",
        chandlerItem: "cloth-bolt",
      };
    case "east-asian-junk":
      return {
        customsName: japan ? "Bugyōsho Harbour Office" : "Shibosi Maritime Customs",
        customsAbout: japan
          ? "Magistrate's waterfront office inspecting foreign cargo manifests, tallying silver and issuing berth permits."
          : "Imperial maritime trade superintendency taxing silk, porcelain and tea cargoes and sealing bonded godowns.",
        officerRole: japan ? "Harbour Magistrate Clerk" : "Maritime Trade Officer",
        guardRole: japan ? "Bugyōsho Guard" : "Shibosi Patrol",
        tavernName: japan ? "Wharfside Sake & Tea House" : "Harbour Tea & Wine Pavilion",
        tavernAbout: "Lantern-lit waterside hall serving warm rice wine and tea to junk crews and river pilots.",
        tavernItem: japan ? "rice-wine" : "tea",
        chandlerName: "Junk Chandler & Rope Store",
        chandlerAbout: "Bamboo sail battens, tung-oil caulking, hemp hawsers and camphor planks for coastal junks.",
        chandlerItem: "wood",
      };
    case "atlantic-sail":
      return {
        customsName: "Custom House & Weighhouse",
        customsAbout: "Tall-windowed port custom house with its Long Room for ship's masters, tidewaiters' watch desk and bonded cellars.",
        officerRole: "Customs Gauger",
        guardRole: "Tidewaiter",
        tavernName: "The Anchor & Compass Tavern",
        tavernAbout: "Smoky quayside tavern where deep-water sailors sign articles, hear shipping news and drink rum or wine.",
        tavernItem: "wine",
        chandlerName: "Ship Chandler & Cooper",
        chandlerAbout: "Salt provisions, sailcloth bolts, oak staves, tar barrels and brass compasses for Atlantic crossings.",
        chandlerItem: "salt",
      };
    case "industrial-steam":
      return {
        customsName: "Harbormaster & Custom House",
        customsAbout: "Masonry port office managing berth assignments, steamship manifests, bonded freight sheds and maritime clearances.",
        officerRole: "Customs Inspector",
        guardRole: "Port Police",
        tavernName: "Dockside Seamen's Tavern",
        tavernAbout: "Brisk harbourfront public house crowded with stevedores, stokers, tug crews and coastal mates.",
        tavernItem: "coffee",
        chandlerName: "Marine Chandler & Outfitter",
        chandlerAbout: "Steel wire hawsers, oilskins, brass lanterns, boiler fittings and ships' stores.",
        chandlerItem: "wood",
      };
    case "modern-port":
      return {
        customsName: "Port Authority & Customs",
        customsAbout: "Modern harbour control and customs inspection office overseeing vessel traffic, bonded freight and crew clearances.",
        officerRole: "Customs Inspector",
        guardRole: "Port Police",
        tavernName: "Harbour Crew Café",
        tavernAbout: "All-hours dockside diner and coffee bar for crane operators, pilots, lorry drivers and merchant crew.",
        tavernItem: "coffee",
        chandlerName: "Marine Supply Store",
        chandlerAbout: "Mooring lines, safety gear, marine hardware and vessel provisions.",
        chandlerItem: "wood",
      };
  }
}

export type SeaRoute = {
  placeId: string;
  name: string;
  lon: number;
  lat: number;
  km: number;
  days: number;
  fare: number;
};

/** Real coastal destination ports reachable by sea from a port setting, scaled by era sailing range and speed. */
export function seaRoutesFrom(s: Pick<WorldSetting, "placeId" | "lon" | "lat" | "year"> | undefined, limit = 3): SeaRoute[] {
  if (!s) return [];
  const rad = Math.PI / 180;
  const distKm = (lon: number, lat: number) => {
    const dLat = (lat - s.lat) * rad, dLon = (lon - s.lon) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(s.lat * rad) * Math.cos(lat * rad) * Math.sin(dLon / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };
  const maxKm = s.year < 500 ? 1500 : s.year < 1500 ? 2200 : s.year < 1885 ? 3600 : 6000;
  const kmPerDay = s.year < 500 ? 110 : s.year < 1500 ? 155 : s.year < 1885 ? 220 : s.year < 1970 ? 520 : 740;
  const seen = new Set<string>();
  const out: SeaRoute[] = [];
  for (const pl of places) {
    if (pl.id === s.placeId || pl.settlement === "village" || pl.water === "none") continue;
    if (!pl.water.startsWith("coast") && pl.water !== "island" && pl.water !== "ocean") continue;
    if (seen.has(pl.name)) continue;
    const km = distKm(pl.lon, pl.lat);
    if (km < 45 || km > maxKm) continue;
    seen.add(pl.name);
    const days = Math.max(1, Math.round(km / kmPerDay));
    const fare = Math.max(2, Math.min(8, Math.ceil(days * 0.75) + 1));
    out.push({ placeId: pl.id, name: pl.name, lon: pl.lon, lat: pl.lat, km, days, fare });
  }
  out.sort((a, b) => a.km - b.km);
  return out.slice(0, limit);
}

export function portQuay(s: WorldSetting, place?: string): { style: "sett" | "plank"; piers: boolean } | undefined {
  if (docklands(s)) return { style: "sett", piers: true };
  const p = portProfileFor(s, place);
  if (!p || p.bulkhead === "none") return undefined;
  return { style: p.bulkhead === "timber" ? "plank" : "sett", piers: p.mode === "steam" };
}

const shelters:Record<WorldSetting["architecture"],[string,string]>={
  mudbrick:["worksite-earth-fishing-house","worksite-reed-gear-shelter"],courtyard:["worksite-earth-fishing-house","worksite-reed-gear-shelter"],
  timber:["worksite-fishing-cottage","worksite-fishing-gear"],classical:["worksite-fishing-cottage","worksite-fishing-gear"],
  board:["worksite-plank-fishing-house","worksite-plank-fishing-store"],shelter:["worksite-plank-fishing-house","worksite-reed-gear-shelter"],
};
/** The fishing landing for any place with water and boats to fish from: a
 * researched profile where one covers the place and date, else one built from
 * the general fishing rules, with stand-in buildings until it has its own. */
export function fishingWaterfront(s:WorldSetting):WaterfrontProfile|undefined {
  const authored=waterfrontFor(s);
  if(authored || (s.worksiteRevision??1)<7 || s.settlement==="camp" || s.settlement==="farm" || !waterOf(s) || !Object.keys(hullWeights(s)).length)return authored;
  // A people that builds its own village form keeps it: a ring or a row of
  // its own houses, not stand-in shore houses outside it.
  if(docklands(s) && s.settlementPattern!=="waterfront")return;
  const way=lifeway(s);
  const local=way && lifewayHouses(way,s);
  if(local?.length && s.settlementPattern!=="waterfront")return;
  const [stand,gear]=shelters[s.architecture];
  // Where the region has its own house, the fishers live in one.
  const home=local?.[0] ?? vernacularHouses(s)[0] ?? stand;
  const dry=s.climate==="arid" || s.climate==="tropical" || s.climate==="monsoon";
  return {id:"fishing-landing",years:[s.year,s.year+1],bounds:[s.lon,s.lat,s.lon,s.lat],home,gear,
    boat:"worksite-plank-skiff",nets:"worksite-net-rail",sorting:dry ? "worksite-fish-mat" : "worksite-fish-trays",
    households:s.settlement==="village" ? [2,4] : [2,3],revision:7,sources:[],
    note:"Built from the general fishing rules: craft from the climate and tools of the place and date, method by household. Buildings are stand-ins."};
}

type RiverStall = {art:string; item:string; name:string; role:string; description:string};
const riverMarkets: {material:"brick"|"limestone"; years:[number,number]; bounds:[number,number,number,number]; stalls:RiverStall[]}[] = [
  {material:"brick",years:[-3000,-1200],bounds:[43,29,48.5,34.5],stalls:[
    {art:"copper",item:"copper-ingot",name:"Copper weighing bench",role:"Copper merchant",description:"The merchant balances copper against stone weights and marks each delivery on wet clay."},
    {art:"beer",item:"barley-beer",name:"Beer jars under a reed awning",role:"Beer seller",description:"A brewer has brought jars from town. Small cups stand in the shade for the boat crews."}]},
  {material:"limestone",years:[-2055,-1070],bounds:[30,24,33,31.5],stalls:[
    {art:"grain",item:"grain",name:"Grain measuring stand",role:"Grain merchant",description:"Open baskets stand beside the grain measure. Each load is measured before it leaves the landing."},
    {art:"linen",item:"cloth-bolt",name:"Linen measuring bench",role:"Linen merchant",description:"Lengths of pale linen lie folded beneath the striped awning, bound for households along the river."}]},
  {material:"brick",years:[-2600,-1300],bounds:[66,23,76,33],stalls:[
    {art:"grain",item:"grain",name:"Indus grain weighing stall",role:"Grain merchant",description:"Polished chert weights and reed grain baskets sit on the baked-brick landing above the riverboats."},
    {art:"linen",item:"cloth-bolt",name:"Cotton cloth awning",role:"Cotton merchant",description:"Woven cotton bales stacked under a shaded awning awaiting river barges."}]},
  {material:"brick",years:[-1600,500],bounds:[104,22,123,40],stalls:[
    {art:"grain",item:"grain",name:"River grain tally bench",role:"Grain broker",description:"Sacks of millet and rice weighed beside the stepped brick bank before loading onto river barges."},
    {art:"linen",item:"silk",name:"Silk & hemp cloth stall",role:"Silk merchant",description:"Wrapped bolts of silk and hemp cloth inspected in the shade of the landing."}]},
  {material:"limestone",years:[-600,1200],bounds:[74,20,91,30],stalls:[
    {art:"grain",item:"grain",name:"Ghat grain stand",role:"Grain merchant",description:"Grain baskets and brass measures set on the stone steps where river boats unload."},
    {art:"linen",item:"cloth-bolt",name:"Muslin & spice bench",role:"Cloth merchant",description:"Fine cottons and tied spice bundles traded beside the river landing."}]},
  {material:"brick",years:[500,1750],bounds:[-8,11,5,18],stalls:[
    {art:"grain",item:"salt",name:"Saharan salt slab bench",role:"Salt merchant",description:"Slabs of rock salt brought by river pirogue from the desert bends, traded against millet and gold dust."},
    {art:"linen",item:"cloth-bolt",name:"Woven strip-cloth stall",role:"Cloth merchant",description:"Narrow-loom cotton strips and indigo-dyed cloth laid out for Niger river boatmen."}]},
];
export function riverMarket(s:WorldSetting) {
  if (s.settlement==="camp" || s.settlement==="farm") return;
  return riverMarkets.find(({years,bounds:[w,b,e,n]})=>s.year>=years[0] && s.year<years[1] && s.lon>=w && s.lon<=e && s.lat>=b && s.lat<=n);
}
