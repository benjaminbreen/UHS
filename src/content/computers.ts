/** The machines a person could sit down at, by date and where they stood: the
 * machine room, an office desk, a desk at home, and before them the
 * typewriter, the ledger desk, the telegraph, the switchboard and the type case. `ui/devices/ComputerPanel.tsx`
 * draws a model's `shell`; everything a screen says is made here. */

import { random } from "../core/random";
import type { DeviceMessage, DeviceWorld } from "./devices";
import { en } from "./device-text";
import { ARAB, CN, EU, IN, JP, KR, LATAM, MX, PERSIA, UK, USSR, inRegion, type Box } from "./interiors/regions";

export type ComputerSite =
  | "mainframe" | "office" | "home" | "typewriter" | "adding" | "telegraph" | "switchboard" | "press" | "keypunch" | "loom"
  | "lathe" | "spin" | "foundry" | "turbine" | "refinery" | "retort" | "kiln"
  | "mill" | "potterykiln" | "glasskiln" | "limekiln" | "dyevat" | "tanpit" | "boiler" | "oilpress" | "papermill" | "sugarpress" | "minehoist"
  | "bake" | "apothecary" | "clockmaker" | "joinery" | "shipyard" | "mason"
  | "dairy" | "thresh" | "nursery" | "sluice"
  | "marketscale" | "marketauction" | "markettea"
  | "govarchive" | "govassembly"
  | "scriptorium" | "observatory" | "clinic";
/** console: lamps, card decks and a line printer. tty: a video terminal on a shared machine.
 * basic: a home micro that starts in BASIC. dos: a command prompt. desk: windows and a pointer.
 * typewriter: paper and a keyboard. adding: figures keyed and totalled. telegraph: a key and a tape.
 * switchboard: jacks and cords. composing: type set letter by letter and proofed.
 * keypunch: records punched into cards. loom: a pattern woven row by row from punched cards.
 * lathe / spin / foundry / turbine / refinery / kiln: industrial factory-floor stations.
 * mill / craftkiln / vat / beampress: pre-modern mills, kilns, dye/tan/boil vats, presses and mine hoists. */
export type ComputerShell =
  | "console" | "tty" | "basic" | "dos" | "desk" | "typewriter" | "adding" | "telegraph" | "switchboard" | "composing" | "keypunch" | "loom"
  | "lathe" | "spin" | "foundry" | "turbine" | "refinery" | "kiln"
  | "mill" | "craftkiln" | "vat" | "beampress"
  | "bake" | "apothecary" | "clockmaker" | "joinery"
  | "dairy" | "thresh" | "nursery" | "sluice"
  | "marketscale" | "marketauction" | "markettea"
  | "govarchive" | "govassembly"
  | "scriptorium" | "observatory" | "clinic";
export type ComputerApp = "work" | "files" | "notes" | "sheet" | "mail" | "web" | "call" | "game" | "assistant";
export type ComputerGame = "worm" | "catch" | "runner";

export type ComputerModel = {
  site: ComputerSite;
  from: number;
  where?: Box[];
  name: string;
  description: string;
  shell: ComputerShell;
  dyes?: string[];
  /** Phosphor or paper colour for the text shells; the window dressing for a desk. */
  look: "green" | "amber" | "white" | "blue" | "mono" | "bevel" | "gloss" | "flat"
    /** Typewriters: capitals only and the line hidden under the roller; visible writing; electric; one that can lift a mistake off. */
    | "caps" | "manual" | "electric" | "correcting"
    /** Figures: pen and ledger, the crank arithmometer, the key-driven comptometer, the adding machine with its paper roll, the desk calculator. */
    | "book" | "crank" | "keys" | "tape" | "calc"
    | "key" | "needle" | "teleprinter" | "cord" | "case" | "lino" | "photo"
    /** A tray of thousands of characters picked one at a time; a card punch; a loom worked by cords, then by cards. */
    | "tray" | "punch" | "draw" | "cards"
    /** Factory machinery eras from antiquity and 17th-century craft works to modern SCADA/CNC consoles. */
    | "treadle" | "engine" | "cnc" | "mule" | "ring" | "bloomery" | "crucible" | "tatara" | "cupola" | "bessemer" | "arc"
    | "dynamo" | "panel" | "scada" | "manifold" | "mimic" | "dcs" | "retort" | "kiln"
    | "quern" | "watermill" | "windmill" | "updraft" | "dragon" | "glass" | "lime"
    | "dye" | "tan" | "boil" | "oilpress" | "paper" | "sugar" | "mine"
    | "brickoven" | "tannur" | "steamer" | "deckoven"
    | "mortar" | "alembic" | "yaofang" | "apothecary" | "pharmacy"
    | "astrolabe" | "foliot" | "watch" | "chronometer"
    | "joiner" | "shipwright" | "mason"
    | "churn" | "milker" | "flail" | "kura" | "combine" | "victorian" | "hydroponic" | "noria" | "acequia"
    | "roman" | "bazaar" | "medieval" | "digital" | "exchange" | "hall" | "arcade" | "qahwa" | "cha" | "chai" | "espresso"
    | "papyrus" | "sticks" | "imperial" | "chancery" | "rostrum" | "senate" | "parliament";
  apps?: readonly ComputerApp[];
  /** The line is a telephone call: it has to dial first. */
  dialup?: boolean;
};

