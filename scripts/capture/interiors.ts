/** Interior review sheets: every public building of a group drawn whole, at
 * two finishes, labelled, on one canvas.
 *
 * Usage: npm run capture:interiors                    (every group)
 *        npm run capture:interiors -- baths           (a group, by its label)
 *        npm run capture:interiors -- kiva hammam     (profiles, by id)
 *        UHS_HOUR=21 npm run capture:interiors -- ... (the hour; default 11)
 *        UHS_STATUS=0,2 npm run capture:interiors -- ... (finishes; default common)
 *        npm run capture:interiors -- homes            (four European houses, every room)
 *        npm run capture:interiors -- modern           (homes after 1945, and an older house in a recent year)
 *        npm run capture:interiors -- offices          (the office by date, and a telegraph office, telephone exchange and newspaper office)
 *        npm run capture:interiors -- tv               (every television programme at screen size)
 *        npm run capture:interiors -- posters          (every modern poster and wall hanging)
 *        npm run capture:interiors -- storeys          (houses and an inn in buildings of one, two and three storeys)
 *        npm run capture:interiors -- outside          (houses and temples fitted to the sprite they stand in)
 *        npm run capture:interiors -- temples          (a temple of each tradition, by period and city)
 *        npm run capture:interiors -- bare             (prints how much floor each profile furnishes; draws the barest)
 *        npm run capture:interiors -- shops            (a shop of each kind, in a fitting house)
 *        npm run capture:interiors -- serving          (cafés, bars and diners, modern and period)
 *        npm run capture:interiors -- henhouse         (the henhouse in three regions; UHS_HOUR=21 for the roost)
 *        npm run capture:interiors -- fair             (fair cases, objects and tabletop exhibits)
 *        npm run capture:interiors -- fair-variants    (six variations of each exhibit archetype)
 */
import { withPage, base, writeDataUrl } from "./lib";

const asked = process.argv.slice(2);
const hour = Number(process.env.UHS_HOUR ?? 11);
const statuses = (process.env.UHS_STATUS ?? "1").split(",").map(Number);

