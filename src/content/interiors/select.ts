import { civicRules } from "../settlements/civic";
import { localWorship, worship } from "./worship";
import { waterfrontProfiles } from "../settlements/waterfronts";
import { shopFor, shopKind } from "./shops";
import { regionalHall } from "./civic";
import { farmComplexInterior, worksiteInterior } from "./worksites";
import { interiorProfile, type InteriorProfile } from "./index";
import type { RoomTemplate } from "./types";

export type InteriorSite = {
  worshipSchool?: string;
  lon: number;
  lat: number;
  year: number;
  /** Settlement form from the world setting: city, town, village, camp... */
  settlement?: string;
  /** Tents, shelters or other portable dwellings rather than houses. */
  camp?: boolean;
  /** Entered through the roof, as at Çatalhöyük. */
  roofHatch?: boolean;
  /** What a public building is for, from its claim (`buildingUse`). */
  use?: string;
  /** The building's art frame outside, which says a round hut from a longhouse. */
  frame?: string;
  /** The setting's climate, for the fallback where no region has a house. */
  climate?: string;
};

type Rule = { lon: [number, number]; lat: [number, number]; from?: number; to?: number; pick: (s: InteriorSite) => string };
const urban = (s: InteriorSite) => s.settlement === "city" || s.settlement === "town" || s.settlement === "port";