/** In date order within a site; among the models that fit a date and place, the last one wins. */
export const computerModels: readonly ComputerModel[] = [
  { site: "mainframe", from: 1952, name: "Electronic computer", shell: "console", look: "white",
    description: "A room of valve cabinets and a console of lamps and switches. Work goes in as decks of punched cards and comes out on the printer." },
  { site: "mainframe", from: 1964, name: "Mainframe computer", shell: "console", look: "green",
    description: "Transistor cabinets, tape drives and a line printer in an air-conditioned room. Operators load the decks; the answers come back on striped paper." },

  { site: "office", from: 1960, name: "Teleprinter terminal", shell: "tty", look: "white",
    description: "A keyboard and a roll of paper wired to the computer in the machine room. It types back what you ask, ten characters a second." },
  { site: "office", from: 1972, name: "Video terminal", shell: "tty", look: "green",
    description: "A screen and keyboard on a line to the computer, shared with everyone else in the building. Green letters, twenty-four lines." },
  { site: "office", from: 1984, name: "Office computer", shell: "dos", look: "amber",
    description: "A beige box with two disk drives and an amber screen. It keeps the letters and the accounts, and waits at a prompt for a command." },
  { site: "office", from: 1989, name: "Office computer", shell: "desk", look: "mono", apps: ["files", "notes", "sheet", "game"],
    description: "A small computer with a black-and-white screen, a mouse and little pictures to point at in place of commands." },
  { site: "office", from: 1993, name: "Office computer", shell: "desk", look: "bevel", apps: ["files", "notes", "sheet", "mail", "game"],
    description: "A desktop computer with a mouse, grey windows and electronic mail inside the building." },
  { site: "office", from: 1998, name: "Office computer", shell: "desk", look: "bevel", apps: ["files", "notes", "sheet", "mail", "web", "game"],
    description: "A desktop computer on the office network, with electronic mail and the World Wide Web." },
  { site: "office", from: 2003, name: "Office computer", shell: "desk", look: "gloss", apps: ["files", "notes", "sheet", "mail", "web", "game"],
    description: "A flat-screen computer on the office network. Most of the day's work arrives by e-mail." },
  { site: "office", from: 2013, name: "Office computer", shell: "desk", look: "flat", apps: ["files", "notes", "sheet", "mail", "web", "call", "game"],
    description: "A thin screen and a keyboard. The files are kept somewhere else and everything is done in the browser." },
  { site: "office", from: 2021, name: "Office laptop", shell: "desk", look: "flat", apps: ["call", "mail", "files", "notes", "sheet", "web", "game"],
    description: "A laptop on a stand with a camera in the lid. Half the people in every meeting are somewhere else." },
  { site: "office", from: 2035, name: "Office laptop", shell: "desk", look: "flat", apps: ["assistant", "call", "mail", "files", "notes", "sheet", "web", "game"],
    description: "A laptop that an assistant mostly drives. The work is saying what is wanted and checking what came back." },

  { site: "typewriter", from: 1874, name: "Type-writer", shell: "typewriter", look: "caps",
    description: "The first writing machine sold in numbers. It prints capitals only, and the type strikes under the roller, so the line cannot be seen until the carriage is lifted." },
  { site: "typewriter", from: 1895, name: "Typewriter", shell: "typewriter", look: "manual",
    description: "A front-strike typewriter: the line is in sight as it is written, a bell rings near the margin, and a mistake stays on the paper." },
  { site: "typewriter", from: 1935, name: "Electric typewriter", shell: "typewriter", look: "electric",
    description: "A motor drives the type bars, so every letter prints equally black however lightly the key is touched." },
  { site: "typewriter", from: 1973, name: "Correcting typewriter", shell: "typewriter", look: "correcting",
    description: "A typewriter with a ball of type in place of bars and a second ribbon that lifts a wrong letter off the page." },

  { site: "typewriter", from: 1916, where: [CN, JP], name: "Character typewriter", shell: "typewriter", look: "tray",
    description: "A typewriter for a script of thousands of characters: a flat tray of metal type, and an arm that picks up one character at a time and strikes it on the paper. A good typist manages twenty or thirty a minute." },

  { site: "keypunch", from: 1928, name: "Card punch", shell: "keypunch", look: "punch",
    description: "A keyboard that punches holes in a card, one column for each character. The cards are the only form in which the tabulators and the computer can read anything." },
  { site: "keypunch", from: 1949, name: "Printing card punch", shell: "keypunch", look: "punch",
    description: "A card punch that also prints each character along the top edge of the card, so the operator can read what was keyed." },

  { site: "loom", from: -2000, name: "Backstrap and frame loom", shell: "loom", look: "draw",
    description: "A hand loom for patterned cloth: lift the heddles for each row of the figure and pass the weft through by hand." },
  { site: "loom", from: 1200, name: "Draw loom", shell: "loom", look: "draw",
    description: "A loom for figured cloth. For every row of the pattern the right cords must be drawn to lift the right threads before the shuttle is thrown." },
  { site: "loom", from: 200, where: [CN, JP, KR], name: "Silk drawloom", shell: "loom", look: "draw",
    description: "A tall two-person drawloom for figured silk brocade: the draw-boy lifts the pattern cords overhead before each throw of the shuttle." },
  { site: "loom", from: 1000, where: [IN], name: "Pit treadle loom", shell: "loom", look: "draw",
    description: "A loom set over an earthen pit so cool ground humidity keeps fine cotton and muslin warp threads from snapping." },
  { site: "loom", from: 1805, name: "Jacquard loom", shell: "loom", look: "cards",
    description: "A loom whose pattern is held on a chain of punched cards, after Jacquard: a hole lifts a thread, no hole leaves it down. One card is one row of the cloth." },

  { site: "lathe", from: 1650, name: "Pole and treadle lathe", shell: "lathe", look: "treadle",
    description: "A wooden-bed lathe driven by a foot treadle and an overhead ash spring pole. Pump the treadle to build turn speed and take light cuts with the gouge." },
  { site: "lathe", from: 1800, name: "Screw-cutting engine lathe", shell: "lathe", look: "engine",
    description: "A cast-iron engine lathe with a geared lead screw and slide-rest after Maudslay, belt-driven from the shop's overhead shafting." },
  { site: "lathe", from: 1968, name: "CNC turning centre", shell: "lathe", look: "cnc",
    description: "A numerically controlled turning lathe with a digital coordinate readout, powered turret and flood coolant." },

  { site: "spin", from: 1770, name: "Spinning mule", shell: "spin", look: "mule",
    description: "A long carriage of spindles after Arkwright and Crompton, drawing roving into fine yarn. Catch every snapped end before it tangles the frame." },
  { site: "spin", from: 1880, name: "Ring spinning frame", shell: "spin", look: "ring",
    description: "A continuous high-speed ring frame winding bobbins without pause. Keep tension steady and piece broken ends as they drop." },

  { site: "foundry", from: -1200, name: "Charcoal bloomery furnace", shell: "foundry", look: "bloomery",
    description: "A clay-shaft bloomery smelting iron ore with hardwood charcoal and leather bellows into a white-hot iron bloom." },
  { site: "foundry", from: 100, where: [CN, KR], name: "Water-powered blast furnace", shell: "foundry", look: "cupola",
    description: "A tall stone blast furnace blown by hydraulic double-acting box bellows, tapping fluid cast iron straight into clay moulds." },
  { site: "foundry", from: 100, where: [IN, PERSIA, ARAB], name: "Crucible steel furnace", shell: "foundry", look: "crucible",
    description: "Sealed clay crucibles packed with wrought iron, charcoal and green leaf, fired in a forced-draft hearth into watered crucible steel ingots." },
  { site: "foundry", from: 1400, where: [JP], name: "Tatara steel furnace", shell: "foundry", look: "tatara",
    description: "A low clay box furnace fed with black river iron-sand and pine charcoal, blown by foot-pumped fuigo bellows to smelt tamahagane steel." },
  { site: "foundry", from: 1709, name: "Coke cupola furnace", shell: "foundry", look: "cupola",
    description: "A brick-lined iron furnace fired with coke and limestone flux. Build the blast heat, skim the slag and tap molten iron into the sand moulds." },
  { site: "foundry", from: 1856, name: "Bessemer steel converter", shell: "foundry", look: "bessemer",
    description: "A pear-shaped vessel blowing air through molten pig iron. Watch the flame shift from cherry to roaring white, then drop to pale straw as carbon burns off." },
  { site: "foundry", from: 1955, name: "Electric arc furnace", shell: "foundry", look: "arc",
    description: "Three graphite electrodes melting scrap steel under thermocouple pyrometry. Balance power and lime flux, then tilt to pour." },

  { site: "mill", from: -3000, name: "Rotary quern and millstones", shell: "mill", look: "quern",
    description: "Paired gritstone millstones turned by hand to grind grain into meal. Keep the hopper feed steady so the stones never glaze or scorch." },
  { site: "mill", from: 100, name: "Overshot watermill", shell: "mill", look: "watermill",
    description: "A timber waterwheel geared to heavy burrstones. Set the sluice gate, dress the stone gap with the tentering screw and feed grain evenly." },
  { site: "mill", from: 900, where: [PERSIA, ARAB], name: "Vertical-axle Persian windmill", shell: "mill", look: "windmill",
    description: "A mudbrick wind-tower with reed-mat sails catching the steady summer wind to drive millstones on the floor below." },
  { site: "mill", from: 1185, where: [EU, UK], name: "Post and tower windmill", shell: "mill", look: "windmill",
    description: "Canvas-sailed sweeps turning heavy French burrstones. Reef the sails to match gusts and keep the tentering gap set for fine flour." },

  { site: "potterykiln", from: -3500, name: "Updraft pottery kiln", shell: "craftkiln", look: "updraft",
    description: "A domed clay kiln fired from the stoke-hole below. Bring wares slowly through water-smoking to vitrification without thermal shock." },
  { site: "potterykiln", from: 500, where: [CN, JP, KR], name: "Climbing dragon kiln", shell: "craftkiln", look: "dragon",
    description: "A long hillside tunnel kiln stoked in sequence from foot to crown. Close the damper at peak heat for a smoky celadon reduction glaze." },

  { site: "glasskiln", from: -1500, name: "Core-glass melting furnace", shell: "craftkiln", look: "glass",
    description: "A domed clay furnace melting silica sand and desert plant-ash flux into glowing gatherable glass rods and vessels." },
  { site: "glasskiln", from: 1100, where: [EU, ARAB, PERSIA], name: "Glassblowing furnace", shell: "craftkiln", look: "glass",
    description: "A beehive glasshouse furnace holding molten crystal glass in fireclay crucibles, with an upper annealing chamber." },

  { site: "limekiln", from: -1000, name: "Lime kiln and brick clamp", shell: "craftkiln", look: "lime",
    description: "A stone-shaft kiln or stacked clamp firing limestone into quicklime or clay bricks to hard red clinker by steady draft control." },

  { site: "dyevat", from: -2000, name: "Dye vat and copper", shell: "vat", look: "dye", dyes: ["#42577f", "#a04130", "#506d83"],
    description: "A deep heated vat of indigo, madder or woad liquor. Hold the bath warm, dip the cloth cleanly and lift to oxidize in open air." },
  { site: "dyevat", from: 600, where: [CN, JP, KR], name: "Indigo dye vat", shell: "vat", look: "dye", dyes: ["#2d447a"],
    description: "Sunken earthenware dye vats set in clay beds warmed by charcoal ash, steeping silk and hemp in fermented sukumo indigo." },
  { site: "dyevat", from: 1500, where: [MX, LATAM], name: "Cochineal and indigo dye vat", shell: "vat", look: "dye", dyes: ["#972b48", "#2d447a"],
    description: "Brick-set dye vats simmering crushed cochineal crimson and fermented indigo for fine woven wool and cotton." },

  { site: "tanpit", from: -1500, name: "Fullery and tannery pit", shell: "vat", look: "tan",
    description: "Stone-lined pits of fuller's earth, lime or oak-bark tannin liquor. Agitate and turn hides or woollen cloth evenly through each bath." },
  { site: "tanpit", from: 800, where: [EU, ARAB, PERSIA], name: "Lime and bark tanning pit", shell: "vat", look: "tan",
    description: "Stepped masonry tanning pits steeping hides through lime, bate and oak-bark or sumac liquor into supple leather." },

  { site: "boiler", from: -500, name: "Boiling cauldron and pan", shell: "vat", look: "boil",
    description: "Brick-set boiling coppers reducing brine, brewer's wort, cane juice or olive-oil soap lye. Skim the dross and draw before it scorches." },

  { site: "oilpress", from: -1500, name: "Lever and screw press", shell: "beampress", look: "oilpress",
    description: "A heavy oak beam and capstan screw pressing stacked woven frails of crushed olives or grapes. Increase pressure steadily so the mats hold." },

  { site: "papermill", from: 100, name: "Paper vat and sheet press", shell: "beampress", look: "paper",
    description: "A bamboo mould screen dipped into beaten mulberry or hemp pulp, couched onto felt and squeezed under a heavy timber press." },
  { site: "papermill", from: 1250, where: [EU, ARAB, PERSIA], name: "Rag-paper vat and screw press", shell: "beampress", look: "paper",
    description: "A wire-laid deckle mould dipping water-stamped linen rag pulp, pressed in tall stacks between woollen felts." },

  { site: "sugarpress", from: 1000, where: [IN, ARAB, PERSIA], name: "Sugarcane crusher mill", shell: "beampress", look: "sugar",
    description: "A heavy timber mortar-and-roller mill crushing cut cane stalks for the boiling coppers." },
  { site: "sugarpress", from: 1550, name: "Sugarcane trapiche mill", shell: "beampress", look: "sugar",
    description: "Three upright hardwood or iron rollers crushing freshly cut cane stalks. Keep the drive steady and feed cane evenly without jamming." },

  { site: "minehoist", from: -1000, name: "Mine shaft windlass", shell: "beampress", look: "mine",
    description: "A timber windlass hoisting ore baskets from the mine shaft for cobbing and washing on the floor." },
  { site: "minehoist", from: 1500, name: "Mine hoist and ore stamp", shell: "beampress", look: "mine",
    description: "A timber headframe windlass and water-driven stamp battery hoisting ore buckets from the shaft and crushing vein rock for washing." },

  { site: "bake", from: -3000, name: "Brick bread oven", shell: "bake", look: "brickoven",
    description: "A domed masonry bakehouse oven heated with faggots and swept clean before loaves go in on a long wooden peel." },
  { site: "bake", from: -2500, where: [PERSIA, ARAB, IN], name: "Clay tannur oven", shell: "bake", look: "tannur",
    description: "A sunken clay tandoor glowing with charcoal embers: slap stretched flatbread onto the hot inner wall and lift it off blistered and crisp." },
  { site: "bake", from: -200, where: [CN, JP, KR], name: "Bamboo wheat steamer", shell: "bake", look: "steamer",
    description: "Stacked woven bamboo baskets over a boiling cauldron, steaming soft buns and wheat loaves in steady rising vapour." },
  { site: "bake", from: 1920, name: "Steam-deck bakery oven", shell: "bake", look: "deckoven",
    description: "An insulated multi-deck hearth oven with a steam-injection valve for crisp golden crusts." },

  { site: "apothecary", from: -1500, name: "Herbalist's mortar and bench", shell: "apothecary", look: "mortar",
    description: "Stone mortars, dried roots, resin jars and a hand balance for grinding and steeping household remedies." },
  { site: "apothecary", from: 800, where: [ARAB, PERSIA, IN], name: "Glass alembic and attar still", shell: "apothecary", look: "alembic",
    description: "A copper bath and long-beaked glass alembic distilling rosewater, aromatic oils and compounded electuaries." },
  { site: "apothecary", from: 1000, where: [CN, JP, KR], name: "Herb cabinet and brass balance", shell: "apothecary", look: "yaofang",
    description: "Labelled cedar drawers of dried roots, bark and seeds weighed out to the grain on a hanging ivory-beam steelyard." },
  { site: "apothecary", from: 1550, where: [EU, UK, MX, LATAM], name: "Apothecary compounding bench", shell: "apothecary", look: "apothecary",
    description: "Tin-glazed drug jars, a brass grain balance and glass flasks for compounding tinctures and cordials." },
  { site: "apothecary", from: 1880, name: "Compounding pharmacy bench", shell: "apothecary", look: "pharmacy",
    description: "Precision apothecary scales, porcelain mortars and graduated glass measures for preparing prescriptions." },
  { site: "clinic", from: -1500, name: "Infirmary casebook & treatment table", shell: "clinic", look: "mortar",
    description: "Bound ward registers, linen bandages, splints, herbal draughts and pulse notes for examining admitted patients." },
  { site: "clinic", from: 800, where: [ARAB, PERSIA, IN], name: "Bimaristan physician's register & clinic desk", shell: "clinic", look: "alembic",
    description: "Case ledgers, pulse and uroscopy charts, cooling syrups and surgical dressings kept beside the courtyard wards." },
  { site: "clinic", from: 1860, name: "Nightingale ward desk & instrument tray", shell: "clinic", look: "apothecary",
    description: "Clinical fever charts, wooden stethoscope, mercury thermometer, carbolic wash and sterile lint dressings." },
  { site: "clinic", from: 1945, name: "Hospital nursing station & clinical chart desk", shell: "clinic", look: "pharmacy",
    description: "Patient charts, stethoscope, blood-pressure cuff, oral rehydration packets and locked antibiotic cabinet." },

  { site: "clockmaker", from: -200, name: "Astrolabe and water-clock bench", shell: "clockmaker", look: "astrolabe",
    description: "Brass sighting plates, dividing compasses and geared water-clock escapements calibrated by hand." },
  { site: "clockmaker", from: 1350, where: [EU, UK], name: "Verge-and-foliot clock bench", shell: "clockmaker", look: "foliot",
    description: "Wrought-iron lantern-clock gears regulated by shifting small lead weights along a swinging foliot bar." },
  { site: "clockmaker", from: 1675, name: "Watch and pendulum bench", shell: "clockmaker", look: "watch",
    description: "Brass gear trains, hairspring balance wheels and fine screwdrivers for regulating pocket watches to true beat." },
  { site: "clockmaker", from: 1920, name: "Precision watchmaker's bench", shell: "clockmaker", look: "chronometer",
    description: "A lit horologist's bench with jewelled escapements, hairspring tweezers and a beat-rate regulator." },

  { site: "joinery", from: -1500, name: "Timber-framer and joiner's bench", shell: "joinery", look: "joiner",
    description: "A heavy workbench with frame saw, jack plane and mortise chisels for truing boards and fitting flush timber joints." },
  { site: "shipyard", from: -2500, name: "Shipwright's adze and caulking bench", shell: "joinery", look: "shipwright",
    description: "Curved hull strakes shaped with the adze and caulked watertight with spun oakum and hot pine pitch." },
  { site: "mason", from: -2000, name: "Stonemason's banker and chisel bench", shell: "joinery", look: "mason",
    description: "A heavy banker block for pitching, boasting and squaring dressed ashlar stone to the plumb rule." },

  { site: "dairy", from: -3000, name: "Milking stool and wooden dasher churn", shell: "dairy", look: "churn",
    description: "An oak milking pail and stave-bound dasher churn. Draw milk in a calm rhythm so the cow stands easy, then churn steady until golden butter breaks." },
  { site: "dairy", from: 1920, name: "Vacuum bucket milker and cream separator", shell: "dairy", look: "milker",
    description: "A stainless-steel pulsator milker and hand-cranked centrifugal cream separator. Hold steady vacuum rhythm, then spin sweet cream clean from skim milk." },

  { site: "thresh", from: -3000, name: "Barn threshing floor and winnowing fan", shell: "thresh", look: "flail",
    description: "Swinging hardwood flails and a woven winnowing basket in the cross-draft between barn doors. Beat the sheaves cleanly and toss into the breeze to blow off chaff." },
  { site: "thresh", from: 400, where: [CN, JP, KR], name: "Senbakoki rice comb and winnowing tray", shell: "thresh", look: "kura",
    description: "A toothed wooden rice-threshing comb and shallow bamboo winnowing basket. Strip golden panicles cleanly and fan away the husks in the doorway breeze." },
  { site: "thresh", from: 1955, name: "Grain-bin dryer and auger console", shell: "thresh", look: "combine",
    description: "A steel bin-battery control panel balancing aeration airflow, dryer burner heat and auger feed to bring damp harvest grain safely down to storage moisture." },

  { site: "nursery", from: 1830, name: "Glasshouse potting bench and boiler controls", shell: "nursery", look: "victorian",
    description: "A terracotta potting bench with brass thermometer, coal-boiler damper and roof-vent crank for raising tender seedlings under curved glass." },
  { site: "nursery", from: 1990, name: "Hydroponic LED and nutrient climate panel", shell: "nursery", look: "hydroponic",
    description: "A solar-backed climate and nutrient dosing bench regulating magenta grow-light spectrum, humidity vents and mineral solution for high-yield bays." },

  { site: "sluice", from: -3000, name: "Noria waterwheel and canal sluice", shell: "sluice", look: "noria",
    description: "A turning timber waterwheel ringed with clay pots feeding terraced field channels. Balance the intake and lateral sluice gates so every basin drinks without washing out." },
  { site: "sluice", from: -1000, where: [LATAM, MX], name: "Stone acequia weir and terrace sluices", shell: "sluice", look: "acequia",
    description: "Fitted mountain stone channels stepping water across hillside agricultural terraces. Open the upper and lower weirs evenly to saturate each bench." },

  { site: "marketscale", from: -500, name: "Bronze balance scales and stone weights", shell: "marketscale", look: "roman",
    description: "A suspended bronze balance beam with stamped stone and lead weights. Match the merchant's order to the exact ounce so neither buyer nor seller is cheated." },
  { site: "marketscale", from: 650, where: [ARAB, PERSIA, IN], name: "Muhtasib's brass assay scales", shell: "marketscale", look: "bazaar",
    description: "Chased brass pans and stamped mithqal weights checked daily by the market inspector. Balance saffron, cardamom and raw silk cleanly to the mark." },
  { site: "marketscale", from: 1100, where: [EU, UK], name: "Town beam-scale and iron weights", shell: "marketscale", look: "medieval",
    description: "A wrought-iron market weigh-beam with civic-stamped troy and avoirdupois weights. Bring the pointer needle dead vertical before sealing the parcel." },
  { site: "marketscale", from: 1840, name: "Enamel dial market scale", shell: "marketscale", look: "victorian",
    description: "A cast-iron and white-enamel market counter balance with brass pans and graduated weights for produce, spices and fine provisions." },
  { site: "marketscale", from: 1975, name: "Digital market counter scale", shell: "marketscale", look: "digital",
    description: "A stainless-steel digital price-computing scale with tare memory and glowing readout for fresh food-hall produce." },

  { site: "marketauction", from: -500, name: "Wholesale market tally and auction board", shell: "marketauction", look: "bazaar",
    description: "Chalked lot tallies, sample baskets and an auctioneer's call. Inspect the goods, drive rival buyers' bids upward and strike before they walk away." },
  { site: "marketauction", from: 1600, where: [EU, UK], name: "Market hall exchange and tally board", shell: "marketauction", look: "exchange",
    description: "A ruled slate exchange board and oak gavel for calling wholesale cloth, grain and flower consignments under the market bell." },
  { site: "marketauction", from: 1835, name: "Wholesale hall auction rostrum", shell: "marketauction", look: "hall",
    description: "A raised timber auction desk beneath the iron-and-glass nave where early-morning crates of blooms, fish and fruit go to the sharpest bidder." },

  { site: "markettea", from: -500, name: "Market refreshment stall and brazier", shell: "markettea", look: "qahwa",
    description: "Warm clay pitchers, spiced infusions and honeyed drinks ladled over a glowing charcoal brazier for market-goers." },
  { site: "markettea", from: 500, where: [CN, JP, KR], name: "Market tea brazier and porcelain bar", shell: "markettea", look: "cha",
    description: "Charcoal-warmed iron kettle, stoneware teapot and lacquered trays serving fragrant green tea to market merchants and shoppers." },
  { site: "markettea", from: 1450, where: [ARAB, PERSIA], name: "Bazaar coffee brazier and brass cezve", shell: "markettea", look: "qahwa",
    description: "Hot sand bed and long-handled brass pots brewing cardamom-scented coffee and mint tea beneath the vaulted bazaar domes." },
  { site: "markettea", from: 1500, where: [IN], name: "Chowk masala chai brass kettle", shell: "markettea", look: "chai",
    description: "A simmering brass cauldron steeped with crushed ginger, green cardamom and sweet milk, poured high into clay cups for the bazaar crowd." },
  { site: "markettea", from: 1620, where: [LATAM, MX], name: "Plaza cacao and spice brazier", shell: "markettea", look: "chai",
    description: "Frothing hot drinking chocolate whisked with cinnamon, vanilla and toasted maize over glowing market coals." },
  { site: "markettea", from: 1885, name: "Brass espresso and market coffee bar", shell: "markettea", look: "espresso",
    description: "A gleaming copper and brass steam bar pulling hot morning coffee and chocolate for market porters, stallholders and early shoppers." },

  { site: "govarchive", from: -2600, name: "Royal archive and state seal table", shell: "govarchive", look: "papyrus",
    description: "Reed pens, ink palettes, clay bullae and the royal signet stamp. Check each decree and tax tally before pressing the official state seal." },
  { site: "govarchive", from: -200, where: [EU, UK], name: "Tabularium bronze-tablet & wax-seal desk", shell: "govarchive", look: "roman",
    description: "Waxed diptychs, census rolls and brass civic seals kept under the magistrates' vault. Verify each petition and stamp it into the public register." },
  { site: "govarchive", from: 600, where: [CN, JP, KR], name: "Grand Secretariat cinnabar-seal desk", shell: "govarchive", look: "imperial",
    description: "Lacquered chests, carved jade seals and bright cinnabar paste. Inspect each memorial, log the docket number and affix the red official stamp." },
  { site: "govarchive", from: 650, where: [ARAB, PERSIA, IN], name: "Divan chancery ledger and tughra desk", shell: "govarchive", look: "chancery",
    description: "Ruled paper registers, reed calamus pens and brass seal rings for provincial firman decrees and treasury audits." },
  { site: "govarchive", from: 1780, name: "National archive and great-seal press", shell: "govarchive", look: "chancery",
    description: "Bound statutory ledgers, red sealing wax and a heavy brass embossing press certifying acts of state, land deeds and treaties." },
  { site: "govarchive", from: 1990, name: "Digital national registry & certification console", shell: "govarchive", look: "digital",
    description: "A networked government registry terminal verifying statutory filings, land deeds and certified public records." },

  { site: "govassembly", from: -2600, name: "Royal council dais & petition staff", shell: "govassembly", look: "rostrum",
    description: "A stepped ceremonial platform before the assembled nobles, priests and stewards. Weigh each public petition, answer objections and pronounce the decree." },
  { site: "govassembly", from: -450, where: [EU, UK], name: "Classical forum rostrum & voting urn", shell: "govassembly", look: "senate",
    description: "A marble speaker's rostrum facing the tiered council benches. State the motion clearly, hold the floor and call the assembly to a clean vote." },
  { site: "govassembly", from: 650, where: [ARAB, PERSIA, IN], name: "Grand Divan audience & petition dais", shell: "govassembly", look: "imperial",
    description: "A carpeted council gallery where viziers, judges and envoys hear grievances, debate fiscal orders and seal the council's decision." },
  { site: "govassembly", from: 1780, name: "Parliamentary & congressional speaker's rostrum", shell: "govassembly", look: "parliament",
    description: "A polished hardwood rostrum with gavel, dispatch box and division bell facing the legislative hemicycle. Present the bill, answer floor objections and call the division." },
  { site: "govassembly", from: 1965, name: "Electronic chamber lectern & vote console", shell: "govassembly", look: "digital",
    description: "A microphone-equipped parliamentary podium linked to the chamber's illuminated aye/nay voting board and quorum display." },

  { site: "scriptorium", from: -2600, name: "Clay-tablet & reed-stylus bench", shell: "scriptorium", look: "papyrus",
    description: "Damp river-clay tablets, bevelled reed styli and lexical syllabaries. Press clean wedges, collate each line and set the tablet to dry." },
  { site: "scriptorium", from: -400, where: [EU, UK, ARAB], name: "Alexandrian papyrus & scroll desk", shell: "scriptorium", look: "papyrus",
    description: "Polished papyrus rolls, carbon ink, pumice scrapers and ivory scroll tags. Collate variant readings, ink the column cleanly and label the roll." },
  { site: "scriptorium", from: 500, where: [EU, UK], name: "Illuminated vellum scriptorium lectern", shell: "scriptorium", look: "chancery",
    description: "Ruled calfskin bifolia, goose quills, vermilion rubric and gold leaf. Copy the text, gild the initial, verify the glosses and sew the quire." },
  { site: "scriptorium", from: 650, where: [ARAB, PERSIA, IN], name: "House of Wisdom translation & calligraphy desk", shell: "scriptorium", look: "chancery",
    description: "Burnished rag paper, reed qalam pens, lapis pigment and bilingual glossaries for translating astronomy, medicine and philosophy." },
  { site: "scriptorium", from: 600, where: [CN, JP, KR], name: "Academy brush, inkstone & commentary table", shell: "scriptorium", look: "imperial",
    description: "Carved slate inkstone, wolf-hair brushes, vermilion scholar seals and bound classics on mulberry paper." },
  { site: "scriptorium", from: 1500, name: "University study desk & rare-book lectern", shell: "scriptorium", look: "chancery",
    description: "A sloped oak reading desk with chained reference folios, brass lamp, iron-gall inkwell and margin notebooks." },
  { site: "scriptorium", from: 1985, name: "University research & manuscript terminal", shell: "scriptorium", look: "digital",
    description: "A networked library catalogue and digital archival workstation for collating manuscripts, citations and research datasets." },

  { site: "observatory", from: -2600, name: "Water clock and plumb-line sight", shell: "observatory", look: "papyrus",
    description: "A dripping jar marked in hours, and a weighted string to line a star up against. It tells you when a star crosses the line, and roughly how high." },
  { site: "observatory", from: -1500, where: [MX], name: "Crossed sighting sticks", shell: "observatory", look: "sticks",
    description: "Two crossed staves on a carved block. A star is watched in the notch between them, night after night, until it comes back to the same place." },
  { site: "observatory", from: -300, where: [EU, UK, ARAB, PERSIA, IN, CN, JP, KR], name: "Bronze armillary sphere", shell: "observatory", look: "roman",
    description: "Bronze rings set like the circles of the sky. Turn them until the sights line up with a star, and read its place off the rings." },
  { site: "observatory", from: 800, where: [ARAB, PERSIA, IN], name: "Great quadrant", shell: "observatory", look: "chancery",
    description: "A quarter circle taller than a person, its brass edge cut into degrees and parts of degrees. A plumb line shows how high the sights are pointing." },
  { site: "observatory", from: 1100, where: [EU, UK], name: "Great quadrant", shell: "observatory", look: "chancery",
    description: "A quarter circle taller than a person, its brass edge cut into degrees and parts of degrees. A plumb line shows how high the sights are pointing." },
  { site: "observatory", from: 1610, where: [EU, UK], name: "Refracting telescope", shell: "observatory", look: "parliament",
    description: "Two lenses in a long tube. It shows moons beside Jupiter, a ring round Saturn and mountains on the Moon." },
  { site: "observatory", from: 1720, name: "Refracting telescope", shell: "observatory", look: "parliament",
    description: "Two lenses in a long tube. It shows moons beside Jupiter, a ring round Saturn and mountains on the Moon." },
  { site: "observatory", from: 1975, name: "Computer-driven telescope", shell: "observatory", look: "digital",
    description: "A white reflecting telescope that finds its own targets and sends what it sees to a screen." },

  { site: "turbine", from: 1882, name: "Steam dynamo switchboard", shell: "turbine", look: "dynamo",
    description: "A marble switchboard with brass rheostat, steam throttle wheel and synchronizing glow lamps feeding the town's first electric mains." },
  { site: "turbine", from: 1930, name: "Turbine hall control desk", shell: "turbine", look: "panel",
    description: "Analog steam pressure, frequency and voltage dials beside a rotating synchroscope. Match the grid cycle and close the breaker in phase." },
  { site: "turbine", from: 1985, name: "SCADA grid dispatch console", shell: "turbine", look: "scada",
    description: "A digital load-dispatch console balancing steam governor, excitation and grid frequency across the regional transmission tie." },

  { site: "refinery", from: 1915, name: "Thermal cracking still manifold", shell: "refinery", look: "manifold",
    description: "A bank of iron gate valves, furnace dampers and condenser gauges drawing naphtha, kerosene and fuel oil from crude." },
  { site: "refinery", from: 1948, name: "Catalytic cracker mimic panel", shell: "refinery", look: "mimic",
    description: "A panoramic process-flow board tracking fractionator tray temperatures, reflux ratio, tower pressure and overhead gas flare relief." },
  { site: "refinery", from: 1985, name: "DCS refinery process console", shell: "refinery", look: "dcs",
    description: "A distributed control console regulating column heat, feed rate, reflux and pressure relief across the distillation train." },

  { site: "retort", from: 1812, name: "Coal-gas retort bench", shell: "kiln", look: "retort",
    description: "Horizontal fireclay retorts distilling illuminating gas from coal. Rake incandescent coke, shovel fresh coal, clamp the lid and balance the hydraulic main." },
  { site: "kiln", from: 1885, name: "Rotary cement kiln console", shell: "kiln", look: "kiln",
    description: "A long inclined steel kiln firing crushed limestone and clay at 1450°C into Portland clinker. Balance burner fuel, kiln rotation and feed." },

  { site: "adding", from: 1700, name: "Ledger and pen", shell: "adding", look: "book",
    description: "A ruled ledger on a sloping desk. Columns are cast up in the head and on a scrap of paper, and checked twice." },
  { site: "adding", from: 1851, name: "Arithmometer", shell: "adding", look: "crank",
    description: "A brass calculating machine in a wooden box, after Thomas de Colmar: set the figures on the slides and turn the crank to add them in." },
  { site: "adding", from: 1887, name: "Comptometer", shell: "adding", look: "keys",
    description: "A key-driven adding machine. Each key adds as it is pressed and the total shows in the windows along the front." },
  { site: "adding", from: 1914, name: "Adding machine", shell: "adding", look: "tape",
    description: "A listing adding machine: key the figure, pull the handle, and it prints on a paper roll with the total at the foot." },
  { site: "adding", from: 1972, name: "Desk calculator", shell: "adding", look: "calc",
    description: "An electronic calculator with glowing figures and a paper roll, plugged in at the wall." },

  { site: "telegraph", from: 1845, name: "Telegraph key and sounder", shell: "telegraph", look: "key",
    description: "A brass key that makes and breaks the line, and a sounder that clicks out what the far end sends. Messages go letter by letter in dots and dashes." },
  { site: "telegraph", from: 1846, where: [UK], name: "Needle telegraph", shell: "telegraph", look: "needle",
    description: "The telegraph of the British railways, after Cooke and Wheatstone: a needle on a dial that swings left or right, and a code of swings for each letter." },
  { site: "telegraph", from: 1872, where: [UK], name: "Telegraph key and sounder", shell: "telegraph", look: "key",
    description: "A brass key and a sounder, which the Post Office put in place of the needle instruments. Messages go letter by letter in dots and dashes." },
  { site: "telegraph", from: 1925, name: "Teleprinter", shell: "telegraph", look: "teleprinter",
    description: "A keyboard on the telegraph line. What is typed here prints on a paper strip at the other end, in capitals." },

  { site: "switchboard", from: 1878, name: "Telephone switchboard", shell: "switchboard", look: "cord",
    description: "A board of jacks, one for each line. A lamp or a shutter shows who is calling, and the operator joins two lines with a cord." },

  { site: "press", from: 1050, where: [CN, JP, KR], name: "Woodblock and type table", shell: "composing", look: "case",
    description: "Carved printing blocks and movable type trays inked with pine-soot ink and rubbed onto mulberry paper with a baren pad." },
  { site: "press", from: 1450, name: "Wooden screw printing press", shell: "composing", look: "case",
    description: "Cases of cast metal type, a composing stick and a heavy oak screw press pulled by a wooden bar." },
  { site: "press", from: 1800, name: "Type case and hand press", shell: "composing", look: "case",
    description: "Cases of metal type, a composing stick to set it in, and an iron hand press. The type reads backwards and prints the right way round." },
  { site: "press", from: 1890, name: "Linotype", shell: "composing", look: "lino",
    description: "A composing machine with a keyboard: brass matrices drop into a line, and the machine casts the whole line as one slug of hot metal." },
  { site: "press", from: 1975, name: "Phototypesetter", shell: "composing", look: "photo",
    description: "A keyboard and a one-line screen. The type is set on film by light, and comes out of the processor as a strip to be pasted up." },
  { site: "press", from: 1988, name: "Page make-up computer", shell: "desk", look: "mono", apps: ["files", "notes", "game"],
    description: "A computer with a large black-and-white screen that shows the page as it will print. The type case has gone to the scrapyard." },
  { site: "press", from: 2003, name: "Page make-up computer", shell: "desk", look: "gloss", apps: ["files", "notes", "mail", "web", "game"],
    description: "A computer that makes up the pages and sends them straight to the platemaker." },

  { site: "home", from: 1977, name: "Home computer", shell: "basic", look: "blue",
    description: "A keyboard that plugs into the television and loads programs from cassette tape. It starts up ready for a line of BASIC." },
  { site: "home", from: 1979, where: [JP], name: "Personal computer", shell: "basic", look: "green",
    description: "A home computer with its own green screen and a cassette deck, sold with a thick manual of BASIC." },
  { site: "home", from: 1984, where: [USSR], name: "Home computer", shell: "basic", look: "white",
    description: "A home computer built from a kit or a magazine's plans, with a television for a screen and a tape recorder for storage." },
  { site: "home", from: 1987, name: "Personal computer", shell: "dos", look: "green",
    description: "A beige box with a disk drive and a green screen. It waits at a prompt for a command." },
  { site: "home", from: 1993, name: "Family computer", shell: "desk", look: "bevel", apps: ["files", "notes", "game"],
    description: "A desktop computer with a mouse, grey windows and a few games. The family shares it." },
  { site: "home", from: 1996, name: "Family computer", shell: "desk", look: "bevel", apps: ["files", "notes", "mail", "web", "game"], dialup: true,
    description: "A desktop computer with a modem. It rings up over the telephone line to fetch the mail and the Web, and nobody can use the telephone while it does." },
  { site: "home", from: 2003, name: "Home computer", shell: "desk", look: "gloss", apps: ["files", "notes", "mail", "web", "game"],
    description: "A desktop computer with a flat screen and a line that is always connected." },
  { site: "home", from: 2013, name: "Home computer", shell: "desk", look: "flat", apps: ["files", "notes", "mail", "web", "game"],
    description: "A thin screen on the desk. Nearly everything on it happens in the browser." },
  { site: "home", from: 2035, name: "Home computer", shell: "desk", look: "flat", apps: ["assistant", "files", "notes", "mail", "web", "game"],
    description: "A screen that an assistant mostly drives. You say what you want and check what it did." },
];

