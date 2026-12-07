/** What is on a household's television, by place and year. The renderer
 * (`render/interiors/tv.ts`) draws a show's `visual`; the engine tells its
 * `line`. Dates are when the kind of programme was commonly on air in the
 * region, to the nearest few years. */

import { AFR, ANZ, ARAB, CARIB, CN, EU, IN, JP, KR, LATAM, MX, SAFR, SEA, UK, USCA, USSR, inRegion, type Box } from "./regions";

export type TvVisual =
  | "news" | "weather" | "football" | "cricket" | "sumo" | "robot" | "song-dance" | "drama" | "gameshow"
  | "cartoon" | "testcard" | "cooking" | "kungfu" | "monkey-king" | "ballet" | "parade" | "western"
  | "pop" | "wrestling" | "moon";

export type TvShow = {
  id: string;
  visual: TvVisual;
  /** What someone in the room sees, in a sentence. */
  line: string;
  years: [number, number];
  /** [minLon, minLat, maxLon, maxLat] boxes; absent means everywhere. */
  where?: Box[];
};
export type TvSite = { lon: number; lat: number; year: number };

export const TV_SHOWS: readonly TvShow[] = [
  { id: "moon-landing", visual: "moon", years: [1969, 1969], line: "A grey, ghosting picture from the Moon: a figure in a suit comes down a ladder." },
  { id: "anime-robot", visual: "robot", years: [1972, 2005], where: [JP], line: "A giant robot cartoon. The robot's eyes flash and it fires a beam." },
  { id: "anime-robot-dubbed", visual: "robot", years: [1978, 1998], where: [EU, LATAM, ARAB, SEA], line: "A Japanese robot cartoon, dubbed. The robot's eyes flash and it fires a beam." },
  { id: "sumo", visual: "sumo", years: [1953, 2100], where: [JP], line: "Sumo: two wrestlers lock together and one is pushed to the edge of the ring." },
  { id: "idol-show", visual: "pop", years: [1971, 1995], where: [JP], line: "A song programme. A singer in a bright costume, coloured lights going round." },
  { id: "film-song", visual: "song-dance", years: [1959, 2100], where: [IN], line: "A film song: a couple dance round a tree on a hillside." },
  { id: "cricket", visual: "cricket", years: [1960, 2100], where: [IN, UK, ANZ, CARIB, SAFR], line: "Cricket. The bowler runs in, the batsman swings, and the fielders walk back." },
  { id: "monkey-king", visual: "monkey-king", years: [1986, 2100], where: [CN], line: "Journey to the West: the Monkey King rides a cloud with his staff." },
  { id: "model-ballet", visual: "ballet", years: [1966, 1978], where: [CN], line: "A revolutionary ballet: dancers in grey uniforms on their toes." },
  { id: "rally", visual: "parade", years: [1958, 1978], where: [CN], line: "A rally: rows of people and red flags." },
  { id: "kungfu-film", visual: "kungfu", years: [1970, 2100], where: [CN, SEA], line: "A kung fu film. Two fighters circle in a courtyard and one kicks." },
  { id: "costume-drama", visual: "drama", years: [1990, 2100], where: [CN, KR, SEA], line: "A serial drama. Two people talk, and the camera closes in on one face." },
  { id: "telenovela", visual: "drama", years: [1958, 2100], where: [LATAM], line: "A telenovela. Someone has come back who was meant to be gone for good." },
  { id: "lucha", visual: "wrestling", years: [1952, 2100], where: [MX], line: "Wrestling: two masked wrestlers grapple against the ropes." },
  { id: "puroresu", visual: "wrestling", years: [1954, 1990], where: [JP], line: "Professional wrestling: two wrestlers grapple against the ropes." },
  { id: "wrestling", visual: "wrestling", years: [1984, 2005], where: [USCA], line: "Wrestling: two wrestlers grapple against the ropes while the crowd shouts." },
  { id: "serial-cairo", visual: "drama", years: [1962, 2100], where: [ARAB], line: "A serial drama from Cairo. Two people argue in a sitting room." },
  { id: "home-video-drama", visual: "drama", years: [1995, 2100], where: [AFR], line: "A home-video drama. Two people argue in a sitting room." },
  { id: "ballet", visual: "ballet", years: [1955, 1991], where: [USSR], line: "A ballet from the state theatre: one dancer turning in a spotlight." },
  { id: "parade", visual: "parade", years: [1950, 1991], where: [USSR], line: "A parade: rows of marchers and red flags crossing a square." },
  { id: "western", visual: "western", years: [1955, 1978], where: [USCA, EU, LATAM, ANZ], line: "A western. A rider crosses the desert under a mesa." },
  { id: "soap", visual: "drama", years: [1955, 2100], where: [USCA, EU, ANZ], line: "A soap opera. Two people talk, and the camera closes in on one face." },
  { id: "football", visual: "football", years: [1958, 2100], where: [EU, LATAM, AFR, ARAB, USSR, CN, KR, JP, SEA], line: "A football match, the ball going from one end to the other." },
  { id: "music-video", visual: "pop", years: [1981, 2012], line: "A music video: a singer under flashing coloured lights." },
  { id: "news", visual: "news", years: [1950, 2100], line: "The news. A newsreader at a desk, then the headlines." },
  { id: "weather", visual: "weather", years: [1955, 2100], line: "The weather forecast: a map with a sun and a cloud moving over it." },
  { id: "gameshow", visual: "gameshow", years: [1956, 2100], line: "A game show. A wheel spins and the lights round the set flash." },
  { id: "cartoon", visual: "cartoon", years: [1955, 2100], line: "A cartoon: a cat chases a mouse from one side of the screen to the other." },
  { id: "cooking", visual: "cooking", years: [1963, 2100], where: [USCA, EU, ANZ, JP], line: "A cooking programme. A cook in a white hat shakes a pan over a flame." },
  { id: "cooking-contest", visual: "cooking", years: [2000, 2100], line: "A cooking contest. A cook shakes a pan over a flame while a clock runs." },
];
const TEST_CARD: TvShow = { id: "test-card", visual: "testcard", years: [1950, 1994], line: "The test card and a steady tone. Nothing is on yet." };

const inside = (s: TvSite, boxes?: Box[]) => !boxes || inRegion(s, boxes);

/** The programmes a set there and then can show: the region's own first. */
export function tvSchedule(site: TvSite): TvShow[] {
  const on = TV_SHOWS.filter((s) => site.year >= s.years[0] && site.year <= s.years[1] && inside(site, s.where));
  return [...on.filter((s) => s.where || s.visual === "moon"), ...on.filter((s) => !s.where && s.visual !== "moon")];
}

/** What a set on `channel` shows at `hour` of the day; the half hour moves it on. */
export function tvShowAt(site: TvSite, hour: number, channel = 0): TvShow {
  if (site.year <= TEST_CARD.years[1] && hour >= 1 && hour < 5.5) return TEST_CARD;
  const list = tvSchedule(site);
  return list.length ? list[(((channel + Math.floor(hour * 2)) % list.length) + list.length) % list.length] : TEST_CARD;
}

/** Colour broadcasting reached most homes at different dates by region. */
export function tvInColour(site: TvSite): boolean {
  const from = inside(site, [USCA]) ? 1966 : inside(site, [JP]) ? 1968 : inside(site, [EU, ANZ]) ? 1972 : inside(site, [LATAM]) ? 1975 : inside(site, [USSR]) ? 1977 : 1982;
  return site.year >= from;
}
