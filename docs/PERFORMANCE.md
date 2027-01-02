# Performance

Where the expensive work happens, how it is kept off the main thread, and how
to measure. Measure before optimising, and never assert wall-clock timings in
tests.

## How load and play stay fast

- **World preparation runs in a worker.**
  - `src/runtime/preparation.ts` prepares a new world in a cancellable worker.
  - `src/world/v3/prepared.ts` defines the structured-clone geometry it hands
    back. That geometry is a cache, not a save format. Bump `PREPARED_VERSION`
    when its shape or content changes.
  - `src/runtime/prepared-store.ts` caches it.
  - In a build, the worker is a chunk of the app (`src/runtime/world-worker.ts`
    and its plugin in `vite.config.ts`), so it shares the page's geography and
    model chunks instead of downloading its own copy.
  - The worker answers a `hello` once its modules have loaded. Only then
    does it get its job and the scene art start downloading, so the two do
    not share the connection. A start cancelled before that keeps the
    loading worker for the next one.
  - On desktop, `src/runtime/terrain-worker-owner.ts` hands the warmed worker to
    the terrain stream. On phones it terminates after preparation, and terrain
    rasters time-sliced on the main thread (`workerBudget() === 0`) rather than
    holding a second copy of the world and module graph in a worker.
  - On phones, the splash screen skips speculative background world preparation
    and defers loading the session and scene chunks until the preparation worker
    terminates, so the tab never holds two copies of the world generator at once.
  - For a first start, `warmTerrainPool` starts the rest of the terrain pool
    as soon as the world exists, and every terrain worker works out the ground
    around the door while the scene boots. The scene adopts those workers
    instead of growing cold ones. If a terrain worker fails, the stream
    requeues missing ground for the same time-sliced renderer phones use.
    After 20 seconds waiting for the first playable frame, the arrival screen
    offers a retry with the same setting and seed. Waiting never restarts it.
- **Job assignment** counts occupied workplace slots once per resident selection,
  then reuses the vacancies across eligible trades. Counts are refreshed for the
  next resident so workplace capacity and household-only jobs stay accurate.
- **Tap-to-walk** shows the destination on the first frame. The route search
  then runs in four-millisecond slices, including when a new obstacle forces
  a detour. An outdoor search indexes doors and solid objects once for the route.
  Another tap or a manual step cancels the pending search.
- **Resident routes** are prepared in slices during simulation ticks. Residents
  advance through their searches in a fixed order. Street markers and the
  minimap filter sellers by distance before checking availability. Drawing a
  resident or a seller reads the completed routine without starting a search.
- **The first outdoor step** reuses the resource and boulder blocks surveyed
  during world preparation. The worker also prepares wild animal groups near
  the starting door, including variants for tidal flats. Edited terrain or a
  change of season triggers a live survey. Daily street traders are prepared
  during loading, including for indoor starts, and keep their routes when the
  map exits finish loading.
- **Map exits** finish in the background on a fresh connected start. The desktop
  preparation worker sends each crossing to the live world. Phones use short
  slices of the same search on the live map. A nearby border or a walking
  destination near the edge gets priority. Later maps prepared for a crossing
  include their routes on arrival. Each search starts at a preferred crossing
  and works toward the spawn.
  Only a failed search triggers whole-map reachability discovery; its terrain
  and obstacle lookups are shared across exits. Collision and slope checks
  leave cosmetic ground wear for the first detailed sample of each cell. A
  route to the map edge can cross a forest without surveying 25 cells
  for tree cover around every step. The prepared world carries cached
  terrain within 32 tiles of the spawn. Distant cells used to find the
  exits can be regenerated when the player reaches them.
- **Terrain chunks own their resources.** `src/render/resources.ts` records
  each chunk's objects and textures, and `releaseTexture` / `releaseCanvas`
  zero non-pooled backing canvases so WebKit releases native surfaces right
  away. `src/runtime/device.ts` caps the terrain worker pool at zero on a phone
  (time-sliced on the main thread) and up to three on desktop.