/** The room props that open a machine, and the machines each can stand for; the first is what it is by default.
 * A bookkeeper's typewriter desk has an adding machine on it, and a teleprinter sits on a desk like a typewriter. */
export const MACHINE_SITES: Record<string, readonly ComputerSite[]> = {
  "room-computer": ["home", "office"], "room-terminal": ["office"], "room-mainframe": ["mainframe", "office"],
  "room-typewriter": ["typewriter", "adding", "telegraph", "keypunch"], "room-ledger-desk": ["adding"], "room-power-loom": ["loom"],
  "room-telegraph": ["telegraph"], "room-switchboard": ["switchboard"], "room-type-case": ["press"],
  "room-lathe": ["lathe"], "room-spinning-frame": ["spin"], "room-foundry": ["foundry"],
  "room-turbine": ["turbine"], "room-switchgear": ["turbine"], "room-still": ["refinery"],
  "room-retort": ["retort"], "room-kiln": ["kiln"],
  "room-loom": ["loom"], "room-quern": ["mill"], "room-vat": ["dyevat"], "room-tan-pit": ["tanpit"], "room-boiler": ["boiler"],
  "room-pottery-kiln": ["potterykiln"], "room-glass-kiln": ["glasskiln"], "room-lime-kiln": ["limekiln"],
  "room-anvil": ["foundry"], "room-oil-press": ["oilpress"], "room-paper-vat": ["papermill"], "room-sugar-press": ["sugarpress"], "room-mine-hoist": ["minehoist"],
  "room-bread-oven": ["bake"], "room-apothecary-bench": ["apothecary"], "room-clockmaker-bench": ["clockmaker"],
  "room-carpentry-bench": ["joinery"], "room-shipyard-bench": ["shipyard"], "room-mason-bench": ["mason"],
  "room-dairy-bench": ["dairy"], "room-thresh-floor": ["thresh"], "room-grain-control": ["thresh"],
  "room-nursery-bench": ["nursery"], "room-sluice-gate": ["sluice"],
  "room-market-scale": ["marketscale"], "room-market-auction": ["marketauction"], "room-market-tea": ["markettea"],
  "room-gov-archive": ["govarchive"], "room-gov-rostrum": ["govassembly"],
  "room-scriptorium": ["scriptorium"], "room-observatory": ["observatory"], "room-clinic-desk": ["clinic"],
};

