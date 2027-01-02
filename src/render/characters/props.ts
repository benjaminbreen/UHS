import atlas from "../generated/props.json" with { type: "json" };
import natureAtlas from "../generated/nature-atlas.json" with { type: "json" };
import type { WorldObject } from "../../core/types";
import { propDefs } from "../../content/props/catalog";
import propsB from "../generated/props-b.json" with { type: "json" };
import { artStamp } from "../scene-assets";
import { palacePropPicture } from "../fair/palace";
import { roomPropCanvas } from "../interiors/pixel";
const redrawnFamilies = new Set<string>(propsB);
export type CarriedArt = {
  sprite: string;
  kind: "cane" | "fan" | "stick" | "tool" | "haft" | "bow" | "sling" | "blade" | "brand" | "side" | "both" | "head" | "back";
  image: HTMLCanvasElement;
  width: number;
  height: number;
};
let pending: Promise<Map<string, CarriedArt>> | undefined;
/** Crops a frame the first time it is asked for: cropping all 1,500 up front
 * cost 700ms of pixel readback at every world start. */
class CroppedArt extends Map<string, CarriedArt> {
  constructor(private image: HTMLImageElement, private nature: HTMLImageElement) {
    super();
  }
  get(sprite: string): CarriedArt | undefined {
    const known = super.get(sprite);
    if (known) return known;
    const [base, food, fill] = sprite.split("+");
    if (food && !sprite.includes("@") && base.includes("open-basket")) {
      const plain = this.get(base);
      if (!plain) return undefined;
      const image = document.createElement("canvas");
      image.width = plain.width; image.height = plain.height + 2;
      const ctx = image.getContext("2d")!;
      ctx.drawImage(plain.image, 0, 2);
      const [shade, light] = food === "berries" ? ["#614059","#cb7194"] : food === "greens" ? ["#446638","#a5c661"]
        : food === "fruit" ? ["#a65e32","#eab559"] : ["#88583c","#d8ab71"];
      const mid = Math.floor(image.width / 2);
      for (const [x,y] of (fill === "2" ? [[-3,2],[1,2],[-1,0],[3,1]] : [[0,3],[-2,3]])) {
        ctx.fillStyle = shade; ctx.fillRect(mid+x,y,3,2);
        ctx.fillStyle = light; ctx.fillRect(mid+x,y,2,1);
      }
      const art = { ...plain, sprite, image, height:image.height };
      this.set(sprite, art);
      return art;
    }
    if (sprite.startsWith("made:room:")) {
      const canvas = roomPropCanvas(sprite);
      if (!canvas) return undefined;
      const art = crop(canvas, sprite, { x: 0, y: 0, w: canvas.width, h: canvas.height });
      if (art) this.set(sprite, art);
      return art;
    }
    if (sprite.startsWith("made:palace:")) {
      const picture = palacePropPicture(sprite);
      if (!picture) return undefined;
      const art = crop(picture.canvas(), sprite, { x: 0, y: 0, w: picture.w, h: picture.h });
      if (art) this.set(sprite, art);
      return art;
    }
    const native = sprite in natureAtlas.frames;
    const frame = (native ? natureAtlas.frames : atlas.frames) as Record<string,{frame:{x:number;y:number;w:number;h:number}}>;
    if (!frame[sprite]) return undefined;
    const art = crop(native ? this.nature : this.image, sprite,frame[sprite].frame);
    if (art) this.set(sprite, art);
    return art;
  }
}
function crop(image: CanvasImageSource, sprite: string, {x,y,w,h}: {x:number;y:number;w:number;h:number}): CarriedArt | undefined {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      if (pixels[(j * w + i) * 4 + 3]) {
        x0 = Math.min(x0, i);
        y0 = Math.min(y0, j);
        x1 = Math.max(x1, i);
        y1 = Math.max(y1, j);
      }
  if (x0 === w) return undefined;
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out
    .getContext("2d")!
    .drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const kind = !sprite.startsWith("made:palace:") && sprite.includes("stick")
    ? "stick"
    : /-(pitchfork|rake|scythe|shovel|spear)-/.test(sprite)
      ? "haft"
      : /-(spade|hoe|sickle|pick)-/.test(sprite)
        ? "tool"
        : /sack|water-jug/.test(sprite)
          ? "side"
          : "both";
  return { sprite, kind, image: out, width: out.width, height: out.height };
}
/** Crop only transparent storage padding; occupied pixels retain native scale. */
export function loadCarriedArt() {
  const load = (url: string) => new Promise<HTMLImageElement>(
    (resolve, reject) => {
      const image = new Image();
      image.onerror = () => {
        pending = undefined;
        reject(Error("Unable to load prop artwork"));
      };
      image.onload = () => resolve(image);
      // Same URL as the scene, so it is one download.
      image.src = `${url}?v=${artStamp}`;
    },
  );
  return (pending ??= Promise.all([load('/props/atlas.png'),load('/nature/atlas.png')])
    .then(([image,nature]) => new CroppedArt(image,nature)));
}
/** A redrawn family has no A study left in the atlas, so the carried sprite
 *  takes the B one, the same way the world does in content/props/place.ts. */
