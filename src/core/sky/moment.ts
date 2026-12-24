import type { WorldSetting } from "../../content/geography/types";
import starData from "../../content/sky/stars.generated.json";
import { calendarOf } from "../agenda";
import type { Weather } from "../weather";
import { altitude, apply, calendarDate, heavens, julianDay, unit, type Heavens, type Matrix, type Vec } from "./ephemeris";
import { COMETS, GUESTS, SHOWERS, STORMS } from "./events";

const DAY = 86400, YEAR = 365.25;
export type Star = { key: string; ra: number; dec: number; mag: number; tint: number; pmRa: number; pmDec: number };
/** The naked-eye stars, brightest first. */
export const STARS: readonly Star[] = (starData.stars as [number, number, number, number, number, number, string][])
  .map(([ra, dec, mag, bv, pmRa, pmDec, key]) => ({ key, ra: ra / 1e4, dec: dec / 1e4, mag: mag / 100, tint: bv / 100, pmRa: pmRa / 3.6e6, pmDec: pmDec / 3.6e6 }));
const byKey = new Map(STARS.filter((s) => s.key).map((s) => [s.key, s]));
/** A star by its catalogue letter, "Alp Ori". A letter shared by a close pair finds the brighter. */
export const starNamed = (key: string): Star | undefined => {
  const exact = byKey.get(key);
  if (exact) return exact;
  const [letter, con] = key.split(" ");
  return ["1", "2", "3"].map((n) => byKey.get(`${letter}${n} ${con}`)).filter((s) => !!s).sort((a, b) => a.mag - b.mag)[0];
};
const RAD = Math.PI / 180;
export const direction = (ra: number, dec: number): Vec => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
/** Where a star stood in some year, by its own slow motion, in J2000 axes. */
export function starAt(s: Star, year: number): Vec {
  const t = Math.max(-100000, Math.min(100000, year - 2000)), c = Math.cos(s.dec * RAD), v = direction(s.ra, s.dec), a = s.pmRa * t * RAD, d = s.pmDec * t * RAD;
  const east: Vec = [-Math.sin(s.ra * RAD), Math.cos(s.ra * RAD), 0], north: Vec = [-Math.sin(s.dec * RAD) * Math.cos(s.ra * RAD), -Math.sin(s.dec * RAD) * Math.sin(s.ra * RAD), c];
  return unit([v[0] + east[0] * a + north[0] * d, v[1] + east[1] * a + north[1] * d, v[2] + north[2] * d]);
}

const CONSTELLATION = /^(?:UMa|UMi|Dra|Cep|Cas|Boo|CrB|Her|Lyr|Cyg|Aql|Sge|Peg|And|Per|Aur|Tri|Ari|Gem|Cnc|Leo|Vir|Lib|Sco|Sgr|Cap|Aqr|Psc|Cet|Ori|Eri|Lep|CMa|CMi|Car|Vel|Pup|Hya|Crt|Crv|Cen|Lup|Ara|CrA|PsA|Oph|Ser|Cru|Gru|Pav|Phe|Tuc|TrA|Hyi|Col|Equ)$/;
/** A point of a figure's outline: a star, or a place in the Milky Way. */
export type Joint = { star?: Star; at?: Vec };
/** Reads a figure's outline (see `Figure.lines`). Tau and Del are Greek letters except as the very first word. */
export function outline(lines: string): Joint[][] {
  let con = "";
  return lines.split(";").map((chain, n) => {
    const words = chain.trim().split(/\s+/);
    if (CONSTELLATION.test(words[0]) || (n === 0 && (words[0] === "Tau" || words[0] === "Del"))) con = words.shift()!;
    return words.map((w) => {
      if (w.startsWith("@")) { const [l, b] = w.slice(1).split(",").map(Number); return { at: fromGalactic(l, b) }; }
      const [letter, other] = w.split("."), star = starNamed(`${letter} ${other ?? con}`);
      if (!star) throw Error(`No star ${letter} ${other ?? con}`);
      return { star };
    });
  });
}
// The Milky Way's own axes in J2000: towards its centre, along its turning, and its north pole.
const POLE = direction(192.85948, 27.12825), CENTRE = direction(266.40499, -28.93617);
export const GALAXY: Matrix = [CENTRE, [POLE[1] * CENTRE[2] - POLE[2] * CENTRE[1], POLE[2] * CENTRE[0] - POLE[0] * CENTRE[2], POLE[0] * CENTRE[1] - POLE[1] * CENTRE[0]], POLE];
function fromGalactic(l: number, b: number): Vec {
  const v = direction(l, b);
  return [0, 1, 2].map((k) => GALAXY[0][k] * v[0] + GALAXY[1][k] * v[1] + GALAXY[2][k] * v[2]) as unknown as Vec;
}

