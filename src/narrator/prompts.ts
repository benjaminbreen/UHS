import type { WorldSetting } from "../content/geography/types";
import { eraAt } from "../content/history/dates";
import type { Engine } from "../core/engine";
import { faunaProfile } from "../content/fauna";
import { kinOf } from "../core/kin";

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

function pickPlacePrompt(name: string, sprite: string, year: number): string | undefined {
  const s = `${name} ${sprite}`.toLowerCase();
  if (/diner|cafe|coffee|tea|tavern|inn|alehouse|pub|wine|bar/.test(s))
    return `Stop in at ${name} and hear the talk`;
  if (/station|depot|rail/.test(s) && year >= 1835)
    return `Check the departures at ${name}`;
  if (/wharf|dock|pier|harbor|harbour|quay|port/.test(s))
    return `Walk down to ${name} and see what landed`;
  if (/factory|works|mill|foundry|forge|smithy|kiln|yard/.test(s))
    return year >= 1840 ? `Ask who is hiring at ${name}` : `Watch the work at ${name}`;
  if (/temple|church|mosque|shrine|abbey|chapel|synagogue|pagoda|sanctuary|cathedral/.test(s))
    return `Step inside ${name} for a quiet minute`;
  if (/market|bazaar|agora|forum|exchange|beurs|store|shop|tailor|bakery|apothecary|jewel/.test(s))
    return `Check prices at ${name}`;
  if (/hall|court|council|palace|magistrate|guild|courthouse/.test(s))
    return `See what business is up at ${name}`;
  return undefined;
}

function eraPrompts(setting: WorldSetting): string[] {
  const { year, culture, settlement, water } = setting;
  const era = eraAt({ year }).id;
  const urban = settlement === "city" || settlement === "port";
  const coastal = water !== "none" && !water.startsWith("river");
  const river = water.startsWith("river");
  const out: string[] = [];

  if (era === "deep-prehistory" || settlement === "camp") {
    out.push(
      "Read the tracks along the water for game",
      "Check the hearth embers and dry kindling",
      "Look for good flaking stone along the bank",
      "Watch the wind and birds for changing weather",
    );
    return out;
  }
  if (era === "early-holocene") {
    out.push(
      "Check the drying grain and storage pits",
      "See who is shaping clay or knapping stone",
      "Walk the clearing edge for wild greens",
      river ? "Check the fish traps along the bank" : "Ask what the elders expect of the season",
    );
    return out;
  }
  if (era === "early-historical") {
    if (urban) {
      out.push(
        "Watch the scribes tally the grain stores",
        coastal || river
          ? "Check what bronze or timber came off the boats"
          : "Ask who holds the seal on the granary",
      );
    }
    out.push(
      "Leave a small offering at the shrine",
      "Ask the potters and weavers what they need",
    );
    return out;
  }
  if (era === "antiquity") {
    if (culture === "european" || culture === "north-african-west-asian") {
      if (urban) out.push("Read the notices posted in the forum");
      out.push(
        coastal ? "Ask a skipper what ships came in" : "Check the price of oil and bread",
        "Listen for rumours from the highway",
      );
    } else if (culture === "east-asian") {
      out.push(
        urban ? "Check what the magistrate posted at the ward gate" : "Ask the village head what corvée is due",
        "Check silk and salt prices at the market",
      );
    } else if (culture === "south-asian") {
      out.push(
        "Listen to travellers off the caravan road",
        urban ? "Ask at the guild hall what work is going" : "Check the irrigation tank before dusk",
      );
    } else if (culture === "mesoamerican" || culture === "andean") {
      out.push(
        "See what tribute goods reached the plaza",
        "Ask who is trading obsidian or woven cloth",
      );
    } else if (culture === "inner-eurasian") {
      out.push(
        "Check the herd's water and pasture",
        "Ask the riders what they saw past the ridge",
      );
    } else {
      out.push(
        "Ask the ironworkers what ore came in",
        river || coastal ? "Hear what news the boatmen brought" : "Walk the paths and greet the neighbours",
      );
    }
    return out;
  }
  if (era === "early-middle" || era === "later-middle") {
    if (culture === "north-african-west-asian") {
      out.push(
        urban ? "Ask the market inspector what weights are checked" : "Hear what the muleteers brought down the road",
        "Listen for caravan news at the courtyard",
      );
    } else if (culture === "east-asian") {
      out.push(
        "Ask what news arrived by post-horse",
        urban ? "Browse the tea stalls and bookshops" : "Check the terraced fields and sluices",
      );
    } else if (culture === "south-asian" || culture === "southeast-asian") {
      out.push(
        coastal ? "Ask what monsoon ships anchored offshore" : "Check the spice and cloth rates at the bazaar",
        "Listen to pilgrims resting by the shrine",
      );
    } else if (culture === "west-central-african" || culture === "east-southern-african") {
      out.push(
        "Ask what salt or cloth came through the market",
        "Sit under the shade tree and hear local news",
      );
    } else if (culture === "mesoamerican" || culture === "andean") {
      out.push(
        "Walk the market stalls before midday heat",
        "Ask the runners what word came up the road",
      );
    } else {
      out.push(
        urban ? "Ask the guild wardens what rates they set" : "Ask when the bailiff holds court next",
        "Listen at the tavern for news from the roads",
      );
    }
    return out;
  }
  if (era === "early-modern") {
    if (culture === "european" || culture === "east-asian") {
      out.push(urban ? "Ask what broadsides or sheets are going round" : "Ask the pedlar what news came from town");
    }
    if (coastal) out.push("Ask at the customs house what cargo landed");
    out.push(
      "Check the coin and grain rates at the market",
      "Ask what wagons or ships just came in",
    );
    return out;
  }
  if (era === "1750-1850") {
    out.push(
      urban ? "Pick up a pamphlet or paper and scan the news" : "Ask at the post road what mail came through",
      urban ? "Ask what wages the workshops pay this week" : "Check seed and market prices in town",
      "Listen at the coffeehouse for politics and trade",
    );
    return out;
  }
  if (era === "1850-1914") {
    out.push(
      "Buy a penny paper and read the telegraph news",
      urban ? "Ask down at the depot what freight came in" : "Check the rail timetable at the station",
      urban ? "Ask whether the foremen are hiring today" : "Ask what the grain elevator is paying",
    );
    return out;
  }
  if (era === "1914-1945") {
    const depression = year >= 1929 && year <= 1939;
    const wartime = (year >= 1914 && year <= 1918) || year >= 1939;
    if (wartime) {
      out.push(
        "Check the posted ration notices and bulletins",
        year >= 1922 ? "Catch the radio bulletin for the latest news" : "Pick up an extra edition at the corner",
      );
    } else if (depression) {
      out.push(
        urban ? "Check the hiring board by the factory gate" : "Ask neighbours who needs extra harvest hands",
        "Catch the radio news over a cup of coffee",
        urban ? "Pick up a two-cent paper and check want ads" : "Check feed and crop prices in town",
      );
    } else {
      out.push(
        "Buy a morning paper and catch up on the news",
        urban ? "Ask who is hiring down at the yards" : "Listen to the market report on the radio",
      );
    }
    return out;
  }
  if (era === "1945-1990") {
    out.push(
      "Grab a coffee and scan the morning paper",
      "Catch the radio broadcast for the day's news",
      urban ? "Check the notice board for local meetings" : "Ask at the co-op how the season is shaping up",
    );
    return out;
  }
  out.push(
    "Check what's going on around the neighbourhood",
    "Grab a coffee and watch the street go by",
    "Ask a local what's worth seeing nearby",
  );
  return out;
}

