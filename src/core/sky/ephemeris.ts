// Where the Sun, Moon, planets and stars stood at any date. Positions are good to a few arc minutes in recorded
// history, far finer than the view draws. Sources: Meeus, Astronomical Algorithms (Sun, Moon, Jupiter's moons,
// Saturn's rings); Standish's Keplerian elements for 3000 BC to AD 3000 (planets); Vondrák, Capitaine & Wallace 2011
// (precession over long spans); Espenak & Meeus (the Earth's slowing).

export type Vec = readonly [number, number, number];
export type Matrix = readonly [Vec, Vec, Vec];
export type Planet = "mercury" | "venus" | "mars" | "jupiter" | "saturn";
export const PLANETS: readonly Planet[] = ["mercury", "venus", "mars", "jupiter", "saturn"];

const RAD = Math.PI / 180, ARCSEC = RAD / 3600, J2000 = 2451545;
const sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD);
const mod = (x: number, n: number) => ((x % n) + n) % n;
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const apply = (m: Matrix, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
/** The angle between two directions, in degrees. */
export const apart = (a: Vec, b: Vec) => Math.atan2(len(cross(a, b)), dot(a, b)) / RAD;
const polar = (lon: number, lat: number, r = 1): Vec => [r * cos(lat) * cos(lon), r * cos(lat) * sin(lon), r * sin(lat)];

/** Julian day at 0h of a date. Astronomical years. The calendar changes in October 1582 unless told which to use. */
export function julianDay(year: number, month: number, day: number, calendar?: "julian" | "gregorian") {
  const gregorian = calendar ? calendar === "gregorian" : year * 10000 + month * 100 + day >= 15821015;
  const y = month > 2 ? year : year - 1, m = month > 2 ? month : month + 12;
  const b = gregorian ? 2 - Math.floor(y / 100) + Math.floor(y / 400) : 0;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

/** The year, month and day of a Julian day, in the calendar of its time. */
export function calendarDate(jd: number) {
  const z = Math.floor(jd + 0.5), alpha = Math.floor((z - 1867216.25) / 36524.25);
  const a = z < 2299161 ? z : z + 1 + alpha - Math.floor(alpha / 4);
  const b = a + 1524, c = Math.floor((b - 122.1) / 365.25), d = Math.floor(365.25 * c), e = Math.floor((b - d) / 30.6001);
  const month = e < 14 ? e - 1 : e - 13;
  return { year: month > 2 ? c - 4716 : c - 4715, month, day: b - d - Math.floor(30.6001 * e) };
}

/** Seconds the Earth's turning has fallen behind uniform time. */
export function deltaT(year: number) {
  const y = Math.max(-3000, Math.min(3000, year));
  const poly = (t: number, ...k: number[]) => k.reduceRight((s, c) => s * t + c, 0);
  if (y < -500 || y >= 2150) return -20 + 32 * ((y - 1820) / 100) ** 2;
  if (y < 500) return poly(y / 100, 10583.6, -1014.41, 33.78311, -5.952053, -0.1798452, 0.022174192, 0.0090316521);
  if (y < 1600) return poly((y - 1000) / 100, 1574.2, -556.01, 71.23472, 0.319781, -0.8503463, -0.005050998, 0.0083572073);
  if (y < 1700) return poly(y - 1600, 120, -0.9808, -0.01532, 1 / 7129);
  if (y < 1800) return poly(y - 1700, 8.83, 0.1603, -0.0059285, 0.00013336, -1 / 1174000);
  if (y < 1860) return poly(y - 1800, 13.72, -0.332447, 0.0068612, 0.0041116, -0.00037436, 0.0000121272, -0.0000001699, 0.000000000875);
  if (y < 1900) return poly(y - 1860, 7.62, 0.5737, -0.251754, 0.01680668, -0.0004473624, 1 / 233174);
  if (y < 1920) return poly(y - 1900, -2.79, 1.494119, -0.0598939, 0.0061966, -0.000197);
  if (y < 1941) return poly(y - 1920, 21.2, 0.84493, -0.0761, 0.0020936);
  if (y < 1961) return poly(y - 1950, 29.07, 0.407, -1 / 233, 1 / 2547);
  if (y < 1986) return poly(y - 1975, 45.45, 1.067, -1 / 260, -1 / 718);
  if (y < 2005) return poly(y - 2000, 63.86, 0.3345, -0.060374, 0.0017275, 0.000651814, 0.00002373599);
  if (y < 2050) return poly(y - 2000, 62.92, 0.32217, 0.005589);
  return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
}

// Precession: the pole of the equator and the pole of the ecliptic, good for 200,000 years either way.
const ECL_POLY = [[5851.607687, -0.1189, -0.00028913, 0.000000101], [-1600.8863, 1.1689818, -0.0000002, -0.000000437]];
const ECL_WAVES = [
  [708.15, -5486.751211, -684.66156, 667.66673, -5523.863691], [2309, -17.127623, 2446.28388, -2354.886252, -549.74745],
  [1620, -617.517403, 399.671049, -428.152441, -310.998056], [492.2, 413.44294, -356.652376, 376.202861, 421.535876],
  [1183, 78.614193, -186.387003, 184.778874, -36.776172], [622, -180.732815, -316.80007, 335.321713, -145.278396],
  [882, -87.676083, 198.296701, -185.138669, -34.74445], [547, 46.140315, 101.135679, -120.97283, 22.885731],
];
const EQU_POLY = [[5453.282155, 0.4252841, -0.00037173, -0.000000152], [-73750.93035, -0.7675452, -0.00018725, 0.000000231]];
const EQU_WAVES = [
  [256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698],
  [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038], [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396],
  [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643],
  [396.1, 44.769698, 153.16722, 131.600209, -1393.124055], [288.9, -512.313065, -950.865637, -445.040117, 368.526116],
  [231.1, -819.415595, 499.754645, 584.522874, 749.045012], [1610, -538.071099, -145.18821, -89.756563, 444.704518],
  [620, -189.793622, 558.116553, 524.42963, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
  [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655],
];
const EPS0 = 84381.406 * ARCSEC;
function polePair(t: number, polynomial: number[][], waves: number[][]) {
  let x = 0, y = 0;
  for (const [period, xc, yc, xs, ys] of waves) {
    const a = (2 * Math.PI * t) / period, c = Math.cos(a), s = Math.sin(a);
    x += c * xc + s * xs;
    y += c * yc + s * ys;
  }
  for (let i = 0, w = 1; i < 4; i++, w *= t) { x += polynomial[0][i] * w; y += polynomial[1][i] * w; }
  return [x * ARCSEC, y * ARCSEC];
}
/** Turns a J2000 equatorial direction into the equator and equinox of the date. */
export function precession(year: number): Matrix {
  const t = (Math.max(-198000, Math.min(202000, year)) - 2000) / 100;
  const [p, q] = polePair(t, ECL_POLY, ECL_WAVES), z = Math.sqrt(Math.max(1 - p * p - q * q, 0));
  const ecliptic: Vec = [p, -q * Math.cos(EPS0) - z * Math.sin(EPS0), -q * Math.sin(EPS0) + z * Math.cos(EPS0)];
  const [x, y] = polePair(t, EQU_POLY, EQU_WAVES), pole: Vec = [x, y, Math.sqrt(Math.max(1 - x * x - y * y, 0))];
  const equinox = unit(cross(pole, ecliptic));
  return [equinox, cross(pole, equinox), pole];
}
const transpose = (m: Matrix): Matrix => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];

/** The Earth's tilt at a date, from the same poles as the precession. */
function obliquity(year: number) {
  const t = (Math.max(-198000, Math.min(202000, year)) - 2000) / 100;
  const [p, q] = polePair(t, ECL_POLY, ECL_WAVES), z = Math.sqrt(1 - p * p - q * q);
  const [x, y] = polePair(t, EQU_POLY, EQU_WAVES);
  return apart([p, -q * Math.cos(EPS0) - z * Math.sin(EPS0), -q * Math.sin(EPS0) + z * Math.cos(EPS0)], [x, y, Math.sqrt(1 - x * x - y * y)]);
}
const toEquator = (v: Vec, tilt: number): Vec => [v[0], v[1] * cos(tilt) - v[2] * sin(tilt), v[1] * sin(tilt) + v[2] * cos(tilt)];

function sunAt(T: number) {
  const L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  return { lon: mod(L + C, 360), r: (1.000001018 * (1 - e * e)) / (1 + e * cos(M + C)) };
}

// D, M, M', F, longitude in 1e-6 degrees, distance in metres.
const MOON_LR = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751], [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0], [3, 0, -1, 0, -892, 3258],
];
// D, M, M', F, latitude in 1e-6 degrees.
const MOON_B = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870],
  [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794], [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565], [1, 0, 0, 1, -1491], [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410], [0, 1, 0, -1, -1344], [1, 0, 0, -1, -1335], [0, 0, 3, 1, 1107], [4, 0, 0, -1, 1021], [4, 0, -1, 1, 833],
];
function moonAt(T: number) {
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  const L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
  const N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
  const E = 1 - 0.002516 * T - 0.0000074 * T2, a1 = 119.75 + 131.849 * T, a2 = 53.09 + 479264.29 * T, a3 = 313.45 + 481266.484 * T;
  let l = 3958 * sin(a1) + 1962 * sin(L - F) + 318 * sin(a2), r = 0;
  let b = -2235 * sin(L) + 382 * sin(a3) + 175 * sin(a1 - F) + 175 * sin(a1 + F) + 127 * sin(L - N) - 115 * sin(L + N);
  for (const [d, m, n, f, kl, kr] of MOON_LR) {
    const a = d * D + m * M + n * N + f * F, e = m ? E ** Math.abs(m) : 1;
    l += kl * e * sin(a);
    r += kr * e * cos(a);
  }
  for (const [d, m, n, f, kb] of MOON_B) b += kb * (m ? E ** Math.abs(m) : 1) * sin(d * D + m * M + n * N + f * F);
  return { lon: mod(L + l / 1e6, 360), lat: b / 1e6, km: 385000.56 + r / 1000 };
}

