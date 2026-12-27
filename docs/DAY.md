# A day: work, cards and Today

Devotional errands can require a particular tradition or school. The day picker checks the resident’s affiliation and the available building. The gurdwara meal accepts participants from any tradition.

How a played day works: the trade's three steps, the places they happen, the
choice cards on the way, the Today list and the evening ledger. Health and
death are in [LIVES.md](LIVES.md), the years after the day in
[TIME.md](TIME.md), plots in [PLOTS.md](PLOTS.md).

Entry files: `src/content/economy/recipes.ts`, `src/content/economy/processes.ts`,
`src/core/work-places.ts`, `src/content/cards/`, `src/core/cards.ts`,
`src/ui/task-view.ts`, `src/ui/EveningLedger.tsx`.

## The shape of a day

World Weaver starts with a decision in Today. Each response reveals a
different problem with two ways to resolve it. The countdown starts after
the first action and stops when you choose a response. Missing the deadline
closes the opportunity and records what happened. Actions show their time,
fatigue and any change to trust, inventory or splashdown time. You need the
item to give it away and the person nearby to change their trust.
A response can lead to a person or a kind of building (`who`, `at`). `who`
is one of the opening's named people, or "boss" or "neighbour", which the
game fills with real people of the town. Today
then offers **Go to …**, the second decision can only be answered there, and
its countdown is at least 45 minutes. A town without that building drops the
requirement. Labels and outcomes may use the work cards' slots (`{boss}`,
`{work}`, `{good}`, `{crop}`).

An opening sets aside the first day's work, errands and callers only until
it is answered or lapses; then the day is the person's own. A staged scene
with nothing to decide holds the whole first day.
Away from town, the sidebar shows the voyage, remaining
light underground or camp supplies. Prison has its own routine and map.

The player wakes at the trade's hour (a recipe's `rises`: bakers at three,
farmers at dawn). Today lists the day's work, its occasions (festivals,
errands, commissions) and the plot. A full day's work requires a work plan;
without one, only tasks with their own completion conditions can appear.
Each entry is somewhere. The player walks
there, a card may come up, and holding F does the step (on a phone, one tap of Work works on
until tapped again). At night the ledger
tells the day back and offers **Another day**, **Let the years pass** or
**To the end**.

When a life aim asks you to speak to someone or bring them food or water,
**Find** on Today or the aim’s detail card walks to that person. **Show on map**
marks where they were, not where they’re going. Time pauses briefly on
arrival so you can choose
**Talk** or take the item in hand and choose **Give**. A greeting counts toward
the aim when the person feels neutral or better. On a phone, Today reopens
when you find them.

Every card trades one scarce thing for another: hours, coin, the batch, the
goodwill of a person. No choice is free and every effect shows on the ledger.

Hospital staff collect fresh water and cloths in the preparation room, then take water round and change bedding beside the ward beds. A colleague can ask for cover when spoken to on the ward.

When Today asks you to serve in the langar, attend the gurdwara reading or join Friday prayer, the errand completes when you take part inside the building.

A cultivator can walk into a working parcel or follow **Go** from Today. At the field, **F** or **Choose** opens the usual numbered work card. The choices come from what is growing within reach. A weedy edge can be cleared, bare soil opened or puddled, prepared ground planted in its sowing season, growing rows earthed up or watered beside open water, and ripe crops harvested. Seed comes from the farm’s store. On another household’s parcel, that household receives the crop. A cultivator can keep tending a field after the day’s work, or stop there on the way to another chore.

Each press of **F** or the touch action works one patch. The guide points to the next patch. The yellow **Work row** button walks and works the rest of the selected row. Movement or **Stop** gives control back and **Resume row** continues the same pass. Farm workers visit several spots on their own schedules, tending the same soil and leaving the player’s active patches free.

At a working anchorage, Today guides a porter from the lighter landing to the store. In Amsterdam the porter shoulders a sack of Baltic grain and hooks it onto the warehouse hoist. At a cloth landing the porter takes a tied bale to the cloth counter. Town market counters also pay for one consignment tally per day. Delivery pays one coin and records the shift. Anyone can carry another load for the same fee. From 1611 the Amsterdam Beurs grain broker also offers a one-delivery carrying order worth an extra coin. A merchant can book the next sack there and receive its warehouse receipt when a porter delivers it.

