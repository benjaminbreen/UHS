import { AFR, ANZ, ARAB, BALKANS, CN, EU, IN, JP, KR, LATAM, PERSIA, SEA, USCA, USSR, inRegion, type Box } from "./regions";

/** What a household after 1945 pins or hangs on its walls, by place and year.
 * The pictures are drawn in `render/interiors/posters.ts` under the same ids. */
export type WallArt = { id: string; name: string; years: [number, number]; where?: Box[] };

export const WALL_ART: readonly WallArt[] = [
  // Historical & regional wall art (pre-1946 + enduring traditions)
  { id: "ukiyoe", name: "A woodblock print of waves and Mount Fuji", years: [1650, 2100], where: [JP] },
  { id: "shanshui", name: "An ink-wash mountain and pine scroll", years: [900, 2100], where: [CN, KR] },
  { id: "tughra", name: "A gilded calligraphic plaque", years: [1450, 1950], where: [ARAB, PERSIA, BALKANS] },
  { id: "miniature", name: "A gilded Persian garden miniature", years: [1300, 1945], where: [PERSIA, IN] },
  { id: "seascape", name: "A framed oil seascape of sailing ships", years: [1600, 1945], where: [EU, USCA, ANZ] },
  { id: "veduta", name: "A painted canal and dome veduta", years: [1500, 1945], where: [EU] },
  { id: "botanical", name: "A hand-tinted botanical print", years: [1750, 1955], where: [EU, USCA, ANZ] },
  { id: "lubok", name: "A painted folk woodcut print", years: [1650, 1935], where: [USSR] },
  { id: "retablo", name: "A painted devotional tin retablo", years: [1580, 1950], where: [LATAM] },
  { id: "azulejo-plaque", name: "A framed blue-and-white tile plaque", years: [1550, 1960], where: [EU, LATAM] },
  { id: "kente", name: "A woven ceremonial strip cloth", years: [1400, 2100], where: [AFR] },
  { id: "fu", name: "A red paper diamond with the character for good fortune", years: [1950, 2100], where: [CN] },
  { id: "mao", name: "A portrait of Chairman Mao", years: [1950, 1980], where: [CN] },
  { id: "bollywood", name: "A hand-painted film poster", years: [1955, 2005], where: [IN] },
  { id: "deity", name: "A calendar with a picture of Krishna", years: [1950, 2100], where: [IN] },
  { id: "idol", name: "A pop singer's poster", years: [1972, 1995], where: [JP] },
  { id: "idol", name: "A pop singer's poster", years: [1995, 2100], where: [KR, CN, SEA] },
  { id: "robot", name: "A giant robot cartoon poster", years: [1975, 2100], where: [JP] },
  { id: "robot", name: "A giant robot cartoon poster", years: [1985, 2100], where: [EU, LATAM, ARAB, USCA] },
  { id: "band", name: "A rock band's poster", years: [1965, 2005], where: [USCA, EU, ANZ, LATAM] },
  { id: "psychedelic", name: "A concert poster in swirling colours", years: [1967, 1976], where: [USCA, EU, ANZ] },
  { id: "pennant", name: "A team pennant", years: [1950, 2100], where: [USCA, EU, LATAM, AFR, ARAB] },
  { id: "guadalupe", name: "A print of the Virgin of Guadalupe", years: [1950, 2100], where: [LATAM] },
  { id: "icon", name: "An icon", years: [1000, 2100], where: [USSR, BALKANS] },
  { id: "kitten", name: "A poster of a kitten hanging from a branch", years: [1972, 1998], where: [USCA, EU, ANZ] },
  { id: "starlet", name: "A film star's poster", years: [1946, 1966], where: [USCA, EU, LATAM] },
  { id: "carpet", name: "A carpet hung on the wall", years: [1650, 2100], where: [USSR, PERSIA] },
  { id: "wax", name: "A length of wax-print cloth", years: [1960, 2100], where: [AFR] },
  { id: "kaaba", name: "A print of the Kaaba", years: [1850, 2100], where: [ARAB, PERSIA] },
  { id: "space", name: "A rocket poster", years: [1958, 1975] },
  { id: "scifi", name: "A space film poster", years: [1977, 2005] },
  { id: "calendar", name: "A wall calendar", years: [1946, 2100] },
  { id: "worldmap", name: "A map of the world", years: [1946, 2100] },
  { id: "photos", name: "Family photographs", years: [1946, 2100] },
];

/** What stands on the kitchen worktop beside the sink. */
export const counterTopFor = (site: { lon: number; lat: number; year: number }) => (site.year >= 1960 && inRegion(site, [CN, JP, KR, SEA]) ? "rice-cooker" : "kettle");

/** The pictures a house there and then might have: the region's own listed twice, so they turn up more. */
export function wallArtFor(site: { lon: number; lat: number; year: number }): string[] {
  const on = WALL_ART.filter((a) => site.year >= a.years[0] && site.year <= a.years[1] && (!a.where || inRegion(site, a.where)));
  const local = on.filter((a) => a.where).map((a) => a.id);
  return [...local, ...local, ...on.filter((a) => !a.where).map((a) => a.id)];
}
