import type { CometOrbit } from "./ephemeris";
import { julianDay } from "./ephemeris";

// Halley's returns, by the day it rounded the Sun (Yeomans & Kiang 1981). Its orbit turns slowly between them.
const HALLEY: readonly (readonly [number, number, number])[] = [
  [-239, 5, 25.1], [-163, 11, 12.6], [-86, 8, 6.5], [-11, 10, 10.8], [66, 1, 26], [141, 3, 22.4], [218, 5, 17.7], [295, 4, 20.4], [374, 2, 16.3], [451, 6, 28.2],
  [530, 9, 27.1], [607, 3, 15.5], [684, 10, 2.8], [760, 5, 20.7], [837, 2, 28.3], [912, 7, 18.7], [989, 9, 5.7], [1066, 3, 20.9], [1145, 4, 18.6], [1222, 9, 28.8],
  [1301, 10, 25.6], [1378, 11, 10.7], [1456, 6, 9.6], [1531, 8, 26.2], [1607, 10, 27.5], [1682, 9, 15.3], [1759, 3, 13.1], [1835, 11, 16.4], [1910, 4, 20.2], [1986, 2, 9.5],
];
export const HALLEY_YEARS = HALLEY.map(([y]) => y);
export type NamedComet = CometOrbit & { name: string; note: string };
const halley = ([year, month, day]: readonly [number, number, number]): NamedComet => {
  const t = (year + 239) / 2225;
  return {
    name: "Halley's comet", note: `It comes back about every seventy-six years. ${year < 1705 ? "Nobody here knows that yet." : "Edmond Halley was the first to say so."}`,
    q: 0.586, e: 0.9673, i: 163.5 - 1.26 * t, w: 86.8 + 25 * t, node: 28.8 + 29.6 * t, perihelion: julianDay(year, month, 0) + day, bright: 4.0, fade: 10,
  };
};
const great = (name: string, note: string, date: [number, number, number], q: number, e: number, i: number, w: number, node: number, bright: number, fade = 10): NamedComet =>
  ({ name, note, q, e, i, w, node, perihelion: julianDay(date[0], date[1], 0) + date[2], bright, fade });
export const COMETS: readonly NamedComet[] = [
  ...HALLEY.map(halley),
  great("Great comet of 1577", "Tycho Brahe found it had no measurable shift against the stars, so it was beyond the Moon.", [1577, 10, 27.4], 0.1775, 1, 104.9, 255.7, 31.2, -1.8),
  great("Great comet of 1680", "The first comet found with a telescope. Newton used it to show that comets obey gravity.", [1680, 12, 18.5], 0.0062, 0.99999, 60.7, 350.6, 276.6, 4),
  great("Great comet of 1811", "Seen without a telescope for nine months. In Russia it was taken as a sign of Napoleon's invasion.", [1811, 9, 12.8], 1.035, 0.995, 106.9, 65.4, 143, 0),
  great("Donati's comet", "The most painted of all comets, and the first ever photographed.", [1858, 9, 30.5], 0.5785, 0.9963, 117, 129.1, 167.3, 3.3),
  great("Great comet of 1861", "The Earth passed through its tail at the end of June.", [1861, 6, 12], 0.8224, 0.985, 85.4, 330.1, 280.9, 3.9),
  great("Great comet of 1882", "Bright enough to see beside the Sun in daytime.", [1882, 9, 17.7], 0.00775, 0.9999, 142, 69.6, 347.7, 0.8),
  great("Hale-Bopp", "Easy to see for eighteen months, longer than any other comet on record.", [1997, 4, 1.1], 0.914, 0.995, 89.4, 130.6, 282.5, -0.8, 7),
  great("Comet NEOWISE", "Found by a space telescope that March.", [2020, 7, 3.7], 0.2947, 0.9992, 128.9, 37.3, 61, 6.5),
];

/** Stars that were not there before: first night, days it stayed visible, brightest magnitude, J2000 place in degrees. */
export type GuestStar = { from: number; days: number; peak: number; ra: number; dec: number; note: string };
const guest = (y: number, m: number, d: number, days: number, peak: number, ra: number, dec: number, note: string): GuestStar => ({ from: julianDay(y, m, d), days, peak, ra, dec, note });
export const GUESTS: readonly GuestStar[] = [
  guest(185, 12, 7, 240, -2, 220.7, -62.5, "Chinese astronomers saw it 'the size of half a mat', showing five colours. It is the oldest exploding star on record."),
  guest(1006, 4, 30, 900, -7.5, 225.7, -41.9, "The brightest star anyone has written down. In Cairo it lit the horizon, and in St Gallen a monk noted that it dazzled the eyes."),
  guest(1054, 7, 4, 650, -5.5, 83.6, 22, "Seen by day for twenty-three days in China. What is left of it is the Crab Nebula."),
  guest(1181, 8, 6, 185, 0, 13.3, 67.5, "Watched for half a year in China and Japan."),
  guest(1572, 11, 6, 485, -4, 6.3, 64.1, "Tycho Brahe did not trust his eyes and asked passing servants whether they saw it too."),
  guest(1604, 10, 9, 365, -2.5, 262.7, -21.5, "The last exploding star seen by eye in our own galaxy. Kepler wrote a book about it."),
  guest(1987, 2, 24, 270, 2.9, 83.9, -69.3, "The first of its kind visible to the naked eye since 1604, in the Large Magellanic Cloud."),
];

/** Yearly showers, by day of the year at peak, days either side, streaks an hour, and radiant; storms are single nights. */
export const SHOWERS = [
  { name: "Lyrids", on: 112, width: 2, rate: 18, ra: 272, dec: 34 }, { name: "Perseids", on: 224, width: 5, rate: 90, ra: 48, dec: 58 },
  { name: "Orionids", on: 294, width: 4, rate: 20, ra: 95, dec: 16 }, { name: "Leonids", on: 321, width: 2, rate: 15, ra: 153, dec: 22 }, { name: "Geminids", on: 348, width: 3, rate: 110, ra: 112, dec: 33, since: 1862 },
] as const;
export const STORMS = [[902, 10, 13], [1366, 10, 22], [1533, 10, 25], [1799, 11, 12], [1833, 11, 13], [1866, 11, 14], [1966, 11, 17]].map(([y, m, d]) => ({ year: y, jd: julianDay(y, m, d), rate: 4000, ra: 153, dec: 22 }));