// First match wins, so narrower regions and dates come before broader ones.
const RULES: Rule[] = [
  { lon: [25, 50], lat: [30, 42], to: -5000, pick: () => "catalhoyuk-house" },
  { lon: [-12, 2], lat: [55, 61], to: -2000, pick: () => "skara-brae-house" },
  { lon: [-10, 30], lat: [44, 58], to: -2000, pick: () => "lbk-longhouse" },
  { lon: [110, 156], lat: [-45, -10], to: 1900, pick: (s) => (s.lat > -22 ? "arnhem-bark-shelter" : "gunditjmara-stone-house") },
  { lon: [-180, -130], lat: [-26, 24], from: 100, to: 1945, pick: () => "polynesian-fale" },
  { lon: [155, 180], lat: [-26, 12], from: 100, to: 1945, pick: () => "polynesian-fale" },
  { lon: [85, 125], lat: [40, 53], from: 1000, pick: () => "mongol-ger" },
  { lon: [-115, -93], lat: [30, 52], from: 1650, to: 1895, pick: () => "plains-tipi" },
  { lon: [34, 60], lat: [14, 33], pick: (s) => (s.camp ? "bedouin-tent" : urban(s) ? (s.lon >= 44 && s.year >= 900 ? "persian-courtyard-house" : "maghrebi-dar") : s.lat > 29 ? "fellah-house" : "bedouin-tent") },
  { lon: [-18, 12], lat: [20, 37.5], from: 700, pick: (s) => (urban(s) ? "maghrebi-dar" : "amazigh-house") },
  // Persia, Transoxiana and Iraq: iwan courtyard houses in towns from 900 CE.
  { lon: [44, 74], lat: [24, 44], from: 900, to: 1945, pick: (s) => (urban(s) ? "persian-courtyard-house" : "fellah-house") },
  // The Nile, the Levant, Mesopotamia and the Persian plateau: mudbrick
  // villages, and the courtyard house in the towns of the Islamic centuries.
  { lon: [24, 62], lat: [22, 40], from: -3000, pick: (s) => (urban(s) && s.year >= 650 ? "maghrebi-dar" : "fellah-house") },
  // Swahili Coast, Ethiopian Highlands, West Africa & Sahel.
  { lon: [38.5, 45], lat: [-16, 4.5], from: 900, to: 1950, pick: () => "swahili-stone-house" },
  { lon: [34, 43], lat: [5, 16], from: 500, to: 1950, pick: () => "ethiopian-house" },
  { lon: [-12, 16], lat: [3, 11], from: 800, to: 1950, pick: () => "west-african-compound" },
  { lon: [-18, 25], lat: [10, 20], from: 500, pick: () => "sahel-mud-house" },
  // Colonial Latin America & Iberia (1500–1920), Goa & Spanish Manila.
  { lon: [-110, -80], lat: [8, 25], from: -1500, to: 1549, pick: () => "mesoamerican-house" },
  { lon: [-110, -34], lat: [-40, 25], from: 1550, to: 1919, pick: (s) => (urban(s) ? "iberian-casa" : s.lat < 5 && s.lon < -62 ? "andean-house" : "iberian-casa") },
  { lon: [-82, -62], lat: [-30, 5], from: 0, to: 1900, pick: () => "andean-house" },
  { lon: [73.4, 74.6], lat: [14.7, 16], from: 1550, to: 1945, pick: () => "iberian-casa" },
  { lon: [117, 127], lat: [5, 20.5], from: 1650, to: 1945, pick: (s) => (urban(s) ? "iberian-casa" : "stilt-house") },
  { lon: [5, 30], lat: [35, 46], from: -600, to: 500, pick: (s) => (s.camp ? "roman-army-tent" : "roman-domus") },
  // Ottoman Anatolia & Balkans (1450–1920), Iberian Peninsula (1500–1920), Italy & Aegean (1100–1920).
  { lon: [19, 44], lat: [36, 44.5], from: 1450, to: 1920, pick: (s) => (s.lon < 23 && s.lat < 39.5 ? "italian-casa" : "ottoman-konak") },
  { lon: [-10, 3.5], lat: [36, 43.8], from: 1500, to: 1919, pick: () => "iberian-casa" },
  { lon: [7, 28.5], lat: [35, 45.9], from: 1100, to: 1919, pick: () => "italian-casa" },
  // Russia, Ukraine, Belarus & Eastern Europe (900–1917).
  { lon: [22, 65], lat: [45, 68], from: 1750, to: 1919, pick: (s) => (urban(s) ? "imperial-flat" : "russian-izba") },
  { lon: [22, 65], lat: [45, 68], from: 900, to: 1749, pick: () => "russian-izba" },
  { lon: [-12, 32], lat: [54, 72], from: 750, to: 1100, pick: () => "norse-longhouse" },
  // Colonial & 19th-century North America + Victorian/Belle Époque Europe (1850–1919).
  { lon: [-130, -52], lat: [24, 55], from: 1650, to: 1849, pick: () => "colonial-american-house" },
  { lon: [-130, -52], lat: [24, 55], from: 1850, to: 1919, pick: (s) => (urban(s) ? "victorian-townhouse" : "colonial-american-house") },
  { lon: [-11, 25], lat: [42, 68], from: 1850, to: 1919, pick: (s) => (urban(s) && s.lon >= 12 ? "imperial-flat" : "victorian-townhouse") },
  { lon: [2, 8], lat: [49.5, 54], from: 1550, to: 1800, pick: (s) => (urban(s) ? "flemish-townhouse" : "medieval-cottage") },
  { lon: [-11, 30], lat: [42, 60], from: 1650, to: 1849, pick: (s) => (urban(s) ? "european-townhouse" : "medieval-cottage") },
  { lon: [-11, 30], lat: [42, 60], from: 1000, to: 1700, pick: () => "medieval-cottage" },
  // Earlier than the surviving minka and Ming houses: their plans and kit are
  // the nearest documented, an inference for Heian Kyoto or Song Hangzhou.
  { lon: [128, 147], lat: [30, 46], from: 700, to: 1945, pick: () => "japanese-minka" },
  { lon: [124, 131], lat: [33, 43.5], from: 900, to: 1945, pick: () => "korean-ondol-room" },
  { lon: [98, 123], lat: [18, 42], from: 900, to: 1912, pick: () => "ming-study" },
  { lon: [98, 123], lat: [23, 42], from: -1100, to: 899, pick: (s) => (s.frame?.includes("-tiny-") || s.year < -500 ? "zhou-hut" : "qin-farmhouse") },
  { lon: [92, 130], lat: [-11, 23], from: -2000, to: 1960, pick: () => "stilt-house" },
  { lon: [68, 80], lat: [22, 31], from: 1500, pick: (s) => (urban(s) ? "rajasthani-haveli" : "gangetic-village-house") },
  { lon: [68, 92], lat: [8, 32], from: 1500, pick: () => "gangetic-village-house" },
  { lon: [66, 92], lat: [6, 35], from: -1500, to: 1499, pick: () => "ancient-indian-house" },
  { lon: [-130, -60], lat: [25, 55], from: 1900, to: 1945, pick: (s) => (urban(s) ? "art-deco-apartments" : "farmhouse-1930s") },
  { lon: [-180, 180], lat: [-85, 85], from: 1920, to: 1945, pick: (s) => (urban(s) ? "art-deco-apartments" : "farmhouse-1930s") },
  { lon: [-180, 180], lat: [-85, 85], from: 1946, pick: (s) => (s.year < 1980 ? "postwar-home" : "contemporary-home") },
];

