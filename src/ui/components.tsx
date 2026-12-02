import { useEffect, useRef, useState } from "react";
import { useSheets } from "./sprite-atlas";
import type { CycleLook } from "../core/cycles";
import { CYCLE_H, CYCLE_W, paintCycle } from "../render/cycles/paint";
import { parseCloth } from "../content/characters/wardrobe/cloth";
import {
  drawGarmentIcon,
  garmentIconFor,
  itemIconFor,
  GARMENT_ICON,
} from "../render/garment-icons";
import {
  loadVoxelItems,
  voxelIcon,
  voxelItemsReady,
} from "../render/voxel-items";

/** A cycle has no atlas frame: the scene paints it, and so does this. */
export function CycleThumb({ look }: { look: CycleLook }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const art = paintCycle(look, "side", { parked: true });
    const scratch = new OffscreenCanvas(CYCLE_W, CYCLE_H), sc = scratch.getContext("2d")!;
    let x0 = CYCLE_W, y0 = CYCLE_H, x1 = 0, y1 = 0;
    for (const layer of [art.under, art.over]) {
      for (let i = 3; i < layer.length; i += 4)
        if (layer[i]) {
          const x = ((i - 3) / 4) % CYCLE_W, y = Math.floor((i - 3) / 4 / CYCLE_W);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      const one = new OffscreenCanvas(CYCLE_W, CYCLE_H);
      one.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(layer), CYCLE_W, CYCLE_H), 0, 0);
      sc.drawImage(one, 0, 0);
    }
    if (x1 < x0) return;
    // Whole-pixel scale, centred, so the pixels stay square.
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.max(1, Math.floor(Math.min(64 / w, 64 / h)));
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 72, 72);
    ctx.drawImage(scratch, x0, y0, w, h, Math.floor((72 - w * k) / 2), Math.floor((72 - h * k) / 2), w * k, h * k);
  }, [look]);
  return <canvas ref={ref} width={72} height={72} style={{ width: 72, imageRendering: "pixelated" }} aria-hidden="true" />;
}

export function Sprite({ name, scale = 2, maxSize }: { name: string; scale?: number; maxSize?: number }) {
  const sheets = useSheets();
  if (!sheets) return null;
  const source = name.startsWith("fauna-")
    ? sheets.fauna
    : name.startsWith("faunab-")
      ? sheets.faunaB
      : name.startsWith("faunac-")
        ? sheets.faunaC
        : name.startsWith("nature-")
          ? sheets.nature
          : name.startsWith("ecology-")
            ? sheets.ecology
            : name.startsWith("study-prop") || name.startsWith("prop-broken-")
              ? sheets.props
              : name in sheets.worksites.frames
                ? sheets.worksites
              : name in sheets.buildings.frames
                ? sheets.buildings
                : name in sheets.regionalBuildings.frames
                  ? sheets.regionalBuildings
                  : name in sheets.campBuildings.frames
                    ? sheets.campBuildings
                    : name in sheets.modernBuildings.frames
                    ? sheets.modernBuildings
                    : name in sheets.streetBuildings.frames
                    ? sheets.streetBuildings
                    : name in sheets.civic.frames
                    ? sheets.civic
                    : sheets.atlas;
  const entry = source.frames[name];
  const f = entry?.frame;
  if (!f) return null;
  if (maxSize) scale = Math.min(scale, maxSize / Math.max(f.w, f.h));
  // The sheet is shown at its own size and the element is scaled afterwards.
  // Scaling backgroundSize instead makes the browser rasterise the whole sheet
  // at the zoomed size — 4096x3279 at scale 2 is 215MB for one 32px icon, and
  // on iOS that alone ends the tab.
  const image = (
    <span
      aria-hidden="true"
      className="pixel-sprite"
      style={{
        display: "block",
        width: f.w,
        height: f.h,
        transform: scale === 1 ? undefined : `scale(${scale})`,
        transformOrigin: "top left",
        backgroundImage: `url(${entry.image ?? source.image})`,
        backgroundPosition: `-${f.x}px -${f.y}px`,
        imageRendering: "pixelated",
        flexShrink: 0,
      }}
    />
  );
  if (scale === 1) return image;
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: f.w * scale,
        height: f.h * scale,
        flexShrink: 0,
      }}
    >
      {image}
    </span>
  );
}
/** A worn item's own art, coloured by the cloth in its id. Falls back to the
 * atlas sprite for anything without a drawing. */
export function useVoxelItems() {
  const [ready, setReady] = useState(voxelItemsReady);
  useEffect(() => {
    if (!ready) loadVoxelItems().then(() => setReady(true), () => {});
  }, [ready]);
  return ready;
}
export function ItemIcon({
  id,
  sprite,
  scale = 2,
}: {
  id: string;
  sprite?: string;
  scale?: number;
}) {
  const ready = useVoxelItems();
  const voxel = ready ? voxelIcon(id) : undefined;
  if (voxel) return <VoxelIcon canvas={voxel} scale={scale} />;
  return <DrawnIcon id={id} sprite={sprite} scale={scale} />;
}
function VoxelIcon({ canvas, scale }: { canvas: HTMLCanvasElement; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(canvas, 0, 0);
  }, [canvas]);
  // The art is 48px where the drawn icons were 24; whole multiples keep it
  // crisp, and at the smallest size it is smoothed down rather than dropped.
  const size = scale < 2 ? 24 : 48 * Math.round(scale / 2);
  return (
    <canvas
      ref={ref}
      width={canvas.width}
      height={canvas.height}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        maxWidth: "100%",
        maxHeight: "100%",
        imageRendering: scale < 2 ? "auto" : "pixelated",
        flexShrink: 0,
      }}
    />
  );
}
function DrawnIcon({
  id,
  sprite,
  scale,
}: {
  id: string;
  sprite?: string;
  scale: number;
}) {
  const parsed = parseCloth(id);
  const base = parsed?.base ?? id;
  const icon = garmentIconFor(base) ?? itemIconFor(base);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !icon) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, GARMENT_ICON, GARMENT_ICON);
    drawGarmentIcon(ctx, icon, 0, 0, parsed?.cloth);
  }, [icon, id]);
  if (!icon) return sprite ? <Sprite name={sprite} scale={scale} /> : null;
  return (
    <canvas
      ref={ref}
      width={GARMENT_ICON}
      height={GARMENT_ICON}
      aria-hidden="true"
      style={{
        width: GARMENT_ICON * scale,
        height: GARMENT_ICON * scale,
        // The art is wider than the sprites it replaces; a tight slot shrinks
        // it rather than cropping the hem off.
        maxWidth: "100%",
        maxHeight: "100%",
        imageRendering: "pixelated",
        flexShrink: 0,
      }}
    />
  );
}
export function timeLabel(seconds: number) {
  const hour = Math.floor(seconds / 3600) % 24,
    minute = Math.floor(seconds / 60) % 60;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}
export { Minimap } from "./Minimap";