- **Living water** compiles one WebGL program per renderer during scene preload.
  Each wet chunk supplies its own mask, textures and coordinates to that program.
- **Shared geography and building tables.** Earth coastlines, rivers and
  buckets (`src/world/geography/atlas.ts`), climate runs (`climate-map.ts`),
  and ecoregions (`ecoregions.ts`) pack into flat typed arrays and clear their
  parsed JSON arrays at import. `src/content/graphics/models.ts` indexes
  `models.generated.json` lazily from raw text and parses models on first
  access. `scripts/prepare-atlas-index.mjs` precomputes the land-mask index, so
  the runtime decodes it instead of scanning polygons.
- **The minimap** (`src/ui/Minimap.tsx`) keeps a padded terrain canvas and
  crops it as the player moves. When the walk uses up the padding, the small
  map shifts the ground it has and samples only the uncovered strip. It
  repaints whole when the world changes, a place comes to life, or the jump is
  longer than the map. The region and full-screen maps always repaint whole.
  A corner map uses the frame budget only while rebuilding. A full-screen
  map can paint four-millisecond slices between animation frames, so a slow
  scene behind it does not hold up the next slice.
- **Terrain streaming takes what is left of the frame.** The scene calls
  `TerrainStream.update` after Phaser has rendered, with ten milliseconds less
  what the frame has already spent. Streaming gets between half and one and a
  half times `terrainInstallBudget`, and never less than the whole budget while
  the chunk underfoot or ahead is missing. None of it runs while the 3D view
  draws, and only one terrain worker is kept for it.
- **Interiors** (`PixelRoom` in `src/render/interiors/pixel.ts`) keep the
  room's painting until a prop, the hour or the damage changes. Flames, motes
  and the light layers are redrawn over it 30 times a second, 12 on a phone.
  A room whose props animate themselves (a sleeper, a plant, a cat, a
  television) is repainted 8 times a second.
- **Obstacles** share one cell and object index across steps and tap routes.
  `Engine.indexedObjects` checks the object list, positions, footprints and
  memberships before reuse. Open and broken flags are read from the objects.
- **The interface renders after the game's frame.** `App` hears the runtime in
  the task after an emit, so a step's frame carries the scene's work and not
  React's as well. On a 3D walk it hears four or five times a second, not at
  every tile. The view it reads is worked out only when something asks.
- **The 3D view shares out each frame** (`Diorama.frame`). Ground and houses are
  built in slices with what the game's own step has left, two seconds ahead of
  the walk. What remains after drawing goes to `Engine.foresee`, which works out
  land that people and animals will soon ask about. It only fills caches whose
  answers never change, so how far it gets changes nothing that happens.
  Residents' routes are not like that: they advance by fixed slices per tick.
  People and animals use bounds that cover their animated poses for view
  and shadow culling. The lens stores ambient occlusion and depth in two
  half-resolution channels. One final pass applies contact shade, tilt-shift,
  bloom from a quarter-size mip chain and colour. Auto drops bloom before
  reducing resolution and restores detail after steady frames. A 30 Hz cap
  alone never reduces quality.
- **Drawing** covers the viewport plus a margin, not the observation radius.
  Drawing never activates simulation content.
- **NPC step timing.** `src/render/entity-presentation.ts` staggers NPC steps
  with seeded offsets. This is presentation only, with no timers in the
  simulation.
- **Saves** are coalesced to at most one per 500 ms during continuous input,
  with a flush when the page is hidden.
- **Canvases** whose pixels are read back (character frames, shadows) are
  created with `willReadFrequently`.
- **Lab routes** are chosen in `src/main.tsx` before the game bootstrap loads,
  and the Audio Lab is lazy.

## Phone memory

iOS Safari kills the tab, with no error, when it passes its memory budget.
`src/runtime/vitals.ts` writes a snapshot to `localStorage` every two seconds,
so the next load can say what the dead session held. Add `?vitals=1` for an
on-screen readout, or read `window.__vitals.now()` and `.last()` from a remote
inspector.