// Where each public interior stands; it serves only the venues its profile lists.
const PUBLIC: Rule[] = [
  { lon: [-11, 25], lat: [47, 62], from: 1450, to: 1850, pick: () => "english-tavern" },
  { lon: [128, 146], lat: [30, 46], from: 1700, pick: () => "izakaya" },
  { lon: [128, 146], lat: [30, 46], from: 1590, pick: () => "sento" },
  // Coffee houses from Cairo and Mecca in the 1510s, Istanbul in 1554, Persia by 1600, in the lands
  // under Ottoman, Safavid and Moroccan rule: not Christian Italy, Spain or Greece outside it.
  { lon: [19, 30], lat: [39, 45], from: 1510, to: 1912, pick: () => "kahvehane" },
  { lon: [26, 45], lat: [36, 42], from: 1510, pick: () => "kahvehane" },
  { lon: [34, 62], lat: [12, 40], from: 1510, pick: () => "kahvehane" },
  { lon: [-18, -1.5], lat: [20, 35.9], from: 1510, pick: () => "kahvehane" },
  { lon: [-1.5, 12], lat: [20, 37.4], from: 1510, pick: () => "kahvehane" },
  { lon: [12, 34], lat: [20, 33], from: 1510, pick: () => "kahvehane" },
  { lon: [-114, -104], lat: [31, 40], from: 700, pick: () => "kiva" },
  // The Greek gaming room is furnished as the Roman one: stools, lamps and a board, an inference.
  { lon: [19, 40], lat: [22, 45], from: -600, to: -30, pick: () => "roman-gaming-house" },
  { lon: [-10, 50], lat: [24, 56], from: -300, to: 500, pick: () => "roman-gaming-house" },
  { lon: [-11, 45], lat: [34, 72], from: 1400, to: 1950, pick: () => "gaming-house" },
  { lon: [128, 146], lat: [30, 46], from: 1600, to: 1900, pick: () => "bakuchi-den" },
  { lon: [98, 128], lat: [18, 46], from: 1100, to: 1950, pick: () => "chinese-gaming-house" },
  { lon: [-106, -84], lat: [12, 24], from: 1550, pick: () => "pulqueria" },
  { lon: [-82, -62], lat: [-25, 2], from: 1400, pick: () => "chicheria" },
  { lon: [128, 146], lat: [30, 46], from: 1400, to: 1950, pick: () => "chaya" },
  { lon: [98, 128], lat: [18, 46], from: 800, pick: () => "chinese-teahouse" },
  { lon: [50, 100], lat: [25, 48], from: 1400, pick: () => "chaikhana" },
  // In Mesoamerica the sweat bath is the temazcal, whichever row brought it.
  { lon: [-106, -84], lat: [12, 24], pick: () => "temazcal" },
  { lon: [-170, -52], lat: [24, 72], pick: () => "sweat-lodge" },
  // Bathing under Rome, then under Islam: the bath houses of a box and its centuries.
  { lon: [-10, 20], lat: [35, 56], from: -200, to: 550, pick: () => "roman-baths" },
  { lon: [-10, 50], lat: [24, 45], from: -200, to: 640, pick: () => "roman-baths" },
  { lon: [-10, 0], lat: [36, 42.5], from: 750, to: 1492, pick: () => "hammam" },
  { lon: [19, 30], lat: [39, 45], from: 1400, to: 1912, pick: () => "hammam" },
  { lon: [26, 45], lat: [36, 42], from: 1100, pick: () => "hammam" },
  { lon: [34, 62], lat: [12, 40], from: 660, pick: () => "hammam" },
  { lon: [-18, -1.5], lat: [20, 35.9], from: 680, pick: () => "hammam" },
  { lon: [-1.5, 12], lat: [20, 37.4], from: 680, pick: () => "hammam" },
  { lon: [12, 34], lat: [20, 33], from: 680, pick: () => "hammam" },
  { lon: [-12, 19], lat: [36, 72], from: 1901, pick: () => "modern-parish" },
  // Churches by confession and age: the Orthodox east, Protestant north, Catholic south and New Spain, medieval everywhere before.
  { lon: [19.5, 30], lat: [34, 46], from: 500, to: 1453, pick: () => "orthodox-church" },
  { lon: [19, 30], lat: [34, 46], from: 500, pick: () => "orthodox-church" },
  { lon: [22, 30], lat: [43.5, 48.5], from: 500, pick: () => "orthodox-church" },
  { lon: [24, 60], lat: [44, 70], from: 988, pick: () => "orthodox-church" },
  { lon: [-11, 32], lat: [36, 72], from: 900, to: 1150, pick: () => "romanesque-church" },
  { lon: [-11, 32], lat: [50, 72], from: 1540, to: 1900, pick: () => "reformed-church" },
  { lon: [-10, 18], lat: [36, 49], from: 1600, to: 1900, pick: () => "baroque-church" },
  { lon: [-125, -34], lat: [-56, 38], from: 1520, to: 1900, pick: () => "baroque-church" },
  { lon: [-11, 32], lat: [36, 72], from: 1150, to: 1900, pick: () => "gothic-church" },
  { lon: [-18, 75], lat: [5, 46], from: 650, pick: () => "mosque" },
  { lon: [75, 95], lat: [30, 46], from: 900, pick: () => "mosque" },
  { lon: [38, 46], lat: [-16, 10], from: 1000, pick: () => "mosque" },
  { lon: [24, 47], lat: [6, 43.6], from: 301, pick: () => "orthodox-church" },
  { lon: [124, 131], lat: [33, 43.5], from: 372, pick: () => "chinese-temple" },
  { lon: [128, 146], lat: [30, 46], from: 552, pick: () => "japanese-temple" },
  { lon: [95, 128], lat: [8, 50], from: 68, pick: () => "chinese-temple" },
  { lon: [92, 110], lat: [-11, 25], from: 500, pick: () => "wat" },
  { lon: [60, 95], lat: [5, 36], from: 500, pick: () => "hindu-temple" },
  { lon: [60, 95], lat: [5, 36], pick: () => "wat" },
  { lon: [95, 120], lat: [-10, 25], from: 500, pick: () => "hindu-temple" },
  { lon: [-10, 50], lat: [28, 48], from: -600, to: 400, pick: () => "classical-temple" },
  { lon: [25, 60], lat: [28, 42], from: -3000, to: -500, pick: () => "mesopotamian-temple" },
  { lon: [24, 36], lat: [15, 32], to: 350, pick: () => "nile-temple" },
  { lon: [-106, -84], lat: [12, 24], from: 250, to: 1550, pick: () => "maya-temple" },
  { lon: [-11, 32], lat: [36, 72], from: 1200, to: 1900, pick: () => "council-chamber" },
  { lon: [-10, 30], lat: [35, 48], from: -130, to: 400, pick: () => "roman-basilica" },
  { lon: [95, 132], lat: [18, 46], from: -200, to: 1911, pick: () => "confucian-academy" },
  { lon: [-11, 32], lat: [36, 72], from: 1200, to: 1950, pick: () => "university-hall" },
  { lon: [-11, 32], lat: [36, 72], from: 1400, to: 1850, pick: () => "grammar-school" },
  { lon: [-180, 180], lat: [-60, 75], from: 1850, to: 1959, pick: () => "board-school" },
  { lon: [-180, 180], lat: [-90, 90], from: 1960, pick: () => "day-school" },
  { lon: [128, 146], lat: [30, 46], from: 1600, to: 1880, pick: () => "terakoya" },
  { lon: [-18, 75], lat: [5, 46], from: 1000, pick: () => "madrasa" },
  { lon: [-18, 25], lat: [5, 22], from: 1100, pick: () => "quranic-school" },
  { lon: [-82, -65], lat: [-22, -4], to: -200, pick: () => "chavin-gallery" },
  { lon: [-82, -65], lat: [-22, -4], from: 1400, pick: () => "inca-temple" },
  { lon: [-82, -65], lat: [-22, -4], pick: () => "moche-huaca" },
  { lon: [-98, -78], lat: [29, 42], pick: () => "mound-temple" },
  ...["wharenui", "council-longhouse", "haus-tambaran", "age-set-house", "telpochcalli", "calmecac", "gurukula", "union-hall"].map((id) => ({ lon: [-180, 180] as [number, number], lat: [-90, 90] as [number, number], pick: () => id })),
  { lon: [-11, 2], lat: [49.5, 61], from: 1570, to: 1660, pick: () => "elizabethan-playhouse" },
  { lon: [-11, 45], lat: [34, 72], from: 1660, to: 1884, pick: () => "proscenium-playhouse" },
  { lon: [-180, 180], lat: [-60, 75], from: 1885, pick: () => "broadway-theatre" },
  { lon: [-180, 180], lat: [-60, 75], from: 1680, pick: () => "opera-house" },
  { lon: [128, 146], lat: [30, 46], from: 1400, to: 1950, pick: () => "noh-theatre" },
  { lon: [128, 146], lat: [30, 46], from: 1650, to: 1950, pick: () => "kabuki-theatre" },
  { lon: [-180, 180], lat: [-60, 75], from: 1910, to: 1924, pick: () => "nickelodeon" },
  { lon: [-180, 180], lat: [-60, 75], from: 1925, to: 1965, pick: () => "cinema" },
  { lon: [-180, 180], lat: [-60, 75], from: 1966, pick: () => "multiplex" },
  { lon: [-180, 180], lat: [-90, 90], pick: () => "overlook-hotel" },
];