A gatherer can choose a reachable patch from Today or press **F** to open the same numbered card. Each option shows the plant, direction, distance and remaining handfuls. At the patch, **F** or the touch action picks one handful. The yellow **Gather** button walks there, fills the six-handful basket and carries it to the household store. A player can stop and resume the same basket. Where several people gather, the patch can run out before the basket is full.

On dry fallow land in the medieval open-field, Mediterranean wheat, Mesopotamian canal, northern Chinese millet–wheat (from 206 BCE), Ethiopian highland (from 100 CE), and South Asian paddy–millet profiles (from 600 BCE), a village can put up to three farmers to work with ox teams when its plots have room. Inspect a farmer to take the handles, then walk the indicated row and turn at the headland. A cultivator’s **Break the ground** step can also lead to a working team. Each Work action cuts another length. Once the strip is turned, the farmer releases the oxen. In the local cereal’s sowing season, the household spends seed grain to plant the rows. On mixed rice holdings this dry strip takes an upland cereal. The player can help sow, or the farmer sows on a later working day. These cells grow that cereal by its calendar. Grain picked by hand is gone when the farmer brings the remaining crop into store. The strip can be worked again the following year.

In mainland Southeast Asian rice basins from 1200 onward, a rice holding with a suitable flooded bed can put one water buffalo to a plough in the spring planting season. The rice farmer’s transplanting work leads to the bed. Walk behind the buffalo, turn inside the bund and hand the handles back at any point. The farmer resumes that pass. The mixed mud stays visible until somebody plants it. Inspect the finished bed to transplant nursery seedlings, or leave the farmer to plant on a later working hour. The household supplies the seed stock and keeps the harvest.

European pony carts can appear from 1100 through 1924. Where a pony or buffalo cart can reach a grain holding, its lane joins the farm to the market. The carter loads up to twelve measures of surplus grain on a working trip, leaving a week’s grain per household member at home. Delivery transfers the load to a local household, with bakers preferred. Their grain is available for bread or household consumption. Inspect a stopped cart’s driver to take the reins, load at the farm, drive the lane, and unload at market. On a carter’s hauling day the three Work steps use the same cart and stocks. Carts without a reachable grain holding still run their ordinary routes.

## Keeping a house

Some trades have no steps. Their recipe names a kind of house in `hosts`
(`src/content/economy/houses.ts`) and the day is whoever comes in and what
they ask for. The rules are in `src/core/hosting.ts`; the engine only lends it
the room through `HouseHost`. Nothing in it asks a question: the keeper
decides by what they fetch, clean, buy and charge.

Two kinds exist. An innkeeper or publican keeps a `taproom`: their own house,
with its prices, cask, larder, till and name to mind. A bartender or waiter
gives `service` in a house that is not theirs: the same callers and the same
serving, for a wage and whatever people leave over their tabs.

- **Who comes.** Travellers drawn each day from the place's wayfarers, in
  three swells (first light, midday, dusk), more on a market day, in rain, in
  a city and at a house that is well spoken of. One day in five a party
  arrives together. The neighbours who fill any taproom in the evening come
  in one by one and stay for different lengths of time. Everyone walks in
  from the door to a seat and out again when they have paid. Nobody is
  simulated while the keeper is out.
- **What they ask for.** Dishes off the house's own menu (`menuFor`). A drink
  or cold food comes from the bar, a hot dish from the pot, and after dark a
  traveller staying the night asks for a place to sleep. A bubble over their
  head shows which, and reddens once they have grumbled.