await withPage({}, async (page) => {
  await page.goto(`${base}/interior-lab`);
  await page.waitForTimeout(1200);
  await page.evaluate("window.__name = (fn) => fn");
  const sheets: { name: string; url: string; text?: string }[] = await page.evaluate(
    async ([asked, hour, statuses]) => {
      const ids = asked as string[];
      if (ids.includes("films")) {
        const { FILMS } = await import("/src/content/interiors/performances.ts" as string);
        const { paintFilmScreen } = await import("/src/render/interiors/film.ts" as string);
        const sw = 112, sh = 30, sc = 2, cols = 2, cellW = 720, cellH = 118, pad = 20, head = 70;
        const rows = Math.ceil(FILMS.length / cols);
        const sheet = document.createElement("canvas");
        sheet.width = cols * cellW + pad * 2;
        sheet.height = head + rows * cellH + pad;
        const g = sheet.getContext("2d")!;
        g.fillStyle = "#14121a";
        g.fillRect(0, 0, sheet.width, sheet.height);
        g.imageSmoothingEnabled = false;
        g.fillStyle = "#f2e5c6";
        g.font = "bold 24px system-ui";
        g.fillText("Cinema Film Repertoire · Multi-Scene Animated Screens", pad, 34);
        g.fillStyle = "#a89fb0";
        g.font = "14px system-ui";
        g.fillText(`Offline render · ${FILMS.length} historically & culturally scoped films across silent, classic & modern eras · 3 scenes per film at 2× pixel scale`, pad, 56);
        FILMS.forEach((film: any, idx: number) => {
          const x = pad + (idx % cols) * cellW;
          const y = head + Math.floor(idx / cols) * cellH;
          g.fillStyle = "#1e1b27";
          g.fillRect(x, y, cellW - 14, cellH - 10);
          g.fillStyle = "#f2e5c6";
          g.font = "bold 13px system-ui";
          const by = film.basis === "documented" && film.creator ? ` · ${film.creator}` : ` · ${film.genre}`;
          g.fillText(`${film.title}${by}${film.benshi ? " (Benshi)" : ""}`, x + 10, y + 20);
          const count = Math.min(3, film.scenes.length);
          for (let s = 0; s < count; s++) {
            const cv = document.createElement("canvas");
            cv.width = sw; cv.height = sh;
            const ctx = cv.getContext("2d")!;
            const img = ctx.createImageData(sw, sh);
            const data = img.data;
            paintFilmScreen((px: number, py: number, c: number) => {
              const i = (py * sw + px) * 4;
              data[i] = (c >> 16) & 255; data[i + 1] = (c >> 8) & 255; data[i + 2] = c & 255; data[i + 3] = 255;
            }, film.era === "silent" ? "stage-cinema-silent" : film.era === "classic" ? "stage-cinema" : "stage-cinema-wide", film.id, 1.4, 0, 0, sw, sh, idx * 17 + s, s);
            ctx.putImageData(img, 0, 0);
            const fx = x + 10 + s * (sw * sc + 10), fy = y + 30;
            g.fillStyle = "#08070c";
            g.fillRect(fx - 2, fy - 2, sw * sc + 4, sh * sc + 4);
            g.drawImage(cv, fx, fy, sw * sc, sh * sc);
            g.fillStyle = "#bdb3c4";
            g.font = "11px system-ui";
            g.fillText(film.scenes[s].visual, fx, fy + sh * sc + 13);
          }
        });
        return [{ name: "films", url: sheet.toDataURL() }];
      }
      if (ids.includes("posters")) {
        const { WALL_ART } = await import("/src/content/interiors/wall-art.ts" as string);
        const { paintPoster } = await import("/src/render/interiors/posters.ts" as string);
        const seen = new Set<string>(), arts = (WALL_ART as any[]).filter((a) => !seen.has(a.id) && seen.add(a.id));
        const sc = 6, cols = 8, cellW = 150, cellH = 170, pad = 16;
        const sheet = document.createElement("canvas");
        sheet.width = cols * cellW + pad;
        sheet.height = Math.ceil(arts.length / cols) * cellH + pad;
        const g = sheet.getContext("2d")!;
        g.fillStyle = "#d8cfbc";
        g.fillRect(0, 0, sheet.width, sheet.height);
        arts.forEach((a, idx) => {
          const x = pad + (idx % cols) * cellW, y = pad + Math.floor(idx / cols) * cellH;
          g.fillStyle = "#2a2420";
          g.font = "bold 12px system-ui";
          g.fillText(a.id, x, y + 10);
          paintPoster((px: number, py: number, c: number) => {
            g.fillStyle = "#" + c.toString(16).padStart(6, "0");
            g.fillRect(x + px * sc, y + 18 + py * sc, sc, sc);
          }, a.id, 9, 0);
        });
        return [{ name: "posters", url: sheet.toDataURL() }];
      }
      if (ids.includes("tv")) {
        // Every television programme at a set's own size: three moments in colour, one in black and white.
        const { TV_SHOWS } = await import("/src/content/interiors/television.ts" as string);
        const { paintTv } = await import("/src/render/interiors/tv.ts" as string);
        const sw = 16, sh = 10, sc = 7, cols = 3, cellW = 560, cellH = 112, pad = 16;
        const sheet = document.createElement("canvas");
        sheet.width = cols * cellW + pad;
        sheet.height = Math.ceil(TV_SHOWS.length / cols) * cellH + pad;
        const g = sheet.getContext("2d")!;
        g.fillStyle = "#14121a";
        g.fillRect(0, 0, sheet.width, sheet.height);
        g.imageSmoothingEnabled = false;
        TV_SHOWS.forEach((show: any, idx: number) => {
          const x = pad + (idx % cols) * cellW, y = pad + Math.floor(idx / cols) * cellH;
          g.fillStyle = "#f2e5c6";
          g.font = "bold 13px system-ui";
          g.fillText(`${show.id} · ${show.years[0]}–${show.years[1] > 2050 ? "" : show.years[1]}`, x, y + 12);
          [0.4, 1.7, 3.5, 2.5].forEach((t, k) => {
            const cv = document.createElement("canvas");
            cv.width = sw; cv.height = sh;
            const ctx = cv.getContext("2d")!, img = ctx.createImageData(sw, sh);
            paintTv((px: number, py: number, c: number) => {
              const i = (py * sw + px) * 4;
              img.data[i] = (c >> 16) & 255; img.data[i + 1] = (c >> 8) & 255; img.data[i + 2] = c & 255; img.data[i + 3] = 255;
            }, show.visual, t + idx, 0, 0, sw, sh, idx, k < 3);
            ctx.putImageData(img, 0, 0);
            g.drawImage(cv, x + k * (sw * sc + 8), y + 20, sw * sc, sh * sc);
          });
        });
        return [{ name: "tv", url: sheet.toDataURL() }];
      }
      if (ids.includes("fair") || ids.includes("fair-variants")) {
        const { fairs, FAIR_SIZES } = await import("/src/content/fairs/index.ts" as string);
        const { fairLevel } = await import("/src/world/fair.ts" as string);
        const { paintFairCase, paintFairThing, paintFairDecor } = await import("/src/render/fair/things.ts" as string);
        const { exhibitIcon, stamp } = await import("/src/render/fair/items.ts" as string);
        const { paintFairGround, PAD } = await import("/src/render/fair/ground.ts" as string);
        const { Raster } = await import("/src/render/ship/raster.ts" as string);
        const { hash } = await import("/src/core/random.ts" as string);
        const all = fairs.flatMap((f: any) => f.finds).filter((f: any) => f.catalog);
        if (ids.includes("fair-variants")) {
          const small = [
            ["Bottles", "bottle"], ["Preserve jars", "jar"], ["Pottery", "vase"],
            ["Books", "book"], ["Cloth", "bolt"], ["Stockings", "stockings"],
            ["Locks", "lock"], ["Cutlery", "cutlery"], ["Plates", "plate"],
            ["Bowls", "bowl"], ["Specimen packets", "seeds"], ["Perfume", "perfume"],
          ];
          const large = [
            ["Baths", "bath"], ["Washstands", "basin"], ["Stoves and ranges", "stove"],
            ["Cupboards", "cupboard"], ["Cisterns and tanks", "tank"], ["Sanitary fittings", "toilet"],
            ["Tools on workbenches", "toolset"], ["Treadle sewing machines", "sewingmachine"], ["Water filters", "filter"],
            ["Chairs", "chair"], ["Mattresses and frames", "mattress"], ["Hall clocks", "hallclock"],
          ];
          const { generateCharacter } = await import("/src/content/characters/generate.ts" as string);
          const { resolveSetting } = await import("/src/content/geography/resolve.ts" as string);
          const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
          const person = generateCharacter(resolveSetting("A clerk in London, 1884").setting, "scale-review", "adult", 32, "clerk", undefined, undefined, "male");
          const actor = document.createElement("canvas"); actor.width = actor.height = 80;
          drawCharacterG(actor.getContext("2d")!, person.appearance, 2, "idle", 0);
          const sheet = document.createElement("canvas");
          sheet.width = 1600; sheet.height = 1928;
          const g = sheet.getContext("2d")!;
          g.imageSmoothingEnabled = false;
          g.fillStyle = "#211e29"; g.fillRect(0, 0, sheet.width, sheet.height);
          g.fillStyle = "#f0dfbd"; g.font = "600 30px 'Atkinson Hyperlegible Next', sans-serif";
          g.fillText("Exhibits at game scale", 40, 48);
          g.fillStyle = "#bdb0b4"; g.font = "17px 'Atkinson Hyperlegible Next', sans-serif";
          g.fillText("All artwork and adult figures at the same 3× pixel scale · footprints measured in 16-pixel cells", 40, 78);
          small.forEach(([label, icon], i) => {
            const x = 40 + i % 4 * 384, y = 108 + Math.floor(i / 4) * 132;
            g.fillStyle = "#2d2936"; g.fillRect(x, y, 368, 116);
            g.fillStyle = "#f0dfbd"; g.font = "600 18px 'Atkinson Hyperlegible Next', sans-serif";
            g.fillText(label, x + 12, y + 28);
            for (let variant = 0; variant < 6; variant++) {
              const r = exhibitIcon(icon, variant / 6);
              g.drawImage(r.canvas(), x + 16 + variant * 56, y + 44, 48, 48);
            }
          });
          g.fillStyle = "#f0dfbd"; g.font = "600 24px 'Atkinson Hyperlegible Next', sans-serif";
          g.fillText("Standalone floor exhibits", 40, 552);
          const crop = (cv: HTMLCanvasElement) => {
            const data = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
            let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
            for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (data[(y * cv.width + x) * 4 + 3] >= 200) {
              x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
            }
            return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
          };
          const personBounds = crop(actor);
          large.forEach(([label, art], i) => {
            const x = 40 + i % 3 * 512, y = 580 + Math.floor(i / 3) * 328;
            const [w, h] = FAIR_SIZES[art];
            g.fillStyle = "#2d2936"; g.fillRect(x, y, 496, 312);
            g.fillStyle = "#f0dfbd"; g.font = "600 20px 'Atkinson Hyperlegible Next', sans-serif";
            g.fillText(label, x + 12, y + 28);
            const variants = art === "stove" ? [1 / 6, 5 / 6] : [0, 0.5];
            variants.forEach((variant, j) => {
              const s = paintFairThing(art, w, h, variant), cv = s.r.canvas(), [sx, sy, sw, sh] = crop(cv);
              g.drawImage(cv, sx, sy, sw, sh, x + 14 + j * 192, y + 266 - sh * 3, sw * 3, sh * 3);
            });
            const [sx, sy, sw, sh] = personBounds;
            g.drawImage(actor, sx, sy, sw, sh, x + 416, y + 266 - sh * 3, sw * 3, sh * 3);
            g.fillStyle = "#bdb0b4"; g.font = "15px 'Atkinson Hyperlegible Next', sans-serif";
            g.fillText(w + " × " + h + " cells · floor placement", x + 12, y + 294);
          });
          return [{ name: "fair-variants", url: sheet.toDataURL() }];
        }
        const named = (name: string) => {
          const f = all.find((f: any) => f.name === name);
          if (!f) throw Error("Missing sheet exhibit " + name);
          return f;
        };
        const subjects = [
          ["Timekeeping", ["Waterbury pocket watch", "Gold-cased Trenton watch", "Kahenn railway clock", "Nickel-cased Trenton watch"]],
          ["Tonics and remedies", ["Kepler Cod Liver Oil", "Kepler Extract of Malt with iron and quinine", "Burroughs Beef and Iron Wine", "Kepler Food for Dyspeptics and Infants"]],
          ["Perfumery and toilet articles", ["Lundborg perfume bottle", "Sheffield crème dentifrice in a tube", "Colgate toilet soap", "Sheffield crème dentifrice in a jar"]],
          ["Food and souvenirs", ["Heinz pickles", "Heinz pickle watch charm", "Colman’s mustard", "Elgin condensed milk"]],
          ["Electricity", ["Westinghouse stopper lamp", "Anthony resistance coil", "Anthony voltmeter"]],
          ["Photography and instruments", ["Kodak camera", "Beck microscopes", "Spectacles"]],
        ] as [string, string[]][];
        // The spectacle listings use the catalog's longer title.
        subjects[5][1][2] = all.find((f: any) => f.catalog.icon === "spectacles").name;
        const sheet = document.createElement("canvas");
        sheet.width = 1408; sheet.height = 1336;
        const g = sheet.getContext("2d")!;
        g.imageSmoothingEnabled = false;
        g.fillStyle = "#211e29"; g.fillRect(0, 0, sheet.width, sheet.height);
        g.fillStyle = "#f0dfbd"; g.font = "600 30px 'Atkinson Hyperlegible Next', sans-serif";
        g.fillText("World’s fair exhibits", 40, 48);
        g.fillStyle = "#bdb0b4"; g.font = "17px 'Atkinson Hyperlegible Next', sans-serif";
        g.fillText("Game painters · top-down display studies · cases 4×, object details 6×", 40, 76);
        const paris = fairs.find((f: any) => f.id === "paris-1889");
        const level = fairLevel("contact-sheet", paris, "liberal-arts-hall");
        const ground = paintFairGround(level, 17).canvas();
        const draw = (r: any, x: number, y: number, scale: number) =>
          g.drawImage(r.canvas(), Math.round(x), Math.round(y), r.w * scale, r.h * scale);
        const detail: any[] = [];
        subjects.forEach(([name, names], i) => {
          const x = 32 + i % 3 * 448, y = 104 + Math.floor(i / 3) * 304;
          g.fillStyle = "#f0dfbd"; g.font = "600 20px 'Atkinson Hyperlegible Next', sans-serif";
          g.fillText(name, x + 8, y + 22);
          g.globalAlpha = 0.38;
          g.drawImage(ground, (PAD.x + 3) * 16, (PAD.top + 11) * 16, 108, 62, x + 8, y + 40, 432, 248);
          g.globalAlpha = 1;
          const finds = names.map(named), display = { id: "sheet-" + i, name, x: 0, y: 0, w: finds.length + 1, finds };
          const { cabinet, items } = paintFairCase(display);
          const r = new Raster(cabinet.r.w, cabinet.r.h);
          stamp(r, cabinet.r, 0, 0);
          for (const item of items) stamp(r, item.r, cabinet.ox - item.ox, cabinet.oy - item.oy);
          draw(r, x + 224 - r.w * 2, y + 40, 4);
          detail.push(...finds);
        });
        const specimens = [
          ["Kodak", "kodak", 0], ["Long Wind", "longwind", 0], ["Microscope", "microscope", 0],
          ["Cod liver oil", "kepler", 0], ["Perfume", "perfume", 0.65], ["Tooth cream", "dentifrice", 0.05],
          ["Pickle jar", "picklejar", 0], ["Watch charm", "picklecharm", 0],
        ] as [string, string, number][];
        specimens.forEach(([name, icon, variant], i) => {
          const x = 40 + i * 168, y = 750;
          g.fillStyle = "#2d2936"; g.fillRect(x, y, 152, 174);
          draw(exhibitIcon(icon, variant), x + 28, y + 14, 6);
          g.fillStyle = "#dfd0b7"; g.font = "16px 'Atkinson Hyperlegible Next', sans-serif";
          g.textAlign = "center"; g.fillText(name, x + 76, y + 144); g.textAlign = "left";
          const f = detail.find((f: any) => f.catalog.icon === icon);
          if (f) {
            const r = exhibitIcon(icon, f.catalog.variant ?? (hash(f.id) % 6) / 6);
            draw(r, x + 68, y + 153, 1);
          }
        });
        g.fillStyle = "#f0dfbd"; g.font = "600 22px 'Atkinson Hyperlegible Next', sans-serif";
        g.fillText("Larger exhibits", 40, 978);
        const machines = [["Hollerith tabulator", "hollerith", 3], ["Remington Standard", "remington", 2], ["Doulton filter", "filter", 2]] as const;
        machines.forEach(([name, art, w], i) => {
          const x = 32 + i * 448, y = 1000;
          g.globalAlpha = 0.38;
          g.drawImage(ground, (PAD.x + 3) * 16, (PAD.top + 11) * 16, 108, 70, x + 8, y, 432, 280);
          g.globalAlpha = 1;
          const table = art === "filter" ? undefined : paintFairDecor("table:empty:5x3", 0.7);
          const object = paintFairThing(art, w, 1, 0.3);
          const scale = 3, tx = x + 224 - (table?.r.w ?? 0) * scale / 2, ty = y + 86;
          if (table) draw(table.r, tx, ty, scale);
          draw(object.r, x + 224 - object.r.w * scale / 2, ty + 88 - object.r.h * scale, scale);
          g.fillStyle = "#f0dfbd"; g.font = "19px 'Atkinson Hyperlegible Next', sans-serif";
          g.textAlign = "center"; g.fillText(name, x + 224, y + 302); g.textAlign = "left";
        });
        return [{ name: "fairs", url: sheet.toDataURL() }];
      }
      const { publicInteriorGroups } = await import("/src/content/interiors/index.ts" as string);
      const { planBuilding } = await import("/src/render/interiors/building.ts" as string);
      const { PixelRoom } = await import("/src/render/interiors/pixel.ts" as string);
      const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");
      const groups: { name: string; profiles: any[]; text?: string }[] = (publicInteriorGroups as { label: string; profiles: any[] }[])
        .map((g) => ({ name: slug(g.label), profiles: g.profiles.filter((p) => !ids.length || ids.includes(slug(g.label)) || ids.includes(p.id)) }))
        .filter((g) => g.profiles.length);
      if (ids.includes("worksites")) {
        const { worksiteProfiles } = await import("/src/content/settlements/worksites/index.ts" as string);
        const { interiorProfileFor } = await import("/src/content/interiors/select.ts" as string);
        groups.push({name:"worksites",profiles:worksiteProfiles.map((p:any)=>{
          const b=p.scope.bounds ?? [-1,50,1,52];
          return interiorProfileFor({lon:(b[0]+b[2])/2,lat:(b[1]+b[3])/2,year:p.scope.years[0],settlement:"city",use:`worksite.${p.id}`});
        })});
      }
      if (ids.includes("inns")) {
        const { innProfiles } = await import("/src/content/settlements/worksites/inns.ts" as string);
        const { interiorProfileFor } = await import("/src/content/interiors/select.ts" as string);
        const where: Record<string, [number, number, number]> = {
          "grand-coaching-inn": [-0.1, 51.5, 1750], "european-inn": [-0.1, 51.5, 1450],
          "grand-ryokan": [135.8, 35, 1780], "edo-hatago": [135.8, 35, 1750],
          "persian-caravanserai": [51.7, 32.6, 1620], "roman-caupona": [12.5, 41.9, 100],
          "colonial-posada": [-99.1, 19.4, 1700], "sinitic-kezhan": [116.4, 39.9, 1600],
          "dharamshala": [77.2, 28.6, 1600], "inca-tambo": [-71.9, -13.5, 1480], "zongo-guesthouse": [-4.0, 13.9, 1500],
          "ottoman-han": [29.0, 41.0, 1600], "mughal-sarai": [78.0, 27.2, 1620], "maghreb-funduq": [-5.0, 34.0, 1500],
          "grand-hotel": [-0.1, 51.5, 1895], "modern-hotel": [-74.0, 40.7, 1975],
        };
        groups.push({ name: "inns", profiles: innProfiles.map((p: any) => {
          const [lon, lat, year] = where[p.id] ?? [0, 50, p.scope.years[0]];
          return interiorProfileFor({ lon, lat, year, settlement: "city", use: `worksite.${p.id}` });
        }) });
      }
      if (ids.includes("grand-inns")) {
        const { interiorProfileFor } = await import("/src/content/interiors/select.ts" as string);
        const picks: [string, number, number, number][] = [
          ["grand-coaching-inn", -0.1, 51.5, 1750],
          ["grand-ryokan", 135.8, 35, 1780],
          ["grand-hotel", -0.1, 51.5, 1895],
          ["modern-hotel", -74.0, 40.7, 1975],
        ];
        groups.push({
          name: "grand-inns",
          profiles: picks.flatMap(([id, lon, lat, year]) =>
            [0, 1, 2].map((variant) => ({
              ...interiorProfileFor({ lon, lat, year, settlement: "city", use: `worksite.${id}` }),
              _seed: variant,
              label: `${id} · ${["double corridor", "L-wing", "vertical spine"][variant]}`,
            })),
          ),
        });
      }
      if (ids.includes("henhouse")) {
        const { interiorProfileFor } = await import("/src/content/interiors/select.ts" as string);
        groups.push({name:"henhouse",profiles:[[0.2,49,1300],[139,35,1700],[-99,19,1450]].map(([lon,lat,year])=>
          interiorProfileFor({lon,lat,year,settlement:"village",use:"yard.henhouse"}))});
      }
      if (ids.includes("homes")) {
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        groups.push({ name: "homes", profiles: ["medieval-cottage", "european-townhouse", "flemish-townhouse", "farmhouse-1930s"].map((id) => interiorProfile(id)) });
      }
      if (ids.includes("historical")) {
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        groups.push({ name: "historical", profiles: ["roman-domus", "japanese-minka", "maghrebi-dar", "flemish-townhouse", "qin-farmhouse", "norse-longhouse"].map((id) => interiorProfile(id)) });
      }
      if (ids.includes("global-homes")) {
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        groups.push({
          name: "global-homes",
          profiles: [
            "victorian-townhouse", "imperial-flat", "russian-izba",
            "ottoman-konak", "italian-casa", "iberian-casa",
            "persian-courtyard-house", "swahili-stone-house", "west-african-compound",
            "ethiopian-house", "ancient-indian-house", "colonial-american-house",
            "polynesian-fale", "flemish-townhouse", "european-townhouse",
          ].map((id) => interiorProfile(id)),
        });
      }
      if (ids.includes("offices")) {
        const { officeFor } = await import("/src/content/interiors/offices.ts" as string);
        const rooms: [string, number][] = [["Offices", 1890], ["Offices", 1935], ["Offices", 1970], ["Offices", 1988], ["Offices", 2015], ["Telegraph office", 1890], ["Telephone exchange", 1935], ["Newspaper office", 1925]];
        groups.push({ name: "offices", profiles: rooms.map(([name, year]) => ({ ...officeFor(name, year), period: `${year}`, _site: { lon: -74, lat: 40.7, year, settlement: "city" } })) });
      }
      if (ids.includes("modern")) {
        // Homes after 1945, and an older regional house in a recent year, which gets that year's light and appliances.
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        const cases: [string, string, number, number, number, number][] = [
          ["postwar-home", "Ohio", -83, 40, 1962, 3], ["postwar-home", "London", -0.1, 51.5, 1972, 5], ["postwar-home", "Mumbai", 72.9, 19.1, 1975, 8],
          ["postwar-home", "Moscow", 37.6, 55.7, 1978, 11], ["contemporary-home", "Tokyo", 139.7, 35.7, 1985, 4], ["contemporary-home", "Mexico City", -99.1, 19.4, 1995, 9],
          ["contemporary-home", "Lagos", 3.4, 6.5, 2005, 6], ["contemporary-home", "Guangdong", 113, 22.6, 2010, 7], ["maghrebi-dar", "Fez", -5, 34, 2010, 7],
        ];
        groups.push({ name: "modern", profiles: cases.map(([id, place, lon, lat, year, seed]) => ({ ...interiorProfile(id), period: `${place} ${year}`, _seed: seed, _site: { lon, lat, year, settlement: "city" } })) });
      }
      if (ids.includes("storeys")) {
        // The same profile in buildings of different size outside: storeys, tiles of ground, seed.
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        const { interiorProfileFor } = await import("/src/content/interiors/select.ts" as string);
        const inn = interiorProfileFor({ lon: -0.1, lat: 51.5, year: 1450, settlement: "city", use: "worksite.european-inn" });
        const cases: [any, number, number, number][] = [
          [interiorProfile("european-townhouse"), 1, 24, 7], [interiorProfile("european-townhouse"), 2, 40, 7], [interiorProfile("european-townhouse"), 3, 80, 8],
          [interiorProfile("farmhouse-1930s"), 2, 60, 7], [interiorProfile("farmhouse-1930s"), 2, 60, 9], [interiorProfile("medieval-cottage"), 2, 30, 4],
          [inn, 1, 40, 7], [inn, 2, 60, 7], [inn, 3, 100, 5],
        ];
        groups.push({ name: "storeys", profiles: cases.map(([pr, storeys, plot, seed]) => ({ ...pr, label: `${pr.label} · ${storeys} storey${storeys > 1 ? "s" : ""} · ${plot} tiles · seed ${seed}`, _storeys: storeys, _plot: plot, _seed: seed })) });
      }
      if (ids.includes("outside")) {
        // The same profiles fitted to sprites of different size and shape outside.
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        const { buildingModels } = await import("/src/content/graphics/models.ts" as string);
        const cases: [string, string, number][] = [
          ["mesopotamian-temple", "religious-mesopotamian-temple-small-0", 1], ["mesopotamian-temple", "religious-mesopotamian-temple-medium-0", 1],
          ["roman-domus", "roman-domus-roman-italian-medium-0", 1], ["roman-domus", "roman-domus-roman-italian-large-0", 2],
          ["medieval-cottage", "house-med-1", 1], ["european-townhouse", "euro-paris-1-urban-cottage", 1],
          ["mesoamerican-house", "casa-oaxaca-0", 1], ["maghrebi-dar", "westasian-courtyard-maghrebi-small-0", 1], ["maghrebi-dar", "westasian-courtyard-maghrebi-large-1", 2],
        ];
        groups.push({ name: "outside", profiles: cases.map(([id, frame, status]) => {
          const m = buildingModels[frame];
          const court = /courtyard/.test(m.roofPlan ?? "") || /\b(a|the|its|first|inner|central) (court|courtyard|atrium)\b/i.test(m.description ?? "");
          return { ...interiorProfile(id), label: `${id} in ${frame} (${m.footprint.join("×")})`, _storeys: m.stories, _plot: m.footprint[0] * m.footprint[1], _status: status, _outside: { w: m.footprint[0], door: m.entrance[0], court } };
        }) });
      }
      if (ids.includes("temples")) {
        // Each tradition's temple, named for its place's god, in the medium Mesopotamian sprite.
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        const { localProfile } = await import("/src/content/interiors/select.ts" as string);
        const { buildingModels } = await import("/src/content/graphics/models.ts" as string);
        const m = buildingModels["religious-mesopotamian-temple-medium-0"];
        const cases: [string, string, string, number, number, number][] = [
          ["Ur", "mesopotamian-temple", "mesopotamian-temple", 46.1, 30.96, -2600], ["Babylon", "mesopotamian-temple", "mesopotamian-temple", 44.42, 32.54, -580],
          ["Nineveh", "mesopotamian-temple", "mesopotamian-temple", 43.15, 36.36, -700], ["Hattusa", "mesopotamian-temple", "hittite-temple", 34.61, 40.02, -1300],
          ["Thebes", "nile-temple", "pharaonic-temple", 32.65, 25.72, -1300], ["Athens", "classical-temple", "greek-temple", 23.73, 37.97, -430],
          ["Rome", "classical-temple", "roman-temple", 12.48, 41.89, 100], ["Chartres", "gothic-church", "gothic-parish", 1.49, 48.45, 1300],
          ["Novgorod", "orthodox-church", "rus-church", 31.27, 58.52, 1200], ["Seville", "baroque-church", "spanish-american-church", -5.99, 37.39, 1700],
          ["Chang'an", "chinese-temple", "chinese-temple", 108.94, 34.26, 750], ["Kyoto", "japanese-temple", "japanese-temple", 135.77, 35.01, 1400],
          ["Thanjavur", "hindu-temple", "dravida-temple", 79.13, 10.79, 1050], ["Ayutthaya", "wat", "wat", 100.57, 14.35, 1600],
          ["Tikal", "maya-temple", "maya-temple-pyramid", -89.62, 17.22, 700], ["Cusco", "inca-temple", "andean-platform-temple", -71.97, -13.52, 1500],
          ["Ile-Ife", "orisha-shrine", "orisha-shrine", 4.56, 7.48, 1300], ["Kona", "heiau", "heiau", -155.99, 19.64, 1700],
        ];
        groups.push({ name: "temples", profiles: cases.map(([city, id, use, lon, lat, year], n) => {
          const pr = localProfile(interiorProfile(id), `religious.${use}`, { lon, lat, year });
          return { ...pr, label: `${pr.label} · ${city}`, period: year < 0 ? `${-year} BCE` : String(year), _seed: 7 + n, _storeys: m.stories, _plot: m.footprint[0] * m.footprint[1], _outside: { w: m.footprint[0], door: m.entrance[0], court: true } };
        }) });
      }
      if (ids.includes("bare")) {
        // Advice, not a gate: the share of floor that standing furniture covers, barest first.
        const { interiorProfiles } = await import("/src/content/interiors/index.ts" as string);
        const flat = new Set(["rug", "clutter", "door", "window", "cat", "pegs", "plates", "frame", "map", "clock", "tapestry", "shrine", "horns", "mat"]);
        const rows = interiorProfiles.flatMap((pr: any) => {
          const size = pr.rooms?.[0].size ?? pr.size;
          try {
            const b = planBuilding(pr, { seed: 7, status: 1, colorway: 0, w: size[0], d: size[1], hour: hour as number, outside: { w: 12, door: 6, court: false } });
            const floor = b.rooms.reduce((a: number, r: any) => a + r.w * r.d, 0);
            const used = b.props.filter((q: any) => !q.wall && !flat.has(q.kind)).reduce((a: number, q: any) => a + q.w * Math.max(1, q.d), 0);
            return [{ pr, kind: pr.institution ?? (pr.uses ? "public" : "home"), share: used / floor }];
          } catch { return []; }
        }).sort((a: any, b: any) => a.share - b.share);
        const by = new Map<string, number[]>();
        for (const r of rows) by.set(r.kind, [...(by.get(r.kind) ?? []), r.share]);
        const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
        const text = [...[...by].map(([k, v]) => `${k.padEnd(12)} ${String(v.length).padStart(3)} profiles, median ${pct(v[v.length >> 1])}`), "--- barest 20",
          ...rows.slice(0, 20).map((r: any) => `${r.pr.id.padEnd(28)} ${r.kind.padEnd(10)} ${pct(r.share)}`)].join("\n");
        groups.push({ name: "bare", text, profiles: rows.slice(0, 9).map((r: any) => ({ ...r.pr, label: `${r.pr.id} · ${pct(r.share)}` })) });
      }
      if (ids.includes("shops") || ids.includes("serving")) {
        const { shopFor, shopKinds } = await import("/src/content/interiors/shops.ts" as string);
        const { interiorProfile } = await import("/src/content/interiors/index.ts" as string);
        const where: [string, string, number, number, number][] = ids.includes("serving") ? [
          ["cafe", "farmhouse-1930s", -95, 30, 2026], ["pub", "farmhouse-1930s", -95, 30, 2026], ["eatery", "farmhouse-1930s", -95, 30, 1955],
          ["cafe", "european-townhouse", 2.3, 48.9, 1780], ["pub", "european-townhouse", -0.1, 51.5, 1780], ["cafe", "japanese-minka", 135.8, 35, 1750],
        ] : [
          ["grocery", "art-deco-apartments", -74, 40.7, 1935], ["drink", "roman-domus", 14.5, 40.75, 79],
          ["bread", "flemish-townhouse", 4.9, 52.4, 1650], ["tools", "medieval-cottage", -0.1, 51.5, 1400],
          ["meat", "roman-domus", 12.5, 41.9, 100], ["cloth", "maghrebi-dar", -5, 34, 1500],
          ["apothecary", "flemish-townhouse", 4.9, 52.4, 1650], ["tea", "japanese-minka", 135.8, 35, 1750],
          ["fine", "japanese-minka", 135.8, 35, 1750], ["general", "farmhouse-1930s", -0.1, 51.5, 1900],
          ["candles", "medieval-cottage", -0.1, 51.5, 1400], ["timber", "medieval-cottage", 2, 47, 1300],
          ["fish", "roman-domus", 12.5, 41.9, 100], ["pots", "ming-study", 116, 40, 1600], ["leather", "flemish-townhouse", 4.9, 52.4, 1700],
          ["tobacco", "european-townhouse", -0.1, 51.5, 1880], ["apothecary", "european-townhouse", -0.1, 51.5, 1850], ["tobacco", "european-townhouse", -74, 40.7, 1880], ["drink", "european-townhouse", 2.3, 48.9, 1780], ["books", "european-townhouse", -0.1, 51.5, 1850], ["fine", "european-townhouse", -0.1, 51.5, 1850],
        ];
        groups.push({ name: ids.includes("serving") ? "serving" : "shops", profiles: where.map(([kind, home, lon, lat, year]) =>
          ({ ...shopFor(interiorProfile(home), shopKinds.find((k: any) => k.id === kind), { lon, lat, year }), label: `${kind} in a ${home}`, period: String(year) })) });
      }
      const { T, FLOOR_X, FLOOR_Y } = await import("/src/render/interiors/pixel.ts" as string);
      const render = (pr: any, status: number, firstRoom = false) => {
        const size = pr.rooms?.[0].size ?? pr.size;
        const b = planBuilding(pr, { seed: pr._seed ?? 7, status, colorway: 0, w: size[0], d: size[1], hour: hour as number, storeys: pr._storeys, plot: pr._plot, outside: pr._outside, site: pr._site });
        const cv = document.createElement("canvas");
        const room = new PixelRoom(cv);
        // As the game lights a room (WorldScene), so the sheet looks like play.
        room.lighting = "layer";
        room.set({ ...b.plan.rooms[0], w: b.plan.w, d: b.plan.d, entrance: b.plan.entrance[0], hour }, b.props, b.plan);
        for (let i = 0; i < 30; i++) room.frame(0.05);
        if (!firstRoom) return cv;
        // Just the first room, with the wall above it.
        const r = b.rooms[0], x = FLOOR_X + r.x * T - 10, y = FLOOR_Y + r.y * T - 62, w = r.w * T + 20, h = r.d * T + 74;
        const out = document.createElement("canvas");
        out.width = w; out.height = h;
        out.getContext("2d")!.drawImage(cv, x, y, w, h, 0, 0, w, h);
        return out;
      };
      return groups.map((g) => {
        const cells = g.profiles.flatMap((pr) => (pr._status !== undefined ? [pr._status] : statuses as number[]).map((status) => ({ pr, status, cv: render(pr, status, g.name === "shops" || g.name === "serving") })));
        const k = 2, pad = 16, head = 34, colW = Math.max(...cells.map((c) => c.cv.width)) * k + pad;
        const cols = 3, rows = Math.ceil(cells.length / cols);
        const rowH = Array.from({ length: rows }, (_, r) => Math.max(...cells.slice(r * cols, r * cols + cols).map((c) => c.cv.height)) * k + head + pad);
        const sheet = document.createElement("canvas");
        sheet.width = cols * colW + pad;
        sheet.height = rowH.reduce((a, b) => a + b, 0) + pad;
        const g2 = sheet.getContext("2d")!;
        g2.fillStyle = "#14121a";
        g2.fillRect(0, 0, sheet.width, sheet.height);
        g2.imageSmoothingEnabled = false;
        cells.forEach((c, i) => {
          const x = pad + (i % cols) * colW, y = pad + rowH.slice(0, Math.floor(i / cols)).reduce((a, b) => a + b, 0);
          g2.fillStyle = "#eee9d2";
          g2.font = "bold 18px system-ui";
          g2.fillText(`${c.pr.label} · ${["humble", "common", "elite"][c.status]} · ${c.pr.period}`, x, y + 22);
          g2.drawImage(c.cv, x, y + head, c.cv.width * k, c.cv.height * k);
        });
        return { name: g.name, url: sheet.toDataURL(), text: g.text };
      });
    },
    [asked, hour, statuses] as const,
  );
  for (const s of sheets) {
    if (s.text) console.log(s.text);
    await writeDataUrl(s.url, `artifacts/interiors/${s.name}.png`);
  }
});
