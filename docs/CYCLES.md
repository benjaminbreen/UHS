# Bicycles and motorcycles

Seventeen kinds of machine, from the 1817 running machine to the sports
motorcycle, with the pulled rickshaw and the carried sedan chair and
palanquin, each drawn procedurally, parked about
towns of its period and ridable. They extend animal riding (`docs/FAUNA.md`, `src/core/riding.ts`):
a ridden cycle is `player.riding` with a `cycle` field, so everything that
already asks "is the player mounted" holds.

## Where the code is

| What | File |
|---|---|
| Kinds, period and region weights, looks, handling model, tricks | `src/core/cycles.ts` |
| Pixel painter: eight headings, parked and fallen | `src/render/cycles/paint.ts` |
| Scene textures, and drawing the ridden and parked machines | `src/render/cycles/sprites.ts`, `rider.ts` |
| Rider poses (`cycle`, `cycle-tuck`, `cycle-high`, `cycle-ape`, `cycle-scoot`, `cycle-stand`, `moto`) | `src/render/characters/doll/draw.ts` |
| Mount, park, spill, bell, pump, buy | `src/core/engine.ts` (`mount-cycle`, `cycle-spill`, `ring-bell`, `cycle-service`, `buy-cycle`) |
| Input, momentum, skids, air tricks, sounds | `WorldScene.cycleInput` and the methods beside it |
| Placement in towns | `parkCycles` in `src/world/v3/plan.ts` |
| Passing riders | `wheelman`, `cyclist`, `motorcyclist`, `rickshaw-puller` in `src/content/wayfarers.ts` |
| The machine a trade starts with | `tradeCycle` in `src/core/cycles.ts`, stood by `Engine.standTradeMachine` |
| Rack, pump and jump art | `scripts/art/props_b/kerbside.py` |

## The machines