- **Serving.** F at the casks draws what is being asked for, up to four in
  hand. F at the fire puts the pot on (two measures from the larder or the
  keeper's hands and one of water; forty minutes; eight bowls) and later
  ladles from it. Meat, fish, eggs, herbs or salt make a good pot, which sells
  for a quarter more. F beside a caller serves them or shows them where to
  sleep.
- **Waiting.** A caller grumbles after half an hour and gives up after an
  hour, sooner in a cold room with no fire. Someone kept waiting twice leaves
  and pays short; someone served quickly tips.
- **Chores.** Each is a prop and none is required. The floor gets dirtier
  with every arrival, faster in rain, and a filthy floor sours people as they
  sit down; the broom clears it. A bed a lodger has left is unmade until the
  keeper shakes out the bedding, and an unmade bed lets for half. The pot
  needs water carried in. The work panel lists what wants doing.
- **The keeper's levers** (their own house only). At the work station before
  closing time the board can be chalked cheap, fair or dear: dear takes more
  on every cup, slows the drinking and costs the house its name. Before noon
  the cask can be watered for ten more measures; some drinkers notice.
- **The cask and the larder.** A house that brews fills its cask overnight
  and each measure drawn costs its grain at today's price. A house that does
  not buys a barrel from the drayman, who calls in the morning when the cask
  is low. Other mornings a seller comes to the door (`hawkers`) with fish,
  meat, eggs, grain, herbs or salt for less than the market asks. What the
  purse cannot cover goes on account until the till is counted.
- **Things that happen** (`HouseKind.events`), at most once a day each: the
  inspector of measures (`inspectorFor`: an ale-conner, a muhtasib, a market
  warden) wants a cup and fines watered drink or a dear board; two people
  who have had enough strong drink square up, and the keeper has eight
  minutes to step between them or lose both unpaid; the dice come out and a
  table stays late; a rat gets at the larder unless there is a cat. About a
  third of travellers have a quirk of their own: a singer with no money, one
  with news of tomorrow, one who pays double, one who leaves something
  behind, one who makes for the door unpaid, one who is hard to please.
- **Closing.** From four hours before the house shuts, F at the work station
  ends the day. Everyone still in pays and goes; lodgers stay till morning.
  An owner keeps the till less what was drawn and bought. The day's served
  and unserved, the floor and the board move how the house is spoken of
  (`reputeAfter`), which sets how many come tomorrow.

To give another trade this day, name a kind in its recipe's `hosts`; it needs
a house whose interior program is `serve` or `inn` and a menu for its bar. A
new kind of house is a row in `houseKinds` with the events it can have.

## Work: recipes and family steps

Each kind of work has a **recipe** (`Recipe` in `recipes.ts`): three steps,
each with a verb in the trade's words, a **place role**, a scene for the task
screen and, sometimes, a card slot. `recipeFor` matches by livelihood id, then
activity, then local name. Recipes can vary by season (`dayOf`, `pieceOf`):
the rice farmer and cultivator have a day per season, and `{crop}` is the crop
on the household's own parcel. Days can also be dated: office staff (clerks,
typists, secretaries, accountants, managers) keep a counting house before
1880, a typewriter office until 1985 and a computer after, all at the
workplace, with cards in `cards/office.ts`. The work of `future-work.ts` has its days in
`future-recipes.ts` and cards in `cards/future.ts`. The street trades, with the lamplighter, night watchman, water carrier
and chimney sweep, have theirs in `street-recipes.ts` and `cards/street.ts`. Office staff are paid a wage by
their supervisor (a recipe's `boss` names who pays, where it is not the
local foreman). Scribes write for clients, copy texts or keep accounts. In
Mesopotamia from about 3400 to 500 BCE they shape a clay tablet, tally barley
deliveries and roll a seal. The count and seal can each cost time or pay.

A recipe's `paid` says how the day turns into coin: a wage (3), takings (2,
plus the goods made) or a client's fee (2 to 5, more from a richer house).
Its `rate` scales that base against a labourer's 1: an apprentice 0.3, a
porter 0.7, a smith or merchant 1.5, a scribe or advocate 2. Each level in the
trade's skill adds 5%. The day's cards then add or take whole coins.

A trade with no recipe falls back to its **process family** (`processFor` in
`processes.ts`): tend, gather, transform, carry or serve, each with three
generic steps. The work stays at the trade's prop (loom, anvil, counter) and
the steps around it go where the work went. **Add a recipe** to give a trade
a proper day; do not add a new step system.

