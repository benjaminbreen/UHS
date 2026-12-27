import { formatHistoricalYear as formatYear } from "../../core/calendar";
import type { Colorway, InteriorProfile, Observance, RoomTemplate, WorshipAct } from "./types";
import { aarti, ashemVohu, lesson, lotus, nembutsu, opening, psalm, refuges, torah, type Passage } from "./scripture";

const act = (label: string, room: WorshipAct["room"], sound?: WorshipAct["sound"], at?: WorshipAct["at"], passage?: Passage): WorshipAct => ({label, room, sound, at, passage});
const church: Observance = {
  weekday: 4, gathering: act("Singing the responses", "sanctum", "unison"),
  visit: act("Praying quietly", "sanctum"), service: act("Reading the lesson", "sanctum", "recitation", "altar", lesson),
};
const mosque: Observance = {
  weekday: 2, hours:[5,12,15,18,20], layLeader:"man", gathering: {...act("Standing in the prayer row", "sanctum"),row:true},
  visit: act("Washing before prayer", "entry", "wash", "basin"), service: act("Reciting the prayer", "sanctum", "recitation", "altar", opening),
};
const buddhist: Observance = {
  tradition:"Buddhism",
  hours:[6,17],
  gathering: act("Reciting a verse together", "sanctum", "unison", undefined, lotus), visit: act("Bowing before the image", "sanctum"),
  service: act("Keeping time for the recitation", "sanctum", "woodbeat", "altar"),
};
const shrine: Observance = {
  tradition:"Hindu",
  gathering: act("Waiting for a view of the image", "entry"), visit: act("Bringing flowers to the shrine", "entry", "cloth"),
  service: act("Ringing the bell for the offering", "sanctum", "handbell", "altar"),
};
const offering: Observance = {
  gathering: act("Waiting with an offering", "entry"), visit: act("Standing at the threshold", "entry"),
  service: act("Setting out an offering", "sanctum", "cup", "altar"),
};
const reading: Observance = {
  weekday: 3, hours:[7,17], layLeader:"man", gathering: act("Following the reading", "sanctum"),
  visit: act("Studying together", "work", "recitation"), service: act("Reading aloud", "sanctum", "recitation", "lectern", torah),
};
const court: RoomTemplate = {id:"court", label:"Entrance court", role:"entry", size:[11,8], shapes:["courtyard"],
  program:"passage", furnish:[], pole:false, styles:{fountain:"none"}, clutter:[]};
const porch: RoomTemplate = {id:"porch", label:"Entrance porch", role:"entry", size:[7,4], program:"passage",
  windowStyle:"none", furnish:["bench", "basin", "frame"], clutter:[], pole:false};
const mudbrick: Colorway = { name: "Mudbrick", wall: "#b8946a", trim: "#5a3a26", floor: "#9a7a58", wood: "#5a3e2a", accent: "#2a4a9a" };
const whitewash: Colorway = { name: "Whitewash", wall: "#ddd0b8", trim: "#5a4030", floor: "#a88a68", wood: "#5a3e2a", accent: "#a8402a" };
const shrineCourt: RoomTemplate = {...court, label:"Temple court", styles:{fountain:"well"}, furnish:["offering", "basin", "jars", "plant", "jars", "plant"]};
const cella: RoomTemplate = {id:"hall", label:"Cella of {god}", role:"sanctum", shapes:["rect"], size:[11, 8], program:"rows",
  furnish:["offering", "brazier", "standard", "rug", "lamp", "votive", "votive", "votive", "votive", "guardian"],
  styles:{altar:"mesopotamian", brazier:"stand", rug:"reed", guardian:"clay"}};
const templeStore: RoomTemplate = {id:"store", label:"Temple storeroom", role:"store", size:[6, 6], windowStyle:"none", fire:"none", sleep:"none",
  furnish:["jars", "jars", "scrolls", "sacks", "jars"], styles:{scrolls:"tablets"}, clutter:[]};