/** A place's claim as the key its interior is chosen by: `venue-venue.x` is
 * `venue.x`, `religious-x` and `civic-x` are `religious.x` and `civic.x`. */
export function buildingUse(claim: string) {
  if(claim==="bakery" || claim==="grocer")return "shop."+claim;
  if(claim==="grain-warehouse")return "waterfront.store";
  if (claim.startsWith("venue-")) return claim.slice(6);
  if (claim.startsWith("worksite-")) return claim.replace("-", ".");
  if (claim.startsWith("farm-complex-")) return "farm." + claim.slice(13);
  if (claim==="waterfront-gear")return "waterfront.gear";
  if (claim==="yard-henhouse")return "yard.henhouse";
  if (claim==="yard-byre")return "yard.byre";
  if (claim==="yard-stable")return "yard.stable";
  if (claim==="yard-shelter")return "yard.shelter";
  if (claim==="yard-granary")return "yard.granary";
  if (/^(religious|civic)-/.test(claim)) return claim.replace("-", ".");
}

const halls = new Map<string, InteriorProfile>();
/** Where nobody has researched a town's institutions, its hall is built the
 * way its houses are: the same walls, floors and colours, laid out to face a
 * plain dais. Illustrative, and its note says so. */
function meetingHall(site: InteriorSite): InteriorProfile {
  const home = interiorProfileFor({ ...site, use: undefined });
  const civic = civicRules.find(c => c.interior && site.use === "civic." + c.id);
  const key = civic ? home.id + "/" + civic.id : home.id;
  const known = halls.get(key);
  if (known) return known;
  const floor = home.seating === "floor";
  const hall: InteriorProfile = {
    ...home,
    id: `meeting-hall-${home.id}`,
    label: "Meeting hall",
    uses: ["civic.illustrative-public-hall"],
    program: "rows",
    regulars: { hours: [17, 20], fill: 0.3 },
    rooms: undefined,
    styles: { ...home.styles, altar: "dais-plain" },
    furnish: floor ? ["cushions", "lamp", "frame"] : ["lamp", "frame"],
    kits: undefined,
    shapes: [home.shapes[0] === "round" || home.shapes[0] === "oval" ? home.shapes[0] : "rect"],
    size: [13, 11],
    fire: "none",
    sleep: "none",
    pole: false,
    trades: ["household"],
    basis: "reconstructed",
    note: `An illustrative hall, built as ${home.label.toLowerCase()}s are: the institution and its form have not been researched for this place and date.`,
  };
  const profile = civic ? regionalHall(hall, civic) : hall;
  halls.set(key, profile);
  return profile;
}