// a, e, inclination, mean longitude, longitude of perihelion, node; each with its change in a century.
const ORBITS: Record<Planet | "earth", readonly number[]> = {
  mercury: [0.38709843, 0, 0.20563661, 0.00002123, 7.00559432, -0.00590158, 252.25166724, 149472.67486623, 77.45771895, 0.15940013, 48.33961819, -0.12214182],
  venus: [0.72332102, -0.00000026, 0.00676399, -0.00005107, 3.39777545, 0.00043494, 181.9797085, 58517.8156026, 131.76755713, 0.05679648, 76.67261496, -0.27274174],
  earth: [1.00000018, -0.00000003, 0.01673163, -0.00003661, -0.00054346, -0.01337178, 100.46691572, 35999.37306329, 102.93005885, 0.3179526, -5.11260389, -0.24123856],
  mars: [1.52371243, 0.00000097, 0.09336511, 0.00009149, 1.85181869, -0.00724757, -4.56813164, 19140.29934243, -23.91744784, 0.45223625, 49.71320984, -0.26852431],
  jupiter: [5.20248019, -0.00002864, 0.0485359, 0.00018026, 1.29861416, -0.00322699, 34.33479152, 3034.90371757, 14.27495244, 0.18199196, 100.29282654, 0.13024619],
  saturn: [9.54149883, -0.00003065, 0.05550825, -0.00032044, 2.49424102, 0.00451969, 50.07571329, 1222.11494724, 92.86136063, 0.54179478, 113.63998702, -0.25015002],
};
/** The slow pull of Jupiter and Saturn on each other. */
const TUGS: Partial<Record<Planet | "earth", readonly number[]>> = {
  jupiter: [-0.00012452, 0.0606406, -0.35635438, 38.35125], saturn: [0.00025899, -0.13434469, 0.87320147, 38.35125],
};
/** Kepler's equation, for any closed or nearly parabolic orbit: the true place in the plane of the orbit. */
function kepler(M: number, e: number) {
  let E = M + e * Math.sin(M) * (e > 0.8 ? 1.5 : 1);
  if (e > 0.8) E = Math.sign(M) * Math.min(Math.PI, Math.cbrt(6 * Math.abs(M)) + 0.01);
  for (let i = 0; i < 40; i++) {
    const step = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-10) break;
  }
  return E;
}
/** The way to go from one direction to another, as a unit vector square to the first. */
export function tangent(from: Vec, to: Vec): Vec {
  const k = dot(from, to);
  return unit([to[0] - from[0] * k, to[1] - from[1] * k, to[2] - from[2] * k]);
}
/** A point in its orbit's plane set in the J2000 ecliptic. */
function place(x: number, y: number, w: number, i: number, o: number): Vec {
  return [
    (cos(w) * cos(o) - sin(w) * sin(o) * cos(i)) * x + (-sin(w) * cos(o) - cos(w) * sin(o) * cos(i)) * y,
    (cos(w) * sin(o) + sin(w) * cos(o) * cos(i)) * x + (-sin(w) * sin(o) + cos(w) * cos(o) * cos(i)) * y,
    sin(w) * sin(i) * x + cos(w) * sin(i) * y,
  ];
}
/** Heliocentric, J2000 ecliptic, in astronomical units. */
function orbitAt(id: Planet | "earth", T: number): Vec {
  const k = ORBITS[id], at = (n: number) => k[n * 2] + k[n * 2 + 1] * T;
  const a = at(0), e = at(1), i = at(2), L = at(3), peri = at(4), node = at(5), tug = TUGS[id];
  const M = mod(L - peri + (tug ? tug[0] * T * T + tug[1] * cos(tug[3] * T) + tug[2] * sin(tug[3] * T) : 0) + 180, 360) - 180;
  const E = kepler(M * RAD, e);
  return place(a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E), peri - node, i, node);
}