const listening = {...buddhist, gathering:act("Listening to the recitation", "sanctum")};
export const worship: InteriorProfile[] = [
  {
    id: "romanesque-church", institution: "worship", observance: church,
    uses: ["religious.romanesque-parish", "venue.churchyard"],
    rooms: [porch, {id:"hall", label:"Nave", role:"sanctum", shapes:["apse"], size:[11,12], program:"rows",looks:[{wall:"round-arched"},{wall:"round-arched"},{wall:"round-arched"}]}],
    program: "rows",
    regulars: { hours: [8, 11], fill: 0.6 },
    styles: { altar: "romanesque", pole: "stone", votive: "saints" },
    label: "Romanesque parish church",
    region: "Latin Christendom",
    period: "900 – 1150",
    when: { start: { year: 900 }, end: { year: 1150 } },
    basis: "archaeological",
    note: "Thick-walled naves with round-arched arcades and an apse painted with Christ in Majesty, as at Sant Climent de Taüll and Saint-Savin. No seating: the congregation stood, the old and sick at the walls.",
    shapes: ["apse"],
    size: [11, 15],
    door: "door",
    windowStyle: "stained",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["font", "tapers", "tapers", "votive", "rug"],
    looks: [
      { wall: "stone", floor: "earth", wear: 0.4, soot: 0.4 },
      { wall: "plaster", floor: "flag", wear: 0.3, soot: 0.3 },
      { wall: "plaster", dado: "stripe", floor: "flag", wear: 0.15, soot: 0.2 },
    ],
    colorways: [
      { name: "Limewash and ochre", wall: "#d8ccb4", trim: "#5a4a3a", floor: "#9a8c78", wood: "#5a3e2a", accent: "#a83a2a" },
      { name: "Grey ashlar", wall: "#a8a49c", trim: "#4a4640", floor: "#8a8478", wood: "#4a3626", accent: "#3a5a8a" },
    ],
  },
  {
    id: "orthodox-church", institution: "worship", observance: church,
    uses: ["religious.romanesque-parish", "religious.gothic-parish", "venue.churchyard", "religious.byzantine-church", "religious.rus-church", "religious.muscovite-church", "religious.muscovite-church-south", "religious.muscovite-church-volga", "religious.caucasian-church", "religious.orthodox-monastery", "religious.ethiopian-church", "religious.coptic-church", "religious.nubian-church"],
    rooms: [porch, {id:"hall", label:"Nave", role:"sanctum", shapes:["rect"], size:[13,12], program:"rows"}],
    program: "rows",
    regulars: { hours: [8, 11], fill: 0.7 },
    styles: { altar: "screen-iconostasis", pole: "stone", votive: "icon" },
    variants: [
      { before: 1000, set: { styles: { altar: "screen-templon" } } },
      { use: /coptic|nubian/, set: { styles: { altar: "screen-templon" } } },
      { use: /ethiopian/, set: { styles: { altar: "sanctuary-curtain" } } },
    ],
    label: "Orthodox church",
    region: "Byzantium, the Balkans and Rus'",
    period: "500 – present",
    when: { start: { year: 500 }, end: { year: 2100 } },
    basis: "documented",
    note: "The Byzantine and Orthodox church: the iconostasis across the sanctuary with the Royal Doors between the Theotokos and Christ, rows of feasts and the Deesis above; walls frescoed with saints over painted marble; candles banked before the icons; the congregation standing. Before about 1000 the screen was the lower, open templon.",
    shapes: ["rect"],
    size: [13, 14],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["tapers", "tapers", "tapers", "votive", "lectern", "rug"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.3, soot: 0.5 },
      { wall: "fresco", floor: "mosaic", wear: 0.2, soot: 0.4 },
      { wall: "fresco", floor: "checker-marble", wear: 0.1, soot: 0.3 },
    ],
    colorways: [
      { name: "Lapis and ochre", wall: "#d8c49a", trim: "#5a3a26", floor: "#a89a84", wood: "#5a3e2a", accent: "#a8302a" },
      { name: "Smoke and gold", wall: "#a8946a", trim: "#3a2618", floor: "#8a8070", wood: "#4a3222", accent: "#2a4a8a" },
    ],
  },
  {
    id: "gothic-church", institution: "worship", observance: church,
    uses: ["religious.gothic-parish", "religious.romanesque-parish", "venue.churchyard"],
    rooms: [porch, {id:"hall", label:"Nave", role:"sanctum", shapes:["apse"], size:[12,14], program:"rows",looks:[{wall:"pointed"},{wall:"pointed"},{wall:"pointed"}]}],
    program: "rows",
    regulars: { hours: [8, 11], fill: 0.6 },
    styles: { altar: "gothic", pole: "stone", votive: "saints" },
    label: "Gothic parish church",
    region: "Latin Christendom",
    period: "1150 – 1540",
    when: { start: { year: 1150 }, end: { year: 1540 } },
    basis: "documented",
    note: "The late medieval parish church of churchwardens' accounts and surviving fabric: pointed arcades, glass in the windows, a painted triptych over the high altar, a font by the door. Pews came only in the fifteenth century; before them the nave was open floor.",
    shapes: ["apse"],
    size: [11, 16],
    door: "door",
    windowStyle: "stained",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["font", "pulpit", "tapers", "tapers", "votive", "votive", "rug"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.4, soot: 0.3 },
      { wall: "plaster", floor: "tile", wear: 0.25, soot: 0.2 },
      { wall: "plaster", dado: "panel", floor: "tile", wear: 0.1, soot: 0.1 },
    ],
    colorways: [
      { name: "Limewash and gilt", wall: "#e0d6c2", trim: "#5a4a3a", floor: "#a89a84", wood: "#5a3e2a", accent: "#a8302a" },
      { name: "Painted stone", wall: "#c8bca4", trim: "#3a3430", floor: "#8a8070", wood: "#4a3222", accent: "#2f4a8a" },
    ],
  },
  {
    id: "reformed-church", institution: "worship", observance: {...church, gathering: act("Singing a psalm", "sanctum", "unison", undefined, psalm), service: act("Preaching from the pulpit", "sanctum", "recitation", "pulpit")},
    uses: ["religious.gothic-parish", "venue.churchyard"],
    rooms: [porch, {id:"hall", label:"Nave", role:"sanctum", shapes:["apse"], size:[11,13], program:"rows",looks:[{wall:"pointed"},{wall:"pointed"},{wall:"pointed"}]}],
    program: "rows",
    regulars: { hours: [9, 12], fill: 0.6 },
    styles: { altar: "reformed", pew: "box", pole: "stone" },
    label: "Reformed parish church",
    region: "Britain, the Low Countries, northern Germany and Scandinavia",
    period: "1540 – 1900",
    when: { start: { year: 1540 }, end: { year: 1900 } },
    basis: "documented",
    note: "A medieval nave refitted for preaching after the Reformation: whitewashed walls, box pews, a pulpit with its sounding board, the communion table under boards of the Commandments, Creed and Lord's Prayer, clear leaded glass.",
    shapes: ["apse"],
    size: [11, 16],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "chair",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["font", "pulpit"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.4, soot: 0.2 },
      { wall: "plaster", floor: "flag", wear: 0.25, soot: 0.1 },
      { wall: "plaster", dado: "panel", floor: "tile", wear: 0.1, soot: 0.05 },
    ],
    colorways: [
      { name: "Whitewash and oak", wall: "#ece6d8", trim: "#4a3a2a", floor: "#a8a090", wood: "#6a4a30", accent: "#2f3a5a" },
      { name: "Dutch grey", wall: "#e4e2da", trim: "#2a2a2a", floor: "#b0aaa0", wood: "#4a3a2e", accent: "#5a2a2a" },
    ],
  },
  {
    id: "baroque-church", institution: "worship", observance: church,
    uses: ["religious.gothic-parish", "religious.spanish-american-church", "venue.churchyard"],
    rooms: [porch, {id:"hall", label:"Nave", role:"sanctum", shapes:["apse"], size:[12,13], program:"rows"}],
    program: "rows",
    regulars: { hours: [7, 11], fill: 0.6 },
    styles: { altar: "baroque", pole: "stone", votive: "saints" },
    label: "Baroque Catholic church",
    region: "Catholic Europe and Spanish America",
    period: "1520 – 1900",
    when: { start: { year: 1520 }, end: { year: 1900 } },
    basis: "documented",
    note: "The Counter-Reformation church of Spain, Italy and the viceroyalties: a gilded retablo filling the head of the nave with saints in niches and the Virgin at its heart, benches for the congregation, painted walls and a marble or tiled floor.",
    shapes: ["apse"],
    size: [11, 16],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "chair",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["font", "pulpit", "tapers", "tapers", "votive", "votive", "frame", "frame", "rug"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.35, soot: 0.2 },
      { wall: "wainscot", floor: "checker-marble", wear: 0.18, soot: 0.12 },
      { wall: "wainscot", floor: "checker-marble", wear: 0.05, soot: 0.05 },
    ],
    colorways: [
      { name: "Whitewash and gold", wall: "#ece2cc", trim: "#6a4a2a", floor: "#c8b8a0", wood: "#5a3a22", accent: "#8a1e2a" },
      { name: "Colonial blue", wall: "#d4dce0", trim: "#3a3a4a", floor: "#b8a890", wood: "#4a3020", accent: "#2a4a8a" },
    ],
  },
  {
    id: "mosque", institution: "worship", observance: mosque,
    uses: ["venue.mosque-court", "religious.ottoman-mosque", "religious.london-mosque", "religious.arab-mosque", "religious.maghrebi-mosque", "religious.persian-mosque", "religious.ottoman-mosque-istanbul", "religious.ottoman-mosque-edirne", "religious.ottoman-mosque-sarajevo", "religious.ottoman-mosque-skopje", "religious.central-asian-mosque", "religious.indo-islamic-mosque", "religious.sahel-mosque", "religious.sahel-mosque-south", "religious.swahili-mosque"],
    regulars: { hours: [12, 14], fill: 0.7 },
    rooms: [
      { id: "sahn", label: "Ablution court", role: "entry", size: [11, 9], shapes: ["courtyard"], fire: "none", pole: false, program: "passage", furnish: ["basin", "plant", "plant", "bench", "lantern"], clutter: ["shoes", "shoes", "shoes"], styles: { fountain: "basin" }, looks: [{ floor: "flag" }, { floor: "tile" }, { floor: "tile" }] },
      { id: "haram", label: "Prayer hall", role: "sanctum", program: "rows", size: [12, 12], fire: "none", furnish: ["prayer", "pulpit", "lectern", "lantern", "lantern", "lantern"], clutter: ["book"], looks: [{ floor: "mat" }, { floor: "carpet" }, { floor: "carpet" }] },
    ],
    styles: { altar: "mihrab", pulpit: "minbar", pole: "stone", prayer: "wool" },
    variants: [
      { use: /ottoman/, room: { haram: { size: [15, 10] } } },
      { use: /maghrebi/, looks: [{ wall: "horseshoe" }, { wall: "horseshoe", dado: "zellige" }, { wall: "horseshoe", dado: "zellige" }] },
      { use: /persian|central-asian/, looks: [{ wall: "tile-arch" }, { wall: "tile-arch" }, { wall: "tile-arch" }] },
      { use: /sahel|swahili/, set: { styles: { prayer: "reed", altar: "plain-mihrab" } },
        room: { haram: { looks: [{ floor: "mat" }, { floor: "mat" }, { floor: "mat" }] }, sahn: { styles: { fountain: "none" } } } },
      { use: /sahel/, set: { styles: { pole: "earth" } }, looks: [{ wall: "mud" }, { wall: "mud" }, { wall: "mud" }] },
      { use: /swahili/, looks: [{ wall: "plaster" }, { wall: "plaster" }, { wall: "plaster" }] },
    ],
    label: "Congregational mosque",
    region: "Islamic world",
    period: "650 – present",
    when: { start: { year: 650 }, end: { year: 2100 } },
    basis: "documented",
    note: "An open court leads to rows facing the prayer niche. The pulpit stands beside it. The Ottoman hall is broader, the Maghrebi hall has glazed tilework, and the earthen and coral-stone mosques have plain niches and woven mats.",
    shapes: ["rect"],
    size: [11, 9],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: [],
    looks: [
      { wall: "round-arched", floor: "flag", wear: 0.3, soot: 0.1 },
      { wall: "round-arched", floor: "carpet", wear: 0.2, soot: 0.05 },
      { wall: "round-arched", floor: "carpet", wear: 0.05, soot: 0.05 },
    ],
    colorways: [
      { name: "Limewash and turquoise", wall: "#e8e0d0", trim: "#5a4a38", floor: "#c8b8a0", wood: "#5a3e2a", accent: "#2a7a8a" },
      { name: "Red carpet and gilt", wall: "#e0d8c8", trim: "#4a3a2a", floor: "#b8a890", wood: "#4a3020", accent: "#a8302a" },
    ],
  },
  {
    id: "chinese-temple", institution: "worship", observance: buddhist,
    uses: ["venue.temple-court-east", "religious.chinese-temple", "religious.korean-temple"],
    rooms: [{...court, furnish:["brazier"]}, {id:"hall", label:"Main image hall", role:"sanctum", shapes:["rect"], size:[13,10], program:"rows",looks:[{wall:"painted-brackets"},{wall:"painted-brackets"},{wall:"painted-brackets"}]}],
    program: "rows",
    regulars: { hours: [7, 17], fill: 0.3 },
    styles: { altar: "buddha", pole: "red", offering: "fruit", brazier: "censer", votive: "arhat", guardian: "shishi" },
    variants: [
      { use: /korean/, set: { styles: { pole: "timber" } }, room: { hall: { looks: [{ wall: "bracketed" }, { wall: "bracketed" }, { wall: "bracketed" }] } } },
      { use: /korean/, from: 900, set: { styles: { pole: "dancheong" } }, room: { hall: { looks: [{ wall: "painted-brackets" }, { wall: "painted-brackets" }, { wall: "painted-brackets" }] } } },
    ],
    label: "Buddhist hall",
    region: "China, Korea and Vietnam",
    period: "500 – present",
    when: { start: { year: 500 }, end: { year: 2100 } },
    basis: "documented",
    note: "The main hall of a Chinese monastery as at Nanchan and Foguang: red lacquered columns, the gilded Buddha on a lotus throne behind an altar of incense, candles and flowers, kneeling cushions before it, a silk valance above.",
    shapes: ["rect"],
    size: [13, 11],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["cushions", "lantern", "lantern", "offering", "brazier", "votive", "votive", "guardian"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.3, soot: 0.3 },
      { wall: "plaster", floor: "flag", wear: 0.2, soot: 0.2 },
      { wall: "plaster", floor: "tile", wear: 0.05, soot: 0.1 },
    ],
    colorways: [
      { name: "Vermilion and gold", wall: "#c8a07a", trim: "#5a1a14", floor: "#8a8478", wood: "#6a2a1e", accent: "#c8902a" },
      { name: "Ochre and green", wall: "#d0b48a", trim: "#2a3a2a", floor: "#8a8070", wood: "#5a2a1e", accent: "#2a6a4a" },
    ],
  },
  {
    id: "japanese-temple", institution: "worship", observance: listening,
    uses: ["venue.temple-court-east", "religious.japanese-temple"],
    rooms: [{...court, furnish:["brazier"]}, {id:"hall", label:"Main hall", role:"sanctum", shapes:["rect"], size:[13,10], program:"rows",looks:[{wall:"bracketed"},{wall:"bracketed"},{wall:"bracketed"}]}],
    program: "rows",
    regulars: { hours: [6, 17], fill: 0.3 },
    styles: { altar: "buddha-jp", pole: "timber", offering: "fruit", brazier: "censer" },
    variants: [
      { before: 1600, set: { observance: {...listening, service: act("Leading the recitation", "sanctum", "recitation", "altar")} } },
      { school: "pure-land", set: { observance: {...buddhist, gathering: act("Reciting the nembutsu", "sanctum", "unison", undefined, nembutsu), service: act("Leading the nembutsu", "sanctum", "recitation", "altar", nembutsu)} } },
      { school: "lotus", set: { observance: {...buddhist, service: act("Leading the recitation", "sanctum", "recitation", "altar", lotus)} } },
    ],
    label: "Hondō",
    region: "Japan",
    period: "600 – present",
    when: { start: { year: 600 }, end: { year: 2100 } },
    basis: "documented",
    note: "The main hall of a Japanese temple: unpainted timber posts, a dark lacquered altar, the gilded Buddha before a flame mandorla, incense and offering lamps, worshippers kneeling on the boards.",
    shapes: ["rect"],
    size: [13, 11],
    door: "door",
    windowStyle: "shoji",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["cushions", "lantern", "lantern", "offering", "brazier"],
    looks: [
      { wall: "plaster", floor: "plank", wear: 0.3, soot: 0.3 },
      { wall: "shoji", floor: "plank", wear: 0.15, soot: 0.2 },
      { wall: "shoji", floor: "mat", wear: 0.05, soot: 0.1 },
    ],
    colorways: [
      { name: "Aged cypress", wall: "#d8c8a8", trim: "#3a2a1e", floor: "#9a7a52", wood: "#6a4a30", accent: "#7a2a2a" },
      { name: "Black lacquer", wall: "#c8bca0", trim: "#1a1210", floor: "#7a6040", wood: "#4a3020", accent: "#a8802a" },
    ],
  },
  {
    id: "hindu-temple", institution: "worship", observance: shrine,
    uses: ["venue.temple-court-south", "religious.london-mandir", "religious.nagara-temple", "religious.dravida-temple", "religious.newar-temple", "religious.khmer-temple", "religious.cham-tower", "religious.javanese-candi", "religious.balinese-pura"],
    regulars: { hours: [6, 12], fill: 0.4 },
    rooms: [
      { id: "mandapa", label: "Mandapa", role: "entry", program: "rows", size: [11, 10], fire: "none", furnish: ["lamp", "lamp", "lamp", "brazier", "offering", "plant", "plant", "rug"], clutter: ["flowers", "flowers", "shoes"], looks: [{ floor: "flag" }, { floor: "mosaic" }, { floor: "mosaic" }] },
      { id: "garbhagriha", label: "Garbhagriha", role: "sanctum", program: "rows", size: [7, 5], fire: "none", windowStyle: "none", furnish: ["offering", "brazier", "lamp", "guardian"], styles: { altar: "hindu", offering: "flowers", brazier: "stand", guardian: "dvarapala" }, clutter: ["flowers"] },
    ],
    styles: { pole: "stone" },
    label: "Hindu temple",
    region: "South Asia",
    period: "500 – present",
    when: { start: { year: 500 }, end: { year: 2100 } },
    basis: "documented",
    note: "From the Gupta temples on: a pillared hall, the mandapa, leading to the small dark garbhagriha where the god stands garlanded, lit by oil lamps, bells hung at the door.",
    shapes: ["rect"],
    size: [11, 10],
    door: "door",
    windowStyle: "lattice",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: [],
    looks: [
      { wall: "stone", floor: "flag", wear: 0.3, soot: 0.4 },
      { wall: "plaster", dado: "stripe", floor: "flag", wear: 0.2, soot: 0.3 },
      { wall: "plaster", dado: "stripe", floor: "tile", wear: 0.1, soot: 0.2 },
    ],
    colorways: [
      { name: "Sandstone", wall: "#c89a6a", trim: "#5a3a26", floor: "#a88a6a", wood: "#5a3a22", accent: "#d06a1a" },
      { name: "Granite", wall: "#9a948a", trim: "#3a3630", floor: "#8a847a", wood: "#4a3626", accent: "#c0302a" },
    ],
  },
  {
    id: "wat", institution: "worship", observance: {...buddhist, gathering: {...buddhist.gathering, passage:refuges}, service: act("Leading the recitation", "sanctum", "recitation", "altar", refuges)},
    uses: ["venue.wat", "religious.wat", "religious.pala-vihara"],
    program: "rows",
    regulars: { hours: [6, 12], fill: 0.4 },
    styles: { altar: "buddha", pole: "red", offering: "flowers", brazier: "censer", votive: "arhat" },
    label: "Ubosot",
    region: "Mainland Southeast Asia",
    period: "1250 – present",
    when: { start: { year: 1250 }, end: { year: 2100 } },
    basis: "documented",
    note: "The ordination hall of a Thai, Lao or Khmer monastery: a great gilded Buddha at the end of a long hall, red and gold columns, muralled walls telling the Buddha's lives, glowing incense censers and worshippers kneeling on red floor tiles.",
    shapes: ["rect"],
    size: [11, 13],
    door: "door",
    windowStyle: "shutter",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["cushions", "lantern", "lantern", "offering", "brazier", "brazier", "votive", "rug"],
    looks: [
      { wall: "plaster", floor: "tile", wear: 0.3, soot: 0.2 },
      { wall: "fresco", floor: "tile", wear: 0.18, soot: 0.1 },
      { wall: "fresco", dado: "stripe", floor: "tile", wear: 0.05, soot: 0.05 },
    ],
    colorways: [
      { name: "Red and gold", wall: "#c8584a", trim: "#3a1a14", floor: "#a89078", wood: "#5a2a1a", accent: "#e0a830" },
      { name: "Lime and lacquer", wall: "#e0d4b8", trim: "#2a1a14", floor: "#a8987e", wood: "#4a2a1a", accent: "#a8302a" },
    ],
  },
  {
    id: "classical-temple", institution: "worship", observance: offering,
    uses: ["venue.temple-precinct", "religious.roman-temple", "religious.greek-temple", "religious.greek-temple-ionia", "religious.roman-temple-africa", "religious.hellenistic-egypt-shrine", "religious.hellenistic-levant-shrine"],
    rooms: [{...court, furnish:["offering"]}, {id:"hall", label:"Cella of {god}", role:"sanctum", shapes:["rect"], size:[9,8], program:"rows"}],
    program: "rows",
    regulars: { hours: [8, 12], fill: 0.15 },
    styles: { altar: "classical", pole: "stone", offering: "libation", brazier: "tripod", votive: "terracotta" },
    dedications: [
      { name: "Athena", at: [[23.73, 37.97], [27.07, 38.65], [22.95, 40.64]] }, { name: "Zeus", at: [[21.63, 37.64], [22.55, 37.75]] },
      { name: "Apollo", at: [[22.5, 38.48], [25.27, 37.4], [27.26, 37.39]] }, { name: "Artemis", at: [[27.36, 37.95], [23.98, 37.92]] },
      { name: "Hera", at: [[26.89, 37.67], [22.72, 37.63], [16.99, 39.1]] }, { name: "Poseidon", at: [[24.03, 37.65], [15.0, 40.42]] },
      { name: "Demeter", at: [[23.54, 38.04], [13.58, 37.29]] }, { name: "Aphrodite", at: [[22.88, 37.91], [32.41, 34.75]] },
      { name: "Serapis", at: [[29.9, 31.2]] },
    ],
    variants: [
      { use: /roman/, looks: [{ floor: "signinum" }, {}, {}], set: { dedications: [
        { name: "Jupiter", at: [[12.48, 41.89]] }, { name: "Mars", at: [[12.47, 41.9]] }, { name: "Venus", at: [[14.49, 40.75]] },
        { name: "Minerva", at: [[7.69, 45.07]] }, { name: "Saturn", at: [[10.32, 36.85], [9.22, 36.42]] }, { name: "Diana", at: [[12.66, 41.72]] },
        { name: "Mercury", at: [[4.36, 43.84]] }, { name: "Apollo", at: [[2.35, 48.85]] },
      ] } },
    ],
    label: "Temple of {god}",
    region: "Greek and Roman Mediterranean",
    period: "600 BCE – 400 CE",
    when: { start: { year: -600 }, end: { year: 400 } },
    basis: "archaeological",
    note: "The cella that housed the god's image, as at the Parthenon and the Maison Carrée: an inner colonnade, the statue on its base, a small altar for incense. Sacrifice was at the great altar outside; few came in.",
    shapes: ["rect"],
    size: [9, 13],
    door: "door",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    pole: true,
    trades: ["household"],
    furnish: ["lamp", "lamp", "offering", "brazier", "votive", "votive"],
    looks: [
      { wall: "plaster", floor: "flag", wear: 0.3, soot: 0.3 },
      { wall: "plaster", dado: "panel", floor: "tile", wear: 0.2, soot: 0.2 },
      { wall: "plaster", dado: "panel", floor: "tile", wear: 0.05, soot: 0.1 },
    ],
    colorways: [
      { name: "Marble and red", wall: "#b04a32", trim: "#e8dcc4", floor: "#d8ccb4", wood: "#6a4a30", accent: "#e0b040" },
      { name: "White marble", wall: "#e4dcd0", trim: "#7a6e64", floor: "#dcd4c8", wood: "#6a5040", accent: "#2a4a8a" },
    ],
  },
  {
    id: "mesopotamian-temple", institution: "worship", observance: offering,
    uses: ["religious.mesopotamian-temple", "religious.hittite-temple"],
    rooms: [shrineCourt, {id:"antecella", label:"Antecella", role:"hall", size:[11, 5], program:"passage", windowStyle:"none", furnish:["basin", "lamp", "jars", "lamp", "jars"], clutter:[]}, cella, templeStore],
    program: "rows",
    regulars: { hours: [7, 11], fill: 0.15 },
    styles: { altar: "mesopotamian" },
    // Sumerian names before 2000 BCE, Akkadian after.
    dedications: [
      { name: "Sin", before: [-2000, "Nanna"], at: [[46.1, 30.96], [39.03, 36.86]], styles: { standard: "crescent" } },
      { name: "Ishtar", before: [-2000, "Inanna"], at: [[45.64, 31.32], [43.15, 36.36], [44.01, 36.19], [40.89, 34.55]], styles: { standard: "star" } },
      { name: "Shamash", before: [-2000, "Utu"], at: [[44.25, 33.06], [45.85, 31.29]], styles: { standard: "sun" } },
      { name: "Enlil", at: [[45.23, 32.13]], styles: { standard: "crown" } },
      { name: "Ea", before: [-2000, "Enki"], at: [[45.99, 30.82]], styles: { standard: "goatfish" } },
      { name: "Ningirsu", at: [[46.15, 31.55], [46.41, 31.41]], styles: { standard: "anzu" } },
      { name: "Marduk", from: -1900, at: [[44.42, 32.54]], styles: { standard: "spade" } },
      { name: "Nabu", from: -1900, at: [[44.34, 32.39], [43.33, 36.1]], styles: { standard: "stylus" } },
      { name: "Ashur", from: -1400, at: [[43.26, 35.46]], styles: { standard: "disc" } },
    ],
    // Early Dynastic shrines, as at Tell Asmar, are a court and a broad cella lined with worshippers'
    // statues. From Ur III on, court, antecella and cella stand on one axis with clay lions at the cella
    // door. Assyria's cellae are long rooms lined with gypsum slabs; Hittite temples, as Temple I at
    // Hattusa, have a pillared court, storerooms of tablets and jars, and a lit cella.
    variants: [
      { before: -2100, set: { rooms: [shrineCourt, {...cella, furnish: ["offering", "brazier", "standard", "rug", "lamp", ...Array<"votive">(8).fill("votive")]}] },
        looks: [{ floor: "earth" }, { floor: "earth" }, { floor: "earth" }] },
      { before: -1000, set: { colorways: [mudbrick] } },
      { from: -1000, set: { colorways: [whitewash] } },
      { from: -1400, north: 34.8, set: { colorways: [mudbrick] }, looks: [{ dado: "ashlar" }, { dado: "ashlar" }, { dado: "ashlar" }],
        room: { hall: { size: [8, 12], styles: { guardian: "stone" } } } },
      { use: /hittite/, looks: [{ wall: "mud", floor: "flag", dado: "ashlar" }, { wall: "mud", floor: "flag", dado: "ashlar" }, { wall: "mud", floor: "flag", dado: "ashlar" }],
        set: { colorways: [mudbrick], dedications: [{ name: "the Storm God", styles: { standard: "bull" } }, { name: "the Sun Goddess", styles: { standard: "sun" } }],
          rooms: [{...shrineCourt, styles: { pole: "stone", fountain: "none" }, furnish: ["basin", "jars", "plant", "jars", "plant"]},
            {...cella, size: [9, 8], windowStyle: "shutter", windows: 2}, templeStore] } },
    ],
    label: "Temple of {god}",
    region: "Mesopotamia and Anatolia",
    period: "3000 – 500 BCE",
    when: { start: { year: -3000 }, end: { year: -500 } },
    basis: "archaeological",
    note: "The house of a city's god, as at Tell Asmar, Ur and Babylon: recessed and buttressed mudbrick, the statue on a stepped podium in its niche, the god's emblem on standards, an offering table of bread, dates and beer, and benches of worshippers' statues. Which god a town without a known temple had is a guess.",
    shapes: ["rect"],
    size: [11, 8],
    door: "door",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    trades: ["household"],
    furnish: ["lamp"],
    looks: [
      { wall: "niched", floor: "brick", wear: 0.4, soot: 0.4 },
      { wall: "niched", floor: "brick", wear: 0.3, soot: 0.3 },
      { wall: "niched", dado: "stripe", floor: "brick", wear: 0.1, soot: 0.2 },
    ],
    colorways: [mudbrick, whitewash],
  },
  {
    id: "maya-temple", institution: "worship", observance: offering,
    uses: ["religious.maya-temple-pyramid", "religious.mesoamerican-temple-pyramid"],
    program: "rows",
    regulars: { hours: [6, 9], fill: 0.1 },
    styles: { altar: "maya", brazier: "effigy", offering: "maize" },
    label: "Temple shrine",
    region: "Mesoamerica",
    period: "250 – 1550",
    when: { start: { year: 250 }, end: { year: 1550 } },
    basis: "archaeological",
    note: "The small dark room on a pyramid's summit, as at Tikal and Palenque: plastered walls painted red, a carved and painted image, copal smoking in an effigy censer. Only priests went in.",
    shapes: ["rect"],
    size: [7, 6],
    door: "curtain",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    trades: ["household"],
    furnish: ["brazier", "offering", "brazier"],
    looks: [
      { wall: "plaster", floor: "lime", wear: 0.3, soot: 0.5 },
      { wall: "plaster", floor: "lime", wear: 0.2, soot: 0.4 },
      { wall: "plaster", dado: "band", floor: "lime", wear: 0.1, soot: 0.3 },
    ],
    colorways: [
      { name: "Maya red", wall: "#a8402a", trim: "#3a1a14", floor: "#b8a88a", wood: "#5a3a22", accent: "#2a7a8a" },
      { name: "Lime white", wall: "#ddd4c0", trim: "#5a3a26", floor: "#a8987e", wood: "#5a3a22", accent: "#a8302a" },
    ],
  },
  {
    id: "chavin-gallery", institution: "worship", observance: offering,
    uses: ["religious.andean-platform-temple"],
    program: "rows",
    regulars: { hours: [5, 8], fill: 0.1 },
    styles: { altar: "lanzon", offering: "spondylus" },
    label: "Temple gallery",
    region: "Andes",
    period: "1000 – 200 BCE",
    when: { start: { year: -1000 }, end: { year: -200 } },
    basis: "archaeological",
    note: "The Old Temple at Chavín de Huántar: narrow galleries of dressed stone in the dark of the platform, and where two cross, the Lanzón, a granite blade carved with a fanged god whose eyes look up, rising through the roof. Water ran through channels under the floor and could be made to roar.",
    shapes: ["rect"],
    size: [7, 7],
    door: "opening",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    trades: ["household"],
    furnish: ["offering"],
    looks: [
      { wall: "stone", floor: "flag", wear: 0.3, soot: 0.5 },
      { wall: "stone", floor: "flag", wear: 0.2, soot: 0.4 },
      { wall: "stone", floor: "flag", wear: 0.1, soot: 0.3 },
    ],
    colorways: [
      { name: "Granite and shadow", wall: "#6a665c", trim: "#2a2622", floor: "#7a7468", wood: "#4a3a2a", accent: "#8a3a2a" },
      { name: "Grey limestone", wall: "#8a867a", trim: "#3a3630", floor: "#8a8478", wood: "#4a3a2a", accent: "#3a6a7a" },
    ],
  },
  {
    id: "moche-huaca", institution: "worship", observance: offering,
    uses: ["religious.andean-platform-temple"],
    program: "rows",
    regulars: { hours: [6, 10], fill: 0.15 },
    styles: { altar: "ai-apaec", offering: "chicha" },
    label: "Huaca shrine",
    region: "Andes",
    period: "200 BCE – 1400",
    when: { start: { year: -200 }, end: { year: 1400 } },
    basis: "archaeological",
    note: "A room on an adobe platform painted in relief, after the Moche Huaca de la Luna: registers of the fanged god's face in stepped diamonds and of stepped waves, red, yellow, white and black, stirrup-spout bottles set before him. The coast's later huacas, Chimú and others, are drawn from the same building.",
    shapes: ["rect"],
    size: [9, 7],
    door: "opening",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    trades: ["household"],
    furnish: ["jars", "offering"],
    looks: [
      { wall: "frieze", floor: "earth", wear: 0.3, soot: 0.2 },
      { wall: "frieze", floor: "earth", wear: 0.2, soot: 0.1 },
      { wall: "frieze", floor: "flag", wear: 0.1, soot: 0.05 },
    ],
    colorways: [
      { name: "Adobe", wall: "#b89a78", trim: "#3a2418", floor: "#a88a68", wood: "#5a3a22", accent: "#a83a24" },
      { name: "Sun-dried", wall: "#c8aa84", trim: "#4a2e1e", floor: "#b8987a", wood: "#5a3a22", accent: "#e0b040" },
    ],
  },
  {
    id: "inca-temple", institution: "worship", observance: offering,
    uses: ["religious.andean-platform-temple"],
    program: "rows",
    regulars: { hours: [6, 10], fill: 0.2 },
    styles: { altar: "inca-sun", offering: "chicha", votive: "gold" },
    label: "Temple of the Sun",
    region: "Inca Andes",
    period: "1400 – 1600",
    when: { start: { year: 1400 }, end: { year: 1600 } },
    basis: "documented",
    note: "An Inca temple as the chroniclers saw the Coricancha in Cusco: walls of fitted ashlar with trapezoidal niches, sheathed in gold in the greatest of them, the Punchao, a gold sun with a face, in its niche, and maize, chicha in gold keros and silver llamas offered before it.",
    shapes: ["rect"],
    size: [10, 7],
    door: "opening",
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "floor",
    sleep: "none",
    trades: ["household"],
    furnish: ["jars", "offering", "votive"],
    looks: [
      { wall: "ashlar", floor: "flag", wear: 0.2, soot: 0.2 },
      { wall: "ashlar", floor: "flag", wear: 0.1, soot: 0.1 },
      { wall: "ashlar", floor: "flag", wear: 0.05, soot: 0.05 },
    ],
    colorways: [
      { name: "Andesite", wall: "#8a8478", trim: "#2a2622", floor: "#8a8274", wood: "#4a3424", accent: "#a83a24" },
      { name: "Limestone", wall: "#b0a896", trim: "#3a342c", floor: "#a09682", wood: "#4a3424", accent: "#2a6a8a" },
    ],
  },
  {
    id: "mound-temple", institution: "worship", observance: offering,
    uses: ["religious.mississippian-platform-mound", "religious.cahokia-great-mound"],
    program: "gather",
    regulars: { hours: [5, 9], fill: 0.2 },
    styles: { altar: "etowah", ledge: "platform" },
    label: "Mound temple",
    region: "Mississippian Southeast",
    period: "800 – 1600",
    when: { start: { year: 800 }, end: { year: 1600 } },
    basis: "archaeological",
    note: "The temple on a platform mound, as at Etowah and as the Natchez kept theirs for the French: a sacred fire never let out in the middle, cane benches round the wall, and the ancestors, a pair of painted marble figures, a man cross-legged and a woman kneeling, under a copper plate of the falcon dancer.",
    shapes: ["rect"],
    size: [10, 9],
    door: "opening",
    windowStyle: "none",
    fire: "firepit",
    smokehole: true,
    seating: "chair",
    sleep: "none",
    trades: ["household"],
    furnish: ["basket"],
    looks: [
      { wall: "reed", floor: "earth", wear: 0.3, soot: 0.5 },
      { wall: "mud", floor: "earth", wear: 0.2, soot: 0.4 },
      { wall: "mud", floor: "earth", wear: 0.1, soot: 0.3 },
    ],
    colorways: [
      { name: "Daub and cane", wall: "#a88a64", trim: "#3a2a1c", floor: "#8a6a48", wood: "#5a3e26", accent: "#a83a2a" },
      { name: "Whitewashed clay", wall: "#d0c4a8", trim: "#3a2a1c", floor: "#9a7a58", wood: "#5a3e26", accent: "#2a2a2a" },
    ],
  },
];