### Place roles

`findPlace(role, ask)` in `src/core/work-places.ts` resolves a `PlaceRole`
(`processes.ts`) to a spot on the map:

- `home`: inside the house, at its bench (the oven, the anvil) or its fire.
- `yard`: the household store out front, or the gate of its own pen.
- `door`: the street door, where the baker sells.
- `field`: the household's own parcel (`plan.parcels`), else the nearest
  worked field.
- `pasture`: a pasture parcel, else fallow, else open ground.
- `wild`: open ground outside the houses.
- `water` and `shore`: the nearest bank.
- `well`: the nearest well.
- `sick`: the nearest house with someone ill in `state.ailments`.
- `market`: a market counter, else the square. Where there was no market, it
  becomes a neighbour's door, worded for barter.
- `client`: the door of the day's client, one of the eight nearest
  households.
- `station`, `line`: the town's railway.
- `workplace`, `gear`, `grounds`: the trade's institution or kit.
- `pit` and `face` (`minePlace` in `src/core/sewer.ts`): the shaft bottom or
  adit mouth of the household's mine, and the day's stall at a face, stope or
  salt chamber. The last step at the pit brings the miner back up.

The player keeps the requested trade even if the town has no vacancy or
specialist workshop. The household work site remains available. A fisher
without a boat works from a reachable bank when there is one.