export function computerModel(site: ComputerSite, at: { lon: number; lat: number; year: number }): ComputerModel {
  const fits = computerModels.filter((m) => m.site === site && at.year >= m.from && (!m.where || inRegion(at, m.where)));
  return fits.at(-1) ?? computerModels.find((m) => m.site === site)!;
}

export type ComputerWorld = DeviceWorld & {
  /** The player's first name. */
  user: string;
  /** The time of day as the game shows it. */
  time: string;
  /** Today, tomorrow and the day after, a line each. */
  forecast: readonly string[];
  /** The script a typewriter here types in, where it is not the Latin one. */
  script?: "cyrillic" | "ja" | "hant" | "hans";
};
export type ComputerFile = { name: string; lines: string[] };

const stamp = (w: ComputerWorld) => `DAY ${w.day + 1}, ${w.year}  ${w.time}`;

/** What is in the mailbox today. The same day always shows the same mail. */
export function computerMail(model: ComputerModel, w: ComputerWorld): DeviceMessage[] {
  const roll = (...keys: (string | number)[]) => random(w.seed, "computer-mail", w.day, ...keys);
  const out: DeviceMessage[] = w.asks.slice(0, 2).map((ask) => ({ from: ask.from, text: en.messages.askLong.replace("{what}", ask.what) }));
  for (const [i, name] of w.people.slice(0, 3).entries())
    if (roll("chat", i) < 0.7) out.push({ from: name, text: en.messages.chatLong[Math.floor(roll("line", i) * en.messages.chatLong.length)] });
  out.push(
    model.site !== "home" ? { from: model.shell === "tty" ? "Operator" : "Computer room", text: "The system will be down from 22:00 tonight for the backup. Save your work before you go home." }
    : w.year < 2003 ? { from: w.people[1] ?? "A friend", text: "FWD: FWD: FWD: Send this to ten people before midnight or you will have seven years of bad luck. It worked for my cousin." }
    : w.year < 2013 ? { from: "Prize office", text: "Congratulations! You have won a prize in a draw you did not enter. Reply with your bank details to claim it." }
    : { from: "Updates", text: `Your week in ${w.place}: three people looked at your profile and one of them was you.` },
  );
  return out;
}