// Britain and its colonies kept the old calendar until 1752 and Russia until 1918; most of Europe changed in 1582 or soon after.
const LATE: readonly (readonly [number, number, number, number, number])[] = [[-11, 49.8, 2, 61, 17520914], [-83, 24, -52, 52, 17520914], [27, 41, 180, 78, 19180214]];
const calendarHere = (s: WorldSetting, year: number, month: number, day: number) => {
  const changed = LATE.find(([w, so, e, n]) => s.lon >= w && s.lat >= so && s.lon <= e && s.lat <= n)?.[4] ?? 15821015;
  return year * 10000 + month * 100 + day >= changed ? "gregorian" : "julian";
};
/** The Julian day, at midnight, that game day 0 stands for. */
function dayZero(s: WorldSetting) {
  if (s.date) return julianDay(s.year, s.date.month, s.date.day, calendarHere(s, s.year, s.date.month, s.date.day));
  const from = calendarOf(s, 0).from;
  // A season that runs over New Year is the one that opens the year asked for.
  return julianDay(s.year, 1, 1, "gregorian") + Math.floor(from > 340 ? from - YEAR : from) - 1;
}

const nights = new WeakMap<WorldSetting, Map<string, number>>();
/** The real night a game evening stands for. A game day covers three or four real ones, and the night with something to see is the one that counts. */
function nightOf(s: WorldSetting, day: number) {
  const known = nights.get(s) ?? new Map<string, number>(), key = `${s.year}:${day}`;
  nights.set(s, known);
  const had = known.get(key);
  if (had !== undefined) return had;
  const span = calendarOf(s, 0).span, first = Math.floor(dayZero(s) + day * span) + 0.5, after = Math.floor(dayZero(s) + (day + 1) * span) + 0.5;
  let best = first, most = 0;
  for (let night = first; night < after && !(s.date && day === 0); night++) {
    let worth = STORMS.some((x) => x.jd === night) ? 1 : 0;
    for (let hour = 18; hour <= 30; hour++) {
      const h = heavens(night + hour / 24 - s.lon / 360, s.lat, s.lon);
      if (altitude(h.moon.at) > 5 && altitude(h.sun) < -6) worth = Math.max(worth, Math.min(1, h.moon.eclipse));
    }
    if (worth > most + 0.1) { most = worth; best = night; }
  }
  known.set(key, best);
  return best;
}

