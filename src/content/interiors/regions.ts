/** Rough boxes, [minLon, minLat, maxLon, maxLat], for what a modern household
 * watches and hangs on its walls. They overlap and are not borders. */
export type Box = [number, number, number, number];

export const JP: Box = [128, 30, 146, 46], IN: Box = [66, 6, 94, 36], CN: Box = [98, 18, 125, 46], KR: Box = [124, 33, 131, 43];
export const SEA: Box = [92, -11, 128, 23], LATAM: Box = [-118, -56, -34, 33], MX: Box = [-118, 14, -86, 33], USCA: Box = [-130, 24, -60, 56];
export const EU: Box = [-11, 36, 30, 60], UK: Box = [-11, 49.5, 2, 60], USSR: Box = [20, 42, 180, 70], ARAB: Box = [-18, 12, 60, 38];
export const AFR: Box = [-18, -35, 52, 12], ANZ: Box = [110, -48, 180, -10], CARIB: Box = [-85, 10, -59, 20], SAFR: Box = [16, -35, 33, -22];
export const BALKANS: Box = [19, 34, 30, 48], PERSIA: Box = [44, 24, 78, 40];

export const inRegion = (s: { lon: number; lat: number }, boxes: Box[]) => boxes.some((b) => s.lon >= b[0] && s.lon <= b[2] && s.lat >= b[1] && s.lat <= b[3]);