const prayerHouse = worship.find(p => p.id === "reformed-church")!;
for (const [id, label, region, start, end] of [
  ["london-synagogue","Neighbourhood synagogue","London",2016,10001],
  ["galilean-synagogue","Galilean synagogue","Galilee",250,550],
  ["sephardi-synagogue","Sephardi synagogue","Ottoman Mediterranean",1500,1923],
  ["ashkenazi-synagogue","Ashkenazi synagogue","Polish-Lithuanian borderlands",1700,1940],
] as const) {
  const ancient = id === "galilean-synagogue";
  const sephardi = id === "sephardi-synagogue";
  const ashkenazi = id === "ashkenazi-synagogue";
  const modernSyn = id === "london-synagogue";
  worship.push({...prayerHouse, id, label, region, uses:["religious."+id], period:`${start} – ${end}`,
    when:{start:{year:start},end:{year:end-1}}, basis:ancient ? "archaeological" : "documented",
    note:ancient ? "A Galilean basilica assembly hall with stone columns, classical mosaic paving, stepped stone benches around the walls and an aedicula for the Torah scrolls." :
      sephardi ? "A Sephardi courtyard synagogue with glazed azulejo and zellige tilework, terracotta paving, carpets, hanging brass oil lamps, and inward-facing benches round the central tebah." :
      ashkenazi ? "A Polish-Lithuanian timber synagogue with painted mural walls, central raised wooden bimah, hanging brass chandeliers, benches, and an adjoining beit midrash packed with Talmud folios." :
      "A contemporary neighbourhood synagogue with wainscoted walls, carpeted sanctuary, eternal light, prayer-book shelves, and an adjoining study and kiddush room.",
    shapes:["rect"], observance:reading, regulars:{hours:[7,11],fill:.55}, windowStyle:ancient ? "none" : modernSyn ? "glazed" : "lattice",
    styles:{altar:ancient ? "torah-niche" : "torah-ark", lectern:ancient ? "reader" : "bimah", ledge:ancient ? "marble" : "bench", ...(ancient ? {pole:"stone"} : {})},
    pole:ancient,
    rooms:[sephardi ? {...court, label:"Synagogue court", furnish:["basin", "plant", "plant", "bench"]} : porch,
      {id:"prayer",label:"Prayer hall",role:"sanctum",size:[13,10],shapes:["rect"],program:"gather",
        furnish:ancient ? ["lectern", "lamp", "lamp", "lamp", "lamp"] :
          sephardi ? ["lectern", "lantern", "lantern", "lantern", "shelf", "rug"] :
          ashkenazi ? ["lectern", "lantern", "lantern", "lantern", "shelf", "shelf", "rug"] :
          ["lectern", "lantern", "lantern", "shelf", "shelf", "rug"]},
      {id:"study",label:ashkenazi ? "Beit midrash" : "Study room",role:"work",size:[7,6],program:"passage",
        furnish:ancient ? ["bench","lowtable","jars","lamp"] : ["table","bench","shelf","shelf","lamp"]}],
    colorways:ancient ? [{name:"Galilean limestone",wall:"#d8ccb1",trim:"#897962",floor:"#bdad91",wood:"#775c43",accent:"#935744"},{name:"Galilean basalt",wall:"#978f81",trim:"#605a52",floor:"#8e897c",wood:"#795d46",accent:"#845143"}] :
      sephardi ? [{name:"Azulejo and madder",wall:"#ebe4d4",trim:"#3c5a7a",floor:"#b86c4c",wood:"#6a422a",accent:"#285c8c"},{name:"Cordoban ochre",wall:"#e4cfa6",trim:"#6a4a32",floor:"#b87452",wood:"#5e3a24",accent:"#972e46"}] :
      ashkenazi ? [{name:"Painted timber and brass",wall:"#dfc89c",trim:"#5a3622",floor:"#8c6a46",wood:"#6a4228",accent:"#9c2e3a"},{name:"Gilded birch",wall:"#d8c49a",trim:"#4a3220",floor:"#826040",wood:"#5a3822",accent:"#2c4c7e"}] :
      [{name:"Blue velvet and oak",wall:"#ebe6da",trim:"#3c485e",floor:"#385278",wood:"#6e4a2e",accent:"#284a82"},
       {name:"Warm cream and cedar",wall:"#e8e0ce",trim:"#4a3c30",floor:"#7a4242",wood:"#6a442a",accent:"#8c2c3c"}],
    looks:(ancient
      ? [{wall:"ashlar",floor:"mosaic",wear:.25,soot:.15},{wall:"ashlar",floor:"mosaic",wear:.15,soot:.1},{wall:"ashlar",floor:"mosaic",wear:.08,soot:.05}]
      : sephardi
      ? [{wall:"plaster",dado:"zellige",floor:"terracotta",wear:.22,soot:.1},{wall:"azulejo",floor:"terracotta",wear:.14,soot:.06},{wall:"azulejo",floor:"checker-marble",wear:.06,soot:.04}]
      : ashkenazi
      ? [{wall:"log",floor:"plank",wear:.25,soot:.15},{wall:"fresco",floor:"plank",wear:.15,soot:.1},{wall:"fresco",floor:"herringbone",wear:.06,soot:.05}]
      : [{wall:"wainscot",floor:"carpet",wear:.15,soot:.04},{wall:"wainscot",floor:"carpet",wear:.08,soot:.02},{wall:"wainscot",floor:"carpet",wear:.04,soot:.02}]) as InteriorProfile["looks"],
  });
}