/** What is saved on the machine. Names are as the system of the day wrote them. */
export function computerFiles(model: ComputerModel, w: ComputerWorld): ComputerFile[] {
  const friend = w.people[0] ?? "a friend";
  const todo = w.asks.length ? w.asks.map((a, i) => `${i + 1}. ${a.what} (for ${a.from})`) : ["Nothing is waiting on you today."];
  const docs: [string, string, string[]][] = [
    ["TODO", "To do", todo],
    ["LETTER", `Letter to ${friend}`, [`Dear ${friend},`, "", `Things in ${w.place} go on much as they were.`, ...(w.news[0] ? [`People here are talking about this: ${w.news[0]}`] : []), "Write when you can.", "", w.user]],
    ...(w.balance ? [["ACCOUNTS", "Household accounts", ["In hand:", `  ${w.balance}`, "", "Rent, food and fuel still to come out of it."]] as [string, string, string[]]] : []),
    ["README", "Read me", [`${model.name}.`, model.description]],
  ];
  return docs.map(([short, long, lines]) => ({
    name: model.shell === "dos" ? `${short}.TXT` : model.shell === "tty" ? short.toLowerCase() : model.shell === "basic" ? short : long,
    lines,
  }));
}

export function computerBoot(model: ComputerModel, w: ComputerWorld): string[] {
  if (model.shell === "tty")
    return [`${w.place.toUpperCase()} COMPUTING SERVICE`, "TIME-SHARING SYSTEM", "", `LOGIN: ${w.user.toUpperCase()}`, "PASSWORD: ", `LAST LOGIN ${stamp(w)}`, `${computerMail(model, w).length ? "YOU HAVE MAIL." : "NO MAIL."}`, "", "TYPE HELP FOR A LIST OF COMMANDS."];
  if (model.shell === "basic") return ["", ` **** ${model.name.toUpperCase()} BASIC ****`, "", " 16K RAM SYSTEM  14511 BYTES FREE", "", "READY."];
  if (model.shell === "dos") return ["640K OK", "", "Starting...", "", `Current date is day ${w.day + 1}, ${w.year}`, `Current time is ${w.time}`, "", "Type HELP for a list of commands."];
  return [];
}

