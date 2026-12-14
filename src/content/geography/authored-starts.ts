import type { StartBrief, WorldSetting } from "./types";

/** A start asked for by name. `prompt` is text the resolver already places and
 * stages; the rest is the person and the opening, written by hand in the shape
 * World Weaver returns. Add a row to add a start: no art or code goes with it.
 * Give `prompt` a trade even when `role` replaces it: a bare place and year
 * sometimes opens in a market or great house, by the seed. */
export type AuthoredStart = {
  /** Whole prompts that ask for it. Case, accents, punctuation and a leading article are ignored. */
  keys: string[];
  prompt: string;
  /** The day itself, where the record has it. */
  season?: WorldSetting["season"];
  weather?: WorldSetting["weather"];
  /** Who the player is, when it is not whoever `prompt` generates. Give `brief.work` with a role. */
  role?: string;
  name?: string;
  age?: number;
  brief: StartBrief;
};

export const overlookBrief: StartBrief = {
  hook: "The last of the staff left this morning, and the road down the mountain closes with the first heavy snow. The hotel is yours to look after until May.",
  choices: [
    { label: "Walk the ground floor", effort: "steady", outcome: "Every room is where the manager said it would be. The Gold Room is shut for the winter, and someone has left its lights on.",
      followUp: { within: 60, missed: "When you pass the Gold Room again, the lights are off.", choices: [
        { label: "Go in and look", effort: "rush", outcome: "The bar is stripped and the chairs are stacked. The room smells of floor polish." },
        { label: "Leave it till morning", effort: "wait", outcome: "You hang the keys back on the rack and sit by the fire." },
      ] } },
    { label: "Try the radio", effort: "rush", outcome: "The ranger station answers through static. The phone lines usually come down by the first week of the snow.",
      followUp: { within: 45, missed: "The static closes over the signal.", choices: [
        { label: "Ask for the forecast", effort: "steady", outcome: "Two feet by the weekend, and more behind it." },
        { label: "Sign off", effort: "rush", outcome: "You tell them everything is fine up here." },
      ] } },
  ],
};

