import type { CultureId } from "../../../history/types";
import type { hairOrnaments, hatTrims } from "../../../../core/character";
import type { GarmentKit, Option } from "../types";

/**
 * What was worn in the hair and on the hat. Ornament in the hair is mostly
 * women's, so most of these kits say nothing to men and leave them to fall
 * through to none. A hat trim only shows on a hat that can carry it; the
 * renderer ignores it on a hood or a bare head.
 */
type Ornament = (typeof hairOrnaments)[number];
type Trim = (typeof hatTrims)[number];

const women = (options: readonly [Ornament, number][]): readonly Option<Ornament>[] =>
  options.map(([value, weight]) => ({ value, weight, sex: ["female" as const] }));

const hair = (id: string, label: string, cultures: CultureId[], years: [number, number], options: readonly Option<Ornament>[], bounds?: [number, number, number, number], except?: [number, number, number, number][]): GarmentKit => ({
  id: `hair-${id}`,
  label,
  scope: { years, cultures, ...(bounds && { bounds }), ...(except && { except }) },
  hairOrnament: options,
});
const hat = (id: string, label: string, years: [number, number], options: readonly Option<Trim>[], cultures?: CultureId[]): GarmentKit => ({
  id: `hat-${id}`,
  label,
  scope: { years, ...(cultures && { cultures }) },
  hatTrim: options,
});