export type Moment = Heavens & {
  /** The date of the evening this night began, in the calendar people here kept. */
  date: { year: number; month: number; day: number };
  hour: number;
  comet?: Heavens["comet"] & { name: string; note: string };
  guest?: { at: Vec; magnitude: number; note: string };
  /** Shooting stars an hour under a clear dark sky, and where they seem to come from. */
  meteors: { rate: number; from?: Vec; name?: string };
};
/** The heavens above this place at a time on the game clock. */
export function skyAt(s: WorldSetting, clock: number, omen?: "east" | "west"): Moment {
  // A night keeps its date past midnight: the sky changes over at noon.
  const evening = Math.floor((clock - DAY / 2) / DAY), midnight = nightOf(s, evening), past = (clock - evening * DAY) / DAY;
  const jd = midnight + past - s.lon / 360, comet = COMETS.find((c) => Math.abs(jd - c.perihelion) < 300);
  const h = heavens(jd, s.lat, s.lon, comet), g = GUESTS.find((x) => jd >= x.from && jd < x.from + x.days);
  const date = calendarDate(midnight), dayOfYear = midnight - julianDay(date.year, 1, 1, "gregorian") + 1;
  const local = calendarHere(s, date.year, date.month, date.day);
  const storm = STORMS.find((x) => Math.abs(x.jd - midnight) < 0.9), shower = SHOWERS.find((x) => date.year > 0 && !("since" in x && date.year < x.since) && Math.abs(dayOfYear - x.on) <= x.width);
  const seen = h.comet && comet && h.comet.magnitude < 5 ? { ...h.comet, name: comet.name, note: comet.note } : undefined;
  return {
    ...h, comet: seen ?? (omen && rumoured(h, omen)), hour: (past * 24) % 24,
    date: local === "julian" && midnight >= 2299160.5 ? julianDate(midnight) : date,
    ...(g && { guest: { at: apply(h.stars, direction(g.ra, g.dec)), magnitude: g.peak + (6 - g.peak) * ((jd - g.from) / g.days) ** 0.6, note: g.note } }),
    meteors: storm ? { rate: storm.rate, from: apply(h.stars, direction(storm.ra, storm.dec)), name: "Leonids" } : shower ? { rate: shower.rate, from: apply(h.stars, direction(shower.ra, shower.dec)), name: shower.name } : { rate: 8 },
  };
}
/** The comet of a town's own story, in years when the record has none: near the Sun, before dawn or after dusk. */
function rumoured(h: Heavens, side: "east" | "west"): NonNullable<Moment["comet"]> {
  const [n, e, u] = h.stars, sun: Vec = [0, 1, 2].map((k) => n[k] * h.sun[0] + e[k] * h.sun[1] + u[k] * h.sun[2]) as unknown as Vec;
  const at = (turn: number, lift: number) => {
    const ra = Math.atan2(sun[1], sun[0]) / RAD + (side === "east" ? -turn : turn);
    return apply(h.stars, direction(ra, Math.asin(sun[2]) / RAD + lift));
  };
  return { at: at(42, 14), tail: at(56, 24), magnitude: 1, au: 0.6, name: "The long-haired star", note: "The one everyone is talking about." };
}
/** The old-style date of a day after the reform. */
function julianDate(jd: number) {
  const { year, month, day } = calendarDate(jd - (julianDay(calendarDate(jd).year, 3, 1, "julian") - julianDay(calendarDate(jd).year, 3, 1, "gregorian")));
  return { year, month, day };
}

export type SkyCover = "clear" | "patchy" | "covered";
export const coverOf = (w: Pick<Weather, "condition">): SkyCover => (w.condition === "clear" ? "clear" : w.condition === "light-clouds" ? "patchy" : "covered");
/** Whether stars are out: the sky's own darkness, or the game's night, whichever comes first. */
export const starsOut = (m: Heavens, night: boolean) => night || altitude(m.sun) < -6;

/** The faintest star to be seen: dusk, moonlight and street lamps each drown the dim ones. */
export function faintest(m: Heavens, s: WorldSetting) {
  const sun = altitude(m.sun), up = Math.max(0, Math.sin(altitude(m.moon.at) * RAD));
  const dusk = sun > 0 ? -3 : sun > -6 ? -3 + (-sun / 6) * 4 : sun > -16 ? 1 + ((-sun - 6) / 10) * 4.8 : 5.8;
  const moonlight = 2 * m.moon.lit ** 2 * Math.sqrt(up) * (1 - Math.min(1, m.moon.eclipse));
  const people = s.population ?? (s.settlement === "city" || s.settlement === "port" ? 60000 : 2000);
  const lamps = s.year < 1880 ? 0 : Math.min(1, (s.year - 1880) / 80) * Math.max(0, Math.min(3, (Math.log10(Math.max(1, people)) - 3) * 1));
  return Math.min(dusk, 5.8 - moonlight - lamps);
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Before written calendars reach, a day of the month would mean nothing. */
export const nightLabel = (d: Moment["date"], season: string) => {
  const year = d.year > 999 ? `${d.year}` : d.year > 0 ? `${d.year} CE` : `${1 - d.year} BCE`;
  return d.year < -800 ? `${season[0].toUpperCase()}${season.slice(1)}, ${year}` : `${d.day} ${MONTHS[d.month - 1]} ${year}`;
};
export const phaseName = (age: number) => {
  const names = ["New Moon", "Waxing crescent", "First quarter", "Waxing Moon", "Full Moon", "Waning Moon", "Last quarter", "Waning crescent"];
  const edges = [12, 80, 100, 168, 192, 260, 280, 348];
  const i = edges.findIndex((e) => age < e);
  return names[i < 0 ? 0 : i];
};
const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
export const compass = (az: number) => POINTS[Math.round(az / 45) % 8];