At the `grounds` step a fisher plays the fishing game instead of holding to
work (`src/ui/fishing/`, opened by the work card's **Fish** button or F). It
ends in one `fish` command listing each fish landed: they go into the
inventory as `fish-<kind>` items from `fishItems` in `fishing.ts`, and
`state.fishLog` keeps each kind's count and heaviest. At an Edo fish counter the basket stays with the player to sell by species, keep or cure. Other landings use
`settleCatch`, which takes the owed share out of the fish carried and the buyer pays
their price for the rest. Trophy fish stay in the player’s basket. Agents and autopilot use the timed fishing step. On an Edo landing it yields ordinary local species. Settings → Developer → **Fishing test** opens the game at a
preset place without recording anything.

The species live in `src/content/economy/fish.json`, grouped by water
(`fishOf` picks the group by climate and culture). A kind may bite only at
night, at dusk, in some seasons or in rain (`biting`), may go into traps, and
fights in one of four styles; a leaper must be given slack while it is in the
air. Ordinary species have item icons built from the same file by
`scripts/art/voxel_items.py` (`--bake fish-`). Besides the cast gear, the
player can set traps, a weir (from the bank) and a set net, which fill on
their own and are hauled with a click. A line or trap sometimes brings up a
find (`fishingFinds`: shells, sticks, an old boot), which lands as an item but
not in the log. A cat may come for the creel: feed it or it takes a fish. **B**
opens the book of this water's kinds, caught or still unknown. Rare shoals are solitary.
Four fictional legendary individuals have their own colours, fighting styles and clues.
An eligible deep shoal has a one-in-a-hundred chance to be legendary. Their names
and best weights appear in the book once caught. Passive gear rolls ordinary catches.

### Desk work

A desk job is one of `DESK_JOBS` in `content/characters/city-work.ts`. Its
recipe steps at the workplace (not the `talk` scenes) are done at the job's
machine instead of by holding to work. `deskMachine(job, year)` in
`content/desk-work.ts` says which: a computer from 1980 (from 1955 for
operators, keypunch and programmers), before that an adding machine for the
jobs that keep figures and for everyone before 1900, a typewriter for the
rest, the telegraph for a telegraph operator and the switchboard for a
telephone operator, and a card punch for a data entry clerk before 1980. A
printer sets the type at the type case, and a power-loom weaver or mill worker
weaves at a loom of a weaving shed (the first step only for all three). `engine.deskJob()` names the step, its machine and its task;
`deskTaskFor` maps each job to a task (typing, ledger, records, debug, triage,
calls, batch, plans, morse, exchange, setting, sheet, tickets, moderate,
proof, punch, weave) and `deskRounds` makes six seeded rounds from the game's
own people, places, prices and news. After about one round in three a named
colleague says a line (`deskAside`); nothing depends on it. From 1985 the first step
of the day is the inbox. The Work screen in `ComputerPanel.tsx` plays the
rounds and ends in one `deskwork` command with the score: the clock moves on
by the step's hours, four or more wrong lowers the day's quality, five or six
right raises it, and the step's card is drawn as usual.

A desk worker whose workplace has the job's machine starts the game at nine
beside it, with it open (`startAtDesk`, called from `startDay`); a printer
who keeps a shop starts at the press in it. Plot and event cards wait until
the player gets up. Where the map built no office, or before 1700, they start
like anyone else and work by holding.

## Where and when the first day opens

Arrival shows the person and place while the world loads. A World Weaver
opening also shows the scene. **Enter life** goes straight to play. On the
first day, **Read your opening story** in Today opens the illustrated
account of the household and its circumstances. If the start includes a
scene, Today puts it first and offers a conversation with a named person in
view, the person's aim, or a look nearby.

`openDay` in the engine picks the moment from the seed and sets the clock;
`startDay` puts the player there. Both read the trade's own steps.

- **At work** (three in four). The player stands where the day's current step
  is done (`stepWhere`): the field, the pasture, a client's door, the
  workplace, the market, or the bench at home for a trade worked there. A
  first step that is only getting ready at home for work elsewhere (`readying`)
  counts as done, and the clock is the trade's rising hour plus that step. One
  in five of all starts is one to three hours later still. Officials start in a
  government complex and market trades at a covered-market stall where the
  city has one. A place the player cannot be put (a boat out on the water, a
  mine level) falls back to waking at home.
- **Waking** (one in five). At home at the trade's rising hour.
- **Evening** (one in twenty). Six in the evening or later with the day's work
  marked done, in a tavern or its local kind if the map has one (half the
  time), else at home. Trades whose day ends after nine at night start at work
  instead.
- **Kept in.** A player who is bedridden at the start is in bed at home, and
  one aged 76 or over is at home by the fire, whatever the moment. Their day
  is not their trade's: `trade()` swaps in the `KEPT_IN` livelihood, whose
  recipes are "A day in bed" and "A day about the house". Neither draws work
  cards or makes goods. At the `caller` step someone comes in and sits with
  the player for two hours (`bringCaller`): kin from another house if any
  can, who bring bread, grain or fish, else one of the player's own house. The old are
  kept in every day; the ill until the first morning the illness lets them
  up (`state.start.until`), after which the trade's day returns. See
  [LIVES.md](LIVES.md).
- A house with no interior puts the player at its door instead.

The choice is kept in `state.start`, and the first sentence of the opening
card reads it: "You are at work as…", "You have finished a day's work as…",
then the time of day and the place. A staged start (a scene, `startIn`, below
ground) and the authored `roman` pack skip all of this and open at the rising
hour as before.

Desk trades are employed by offices (`institutionFor` gives them
`administration`) and keep no shop of their own. They take a plain `Offices`
block first, then a tower floor, then the town hall. An office block holds six
or more by its size. The player always gets a desk, even in a full office. On
a downtown lot a quarter of shopfront buildings are let as offices, so a
downtown of old fronts still has some. A few downtown buildings are a
`Newspaper office` (from 1850), a `Telephone exchange` (1885 to 1974) or a
`Telegraph office` (1850 to 1964), furnished by `officeFor` from the name;
telegraph operators, telephone operators and sub-editors take those first, and
weavers and mill workers take a weaving shed. A works (`landUse` industrial)
has a room whether or not a household keeps it.

A role the map lacks falls back to the trade's prop. A trade that keeps a
shop (`shopKind`) makes the player's house a named shop on the street. A
herding player keeps their own animals in the first pen.

### Foundations

- The day's places and people are fixed at its first command
  (`state.workday`), so replays find the same patient, field and client.
- Work begun and unfinished carries on until the next morning: six, or the
  trade's rising hour if earlier (a baker's three). A card left from a past
  day lapses, and one still queued when it lapses is never shown.