export const headdress: readonly GarmentKit[] = [
  // Kanzashi and the lacquered kushi comb through the Edo hairstyles.
  hair("japan", "Japan · kanzashi and combs", ["east-asian"], [1600, 1900], women([["pins", 3], ["comb", 3], ["none", 2]]), [128, 30, 146, 46], [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]]),
  // Hairpins (zan, binyeo) held every married woman's knot.
  hair("east-asia", "East Asia · hairpins", ["east-asian"], [-1000, 1912], women([["pins", 4], ["flower", 1], ["none", 3]])),
  // The crespine and caul: a net of gold thread or silk over gathered hair.
  hair("europe-caul", "Europe · the hair net", ["european"], [1250, 1550], [
    { value: "net", sex: ["female"], means: ["wealthy"], weight: 3 },
    { value: "net", sex: ["female"], means: ["common"], weight: 1 },
    { value: "none", sex: ["female"], weight: 3 },
  ]),
  hair("europe-ribbon", "Europe · ribbons and combs", ["european"], [1600, 1920], women([["ribbon", 2], ["comb", 1], ["none", 4]])),
  // Jasmine strung in the braid (gajra), and ornamental pins.
  hair("south-asia", "South Asia · flowers in the braid", ["south-asian"], [-1000, 3000], women([["flower", 3], ["pins", 1], ["none", 2]])),
  hair("se-asia", "Southeast Asia · flowers and knot pins", ["southeast-asian"], [-500, 3000], women([["flower", 3], ["pins", 2], ["none", 2]])),
  hair("pacific", "Pacific · a flower behind the ear", ["australian-pacific"], [-1000, 3000], [
    { value: "flower", sex: ["female"], weight: 3 },
    { value: "none", sex: ["female"], weight: 2 },
    { value: "flower", sex: ["male"], weight: 1 },
    { value: "none", sex: ["male"], weight: 4 },
  ]),
  // Carved combs in Akan and Yoruba coiffure.
  hair("west-africa", "West Africa · carved combs", ["west-central-african"], [-500, 3000], women([["comb", 2], ["pins", 1], ["none", 3]])),
  // Braids tied off with wool or ribbon.
  hair("andes", "Andes · ties in the braids", ["andean"], [-1000, 3000], women([["ribbon", 3], ["none", 2]])),
  hair("mesoamerica", "Mesoamerica · cords and ribbons in the braid", ["mesoamerican"], [-1000, 3000], women([["ribbon", 3], ["flower", 1], ["none", 2]])),

  // Ostrich plumes on the broad hats of the late Renaissance and the cavaliers.
  hat("europe-plume", "Europe · plumed hats", [1550, 1700], [
    { value: "feather", means: ["wealthy"], weight: 4 },
    { value: "feather", means: ["common"], weight: 1 },
    { value: "none", weight: 3 },
  ], ["european"]),
  hat("europe-cockade", "Europe · cockades", [1700, 1820], [
    { value: "cockade", sex: ["male"], weight: 1 },
    { value: "feather", means: ["wealthy"], weight: 1 },
    { value: "none", weight: 4 },
  ], ["european"]),
  // Grosgrain bands on boaters, bowlers and bonnets.
  hat("hatband", "Ribbon hatbands", [1840, 1960], [
    { value: "ribbon", weight: 2 },
    { value: "none", weight: 2 },
  ]),
  // An eagle-owl feather on the cap, against the evil eye.
  hat("steppe", "Steppe · the owl feather", [-500, 3000], [
    { value: "feather", weight: 1 },
    { value: "none", weight: 3 },
  ], ["inner-eurasian"]),
  hat("americas", "Feathers in the band", [-1000, 1900], [
    { value: "feather", weight: 2 },
    { value: "none", weight: 3 },
  ], ["other-indigenous-american"]),
  ...(["mesoamerican", "andean"] as const).map((culture) =>
    hat(`${culture}-plume`, "Feathers for rank", [-1000, 1600], [
      { value: "feather", means: ["wealthy"], weight: 2 },
      { value: "none", weight: 3 },
    ], [culture]),
  ),
  // Hats of one people or faith, each on a share of the men or women there.
  { id: "hat-keffiyeh", label: "Arabia and the Levant · the head cloth and cord", scope: { years: [600, 10001], cultures: ["north-african-west-asian"], bounds: [34, 12, 60, 37.5] }, priority: 1,
    headwear: [{ value: "keffiyeh", sex: ["male"], ages: ["youth", "adult", "elder"], share: 0.5 }] },
  { id: "hat-skullcap-islam", label: "The Muslim world · the prayer cap", scope: { years: [700, 10001], cultures: ["north-african-west-asian"] }, priority: 1,
    headwear: [{ value: "skullcap", sex: ["male"], share: [0.5, 0.72] }] },
  { id: "hat-skullcap-sahel", label: "West Africa · the embroidered cap", scope: { years: [1100, 10001], cultures: ["west-central-african"], bounds: [-17.5, 4, 16, 18] }, priority: 1,
    headwear: [{ value: "skullcap", sex: ["male"], ages: ["youth", "adult", "elder"], share: 0.35 }] },
  { id: "hat-kofia", label: "Swahili coast · the kofia", scope: { years: [1200, 10001], bounds: [38, -11, 42, 3] }, priority: 1,
    headwear: [{ value: "skullcap", sex: ["male"], ages: ["youth", "adult", "elder"], share: 0.6 }] },
  { id: "hat-doppa", label: "Central Asia · the embroidered skullcap", scope: { years: [1400, 10001], bounds: [55, 35, 80, 45] }, priority: 1,
    headwear: [{ value: "skullcap", sex: ["male"], share: 0.5 }] },
  { id: "hat-melon-cap", label: "Qing · the round cap", scope: { years: [1644, 1930], cultures: ["east-asian"], bounds: [73, 18, 124.5, 54] }, priority: 1,
    headwear: [{ value: "skullcap", sex: ["male"], ages: ["youth", "adult", "elder"], means: ["common", "wealthy"], share: 0.45 }] },
  { id: "hat-headtie", label: "West Africa · the headtie", scope: { years: [1700, 10001], cultures: ["west-central-african"] }, priority: 1,
    headwear: [{ value: "headtie", sex: ["female"], ages: ["youth", "adult", "elder"], share: 0.6 }] },
  // Knitted caps came with Spanish needles; the earlier Andean cap was woven or knotted.
  { id: "hat-chullo", label: "Andes · the knitted cap", scope: { years: [1550, 10001], cultures: ["andean"], bounds: [-80, -24, -62, 2] }, priority: 1,
    headwear: [{ value: "chullo", sex: ["male"], share: 0.5 }] },
  { id: "hat-eboshi", label: "Japan · the eboshi", scope: { years: [794, 1580], bounds: [128, 30, 146, 46], except: [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]] }, priority: 1,
    headwear: [{ value: "eboshi", sex: ["male"], ages: ["adult", "elder"], means: ["wealthy"], share: 0.8 }, { value: "eboshi", sex: ["male"], ages: ["adult", "elder"], means: ["common"], share: 0.35 }] },
  hair("plains-feather", "North America · a feather tied in the hair", ["other-indigenous-american"], [-1000, 1900], [
    { value: "feather", sex: ["male"], ages: ["adult", "elder"], weight: 2 }, { value: "none", weight: 5 }], [-125, 28, -75, 55]),
  hair("greece-diadem", "Greece and Rome · the diadem", ["european"], [-500, 400], [
    { value: "diadem", sex: ["female"], ages: ["youth", "adult"], means: ["wealthy"], weight: 2 }, { value: "none", weight: 3 }], [-10, 29, 42, 48]),
  hair("india-tikka", "South Asia · the ornament at the parting", ["south-asian"], [200, 10001], [
    { value: "diadem", sex: ["female"], ages: ["youth", "adult"], means: ["wealthy"], weight: 3 }, { value: "flower", sex: ["female"], weight: 3 }, { value: "none", sex: ["female"], weight: 3 }]),
];