const mandapa = worship.find(p => p.id === "hindu-temple")!;
worship.push({...worship.find(p=>p.id==="mesopotamian-temple")!, id:"nile-temple", label:"Temple of {god}",region:"Egypt and Kush",
  uses:["religious.pharaonic-temple","religious.kushite-temple"],period:"third millennium BCE – fourth century CE",when:{start:{year:-3000},end:{year:350}},
  note:"The outer court receives offerings. Beyond it a columned hall ends at the closed shrine of the cult image. The painted capitals and cornice draw on surviving Nile temples.",
  styles:{altar:"naos",pole:"papyrus",offering:"egypt",votive:"egypt",brazier:"stand"},regulars:{hours:[5,8],fill:.2},
  dedications:[{name:"Amun",from:-2050,at:[[32.65,25.72],[31.83,18.53],[33.75,16.94]],styles:{standard:"ram"}},{name:"Montu",at:[[32.65,25.72],[32.54,25.62]],styles:{standard:"falcon"}},
    {name:"Horus",at:[[32.87,24.98],[32.78,25.1]],styles:{standard:"falcon"}},{name:"Ptah",at:[[31.25,29.85]],styles:{standard:"djed"}},
    {name:"Ra",at:[[31.31,30.13]],styles:{standard:"sun"}},{name:"Osiris",at:[[31.92,26.18]],styles:{standard:"djed"}},{name:"Hathor",at:[[32.67,26.14]],styles:{standard:"sun"}}],
  variants:[{before:-1550,set:{styles:{pole:"timber"}},room:{hall:{label:"Offering hall of {god}",size:[8,6]}}}],
  observance:{
    gathering:act("Waiting in the outer court","entry"),visit:act("Bringing bread to the temple","entry","cloth"),
    service:act("Laying out linen for the morning offering","sanctum","cloth","altar")},
  rooms:[{...court,label:"Offering court",furnish:["offering","basin"]}, {id:"hall",label:"Hall of {god}",role:"sanctum",size:[13,10],program:"rows",pole:true,
    furnish:["offering","standard","votive","votive","brazier","lamp"],clutter:[]}],
  looks:[0,1,2].map(i=>({wall:"ashlar",floor:"flag",wear:.23-.06*i,soot:.12})) as InteriorProfile["looks"],
  colorways:[{name:"Painted limestone",wall:"#dfcba5",trim:"#a99066",floor:"#c5b08d",wood:"#795338",accent:"#477c79"},
    {name:"Red sandstone",wall:"#c9a27b",trim:"#856444",floor:"#b39470",wood:"#714c33",accent:"#a4583c"}],
});
worship.push({...mandapa, id:"jain-temple",label:"Jain temple",uses:["religious.jain-temple"],region:"Western India",
  note:"A carved marble pillared hall faces a seated Jina in an inner shrine. The pale marble arches, inlaid paving and carved niches draw on temples of western India.",
  rooms:[{...mandapa.rooms![0], looks:[{wall:"taqcheh",floor:"flag"},{wall:"taqcheh",floor:"checker-marble"},{wall:"taqcheh",floor:"checker-marble"}]},{...mandapa.rooms![1],label:"Shrine of the Jina",styles:{altar:"jina"}}],
  colorways:[{name:"Carved marble",wall:"#ede6d6",trim:"#908171",floor:"#dfd7c4",wood:"#815f45",accent:"#b98648"},{name:"Warm limestone",wall:"#dcc399",trim:"#967855",floor:"#b89f7b",wood:"#77604a",accent:"#a85636"}],
  observance:{gathering:act("Standing before the Jina","entry"),visit:act("Bringing flowers","entry","cloth")},
}, {...mandapa, id:"gurdwara",label:"Gurdwara",uses:["religious.gurdwara","religious.london-gurdwara"],region:"Punjab",period:"1600 – present",
  when:{start:{year:1600},end:{year:2100}},note:"The scripture rests beneath a canopy in the assembly hall. The congregation sits on the floor. Volunteers prepare and share a meal in the adjoining langar.",
  regulars:{hours:[6,12],fill:.45},observance:{layLeader:"adult",gathering:act("Singing a hymn together","sanctum","unison",undefined,aarti),visit:act("Serving the shared meal","kitchen","cup"),diner:act("Eating in the langar","kitchen"),service:act("Leading the hymn","sanctum","strings","altar",aarti)},
  rooms:[porch,{id:"darbar",label:"Assembly hall",role:"sanctum",size:[13,11],program:"rows",furnish:["cushions","lantern","lantern","rug"],styles:{altar:"palki",cushions:"durrie"},looks:[{wall:"round-arched",floor:"flag"},{wall:"round-arched",floor:"carpet"},{wall:"round-arched",floor:"carpet"}]},
    {id:"langar",label:"Langar · community kitchen",role:"kitchen",size:[8,7],program:"passage",fire:"firepit",seating:"floor",pole:false,furnish:["jars","potrack","sacks","bench"],styles:{firepit:"cooking-pot"}}],
}, {...mandapa,id:"fire-temple",label:"Fire temple",uses:["religious.iranian-fire-temple","religious.sogdian-fire-temple","religious.parsi-fire-temple"],
  period:"Sasanian Iran and later Parsi communities",region:"Iran, Sogdiana and Gujarat",when:{start:{year:200},end:{year:2100}},
  note:"A vaulted prayer hall lined with arched niches faces the enclosed fire sanctuary. The older Iranian fire stands on a stepped stone support; in the Parsi temple the priest tends a gleaming metal fire vessel fed from the adjoining sandalwood store.",
  regulars:{hours:[6,19],fill:.16},observance:{gathering:act("Praying before the fire","sanctum","recitation",undefined,ashemVohu),visit:act("Praying quietly","sanctum"),service:act("Preparing wood for the fire","store","wood")},
  rooms:[porch,{id:"prayer",label:"Prayer hall",role:"sanctum",size:[10,9],program:"rows",furnish:["lantern","lantern","lamp","lamp","rug"],windowStyle:"none",styles:{altar:"fire-sanctuary"},looks:[{wall:"taqcheh",floor:"flag"},{wall:"taqcheh",floor:"checker-marble"},{wall:"taqcheh",floor:"checker-marble"}]},
    {id:"fuel",label:"Sandalwood store",role:"store",size:[5,5],program:"passage",furnish:["crate","firewood","jars"],clutter:[]}],
  variants:[{use:/parsi/,room:{prayer:{styles:{altar:"fire-urn"}}}}],
});

