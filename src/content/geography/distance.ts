const KM_PER_DEGREE = 111.2;

/** Kilometres between two places, near enough at the scale of a region. */
export function kmBetween(a: { lon: number; lat: number }, b: { lon: number; lat: number }) {
  const dx = (a.lon - b.lon) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(dx, a.lat - b.lat) * KM_PER_DEGREE;
}