The same readout times frames on the device itself. While it is on, the bar
shows `fps`, `p95ms`, `worstMs` and `hitches` (frames of 24 ms or more), and
the full view lists the costliest sections of the frame and the last few
hitches with what each was spent on. The sections are the `mark` / `timed`
calls of `src/render/perf-switches.ts`; time no section claims is
"unattributed", which includes waiting for the display.

Chrome at phone size (`isMobile`, scale 3) holds roughly 180–200 MB of live V8
heap in play (down from ~400 MB when a terrain worker held a second copy of the
world and the atlas/model JSONs were kept parsed), plus decoded textures (~130–145 MB)
and GPU buffers. `getHeapUsage` sees only V8; take a
`disabled-by-default-memory-infra` dump (or `vmmap -summary` on macOS WebKit) to
see the rest.

- **Music notes** use up to about 1.2 MB of decoded audio each. The synth
  worker prepares four seconds of notes ahead. The scheduler holds the
  opening for loops and the upcoming buffers until their notes play. A shared
  cache keeps the 24 most recently used timbres on phones or 128 on desktop.
- **h3-js** reserves 32 MB at import; `vite.config.ts` starts it at 8 MB.
- **Terrain chunks** reuse a padded grid of terrain samples when painting
  their ground and contours. On phones the terrain stream builds previews,
  ground tiles, contour rows and water masks in slices on the main thread.
  It covers the viewport with flat previews first. Visible wet previews run
  the living-water shader with one mask sample per 4 × 4 world pixels until
  the finished shoreline installs. Detailed terrain starts
  underfoot, then in the next missing chunk along the first 32 route steps.
  Visible water takes priority over the remaining ground.
  Dry chunks with shadows disabled skip the water mask and shadow receivers.
  The phone keeps completed chunks half a chunk past the wanted ring.
- **Pixel textures over CanvasTextures**: living water layers, full-chunk
  ground pages, window glows/halos, grounded rock/mangrove overlays, fauna
  coat swaps, and phone character frames and shop signs upload directly via
  `addPixelTexture` (`addUint8Array`) instead of triple-buffered
  `CanvasTexture`s. On phones, building wear overlays, puddle reflection masks,
  and water reflections are skipped, and sculpted portraits cap their base
  cache at 16 and terminate their worker when idle.
- **No background world prefetch on phones**: `MapTravel.observe` skips
  speculative border staging and cross-border NPC gathering trips on phones so
  a second `world-worker` and `SettlementWorld` are never allocated while
  playing; neighboring maps still load on demand when the player crosses a
  border or takes a voyage, and `visited` is capped at 4 snapshots.
- **Decoded textures**: large building, fauna, harbor, and conveyance sheets
  are paged into 1024px pages (`scripts/art/page_sheets.py`) so a town decodes
  only the pages it draws. Startup preloads buildings near the player. The
  page indexes store cut rectangles, pivots and trim offsets as numbers.
  Phaser expands the frame records when it loads each page, and
  `WorldScene.pruneLazySheets` evicts unused lazy pages on phones.
  Never scale a CSS sprite sheet's `backgroundSize`: it makes
  the browser rasterise the whole sheet at that size.
- **GPU buffers**: the game disables Phaser's unused Pre FX pipeline. Its
  default pool allocates three color and depth targets per size at boot,
  including three the size of the game canvas. The camera's night grade
  and tilt shift use post-processing instead. On phones the drawing buffer
  follows width changes immediately on rotation. Height-only changes wait
  for the browser bars or keyboard to settle.

## Measuring

```sh
npm run build && npm run preview -- --port 4173
npm run measure:performance -- sample-name
```

- `PERF_FIRST_STEP=1 PERF_WORLD="A gatherer in Acapulco, 1039 BCE"` measures the Begin click through the first keyboard move that changes the player’s position. It dismisses the opening card as soon as it can and records a screenshot. On desktop it also counts finished crossings at that step.
- `PERF_URL` sets the server and accepts the game's choices, for example
  `http://127.0.0.1:4173/?style=diorama&ui=new&seed=review`.