/** A comet's orbit: closest approach in AU, eccentricity, inclination, argument of perihelion, node, and the day it rounds the Sun. */
export type CometOrbit = { q: number; e: number; i: number; w: number; node: number; perihelion: number; bright: number; fade: number };
function cometAt(c: CometOrbit, jd: number): Vec {
  const days = jd - c.perihelion, k = 0.01720209895;
  if (c.e > 0.99) {
    const W = (3 * k * days) / (Math.SQRT2 * c.q ** 1.5), Y = Math.cbrt(Math.abs(W) / 2 + Math.sqrt((W * W) / 4 + 1));
    const s = Math.sign(W) * (Y - 1 / Y), r = c.q * (1 + s * s), v = 2 * Math.atan(s);
    return place(r * Math.cos(v), r * Math.sin(v), c.w, c.i, c.node);
  }
  const a = c.q / (1 - c.e), E = kepler((k / a ** 1.5) * days, c.e);
  return place(a * (Math.cos(E) - c.e), a * Math.sqrt(1 - c.e * c.e) * Math.sin(E), c.w, c.i, c.node);
}

export type Body = {
  /** Towards it, in the horizon frame: north, east, up. */
  at: Vec;
  magnitude: number;
};
export type PlanetBody = Body & { id: Planet; lit: number; au: number; sun: number };
export type Heavens = {
  jd: number;
  year: number;
  /** J2000 equatorial to north, east, up. */
  stars: Matrix;
  sun: Vec;
  moon: Body & {
    /** Degrees from new: 0 new, 90 first quarter, 180 full, 270 last quarter. */
    age: number;
    lit: number;
    /** Its half-width in degrees. */
    half: number;
    /** How far the Earth's dark shadow covers it, 0 to 1 or more, and which way the shadow lies. */
    eclipse: number;
    /** Out of the outer shadow at 0, wholly in it at 1. */
    dusky: number;
    /** From the Moon to the middle of the shadow, and the shadow's half-width, both in the Moon's own half-widths. */
    shadow: { towards: Vec; away: number; half: number };
  };
  planets: PlanetBody[];
  comet?: Body & { tail: Vec; au: number };
};