const wat = worship.find(p => p.id === "wat")!;
worship.push({...wat,id:"stupa-court",label:"Processional terrace",region:"South and Southeast Asia",period:"third century BCE – present",
  when:{start:{year:-250},end:{year:2100}},uses:["religious.early-stupa","religious.early-sea-stupa","religious.lanka-dagoba","religious.burmese-pagoda"],
  note:"Devotees approach the relic mound along an open terrace and keep it on their right. The relic chamber is sealed.",
  colorways:[{name:"Weathered sandstone",wall:"#a18d73",trim:"#755f49",floor:"#928370",wood:"#725a44",accent:"#a85b40"},{name:"Grey paving",wall:"#b0a899",trim:"#645d55",floor:"#857f75",wood:"#705c49",accent:"#92583e"}],
  looks:wat.looks.map(l=>({...l,floor:"flag",dado:undefined})) as InteriorProfile["looks"],
  program:"passage",size:[13,12],windowStyle:"none",shapes:["terrace"],pole:false,furnish:["offering","brazier"],clutter:[],
  styles:{altar:"stupa",offering:"flowers",brazier:"censer"},variants:[{use:/dagoba/,set:{styles:{altar:"dagoba"}}},{use:/pagoda/,set:{styles:{altar:"zedi"}}}],
  observance:{gathering:act("Pausing on the path around the relic mound","entry"),visit:act("Laying flowers beside the path","entry","cloth")},
});