- `PERF_PROFILE=1` writes Chrome CPU profiles. Minified names are unreadable:
  for a profile to read, build with `npx vite build --minify false`.
- `PERF_WALK=24` then stands for four seconds and walks for 24 with held
  arrow keys, turning when blocked, and reports each as frame percentiles,
  hitches and milliseconds per frame by section. Unlike the scripted moves,
  this is real input: every step pays for its redraw and interface update.
- `PERF_BROWSER=webkit` runs Playwright's WebKit, the nearest desktop stand-in
  for iOS Safari; with `PERF_MOBILE=1` it uses an iPhone profile. Headless
  WebKit draws at 30 frames a second, so read its section times, not its fps.
  It has no memory sampling, CPU profile or throttle.
- `PERF_CPU=4` slows Chrome's main thread four times, about a mid-range phone.
- `PERF_MEMORY=1 PERF_MOBILE=1 PERF_WORLD="A baker in Paris, 1400 CE"` samples
  phone-sized memory.
- `PERF_CARD_MS` and `PERF_IDLE_MS` change the holds.

For a fixed walk and repeated room visits, use a production preview with
the Kyoto dyer. Run each style twice with the same browser and no other
games running. Change the output name for each run.

```sh
PERF_WORLD='A dyer in Kyoto, 1350' PERF_URL='http://127.0.0.1:4173/?style=diorama&ui=new&seed=review' \
  PERF_VISITS=20 PERF_MEMORY=1 PERF_CARD_MS=1200 PERF_IDLE_MS=4000 PERF_FRAMES=120 \
  npm run measure:performance -- kyoto-diorama-1
```

At 07:10 the dyer steps south from (−66, 55) into the street. After two
warm-up laps, `revisits.walk` covers six round trips from x = −66 to −62
along y = 56, crossing the chunk boundary at x = −64 in both directions.
The 48 steps follow a different route from the older town's (−72, 59)
start. Compare builds using the same street layout and route.
`revisits.inside` samples three seconds in
the furnished home after settling. `revisits.rooms` covers repeated visits to
the same home, with a profile opened every five visits. Sample zero is the
warm-up. Compare room counts with rooms and street counts with streets.
Each walk step reports time spent in `act` and in the two `observe` calls,
in milliseconds. With `PERF_PROFILE=1`, the fixed walk gets its own
`-route.cpuprofile` before the visits. Profile separately from timing runs.
The model sections measure main-thread work, including submitting draws.
They cannot tell how long the GPU took. Unattributed time includes waiting
for the display.
Three's geometry and texture counts measure live resources in the main
renderer. They do not measure GPU bytes or the separate portrait renderer.
Use the memory samples by phase for the JS heap, including workers.

The harness reads terrain metrics from the Phaser canvas (`data-ready`).
`readyMs` measures time to terrain readiness and `visibleMs` waits for the
active renderer to present the scene with the fade open and the terrain
queue drained. Check `view` for the requested and displayed styles, layout,
viewport and zoom, especially in a space that uses the pixel fallback.

The default run measures long main-thread tasks,
360 frames and 40 movement commands. The movement loop waits for pending terrain
to finish and stays close to its starting point. To measure streaming, also
follow a continuous walk across chunk boundaries (`PERF_WALK`). Run one
browser at a time. On a busy machine frame times are noise; compare shares of
a CPU profile, or section times between two runs made back to back.

From any build, a script or a remote inspector can time frames itself:
`__vitals.profile(true)`, play, then `__vitals.frames()`; `resetFrames()`
starts a new run.

`npm run bench:routines` measures route search time, visited cells and failed
stops in eight parts of a city. `scripts/capture-benchmark.ts` covers
screenshot timing.

## Rules of thumb

- **Profile first.** No ECS, renderer rewrite or generic event bus without
  profile evidence that the cost is there. The last real hotspot was a pixel
  readback, not architecture.
- **Check importers before deleting a compatibility path.** v3 and the labs
  still import some shared code from older paths. The labs are authoring
  tools: keep them, but keep them out of the game's entry chunk.