/** Historically grounded, scene-aware narrator prompt suggestions for the
 * current moment. Short enough to sit cleanly as an input placeholder or chip. */
export function narratorPrompts(engine: Engine, condition?: string): string[] {
  const s = engine.state;
  if (s.voyage && engine.shipLook()?.hull.kind === "capsule")
    return s.voyage.landed
      ? ["Look for the recovery crew", "Check the hatch", "Record the time of splashdown"]
      : ["Listen for a call from the ground", "Check the flight clock", "Look through the porthole"];
  const p = s.player;
  const setting = engine.world.pack.setting;
  const year = setting?.year ?? 100;
  const hour = Math.floor(s.clock / 3600) % 24;
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (line?: string) => {
    if (!line || line.length > 54 || seen.has(line)) return;
    seen.add(line);
    out.push(line);
  };

  if (p.pos.space !== "outside") {
    const place = engine.world.place(p.pos.space);
    add(place ? `Look around ${place.name} for anything useful` : "Look closely at what's kept in this room");
    add("Listen at the window to the street outside");
  } else {
    // 1. Live nearby named buildings in the generated town.
    const places = [...engine.world.places]
      .filter((pl) => pl.name && !/^house\b|^home\b|^household\b/i.test(pl.name))
      .sort((a, b) => dist(a.entrance, p.pos) - dist(b.entrance, p.pos));
    for (const pl of places.slice(0, 6)) {
      const line = pickPlacePrompt(pl.name, pl.sprite ?? "", year);
      if (line) {
        add(line);
        if (out.length >= 2) break;
      }
    }
  }

  // 2. Live nearby person (kin or trade).
  const kinIds = new Set(kinOf(s).map((k) => k.actor.id));
  const nearPerson = s.actors
    .filter((a) => a.kind === "human" && !a.dead && a.pos.space === p.pos.space && dist(a.pos, p.pos) <= 14)
    .sort((a, b) => dist(a.pos, p.pos) - dist(b.pos, p.pos))[0];
  if (nearPerson) {
    const first = nearPerson.name.split(" ")[0];
    add(
      kinIds.has(nearPerson.id)
        ? `Check in with ${first} about the household`
        : nearPerson.role
          ? `Ask ${first} what's going on in town`
          : `Strike up a conversation with ${first}`,
    );
  }

  // 3. Era + region + settlement historical prompts.
  if (setting) {
    for (const line of eraPrompts(setting)) add(line);
  } else {
    add("Check the price of bread at the market");
    add("Ask a neighbour what news came down the road");
  }

  // 4. Weather / time-of-day / local fauna touches.
  if (condition === "rain" || condition === "snow")
    add(`Step under cover until the ${condition} eases`);
  else if (hour >= 19 || hour < 5)
    add(year >= 1820 ? "Follow the lamplight and see who's still up" : "See whose hearth is still burning tonight");

  if (p.pos.space === "outside") {
    const herd = (s.fauna ?? [])
      .filter((g) => g.members.length > 0 && dist(g.pos, p.pos) <= 36)
      .sort((a, b) => dist(a.pos, p.pos) - dist(b.pos, p.pos))[0];
    if (herd) {
      const label = (faunaProfile(herd.speciesId)?.label ?? herd.speciesId).replace(" study", "").toLowerCase();
      add(`Find the ${label}`);
    }
  }

  return out.slice(0, 6);
}