export const computerPrompt = (model: ComputerModel) => (model.shell === "tty" ? "$ " : model.shell === "dos" ? "C:\\>" : "");

/** The commands worth offering as buttons, for people without a keyboard to hand. */
export const computerHints = (model: ComputerModel): string[] =>
  model.shell === "tty" ? ["help", "who", "mail", "news", "weather", "ls", "worm", "logout"]
  : model.shell === "dos" ? ["HELP", "DIR", "TYPE TODO.TXT", "NEWS", "WORM", "CLS", "EXIT"]
  : ["LIST", "RUN", "PRINT 6*7", 'LOAD "WORM"', 'LOAD "CATCH"', "CATALOG", "BYE"];

/** Sums as BASIC did them: numbers, + - * / and brackets. */
function sum(text: string): number | undefined {
  const s = text.replace(/\s+/g, "");
  let i = 0;
  const atom = (): number => {
    if (s[i] === "(") { i++; const v = expr(); i++; return v; }
    if (s[i] === "-") { i++; return -atom(); }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error("syntax");
    i += m[0].length;
    return Number(m[0]);
  };
  const term = (): number => { let v = atom(); while (s[i] === "*" || s[i] === "/") v = s[i++] === "*" ? v * atom() : v / atom(); return v; };
  const expr = (): number => { let v = term(); while (s[i] === "+" || s[i] === "-") v = s[i++] === "+" ? v + term() : v - term(); return v; };
  try {
    const v = expr();
    return i === s.length && Number.isFinite(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

/** `loaded` is a tape read into a BASIC machine, to keep in its memory until RUN. */
export type ComputerReply = { out: string[]; clear?: boolean; off?: boolean; game?: ComputerGame; loaded?: ComputerGame };
/** The program a BASIC machine has in memory: typed in, or the last one loaded from tape. */
export type BasicMemory = { loaded?: ComputerGame };

const GAMES: readonly ComputerGame[] = ["worm", "catch", "runner"];

/** What a text machine answers to one typed line. */
export function computerCommand(model: ComputerModel, w: ComputerWorld, line: string, memory: BasicMemory = {}): ComputerReply {
  const text = line.trim(), word = text.split(/\s+/)[0].toLowerCase(), rest = text.slice(word.length).trim();
  const files = computerFiles(model, w);
  const file = (name: string) => files.find((f) => f.name.toLowerCase() === name.toLowerCase() || f.name.toLowerCase().replace(/\.txt$/, "") === name.toLowerCase());
  const mail = () => {
    const ms = computerMail(model, w);
    return ms.length ? ms.flatMap((m, i) => [`${i + 1}. FROM ${m.from || "UNKNOWN"}`, `   ${m.text}`]) : ["No mail."];
  };
  const news = () => (w.news.length ? w.news.map((n) => `* ${n}`) : ["No news on the wire."]);
  const game = GAMES.find((g) => g === word);
  if (!text) return { out: [] };

  if (model.shell === "basic") {
    const up = text.toUpperCase();
    if (up === "LIST") return { out: memory.loaded ? [`10 REM ${memory.loaded.toUpperCase()}`, "20 REM MACHINE CODE FOLLOWS", "30 SYS 2064", "READY."] : [`10 PRINT "HELLO ${w.user.toUpperCase()} "; `, "20 GOTO 10", "READY."] };
    if (up === "RUN")
      return memory.loaded
        ? { out: [], game: memory.loaded }
        : { out: [...Array.from({ length: 6 }, () => `HELLO ${w.user.toUpperCase()} `.repeat(3)), "", "BREAK IN 10", "READY."] };
    if (up === "NEW") return { out: ["READY."], clear: true };
    if (up === "BYE") return { out: [], off: true };
    if (up === "CATALOG" || up === "DIR") return { out: ["TAPES IN THE BOX:", ...GAMES.map((g) => `  "${g.toUpperCase()}"`), "READY."] };
    const load = /^LOAD\s*"?(\w+)"?$/.exec(up);
    if (load) {
      const found = GAMES.find((g) => g.toUpperCase() === load[1]);
      return found ? { out: ["PRESS PLAY ON TAPE", "SEARCHING", `FOUND ${load[1]}`, "LOADING", "READY."], loaded: found } : { out: ["PRESS PLAY ON TAPE", "SEARCHING", "?FILE NOT FOUND ERROR", "READY."] };
    }
    const print = /^(?:PRINT|\?)\s*(.*)$/.exec(up);
    if (print) {
      const quoted = /^"(.*)"?$/.exec(text.replace(/^(print|\?)\s*/i, ""));
      const value = quoted ? quoted[1].replace(/"$/, "") : sum(print[1]);
      return { out: value === undefined ? ["?SYNTAX ERROR", "READY."] : [` ${value}`, "", "READY."] };
    }
    return { out: ["?SYNTAX ERROR", "READY."] };
  }

  if (game) return { out: [], game };
  if (model.shell === "tty") {
    switch (word) {
      case "help": return { out: ["COMMANDS:", "  date      the time and day", "  who       who is logged in", "  mail      read your mail", "  news      the wire", "  weather   the forecast", "  ls        list your files", "  cat FILE  print a file", "  worm      a game, if nobody is looking", "  logout    finish"] };
      case "date": return { out: [stamp(w)] };
      case "who": return { out: [w.user, ...w.people.slice(0, 4)].map((n, i) => `${n.toLowerCase().padEnd(12)} tty${String(i + 2).padStart(2, "0")}  ${i ? "idle" : w.time}`) };
      case "mail": return { out: mail() };
      case "news": return { out: news() };
      case "weather": return { out: [...w.forecast] };
      case "ls": return { out: [files.map((f) => f.name).join("   ")] };
      case "cat": return { out: file(rest)?.lines ?? [`cat: ${rest || "?"}: no such file`] };
      case "logout": case "bye": case "exit": return { out: [], off: true };
      default: return { out: [`${word}: command not found`] };
    }
  }
  switch (word) {
    case "help": return { out: ["DIR        list the files on the disk", "TYPE FILE  show a file", "DATE TIME  the day and the hour", "NEWS       headlines from the bulletin board", "MAIL       messages left for you", "WEATHER    the forecast", "WORM       a game", "CLS        clear the screen", "EXIT       switch off"] };
    case "dir": return { out: [" Volume in drive C has no label", " Directory of C:\\", "", ...files.map((f) => `${f.name.replace(".", " ".repeat(Math.max(1, 9 - f.name.indexOf("."))))}  ${String(f.lines.join(" ").length).padStart(6)}`), ...GAMES.map((g) => `${g.toUpperCase().padEnd(9)}EXE   ${String(8000 + Math.floor(random(w.seed, "exe", g) * 9000))}`), `        ${files.length + 3} file(s)`] };
    case "type": return { out: file(rest)?.lines ?? [rest ? `File not found - ${rest.toUpperCase()}` : "Required parameter missing"] };
    case "date": case "time": return { out: [stamp(w)] };
    case "ver": return { out: [`${model.name}, disk operating system`] };
    case "news": return { out: news() };
    case "mail": return { out: mail() };
    case "weather": return { out: [...w.forecast] };
    case "cls": return { out: [], clear: true };
    case "exit": return { out: [], off: true };
    default: return { out: ["Bad command or file name"] };
  }
}

export type ComputerJob = { deck: string; label: string; lines: string[] };

/** The decks waiting by the card reader, and what each prints. */
export function computerJobs(w: ComputerWorld): ComputerJob[] {
  const known = [w.user, ...w.people].slice(0, 6);
  const staff = [...known, ...Array.from({ length: 6 - known.length }, (_, i) => `CLERK ${String(210 + Math.floor(random(w.seed, "clerk", i) * 700))}`)];
  const pay = staff.map((name, i) => {
    const hours = 38 + Math.floor(random(w.seed, "hours", name, w.day) * 9), rate = 2 + Math.floor(random(w.seed, "rate", i) * 30) / 10;
    return `${String(i + 1).padStart(3, "0")}  ${name.toUpperCase().padEnd(14).slice(0, 14)} ${String(hours).padStart(3)} HRS  ${(hours * rate).toFixed(2).padStart(8)}`;
  });
  const head = (title: string) => [`JOB ${String(1000 + Math.floor(random(w.seed, "job", title, w.day) * 9000))}   ${title}`, `RUN ${stamp(w)}`, "-".repeat(40)];
  return [
    { deck: "PAYROLL", label: "Payroll", lines: [...head("WEEKLY PAYROLL"), "NO.  NAME           TIME       GROSS", ...pay, "-".repeat(40), `${staff.length} RECORDS READ, ${staff.length} PRINTED`, "END OF JOB"] },
    { deck: "FORECAST", label: "Forecast", lines: [...head("NUMERICAL FORECAST"), `STATION ${w.place.toUpperCase()}`, ...w.forecast.map((f) => f.toUpperCase()), "GRID 19 X 19, 3 LEVELS, 24 STEPS", "END OF JOB"] },
    { deck: "WIRE", label: "News wire", lines: [...head("WIRE SERVICE DIGEST"), ...(w.news.length ? w.news.map((n) => n.toUpperCase()) : ["NOTHING RECEIVED"]), "END OF JOB"] },
    { deck: "PRIMES", label: "Test deck", lines: [...head("ENGINEER'S TEST"), "PRIMES BELOW 100", "02 03 05 07 11 13 17 19 23 29 31 37 41", "43 47 53 59 61 67 71 73 79 83 89 97", "STORE CHECK   PASS", "TAPE UNITS    PASS", "END OF JOB"] },
  ];
}