/** The sky over a place at an instant of universal time. */
export function heavens(jd: number, lat: number, lon: number, comet?: CometOrbit): Heavens {
  const year = 2000 + (jd - J2000) / 365.25, tt = jd + deltaT(year) / 86400, T = (tt - J2000) / 36525;
  const turn = precession(year), tilt = obliquity(year), U = (jd - J2000) / 36525;
  const sun = sunAt(T), sunEq = toEquator(polar(sun.lon, 0), tilt);
  // Past the reach of the sidereal formula, keep the stars in step with the Sun by its own place in the sky.
  const spin = Math.abs(U) < 60 ? 280.46061837 + 360.98564736629 * (jd - J2000) + 0.000387933 * U * U - (U * U * U) / 38710000
    : Math.atan2(sunEq[1], sunEq[0]) / RAD + mod(jd, 1) * 360;
  const local = mod(spin + lon, 360);
  const horizon: Matrix = [
    [-sin(lat) * cos(local), -sin(lat) * sin(local), cos(lat)], [-sin(local), cos(local), 0], [cos(lat) * cos(local), cos(lat) * sin(local), sin(lat)],
  ];
  const back = transpose(turn);
  const stars: Matrix = [apply(back, horizon[0]), apply(back, horizon[1]), apply(back, horizon[2])];

  const m = moonAt(T), moonEq = toEquator(polar(m.lon, m.lat), tilt), high = apply(horizon, moonEq);
  // The Moon is near enough that standing on the surface, not at the centre, lowers it by up to a degree.
  const moon = unit([high[0], high[1], high[2] - 6378.14 / m.km]);
  const age = mod(m.lon - sun.lon, 360), away = apart(moonEq, sunEq), lit = (1 - cos(away)) / 2;
  const against: Vec = [-sunEq[0], -sunEq[1], -sunEq[2]], parallax = Math.asin(6378.14 / m.km) / RAD, half = 0.2725 * parallax;
  const off = apart(moonEq, against), umbra = 1.02 * (0.99834 * parallax + 0.0024 - 0.2666 / sun.r), penumbra = 1.02 * (0.99834 * parallax + 0.0024 + 0.2666 / sun.r);
  const share = (radius: number) => Math.max(0, (radius + half - off) / (2 * half));

  const earth = orbitAt("earth", T), planets: PlanetBody[] = [];
  const seen = (at: (T: number) => Vec) => {
    let p = at(T), g: Vec = [p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]];
    p = at(T - (len(g) * 0.0057755) / 36525);
    g = [p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]];
    return { p, g };
  };
  for (const id of PLANETS) {
    const { p, g } = seen((t) => orbitAt(id, t)), r = len(p), au = len(g), R = len(earth);
    const i = Math.acos(Math.max(-1, Math.min(1, (r * r + au * au - R * R) / (2 * r * au)))) / RAD, far = 5 * Math.log10(r * au);
    const ring = id === "saturn" ? Math.abs(Math.sin(ringTilt(g, T) * RAD)) : 0;
    const magnitude = id === "mercury" ? -0.42 + far + 0.038 * i - 0.000273 * i * i + 0.000002 * i ** 3
      : id === "venus" ? -4.4 + far + 0.0009 * i + 0.000239 * i * i - 0.00000065 * i ** 3
      : id === "mars" ? -1.52 + far + 0.016 * i : id === "jupiter" ? -9.4 + far + 0.005 * i : -8.88 + far - 2.6 * ring + 1.25 * ring * ring;
    planets.push({ id, at: apply(stars, toEquator(unit(g), EPS0 / RAD)), magnitude, lit: (1 + cos(i)) / 2, au, sun: r });
  }
  let c: Heavens["comet"];
  if (comet && Math.abs(tt - comet.perihelion) < 400) {
    const p = cometAt(comet, tt), g: Vec = [p[0] - earth[0], p[1] - earth[1], p[2] - earth[2]], r = len(p), au = len(g);
    const magnitude = comet.bright + 5 * Math.log10(au) + comet.fade * Math.log10(r);
    // The tail streams straight away from the Sun, longer the closer in.
    const reach = Math.min(0.9, 0.16 / Math.max(0.12, r)) / r, end: Vec = [g[0] + p[0] * reach, g[1] + p[1] * reach, g[2] + p[2] * reach];
    c = { at: apply(stars, toEquator(unit(g), EPS0 / RAD)), tail: apply(stars, toEquator(unit(end), EPS0 / RAD)), magnitude, au };
  }
  return {
    jd, year, stars, sun: apply(horizon, sunEq), planets, comet: c,
    moon: { at: moon, magnitude: -12.7 + 0.026 * (180 - away) + 4e-9 * (180 - away) ** 4, age, lit, half, eclipse: share(umbra), dusky: Math.min(1, share(penumbra)), shadow: { towards: tangent(high, apply(horizon, against)), away: off / half, half: umbra / half } },
  };
}