/** The interior a public building has here and now, if one has been made. */
export function publicInteriorFor(site: InteriorSite): InteriorProfile | undefined {
  const use = site.use ?? (site.frame && /^(mod-theatre-\d|theatre-picture-house)/.test(site.frame) ? "venue.cinema" : undefined);
  if (!use) return;
  if(use.startsWith("shop.")){
    const kind=shopKind(use.slice(5));
    if(kind)return shopFor(interiorProfileFor({...site,use:undefined}),kind,site);
  }
  if(use==="waterfront.gear" || use==="waterfront.store") {
    const home=interiorProfileFor({...site,use:undefined}),gear=waterfrontProfiles.find(p=>p.gear===site.frame)?.gearInterior;
    return {...home,door:gear?.door ?? home.door,windowStyle:gear?.windows ?? home.windowStyle,id:`${use==="waterfront.store" ? "grain-warehouse" : "fishing-gear"}-${home.id}`,label:use==="waterfront.store" ? "Grain warehouse" : "Fishing gear store",uses:[use],size:[10,9],rooms:undefined,
      program:undefined,sleep:"none",fire:"none",smokehole:false,pole:false,trades:["household"],kits:{household:[]},clutter:[],regulars:undefined,
      furnish:["shelf","basket","crate","table","lamp"],styles:{shelf:"open"},
      looks:home.looks.map(l=>({...l,...(gear ? {wall:gear.wall,floor:gear.floor,windows:gear.windows==="none" ? 0 : 2} : {}),furnish:[]})) as unknown as InteriorProfile["looks"]};
  }
  if (use === "yard.henhouse" || use === "yard.byre" || use === "yard.stable" || use === "yard.shelter" || use === "yard.granary") {
    const home = interiorProfileFor({ ...site, use: undefined }), byre = use === "yard.byre", stable = use === "yard.stable", shelter = use === "yard.shelter", granary = use === "yard.granary";
    const grand = stable && !!site.frame && /gentry|palace/.test(site.frame);
    return { ...home, id: `${grand ? "grand-stable" : stable ? "stable" : byre ? "byre" : shelter ? "shelter" : granary ? "granary" : "henhouse"}-${home.id}`, label: grand ? "Grand Stable" : stable ? "Stable" : byre ? "Byre" : shelter ? "Work shelter" : granary ? "Granary" : "Henhouse", uses: [use], size: grand ? [11, 7] : stable ? [9, 6] : byre ? [8, 6] : [6, 5], rooms: undefined,
      program: undefined, sleep: "none", fire: "none", smokehole: false, pole: false, trades: ["household"], kits: { household: [] }, clutter: [], regulars: undefined,
      seating: "floor",
      furnish: grand ? ["stall", "manger", "lantern", "stall", "manger", "stall", "sacks", "shelf", "lantern"] : stable ? ["stall", "manger", "lantern", "stall", "sacks", "shelf"] : byre ? ["stall", "manger", "lantern", "stall", "sacks"] : shelter ? ["sacks", "basket", "table", "manger"] : granary ? ["sacks", "sacks", "basket", "shelf"] : ["nestbox", "roost", "lantern", "basket", "sacks"],
      looks: home.looks.map((l) => ({ ...l, windows: shelter ? 0 : 2, furnish: [] })) as unknown as InteriorProfile["looks"] };
  }
  if (use.startsWith("worksite.")) return worksiteInterior(use, interiorProfileFor({ ...site, use: undefined }), site.year);
  if (use.startsWith("farm.")) return farmComplexInterior(use.slice(5), interiorProfileFor({ ...site, use: undefined }));
  if (use === "civic.illustrative-public-hall") return meetingHall(site);
  for (const r of PUBLIC) {
    if (site.lon < r.lon[0] || site.lon > r.lon[1] || site.lat < r.lat[0] || site.lat > r.lat[1]) continue;
    if (r.from !== undefined && site.year < r.from) continue;
    if (r.to !== undefined && site.year > r.to) continue;
    const found = interiorProfile(r.pick(site));
    if (found?.uses?.includes(use)) return found.observance ? localWorship(localProfile(found, use, site), use) : localProfile(found, use, site);
  }
  if (use.startsWith("religious.")) {
    const claimed = worship.find(p => p.uses?.includes(use));
    if (claimed) return localWorship(localProfile(claimed, use, site), use);
    const hall = meetingHall(site);
    return {...hall, label:"Gathering place", institution:"worship", styles:{}, furnish:[], regulars:{hours:[7,16],fill:.1},
      observance:{gathering:{label:"Gathering quietly",room:"entry"}, visit:{label:"Visiting the shrine",room:"entry"}}};
  }
  if (use.startsWith("civic.")) return meetingHall(site);
}