worship.push({...prayerHouse,id:"modern-parish",label:"Parish church",region:"Western Europe",period:"twentieth century – present",
  when:{start:{year:1900},end:{year:10001}},uses:["religious.gothic-parish","religious.anglican-parish","venue.churchyard"],
  note:"A parish using an older nave, wainscoted in oak with hymn boards, a crimson aisle runner, a reading desk and open benches.",
  basis:"reconstructed",windowStyle:"stained",styles:{altar:"communion-table",pole:"stone"},
  rooms:[porch,{id:"nave",label:"Nave",role:"sanctum",size:[12,12],shapes:["apse"],program:"rows",furnish:["font","lectern","frame","frame","rug","tapers"]}],
  looks:[{wall:"plaster",dado:"panel",floor:"flag",wear:.25,soot:.1},{wall:"wainscot",floor:"tile",wear:.15,soot:.06},{wall:"wainscot",floor:"herringbone",wear:.05,soot:.03}],
  observance:{...church,gathering:act("Singing from the hymn book","sanctum","unison"),service:act("Reading the lesson","sanctum","recitation","lectern",lesson)},
});

const terrace = worship.find(p=>p.id==="stupa-court")!;
for (const [id,label,region,from,to] of [
  ["heiau","Heiau terrace","Hawaiian Islands",1000,1820],["marae","Marae court","Eastern Polynesia",1000,1830],
  ["sacred-grove","Grove clearing","West and Central Africa",-500,1900],
  ["orisha-shrine","Shrine courtyard","Gulf of Guinea",1000,1900],["asante-shrine","Shrine house","Asante",1600,1900],
] as const) {
  const house = id.endsWith("shrine"), grove = id === "sacred-grove";
  worship.push({...terrace,id,label,region,uses:["religious."+id],period:`${formatYear(from)} – ${to}`,
    when:{start:{year:from},end:{year:to-1}},basis:"reconstructed",regulars:{hours:[7,12],fill:.12},
    note:house ? "Visitors approach an open-sided shrine from a planted courtyard. Relief-moulded clay walls, woven mats, hung cloths, vessels and timber supports furnish the sanctuary." :
      grove ? "A shaded clearing ringed with sacred trees at the edge of the grove, where terracotta offering pots and carved figures stand before the shrine." : "An open court of dark volcanic basalt framed with tropical foliage leads up to the raised stone ahu altar flanked by carved wooden ki'i figures and burning torches.",
    observance:{gathering:act("Waiting at the edge of the court","entry"),visit:act("Bringing an offering","entry","cloth")},
    styles:house ? {pole:"timber",fountain:"none",votive:"carved",offering:"kola"} : grove ? {votive:"carved",offering:"kola"} : {altar:"ahu",votive:"kii"},variants:undefined,
    fire:grove ? "firepit" : "none",
    rooms:house ? [{...court,label:"Shrine courtyard",furnish:["plant","plant","jars","jars","bench"]}, {id:"shrine",label:"Offering room",role:"sanctum",size:[8,6],program:"passage",furnish:["jars","jars","lowtable","votive","votive","offering","tapestry","lamp"],windowStyle:"none"}] : undefined,
    looks:terrace.looks.map(l=>({...l,wall:house ? "kente-plaster" : "ashlar",floor:house ? "woven-mat" : grove ? "earth" : "flag",dado:undefined})) as InteriorProfile["looks"],
    furnish:grove ? ["plant","plant","plant","plant","jars","jars","votive","votive","votive","offering","brazier","rug"] : house ? [] : ["votive","votive","votive","votive","brazier","brazier","rug","plant","plant","plant"],colorways:
      !house && !grove
      ? [{name:"Volcanic basalt and pandanus",wall:"#5e5a54",trim:"#34302c",floor:"#6c665e",wood:"#6a462c",accent:"#b85630"},
         {name:"Coral and lava",wall:"#8e8678",trim:"#403a34",floor:"#7a7266",wood:"#624028",accent:"#c28638"}]
      : [{name:"Earth and dark stone",wall:"#b8784e",trim:"#583824",floor:"#887058",wood:"#7a4a33",accent:"#b84228"},
         {name:"Clay and lime",wall:"#d4be94",trim:"#6a4c36",floor:"#8e7e68",wood:"#744f37",accent:"#c88a28"}],
  });
}