/** How far Saturn's rings are tipped towards the Earth, in degrees; `g` is the planet from the Earth, J2000 ecliptic. */
export function ringTilt(g: Vec, T: number) {
  const lon = Math.atan2(g[1], g[0]) / RAD + 1.396971 * T, lat = Math.asin(g[2] / len(g)) / RAD;
  const i = 28.075216 - 0.012998 * T, node = 169.50847 + 1.394681 * T;
  return Math.asin(sin(i) * cos(lat) * sin(lon - node) - cos(i) * sin(lat)) / RAD;
}
/** Saturn's rings as seen from the Earth on a day: their tilt in degrees. */
export function saturnRings(jd: number) {
  const T = (jd - J2000) / 36525, p = orbitAt("saturn", T), e = orbitAt("earth", T);
  return ringTilt([p[0] - e[0], p[1] - e[1], p[2] - e[2]], T);
}

/** The four bright moons of Jupiter, in Jupiter's radii: x to the west, y to the north, and whether hidden behind the planet. */
export function jupiterMoons(jd: number) {
  const d = jd + deltaT(2000 + (jd - J2000) / 365.25) / 86400 - J2000;
  const V = 172.74 + 0.00111588 * d, M = 357.529 + 0.9856003 * d, N = 20.02 + 0.0830853 * d + 0.329 * sin(V), J = 66.115 + 0.9025179 * d - 0.329 * sin(V);
  const A = 1.915 * sin(M) + 0.02 * sin(2 * M), B = 5.555 * sin(N) + 0.168 * sin(2 * N), K = J + A - B;
  const R = 1.00014 - 0.01671 * cos(M) - 0.00014 * cos(2 * M), r = 5.20872 - 0.25208 * cos(N) - 0.00611 * cos(2 * N);
  const far = Math.sqrt(r * r + R * R - 2 * r * R * cos(K)), psi = Math.asin((R / far) * sin(K)) / RAD, t = d - far / 173;
  const lambda = 34.35 + 0.083091 * d + 0.329 * sin(V) + B;
  const tip = 3.12 * sin(lambda + 42.8) - 2.22 * sin(psi) * cos(lambda + 22) - (1.3 * (r - far) * sin(lambda - 100.5)) / far;
  const u = [163.8069 + 203.4058646 * t, 358.414 + 101.2916335 * t, 5.7176 + 50.234518 * t, 224.8092 + 21.48798 * t].map((x) => x + psi - B);
  const G = 331.18 + 50.310482 * t, H = 87.45 + 21.569231 * t, a = 2 * (u[0] - u[1]), b = 2 * (u[1] - u[2]);
  const dist = [5.9057 - 0.0244 * cos(a), 9.3966 - 0.0882 * cos(b), 14.9883 - 0.0216 * cos(G), 26.3627 - 0.1939 * cos(H)];
  u[0] += 0.473 * sin(a); u[1] += 1.065 * sin(b); u[2] += 0.165 * sin(G); u[3] += 0.843 * sin(H);
  return (["Io", "Europa", "Ganymede", "Callisto"] as const).map((name, k) => {
    const x = dist[k] * sin(u[k]), y = -dist[k] * cos(u[k]) * sin(tip);
    return { name, x, y, hidden: cos(u[k]) < 0 && x * x + y * y * 1.14 < 1 };
  });
}

/** Height above the horizon in degrees, lifted by the air when near it. */
export function altitude(v: Vec) {
  const h = Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD;
  return h < -1.5 ? h : h + 1.02 / 60 / Math.tan((h + 10.3 / (h + 5.11)) * RAD);
}
/** Degrees round from north through east. */
export const azimuth = (v: Vec) => mod(Math.atan2(v[1], v[0]) / RAD, 360);