/** Whether whoever keeps a venue lives in it: yes over a taproom, no in a
 * kiva or a bath house, whose keepers lodge nearby. */
export function keeperLivesIn(site: InteriorSite) {
  const pr = publicInteriorFor(site);
  return !pr || (pr.program ?? pr.rooms?.[0].program) === "serve";
}

/** The dwelling profile for a place and date. Falls back by era when no
 * regional rule covers the site; the fallback is a guess and says so by
 * being the plainest dwelling of its period. */
export function interiorProfileFor(site: InteriorSite): InteriorProfile {
  const venue = publicInteriorFor(site);
  if (venue) return venue;
  if (site.roofHatch) return interiorProfile("catalhoyuk-house")!;
  const form = site.frame && formOf(site.frame, site.year);
  if (form) return interiorProfile(form)!;
  if (site.camp && site.year >= 1970) return interiorProfile("modern-tent")!;
  for (const r of RULES) {
    if (site.lon < r.lon[0] || site.lon > r.lon[1] || site.lat < r.lat[0] || site.lat > r.lat[1]) continue;
    if (r.from !== undefined && site.year < r.from) continue;
    if (r.to !== undefined && site.year > r.to) continue;
    const found = interiorProfile(r.pick(site));
    if (found) return found;
  }
  if (site.camp) return interiorProfile(site.year < 1700 ? "plains-tipi" : "modern-tent")!;
  if (site.year >= 1850) return interiorProfile("farmhouse-1930s")!;
  // No region's house: Africa's round houses, the tropics' houses on posts,
  // dry country's mudbrick, and a timber cottage only where it is temperate.
  if (site.lon > -20 && site.lon < 52 && site.lat > -35 && site.lat < 15) return interiorProfile("round-hut")!;
  if (site.climate === "tropical" || site.climate === "monsoon") return interiorProfile("stilt-house")!;
  if (site.climate === "arid") return interiorProfile("fellah-house")!;
  if (site.year < -3000) return interiorProfile("lbk-longhouse")!;
  return interiorProfile("medieval-cottage")!;
}