const F = ["female"] as const, M = ["male"] as const, GROWN = ["youth", "adult", "elder"] as const;
// Busan and Vladivostok fall inside any box that holds Kyushu and Hokkaido.
const JAPAN = [128, 30, 146, 46] as const, NOT_JAPAN: [number, number, number, number][] = [[124, 34.2, 129.6, 43.5], [128, 42.3, 139.5, 46]], MED = [-10, 29, 42, 48] as const;

/** How the hair was done and the beard kept, by period and place, and what
 * the young and the old wore that others did not. */
export const hairdos: readonly GarmentKit[] = [
  { id: "cut-classical", label: "Greece and Rome · hair up in a knot", scope: { years: [-700, 450], bounds: MED },
    hairdress: [{ value: "bun", sex: F, ages: GROWN }] },
  // Roman men shaved until Hadrian wore a beard in 117.
  { id: "shave-rome", label: "Rome · shaved", scope: { years: [-300, 117], bounds: MED }, shave: [{ value: "clean", sex: M }] },
  { id: "shave-hadrian", label: "Rome · the beard after Hadrian", scope: { years: [117, 300], bounds: MED },
    shave: [{ value: "full", weight: 1, sex: M }, { value: "none", weight: 1, sex: M }] },
  // A married woman put her hair up; a girl wore it down or braided.
  { id: "cut-china", label: "China · the married woman's knot", scope: { years: [-1000, 1950], cultures: ["east-asian"], bounds: [73, 18, 124.5, 54] },
    hairdress: [{ value: "bun", sex: F, ages: ["adult", "elder"] }] },
  { id: "cut-korea", label: "Joseon · the married woman's chignon", scope: { years: [1392, 1910], bounds: [124.5, 33, 131, 43.5] },
    hairdress: [{ value: "bun", sex: F, ages: ["adult", "elder"] }] },
  { id: "cut-heian", label: "Heian · hair to the floor", scope: { years: [794, 1185], bounds: JAPAN, except: NOT_JAPAN },
    hairdress: [{ value: "heian", sex: F, ages: GROWN, means: ["wealthy"] }], hairOrnament: [{ value: "none", sex: F, means: ["wealthy"] }] },
  { id: "cut-japan-early", label: "Japan · tied back, and the man's topknot", scope: { years: [300, 1580], bounds: JAPAN, except: NOT_JAPAN },
    hairdress: [{ value: "long", sex: F, ages: GROWN }, { value: "bun", sex: M, ages: GROWN }] },
  // Men shaved their heads or cropped them close; a woman's blunt wig or her own hair cut to match.
  { id: "cut-egypt", label: "Egypt · the shaved head and the wig", scope: { years: [-3100, -332], bounds: [24, 21, 36, 32] },
    hairdress: [{ value: "bob", weight: 3, sex: F, ages: GROWN }, { value: "long", weight: 2, sex: F, ages: GROWN },
      { value: "shaven", weight: 2, sex: M, ages: GROWN }, { value: "none", weight: 3, sex: M }] },
  { id: "cut-shimada", label: "Edo · the shimada", scope: { years: [1650, 1880], bounds: JAPAN, except: NOT_JAPAN },
    hairdress: [{ value: "shimada", sex: F, ages: ["youth", "adult"] }, { value: "bun", sex: F, ages: ["elder"] }] },
  // Fulani women only, among the many peoples of the Sahel.
  { id: "cut-fulani", label: "Sahel · the Fulani crest", scope: { years: [1000, 1950], cultures: ["west-central-african"], bounds: [-17, 9, 16, 17] },
    hairdress: [{ value: "crest", sex: F, share: 0.3 }] },
  // Hair, paint and cloth that mark a people or a short span of years. Each is offered to a share of the wearers it fits.
  { id: "cut-plaits-north-america", label: "North America · two plaits", scope: { years: [-1000, 1900], cultures: ["other-indigenous-american"], bounds: [-170, 25, -52, 72] }, priority: 1,
    hairdress: [{ value: "braids", ages: GROWN, share: 0.6 }] },
  { id: "cut-plaits-andes", label: "Andes · the woman's plaits", scope: { years: [1000, 10001], cultures: ["andean"] }, priority: 1,
    hairdress: [{ value: "braids", sex: F, ages: GROWN, share: 0.75 }] },
  { id: "cut-plaits-tibet", label: "Tibet · plaits", scope: { years: [600, 1960], bounds: [78, 27, 104, 37] }, priority: 1,
    hairdress: [{ value: "braids", sex: F, ages: GROWN, share: 0.7 }, { value: "braids", sex: M, ages: GROWN, share: 0.3 }] },
  { id: "cut-plaits-medieval", label: "Europe · long plaits", scope: { years: [1100, 1290], cultures: ["european"] }, priority: 1,
    hairdress: [{ value: "braids", sex: F, ages: ["youth", "adult"], share: 0.45 }] },
  // Carpini and Rubruck both describe it in the 1240s and 1250s.
  { id: "cut-mongol", label: "Mongols · the shaved crown and looped plaits", scope: { years: [1150, 1450], cultures: ["inner-eurasian"], bounds: [87, 41, 125, 53] }, priority: 1,
    hairdress: [{ value: "braid-loops", sex: M, ages: GROWN, share: 0.75 }] },
  { id: "cut-mongol-empire", label: "The Mongol empire · the shaved crown and looped plaits", scope: { years: [1220, 1370], bounds: [30, 28, 125, 55] }, priority: 1,
    hairdress: [{ value: "braid-loops", sex: M, ages: GROWN, share: 0.18 }] },
  { id: "child-sidelock", label: "Egypt · the child's sidelock", scope: { years: [-3100, -332], bounds: [24, 21, 36, 32] }, priority: 1,
    hairdress: [{ value: "sidelock", ages: ["child"], share: 0.75 }] },
  { id: "cut-flavian", label: "Rome · curls built up over the brow", scope: { years: [69, 125], bounds: MED }, priority: 1,
    hairdress: [{ value: "close-curls", sex: F, ages: GROWN, means: ["wealthy"] }] },
  // Plaits coiled over each ear inside a net or under a veil.
  { id: "cut-templers", label: "Europe · plaits coiled at the temples", scope: { years: [1290, 1400], cultures: ["european"] }, priority: 1,
    hairdress: [{ value: "side-buns", sex: F, ages: ["youth", "adult"], means: ["wealthy"], share: 0.7 }] },
  { id: "cut-china-girl", label: "China · the girl's two knots", scope: { years: [-200, 1912], cultures: ["east-asian"], bounds: [73, 18, 124.5, 54] }, priority: 1,
    hairdress: [{ value: "side-buns", sex: F, ages: ["child", "youth"], share: 0.5 }] },
  // Worn from puberty until marriage.
  { id: "cut-hopi", label: "Hopi · the unmarried girl's whorls", scope: { years: [1000, 1930], bounds: [-111.5, 35.2, -109.5, 36.5] }, priority: 1,
    hairdress: [{ value: "side-buns", sex: F, ages: ["youth"], share: 0.9 }] },
  // The Florentine Codex and the Codex Mendoza draw both.
  { id: "cut-mexica", label: "Central Mexico · the married woman's bound plaits, the man's cut at the nape", scope: { years: [1200, 1600], cultures: ["mesoamerican"], bounds: [-104, 16, -94, 22] }, priority: 1,
    hairdress: [{ value: "horns", sex: F, ages: ["adult", "elder"], share: 0.7 }, { value: "bob", sex: M, ages: GROWN, share: 0.7 }] },
  // Gache, the great plaited wig, until the edict of 1788 against it.
  { id: "cut-gache", label: "Joseon · the plaited wig", scope: { years: [1392, 1788], bounds: [124.5, 33, 131, 43.5] }, priority: 1,
    hairdress: [{ value: "crown-braid", sex: F, ages: ["adult", "elder"], means: ["wealthy"] }] },
  { id: "cut-coronet", label: "Europe · the plait round the head", scope: { years: [1838, 1858], cultures: ["european"] }, priority: 1,
    hairdress: [{ value: "crown-braid", sex: F, ages: ["youth", "adult"], share: 0.3 }] },
  { id: "cut-pompadour", label: "Europe and America · the pompadour", scope: { years: [1892, 1912], cultures: ["european"] }, priority: 1,
    hairdress: [{ value: "pompadour", sex: F, ages: ["youth", "adult"], share: 0.7 }] },
  { id: "cut-rolls", label: "The 1940s · rolls and curls", scope: { years: [1938, 1950], cultures: ["european"] }, priority: 1,
    hairdress: [{ value: "rolls", sex: F, ages: ["youth", "adult"], share: 0.55 }] },
  { id: "cut-medieval-men", label: "Europe · the man's hair to the jaw", scope: { years: [1150, 1480], cultures: ["european"] },
    hairdress: [{ value: "bob", weight: 2, sex: M, ages: GROWN }, { value: "none", weight: 3, sex: M }] },
  // Otjize: butterfat and red ochre over the skin and the plaits.
  { id: "himba-ochre", label: "Kaokoland · red ochre", scope: { years: [1700, 10001], bounds: [11.5, -20, 15, -17] }, priority: 1, village: true,
    makeup: [{ value: "ochre", sex: F, ages: GROWN }], hairdress: [{ value: "locs", sex: F, ages: GROWN }] },
  { id: "maasai-moran", label: "East African herders · the young man's ochred plaits", scope: { years: [1700, 10001], bounds: [34, -5.5, 39.5, 3] }, priority: 1, village: true,
    hairdress: [{ value: "locs", sex: M, ages: ["youth"], share: 0.8 }], hairDye: [{ value: "#8e3f24", sex: M, ages: ["youth"], share: 0.8 }] },
  // White lead and rouge on both sexes at court, and the silk patch.
  { id: "paint-court", label: "Europe · paint and rouge", scope: { years: [1690, 1790], cultures: ["european"] },
    makeup: [{ value: "rouge", sex: F, ages: GROWN, means: ["wealthy"], share: 0.75 }, { value: "rouge", sex: M, ages: ["youth", "adult"], means: ["wealthy"], share: 0.2 }] },
  { id: "paint-rome", label: "Rome · white lead and rouge", scope: { years: [-100, 400], bounds: MED },
    makeup: [{ value: "rouge", sex: F, ages: ["youth", "adult"], means: ["wealthy"], share: 0.5 }] },
  { id: "paint-tang", label: "Tang · powder and rouge", scope: { years: [618, 907], cultures: ["east-asian"], bounds: [73, 18, 124.5, 54] },
    makeup: [{ value: "rouge", sex: F, ages: ["youth", "adult"], means: ["wealthy"], share: 0.7 }] },
  { id: "paint-ceruse", label: "England · the whitened face", scope: { years: [1558, 1610], bounds: [-8, 49.8, 2, 59] },
    makeup: [{ value: "whitened", sex: F, ages: GROWN, means: ["wealthy"], share: 0.5 }] },
  { id: "paint-oshiroi", label: "Japan · the whitened face", scope: { years: [794, 1880], bounds: JAPAN, except: NOT_JAPAN },
    makeup: [{ value: "whitened", sex: F, roles: ["geisha", "courtesan"] }, { value: "whitened", sex: F, ages: GROWN, means: ["wealthy"], share: 0.5 }] },
  { id: "paint-lipstick", label: "Lipstick", scope: { years: [1920, 10001], cultures: ["european"] },
    makeup: [{ value: "lipstick", sex: F, ages: ["youth", "adult"], share: 0.5 }] },
  { id: "paint-thanaka", label: "Burma · thanaka on the cheeks", scope: { years: [1000, 10001], bounds: [92, 15, 101.5, 28] },
    makeup: [{ value: "thanaka", sex: F, share: 0.7 }, { value: "thanaka", sex: M, ages: ["child"], share: 0.5 }] },
  { id: "cut-victorian", label: "Europe · hair up, parted in the middle", scope: { years: [1830, 1915], cultures: ["european"] },
    hairdress: [{ value: "bun", sex: F, ages: ["adult", "elder"] }] },
  { id: "cut-bob", label: "The bob", scope: { years: [1922, 1940], cultures: ["european"] },
    hairdress: [{ value: "bob", weight: 3, sex: F, ages: ["youth", "adult"] }, { value: "none", weight: 2, sex: F }] },
  { id: "cut-beehive", label: "The beehive", scope: { years: [1959, 1968], cultures: ["european"] },
    hairdress: [{ value: "beehive", weight: 1, sex: F, ages: ["youth", "adult"] }, { value: "bob", weight: 1, sex: F }, { value: "none", weight: 3, sex: F }] },
  // Fashionable Europe, 1650 to 1800, span by span. Working women kept their hair under a cap.
  { id: "cut-ringlets", label: "Europe · ringlets at the sides", scope: { years: [1650, 1678], cultures: ["european"] },
    hairdress: [{ value: "ringlets", sex: F, ages: GROWN, means: ["wealthy"] }, { value: "long", sex: M, ages: GROWN, means: ["wealthy"] }] },
  // The king's wig from the 1660s; the lace tower from about 1680 until the court dropped it in 1713.
  { id: "cut-periwig-early", label: "Europe · the full-bottomed wig", scope: { years: [1665, 1678], cultures: ["european"] },
    hairdress: [{ value: "periwig", sex: M, ages: GROWN, means: ["wealthy"] }, { value: "ringlets", sex: F, ages: GROWN, means: ["wealthy"] }] },
  { id: "cut-fontange", label: "Europe · the fontange and the full-bottomed wig", scope: { years: [1678, 1713], cultures: ["european"] },
    hairdress: [{ value: "fontange", sex: F, ages: GROWN, means: ["wealthy"] }, { value: "periwig", sex: M, ages: GROWN, means: ["wealthy"] }] },
  // Wigs were powdered grey and white from the 1690s.
  { id: "cut-periwig-powder", label: "Europe · powder on the wig", scope: { years: [1695, 1715], cultures: ["european"] },
    hairDye: [{ value: "#cfcac0", sex: M, ages: GROWN, means: ["wealthy"], share: 0.5 }] },
  { id: "cut-close-curls", label: "Europe · small curls close to the head", scope: { years: [1713, 1765], cultures: ["european"] },
    hairdress: [{ value: "close-curls", sex: F, ages: GROWN, means: ["wealthy"] }],
    hairDye: [{ value: "#e6e2d8", sex: F, ages: GROWN, means: ["wealthy"], share: 0.5 }] },
  { id: "cut-pouf", label: "The pouf", scope: { years: [1765, 1783], cultures: ["european"] },
    hairdress: [{ value: "pouf", sex: F, ages: ["youth", "adult"], means: ["wealthy"] }, { value: "close-curls", sex: F, ages: ["elder"], means: ["wealthy"] }],
    hairOrnament: [{ value: "ribbon", sex: F, ages: ["youth", "adult"], means: ["wealthy"] }] },
  { id: "cut-hedgehog", label: "Europe · the hedgehog", scope: { years: [1783, 1795], cultures: ["european"] },
    hairdress: [{ value: "hedgehog", sex: F, ages: ["youth", "adult"], means: ["wealthy"] }, { value: "close-curls", sex: F, ages: ["elder"], means: ["wealthy"] }],
    hairDye: [{ value: "#bdb6aa", sex: F, ages: GROWN, means: ["wealthy"], share: 0.5 }] },
  { id: "cut-queue", label: "Europe · the queue and powder", scope: { years: [1713, 1800], cultures: ["european"] },
    hairdress: [{ value: "powdered", weight: 4, sex: M, ages: GROWN, means: ["wealthy"] }, { value: "tied", weight: 3, sex: M, ages: GROWN }] },
  { id: "shave-europe-18c", label: "Europe · shaved", scope: { years: [1665, 1840], cultures: ["european"] }, shave: [{ value: "clean", sex: M }] },
  // From the Crimean War to about 1900.
  { id: "shave-europe-19c", label: "Europe · the full beard", scope: { years: [1855, 1905], cultures: ["european"] },
    shave: [{ value: "full", weight: 2, sex: M, ages: ["adult", "elder"] }, { value: "none", weight: 2, sex: M }] },
  { id: "shave-europe-20c", label: "Europe · shaved", scope: { years: [1920, 1970], cultures: ["european"] },
    shave: [{ value: "clean", weight: 3, sex: M }, { value: "none", weight: 1, sex: M }] },
  { id: "shave-edo", label: "Edo · shaved", scope: { years: [1600, 1872], bounds: JAPAN, except: NOT_JAPAN }, shave: [{ value: "clean", sex: M }] },
  // Boys wore petticoats until breeched at six or so.
  { id: "child-breeching", label: "Europe · boys in skirts", scope: { years: [1550, 1900], cultures: ["european"] }, priority: 1,
    garment: [{ value: "dress", sex: M, under: 6 }] },
  { id: "child-tufts", label: "China and Japan · the child's shaved head", scope: { years: [-500, 1912], cultures: ["east-asian"], bounds: [73, 18, 146, 54], except: [[124.5, 33, 131, 43.5]] },
    hairdress: [{ value: "tufts", ages: ["child"], under: 10, share: 0.7 }] },
  { id: "elder-widow", label: "Europe · the widow's black", scope: { years: [1500, 1960], cultures: ["european"] }, priority: 1,
    dye: [{ value: "soot", sex: F, ages: ["elder"], share: 0.45 }] },
  { id: "elder-widow-south", label: "Southern Europe · the widow's black", scope: { years: [1960, 2000], cultures: ["european"], bounds: [-10, 35, 30, 45] }, priority: 1,
    dye: [{ value: "soot", sex: F, ages: ["elder"], share: 0.45 }] },
  { id: "elder-shawl", label: "Old women's shawls", scope: { years: [1000, 3000], cultures: ["european", "north-african-west-asian", "south-asian", "mesoamerican", "andean"] },
    shawl: [{ value: "plain", weight: 2, sex: F, ages: ["elder"], share: 0.6 }, { value: "fringed", weight: 1, sex: F, ages: ["elder"], share: 0.6 }] },
];
