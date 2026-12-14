/** Character-lab review sheets.
 *
 * Usage: npm run capture:characters             (every sheet)
 *        npm run capture:characters -- polish   (one of them)
 *
 * Each preset composes its own canvas in the page, because what a sheet
 * arranges is the point of it. The browser handling is in ./lib.
 */
import type { Page } from "@playwright/test";
import { withPage, characterLab, shootCanvas, writeDataUrl, base } from "./lib";

const out = (name: string) => `artifacts/characters/${name}.png`;

/** Four people of the given trades per place, front, side walking and back. */
async function castSheet(page: Page, name: string, rows: readonly (readonly [string, string, number, readonly string[]])[]) {
  await characterLab(page);
  await page.evaluate("window.__name = (fn) => fn");
  const sheet = await page.evaluate(async ({ rows, name }) => {
    const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
    const { places } = await import("/src/content/geography/places.ts" as string);
    const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
    const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
    const { composeWearing } = await import("/src/core/wearing.ts" as string);
    const { wearableItems } = await import("/src/content/characters/wearables.ts" as string);
    const { parseCloth } = await import("/src/content/characters/wardrobe/cloth.ts" as string);
    const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
    const { drawGarmentIcon, garmentIconFor, itemIconFor, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
    const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
    sheet.width = 3 * 4 * 3 * 48; sheet.height = Math.ceil(rows.length / 3) * 168;
    frame.width = frame.height = 80;
    const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
    rows.forEach(([label, placeId, year, trades], i) => {
      const place = places.find((p: any) => p.id === placeId);
      if (!place) return;
      const setting = settingFor(place, year), x0 = (i % 3) * 4 * 3 * 48, y0 = Math.floor(i / 3) * 168;
      trades.forEach((entry, n) => {
        // "trade|sex|age", the last two optional.
        const [trade, sex = "male", age = "34"] = entry.split("|");
        const c = generateCharacter(setting, `${name}-review`, `${name}-${i}-${n}`, Number(age), trade, undefined, undefined, sex);
        const a = { ...c.appearance, wearing: composeWearing(c.appearance.wearing, c.worn, (id: string) => wearableItems[id] ?? wearableItems[parseCloth(id)?.base]) };
        const held = c.heldItem;
        const prop = held ? iconCarriedArt(`icon:${held}`, (g: CanvasRenderingContext2D) => drawGarmentIcon(g, garmentIconFor(held) ?? itemIconFor(held) ?? held, 0, 0), GARMENT_ICON) : undefined;
        [[2, "idle", 0, 4], [1, "walk", 2, 3], [0, "idle", 0, 0]].forEach(([dir, pose, f, facing], j) => {
          drawCharacterG(fc, a, dir, pose, f, prop, facing, "neutral");
          ctx.drawImage(frame, 16, 12, 48, 68, x0 + (n * 3 + j) * 48, y0 + 22, 48, 68);
        });
        ctx.fillStyle = "#26352c"; ctx.font = "11px monospace";
        ctx.fillText(`${c.role}${held ? ` · ${held}` : ""}`.slice(0, 22), x0 + n * 3 * 48 + 4, y0 + 104);
      });
      ctx.fillStyle = "#26352c"; ctx.font = "12px monospace";
      ctx.fillText(`${label} ${year}`, x0 + 4, y0 + 14);
    });
    return sheet.toDataURL();
  }, { rows, name });
  await writeDataUrl(sheet, out(name));
}

async function dollSheets(page: Page) {
  await characterLab(page);
  await page.evaluate("window.__name = (fn) => fn");
  const sheets = await page.evaluate(async () => {
    const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
    const { places } = await import("/src/content/geography/places.ts" as string);
    const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
    const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
    const { headwear, garments } = await import("/src/core/character.ts" as string);
    const { composeWearing } = await import("/src/core/wearing.ts" as string);
    const { wearableItems } = await import("/src/content/characters/wearables.ts" as string);
    const { parseCloth } = await import("/src/content/characters/wardrobe/cloth.ts" as string);
    // Dressed as the world dresses them: worn items carry the cloth's material and quality.
    const dressed = (c: any, patch = {}) => ({ ...c.appearance, wearing: { ...composeWearing(c.appearance.wearing, c.worn,
      (x: string) => (wearableItems as any)[x] ?? (wearableItems as any)[parseCloth(x)?.base]), ...patch } });
    const where = [["rome", 100], ["london", 1200], ["kyoto", 1850], ["timbuktu", 1400], ["delhi", 1600], ["cusco", 1400],
      ["paris", 1888], ["beijing", 1400], ["konya", 1400], ["mongolia", 1200], ["java", 950], ["paris", 2009]];
    const people = where.flatMap(([id, year], i) => {
      const setting = settingFor(places.find((p: any) => p.id === id), year);
      return [0, 1].map((k) => dressed(generateCharacter(setting, "doll-review", `p-${i}-${k}`, [24, 38, 62, 30, 9][(i + k) % 5])));
    });
    // Each accessory and fibre once, on someone who would have worn it.
    const showcase = ([
      ["london", 1600, "blacksmith", { apron: "leather" }], ["london", 1600, "baker", { apron: "cloth" }],
      ["london", 1600, "merchant", { neckwear: "ruff", headwear: "none" }], ["london", 1780, "clerk", { neckwear: "cravat", bag: "satchel", headwear: "none" }],
      ["london", 1800, "sailor", { neckwear: "neckerchief" }], ["paris", 1400, "trader", { bag: "purse", quality: -1 }],
      ["delhi", 1600, "weaver", { wrist: "bangles", shoulderCloth: true }], ["beijing", 1400, "merchant", { material: "silk", quality: 3 }],
      ["polynesia", 1500, "fisher", { material: "barkcloth" }], ["mongolia", 1200, "herder", { material: "fur" }],
      ["kyoto", 1800, "shopkeeper", { bag: "purse", apron: "cloth" }], ["mexico", 1450, "farmer", { material: "hide" }],
      ["london", 1400, "farmer", { trimPattern: "cross-stitch", garment: "tunic", apron: "none" }], ["cusco", 1450, "farmer", { trimPattern: "step", garment: "poncho" }],
      ["beijing", 1600, "merchant", { trimPattern: "cloud", garment: "robe", mantle: false }], ["timbuktu", 1500, "trader", { trimPattern: "strip", garment: "long-tunic" }],
      ["kyoto", 1800, "weaver", { hairOrnament: "pins", headwear: "none" }, null, "female"], ["delhi", 1600, "weaver", { hairOrnament: "flower", headwear: "none" }, { nose: "ring", ears: "drop" }, "female"],
      ["london", 1620, "merchant", { headwear: "brimmed", hatTrim: "feather", headColor: "#2a2630" }, null, "male"], ["mexico", 1450, "farmer", { headwear: "none" }, { marks: "chin-lines", markStyle: "ink", ears: "spool" }, "female"],
      ["london", 1770, "merchant", { garment: "coat", front: "open", waistcoat: "figured", sidearm: "sword", headwear: "none" }, null, "male"],
      ["london", 1840, "clerk", { garment: "shirt", waistcoat: "plain", headwear: "none" }, null, "male"],
      ["konya", 1700, "weaver", { garment: "long-tunic", waistcoat: "figured", headwear: "none" }, null, "female"],
      ["london", 1850, "laundress", { shawl: "fringed", apron: "none" }, null, "female"],
      ["london", 1830, "merchant", { shawl: "patterned", garment: "gown", headwear: "none" }, null, "female"],
      ["cusco", 1450, "weaver", { shawl: "patterned", trimPattern: "step" }, null, "female"],
      ["mexico", 1800, "market-seller", { shawl: "fringed", headwear: "none" }, null, "female"],
      ["mexico", 1450, "farmer", { infant: true, headwear: "none" }, null, "female"], ["kyoto", 1800, "farmer", { infant: true, headwear: "wrap" }, null, "female"],
      ["london", 1350, "farmer", { hood: "down", headwear: "none", cloakColor: "#7a2a2a" }, null, "male"],
      ["paris", 2009, "student", { garment: "shirt", hood: "down", headwear: "none" }, null, "male"],
      ["london", 1640, "soldier", { sidearm: "sword" }, null, "male"],
      ["konya", 1600, "soldier", { sidearm: "sabre" }, null, "male"],
      ["kyoto", 1700, "retainer", { sidearm: "katana" }, null, "male"],
      ["java", 1600, "trader", { sidearm: "kris" }, null, "male"],
      ["london", 1450, "carpenter", { sidearm: "dagger" }, null, "male"],
    ] as const).map(([id, year, role, patch, adorn, sex], i) => {
      const c = generateCharacter(settingFor(places.find((p: any) => p.id === id), year), "doll-review", `show-${i}`, 34, role, undefined, undefined, sex);
      const a = dressed(c, patch);
      return adorn ? { ...a, adornment: { ...(a.adornment ?? {}), ...adorn } } : a;
    });
    const frame = document.createElement("canvas");
    frame.width = frame.height = 80;
    const fc = frame.getContext("2d")!;
    const sprite = (a: any, facing: number, pose = "idle", f = 0) => {
      drawCharacterG(fc, a, [0, 1, 1, 2, 2, 2, 3, 3][facing], pose, f, undefined, facing, "neutral");
      return frame;
    };
    const facings = [4, 3, 2, 1, 0, 7, 6, 5];
    const S = 3, cw = 46 * S, ch = 52 * S;
    const paint = (cols: number, rows: number, bg = "#9aa58c") => {
      const c = document.createElement("canvas");
      c.width = cols * cw; c.height = rows * ch;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
      return [c, ctx] as const;
    };
    const cell = (ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, col: number, row: number) => {
      ctx.drawImage(src, 17, 27, 46, 52, col * cw, row * ch, cw, ch);
    };
    const [ab, abx] = paint(8, people.length);
    people.forEach((a: any, row: number) => facings.forEach((f, i) => cell(abx, sprite(a, f), i, row)));
    // Walks and a run, three facings.
    // The third walker wears something short, so the legs show.
    const short = people.find((a: any) => ["shirt", "suit", "tunic", "none", "loincloth"].includes(a.wearing.garment)) ?? people[1];
    // Walkers dressed to show what swings: feather, fez tassel, hat ribbon, drop earrings, neckerchief, watch chain.
    const base = people.find((a: any) => a.wearing.garment === "shirt" || a.wearing.garment === "suit") ?? people[1];
    // Then what hangs and swings: sword, sabre run, katana, shawl from behind, the hood's liripipe, a hoodie.
    const trims = ([
      [{ headwear: "brimmed", hatTrim: "feather", headColor: "#2a2630" }, 3], [{ headwear: "fez", headColor: "#a82a2a" }, 3],
      [{ headwear: "brimmed", hatTrim: "ribbon", headColor: "#d8c48a" }, 2], [{ headwear: "none", neckwear: "neckerchief" }, 3], [{ garment: "suit", headwear: "bowler" }, 3],
      [{ garment: "coat", front: "open", waistcoat: "figured", sidearm: "sword", headwear: "none" }, 3], [{ sidearm: "sabre", headwear: "none" }, 2, "run"],
      [{ sidearm: "katana", headwear: "none" }, 3], [{ shawl: "fringed", headwear: "none" }, 0], [{ hood: "down", headwear: "none", garment: "tunic" }, 1],
      [{ garment: "shirt", hood: "down", headwear: "none" }, 4],
    ] as [any, number, string?][]).map(([patch, f, pose], i) =>
      [{ ...base, wearing: { ...base.wearing, ...patch }, adornment: i === 3 ? { ...(base.adornment ?? {}), ears: "drop" } : base.adornment }, f, pose ?? "walk"] as const);
    const [walk, wx] = paint(8, 11 + trims.length);
    trims.forEach(([a, f, pose], p) => {
      for (let k = 0; k < 8; k++) cell(wx, sprite(a, f, pose, k), k, 11 + p);
    });
    [people[0], people[5], short].forEach((a: any, p: number) => [4, 3, 2].forEach((f, i) => {
      for (let k = 0; k < 8; k++) cell(wx, sprite(a, f, i === 2 && p === 1 ? "run" : "walk", k), k, p * 3 + i);
    }));
    // Idle's four frames, then talk's, front and three-quarter.
    for (const [row, pose] of [[9, "idle"], [10, "talk"]] as const)
      for (const [i, f] of [4, 3].entries()) for (let k = 0; k < 4; k++) cell(wx, sprite(short, f, pose, k), i * 4 + k, row);
    // Every garment, then every headwear, front and three-quarter.
    const kits = [
      ...garments.map((g: string, i: number) => ({ ...people[(i * 3) % people.length], wearing: { ...people[(i * 3) % people.length].wearing, garment: g, headwear: "none", cloak: false, mantle: false } })),
      ...headwear.map((h: string, i: number) => ({ ...people[(i * 5 + 1) % people.length], wearing: { ...people[(i * 5 + 1) % people.length].wearing, headwear: h, headColor: undefined } })),
    ];
    const [kitSheet, kx] = paint(16, Math.ceil(kits.length / 8));
    kits.forEach((a: any, i: number) => {
      cell(kx, sprite(a, 4), (i % 8) * 2, Math.floor(i / 8));
      cell(kx, sprite(a, 3), (i % 8) * 2 + 1, Math.floor(i / 8));
    });
    const [dress, dx] = paint(16, Math.ceil(showcase.length / 4));
    showcase.forEach((a: any, i: number) => [4, 3, 2, 0].forEach((f, j) => cell(dx, sprite(a, f), (i % 4) * 4 + j, Math.floor(i / 4))));
    // A crowd on paving at twice native size.
    const crowd = document.createElement("canvas");
    crowd.width = 720; crowd.height = 400;
    const cx = crowd.getContext("2d")!;
    cx.imageSmoothingEnabled = false;
    for (let y = 0; y < 200; y += 8) for (let x = 0; x < 720; x += 8) {
      cx.fillStyle = ((x + y) / 8) % 2 ? "#b9a888" : "#b3a281"; cx.fillRect(x * 2, y * 2, 16, 16);
    }
    people.slice(0, 18).forEach((a: any, i: number) => {
      const f = [4, 3, 5, 2, 6, 4, 0, 1, 4, 7, 3, 4, 2, 5, 4, 6, 3, 4][i];
      sprite(a, f, i % 3 ? "idle" : "walk", i);
      cx.drawImage(frame, (i % 6) * 116 + (Math.floor(i / 6) % 2) * 50 - 40, Math.floor(i / 6) * 120 - 80, 160, 160);
    });
    return [ab.toDataURL(), walk.toDataURL(), kitSheet.toDataURL(), crowd.toDataURL(), dress.toDataURL()];
  });
  for (const [i, name] of ["", "-walk", "-kits", "-crowd", "-dress"].entries()) await writeDataUrl(sheets[i], out("doll" + name));
}

const presets: Record<string, (page: Page) => Promise<void>> = {
  async likeness(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { setDollStyle } = await import("/src/render/characters/doll/hybrid.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { prepareConnectedStart } = await import("/src/runtime/preparation.ts" as string);
      const { Runtime } = await import("/src/runtime/session.ts" as string);
      const at = (id: string, year: number) => settingFor(places.find((p: any) => p.id === id), year);
      const runtime = new Runtime(await prepareConnectedStart({ ...at("london", 1400), role: "tailor" }, "sprite-audit"), { cacheTerrain: false });
      const drawn = (c: any) => runtime.appearanceFor(c);
      const resident = (place: string, year: number, id: number) => {
        const age = [8, 19, 37, 53, 72, 28][id % 6];
        const c = generateCharacter(at(place, year), "wardrobe-review", String(id), age);
        return { ...c, age, id: String(id), kind: "human" };
      };
      const e = resident("paris", 2010, 3), jacketOff = { ...e.worn, layer: undefined };
      const player = runtime.engine.state.player, mother = runtime.engine.state.actors.find((a: any) => a.id === "player-member-0");
      const kadi = resident("timbuktu", 1500, 5), child = resident("kyoto", 1850, 0), adult = drawn(player);
      const people = [
        [e.name, "Paris, 2010 · as dressed", drawn(e)],
        [e.name, "Jacket off", drawn({ ...e, worn: jacketOff })],
        [e.name, "Jacket and glasses off", drawn({ ...e, worn: { ...jacketOff, eyes: undefined } })],
        [player.name, "London, 1400 · player", adult],
        [mother.name, "London · household", drawn(mother)],
        [kadi.name, "Niger bend, 1500 · crest and comb", drawn(kadi)],
        ...([["ur", -1749, 15, "Ur · unsewn wrap"], ["beijing", 1400, 8, "Beijing · leather belt"], ["kyoto", 1850, 3, "Kyoto · obi"]] as const)
          .map(([place, year, id, label]) => { const c = resident(place, year, id); return [c.name, label, drawn(c)]; }),
        [child.name, "Kyoto · child", drawn(child)],
        [player.name, "Seated fit · wheelchair", { ...adult, hurt: "wheelchair" }],
        [player.name, "Standing fit · crutch", { ...adult, hurt: "crutch" }],
      ];
      setDollStyle("c");
      const s = document.createElement("canvas"), c = document.createElement("canvas");
      s.width = 936; s.height = 614; c.width = c.height = 80;
      const p = s.getContext("2d")!, fc = c.getContext("2d")!; p.imageSmoothingEnabled = false;
      p.fillStyle = "#f1efe6"; p.fillRect(0, 0, s.width, s.height);
      p.fillStyle = "#28392f"; p.font = "bold 21px system-ui"; p.fillText("People and their clothes", 16, 29);
      p.font = "14px system-ui"; p.fillText("Default game art at 2×. Front, profile, moving and from behind.", 16, 52);
      people.forEach(([name, label, a], i) => {
        const x = 12 + i % 3 * 306, y = 66 + Math.floor(i / 3) * 136;
        p.fillStyle = i % 2 ? "#dfe2d5" : "#d6ddce"; p.fillRect(x, y, 300, 130);
        p.fillStyle = "#28392f"; p.font = "bold 14px system-ui"; p.fillText(name, x + 9, y + 19);
        p.font = "12px system-ui"; p.fillText(label, x + 9, y + 36);
        [4, 2, 3, 0].forEach((v, j) => {
          drawCharacterG(fc, a, v === 0 ? 0 : v === 4 ? 2 : 1, j === 2 ? (i < 3 ? "run" : "walk") : "idle", j === 2 ? 2 : 0, undefined, v);
          p.drawImage(c, 20, 36, 40, 44, x + j * 73 + 1, y + 39, 80, 88);
        });
      });
      runtime.dispose();
      return s.toDataURL();
    });
    await writeDataUrl(sheet, out("likeness"));
  },

  async "readme-pair"(page) {
    await characterLab(page, { paused: true });
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { composeWearing } = await import("/src/core/wearing.ts" as string);
      const { wearableItems } = await import("/src/content/characters/wearables.ts" as string);
      const { parseCloth } = await import("/src/content/characters/wardrobe/cloth.ts" as string);
      const where = [["rome", 100, "Rome"], ["london", 1200, "London"], ["kyoto", 1850, "Kyoto"],
        ["timbuktu", 1400, "Timbuktu"], ["delhi", 1600, "Delhi"], ["cusco", 1400, "Cusco"]] as const;
      const people = where.flatMap(([id, year, label], i) => {
        const setting = settingFor(places.find((p: any) => p.id === id), year);
        return ["female", "male"].map((sex, k) => {
          const age = [24, 38, 62, 30][(i + k) % 4];
          const c = generateCharacter(setting, "readme", `person-${i}-${k}`, age, undefined, undefined, undefined, sex);
          const appearance = { ...c.appearance, wearing: composeWearing(c.appearance.wearing, c.worn,
            (x: string) => (wearableItems as any)[x] ?? (wearableItems as any)[parseCloth(x)?.base]) };
          return { appearance, age, label: `${label} · ${year} CE` };
        });
      });
      const W = 216, H = 192, cols = 3;
      const sheets = ["sprites", "portraits"].map((kind) => {
        const canvas = document.createElement("canvas");
        canvas.width = cols * W; canvas.height = Math.ceil(people.length / cols) * H;
        const ctx = canvas.getContext("2d")!;
        ctx.imageSmoothingEnabled = false;
        people.forEach(({ appearance, age, label }, i) => {
          const x = (i % cols) * W, y = Math.floor(i / cols) * H;
          ctx.fillStyle = "#1c2233"; ctx.fillRect(x, y, W, H);
          if (kind === "sprites") {
            const frame = document.createElement("canvas"); frame.width = frame.height = 80;
            const fc = frame.getContext("2d")!;
            [4, 3].forEach((facing, j) => {
              drawCharacter(fc, appearance, 2, j ? "walk" : "idle", j ? 2 : 0, undefined, facing, "neutral");
              ctx.drawImage(frame, 18, 25, 44, 55, x + 20 + j * 88, y + 40, 88, 110);
            });
          } else {
            const portrait = document.createElement("canvas"); portrait.width = 64; portrait.height = 80;
            drawSculptedPortrait(portrait.getContext("2d")!, appearance, age);
            ctx.drawImage(portrait, x + 44, y + 6, 128, 160);
          }
          ctx.fillStyle = "#ddd7c7"; ctx.font = "13px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(label, x + W / 2, y + 181);
        });
        return canvas.toDataURL();
      });
      return sheets;
    });
    for (const [i, name] of ["sprites", "portraits"].entries())
      await writeDataUrl(sheets[i], `docs/images/${name}.png`);
  },
  /** The README's sprite sheet: game-renderer people from twelve places and dates. */
  async readme(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const where = [["rome", 100], ["london", 1200], ["kyoto", 1200], ["timbuktu", 1400], ["cusco", 1400], ["rome", 1500],
        ["london", 1750], ["kyoto", 1850], ["timbuktu", 1850], ["cusco", 1700], ["rome", 1900], ["london", 1900]];
      const who: [number, string][] = [[34, "male"], [30, "female"], [62, "male"], [9, "female"]];
      // Two places a row at the portrait sheet's near-square aspect, so the README pair line up.
      const CW = 36, CH = 50, W = CW * 3 + 12, H = CH * 3, LABEL = 22, COL = who.length * W + 24;
      const sheet = document.createElement("canvas");
      sheet.width = 2 * COL; sheet.height = (where.length / 2) * (H + LABEL) + 8;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#8a9a6a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      where.forEach(([id, year], i) => {
        const place = places.find((p: any) => p.id === id);
        const setting = settingFor(place, year);
        const x = (i % 2) * COL + 12, y = Math.floor(i / 2) * (H + LABEL) + 4;
        ctx.fillStyle = "#2a2a1e"; ctx.font = "14px monospace";
        ctx.fillText(`${place.name ?? id}, ${year}`, x, y + 15);
        who.forEach(([age, sex], c) => {
          const look = generateCharacter(setting, "readme", `${id}-${year}-${c}`, age, undefined, undefined, undefined, sex).appearance;
          const body = document.createElement("canvas"); body.width = body.height = 80;
          drawCharacter(body.getContext("2d")!, look, 2, "idle", 0);
          ctx.drawImage(body, 22, 30, CW, CH, x + c * W, y + LABEL, CW * 3, H);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("readme"));
  },
  /** Families (head, partner, then three children) and one face under each body record. */
  async family(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { inheritLikeness } = await import("/src/core/character.ts" as string);
      const where = [["rome", 100], ["kyoto", 1850], ["timbuktu", 1400], ["london", 1200], ["cusco", 1400]];
      const rows = where.map(([id, year], i) => {
        const setting = settingFor(places.find((p: any) => p.id === id), year);
        const gen = (who: string, age: number, sex: string) => generateCharacter(setting, "family-review", who, age, undefined, undefined, undefined, sex).appearance;
        const head = { ...gen(`h${i}`, 44, "male"), lineage: `family-${i}` };
        const partner = gen(`p${i}`, 40, "female");
        const kids = [[16, "female"], [12, "male"], [7, "female"]].map(([age, sex], k) =>
          [inheritLikeness(gen(`c${i}-${k}`, age as number, sex as string), [head, partner], "family-review", `c${i}-${k}`), age]);
        const stranger = gen(`s${i}`, 16, "female");
        return [[head, 44], [partner, 40], ...kids, [stranger, 16]];
      });
      const base = rows[0][1][0];
      const records = [{}, { gaunt: 2 }, { tired: true }, { pale: true }, { sun: 2 }, { soot: true }, { injury: "burned skin" }, { injury: "torn arm" },
        { injury: "injured leg" }, { scars: ["burned skin", "injured leg"] }, { scars: ["torn arm"], sun: 2 },
        { sick: "fever" }, { sick: "rash" }, { sick: "pallor" }];
      const cols = Math.max(6, records.length), W = 192, H = 240;
      const sheet = document.createElement("canvas");
      sheet.width = cols * (W + 6); sheet.height = (rows.length + 1) * (H + 6);
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      const cell = (a: any, age: number, x: number, y: number, bg = "#2a3a78") => {
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, a, age);
        ctx.fillStyle = bg; ctx.fillRect(x, y, W, H);
        ctx.drawImage(c, x, y, W, H);
      };
      rows.forEach((row, r) => row.forEach(([a, age]: any, c: number) => cell(a, age, c * (W + 6), r * (H + 6), c === 5 ? "#4a2a3a" : "#2a3a78")));
      records.forEach((record, c) => cell({ ...base, wearing: { ...base.wearing, garment: c === 10 ? "none" : base.wearing.garment }, record }, 44, c * (W + 6), rows.length * (H + 6)));
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("family"));
  },
  async "portrait-jaw"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { characterAppearance } = await import("/src/content/characters/generate.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const rows = [["london", "female"], ["konya", "male"], ["beijing", "female"], ["timbuktu", "male"]] as const;
      const sheet = document.createElement("canvas"); sheet.width = 1024; sheet.height = 1376;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([id, sex], row) => {
        const s = settingFor(places.find((p: any) => p.id === id), 2026);
        const a = characterAppearance(s, "portrait-age-review", `person-${row}`, 20, undefined, sex);
        a.hair = sex === "female" ? "bob" : "cropped"; a.beard = "none";
        a.face = { ...a.face, hairTexture: "straight" };
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        [[30, 1], [30, 0], [70, 1], [70, 0]].forEach(([age, turn], col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, a, age, { turn });
          ctx.drawImage(c, col * 256, row * 344, 256, 320);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "14px sans-serif"; ctx.fillText(`Age ${age} · ${turn ? "three-quarter" : "front"}`, col * 256 + 12, row * 344 + 338);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-jaw"));
  },
  async "portrait-hair"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { characterAppearance } = await import("/src/content/characters/generate.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const rows = [["london", "female"], ["konya", "male"], ["beijing", "female"], ["timbuktu", "male"]] as const;
      const sheet = document.createElement("canvas"); sheet.width = 1344; sheet.height = 1056;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([id, sex], row) => {
        const s = settingFor(places.find((p: any) => p.id === id), 2026);
        const a = characterAppearance(s, "portrait-age-review", `person-${row}`, 20, undefined, sex);
        a.beard = "none";
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        const short = sex === "female" ? "bob" : "cropped";
        const treatments = [[short, "straight"], [short, "wavy"], [short, "curly"], [short, "coiled"], ["long", "straight"], ["braid", "wavy"], ["curls", "coiled"]];
        treatments.forEach(([hair, hairTexture], col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, { ...a, hair, face: { ...a.face, hairTexture } }, 30, { turn: row < 2 ? 1 : 0 });
          ctx.drawImage(c, col * 192, row * 264, 192, 240);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif";
          ctx.fillText(`${hairTexture} · ${hair}`, col * 192 + 8, row * 264 + 256);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-hair"));
  },
  async "portrait-age"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { characterAppearance } = await import("/src/content/characters/generate.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const rows = [["london", "female"], ["konya", "male"], ["beijing", "female"], ["timbuktu", "male"]] as const;
      const sheet = document.createElement("canvas"); sheet.width = 1024; sheet.height = 1376;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([id, sex], row) => {
        const s = settingFor(places.find((p: any) => p.id === id), 2026);
        const a = characterAppearance(s, "portrait-age-review", `person-${row}`, 20, undefined, sex);
        a.hair = row === 0 ? "bob" : "cropped"; a.beard = "none";
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        [20, 40, 60, 80].forEach((age, col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, a, age, { turn: row < 2 ? 1 : 0 });
          ctx.drawImage(c, col * 256, row * 344, 256, 320);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "14px sans-serif"; ctx.fillText(`Age ${age}`, col * 256 + 12, row * 344 + 338);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-age"));
  },
  async "portrait-brow-connections"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { characterAppearance } = await import("/src/content/characters/generate.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const sheet = document.createElement("canvas"); sheet.width = 768; sheet.height = 1056;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      for (let row = 0; row < 4; row++) {
        const s = settingFor(places.find((p: any) => p.id === (row < 2 ? "konya" : "delhi")), 2026);
        const a = characterAppearance(s, "brow-connection-review", `person-${row}`, 30, undefined, row % 2 ? "male" : "female");
        a.hair = "cropped"; a.beard = "none"; a.injuryScar = { kind: "none", side: -1 };
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        (["none", "partial", "joined"] as const).forEach((browConnection, col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, { ...a, browConnection }, 30, { turn: row < 2 ? 1 : 0 });
          ctx.drawImage(c, col * 256 + 32, row * 264, 192, 240);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif";
          ctx.fillText(`${row < 2 ? "West" : "South"} Asian ${row % 2 ? "man" : "woman"} · ${browConnection}`, col * 256 + 12, row * 264 + 256);
        });
      }
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-brow-connections"));
  },
  async "portrait-backgrounds"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { characterAppearance } = await import("/src/content/characters/generate.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const cases = [["london", "European"], ["beijing", "East Asian"], ["konya", "West Asian"], ["delhi", "South Asian"], ["timbuktu", "West African"], ["cusco", "Andean"]];
      const sheet = document.createElement("canvas"); sheet.width = 1152; sheet.height = 1056;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      for (let row = 0; row < 4; row++) cases.forEach(([id, label], col) => {
        const s = settingFor(places.find((p: any) => p.id === id), 2026);
        const a = characterAppearance(s, "portrait-background-review", `person-${row}`, 30, undefined, row % 2 ? "male" : "female");
        a.beard = "none"; a.injuryScar = { kind: "none", side: -1 };
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, a, 30, { turn: row < 2 ? 1 : 0 });
        ctx.drawImage(c, col * 192, row * 264, 192, 240);
        ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif"; ctx.fillText(label, col * 192 + 10, row * 264 + 256);
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-backgrounds"));
  },
  async "portrait-eye-detail"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const cases = [
        ["Default", "default", "default", false], ["Larger iris", "large", "default", false],
        ["Larger pupil", "default", "large", false], ["Lower lashes", "default", "default", true],
        ["Combined", "large", "large", true],
      ] as const;
      const sheet = document.createElement("canvas"); sheet.width = 960; sheet.height = 792;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      for (let row = 0; row < 3; row++) {
        const a = generateAppearance("jewelry-scar-review", row === 1 ? 7 : 4, 36, { sex: row === 1 ? "male" : "female" });
        a.hair = "cropped"; a.beard = "none"; a.injuryScar = { kind: "none", side: -1 }; a.eyeAlignment = "aligned";
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        cases.forEach(([label, irisSize, pupilSize, lowerLashes], col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, { ...a, eyeDetail: { irisSize, pupilSize, lowerLashes } }, 36, { turn: row === 2 ? 0 : 1 });
          ctx.drawImage(c, col * 192, row * 264, 192, 240);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif"; ctx.fillText(label, col * 192 + 10, row * 264 + 256);
        });
      }
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-eye-detail"));
  },
  async "portrait-eye-alignment"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const sheet = document.createElement("canvas"); sheet.width = 768; sheet.height = 1032;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      for (let row = 0; row < 3; row++) {
        const a = generateAppearance("jewelry-scar-review", row === 1 ? 7 : 4, 36, { sex: row === 1 ? "male" : "female" });
        a.hair = "cropped"; a.beard = "none"; a.injuryScar = { kind: "none", side: -1 };
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        (["inward", "aligned", "outward"] as const).forEach((eyeAlignment, col) => {
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, { ...a, eyeAlignment, eyeDetail: { irisSize: "default", pupilSize: "default", lowerLashes: false } }, 36, { turn: row === 2 ? 0 : 1 });
          ctx.drawImage(c, col * 256, row * 344, 256, 320);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif";
          ctx.fillText(["Slightly inward · 10%", "Normal · 89%", "Slightly outward · 1%"][col], col * 256 + 12, row * 344 + 336);
        });
      }
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-eye-alignment"));
  },
  async "portrait-jewelry-scars"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const cases = [
        ["Hoops", {}, { ears: "hoop" }], ["Drops", {}, { ears: "drop", metal: "silver" }],
        ["Chain + pendant", { necklace: true, neckStyle: "chain" }, {}],
        ["Bead necklace", { necklace: true, neckStyle: "beads" }, {}],
        ["Nose ring", {}, { nose: "ring" }],
        ["Brow cut", {}, {}, "brow"], ["Cheek seam", {}, {}, "cheek"],
        ["Temple cut", {}, {}, "temple"], ["Split lip", {}, {}, "lip"], ["Healed burn", {}, {}, "burn"],
      ] as const;
      const sheet = document.createElement("canvas"); sheet.width = 960; sheet.height = 528;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      cases.forEach(([label, wearing, adornment, scar], i) => {
        const a = generateAppearance("jewelry-scar-review", i < 5 ? 4 : 7, 36, { sex: i < 5 ? "female" : "male" });
        a.hair = "cropped"; a.beard = "none";
        a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false, ...wearing };
        a.adornment = { ears: "none", nose: "none", marks: "none", metal: "gold", ...adornment };
        a.injuryScar = { kind: scar ?? "none", side: -1 };
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, a, 36);
        const x = (i % 5) * 192, y = Math.floor(i / 5) * 264;
        ctx.drawImage(c, x, y, 192, 240);
        ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif"; ctx.fillText(label, x + 10, y + 256);
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-jewelry-scars"));
  },
  async "portrait-adornment"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const a = generateAppearance("portrait-adornment", 4, 32, { sex: "female" });
      a.hair = "cropped"; a.beard = "none";
      a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78", earrings: false, necklace: false, eyewear: "none", cloak: false, mantle: false };
      a.adornment = { ears: "none", nose: "none", marks: "none", metal: "gold" };
      const cases = [
        ["Plain", {}, {}], ["Worn earrings", { earrings: true }, {}],
        ["Hoop + nose ring", {}, { ears: "hoop", nose: "ring" }],
        ["Chain over coat", { necklace: true, neckStyle: "chain", garment: "coat" }, {}],
        ["Beads over shirt", { necklace: true, neckStyle: "beads", garment: "shirt" }, {}],
        ["Painted cheek lines", {}, { marks: "cheek-lines", markStyle: "paint" }],
        ["Inked chin lines", {}, { marks: "chin-lines", markStyle: "ink" }],
        ["Raised cheek marks", {}, { marks: "cheek-block", markStyle: "scar" }],
      ] as const;
      const sheet = document.createElement("canvas"); sheet.width = 1024; sheet.height = 576;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      cases.forEach(([label, wearing, adornment], i) => {
        const look = { ...a, wearing: { ...a.wearing, ...wearing }, adornment: { ...a.adornment, ...adornment } };
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, look, 32);
        const f = document.createElement("canvas"); f.width = f.height = 80;
        drawCharacterG(f.getContext("2d")!, look, 2, "idle", 0, undefined, 3, "neutral");
        const x = (i % 4) * 256, y = Math.floor(i / 4) * 288;
        ctx.drawImage(c, x + 64, y + 8, 192, 240);
        ctx.drawImage(f, 22, 27, 36, 52, x, y + 104, 64, 92);
        ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif"; ctx.fillText(label, x + 8, y + 270);
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-adornment"));
  },
  async "portrait-personality"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const { restingPortraitPoseOf } = await import("/src/core/persona.ts" as string);
      const profiles = [
        ["Balanced", {}], ["Warm / sociable", { agreeableness: 80, extraversion: 80 }],
        ["Curious", { openness: 85 }], ["Anxious", { neuroticism: 85 }],
        ["Diligent / reserved", { conscientiousness: 85, openness: 20, extraversion: 20 }],
      ] as const;
      const sheet = document.createElement("canvas"); sheet.width = 960; sheet.height = 536;
      const ctx = sheet.getContext("2d")!; ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      (["female", "male"] as const).forEach((sex, row) => {
        const a = generateAppearance("portrait-personality", 4, 32, { sex });
        a.hair = "cropped"; a.beard = "none"; a.wearing = { ...a.wearing, headwear: "none", garment: "tunic", color: "#556f78" };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        a.face = { ...a.face!, brows: "straight" };
        profiles.forEach(([label, patch], col) => {
          const stats = { strength: 50, agility: 50, endurance: 50, wit: 50, openness: 50, conscientiousness: 50, extraversion: 50, agreeableness: 50, neuroticism: 50, ...patch };
          const c = document.createElement("canvas"); c.width = 64; c.height = 80;
          drawSculptedPortrait(c.getContext("2d")!, { ...a, restingPose: restingPortraitPoseOf(stats) }, 32);
          ctx.drawImage(c, col * 192, row * 268, 192, 240);
          ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif";
          ctx.fillText(label, col * 192 + 10, row * 268 + 256);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-personality"));
  },
  async "portrait-eyes-nose"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { generateAppearance } = await import("/src/core/character.ts" as string);
      const sheet = document.createElement("canvas");
      sheet.width = 768; sheet.height = 672;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      const noses = ["straight", "aquiline", "broad", "snub", "flat", "hooked"] as const;
      const skins = ["#d6a46e", "#bc8a62", "#704631", "#e0b58a", "#9e7250", "#c39770"];
      for (let i = 0; i < 6; i++) {
        const age = [30, 45, 28, 9, 38, 68][i];
        const a = generateAppearance("portrait-polish", i, age);
        a.physique = { ...a.physique!, sex: i % 2 === 0 ? "female" : "male" };
        a.skin = skins[i]; a.hair = (["cropped", "original", "curls", "cropped", "long", "topknot"] as const)[i]; a.beard = "none";
        a.wearing = { ...a.wearing, headwear: i === 0 ? "turban" : "none", headColor: "#a66d49", earrings: false, eyewear: "none" };
        a.adornment = { ears: "none", nose: "none", marks: "none" };
        a.face = { ...a.face!, nose: noses[i] };
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, a, age, { turn: i === 4 ? 0 : 1 });
        const x = (i % 3) * 256, y = Math.floor(i / 3) * 336;
        ctx.drawImage(c, x, y, 256, 320);
        ctx.fillStyle = "#c8bc9c"; ctx.font = "12px sans-serif";
        ctx.fillText(`${a.physique.sex} · ${noses[i]} · age ${age}`, x + 12, y + 330);
      }
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("portrait-eyes-nose"));
  },
  /** Western dress from the bowler to the end of the hat: sprite and portrait, women and men, by decade. */
  async "modern-dress"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const where = [["london", 1895], ["paris", 1912], ["city-chicago", 1925], ["city-anchorage", 1939], ["london", 1942], ["city-new-york", 1955], ["ahrensburg", 1991], ["city-seoul", 2001], ["city-chicago", 2015]];
      const who = [["female", 34, "Laundry Worker"], ["male", 40, undefined], ["female", 62, undefined], ["male", 26, "Factory Hand"], ["female", 22, undefined], ["male", 58, undefined]];
      const W = 96, H = 120, cell = 48 + W, cols = who.length;
      const out = document.createElement("canvas");
      out.width = cols * cell; out.height = (where.length + 2) * (H + 18);
      const ctx = out.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, out.width, out.height);
      const f = document.createElement("canvas"); f.width = f.height = 80;
      where.forEach(([id, year], r) => {
        const setting = settingFor(places.find((p: any) => p.id === id), year);
        const y = r * (H + 18);
        ctx.fillStyle = "#e6dcc4"; ctx.font = "12px monospace"; ctx.fillText(`${setting.location} ${year}`, 4, y + 12);
        who.forEach(([sex, age, role], k) => {
          const c = generateCharacter(setting, "modern-dress", `m${r}-${k}`, age, role, undefined, undefined, sex);
          const x = k * cell;
          drawCharacterG(f.getContext("2d")!, c.appearance, 2, "idle", 0, undefined, 3, "neutral");
          ctx.fillStyle = "#3a5a3a"; ctx.fillRect(x, y + 18, 48, H); ctx.drawImage(f, 22, 27, 36, 52, x, y + 30, 48, 70);
          const pc = document.createElement("canvas"); pc.width = 64; pc.height = 80;
          drawSculptedPortrait(pc.getContext("2d")!, c.appearance, age);
          ctx.fillStyle = "#2a3a78"; ctx.fillRect(x + 48, y + 18, W, H); ctx.drawImage(pc, x + 48, y + 18, W, H);
        });
      });
      // Every modern hat on the same two heads.
      const hats = ["fedora", "boater", "flat-cap", "bowler", "cloche", "kerchief", "beret", "pillbox"];
      const setting = settingFor(places.find((p: any) => p.id === "city-chicago"), 1930);
      [["female", 30, "h0"], ["male", 40, "h1"]].forEach(([sex, age, seed], r) => {
        const base = generateCharacter(setting, "modern-dress", seed, age, undefined, undefined, undefined, sex);
        const y = (where.length + r) * (H + 18);
        hats.forEach((headwear, k) => {
          const c = { ...base.appearance, wearing: { ...base.appearance.wearing, headwear, hatTrim: "none" } };
          const x = k * (W + 8);
          const pc = document.createElement("canvas"); pc.width = 64; pc.height = 80;
          drawSculptedPortrait(pc.getContext("2d")!, c, age);
          ctx.fillStyle = "#2a3a78"; ctx.fillRect(x, y + 18, W, H); ctx.drawImage(pc, x, y + 18, W, H);
        });
      });
      return out.toDataURL();
    });
    await writeDataUrl(sheet, out("modern-dress"));
  },
  /** Three people well and in each of illness's three looks: portrait above, the world sprite below. */
  async sick(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const people = [["london", 1750, 34, "female"], ["timbuktu", 1400, 40, "male"], ["kyoto", 1200, 9, "male"]].map(([id, year, age, sex], i) =>
        [generateCharacter(settingFor(places.find((p: any) => p.id === id), year), "sick-review", `s${i}`, age as number, undefined, undefined, undefined, sex as string).appearance, age]);
      const looks = [undefined, "fever", "rash", "pallor"], W = 160, H = 200, S = 160;
      const sheet = document.createElement("canvas");
      sheet.width = looks.length * people.length * (W + 6); sheet.height = H + S + 12;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      people.forEach(([a, age]: any, p: number) => looks.forEach((sick, l) => {
        const x = (p * looks.length + l) * (W + 6), look = { ...a, record: sick ? { sick } : undefined };
        const face = document.createElement("canvas"); face.width = 64; face.height = 80;
        drawSculptedPortrait(face.getContext("2d")!, look, age);
        ctx.fillStyle = "#2a3a78"; ctx.fillRect(x, 0, W, H); ctx.drawImage(face, x, 0, W, H);
        const body = document.createElement("canvas"); body.width = body.height = 80;
        drawCharacter(body.getContext("2d")!, look, 2, "idle", 0);
        ctx.fillStyle = "#3a5a3a"; ctx.fillRect(x, H + 6, W, S); ctx.drawImage(body, 26, 44, 28, 36, x + 18, H + 6, S * 0.78, S);
      }));
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("sick"));
  },
  /** A baby on the back in each mood, three mothers: five facings, then a walk seen from front and behind. */
  async baby(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const mothers = [["timbuktu", 1400, "back"], ["mongolia", 1200, "board"], ["delhi", 1600, "hip"], ["london", 1350, "arms"], ["paris", 1888, "pram"]].map(([id, year, carry], i) =>
        ({ ...generateCharacter(settingFor(places.find((p: any) => p.id === id), year), "baby-review", `m${i}`, 26, "farmer", undefined, undefined, "female").appearance, carry }));
      const moods = ["asleep", "watching", "fussing", "crying"], S = 4, cw = 40 * S, ch = 50 * S;
      const views: [number, string, number][] = [[4, "idle", 0], [3, "idle", 0], [2, "idle", 0], [1, "idle", 0], [0, "idle", 0], [4, "walk", 1], [2, "walk", 1], [2, "walk", 3], [2, "push", 1]];
      const sheet = document.createElement("canvas");
      sheet.width = views.length * cw; sheet.height = mothers.length * moods.length * ch;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      const frame = document.createElement("canvas"); frame.width = frame.height = 80;
      const fc = frame.getContext("2d")!;
      mothers.forEach((a: any, m: number) => moods.forEach((mood, r) => views.forEach(([facing, pose, f], c) => {
        ctx.fillStyle = (m + r) % 2 ? "#6f8a55" : "#78935c";
        ctx.fillRect(c * cw, (m * moods.length + r) * ch, cw, ch);
        drawCharacter(fc, { ...a, wearing: { ...a.wearing, infant: true, infantMood: mood, infantCarry: a.carry } }, [0, 1, 1, 2, 2, 2, 3, 3][facing], pose, f, undefined, facing, "neutral");
        ctx.drawImage(frame, 20, 28, 40, 50, c * cw, (m * moods.length + r) * ch, cw, ch);
      })));
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("baby"));
    const night = await page.evaluate(async () => {
      const { drawSettle, SETTLE_W: W, SETTLE_H: H } = await import("/src/ui/settle-art.ts" as string);
      const looks = [{ skin: "#5a3a28", hair: "#1c1410", cloth: "#7a2a22", wrap: "#d8a23a", head: "#c8402a" }, { skin: "#e8c4a0", hair: "#2a2020", cloth: "#c9b99a", wrap: "#5a6a8a" }];
      const frames = [{ breath: 0, sway: -1, calm: 0, stir: 0 }, { breath: 1, sway: 1, calm: 0.3, stir: 0.8 }, { breath: 0.5, sway: 0, calm: 0.6, stir: 0 }, { breath: 1, sway: 1, calm: 1, stir: 0 }];
      const sheet = document.createElement("canvas"), S = 4;
      sheet.width = frames.length * W * S; sheet.height = looks.length * H * S;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      const one = document.createElement("canvas"); one.width = W; one.height = H;
      looks.forEach((look, r) => frames.forEach((f, c) => {
        drawSettle(one.getContext("2d")!, look, { ...f, time: 1000 + c * 333 });
        ctx.drawImage(one, c * W * S, r * H * S, W * S, H * S);
      }));
      return sheet.toDataURL();
    });
    await writeDataUrl(night, out("baby-settle"));
  },
  /** Generated people in five facings and a walk, every garment and headwear,
   * a crowd at play scale, and the accessories and fibres. */
  doll: (page) => dollSheets(page),

  /** Generated people from sixteen places, then every headwear and garment, and a strip of head poses and expressions. */
  async ab(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { headwear, garments } = await import("/src/core/character.ts" as string);
      const where = [["rome", 100], ["london", 1200], ["paris", 1888], ["mongolia", 1200], ["konya", 1400], ["beijing", 1400], ["kyoto", 1850], ["delhi", 1600],
        ["java", 950], ["paris", 2009], ["timbuktu", 1400], ["ethiopia", 1400], ["cusco", 1400], ["mexico", 1450], ["polynesia", 1500], ["australia", 1400]];
      const people = where.flatMap(([id, year], i) => {
        const setting = settingFor(places.find((p: any) => p.id === id), year);
        return [0, 1].map((k) => {
          const age = [24, 38, 62, 30][(i + k) % 4];
          return [generateCharacter(setting, "portrait-review", `p-${i}-${k}`, age).appearance, age];
        });
      });
      const base = people[3][0];
      const hats = headwear.map((hw: string) => [{ ...base, wearing: { ...base.wearing, headwear: hw, headColor: "#8a5a38" } }, 30]);
      const clothes = garments.map((g: string, i: number) => [{ ...people[i % people.length][0], wearing: { ...people[i % people.length][0].wearing, garment: g, headwear: "none", cloak: false, mantle: false } }, 30]);
      const W = 192, H = 240, cols = 16;
      const cells: [any, any, number][] = [
        ...people.map(([a, age]: any) => [drawSculptedPortrait, a, age] as [any, any, number]),
        ...[...hats, ...clothes].map(([a, age]: any) => [drawSculptedPortrait, a, age] as [any, any, number]),
      ];
      const sheet = document.createElement("canvas");
      sheet.width = cols * (W + 6); sheet.height = Math.ceil(cells.length / cols) * (H + 6);
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#1c2233"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      cells.forEach(([draw, a, age], i) => {
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        draw(c.getContext("2d")!, a, age);
        const x = (i % cols) * (W + 6), y = Math.floor(i / cols) * (H + 6);
        ctx.fillStyle = "#2a3a78"; ctx.fillRect(x, y, W, H);
        ctx.drawImage(c, x, y, W, H);
      });
      return sheet.toDataURL();
    });
    const strip = await page.evaluate(async () => {
      const { drawSculptedPortrait } = await import("/src/render/portraits/sculpted.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const where = [["rome", 100], ["kyoto", 1850], ["timbuktu", 1400], ["paris", 1888], ["delhi", 1600], ["cusco", 1400]];
      const people = where.map(([id, year], i) => generateCharacter(settingFor(places.find((p: any) => p.id === id), year), "portrait-review", `p-${i}-0`, 34).appearance);
      // One row per frame: the idle turn to face the viewer, a nod, talking, then a few dialogue faces.
      const frames = [{}, { turn: 0.75 }, { turn: 0.5 }, { turn: 0.25 }, { turn: 0 }, { turn: 0, blink: 2 }, { turn: 0, mouth: 1 }, { turn: 0, mouth: 2 },
        { pitch: 1, gazeY: 1 }, { gazeY: 1 }, { expression: "laugh" }, { expression: "sad" }, { expression: "angry" }, { expression: "surprised" }, { turn: 0, expression: "smile" }, { breath: 1 }];
      const sheet = document.createElement("canvas");
      sheet.width = people.length * 192; sheet.height = frames.length * 240;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      frames.forEach((options, row) => people.forEach((a: any, col: number) => {
        const c = document.createElement("canvas"); c.width = 64; c.height = 80;
        drawSculptedPortrait(c.getContext("2d")!, a, 34, options);
        ctx.fillStyle = "#2a3a78"; ctx.fillRect(col * 192, row * 240, 192, 240);
        ctx.drawImage(c, col * 192, row * 240, 192, 240);
      }));
      return sheet.toDataURL();
    });
    await writeDataUrl(strip, out("ab-idle"));
    await writeDataUrl(sheet, out("ab"));
  },
  async expressions(page) {
    await characterLab(page);
    await page.getByLabel("Generated character variants").waitFor();
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance, generateFace } = await import("/src/core/character.ts" as string);
      const { setDollStyle } = await import("/src/render/characters/doll/hybrid.ts" as string);
      setDollStyle("c");
      const expressions = ["neutral", "smile", "soft", "serious", "concerned"];
      const rows = [
        ["Soft mouth", "soft", "#f0ceb0", 4, "idle", 0],
        ["Full mouth", "full", "#70472f", 4, "idle", 0],
        ["Wide mouth, turning", "wide", "#bd8860", 3, "idle", 0],
        ["Listening left", "narrow", "#a97143", 4, "listen", -1],
        ["Listening right", "narrow", "#a97143", 4, "listen", 1],
        ["Short nose in profile", "soft", "#f0ceb0", 2, "idle", 0],
        ["Hurt overrides resting face", "soft", "#f0ceb0", 4, "hurt", 0],
      ] as const;
      const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
      sheet.width = 1100; sheet.height = rows.length * 190;
      frame.width = frame.height = 80;
      const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c8cbc1"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([label, mouth, skin, facing, pose, gaze], row) => {
        const a = { ...originalAppearance, skin, hair: "cropped", beard: "none", head: "original", jaw: "original",
          eyeColor: "#493527", face: { ...generateFace("expressions"), nose: "short", mouth, detail: "clear" },
          wearing: { ...originalAppearance.wearing, headwear: "none", eyewear: "none" } };
        expressions.forEach((expression, col) => {
          drawCharacterG(fc, a, 2, pose, 0, undefined, facing, expression, 0, 0, gaze);
          ctx.drawImage(frame, 22, 30, 36, 48, col * 220 + 6, row * 190 + 32, 108, 144);
          ctx.drawImage(frame, 30, 36, 20, 20, col * 220 + 120, row * 190 + 62, 80, 80);
          ctx.fillStyle = "#29332f"; ctx.font = "13px monospace";
          ctx.fillText(`${label}`, col * 220 + 6, row * 190 + 15);
          ctx.fillText(expression, col * 220 + 6, row * 190 + 30);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("expressions"));
  },
  async wardrobe(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { wardrobeFor, clothFor, accessoryFor } = await import("/src/content/characters/wardrobe/index.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const groups = [
        [["Rome", "rome", 100], ["Medieval Europe", "london", 1200], ["Paris", "paris", 1888], ["Mongolia", "mongolia", 1200], ["West Asia", "konya", 1400]],
        [["China", "beijing", 1400], ["Japan", "kyoto", 1850], ["South Asia", "delhi", 1600], ["Southeast Asia", "java", 950], ["Modern Europe", "paris", 2009]],
        [["West Africa", "timbuktu", 1400], ["East Africa", "ethiopia", 1400], ["Andes", "cusco", 1400], ["Mesoamerica", "mexico", 1450], ["Pacific", "polynesia", 1500], ["Indigenous America", "great-plains-early", 1400], ["Australia", "australia", 1400]],
      ];
      return groups.map((rows, group) => {
        const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
        sheet.width = 1280; sheet.height = rows.length * 176;
        frame.width = frame.height = 80;
        const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
        rows.forEach(([label, placeId, year], row) => {
          const setting = settingFor(places.find((p: any) => p.id === placeId), year);
          for (let person = 0; person < 4; person++) {
            const age = [35, 30, 60, 9][person], sex = person === 1 ? "female" : "male", means = ["poor", "common", "wealthy", "common"][person];
            const id = `wardrobe-review-${group}-${row}-${person}`;
            const a = generateCharacter(setting, "wardrobe-review", id, age).appearance;
            a.physique = { ...a.physique, sex }; a.beard = sex === "female" || age < 13 ? "none" : a.beard;
            const wearer = { id, age, sex, means, roles: label === "Japan" && person === 1 ? ["geisha"] : [] };
            a.wearing = wardrobeFor(wearer, { year, setting }, a.wearing);
            const cloth = clothFor(wearer, { year, setting }, undefined, a.wearing.color);
            a.wearing.material = cloth.material; a.wearing.quality = cloth.quality;
            const accessory = accessoryFor(wearer, { year, setting }, a.wearing.garment);
            const prop = accessory ? iconCarriedArt(`icon:${accessory}`, (c: CanvasRenderingContext2D) => drawGarmentIcon(c, accessory, 0, 0), GARMENT_ICON) : undefined;
            for (let d = 0; d < 2; d++) {
              drawCharacterG(fc, a, 1, "walk", 2, prop, d ? 2 : 3);
              ctx.drawImage(frame, 16, 30, 48, 48, (person * 2 + d) * 160 + 8, row * 176 + 20, 144, 144);
            }
          }
          ctx.fillStyle = "#26352c"; ctx.font = "14px monospace";
          ctx.fillText(`${label} · ${year} · poor man / woman / wealthy elder / child`, 8, row * 176 + 16);
        });
        return sheet.toDataURL();
      });
    });
    for (let i = 0; i < sheets.length; i++) await writeDataUrl(sheets[i], out(`wardrobe-${i + 1}`));
  },

  guards: (page) => castSheet(page, "guards", [
    ["Athens", "athens", -400], ["Rome", "rome", 100], ["London", "london", 1100], ["London", "london", 1350], ["London", "london", 1550], ["London", "london", 1750],
    ["Konya", "konya", 1200], ["Konya", "konya", 1600], ["Delhi", "delhi", 1650], ["Beijing", "beijing", 1400], ["Kyoto", "kyoto", 1500], ["Kyoto", "kyoto", 1750],
    ["Mongolia", "mongolia", 1250], ["Timbuktu", "timbuktu", 1450], ["Ethiopia", "ethiopia", 1500], ["Mexico", "mexico", 1450], ["Cusco", "cusco", 1450], ["Polynesia", "polynesia", 1600],
  ].map(([l, p, y]) => [l as string, p as string, y as number, ["town-watchman", "town-watchman", "town-watchman", "gate-keeper"]] as const)),

  rome: (page) => castSheet(page, "rome", [
    ["Office", "rome", 50, ["senator", "consul", "eques", "general"]],
    ["Office", "rome", 50, ["pontifex", "emperor", "empress|female", "senator|male|62"]],
    ["Street", "rome", 50, ["merchant", "baker|female", "weaver|female|40", "farmer"]],
    ["Street", "rome", 50, ["scribe", "potter|male|15", "child|male|9", "child|female|9"]],
    ["Street", "rome", 50, ["trader|female|50", "trader|male|50", "porter", "fuller"]],
    ["Before", "rome", -600, ["merchant", "baker|female", "farmer", "scribe"]],
  ]),

  rulers: (page) => castSheet(page, "rulers", [
    ["Nile", "nile", -1300, ["pharaoh", "queen|female", "vizier", "high priest"]],
    ["Xi'an", "city-xian", -100, ["emperor", "minister", "farmer", "emperor|male|60"]],
    ["Beijing", "beijing", 1500, ["emperor", "mandarin", "empress|female", "merchant"]],
    ["Seoul", "city-seoul", 1600, ["king", "minister", "farmer", "merchant"]],
    ["Kyoto", "kyoto", 1000, ["emperor", "minister", "farmer", "kuge"]],
    ["Paris", "paris", 1250, ["king", "queen|female", "merchant", "farmer"]],
    ["Constantinople", "city-constantinople", 900, ["emperor", "empress|female", "merchant", "farmer"]],
    ["Persepolis", "city-persepolis", -480, ["king", "satrap", "farmer", "merchant"]],
    ["Ctesiphon", "city-ctesiphon", 500, ["shahanshah", "farmer", "merchant", "king|male|60"]],
    ["Delhi", "delhi", 1000, ["raja", "rani|female", "farmer", "merchant"]],
    ["Agra", "city-agra", 1620, ["emperor", "vizier", "farmer", "merchant"]],
    ["Istanbul", "city-istanbul", 1600, ["sultan", "vizier", "farmer", "merchant"]],
    ["Mongolia", "mongolia", 1250, ["khan", "herder", "herder", "khan|male|60"]],
    ["Timbuktu", "timbuktu", 1330, ["mansa", "minister", "trader", "farmer"]],
    ["Gondar", "city-gondar", 1650, ["negus", "farmer", "merchant", "farmer"]],
    ["Mexico", "mexico", 1500, ["tlatoani", "farmer", "merchant", "farmer"]],
    ["Cusco", "cusco", 1500, ["sapa inca", "farmer", "weaver", "herder"]],
  ]),

  // Courts with no kit of their own, dressed from the nearest one.
  nobles: (page) => castSheet(page, "nobles", [
    ["Budapest", "city-budapest", 1620, ["duke", "duchess|female", "king", "farmer"]],
    ["Kraków", "city-krakow", 1400, ["nobleman", "lady|female", "king", "merchant"]],
    ["Seoul", "city-seoul", 1600, ["yangban", "minister", "lady|female", "farmer"]],
    ["Hanoi", "city-hanoi", 1500, ["emperor", "mandarin", "farmer", "merchant"]],
    ["Angkor", "city-angkor", 1150, ["king", "noble", "queen|female", "farmer"]],
    ["Samarkand", "city-samarkand", 1400, ["emir", "khan", "merchant", "farmer"]],
    ["Kano", "city-kano", 1600, ["emir", "king", "merchant", "farmer"]],
    ["Benin City", "city-benin-city", 1600, ["king", "chief", "farmer", "merchant"]],
    ["Great Zimbabwe", "city-great-zimbabwe", 1300, ["king", "noble", "herder", "farmer"]],
    ["Kyiv", "city-kyiv", 1100, ["prince", "boyar", "farmer", "merchant"]],
    ["Iroquoia", "iroquoia", 1600, ["sachem", "farmer", "hunter", "farmer"]],
    ["Honolulu", "city-honolulu", 1780, ["ali'i", "chieftain", "fisher", "farmer"]],
    ["Bengal", "bengal", 1100, ["raja", "zamindar", "farmer", "weaver"]],
    ["Mesopotamia", "mesopotamia", -1800, ["king", "official", "farmer", "scribe"]],
    ["Ireland", "early-ireland", 300, ["king", "noble", "farmer", "herder"]],
  ]),

  gentry: (page) => castSheet(page, "gentry", [
    ["London", "london", 1600, ["landowner", "lawyer", "army-officer", "landowner|female"]],
    ["London", "london", 1850, ["landowner", "lawyer", "mill-owner", "banker"]],
    ["Beijing", "beijing", 1700, ["scholar-official", "landowner", "magistrate", "landowner|female"]],
    ["Delhi", "delhi", 1650, ["landowner", "magistrate", "banker", "lawyer"]],
    ["Konya", "konya", 1600, ["landowner", "magistrate", "lawyer", "banker"]],
    ["Kyoto", "kyoto", 1100, ["landowner", "magistrate", "army-officer", "landowner|female"]],
    ["Virginia", "virginia", 1770, ["planter", "lawyer", "army-officer", "planter|female"]],
    ["Paris", "paris", 1250, ["landowner", "magistrate", "banker", "landowner|female"]],
    ["Timbuktu", "timbuktu", 1400, ["landowner", "magistrate", "merchant", "farmer"]],
  ]),

  /** Eighteenth-century Europe from court to market: coats, waistcoats, breeches, hooped gowns. */
  georgian: (page) => castSheet(page, "georgian", [
    ["Paris", "paris", 1760, ["nobleman", "lady|female", "merchant", "market-seller|female"]],
    ["London", "london", 1770, ["landowner", "landowner|female", "lawyer", "farmer"]],
    ["Paris", "paris", 1780, ["king", "queen|female", "army-officer", "laundress|female"]],
    ["London", "london", 1740, ["banker", "merchant|female", "blacksmith", "farmer|female"]],
    ["Paris", "paris", 1775, ["duke", "duchess|female", "clerk", "baker"]],
    ["London", "london", 1785, ["lady|female|22", "landowner|male|62", "sailor", "weaver|female"]],
  ]),

  /** Ordinary people drawn the way random starts are: by the people alive in each year and place. */
  async world(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { randomStartFromDraws } = await import("/src/content/geography/random-start.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { composeWearing } = await import("/src/core/wearing.ts" as string);
      const { wearableItems } = await import("/src/content/characters/wearables.ts" as string);
      const { parseCloth } = await import("/src/content/characters/wardrobe/cloth.ts" as string);
      const cols = 12, rows = 8, S = 2, cw = 96 * S, ch = 68 * S + 30;
      const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
      sheet.width = cols * cw; sheet.height = rows * ch;
      frame.width = frame.height = 80;
      const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
      ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      let n = 0x9e3779b9;
      const next = () => ((n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0);
      for (let i = 0; i < cols * rows; i++) {
        const { setting } = randomStartFromDraws(new Uint32Array([next(), next(), next(), next()]), "realistic", `audit-${i}`);
        // The start's own seed and id, so the work drawn for this sex is worn by it.
        const c = generateCharacter(setting, `audit-${i}`, "player", [19, 27, 34, 45, 61][i % 5], setting.role);
        const a = { ...c.appearance, wearing: composeWearing(c.appearance.wearing, c.worn, (id: string) => wearableItems[id] ?? wearableItems[parseCloth(id)?.base]) };
        const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * ch;
        [[2, 4], [1, 3]].forEach(([dir, facing], j) => {
          drawCharacterG(fc, a, dir, "idle", 0, undefined, facing, "neutral");
          ctx.drawImage(frame, 16, 12, 48, 68, x0 + j * 48 * S, y0, 48 * S, 68 * S);
        });
        ctx.fillStyle = "#26352c"; ctx.font = "11px monospace";
        ctx.fillText(`${setting.location ?? ""}`.slice(0, 22) + ` ${setting.year}`, x0 + 4, y0 + 68 * S + 11);
        ctx.fillText(`${c.role}`.slice(0, 28), x0 + 4, y0 + 68 * S + 23);
      }
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("world"));
  },

  /** Ordinary people since 1970, a row per region: T-shirts, jeans, jackets, prints, and the dress regions kept. */
  modern: (page) => castSheet(page, "modern", [
    ["London", "london", 2015, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Delhi", "delhi", 2015, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Beijing", "beijing", 2015, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Mexico", "mexico", 2015, ["student|female|19", "shopkeeper", "farmer|female", "teacher|male|45"]],
    ["Timbuktu", "timbuktu", 2015, ["student|female|19", "shopkeeper", "farmer|female", "teacher|male|45"]],
    ["Java", "java", 2015, ["student|female|19", "shopkeeper", "farmer|female", "teacher|male|45"]],
    ["Konya", "konya", 2015, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Paris", "paris", 1978, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Beijing", "beijing", 1978, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Kyoto", "kyoto", 2024, ["student|female|19", "shopkeeper", "farmer|female", "teacher|male|45"]],
    ["Cusco", "cusco", 2015, ["student|male|19", "shopkeeper|female", "farmer", "teacher|female|45"]],
    ["Delhi", "delhi", 1978, ["student|female|19", "shopkeeper", "farmer|female", "teacher|male|45"]],
  ]),

  /** Cocked hats, the Qing queue, the Joseon gat, the tonsure and habits by order. */
  hats: (page) => castSheet(page, "hats", [
    ["London", "london", 1750, ["shopkeeper", "landowner", "farmer", "shopkeeper|female"]],
    ["London", "london", 1805, ["landowner", "General", "shopkeeper", "farmer"]],
    ["Beijing", "beijing", 1800, ["farmer", "merchant", "Buddhist monk", "scholar-official"]],
    ["Seoul", "city-seoul", 1750, ["farmer", "landowner", "merchant", "farmer|female"]],
    ["Paris", "paris", 1300, ["Franciscan friar", "Dominican friar", "Benedictine monk", "Cistercian monk"]],
    ["London", "london", 1400, ["Poor Clare nun|female", "priest", "Capuchin friar", "Benedictine nun|female"]],
  ]),

  /** Wimple, hennin, farthingale, capotain, falling band, crinoline, bustle; masks, börk, dastar, kamishimo, oiran. */
  silhouettes: (page) => castSheet(page, "silhouettes", [
    ["Paris", "paris", 1250, ["farmer|female", "weaver|female|40", "Poor Clare nun|female", "landowner|female"]],
    ["Paris", "paris", 1460, ["landowner|female|25", "merchant|female|30", "landowner|female|40", "weaver|female"]],
    ["London", "london", 1600, ["landowner|female", "merchant|female", "landowner", "shopkeeper"]],
    ["London", "london", 1645, ["lawyer", "merchant|female", "landowner", "shopkeeper|female"]],
    ["Paris", "paris", 1862, ["landowner|female", "shopkeeper|female", "weaver|female", "landowner"]],
    ["London", "london", 1882, ["landowner|female", "shopkeeper|female", "teacher|female", "landowner"]],
    ["Rome", "rome", 1656, ["plague doctor", "plague doctor|male|50", "physician", "landowner"]],
    ["Venice", "city-venice", 1760, ["merchant", "landowner|female", "landowner", "merchant|female"]],
    ["Istanbul", "city-istanbul", 1600, ["janissary", "janissary|male|24", "merchant", "Sikh soldier"]],
    ["Amritsar", "city-amritsar", 1800, ["Sikh soldier", "Khalsa merchant", "granthi", "farmer"]],
    ["Tokyo", "city-tokyo", 1750, ["samurai", "magistrate", "courtesan|female", "courtesan|female|19"]],
  ]),

  /** Street wraps and face veils, head-loads, the distaff, the linen cap and high waist, samurai and chair bearers. */
  everyday: (page) => castSheet(page, "everyday", [
    ["Istanbul", "city-istanbul", 1700, ["merchant|female", "weaver|female", "landowner|female", "midwife|female"]],
    ["Isfahan", "city-isfahan", 1850, ["merchant|female", "weaver|female", "landowner|female", "midwife|female"]],
    ["Algiers", "city-algiers", 1800, ["merchant|female", "weaver|female", "landowner|female", "midwife|female"]],
    ["Kabul", "city-kabul", 1900, ["merchant|female", "weaver|female", "landowner|female", "midwife|female"]],
    ["Lagos", "city-lagos", 1850, ["water-carrier|female", "street-vendor|female", "laundress|female", "farmer|female"]],
    ["Paris", "paris", 1400, ["spinner|female|40", "farmer|female|35", "weaver|female|50", "farmer|female|28"]],
    ["London", "london", 1750, ["shopkeeper|female", "farmer|female", "landowner|female", "laundress|female"]],
    ["Paris", "paris", 1810, ["landowner|female|24", "shopkeeper|female", "merchant|female", "farmer|female"]],
    ["Tokyo", "city-tokyo", 1750, ["samurai", "samurai|male|45", "merchant", "palanquin-bearer"]],
    ["London", "london", 1760, ["sedan-chairman", "sedan-chairman|male|40", "shopkeeper", "landowner"]],
  ]),

  /** Standing soldiers before 1870, their officers and followers, and age-set warriors. */
  soldiers: (page) => castSheet(page, "soldiers", [
    ["Rome", "rome", 100, ["soldier", "soldier|male|24", "army-officer", "veteran|male|55"]],
    ["Paris", "paris", 1400, ["soldier", "soldier|male|24", "army-officer", "soldier|male|35"]],
    ["London", "london", 1750, ["soldier", "soldier|male|24", "army-officer", "veteran|male|60"]],
    ["Berlin", "city-berlin", 1760, ["soldier", "soldier|male|24", "army-officer", "sutler|female"]],
    ["Paris", "paris", 1810, ["soldier", "soldier|male|24", "army-officer", "soldier|male|35"]],
    ["Vienna", "city-vienna", 1800, ["soldier", "soldier|male|24", "army-officer", "soldier|male|30"]],
    ["Istanbul", "city-istanbul", 1700, ["soldier", "soldier|male|24", "army-officer", "soldier|male|40"]],
    ["Delhi", "delhi", 1650, ["soldier", "soldier|male|24", "army-officer", "sutler"]],
    ["Beijing", "beijing", 1750, ["soldier", "soldier|male|24", "army-officer", "soldier|male|40"]],
    ["Maasai", "maasai", 1850, ["young-warrior|male|18", "young-warrior|male|22", "young-warrior|male|26", "herder|male|50"]],
    ["Tenochtitlan", "mexico", 1500, ["young-warrior|male|18", "soldier", "warrior", "young-warrior|male|25"]],
    ["Plains", "great-plains-early", 1820, ["young-warrior|male|18", "young-warrior|male|24", "hunter", "young-warrior|male|28"]],
  ]),

  /** Hair by period and place; little boys in skirts; children's tufts; widows and elders. */
  hair: (page) => castSheet(page, "hair", [
    ["Rome", "rome", 100, ["weaver|female|28", "weaver|female|65", "farmer|male|30", "farmer|male|5"]],
    ["Rome", "rome", 150, ["farmer|male|30", "farmer|male|40", "weaver|female|30", "farmer|male|50"]],
    ["Heian Kyoto", "kyoto", 1000, ["landowner|female|25", "landowner|female|30", "landowner|female|20", "farmer|male|5"]],
    ["Edo Kyoto", "kyoto", 1750, ["weaver|female|18", "weaver|female|30", "weaver|male|30", "farmer|male|6"]],
    ["Beijing", "beijing", 1750, ["weaver|female|30", "weaver|female|17", "farmer|male|5", "farmer|female|7"]],
    ["Timbuktu", "timbuktu", 1850, ["herder|female|25", "herder|female|22", "herder|female|30", "herder|female|35"]],
    ["London", "london", 1750, ["landowner|male|35", "weaver|male|30", "weaver|male|50", "weaver|male|4"]],
    ["Paris", "paris", 1780, ["landowner|female|25", "landowner|male|40", "landowner|female|30", "weaver|female|70"]],
    ["London", "london", 1880, ["weaver|female|35", "weaver|male|40", "weaver|male|45", "weaver|female|68"]],
    ["Paris", "paris", 1925, ["weaver|female|22", "weaver|female|28", "weaver|male|30", "weaver|female|70"]],
    ["London", "london", 1963, ["weaver|female|22", "weaver|female|25", "weaver|female|30", "weaver|male|30"]],
    ["London", "london", 1850, ["weaver|female|70", "weaver|female|68", "farmer|male|75", "farmer|male|72"]],
  ]),

  /** Trades known by their dress, and shoes by region. */
  trades: (page) => castSheet(page, "trades", [
    ["London", "london", 1880, ["butcher", "clerk", "baker", "fisher|female|40"]],
    ["Paris", "paris", 1750, ["miller", "baker|male|30", "weaver|female|30", "farmer|male|40"]],
    ["London", "london", 1850, ["clerk|male|25", "fisher|female|30", "weaver|female|40", "butcher|male|40"]],
    ["Kyoto", "kyoto", 1750, ["weaver|female|25", "weaver|male|30", "farmer|male|40", "weaver|female|40"]],
    ["Istanbul", "city-istanbul", 1700, ["weaver|male|30", "trader|male|40", "weaver|female|30", "landowner|male|50"]],
    ["Delhi", "delhi", 1650, ["weaver|male|30", "landowner|male|40", "weaver|female|25", "farmer|male|30"]],
    ["Plains", "great-plains-early", 1820, ["hunter", "hunter|female|25", "herder|male|40", "hunter|male|20"]],
  ]),

  /** Street styles of the later twentieth century, asked for by name. */
  styles: (page) => castSheet(page, "styles", [
    ["London", "london", 1957, ["teddy boy|male|19", "teddy boy|male|22", "rocker|male|20", "clerk|male|30"]],
    ["London", "london", 1965, ["rocker|male|20", "mod|male|19", "mod|female|19", "weaver|female|20"]],
    ["San Francisco", "city-san-francisco", 1969, ["hippie|male|22", "hippie|female|20", "afro|male|24", "hippie|male|25"]],
    ["London", "london", 1978, ["punk|male|19", "punk|female|18", "skinhead|male|19", "punk|male|22"]],
    ["London", "london", 1985, ["goth|female|20", "goth|male|22", "punk|female|20", "goth|female|25"]],
    ["New York", "city-new-york", 1984, ["rapper|male|18", "b-boy|male|20", "hip hop|female|19", "rapper|male|24"]],
    ["Seattle", "city-seattle", 1993, ["grunge|male|22", "grunge|female|20", "hip hop|male|20", "hip hop|female|20"]],
    ["Kingston", "city-kingston", 1980, ["rasta|male|30", "rasta|male|22", "rasta|female|25", "rasta|male|50"]],
    ["Brazzaville", "city-brazzaville", 1990, ["sapeur|male|30", "sapeur|male|24", "sapeur|male|40", "clerk|male|30"]],
    ["Los Angeles", "city-los-angeles", 1990, ["cholo|male|20", "cholo|male|24", "hip hop|male|19", "punk|female|19"]],
    ["Tokyo", "city-tokyo", 1999, ["ganguro|female|18", "lolita|female|20", "gyaru|female|17", "punk|male|20"]],
    ["New York", "city-new-york", 2010, ["hipster|male|28", "hipster|female|27", "emo|female|17", "emo|male|17"]],
  ]),

  /** A walk cycle, side and three-quarter, for what swings: polearms, banners, pole loads, the mantle. */
  async motion(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, garmentIconFor, itemIconFor, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const cast = [["london", 1550, "town-watchman", {}], ["kyoto", 1500, "town-watchman", { backFlag: "#a8362c" }],
        ["beijing", 1400, "porter", {}], ["london", 1550, "gate-keeper", { mantle: true, hatTrim: "feather" }],
        ["london", 1350, "religious-specialist", {}], ["london", 1750, "shopkeeper", {}, "walking-cane"],
        ["london", 1750, "labourer", {}, "yoke"], ["java", 1700, "labourer", {}, "water-pole"],
        ["london", 1850, "shopkeeper", {}, "umbrella"], ["kyoto", 1750, "shopkeeper", {}, "paper-umbrella"], ["java", 1700, "labourer", {}, "banana-leaf"]] as const;
      const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
      sheet.width = 16 * 48; sheet.height = cast.length * 72; frame.width = frame.height = 80;
      const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
      ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      cast.forEach(([placeId, year, trade, patch, carry], row) => {
        const setting = settingFor(places.find((p: any) => p.id === placeId), year);
        const c = generateCharacter(setting, "motion-review", `motion-${row}`, 30, trade, undefined, undefined, "male");
        const a = { ...c.appearance, wearing: { ...c.appearance.wearing, ...patch } };
        const held = carry ?? c.heldItem;
        const prop = held ? iconCarriedArt(`icon:${held}`, (g: CanvasRenderingContext2D) => drawGarmentIcon(g, garmentIconFor(held) ?? itemIconFor(held) ?? held, 0, 0), GARMENT_ICON) : undefined;
        for (let f = 0; f < 16; f++) {
          drawCharacterG(fc, a, 1, "walk", f % 8, prop, f < 8 ? 2 : 3, "neutral");
          ctx.drawImage(frame, 16, 8, 48, 72, f * 48, row * 72, 48, 72);
        }
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("motion"));
  },

  /** Every trade's work loop at twice size: four frames three-quarter, four in profile, two head-on. */
  async work(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, garmentIconFor, itemIconFor, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const cast: [string, number, string, string, string?][] = [
        ["london", 1350, "blacksmith", "work-hammer"], ["london", 1350, "carpenter", "work-saw"], ["london", 1820, "sweeper", "work-sweep"],
        ["beijing", 1400, "scribe", "work-write"], ["london", 1550, "publican", "work-pour"], ["konya", 1600, "musician", "play-strum", "lute"],
        ["timbuktu", 1450, "musician", "play-drum", "drum"], ["mexico", 1500, "musician", "play-flute", "flute"], ["java", 1400, "religious-specialist", "pray", "beads"],
        ["mexico", 1500, "religious-specialist", "cense", "censer"], ["london", 1820, "costermonger", "call"], ["london", 1350, "cook", "work-stir"],
        ["london", 1350, "baker", "work-knead"], ["delhi", 1650, "miller", "work-pound"], ["london", 1350, "miller", "work-quern"], ["mexico", 1500, "cook", "work-grind"],
        ["kyoto", 1500, "weaver", "work-weave"], ["london", 1350, "laundress", "work-scrub"], ["delhi", 1650, "dyer", "work-rinse"], ["java", 1400, "fisherman", "work-fish"],
        ["java", 1400, "fisherman", "work-hang"], ["beijing", 1400, "farmer", "work-tend"], ["london", 1550, "shopkeeper", "work-sort"], ["london", 1550, "village-elder", "work-check"],
      ];
      const views: [number, number, number][] = [0, 1, 2, 3].map((f) => [3, f, 1] as [number, number, number])
        .concat([0, 1, 2, 3].map((f) => [2, f, 1] as [number, number, number]), [[4, 0, 2], [4, 2, 2]]);
      const urls: string[] = [];
      for (let start = 0; start < cast.length; start += 12) {
        const rows = cast.slice(start, start + 12);
        const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
        sheet.width = views.length * 96; sheet.height = rows.length * 150; frame.width = frame.height = 80;
        const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
        rows.forEach(([placeId, year, trade, pose, held], row) => {
          const setting = settingFor(places.find((p: any) => p.id === placeId), year);
          const c = generateCharacter(setting, "work-review", `work-${start + row}`, 34, trade, undefined, undefined, "male");
          const id = held ?? c.heldItem;
          const prop = id ? iconCarriedArt(`icon:${id}`, (g: CanvasRenderingContext2D) => drawGarmentIcon(g, garmentIconFor(id) ?? itemIconFor(id) ?? id, 0, 0), GARMENT_ICON) : undefined;
          views.forEach(([facing, f, dir], k) => {
            drawCharacterG(fc, c.appearance, dir, pose, f, prop, facing, "neutral");
            ctx.drawImage(frame, 16, 8, 48, 72, k * 96, row * 150, 96, 144);
          });
          ctx.fillStyle = "#26352c"; ctx.font = "12px monospace"; ctx.fillText(`${pose} · ${trade}`, 4, row * 150 + 148);
        });
        urls.push(sheet.toDataURL());
      }
      return urls;
    });
    for (let i = 0; i < sheets.length; i++) await writeDataUrl(sheets[i], out(`work-${i + 1}`));
  },

  /** Greetings, the turns of a conversation and the hand-over: each pose alone,
   * then in pairs a tile apart, to see that the hands meet. */
  async social(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, garmentIconFor, itemIconFor, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const { greetingFor } = await import("/src/content/characters/greetings.ts" as string);
      const person = (placeId: string, year: number, trade: string, n: string, sex = "male") => {
        const setting = settingFor(places.find((p: any) => p.id === placeId), year);
        return { c: generateCharacter(setting, "social-review", n, 34, trade, undefined, undefined, sex), setting };
      };
      const propOf = (id?: string) => id ? iconCarriedArt(`icon:${id}`, (g: CanvasRenderingContext2D) => drawGarmentIcon(g, garmentIconFor(id) ?? itemIconFor(id) ?? id, 0, 0), GARMENT_ICON) : undefined;
      const frame = document.createElement("canvas");
      frame.width = frame.height = 80;
      const fc = frame.getContext("2d")!;
      const sheetOf = (w: number, h: number) => {
        const sheet = document.createElement("canvas");
        sheet.width = w; sheet.height = h;
        const ctx = sheet.getContext("2d")!;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, w, h);
        return { sheet, ctx };
      };
      const greeters: [string, number, string, string?][] = [
        ["kyoto", 1500, "farmer"], ["beijing", 1400, "shopkeeper"], ["delhi", 1650, "farmer"], ["konya", 1600, "shopkeeper"],
        ["london", 1820, "shopkeeper"], ["london", 1820, "shopkeeper", "female"], ["timbuktu", 1450, "shopkeeper"], ["mesopotamia", -600, "farmer"],
      ];
      const rest: [string, number, string, string, string?][] = [
        ["london", 1350, "farmer", "clap"], ["london", 1350, "farmer", "listen"], ["london", 1350, "farmer", "fold-arms"], ["london", 1350, "shopkeeper", "gesture"],
        ["london", 1350, "shopkeeper", "shake-head"], ["london", 1350, "shopkeeper", "receive"], ["london", 1350, "farmer", "pay"],
        ["london", 1350, "guard", "halt-hand", "spear"],
        ["london", 1350, "farmer", "shiver"], ["london", 1350, "farmer", "cower"], ["london", 1350, "shopkeeper", "wipe-brow"], ["london", 1350, "shopkeeper", "fan"],
      ];
      const views: [number, number, number][] = [0, 1, 2, 3].map((f) => [3, f, 1] as [number, number, number])
        .concat([0, 1, 2, 3].map((f) => [2, f, 1] as [number, number, number]), [[4, 1, 2], [4, 2, 2]]);
      const rows = [
        ...greeters.map(([place, year, trade, sex], i) => {
          const { c, setting } = person(place, year, trade, `greet-${i}`, sex);
          return { c, pose: greetingFor(setting, sex === "female"), label: `${place} ${year}`, held: undefined as string | undefined };
        }),
        ...rest.map(([place, year, trade, pose, held], i) => ({ c: person(place, year, trade, `rest-${i}`).c, pose, label: trade, held })),
      ];
      const one = sheetOf(views.length * 96, rows.length * 150);
      rows.forEach(({ c, pose, label, held }, row) => {
        const prop = propOf(held);
        views.forEach(([facing, f, dir], k) => {
          drawCharacterG(fc, c.appearance, dir, pose, f, prop, facing, "neutral");
          one.ctx.drawImage(frame, 16, 8, 48, 72, k * 96, row * 150, 96, 144);
        });
        one.ctx.fillStyle = "#26352c"; one.ctx.font = "12px monospace"; one.ctx.fillText(`${pose} · ${label}`, 4, row * 150 + 148);
      });
      // Left faces right, right faces left, a tile and a quarter between their feet.
      const pairs: [string, number, string, string, string, string, string?][] = [
        ["london", 1350, "farmer", "pay", "shopkeeper", "receive"],
        ["london", 1350, "shopkeeper", "give", "farmer", "receive"],
        ["london", 1350, "farmer", "talk", "farmer", "listen"],
        ["london", 1350, "shopkeeper", "gesture", "farmer", "fold-arms"],
        ["london", 1350, "farmer", "pay", "guard", "receive", "spear"],
        ["kyoto", 1500, "farmer", "bow", "farmer", "bow"],
        ["beijing", 1400, "shopkeeper", "fist-salute", "farmer", "fist-salute"],
      ];
      const two = sheetOf(4 * 160, pairs.length * 150);
      pairs.forEach(([place, year, ta, pa, tb, pb, held], row) => {
        const a = person(place, year, ta, `pair-a-${row}`).c, b = person(place, year, tb, `pair-b-${row}`).c;
        for (let f = 0; f < 4; f++) {
          drawCharacterG(fc, a.appearance, 1, pa, f, undefined, 2, "neutral");
          two.ctx.drawImage(frame, 16, 8, 48, 72, f * 160 + 8, row * 150, 96, 144);
          drawCharacterG(fc, b.appearance, 3, pb, f, propOf(held), 6, "neutral");
          two.ctx.drawImage(frame, 16, 8, 48, 72, f * 160 + 8 + 52, row * 150, 96, 144);
        }
        two.ctx.fillStyle = "#26352c"; two.ctx.font = "12px monospace"; two.ctx.fillText(`${pa} / ${pb}`, 4, row * 150 + 148);
      });
      return [one.sheet.toDataURL(), two.sheet.toDataURL()];
    });
    await writeDataUrl(sheets[0], out("social"));
    await writeDataUrl(sheets[1], out("social-pairs"));
  },

  /** Arms where they are hardest to draw: across the body, up to the head and held out, in a loose
   * sleeve, a fitted one and bare, from in front, three-quarter and side on. */
  async arms(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const person = (placeId: string, year: number, trade: string) =>
        generateCharacter(settingFor(places.find((p: any) => p.id === placeId), year), "arms-review", trade, 34, trade, undefined, undefined, "male").appearance;
      const people = [person("london", 1350, "farmer"), person("london", 1820, "shopkeeper"), person("timbuktu", 1450, "farmer")];
      const poses: [string, number][] = [
        ["idle", 0], ["fold-arms", 1], ["shiver", 1], ["listen", 1], ["touch-face", 2], ["wipe-brow", 2], ["cower", 2],
        ["adjust-hat", 2], ["fan", 1], ["raise-hand", 2], ["wave", 1], ["point", 2], ["pray", 1], ["shrug", 2],
      ];
      const views: [number, number][] = [[4, 2], [3, 2], [2, 1]];
      const frame = document.createElement("canvas");
      frame.width = frame.height = 80;
      const fc = frame.getContext("2d")!;
      const c = document.createElement("canvas");
      c.width = people.length * views.length * 96; c.height = poses.length * 150;
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, c.width, c.height);
      poses.forEach(([pose, f], row) => {
        people.forEach((a, i) => views.forEach(([facing, dir], k) => {
          drawCharacterG(fc, a, dir, pose, f, undefined, facing, "neutral");
          ctx.drawImage(frame, 16, 8, 48, 72, (i * views.length + k) * 96, row * 150, 96, 144);
        }));
        ctx.fillStyle = "#26352c"; ctx.font = "12px monospace"; ctx.fillText(pose, 4, row * 150 + 148);
      });
      return c.toDataURL();
    });
    await writeDataUrl(sheet, out("arms"));
  },

  /** Clergy, officials, carriers and musicians: the street's known faces. */
  street: (page) => castSheet(page, "street", [
    ["London", "london", 1350, ["religious-specialist", "tax-collector", "scribe", "musician"]],
    ["London", "london", 1820, ["religious-specialist", "lamplighter", "chimney-sweep", "water-carrier"]],
    ["Konya", "konya", 1600, ["religious-specialist", "scribe", "water-carrier", "musician"]],
    ["Delhi", "delhi", 1650, ["religious-specialist", "tax-collector", "porter", "musician"]],
    ["Beijing", "beijing", 1400, ["religious-specialist", "scribe", "night-soil-collector", "porter"]],
    ["Kyoto", "kyoto", 1750, ["religious-specialist", "toll-keeper", "water-carrier", "musician"]],
    ["Java", "java", 1400, ["religious-specialist", "porter", "water-carrier", "musician"]],
    ["Mexico", "mexico", 1500, ["religious-specialist", "scribe", "musician", "musician"]],
    ["Timbuktu", "timbuktu", 1450, ["religious-specialist", "scribe", "musician", "porter"]],
  ]),

  /** Soldiers, doctors, money, estates and the twentieth century's work. */
  accosters: (page) => castSheet(page, "accosters", [
    ["Rome", "rome", 100, ["Latro", "Latro", "Grassator", "Pickpocket|female"]],
    ["Lyon", "city-lyon", 400, ["Bagauda", "Bagauda", "Bagauda|male|19", "Deserter"]],
    ["York", "york", 1300, ["Outlaw", "Outlaw", "Cutpurse", "Cutpurse|female"]],
    ["Bordeaux", "city-bordeaux", 1380, ["Routier", "Routier", "Routier|male|22", "Cutpurse"]],
    ["Magdeburg", "city-magdeburg", 1630, ["Marauder", "Marauder", "Marauder|male|20", "Bandit"]],
    ["London", "london", 1750, ["Highwayman", "Highwayman", "Footpad", "Press Gang Man"]],
    ["London", "london", 1862, ["Garrotter", "Garrotter", "Pickpocket", "Pickpocket|female"]],
    ["Dublin", "city-dublin", 1700, ["Rapparee", "Rapparee", "Footpad", "Pickpocket"]],
    ["Naples", "city-naples", 1863, ["Brigand", "Brigand", "Brigand|male|20", "Pickpocket"]],
    ["Seville", "city-seville", 1800, ["Bandolero", "Bandolero", "Bandolero|male|22", "Street Robber"]],
    ["Athens", "athens", 1800, ["Klepht", "Klepht", "Klepht|male|20", "Deserter"]],
    ["Belgrade", "city-belgrade", 1750, ["Haiduk", "Haiduk", "Haiduk|male|20", "Pickpocket"]],
    ["Kyoto", "kyoto", 1550, ["Mountain Bandit", "Mountain Bandit", "Mountain Bandit|male|20", "Pickpocket"]],
    ["Kyoto", "kyoto", 1800, ["Ronin", "Ronin", "Suri", "Suri|female"]],
    ["Xi'an", "city-xian", 1700, ["Bandit", "Bandit", "Bandit|male|20", "Street Robber"]],
    ["Shanghai", "city-shanghai", 1925, ["Tufei", "Tufei", "Street Robber", "Pickpocket"]],
    ["Delhi", "delhi", 1820, ["Dacoit", "Dacoit", "Dacoit|male|20", "Street Robber"]],
    ["Riyadh", "city-riyadh", 1850, ["Raider", "Raider", "Raider|male|20", "Deserter"]],
    ["Mexico City", "city-mexico-city", 1880, ["Bandido", "Bandido", "Bandido|male|20", "Street Robber"]],
    ["Recife", "city-recife", 1925, ["Cangaceiro", "Cangaceiro", "Cangaceiro|male|20", "Deserter"]],
    ["Sydney", "city-sydney", 1840, ["Bushranger", "Bushranger", "Street Robber", "Pickpocket|female"]],
    ["Denver", "city-denver", 1875, ["Road Agent", "Road Agent", "Road Agent|male|20", "Street Robber"]],
    ["Paris", "paris", 1905, ["Apache", "Apache", "Apache|male|19", "Pickpocket|female"]],
    ["New York", "city-new-york", 1990, ["Mugger", "Mugger", "Pickpocket", "Pickpocket|female"]],
  ]),
  professions: (page) => castSheet(page, "professions", [
    ["Paris", "paris", 1916, ["soldier", "soldier", "physician", "typist"]],
    ["Moscow", "area-moscow-basin", 1942, ["soldier", "guerrilla", "civil-servant", "engineer"]],
    ["Delhi", "delhi", 1920, ["soldier", "physician", "moneylender", "rickshaw-puller"]],
    ["Beijing", "beijing", 1960, ["soldier", "physician", "office-worker", "rickshaw-puller"]],
    ["Mexico City", "city-mexico-city", 1914, ["guerrilla", "guerrilla", "soldier", "notary"]],
    ["Kyoto", "kyoto", 1900, ["soldier", "courtesan", "rickshaw-puller", "banker"]],
    ["Haiti", "haiti", 1780, ["overseer", "sugar-boiler", "field-slave", "merchant"]],
    ["Java", "java", 1925, ["overseer", "rubber-tapper", "soldier", "money-changer"]],
    ["Timbuktu", "timbuktu", 1450, ["griot", "caravaneer", "money-changer", "physician"]],
    ["New York", "city-new-york", 1925, ["office-worker", "typist", "physician", "scientist"]],
    ["London", "london", 1880, ["physician", "banker", "engineer", "journalist"]],
    ["Polynesia", "polynesia", 1200, ["navigator", "navigator", "diviner", "Whale hunter"]],
    ["Eastern Arctic", "eastern-arctic", 1850, ["Whale hunter", "Whale hunter", "Whaler", "sailor"]],
    ["Niger Delta", "area-niger-delta", 1985, ["oil-worker", "oil-worker", "delivery-rider", "soldier"]],
    ["Mumbai", "city-mumbai", 2015, ["delivery-rider", "programmer", "garment-worker", "soldier"]],
    ["Benin City", "city-benin-city", 1500, ["bronze-caster", "jeweller", "diviner", "courier"]],
    ["Lagos", "area-niger-delta", 1925, ["soldier", "soldier", "physician", "merchant"]],
    ["Kenya", "area-serengeti-plain", 1955, ["guerrilla", "soldier", "soldier", "civil-servant"]],
  ]),

  async accessories(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import("/src/core/character.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
      sheet.width = 1280; sheet.height = 6 * 192; frame.width = frame.height = 80;
      const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
      ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#9aa59a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      ["walking-cane", "fan"].forEach((id, j) => {
        const prop = iconCarriedArt(`icon:${id}`, (c: CanvasRenderingContext2D) => drawGarmentIcon(c, id, 0, 0), GARMENT_ICON);
        const a = { ...originalAppearance, physique: { sex: j ? "female" : "male", mass: 0, strength: 0 },
          wearing: { ...originalAppearance.wearing, garment: j ? "open-robe" : "coat", sleeves: j ? "loose" : "long", cut: "fitted", front: j ? "cross" : "open",
            color: j ? "#755481" : "#3c414a", headwear: j ? "none" : "top-hat", headColor: "#303238", innerColor: "#e5dcc3", leggings: j ? "none" : "trousers", footwear: j ? "sandals" : "shoes", cloak: false, shoulderCloth: false, mantle: false, necklace: false, motif: "plain", belt: j ? "sash" : "none" } };
        ["idle", "walk", "run"].forEach((pose, k) => {
          const row = j * 3 + k;
          for (let f = 0; f < 8; f++) {
            drawCharacterG(fc, a, 1, pose, f, prop, k === 0 ? f : 2);
            ctx.drawImage(frame, 14, 24, 52, 54, f * 160 + 2, row * 192 + 16, 156, 162);
          }
          ctx.fillStyle = "#26352c"; ctx.font = "14px monospace"; ctx.fillText(`${id} · ${pose}`, 8, row * 192 + 187);
        });
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("accessories"));
  },

  async weapons(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { loadCarriedArt, portableProps, iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { drawGarmentIcon, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
      const { originalAppearance } = await import("/src/core/character.ts" as string);
      const art = await loadCarriedArt();
      const rows = [
        ["Bow · draw", "bow", "draw"],
        ["Spear · thrust", "spear", "spear-thrust"],
        ["Spear · throw", "spear", "spear-throw"],
        ["Stick · swing", "stick", "stick-swing"],
        ["Pitchfork · jab", "pitchfork", "pitchfork-jab"],
        ["Rake · pull", "rake", "rake-pull"],
        ["Sickle · cut", "sickle", "sickle-cut"],
        ["Scythe · sweep", "scythe", "scythe-sweep"],
        ["Shovel · dig", "shovel", "shovel-dig"],
        ["Axe · chop", "axe", "axe-chop"],
        ["Pick · strike", "pick", "pick-strike"],
        ["Knife · thrust", "tool", "knife-thrust"],
        ["Knife · carve", "tool", "carve"],
        ["Sling · whirl", "sling", "whirl"],
        ["Sling · carried", "sling", "walk"],
        ["Torch · brand", "torch", "thrust"],
      ] as const;
      const sheet = document.createElement("canvas"), frame = document.createElement("canvas");
      sheet.width = 8 * 116;
      sheet.height = rows.length * 120;
      frame.width = frame.height = 80;
      const ctx = sheet.getContext("2d")!, fc = frame.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#667c57";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([label, id, pose], row) => {
        const key = portableProps.find((p: any) => p.id === id)?.sprite;
        const held = key
          ? art.get(key)
          : iconCarriedArt(`icon:${id}`, (c: CanvasRenderingContext2D) => drawGarmentIcon(c, id, 0, 0), GARMENT_ICON);
        for (let direction = 0; direction < 2; direction++)
          for (let f = 0; f < 4; f++) {
            drawCharacter(fc, originalAppearance, direction ? 2 : 1, pose, f, held);
            ctx.drawImage(frame, 0, 0, 80, 80, (direction * 4 + f) * 116 + 8, row * 120 + 3, 100, 100);
          }
        ctx.fillStyle = "#f5e9c8";
        ctx.font = "12px monospace";
        ctx.fillText(label, 8, row * 120 + 116);
      });
      document.body.replaceChildren(sheet);
      sheet.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("weapons"));
  },
  /** The lab's own panels: the generated population and the direction sheet. */
  async lab(page) {
    await characterLab(page, { paused: true });
    await page.screenshot({ path: out("lab"), fullPage: true });
    await page
      .getByLabel("Generated character variants")
      .screenshot({ path: out("population") });
    await page
      .getByLabel("Eight direction animation sheet")
      .screenshot({ path: out("stick-sheet") });
    console.log("wrote lab, population, stick-sheet");
  },

  /** The generated population in profile: jaws, noses, hair from the side. */
  async profiles(page) {
    await characterLab(page, { paused: true });
    await page.getByLabel("Carrying", { exact: true }).selectOption("");
    await page.getByLabel("Facing", { exact: true }).selectOption("2");
    await page
      .getByLabel("Generated character variants")
      .screenshot({ path: out("profiles") });
    console.log("wrote profiles");
  },

  /** An empty-handed walk sheet, then one figure large enough to read. */
  async walk(page) {
    await characterLab(page, { paused: true });
    await page.getByLabel("Carrying", { exact: true }).selectOption("");
    await page
      .getByLabel("Eight direction animation sheet")
      .screenshot({ path: out("walk-sheet") });
    await page.getByLabel("Facing", { exact: true }).selectOption("1");
    await page.getByLabel("Zoom", { exact: true }).selectOption("8");
    await page
      .getByLabel("Animated character preview")
      .screenshot({ path: out("profile") });
    console.log("wrote walk-sheet, profile");
  },

  async cloth(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import("/src/core/character.ts" as string);
      const rows = [
        ["Robe · side walk", "robe", 0, "female", 2, "walk"],
        ["Dress · side walk", "dress", 0, "female", 2, "walk"],
        ["Skirt · side walk", "skirt", 0, "female", 2, "walk"],
        ["Robe · side run", "robe", 0, "female", 2, "run"],
        ["Dress · side run", "dress", 0, "female", 2, "run"],
        ["Robe · diagonal", "robe", 0, "male", 3, "walk"],
        ["Dress · front", "dress", 0, "female", 4, "walk"],
        ["Child · robe", "robe", -2, "male", 2, "walk"],
        ["Short · dress", "dress", -1, "female", 2, "run"],
        ["Tall · robe", "robe", 1, "male", 2, "run"],
      ] as const;
      const frame = document.createElement("canvas"), sheet = document.createElement("canvas");
      frame.width = frame.height = 80;
      const cellW = 192, cellH = 208;
      sheet.width = 8 * cellW;
      sheet.height = rows.length * cellH;
      const fc = frame.getContext("2d")!, ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#a4b0a6";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      const widths: number[][] = [];
      rows.forEach(([label, garment, height, sex, facing, pose], row) => {
        widths[row] = [];
        for (let f = 0; f < 8; f++) {
          const a = { ...originalAppearance, height, physique: { sex, strength: 50, mass: 40 },
            wearing: { ...originalAppearance.wearing, garment, footwear: "shoes", color: "#b86b48", lowerColor: "#645675", motif: "plain", belt: "none" } };
          drawCharacterG(fc, { ...a, wearing: { ...a.wearing, color: "#409567" } }, 2, pose, f, undefined, facing);
          const other = fc.getImageData(0, 0, 80, 80).data;
          drawCharacterG(fc, a, 2, pose, f, undefined, facing);
          const pixels = fc.getImageData(0, 0, 80, 80).data;
          let left = 80, right = -1;
          for (let y = 66; y < 76; y++) for (let x = 14; x < 66; x++) {
            const i = (y * 80 + x) * 4;
            if (pixels[i + 3] && pixels[i] !== other[i]) {
              left = Math.min(left, x); right = Math.max(right, x);
            }
          }
          widths[row].push(right - left + 1);
          ctx.drawImage(frame, 16, 34, 48, 46, f * cellW, row * cellH, 192, 184);
          ctx.fillStyle = "#263820";
          ctx.font = "12px monospace";
          ctx.fillText(`${label} ${f}`, f * cellW + 4, row * cellH + 202);
        }
      });
      for (const row of [0, 3])
        if (Math.max(widths[row][2], widths[row][6]) <= widths[row][0])
          throw Error(`${rows[row][0]}: hem did not spread with stride (${widths[row]})`);
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("cloth"));
  },

  async feet(page) {
    await characterLab(page);
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import("/src/core/character.ts" as string);
      const shoes = ["none", "sandals", "shoes", "boots", "sneakers"] as const;
      const rows = [
        ["Skirt front", "skirt", 0, "female", 4, "idle", 0],
        ["Skirt diagonal", "skirt", 0, "female", 3, "idle", 0],
        ["Skirt side", "skirt", 0, "female", 2, "idle", 0],
        ["Shirt back", "shirt", 0, "male", 0, "idle", 0],
        ["Short front", "shirt", -1, "female", 4, "idle", 0],
        ["Child side", "shirt", -2, "male", 2, "idle", 0],
        ["Walk side", "shirt", 0, "male", 2, "walk", 2],
        ["Walk diagonal", "skirt", 0, "female", 3, "walk", 2],
        ["Run side", "shirt", 0, "male", 2, "run", 2],
        ["Run recovery", "shirt", 0, "male", 2, "run", 0],
      ] as const;
      const frame = document.createElement("canvas"), sheet = document.createElement("canvas");
      frame.width = frame.height = 80;
      const cellW = 192, cellH = 212;
      sheet.width = shoes.length * cellW;
      sheet.height = rows.length * cellH;
      const fc = frame.getContext("2d")!, ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#a4b0a6";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([label, garment, height, sex, facing, pose, f], row) => shoes.forEach((footwear, col) => {
        const a = { ...originalAppearance, height, physique: { sex, strength: 50, mass: 40 },
          wearing: { ...originalAppearance.wearing, garment, footwear, color: "#677b37", lowerColor: "#645675" } };
        drawCharacterG(fc, a, 2, pose, f, undefined, facing);
        if (row === 9 && footwear === "sneakers") {
          const pixels = fc.getImageData(0, 0, 80, 80).data;
          let raisedSole = false;
          for (let y = 60; y < 75; y++) for (let x = 20; x < 60; x++) {
            const i = (y * 80 + x) * 4;
            const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
            if (pixels[i + 3] && Math.min(...rgb) > 110 && Math.max(...rgb) - Math.min(...rgb) < 30)
              raisedSole = true;
          }
          if (!raisedSole) throw Error("Raised sneaker lost its sole during run recovery");
        }
        ctx.drawImage(frame, 16, 34, 48, 46, col * cellW, row * cellH, 192, 184);
        ctx.fillStyle = "#263820";
        ctx.font = "12px monospace";
        ctx.fillText(`${label} · ${footwear}`, col * cellW + 4, row * cellH + 204);
      }));
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out(process.env.REVIEW_NAME ?? "feet"));
  },

  /** Adult ranges and child proportions, with identical clothing and heads. */
  async heights(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import("/src/core/character.ts" as string);
      const { loadCarriedArt, portableProps } = await import("/src/render/characters/props.ts" as string);
      const art = await loadCarriedArt();
      const held = (id: string) => art.get(portableProps.find((p: any) => p.id === id)!.sprite);
      const variants = [
        ["Tall man", 1, "male"],
        ["Medium man", 0, "male"],
        ["Short man", -1, "male"],
        ["Tall woman", 1, "female"],
        ["Medium woman", 0, "female"],
        ["Short woman", -1, "female"],
        ["Child", -2, "male"],
      ] as const;
      const people = variants.map(([, height, sex]) => ({
        ...originalAppearance, height, headSize: "medium", hair: "cropped",
        physique: { sex, strength: 50, mass: 40 },
        wearing: { ...originalAppearance.wearing, garment: "shirt", color: "#387748", lowerColor: "#645675" },
      }));
      const buffer = document.createElement("canvas");
      buffer.width = buffer.height = 80;
      const bc = buffer.getContext("2d")!;
      const bounds = () => {
        const data = bc.getImageData(0, 0, 80, 80).data;
        let top = 80, bottom = -1, left = 80, right = -1;
        for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++)
          if (data[(y * 80 + x) * 4 + 3]) {
            top = Math.min(top, y); bottom = Math.max(bottom, y);
            left = Math.min(left, x); right = Math.max(right, x);
          }
        if (bottom < top || top === 0 || left === 0 || right === 79)
          throw Error(`Empty or clipped D frame: ${left},${top}–${right},${bottom}`);
        return { top, bottom, height: bottom - top + 1 };
      };
      const heights = people.map((a) => {
        drawCharacterG(bc, a, 2, "idle", 0);
        return bounds().height;
      });
      for (const [i, delta] of [[1, 2], [2, 4], [3, 2], [4, 4], [5, 6]] as const)
        if (heights[0] - heights[i] !== delta)
          throw Error(`${variants[i][0]}: expected ${delta}px shorter, got ${heights[0] - heights[i]}`);
      if (heights[0] - heights[6] < 8) throw Error("Child must be at least 8px shorter than tall adult");
      for (const a of people)
        for (const facing of [0, 1, 2, 3, 4, 5, 6, 7]) {
          drawCharacterG(bc, a, 0, "idle", 0, undefined, facing);
          bounds();
        }
      const sheet = document.createElement("canvas");
      const rows = [
        ["Front · idle", 4, "idle", 0, undefined],
        ["Side · idle", 2, "idle", 0, undefined],
        ["Back · idle", 0, "idle", 0, undefined],
        ["Walk", 3, "walk", 2, undefined],
        ["Run", 2, "run", 2, undefined],
        ["Pickup", 4, "pickup", 2, undefined],
        ["Sit", 3, "sit", 0, undefined],
        ["Carry basket", 4, "carry", 0, held("basket")],
        ["Swing stick", 2, "swing", 2, held("stick")],
        ["Long robe", 3, "walk", 2, undefined],
      ] as const;
      const cellW = 144, cellH = 154;
      sheet.width = people.length * cellW;
      sheet.height = rows.length * cellH;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c8cbc1";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      rows.forEach(([label, facing, pose, f, prop], row) => people.forEach((a, col) => {
        const appearance = row === 9 ? { ...a, wearing: { ...a.wearing, garment: "robe", cloak: true } } : a;
        drawCharacterG(bc, appearance, 2, pose, f, prop, facing);
        bounds();
        ctx.drawImage(buffer, 16, 34, 48, 46, col * cellW, row * cellH + 2, 144, 138);
        ctx.fillStyle = "#263820";
        ctx.fillRect(col * cellW + 8, row * cellH + 140, 128, 1);
        ctx.font = "11px monospace";
        ctx.fillText(`${variants[col][0]} · ${label}`, col * cellW + 4, row * cellH + 152);
      }));
      const gait = document.createElement("canvas");
      gait.width = 8 * 144;
      gait.height = people.length * 2 * cellH;
      const gc = gait.getContext("2d")!;
      gc.imageSmoothingEnabled = false;
      gc.fillStyle = "#c8cbc1";
      gc.fillRect(0, 0, gait.width, gait.height);
      people.forEach((a, i) => ["walk", "run"].forEach((pose, j) => {
        for (let f = 0; f < 8; f++) {
          drawCharacterG(bc, a, 1, pose, f);
          bounds();
          const row = i * 2 + j;
          gc.drawImage(buffer, 16, 34, 48, 46, f * 144, row * cellH + 2, 144, 138);
          gc.fillStyle = "#263820";
          gc.font = "11px monospace";
          gc.fillText(`${variants[i][0]} · ${pose} ${f}`, f * 144 + 4, row * cellH + 152);
        }
      }));
      return { heights, sheet: sheet.toDataURL(), gait: gait.toDataURL() };
    });
    await writeDataUrl(sheets.sheet, out("heights"));
    await writeDataUrl(sheets.gait, out("height-gait"));
    console.log("Standing heights:", sheets.heights);
  },

  /** Large, medium and small heads on the game renderer, bald and haired,
   * front, three-quarter, profile and back; the last row gives each look a different nose. */
  async heads(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const looks = [
        { hair: "bald", beard: "none" },
        { hair: "bald", beard: "full", skin: "#8d5a3b" },
        { hair: "cropped", beard: "none", skin: "#c68d62" },
        { hair: "long", beard: "none", hairColor: "#292823" },
        { hair: "curls", beard: "short" },
      ];
      const sizes = ["large", "medium", "small", "noses"],
        dirs = [[2, 4], [2, 3], [1, 2], [0, 0]],
        noses = ["short", "aquiline", "hooked", "broad", "snub"];
      const b = document.createElement("canvas"),
        c = document.createElement("canvas");
      b.width = b.height = 80;
      c.width = looks.length * dirs.length * 90;
      c.height = sizes.length * 170;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c9ad7a";
      ctx.fillRect(0, 0, c.width, c.height);
      sizes.forEach((headSize, row) =>
        looks.forEach((look, i) =>
          dirs.forEach(([d, facing], j) => {
            const a = headSize === "noses" ? { ...look, headSize: "medium", face: { nose: noses[i] } } : { ...look, headSize };
            drawCharacter(bc, { ...originalAppearance, ...a }, d, "idle", 0, undefined, facing);
            ctx.drawImage(b, 22, 26, 28, 54, (i * dirs.length + j) * 90, row * 170, 84, 162);
            ctx.fillStyle = "#2a2018";
            ctx.font = "12px monospace";
            if (!i && !j) ctx.fillText(headSize, 4, row * 170 + 14);
          }),
        ),
      );
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("heads"));
  },

  /** Generated faces front-on across the skin range, head and shoulders at
   * 8x: how eyes, brows, nose, mouth and blush vary between people. */
  async faces(page) {
    await characterLab(page);
    await page.evaluate(async (facing) => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { generateAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const skins = ["#3b2219", "#5a3522", "#7a4a2e", "#a06a42", "#c79466", "#ecc7a4"];
      const b = document.createElement("canvas"),
        c = document.createElement("canvas");
      b.width = b.height = 80;
      const cols = 8,
        S = 8,
        w = 30,
        h = 26;
      c.width = cols * w * S;
      c.height = skins.length * h * S;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#b8a878";
      ctx.fillRect(0, 0, c.width, c.height);
      skins.forEach((skin, row) => {
        for (let i = 0; i < cols; i++) {
          const a = generateAppearance("faces", row * cols + i, 30);
          // FACING is 0–7, north clockwise, so diagonals can be reviewed too.
          drawCharacter(bc, { ...a, skin }, Math.round(facing / 2) % 4, "idle", 0, undefined, facing);
          ctx.drawImage(b, 21, 32, w, h, i * w * S, row * h * S, w * S, h * S);
        }
      });
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    }, Number(process.env.FACING ?? 4));
    await shootCanvas(page, out(`faces-${process.env.FACING ?? 4}`));
  },

  /** Every frame of the walk and the run on the game renderer: profile,
   * front and back, one row each. */
  async gait(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { frameCount } = await import(
        "/src/render/characters/poses.ts" as string
      );
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const rows = [
        ["walk", 1],
        ["walk", 2],
        ["walk", 0],
        ["run", 1],
        ["run", 2],
        ["setoff", 1],
        ["halt", 1],
        ["halt", 2],
      ] as const;
      const b = document.createElement("canvas"),
        c = document.createElement("canvas");
      b.width = b.height = 80;
      c.width = 8 * 130;
      c.height = rows.length * 170;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c9ad7a";
      ctx.fillRect(0, 0, c.width, c.height);
      rows.forEach(([pose, d], row) => {
        for (let f = 0; f < frameCount(pose); f++) {
          drawCharacter(
            bc,
            {
              ...originalAppearance,
              hair: "long",
              wearing: { ...originalAppearance.wearing, cloak: true },
            },
            d,
            pose,
            f,
          );
          ctx.drawImage(b, 16, 26, 42, 54, f * 130, row * 170, 126, 162);
        }
        ctx.fillStyle = "#3a2c1c";
        ctx.fillRect(0, row * 170 + 161, c.width, 1);
      });
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("gait"));
  },

  /** Every portable object in hand, four directions each. */
  async props(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { loadCarriedArt, portableProps } = await import(
        "/src/render/characters/props.ts" as string
      );
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const art = await loadCarriedArt(),
        c = document.createElement("canvas"),
        b = document.createElement("canvas");
      b.width = b.height = 80;
      c.width = 4 * 160;
      c.height = portableProps.length * 130;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#829255";
      ctx.fillRect(0, 0, c.width, c.height);
      portableProps.forEach((p: any, i: number) => {
        for (let d = 0; d < 4; d++) {
          drawCharacter(bc, originalAppearance, d, "carry", 0, art.get(p.sprite));
          ctx.drawImage(b, 8, 24, 64, 56, d * 160, i * 130, 128, 112);
        }
        ctx.fillStyle = "#17261d";
        ctx.font = "12px monospace";
        ctx.fillText(p.name, 5, i * 130 + 126);
      });
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("all-carrying"));
  },

  /** Loads in each carrying style, standing and mid-stride, four directions. */
  async loads(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { loadCarriedArt, portableProps } = await import(
        "/src/render/characters/props.ts" as string
      );
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const art = await loadCarriedArt();
      const rows = [
        ["jug", "head"],
        ["pot", "head"],
        ["basket", "head"],
        ["basket", "back"],
        ["sack", "back"],
        ["bucket", "both"],
        ["calabash", "side"],
      ];
      const c = document.createElement("canvas"),
        b = document.createElement("canvas");
      b.width = b.height = 80;
      c.width = 8 * 110;
      c.height = rows.length * 120;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#829255";
      ctx.fillRect(0, 0, c.width, c.height);
      rows.forEach(([id, kind], i) => {
        const base = art.get(
          portableProps.find((p: any) => p.id === id).sprite,
        );
        for (let d = 0; d < 4; d++)
          for (const [k, pose, frame] of [
            [0, "carry", 0],
            [1, "walk", 2],
          ] as const) {
            drawCharacter(bc, originalAppearance, d, pose, frame, base && { ...base, kind });
            ctx.drawImage(b, 16, 8, 48, 60, (d * 2 + k) * 110 + 8, i * 120, 84, 105);
          }
        ctx.fillStyle = "#17261d";
        ctx.font = "12px monospace";
        ctx.fillText(`${id} on ${kind}`, 5, i * 120 + 114);
      });
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("loads"));
  },

  /** Two palettes walking, a breathing idle, and the four builds. */
  async polish(page) {
    await characterLab(page);
    await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const a = {
        ...originalAppearance,
        skin: "#f0ceb0",
        hairColor: "#a35432",
        hair: "braid",
        jaw: "small",
        wearing: {
          ...originalAppearance.wearing,
          garment: "shirt",
          sleeves: "long",
          color: "#387748",
          lowerColor: "#645675",
        },
      };
      const c = document.createElement("canvas"),
        b = document.createElement("canvas");
      c.width = 768;
      c.height = 800;
      b.width = b.height = 80;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c8cbc1";
      ctx.fillRect(0, 0, 768, 800);
      for (let row = 0; row < 4; row++)
        for (let f = 0; f < 4; f++) {
          const recipe =
            row === 1
              ? {
                  ...a,
                  skin: "#70472f",
                  hair: "cropped",
                  jaw: "square",
                  wearing: { ...a.wearing, color: "#b89343" },
                }
              : row === 3
                ? { ...a, build: [-1, 0, 1, 2][f] }
                : a;
          drawCharacter(
            bc,
            recipe,
            row < 2 ? 1 : 2,
            row < 2 ? "walk" : row === 2 ? "breathe" : "idle",
            row === 3 ? 0 : f,
          );
          ctx.drawImage(b, 16, 36, 48, 44, f * 192, row * 200, 192, 176);
          ctx.fillStyle = "#29332f";
          ctx.font = "12px monospace";
          ctx.fillText(
            `${["Light / side walk", "Dark / side walk", "Breathing", "Widths"][row]} ${row === 3 ? ["default", "previous", "broad", "full"][f] : f}`,
            f * 192 + 8,
            row * 200 + 193,
          );
        }
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    });
    await shootCanvas(page, out("final-polish"));
  },

  /** A four-direction walk in one outfit, then the same outfit in the world. */
  async refinement(page) {
    const outfit = {
      hairColor: "#91431f",
      wearing: {
        garment: "shirt",
        color: "#52822e",
        lowerColor: "#354989",
        trim: "#b8b04b",
      },
    };
    await characterLab(page);
    await page.evaluate(async (o) => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const a = {
        ...originalAppearance,
        ...o,
        wearing: { ...originalAppearance.wearing, ...o.wearing },
      };
      const b = document.createElement("canvas"),
        c = document.createElement("canvas");
      b.width = b.height = 80;
      c.width = 4 * 160;
      c.height = 4 * 184;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#c8cbc1";
      ctx.fillRect(0, 0, c.width, c.height);
      for (let d = 0; d < 4; d++)
        for (let f = 0; f < 4; f++) {
          drawCharacter(bc, a, [2, 1, 0, 3][d], "walk", f);
          ctx.drawImage(b, 20, 40, 40, 40, f * 160, d * 184, 160, 160);
          ctx.fillStyle = "#29332f";
          ctx.font = "12px monospace";
          ctx.fillText(
            `${["South", "East", "North", "West"][d]} / ${f + 1}`,
            f * 160 + 30,
            d * 184 + 178,
          );
        }
      document.body.replaceChildren(c);
      c.style.imageRendering = "pixelated";
    }, outfit);
    await shootCanvas(page, out("refined-walk"));

    await page.goto(`${base}/`);
    await page.locator(".game-container canvas[data-ready=true]").waitFor();
    await page.evaluate(async (o) => {
      const r = (window as any).__uhs;
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      r.customizeCharacter("player", {
        ...originalAppearance,
        ...o,
        wearing: { ...originalAppearance.wearing, ...o.wearing },
      });
      r.setZoom(4);
    }, outfit);
    await page
      .locator(".game-container canvas[data-character-pose=breathe]")
      .waitFor();
    await page
      .locator(".game-container canvas")
      .screenshot({ path: out("refined-world") });
    console.log(`wrote ${out("refined-world")}`);
  },

  /** The same figure through the day: the key light should change side with
   * the sun and flatten at night, not just take a flat multiply. */
  async "sprite-light"(page) {
    await characterLab(page);
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { setSpriteLight, spriteLightFor } = await import(
        "/src/render/characters/v2/pixels.ts" as string
      );
      const { lightingPresets } = await import(
        "/src/render/lighting.ts" as string
      );
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const a = {
        ...(originalAppearance as any),
        skin: "#b78464",
        hairColor: "#493627",
        wearing: {
          ...(originalAppearance as any).wearing,
          garment: "tunic",
          sleeves: "short",
          color: "#e4d6af",
          lowerColor: "#38798b",
        },
      };
      const S = 8,
        cell = 64;
      const c = document.createElement("canvas"),
        b = document.createElement("canvas");
      c.width = lightingPresets.length * cell * S;
      c.height = 2 * cell * S;
      b.width = b.height = 80;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#8d9484";
      ctx.fillRect(0, 0, c.width, c.height);
      lightingPresets.forEach((preset: any, col: number) => {
        setSpriteLight({
          ...spriteLightFor(preset.cast, preset.id === "night"),
          warm: `#${preset.tint}`,
          cool: preset.ambientAlpha ? `#${preset.ambient}` : "#241c38",
        });
        [2, 1].forEach((dir, row) => {
          bc.clearRect(0, 0, 80, 80);
          drawCharacter(bc, a, dir, "idle", 0);
          ctx.drawImage(b, 8, 16, cell, cell, col * cell * S, row * cell * S, cell * S, cell * S);
        });
      });
      setSpriteLight(undefined);
      return c.toDataURL();
    });
    await writeDataUrl(sheet, "artifacts/sprite-light.png");
  },

  /** A spread wide enough to judge the shading engine rather than one draw:
   * dark and light palettes, bare and clothed, thin limbs, all four views.
   * POSES, SCALE and ONLY narrow it when chasing one case;
   * PROP (a carried sprite) and FRAMES (all, or a list) study an action.
   * WATER cuts each figure at the scene's waterline: wade at its deepest, swimmers at theirs.
   * HURT dresses them in an injury's look (any `HurtLook`: sling, crutch, peg, trolley, leper…). */
  async "sprite-study"(page) {
    const knobs = {
      poses: (process.env.POSES ?? "idle,chop").split(","),
      scale: Number(process.env.SCALE ?? 4),
      only: process.env.ONLY === undefined ? undefined : Number(process.env.ONLY),
      prop: process.env.PROP,
      frames: process.env.FRAMES === "all" ? [0, 1, 2, 3] : process.env.FRAMES?.split(",").map(Number),
      water: !!process.env.WATER,
      hurt: process.env.HURT,
    };
    await characterLab(page);
    const sheet = await page.evaluate(async (k) => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const props = await import("/src/render/characters/props.ts" as string);
      const icons = await import("/src/render/garment-icons.ts" as string);
      const art = k.prop?.startsWith("icon:")
        ? props.iconCarriedArt(k.prop, (c: CanvasRenderingContext2D) => icons.drawGarmentIcon(c, k.prop!.slice(5), 0, 0), icons.GARMENT_ICON)
        : k.prop
        ? (await props.loadCarriedArt()).get(k.prop)
        : undefined;
      const { originalAppearance } = await import(
        "/src/core/character.ts" as string
      );
      const base = originalAppearance as any;
      const { SWIM_IMMERSION } = await import("/src/render/characters/doll/draw.ts" as string);
      const people = [
        // Near-black hair on deep skin, short tunic: the common village draw.
        { skin: "#70472f", hairColor: "#171312", hair: "braid",
          wearing: { garment: "tunic", sleeves: "short", color: "#59483d", lowerColor: "#743f45" } },
        // Light palette, long sleeves: thin limbs against a pale garment.
        { skin: "#f0ceb0", hairColor: "#a88850", hair: "cropped",
          wearing: { garment: "shirt", sleeves: "long", color: "#e4d6af", lowerColor: "#424f62" } },
        // Bare torso: skin ramp carrying the whole body, arms unclothed.
        { skin: "#a97143", hairColor: "#292823", hair: "long",
          wearing: { garment: "none", sleeves: "none", color: "#ab5a36", lowerColor: "#ab5a36" } },
        // Layered: cloak over robe, the case for contact shadow.
        { skin: "#c18a54", hairColor: "#493627", hair: "bun",
          wearing: { garment: "robe", sleeves: "long", color: "#2f625b", lowerColor: "#38798b", cloak: true, cloakColor: "#743f45" } },
      ];
      const { poses, scale: S, only } = k;
      const frames = k.frames;
      const cell = 64,
        cols = poses.length * 4 * (frames?.length ?? 1),
        rows = only === undefined ? people.length : 1;
      const c = document.createElement("canvas"),
        b = document.createElement("canvas");
      c.width = cols * cell * S;
      c.height = rows * cell * S;
      b.width = b.height = 80;
      const ctx = c.getContext("2d")!,
        bc = b.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#8d9484";
      ctx.fillRect(0, 0, c.width, c.height);
      (only === undefined ? people : [people[only]]).forEach((p, row) => {
        const a = { ...base, ...p, hurt: k.hurt, wearing: { ...base.wearing, ...p.wearing } };
        let col = 0;
        for (const pose of poses)
          for (const dir of [2, 1, 0, 3])
            for (const frame of frames ?? [pose === "idle" ? 0 : 1]) {
              bc.clearRect(0, 0, 80, 80);
              drawCharacter(bc, a, dir, pose, frame, art, dir * 2);
              const x = col * cell * S, y = row * cell * S;
              if (k.water) {
                const line = 80 - (pose === "swim" || pose === "tread" ? SWIM_IMMERSION : 16);
                ctx.fillStyle = "#3f8f9a";
                ctx.fillRect(x, y + (line - 16) * S, cell * S, (80 - line) * S);
                ctx.drawImage(b, 8, 16, cell, line - 16, x, y, cell * S, (line - 16) * S);
                ctx.globalAlpha = 0.3;
                ctx.drawImage(b, 8, line, cell, 80 - line, x, y + (line - 16) * S, cell * S, (80 - line) * S);
                ctx.globalAlpha = 1;
              } else ctx.drawImage(b, 8, 16, cell, cell, x, y, cell * S, cell * S);
              col++;
            }
      });
      return c.toDataURL();
    }, knobs);
    await writeDataUrl(sheet, "artifacts/sprite-study.png");
  },

  /** The production-renderer village at each lighting phase. */
  async village(page) {
    await characterLab(page, { paused: true });
    for (const light of ["morning", "midday", "dusk", "night"]) {
      await page.getByLabel("Lighting", { exact: true }).selectOption(light);
      const village = page.getByTestId("character-village");
      await village.locator("canvas[data-ready=true]").waitFor();
      await village.locator(`canvas[data-character-shadow=${light}]`).waitFor();
      await village.screenshot({ path: out(`village-${light}`) });
      console.log(`wrote ${out(`village-${light}`)}`);
    }
  },
  /** Every kind of cycle with a rider aboard: pedalling east, from the front, from behind, west, and parked. */
  async cyclists(page) {
    await characterLab(page, { paused: true });
    await page.evaluate("window.__name = (fn) => fn");
    const sheets = await page.evaluate(async () => {
      const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
      const { paintCycle, CYCLE_W, CYCLE_H, CYCLE_GROUND } = await import("/src/render/cycles/paint.ts" as string);
      const { CYCLE_KINDS, CYCLE_SPECS, cycleLookOf } = await import("/src/core/cycles.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const cellW = 84, cellH = 84, cols = 10, per = 6, z = 3;
      const doll = document.createElement("canvas"), bike = document.createElement("canvas");
      doll.width = doll.height = 80; bike.width = CYCLE_W; bike.height = CYCLE_H;
      const dc = doll.getContext("2d")!, bc = bike.getContext("2d")!;
      const towns = ["london", "paris", "beijing", "kyoto"];
      const out: string[] = [];
      for (let from = 0; from < CYCLE_KINDS.length; from += per) {
        const kinds = CYCLE_KINDS.slice(from, from + per);
        const sheet = document.createElement("canvas");
        sheet.width = cols * cellW * z; sheet.height = kinds.length * cellH * z;
        const ctx = sheet.getContext("2d")!;
        ctx.imageSmoothingEnabled = false; ctx.fillStyle = "#7a945c"; ctx.fillRect(0, 0, sheet.width, sheet.height);
        ctx.scale(z, z);
        kinds.forEach((kind: string, row: number) => {
          const spec = CYCLE_SPECS[kind], year = Math.min(spec.to ?? 2005, Math.max(spec.from + 8, 1995 > (spec.to ?? 9999) ? spec.from + 8 : spec.from + 12));
          const place = places.find((p: any) => p.id === towns[(from + row) % towns.length]);
          const c = generateCharacter(settingFor(place, year), "cyclists", `cyclist-${kind}`, 20 + ((from + row) * 7) % 40, undefined, undefined, undefined, (from + row) % 2 ? "female" : "male");
          const look = cycleLookOf(kind, year, "western-europe", `sheet-${kind}`);
          const put = (data: Uint8ClampedArray, x: number, y: number, flip: boolean) => {
            bc.putImageData(new ImageData(new Uint8ClampedArray(data), CYCLE_W, CYCLE_H), 0, 0);
            ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
            ctx.drawImage(bike, -CYCLE_W / 2, -CYCLE_GROUND); ctx.restore();
          };
          // Eight headings round from east, then parked and fallen.
          const VIEWS = ["back", "quarter-back", "side", "quarter", "front", "quarter", "side", "quarter-back"];
          [[2, 0], [3, 1], [4, 2], [5, 3], [6, 4], [7, 5], [0, 6], [1, 7], [2, -1], [2, -2]].forEach(([face, frame], col) => {
            const x = col * cellW + cellW / 2, y = row * cellH + cellH - 9;
            const flip = face > 4;
            const art = paintCycle(look, frame < 0 ? "side" : VIEWS[face], { crank: Math.max(0, frame), spin: Math.max(0, frame) * 5, parked: frame === -1, fallen: frame === -2 });
            if (frame < 0) put(art.under, x, y, flip);
            // A chair's rear bearer goes down behind the frame, with the rider, or in front of it.
            const behind = (layer: string) => {
              if (frame < 0 || art.mate?.layer !== layer) return;
              drawCharacterG(dc, c.appearance, face >> 1, art.pose, (frame + 4) % 8, undefined, face, "neutral");
              ctx.drawImage(doll, Math.round(x + (flip ? -1 : 1) * art.mate.at[0] - 40), y - art.mate.at[1] - 77);
            };
            if (frame >= 0) {
              behind("back");
              put(art.under, x, y, flip);
              drawCharacterG(dc, c.appearance, face >> 1, art.pose, frame, undefined, face, "neutral");
              ctx.drawImage(doll, Math.round(x + (flip ? -1 : 1) * art.rider[0] - 40), y - art.rider[1] - 77);
              behind("mid");
            }
            put(art.over, x, y, flip);
            behind("front");
          });
          ctx.fillStyle = "#1e2b1c"; ctx.font = "7px monospace";
          ctx.fillText(`${kind} ${year}`, 3, row * cellH + 8);
        });
        out.push(sheet.toDataURL());
      }
      return out;
    });
    for (const [i, sheet] of sheets.entries()) await writeDataUrl(sheet, out(`cyclists-${i}`));
  },
  /** The street trades with their kit: walking four ways, then at work, at three times native size. */
  async "street-trades"(page) {
    await characterLab(page);
    await page.evaluate("window.__name = (fn) => fn");
    const sheet = await page.evaluate(async () => {
      const { drawCharacterG: drawCharacter } = await import("/src/render/characters/doll/draw.ts" as string);
      const { iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
      const { itemIconFor, drawGarmentIcon } = await import("/src/render/garment-icons.ts" as string);
      const { places } = await import("/src/content/geography/places.ts" as string);
      const { settingFor } = await import("/src/content/geography/resolve.ts" as string);
      const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
      const trades: [string, number, string, string, string][] = [
        ["london", 1850, "lamplighter", "lamp-pole", "work-hang"],
        ["london", 1780, "night-watchman", "lantern", "call"],
        ["kyoto", 1800, "night-watchman", "clappers", "call"],
        ["paris", 1880, "hawker", "grinder-wheel", "work-scrape"],
        ["beijing", 1900, "hawker", "grinder-bench", "work-scrape"],
        ["beijing", 1900, "hawker", "haw-pole", "call"],
        ["kyoto", 1820, "hawker", "fish-tubs", "call"],
        ["cairo", 1880, "hawker", "juice-urn", "work-pour"],
        ["cairo", 1850, "water-carrier", "water-skin", "work-pour"],
        ["london", 1890, "hawker", "barrel-organ", "work-crank"],
        ["paris", 1910, "hawker", "balloons", "idle"],
        ["london", 1800, "hawker", "hand-bell", "call"],
      ];
      const S = 3, CW = 30, CH = 56, COLS = 11, LABEL = 120;
      const sheet = document.createElement("canvas");
      sheet.width = LABEL + COLS * CW * S; sheet.height = trades.length * CH * S;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = "#8f9a78"; ctx.fillRect(0, 0, sheet.width, sheet.height);
      const frame = document.createElement("canvas"); frame.width = frame.height = 80;
      const fc = frame.getContext("2d")!;
      trades.forEach(([id, year, trade, kit, work], row) => {
        const place = places.find((p: any) => p.id === id) ?? places[0];
        const c = generateCharacter(settingFor(place, year), "street", `trade-${row}`, 38, trade, undefined, undefined, "male");
        const icon = itemIconFor(kit);
        const prop = icon && iconCarriedArt(`icon:${kit}`, (x: CanvasRenderingContext2D) => drawGarmentIcon(x, icon, 0, 0), 24);
        const cells: [string, number, number][] = [
          ["walk", 4, 1], ["walk", 3, 3], ["walk", 2, 0], ["walk", 2, 2], ["walk", 2, 4], ["walk", 2, 6], ["walk", 0, 1],
          [work, 2, 0], [work, 2, 1], [work, 2, 2], [work, 4, 3],
        ];
        cells.forEach(([pose, facing, f], i) => {
          drawCharacter(fc, c.appearance, 2, pose, f, prop, facing, "neutral");
          ctx.drawImage(frame, 25, 20, CW, CH, LABEL + i * CW * S, row * CH * S, CW * S, CH * S);
        });
        ctx.fillStyle = "#1c2233"; ctx.font = "13px sans-serif";
        ctx.fillText(`${kit}`, 8, row * CH * S + 60);
        ctx.fillText(`${id} ${year}`, 8, row * CH * S + 78);
      });
      return sheet.toDataURL();
    });
    await writeDataUrl(sheet, out("street-trades"));
  },
};

const asked = process.argv.slice(2);
const names = asked.length ? asked : Object.keys(presets);
for (const name of names) {
  const preset = presets[name];
  if (!preset)
    throw Error(
      `no character preset "${name}". Try: ${Object.keys(presets).join(", ")}`,
    );
  console.log(`--- ${name}`);
  await withPage({ width: 1440, height: 1100 }, preset);
}