`CYCLE_SPECS` gives each kind its years and handling; `cycleKindsFor` weights
them by region and year (high wheels in the 1870s and 80s West, the black
roadster everywhere after 1890, mopeds across south-east Asia from the 1980s,
no motor before the region's `modernity().motor`). A `CycleLook` is one
machine: kind, paint, tyres, saddle and what it carries (basket and its
load, rack, box, panniers, mudguards, spoke reflectors, flag, streamers),
drawn deterministically from a key.

The painter authors geometry small and lays it out larger (`K`), so a wheel
stands as high as a chibi rider's hip. The saddle, pedals and grips are placed
from `CYCLE_SEATS`, which the doll's poses read too: change a seat there and
both move together. A machine is two layers, one behind the rider and one in
front, so the front wheel and bars cover the legs head-on and the back wheel
covers them from behind.

A machine has eight headings, like the doll that rides it. Side, head-on and
from behind are drawn; the four diagonals are the side drawing turned an
eighth in `Layer.put` (three columns become two and step one row, a clean
two-to-one line), with the tread's width and the handlebar drawn across
afterwards. A new kind drawn side-on gets its diagonals for nothing. The
scene passes the eased eight-way facing, so a turn swings through the
headings between, and a 360 in the air goes round all eight.

Three kinds are `pulled`, worked on foot. The first is the rickshaw: the "rider" walks between its
shafts in the doll's `pull` pose, and `rickshaw()` in the painter draws it in
pixels behind them. Side-on the puller stands just ahead of the frame's
anchor with the near shaft drawn over them. End-on the seat stands up the
screen from the puller heading south and down it heading north, where its
hood hides them to the shoulders. It is slow, does not hop, coast or spill,
and its prompts say "Pull", "Take the shafts" and "Set it down".

Review sheet: `npm run capture:characters -- cyclists`.

## Riding

- `E`/`F` beside a machine gets on; the alternate verb gets off. Beside a rack
  it is locked there. Selecting a machine shows what kind it is and offers
  "Ride it" (and "Buy it" at a shop); from a distance the player walks over
  first.
- Holding a direction builds speed toward the kind's cruise; `Shift` sprints
  (or opens the throttle). Tapping `Shift` in rhythm is the same cadence burst
  as spurring a horse and costs breath on a pedal machine.
- Letting go coasts. Pressing the way back at speed locks the wheels into a
  skid; a sharp turn at speed drifts. Soft ground slows a road machine far
  more than a mountain bike (`rough`). A drop in ground level adds speed.
- Hitting something at a sprint is a spill: the machine goes down, the rider
  is thrown, and on a high wheel that happens at cruising speed and goes over
  the bars. The harm grows with speed, and above 9 cells a second a crash
  can kill: rarely on a bicycle, often on a fast motorcycle (`crashKills`).
- `Space` hops (kinds with `hop`), or pops a wheelie at a standstill. A jump
  prop under the wheels at speed throws any machine three cells.
- In the air on a BMX, mountain bike, chopper or dirt bike: the key against
  the way of travel is a backflip, with it a front flip, across it a tabletop,
  `Space` again a 360. Landed tricks score style, chained landings multiply
  it, and a flip not brought round is a spill.
- The primary verb rings the bell or sounds the horn, which scatters birds.
  Beside a pump it tunes the machine (8% faster until its next spill).

`cycleStep` in `src/core/cycles.ts` is the whole handling model and is pure;
`tests/cycles.test.ts` covers it.

## In the world

A cycle standing about is a `WorldObject` with a `cycle` look and no atlas
sprite: the scene paints it. While ridden its object stays in
`state.objects` marked `carriedBy`, because `populateNearby` restores any
initial object missing from the list.

`parkCycles` stands machines by doors (more where everyone rides), at the
kerb's racks, and for sale outside one shop per town from 1890, which it
renames and gives a pump. From 1972 it lays a line of two jumps on open
ground. Shop machines carry a `price` and the shopkeeper as `owner`; riding
one off unpaid is theft like any other.

The sedan chair and the palanquin are also `borne`: two carry them, and
`chair()` draws both. A sedan chair is a closed box on two poles held at hand
height (the `pull` pose); a palanquin hangs under one pole on the shoulder
(the `bear` pose). A `sedan-chairman` gets the chair, as does a
`palanquin-bearer` in China; elsewhere a bearer gets the palanquin, plain
bamboo in Japan for the kago. The player takes the front. The object's `mate`
names the actor who takes the back, made with the chair by
`standTradeMachine` and held beside it by an errand. Lifting needs the mate
within five cells ("It takes two to carry"). While the chair is up the mount
records `cycle.mate`, the engine keeps that actor on the player's cell each
tick (`bearStep`), and the scene hides their own figure and draws them at the
rear pole from `CycleArt.mate`, a step out of time with the player. Setting
it down stands the mate beside it again.

A player whose trade works with a machine starts with one of their own
(`owner: "player"`, id `player-machine`), stood beside them where the day
opens out of doors or else by their door: a rickshaw puller's rickshaw from
1869, an errand boy's carrier bicycle with its basket (1890 to 1960), a
postman's from 1900, a courier's from 1895, a delivery rider's moped or
bicycle, and a chairman's or bearer's chair with their mate standing by it. Where rickshaws plied for hire (`rickshawsAt`: Japan to 1945, China
to 1950, south and south-east Asia) two wait at the upper edge of a paved
square and can be taken out by anyone, and pullers pass on the roads.

## Not built

- The cycle rickshaw. A puller after 1950 still gets the hand-pulled one.
- A rickshaw or chair carries nobody. Fares are the day's work cards, not a
  passenger on the seat.
- Chairs for hire at a stand and passing chairs on the road. Only a player
  in the trade has one.
- The diagonals of the rickshaw and both chairs are the side view sheared,
  and end-on a palanquin is hidden behind its bearers.
- `study-propb-rickshaw-0`, the static sprite the Tokyo stands used, is still
  in the prop atlas with nothing placing it.

- The bicycle shop has no building frame of its own. It is one of the town's
  ordinary shops (a general dealer's where there is one), renamed, and known
  by its signs: the `bicycles` trade letters its board (`signs.ts`,
  `sign-words.json`) and the `Wheel` emblem hangs where the street hangs
  trade signs. A front with no sign slot and no hung signs shows only the
  machines and the pump outside.
- Residents do not ride. Only passing travellers do.
- No touch controls for tricks.