/** The room a building's own form makes, whatever the region: a round hut
 * opens on a round room, a felt tent on a ger. */
function formOf(frame: string, year: number) {
  if (/^(steppe-tent|camp-felt)/.test(frame)) return "mongol-ger";
  if (/^(camp-leather|shelter-hide)/.test(frame)) return "plains-tipi";
  if (/^camp-canvas/.test(frame)) return year >= 1850 ? "modern-tent" : "roman-army-tent";
  if (/^forager-shelter-aboriginal/.test(frame)) return "arnhem-bark-shelter";
  if (/^(forager-shelter|camp-(dome|brush)|shelter-reed)/.test(frame)) return "forager-shelter";
  if (/^house-pit/.test(frame)) return "pit-house";
  if (/^(house-(round|rondavel|dome)|enkang-house)/.test(frame)) return "round-hut";
  if (/^house-mud/.test(frame) && year < -5000) return "catalhoyuk-house";
  if (/longhouse/.test(frame)) return year < 0 ? "lbk-longhouse" : "norse-longhouse";
}

/** A profile with the variants that fit this site applied, and its god named. */
export function localProfile(profile: InteriorProfile, use: string, site: InteriorSite): InteriorProfile {
  const { year, lon, lat } = site;
  let p = profile;
  const patch = <T extends { styles?: object; looks?: object[] }>(a: T, b: Partial<T>): T => ({
    ...a, ...b, styles: { ...a.styles, ...b.styles },
    ...(a.looks || b.looks ? { looks: (a.looks ?? b.looks)!.map((l, i) => ({ ...l, ...b.looks?.[i] })) } : {}),
  });
  for (const v of profile.variants ?? []) {
    if ((v.from !== undefined && year < v.from) || (v.before !== undefined && year >= v.before) || (v.use && !v.use.test(use)) ||
      (v.north !== undefined && lat <= v.north) || (v.school !== undefined && site.worshipSchool !== v.school)) continue;
    p = patch(p, { ...v.set, looks: v.looks } as Partial<InteriorProfile>);
    if (v.room) p = { ...p, rooms: p.rooms?.map((r) => (v.room![r.id] ? patch(r, v.room![r.id]) : r)) };
  }
  const gods = (p.dedications ?? []).filter((g) => (g.from ?? -1e9) <= year);
  if (!gods.length) return p;
  const near = gods.map((g) => ({ g, km: Math.min(Infinity, ...(g.at ?? []).map(([x, y]) => Math.hypot((x - lon) * 92, (y - lat) * 111))) })).sort((a, b) => a.km - b.km)[0];
  const god = near.km < 120 ? near.g : gods[Math.abs(Math.round(lon * 7 + lat * 13)) % gods.length];
  const name = god.before && year < god.before[0] ? god.before[1] : god.name, named = (s: string) => s.replace("{god}", name);
  return { ...p, label: named(p.label), rooms: p.rooms?.map((r): RoomTemplate => ({ ...r, label: named(r.label), ...(r.role === "sanctum" ? { styles: { ...r.styles, ...god.styles } } : {}) })) };
}