export function localWorship(profile: InteriorProfile, use: string): InteriorProfile {
  if (use === "venue.churchyard" && profile.observance) {
    const tradition = profile.id === "orthodox-church" ? "Orthodox Christian" : profile.id === "reformed-church" ? "Protestant" :
      profile.id === "modern-parish" ? "Christian" : "Latin Christian";
    return {...profile,observance:{...profile.observance,tradition}};
  }
  if (use.startsWith("religious.london-")) {
    return {...profile, pole:false, windowStyle:"glazed",
      looks:profile.looks.map(l => ({...l,wall:"plaster",dado:undefined})) as InteriorProfile["looks"],
      rooms:profile.rooms?.map(r => {
        if (r.id === "sahn") return {...porch, label:"Entrance and washing area", furnish:["basin"], clutter:["shoes"]};
        if (r.role === "kitchen") return {...r, fire:"stove", styles:undefined};
        return {...r, looks:undefined, ...(r.id === "haram" ? {looks:[{floor:"carpet"},{floor:"carpet"},{floor:"carpet"}]} : {})};
      })};
  }
  return profile;
}


export function worshipAct(rite: Observance | undefined, label: string | undefined, clock: number) {
  const activity = rite && [rite.visit, rite.gathering, rite.service, rite.diner].find(a => a && a.label === label);
  if (activity && rite?.gathering.row && activity === rite.service) {
    const hour = Math.floor(clock / 3600) % 24, day = Math.floor(clock / 86400) % 7;
    // Afternoon and ordinary noon prayers are recited quietly.
    if (hour === 15 || (hour === 12 && day !== rite.weekday)) return {...activity, sound:undefined, passage:undefined};
  }
  return activity;
}

export function worshipHours(rite: Observance, day: number, hour: number, hours: [number,number]) {
  const peak = rite.hours ? rite.hours.includes(hour) : hour >= hours[0] && hour < hours[1];
  const weekly = rite.weekday === undefined || (day % 7 === rite.weekday && (!rite.hours || hour === hours[0]));
  return {peak, fill:peak ? (weekly ? 1 : .24) : hour >= 6 && hour < 19 ? .10 : 0};
}
