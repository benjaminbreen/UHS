/** Local priority thinning: deterministic, bounded and independent of chunk order. */
export type TreeCandidate = {
  sprite: string;
  radius: number;
  priority: number;
};
export function retainsTree(
  x: number,
  y: number,
  own: TreeCandidate,
  candidate: (x: number, y: number) => TreeCandidate | undefined,
  spacing = 0.45,
) {
  const reach = Math.ceil((own.radius + 4.5) * spacing);
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      if (!dx && !dy) continue;
      const other = candidate(x + dx, y + dy);
      if (!other || Math.hypot(dx, dy) >= (own.radius + other.radius) * spacing)
        continue;
      if (
        other.priority > own.priority ||
        (other.priority === own.priority && (dy < 0 || (!dy && dx < 0)))
      )
        return false;
    }
  return true;
}
export function broadleafAge(roll: number) {
  return roll < 0.16
    ? "nature-broadleaf-sapling"
    : roll < 0.55
      ? "nature-broadleaf-young"
      : roll < 0.94
        ? "nature-broadleaf-mature"
        : "nature-broadleaf-giant";
}
const regionalCrowns: Record<string, number> = {
  "nature-eucalyptus": 2.5,
  "nature-baobab": 3,
  "nature-saguaro": 1,
  "nature-quiver-tree": 2.2,
  "nature-candelabra-spurge": 2.6,
  "nature-larch": 1.8,
  "nature-juniper": 1.4,
  "nature-maple": 2.4,
  "nature-mangrove": 2.2,
  "nature-japanese-maple": 2.2,
  "nature-ginkgo": 1.8,
  "nature-cherry": 2.8,
  "nature-banyan": 5,
  "nature-plane": 3.6,
  "nature-ceiba": 4.2,
  "nature-yew": 2.8,
  "nature-jacaranda": 3.0,
  "nature-flamboyant": 3.2,
  "nature-oil-palm": 2.6,
  "nature-coconut-palm": 2.2,
  "nature-banana": 1.6,
  "nature-mango": 3,
  "nature-beech": 3.6,
  "nature-date-palm": 2.4,
  "nature-mahogany": 4,
  "nature-fig": 4,
  "nature-umbrella-tree": 2.6,
  "nature-lombardy-poplar": 1.4,
  "nature-cottonwood": 4,
  "nature-chestnut": 3.6,
  "nature-sal": 2.6,
  "nature-neem": 3,
  "nature-breadfruit": 3,
  "nature-shea": 2.8,
  "nature-stone-pine": 3.4,
  "nature-ahuehuete": 4,
  "nature-red-cedar": 3.2,
  "nature-sugi": 2,
  "nature-casuarina": 2.6,
  "nature-pandanus": 2.6,
  "nature-doum-palm": 3.4,
  "nature-enset": 2.4,
  "nature-grass-tree": 1.4,
  "nature-mesquite": 2.8,
  "nature-columnar-cactus": 1.4,
  "nature-prickly-pear": 1.6,
  "nature-joshua-tree": 1.8,
  "nature-polylepis": 2.2,
  "nature-araucaria": 2.8,
  "nature-tree-fern": 1.8,
  "nature-ombu": 4.2,
  "nature-tamarisk": 2.2,
  "nature-protea": 1.2,
};
export function crownRadius(sprite: string) {
  if (sprite in regionalCrowns) return regionalCrowns[sprite];
  return sprite === "nature-teak"
    ? 2.75
    : sprite.endsWith("giant")
      ? 4.5
      : sprite.endsWith("mature")
        ? 3.5
        : sprite.endsWith("sapling")
          ? 1.2
          : sprite.endsWith("young")
            ? 2.25
            : sprite.includes("broadleaf")
              ? 3
              : sprite.includes("pine") || sprite.includes("willow")
                ? 2.5
                : 1.8;
}