export const portableProps = Object.entries(propDefs)
  .filter(([, d]) => d.portable)
  .map(([id, d]) => ({
    id,
    name: d.name,
    sprite: d.family.startsWith("palace-")
      ? `made:palace:versailles:gallery:${d.family.slice(7)}:0`
      : id.startsWith("room-")
        ? `made:room:${id === "room-chair" ? "stool:chair" : `${id.slice(5)}:`}:1:7a5030:9a3832:0`
        : d.sprite ?? `study-prop${redrawnFamilies.has(d.family) ? "b" : ""}-${d.family}-0`,
  }));

/** The landing stores the name of the cargo unit. Its "bale" and "sack"
 * visual flags describe the pile on the dock, not every load in a porter's arms. */
export function deliveryItem(load: Pick<NonNullable<WorldObject["lighterage"]>, "cargo" | "label" | "visual"> | undefined) {
  if (!load) return undefined;
  if (/\bamphora$/i.test(load.label ?? "")) return "amphora";
  if (/\b(cask|pipe|hogshead)$/i.test(load.label ?? "")) return "barrel";
  if (load.cargo === "wood") return "wood";
  if (load.cargo === "grain" || load.visual === "sack") return "prop:sack@hand";
  return undefined;
}

/** An inventory item in the hand, drawn from the icon art rather than the
 * prop atlas: the things a person picks up have no prop sprite, and the icon
 * is the picture the panel already shows them. Cropped to its own pixels so
 * the hand holds the object, not a box of empty space. */
export function iconCarriedArt(
  id: string,
  draw: (ctx: CanvasRenderingContext2D) => void,
  size: number,
): CarriedArt | undefined {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  draw(ctx);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  let x0 = size,
    y0 = size,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (pixels[(y * size + x) * 4 + 3]) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  if (x0 === size) return undefined;
  // The icon is drawn for a panel; a person is twenty pixels tall. Halve it,
  // nearest-neighbour, so it sits in the hand rather than over the chest.
  const shrink = Math.max(x1 - x0 + 1, y1 - y0 + 1) > 13 ? 2 : 1;
  const crop = document.createElement("canvas");
  crop.width = Math.ceil((x1 - x0 + 1) / shrink);
  crop.height = Math.ceil((y1 - y0 + 1) / shrink);
  const out = crop.getContext("2d")!;
  out.imageSmoothingEnabled = false;
  out.drawImage(
    c,
    x0,
    y0,
    x1 - x0 + 1,
    y1 - y0 + 1,
    0,
    0,
    crop.width,
    crop.height,
  );
  return {
    sprite: id,
    kind: /^icon:(spear|halberd|glaive|musket|rifle|harpoon|paddle|macuahuitl|crossbow|lamp-pole|sweep-brush|water-pole|carrying-pole|yoke|umbrella|paper-umbrella|banana-leaf)$/.test(id) ? "haft" : id === "icon:walking-cane" ? "cane" : id === "icon:fan" ? "fan" : id === "icon:bow" ? "bow" : id === "icon:sling" ? "sling" : id === "icon:tool" ? "blade" : id === "icon:torch" ? "brand" : "both",
    image: crop,
    width: crop.width,
    height: crop.height,
  };
}
