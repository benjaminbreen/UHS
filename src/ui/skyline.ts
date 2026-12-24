import { useEffect, useMemo, useState } from "react";
import type { Runtime } from "../runtime/session";
import { smallMemoryDevice } from "../runtime/device";
import { currentSheets, loadSheets, type SheetName } from "./sprite-atlas";

const images = new Map<string, Promise<HTMLImageElement>>();
const image = (src: string) => {
  let hit = images.get(src);
  if (!hit) {
    hit = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    images.set(src, hit);
  }
  return hit;
};
/** The settlement's own buildings, nearest the player first, as cut-outs for
 * the skyline. Until the sheets arrive, or where none match, a few plain
 * shapes stand in: huts before towns, flat roofs where it is dry. */
export function useSkyline(runtime: Runtime) {
  const world = runtime.engine.world;
  const fallback = useMemo(() => shapes(runtime), [runtime]);
  const [cut, setCut] = useState<HTMLCanvasElement[]>(fallback);
  useEffect(() => {
    // Decorative cut-outs must not decode another full building atlas on a phone.
    if (smallMemoryDevice()) return;
    let live = true;
    const p = runtime.engine.state.player.pos;
    const here = p.space === "outside" ? p : (runtime.engine.placeOf(p.space)?.entrance ?? p);
    const sprites = [...new Set(
      [...world.places]
        .filter((b) => Math.hypot(b.entrance.x - here.x, b.entrance.y - here.y) < 120)
        .sort((a, b) => Math.hypot(a.entrance.x - here.x, a.entrance.y - here.y) - Math.hypot(b.entrance.x - here.x, b.entrance.y - here.y))
        .map((b) => b.sprite),
    )].slice(0, 8);
    void (async () => {
      const sheets = currentSheets() ?? (await loadSheets().catch(() => null));
      if (!sheets || !sprites.length) return;
      const out: HTMLCanvasElement[] = [];
      for (const sprite of sprites) {
        const name = (Object.keys(sheets) as SheetName[]).find((n) => sheets[n].frames[sprite]);
        if (!name) continue;
        const { frame: f, image: page } = sheets[name].frames[sprite];
        const img = await image(page ?? sheets[name].image).catch(() => undefined);
        if (!img) continue;
        const c = document.createElement("canvas");
        c.width = f.w;
        c.height = f.h;
        c.getContext("2d")!.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
        out.push(c);
      }
      if (live && out.length) setCut(out);
    })();
    return () => {
      live = false;
    };
  }, [runtime, world]);
  return cut;
}
function shapes(runtime: Runtime): HTMLCanvasElement[] {
  const setting = runtime.engine.world.pack.setting;
  const year = setting?.year ?? runtime.engine.world.pack.year;
  const dry = setting?.climate === "arid";
  const kind = year < -3000 || setting?.settlement === "camp" ? "hut" : dry ? "flat" : "gable";
  const make = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    g.fillStyle = "#000";
    draw(g);
    return c;
  };
  if (kind === "hut")
    return [0, 1, 2].map((i) =>
      make(20, 14, (g) => {
        for (let y = 0; y < 14; y++) {
          const half = i === 1 ? Math.round((y / 14) * 10) : Math.round(Math.sqrt(1 - ((13 - y) / 14) ** 2) * 10);
          g.fillRect(10 - half, y, half * 2, 1);
        }
      }),
    );
  if (kind === "flat")
    return [0, 1, 2].map((i) =>
      make(18 + i * 6, 14 + i * 3, (g) => {
        g.fillRect(0, 3, 18 + i * 6, 11 + i * 3);
        g.fillRect(2, 0, 4, 3);
      }),
    );
  return [0, 1, 2].map((i) =>
    make(22 + i * 4, 18, (g) => {
      const w = 22 + i * 4;
      g.fillRect(2, 8, w - 4, 10);
      for (let y = 0; y < 9; y++) g.fillRect(Math.round(w / 2 - y * (w / 18)), y, Math.round(y * (w / 9)), 1);
      if (i === 2) g.fillRect(w - 7, 1, 2, 5);
    }),
  );
}
