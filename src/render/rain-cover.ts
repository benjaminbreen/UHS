import type Phaser from "phaser";
import type { CharacterAppearance } from "../core/character";
import { clothColours } from "./characters/cloth";
import type { WorldSetting } from "../content/geography/types";

export type Cover = "umbrella" | "leaf" | "cloth";
type Sprite = Phaser.GameObjects.Image;

const TROPICS = new Set(["southeast-asian", "south-asian", "west-central-african", "east-southern-african", "australian-pacific", "mesoamerican", "other-indigenous-american", "andean"]);

/** What someone puts over their head in the rain, if anything. China had
 * oiled-paper umbrellas from the Han; Europe's townsfolk took them up from the
 * 1770s (Hanway's London) and nearly all had one by the 1850s; in the tropics
 * a banana or taro leaf does; elsewhere a shawl or hood pulled up. */
export function coverFor(setting: WorldSetting | undefined, year: number, roll: number, child: boolean): Cover | undefined {
  if (!setting) return undefined;
  const culture = setting.culture ?? "";
  let umbrella = 0;
  if (culture === "east-asian") umbrella = year >= -200 ? 0.55 : 0;
  else if (culture === "european") umbrella = year < 1770 ? 0 : Math.min(0.55, 0.1 + ((year - 1770) / 80) * 0.45);
  else if (year >= 1850 && (culture === "south-asian" || culture === "southeast-asian")) umbrella = 0.3;
  if (year >= 1920) umbrella = Math.max(umbrella, 0.5);
  if (child) umbrella *= 0.3;
  if (roll < umbrella) return "umbrella";
  const tropical = TROPICS.has(culture) && Math.abs(setting.lat) < 25;
  if (tropical && year < 1950) return roll < umbrella + 0.45 ? "leaf" : undefined;
  return roll < umbrella + 0.4 ? "cloth" : undefined;
}

const raised = new WeakMap<CharacterAppearance, CharacterAppearance>();

export function raiseRainCloth(a: CharacterAppearance): CharacterAppearance {
  const w = a.wearing;
  if (w.headwear !== "none" || (w.hood !== "down" && (!w.shawl || w.shawl === "none"))) return a;
  let look = raised.get(a);
  if (!look) {
    const hood = w.hood === "down";
    look = { ...a, wearing: { ...w, hood: "none", headwear: hood ? "hood" : "headscarf",
      headColor: hood ? w.color : clothColours(w).shawl } };
    raised.set(a, look);
  }
  return look;
}

export function dripFromCover(cover: "umbrella" | "leaf", im: Sprite, head: number, direction: number, time: number) {
  if (time < (im.getData("nextCoverDrip") ?? 0)) return;
  im.setData("nextCoverDrip", time + (cover === "umbrella" ? 160 + Math.random() * 300 : 400 + Math.random() * 500));
  const dx = [0, 1, 0, -1][direction];
  const x = Math.round(im.x) + (Math.random() < 0.5 ? -12 : 12) + dx * 2, y = head + 6;
  const drop = im.scene.add.rectangle(x, y, 1, 2, 0xb8d0e4).setAlpha(0.85).setDepth(im.depth + 0.2);
  im.scene.tweens.add({ targets: drop, y: y + 9, alpha: 0, duration: 260, ease: "Quad.easeIn", onComplete: () => drop.destroy() });
}

export function coverItem(cover: Cover, culture: string | undefined, year: number) {
  if (cover === "leaf") return "banana-leaf";
  if (cover === "umbrella") return year < 1920 && /east-asian|south-asian|southeast-asian/.test(culture ?? "") ? "paper-umbrella" : "umbrella";
  return undefined;
}