- Every choice is kept in `state.record` (day, clock, card, choice, line).
  Today's lines also stay on the work entry as **So far**.
- The last step pays through `pay` or `dayOfWork` in the engine, scaled by
  **the day**: one number for how the work is going, which cards raise or
  lower.

## Cards

`ChoiceCard` and `CardChoice` are in `src/content/cards/types.ts`. A card has
a `slot` (the recipe step it belongs to), an optional person (`who`: boss,
neighbour, official or patient, with `as` for their role), an optional
`scope` and `when` weather, an optional place (`at`, `cast`), its text, two or three choices, and an evidence
status. A choice may carry a `check` (stat, skill and odds; or `debtor`,
going by how well off the person's house is), effects (`then`,
`otherwise`), the line kept for the day, and a `word`: what the person and
anyone watching tell others the player did, at the tone of the choice's
regard. A note under a choice says only what its effects do.

Effects (`CardEffect`): `day`, `pay`, `minutes`, `sleep`, `fatigue`, `item`,
`splashdown` (minutes added to a capsule flight), `forfeit`, `regard`,
`hurt`, `tend`, `care`, `go`, `risk` (may start an
illness). With the person's household: `give` (the day's goods off the wage
and into their store), `credit` (their house owes yours, as a
`Household.credit` that sours each day it is unpaid), `collect`, `forgive`.
`later` brings a card back with the same person after some days
(`state.later`), brought in waking hours. Put away unanswered, it is brought
again when the shared budget for callers allows, and lapses after a day. `credit-due` in `general.ts` asks for
a debt; a house that starts the game in the player's debt is sent round within
a week.

**People.** The person is cast when the card is drawn and kept on the day's
work (`work.who`). A `hungry` card goes only to a neighbouring house that is poor
(`fortune` under 0.35) or that `economy.short` shows short of bread or grain; an `owes` card only to one in
the player's debt. Anyone but a patient walks over first, coming in at the
door if the player is indoors ("… is coming over" on the work card), and the
card comes when they arrive, or is told without them if they cannot. A card still
unanswered when its day is over is closed with its `lapse` line and regard,
or a plain line.

**Places.** A card with `at` names a kind of gathering place from the venue
table (`src/content/venues/`): a tavern, a market, an arena. It is drawn only
where this town has one, and `{place}` in its text is that building's or
ground's name here. With `cast`, two townspeople are stood at the place doing
what `cast` says and up to three more watch (`stage` in the engine). The work
panel reads "Trouble at …" with **Go**, and the card opens when the player is
within five tiles, or is told after half an hour if they never come. The
people go back to their day once it is answered.

**Helping at someone's work.** A promise to help follows the person, not
their name. The invitation and the work card name the same step of their
trade. Meet them at work to choose how to help. You don't need to pick up
their belongings, and the promise isn't permission to take them. Use **Later** or
Escape to put the card away without spending the hours. It can come back
after ten game minutes. The work waits while they distrust you, shun you,
pose a threat, or while an active fight is nearby (within ten tiles in the same
space). The same checks apply when answering an open card. Talking is separate.
Starting the work in time keeps the promise even if the hours run past its
deadline, unless a collapse, death, or loss of cooperation interrupts the shift.

Decks in `src/content/cards/`:

- `general.ts`: the general deck, two cards per family step (`tend-2` …
  `serve-3`), worded with `{good}` and `{work}`.