export const authoredStarts: AuthoredStart[] = [
  {
    keys: ["death of socrates", "last day of socrates", "socrates last day", "socrates and the hemlock", "trial of socrates", "hemlock"],
    prompt: "Stonemason in Athens 399 BCE", season: "summer", weather: "clear", role: "philosopher", name: "Socrates", age: 70,
    brief: {
      figure: "Socrates", work: "scholar", sex: "male",
      hook: "The ship from Delos came back yesterday, so you drink the hemlock at sunset. Your friends have filled the cell since dawn, and Crito wants to know how you wish to be buried.",
      choices: [
        { label: "Take up Phaedo's question", effort: "steady", who: "Phaedo", outcome: "Phaedo asks whether the soul outlasts the body. The cell goes quiet to hear what you say.",
          followUp: { within: 60, missed: "The jailer comes in while the question is still hanging.", choices: [
            { label: "Argue that it does", effort: "steady", effect: "trust", outcome: "You give your reasons one at a time. Phaedo will be able to repeat them." },
            { label: "Say you cannot be sure", effort: "wait", outcome: "You say a man may hope, and that you will know by tonight." },
          ] } },
        { label: "Answer Crito", effort: "rush", who: "Crito", outcome: "You tell Crito he may bury you however he likes, if he can catch you.",
          followUp: { within: 45, missed: "Crito goes to speak to the jailer without your answer.", choices: [
            { label: "Ask him to look after your sons", effort: "steady", effect: "trust", outcome: "Crito promises. You ask only that they be told off when they care more for money than for doing right." },
            { label: "Ask for the cup now", effort: "rush", outcome: "Crito says the sun is still on the hills and there is time. You tell him there is nothing to gain by waiting." },
          ] } },
      ],
      aim: { text: "Die the way you have lived, by your own argument.", reason: "You refused to escape a sentence passed under laws you have kept all your life.", means: "Spend the last day in conversation with your friends." },
      kin: [{ name: "Xanthippe", relation: "partner", sex: "female", documented: true }, { name: "Lamprocles", relation: "child", sex: "male", documented: true }],
      figures: [
        { name: "Crito", role: "landowner", sex: "male", documented: true, age: 70, tie: "oldest friend", about: "Crito has known Socrates since they were boys in the same district. He offered to pay for an escape and was refused, and now wants to see everything done properly." },
        { name: "Phaedo", role: "student", sex: "male", documented: true, age: 20, tie: "pupil", about: "Phaedo came to Athens as a war captive and was freed with the help of Socrates' friends. He wants to remember every word said today." },
      ],
      tidings: [
        { text: "The sacred ship is back from Delos, so the city may carry out executions again.", documented: true },
        { text: "Athens lost the long war with Sparta five years ago and pulled down its own walls.", documented: true },
        { text: "The Thirty are gone and the democracy is back, and people are still settling scores.", documented: true },
      ],
      moment: { where: "hall", with: ["Crito", "Phaedo"], doing: "Sitting with Socrates on his last day", hour: 15 },
    },
  },
  {
    keys: ["ides of march", "death of caesar", "assassination of caesar", "assassination of julius caesar", "beware the ides of march"],
    prompt: "Soldier in Rome 44 BCE", season: "spring", role: "dictator of Rome", name: "Julius Caesar", age: 55,
    brief: {
      figure: "Gaius Julius Caesar", work: "ruler", sex: "male",
      hook: "Calpurnia dreamed last night that she held your body, and she wants you to stay home. The Senate is waiting in Pompey's hall, and Decimus Brutus has come to walk you there.",
      choices: [
        { label: "Go with Decimus", effort: "rush", at: "hall", outcome: "Decimus says the Senate will laugh if it is sent home because of a dream. You call for your litter.",
          followUp: { within: 60, missed: "The Senate breaks up without you, and the talk is that Caesar is afraid.", choices: [
            { label: "Take the petition handed to you", effort: "steady", outcome: "A man presses a scroll into your hand and begs you to read it at once. You add it to the others." },
            { label: "Go straight in", effort: "rush", outcome: "Antony is stopped at the door by someone with a long story. You take your seat alone." },
          ] } },
        { label: "Listen to Calpurnia", effort: "wait", who: "Calpurnia", outcome: "She has never been one for omens, which is what worries you.",
          followUp: { within: 45, missed: "Decimus stops waiting and tells the litter-bearers to be ready.", choices: [
            { label: "Send Antony to dismiss the Senate", effort: "steady", effect: "trust", outcome: "Calpurnia breathes out. Decimus says you will have to tell them yourself or look like a king." },
            { label: "Tell her you have to go", effort: "rush", effect: "distrust", outcome: "You say the dictator of Rome cannot hide behind his wife's sleep. She does not answer." },
          ] } },
      ],
      aim: { text: "Leave for the Parthian war with Rome settled behind you.", reason: "The army sails in three days, and you have been named dictator for life.", means: "Get today's business through the Senate." },
      kin: [{ name: "Calpurnia", relation: "partner", sex: "female", documented: true }],
      figures: [
        { name: "Decimus Brutus", role: "general", sex: "male", documented: true, age: 37, tie: "trusted officer", about: "Decimus Brutus served under Caesar in Gaul and is named in his will. He is one of the conspirators, and his task this morning is to get Caesar to the Senate." },
        { name: "Mark Antony", role: "consul", sex: "male", documented: true, age: 39, tie: "fellow consul", about: "Mark Antony is consul with Caesar this year and loyal to him. The conspirators have agreed to keep him talking outside the hall." },
      ],
      tidings: [
        { text: "The haruspex Spurinna warned Caesar of danger that would come no later than the Ides.", documented: true },
        { text: "The legions are gathering across the Adriatic for a war against Parthia.", documented: true },
        { text: "At the Lupercalia last month Antony offered Caesar a crown, and Caesar refused it.", documented: true },
      ],
      moment: { where: "home", with: ["Calpurnia", "Decimus Brutus"], doing: "Deciding whether Caesar goes to the Senate", hour: 9 },
    },
  },
  {
    keys: ["last day of pompeii", "eruption of vesuvius", "vesuvius", "vesuvius erupts", "pompeii eruption", "destruction of pompeii"],
    prompt: "Baker in Pompeii 79 CE", season: "autumn", weather: "clear",
    brief: {
      hook: "The ground shook again before dawn and the fountains have run dry. You have bread in the oven, and a cloud shaped like a pine tree is climbing above the mountain.",
      choices: [
        { label: "Go home and gather the household", effort: "rush", at: "home", outcome: "You leave the loaves where they are. Small grey stones have started to fall, light as cork.",
          followUp: { within: 60, missed: "The stones are ankle deep in the street and the roofs are beginning to creak.", choices: [
            { label: "Leave by the nearest gate", effort: "rush", outcome: "You tie pillows over your heads and go, with half the town on the road beside you." },
            { label: "Shut the doors and wait it out", effort: "wait", outcome: "You bar the door. The stones go on falling, and the room gets darker." },
          ] } },
        { label: "Finish the batch", effort: "steady", outcome: "The bread comes out well. Outside it is as dark as evening, and it is barely past noon.",
          followUp: { within: 45, missed: "Nobody comes for bread. The street is filling with stones.", choices: [
            { label: "Give the bread away", effort: "rush", effect: "giveBread", outcome: "A family heading for the gate takes a loaf and tells you not to stay." },
            { label: "Pack the takings", effort: "steady", outcome: "You wrap the coins in a cloth and hide them under the counter for when this is over." },
          ] } },
      ],
      tidings: [
        { text: "There have been small earthquakes for days, which is nothing new in Campania.", documented: true },
        { text: "Parts of the town are still being rebuilt after the big earthquake seventeen years ago.", documented: true },
        { text: "Titus became emperor this summer when his father Vespasian died.", documented: true },
      ],
      moment: { where: "outside", with: [], doing: "Watching the cloud over Vesuvius", hour: 13 },
    },
  },
  {
    keys: ["ea-nasir", "ea nasir", "ea-nasir's copper", "complaint to ea-nasir", "complaint tablet", "copper merchant of ur"],
    prompt: "Merchant in Ur 1750 BCE", role: "copper merchant", name: "Ea-nasir", age: 42,
    brief: {
      figure: "Ea-nasir", work: "merchant", sex: "male",
      hook: "A messenger has brought another tablet from Nanni. He says the copper you offered his man was poor, that you sent him away with an insult, and that he wants his silver back in full.",
      choices: [
        { label: "Look over the ingots at home", effort: "steady", at: "home", outcome: "You go to see what is actually in the storeroom before you answer anyone.",
          followUp: { within: 60, missed: "Nanni's messenger leaves to tell him you gave no answer.", choices: [
            { label: "Set aside the good ingots for him", effort: "steady", effect: "pay", outcome: "It costs you the better stock, but Nanni will have nothing to write about." },
            { label: "Offer the same ones again", effort: "rush", outcome: "You tell the messenger he can take them or leave them. He leaves them." },
          ] } },
        { label: "File it with the others", effort: "wait", outcome: "You put the tablet in the room with the rest. Arbituram's is there, and the ones about the silver you owe.",
          followUp: { within: 90, missed: "By evening the story of Nanni's copper is all over the quay.", choices: [
            { label: "Write back", effort: "steady", outcome: "You dictate a short reply saying the copper is good and he may collect it himself." },
            { label: "Say nothing", effort: "wait", outcome: "The Dilmun boat is due, and there will be new copper and new buyers." },
          ] } },
      ],
      aim: { text: "Keep the Dilmun copper trade in your hands.", reason: "You buy with other men's silver, and they are starting to ask for it back.", means: "Hold off your creditors until the next boat comes in." },
      tidings: [
        { text: "Most of the big copper deals are made with borrowed silver, so one bad shipment touches a dozen households.", documented: false },
        { text: "The copper comes up the Gulf by boat from Dilmun, and the palace takes its share first.", documented: true },
        { text: "Nanni has told people he will pick his ingots one by one in his own yard from now on.", documented: true },
      ],
    },
  },
  {
    keys: ["great fire of london", "fire of london", "great fire", "pudding lane", "london is burning"],
    prompt: "Baker in London 1666", season: "summer", weather: "clear",
    brief: {
      hook: "Smoke woke you before dawn. Farriner's bakery in Pudding Lane caught fire in the night, the wind is from the east, and the flames have crossed Fish Street Hill.",
      choices: [
        { label: "Carry your goods to the guildhall", effort: "rush", at: "hall", outcome: "Half the street has the same idea. Stone walls do not burn, people say.",
          followUp: { within: 60, missed: "The porter shuts the doors. There is no more room.", choices: [
            { label: "Pay a porter to help", effort: "rush", effect: "pay", outcome: "It costs a week's bread money, and your flour and tools are inside before the crush." },
            { label: "Carry it in yourself", effort: "steady", outcome: "You make three trips with what you can lift. The rest stays in the shop." },
          ] } },
        { label: "Join the bucket line", effort: "steady", outcome: "The buckets come up from the river hand to hand. The Lord Mayor has been and gone, and said it was nothing.",
          followUp: { within: 45, missed: "The line breaks as the fire jumps another roof.", choices: [
            { label: "Help pull a house down", effort: "rush", outcome: "You haul on a fire hook with six others. The gap is too narrow, and the fire crosses it." },
            { label: "Go back for your own things", effort: "rush", outcome: "You leave the line. Nobody blames you; the line is shorter every minute." },
          ] } },
      ],
      tidings: [
        { text: "It has not rained for weeks and the timber houses are as dry as kindling.", documented: true },
        { text: "The plague killed tens of thousands here last year, and the city has only just filled up again.", documented: true },
        { text: "England is at war with the Dutch, and some people are already blaming foreigners for the fire.", documented: true },
      ],
    },
  },
  {
    keys: ["apollo 8", "apollo 8 lunar orbit", "earthrise", "first men round the moon"],
    prompt: "in orbit round the moon 1968", role: "astronaut", name: "Jim Lovell", age: 40,
    brief: {
      figure: "James Lovell", work: "aviator", sex: "male",
      hook: "You are behind the Moon and out of radio contact for the first time in any human life. Borman is counting down to the engine burn that will put you into lunar orbit.",
      choices: [
        { label: "Call out the gauges", effort: "steady", outcome: "The engine lights on time. Four minutes is a long burn when nobody on Earth can hear how it is going.",
          followUp: { within: 45, missed: "The burn ends on the timer, and you have not checked your numbers against it.", choices: [
            { label: "Shut down on the clock", effort: "rush", outcome: "The engine cuts off on the second. You are in orbit, sixty-nine miles up." },
            { label: "Check the orbit twice", effort: "steady", effect: "lateReturn", outcome: "You run the numbers again before anyone relaxes. It costs time, and the orbit is good." },
          ] } },
        { label: "Look out of the window", effort: "wait", outcome: "The surface slides by, grey and pitted, like dirty beach sand with footprints in it.",
          followUp: { within: 60, missed: "The Earth comes up over the horizon while you are busy with the checklist.", choices: [
            { label: "Find the colour film", effort: "rush", outcome: "You hand Anders the magazine. He gets the Earth rising over the Moon in two frames." },
            { label: "Just watch", effort: "wait", outcome: "It is the only colour anywhere, and you can cover it with your thumb." },
          ] } },
      ],
      aim: { text: "Bring the first crew to orbit the Moon home alive.", reason: "No one has gone this far, and the same engine has to fire again to get you back.", means: "Fly ten orbits, then make the burn for Earth." },
      figures: [
        { name: "Frank Borman", role: "mission commander", sex: "male", documented: true, age: 40, tie: "commander", about: "Frank Borman commands Apollo 8 and flew two weeks in Gemini 7 beside Jim Lovell. He wants the mission flown exactly as planned and nothing added to it." },
        { name: "Bill Anders", role: "astronaut", sex: "male", documented: true, age: 35, tie: "crewmate", about: "Bill Anders is on his first spaceflight and has the cameras. He wants to photograph landing sites for the crews who will follow." },
      ],
      tidings: [
        { text: "It is Christmas Eve, and the crew are to make a television broadcast from orbit tonight.", documented: true },
        { text: "The Saturn V rocket had never carried people before this flight.", documented: true },
        { text: "It has been a hard year at home: King and Robert Kennedy shot dead, and the war in Vietnam going on.", documented: true },
      ],
    },
  },
  {
    keys: ["versailles", "palace of versailles", "court of versailles", "court of louis xiv", "court of the sun king", "sun king"],
    prompt: "Versailles 1701",
    brief: {
      hook: "It is almost eight and the king is about to be woken. Whoever is in the bedchamber when the curtains open gets seen, and you have a favour to ask before the day swallows him.",
      choices: [
        { label: "Push to the front", effort: "rush", outcome: "You get a place by the balustrade. A duke you have just elbowed looks at you for a long moment.",
          followUp: { within: 30, missed: "The king goes in to mass and the chance is gone.", choices: [
            { label: "Ask as he passes", effort: "rush", outcome: "The king hears you out and says, \"We shall see.\" Everyone knows what that usually means." },
            { label: "Bow and say nothing", effort: "wait", outcome: "He nods to you by name. People notice that too." },
          ] } },
        { label: "Find someone to speak for you", effort: "steady", outcome: "A word from the right person is worth ten from you. The right person will want something.",
          followUp: { within: 60, missed: "Your go-between is called away to the hunt.", choices: [
            { label: "Pay for the introduction", effort: "steady", effect: "pay", outcome: "The coin disappears into a glove. Your name will be mentioned at supper." },
            { label: "Promise a favour in return", effort: "steady", outcome: "You now owe something to someone who keeps a list." },
          ] } },
      ],
      figures: [
        { name: "Louis XIV", role: "king of France", sex: "male", documented: true, age: 62, tie: "king", about: "Louis XIV has ruled France for fifty-eight years and runs his court by the clock. He notices who attends him and who does not." },
        { name: "Madame de Maintenon", role: "the king's wife", sex: "female", documented: true, age: 65, tie: "patron, if you are lucky", about: "Madame de Maintenon married the king in secret and he works in her rooms most evenings. A request that reaches her may reach him." },
      ],
      tidings: [
        { text: "The king's grandson has just been made king of Spain, and everyone expects a war over it.", documented: true },
        { text: "Rooms in the palace are so short that dukes sleep in attics to stay near the king.", documented: true },
        { text: "The court spends the day following one man from bed to chapel to council to table.", documented: true },
      ],
    },
  },
  {
    keys: ["lincoln's last day", "lincolns last day", "last day of lincoln", "april 14 1865", "good friday 1865", "lincoln's white house"],
    prompt: "clerk at the White House 1865", season: "spring",
    brief: {
      hook: "Lee surrendered five days ago and Washington is still hung with flags. The President has called the cabinet for eleven, and Mrs Lincoln needs to know by noon whether General Grant is coming to the theatre tonight.",
      choices: [
        { label: "Carry the invitation to the Grants", effort: "rush", outcome: "Mrs Grant reads the note twice. The General says they are taking the evening train to see their children.",
          followUp: { within: 60, missed: "Mrs Lincoln hears from someone else that the Grants are leaving town.", choices: [
            { label: "Bring the answer straight back", effort: "rush", outcome: "Mrs Lincoln is not pleased. She says someone else will have to be found for the box." },
            { label: "Wait for the cabinet to finish", effort: "wait", outcome: "The meeting runs three hours. The President comes out looking easier than he has all year." },
          ] } },
        { label: "Clear the morning's petitioners", effort: "steady", outcome: "There are forty people in the corridor, as there are every day. Most want a job, a pass or a pardon.",
          followUp: { within: 45, missed: "The corridor empties when the cabinet sits, and the petitions are still in your hands.", choices: [
            { label: "Put the pardon on top", effort: "steady", outcome: "A deserter's mother has waited since six. The President signs it without sitting down." },
            { label: "Sort them by rank", effort: "rush", outcome: "The senators' friends go first. That is how it is usually done." },
          ] } },
      ],
      figures: [
        { name: "Abraham Lincoln", role: "President of the United States", sex: "male", documented: true, age: 56, tie: "employer", about: "Abraham Lincoln has just won the war and begun his second term. Today he wants to settle how the South is to be brought back, and then an evening off." },
        { name: "Mary Lincoln", role: "First Lady", sex: "female", documented: true, age: 46, tie: "employer's wife", about: "Mary Lincoln has taken a box at Ford's Theatre for tonight's comedy. She wants a general beside the President when the audience stands to cheer." },
        { name: "John Hay", role: "private secretary", sex: "male", documented: true, age: 26, tie: "superior", about: "John Hay has been the President's secretary since 1861 and lives in the house. He is about to leave for a post in Paris and is clearing his desk." },
      ],
      tidings: [
        { text: "General Lee surrendered at Appomattox on Sunday, and one Confederate army is still in the field in Carolina.", documented: true },
        { text: "It is Good Friday. Ford's Theatre is playing a comedy, Our American Cousin, with Laura Keene.", documented: true },
        { text: "The Union flag is being raised again over Fort Sumter today, four years after it came down.", documented: true },
      ],
    },
  },
  {
    keys: ["kon-tiki", "kon tiki", "kon-tiki expedition", "thor heyerdahl", "heyerdahl"],
    prompt: "adrift on a raft in the Pacific 1947", role: "expedition leader", name: "Thor Heyerdahl", age: 32,
    brief: {
      figure: "Thor Heyerdahl", work: "sailor", sex: "male",
      hook: "It is the ninety-third day out of Peru. The balsa logs are heavy with water but holding, and at dawn Herman saw a line of cloud standing still on the horizon, the way cloud does over land.",
      choices: [
        { label: "Climb the mast", effort: "rush", outcome: "There is a low blue line under the cloud. It is an island, and it is to the north of your course.",
          followUp: { within: 60, missed: "The current carries the raft past, and the island drops astern.", choices: [
            { label: "Fight the steering oar towards it", effort: "rush", outcome: "Everyone leans on the oar for an hour. The raft goes where the wind and current send it, and that is west." },
            { label: "Hold course for the next one", effort: "wait", outcome: "You let it go. There are dozens of atolls ahead, and reefs round every one." },
          ] } },
        { label: "Check the lashings", effort: "steady", outcome: "The ropes have worn grooves into the soft balsa and sit safe inside them. Not one has parted.",
          followUp: { within: 90, missed: "The swell gets up before you have finished stowing the deck.", choices: [
            { label: "Lash everything down for a landing", effort: "steady", outcome: "The radio, the film and the logbook go into watertight bags. If the raft hits a reef, those come first." },
            { label: "Fish while it is calm", effort: "wait", outcome: "Dolphin fish have followed the raft for weeks. You have one on deck in minutes." },
          ] } },
      ],
      aim: { text: "Show that a raft from South America could have reached Polynesia.", reason: "Every expert you asked said a balsa raft would sink within two weeks.", means: "Stay afloat, drift west, and get everyone ashore alive." },
      figures: [
        { name: "Herman Watzinger", role: "engineer", sex: "male", documented: true, age: 31, tie: "second in command", about: "Herman Watzinger takes the weather and current readings every day. He wants proof of land before anyone says the word." },
        { name: "Bengt Danielsson", role: "ethnographer", sex: "male", documented: true, age: 25, tie: "crewmate", about: "Bengt Danielsson is the only Swede aboard, runs the stores, and has read most of the books he brought. He wants to see the islands he has been reading about." },
      ],
      tidings: [
        { text: "The parrot that sailed with the raft from Callao was washed overboard weeks ago.", documented: true },
        { text: "Radio amateurs in several countries have been relaying the raft's position home.", documented: true },
        { text: "The raft cannot sail into the wind, so any island it reaches will be reached by drifting onto it.", documented: true },
      ],
    },
  },
  {
    keys: ["alexander selkirk", "selkirk", "marooned", "robinson crusoe", "the real robinson crusoe"],
    prompt: "castaway on a desert island 1704", role: "castaway", name: "Alexander Selkirk", age: 28,
    brief: {
      figure: "Alexander Selkirk", work: "sailor", sex: "male",
      hook: "You told the captain the ship was too rotten to sail and that you would sooner be put ashore. He took you at your word. The Cinque Ports is under sail, and the boat that left you is halfway back to her.",
      choices: [
        { label: "Shout after the boat", effort: "rush", outcome: "You wade in to your chest and call that you have changed your mind. The captain calls back that he has not.",
          followUp: { within: 45, missed: "The sails are below the horizon. It starts to get dark.", choices: [
            { label: "Drag your sea chest above the tide", effort: "rush", outcome: "A musket, powder, a hatchet, a knife, a cooking pot, bedding and a Bible. You count it twice." },
            { label: "Sit on the beach and watch her go", effort: "wait", outcome: "You watch until there is nothing left to watch. The seals on the rocks are very loud." },
          ] } },
        { label: "Look for fresh water", effort: "steady", outcome: "A stream comes down to the bay not two hundred paces away. There are goats on the ridge above it.",
          followUp: { within: 90, missed: "Night comes down before you have anywhere to sleep.", choices: [
            { label: "Build a fire", effort: "steady", outcome: "Pimento wood burns clear and almost without smoke. You keep it going all night." },
            { label: "Sleep by the shore to watch for a sail", effort: "wait", outcome: "No sail comes. You will sleep here for months before you give up the beach." },
          ] } },
      ],
      aim: { text: "Stay alive until an English ship comes.", reason: "Spanish ships use these islands too, and they would hang you or send you to the mines.", means: "Find water, food and shelter, and keep watch over the bay." },
      tidings: [
        { text: "England is at war with France and Spain, which is why privateers like the Cinque Ports are in these waters.", documented: true },
        { text: "The ship's timbers are being eaten by worm; you were right about that.", documented: true },
        { text: "Sailors left goats on this island years ago, and they have run wild across it.", documented: true },
      ],
    },
  },
  {
    keys: ["tomb robber", "tomb robbers", "tomb robbery", "robbing a pharaoh's tomb", "tomb robbers of thebes"],
    prompt: "tomb robber in Thebes 1110 BCE",
    brief: {
      hook: "Amenpnufer the stonemason says the burial chamber of King Sobekemsaf is behind this wall. Eight of you came in. Whatever is inside will be split eight ways, unless one of you talks first.",
      choices: [
        { label: "Break through", effort: "rush", outcome: "The blocks give. In the lamplight there is a king with a sword at his side, and gold on his face and round his neck.",
          followUp: { within: 45, missed: "The others strip the chamber while you stand there, and your share shrinks.", choices: [
            { label: "Take the amulets and jewels", effort: "rush", effect: "earn", outcome: "Small things can be carried out under a kilt. You fill a cloth and tie it shut." },
            { label: "Help burn the coffins for their gold", effort: "steady", outcome: "The gilded wood is set alight where it lies, and the gold is picked out of the ash." },
          ] } },
        { label: "Keep watch at the shaft", effort: "wait", outcome: "The cemetery guards walk the cliff path twice a night. Tonight they are late, or paid.",
          followUp: { within: 60, missed: "The others come up laden and decide your share without asking you.", choices: [
            { label: "Ask for an equal share", effort: "steady", outcome: "Amenpnufer says a lookout risks his neck like anyone else. Twenty deben of gold each, he reckons." },
            { label: "Take less and stay quiet", effort: "wait", outcome: "A man with a small share has less to confess to. You know how these things end." },
          ] } },
      ],
      tidings: [
        { text: "Grain rations for the tomb workmen have been late for months, and men have walked off the job.", documented: true },
        { text: "The mayors of the east and west banks are each accusing the other of letting the tombs be robbed.", documented: true },
        { text: "A thief caught last year bought his way out with his share of the gold and went straight back to it.", documented: true },
      ],
    },
  },
  {
    keys: ["paris exposition", "exposition universelle", "paris world's fair", "paris worlds fair", "eiffel tower", "paris 1889 exposition"],
    prompt: "visitor at the Paris exposition 1889", season: "summer",
    brief: {
      hook: "The tower has been open a few weeks and the queue for the lifts runs back toward the river. You have one day, a few francs, and a list from your sister of things you must not miss.",
      choices: [
        { label: "Join the queue for the tower", effort: "wait", outcome: "It moves slowly. A man behind you says the stairs are quicker, if your legs are good for 1,700 steps.",
          followUp: { within: 60, missed: "The lift tickets for today sell out.", choices: [
            { label: "Pay for the top", effort: "steady", effect: "pay", outcome: "Three lifts and a long wait between each. From the top, the whole city is a map." },
            { label: "Take the stairs to the first platform", effort: "rush", outcome: "Your legs shake, and there is a restaurant up here the size of a railway station." },
          ] } },
        { label: "Walk to the Gallery of Machines", effort: "steady", outcome: "The hall is the largest room you have ever been in, and every engine in it is running.",
          followUp: { within: 90, missed: "The crowd closes in and you see the machines only over other people's hats.", choices: [
            { label: "Ride the moving gallery", effort: "steady", outcome: "A platform on rails carries you above the whole floor from end to end." },
            { label: "Listen to the phonograph", effort: "wait", outcome: "You queue for the ear-tubes at Mr Edison's stand. A voice comes out of a wax cylinder and says good day in English." },
          ] } },
      ],
      tidings: [
        { text: "The fair marks a hundred years since the Revolution, so most of Europe's kings have stayed away.", documented: true },
        { text: "Dozens of writers and artists signed a letter calling the tower a giant black factory chimney.", documented: true },
        { text: "Buffalo Bill's Wild West show is camped outside the city, with Annie Oakley shooting twice a day.", documented: true },
      ],
    },
  },
  {
    keys: ["chicago world's fair", "chicago worlds fair", "world's columbian exposition", "columbian exposition", "white city", "ferris wheel"],
    prompt: "visitor at the Chicago world's fair 1893", season: "summer",
    brief: {
      hook: "Mr Ferris's wheel started turning this week: fifty cents for two turns, 264 feet into the air, in a car the size of a streetcar. You have already paid fifty cents to get through the gate.",
      choices: [
        { label: "Go straight to the wheel", effort: "rush", outcome: "It stands over the Midway like a bicycle wheel for a giant. People in the queue are arguing about whether it is safe.",
          followUp: { within: 60, missed: "The line is two hours long by the time you make up your mind.", choices: [
            { label: "Pay and ride", effort: "steady", effect: "pay", outcome: "The car lifts without a sound. At the top you can see the lake, the white buildings, and the smoke of the city behind them." },
            { label: "Watch from the ground", effort: "wait", outcome: "Thirty-six cars go round, sixty people in each, and nobody falls out." },
          ] } },
        { label: "See the Court of Honor first", effort: "steady", outcome: "White palaces stand round a long basin of water. They are plaster over timber, built to last one summer.",
          followUp: { within: 90, missed: "The lamps come on while you are indoors, and you miss the moment.", choices: [
            { label: "Stay for the lights", effort: "wait", outcome: "At dusk every cornice is outlined in electric lamps at once. The crowd makes a noise you have not heard a crowd make." },
            { label: "Go into the Electricity Building", effort: "steady", outcome: "There is a kitchen that cooks without fire and a tower of coloured lamps that changes as you watch." },
          ] } },
      ],
      tidings: [
        { text: "Banks have been failing across the country since May, and people have come to the fair anyway.", documented: true },
        { text: "The fair is lit by alternating current, after Westinghouse underbid Edison's company for the contract.", documented: true },
        { text: "It is a year late: it marks four hundred years since Columbus, who landed in 1492.", documented: true },
      ],
    },
  },
];