- Trade and regional decks that override it where they match: `baker`,
  `crafts` (with the watch and the warrior's practice, `warrior-train`), `farm`, `rice`, `fishing`, `hunting`, `healer`, `rail`, `mine`
  (filtered by `mine` kind: coal, metal, salt).
- `hazards.ts`: drowning, falls and rock falls, offered as choices.
- `care.ts`: illness cards (see [LIVES.md](LIVES.md)).

**Underground.** A hewer is paid by the tubs (sacks before 1750) filled at the
face, `fillTubs` in the engine. Mine cards can start a live accident
(`{ type: "peril" }`, `src/core/mine-peril.ts`), and the mine also rolls its
own, more often deeper and before 1850. The four kinds are a roof fall, a
runaway tub, afterdamp and an inrush. Each is dodged in real time: the clock
slows to 8 game seconds a second while one is live. A fall that cuts the
player off leaves them shut in until a rescue digs them out, sooner if they
knock on the rails. Injuries go to health, and every outcome goes into the
evening's record.

**Picking** (`pickCard` in `src/core/cards.ts`) filters by slot, scope and
weather. A card for this place or this weather beats a general one, and unseen
cards come first. A card is drawn only if its person exists here, its society
could do what it asks (`needs`), and two of its choices make sense. A choice
that costs an item the player lacks is shown dimmed; one about an item this
world never had is hidden.

**Odds** are the check's `odds` plus stat and skill, clamped to 5–95%. They
are shown as words (`oddsWord`) and as a pie on hover.

**Answering** is a command, `{ type: "choose", card, choice }`, so replays
reproduce it. Every kind of question (work, care, encounter, plot, help,
wall, toll, field, patch) is looked up through `question(id)` in the engine,
which says whether it still stands, whether it can be answered from here,
and applies the answer. Validation, the card queue and the agent harness all
ask it; give a new kind of question a branch there. Add cards to an existing
deck file; add a deck file only for a new trade or region with several cards.

## Today, the panel and the task screen

Three views show the same entries in the same order:

- **The work panel** (`src/ui/WorkCard.tsx`): the current step, its place
  and distance, **Go**, and a five-pip meter for the day.
- **Today** (the sidebar tab, in `App.tsx`): the list.
- **The task screen** (`src/ui/TaskSky.tsx`): one page per entry, with the
  list as a strip along the bottom. Built from `tasksOf` and `TaskSource` in
  `src/ui/task-view.ts`.

The entries come from `engine.dailyGoals()`: a `work` entry titled by the
trade's day (`dayTitle`), plus `own` entries from the day's agenda
(`src/core/agenda.ts`: occasions, festivals, commissions, and what a death,
an illness or a shortage at home asks; see `docs/LIVES.md`). Kin may also walk
over and call (`kinCall` in `src/core/kin.ts`): three calls a day at most,
three hours apart, none mid-work. Everyone who comes over shares one budget;
see Kin in `docs/PLOTS.md`.

**The town's rhythm.** Where a market keeps a cycle (`marketDay` in
`agenda.ts`), nearly every stall is staffed on its day and a quarter between,
and the town murmur rises. Shops, shutters and stalls keep one clock
(`shopOpen` in `src/core/itinerary.ts`). Mediterranean towns (`siestaOf`) shut
from 13:30 to 16:30, with residents indoors and stalls packed up.

The **pace** setting (`src/ui/start-mode.ts`) is Quick or full. Quick jumps
the player to the place on **Go**.

## The evening ledger

`src/ui/EveningLedger.tsx` reads `state.evening` and plays the day's lines
back. Its buttons are **Another day**, **Let the years pass** and **To the
end**. The last two open the years ([TIME.md](TIME.md)).

## Duplication to resolve

`engine.dailyGoals()` still runs the old goal picker (`pickGoals` in
`src/core/goals.ts` over `GOAL_TEMPLATES` in `src/content/goals/templates.ts`)
only to decide whether the day has a work entry. The need and social goals it
also picks are thrown away. Replacing that with a direct check on the
livelihood, and dropping the templates the agenda does not use, is welcome
cleanup when you are in this code.

## Text

Everything the player reads, speech included, is plain modern English.
Period terms are fine where a modern word would be wrong, with a gloss.

At a modern freight berth a dockworker checks the vessel manifest, watches three loads reach the yard, and releases the consignment for road collection. Detroit handles steel coils. Container berths handle sealed boxes of bagged grain. The berth keeps handling freight between shifts.

## Checks

- `tests/livelihood.test.ts` (slow tier): puts the player into every trade
  in eleven places through four seasons and checks every step finds its place.
- `tests/day-plan.test.ts`, `tests/livelihood-mix.test.ts`.
- `npm run agent:play -- --setting "Baker in Lyon 1742" --seed day` to play a
  day in the terminal.
