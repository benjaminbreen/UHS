import { random } from "../../core/random";
import { sexOf } from "../../core/brief";
import { stapleOf } from "../agriculture";
import { capabilitiesFor, matchesCharacterScope } from "../characters/resolve";
import { PAST_WORK } from "../geography/character";
import { amountIn } from "../economy/money";
import { pronounWords } from "./common";
import { goodName, sellerOf } from "../economy/products";
import { ruled } from "../history/order";
import type { Actor, HouseholdPurchase } from "../../core/types";
import type { Condition, Effect, PlotContext, PlotTemplate } from "./types";

const BRITAIN = [-8, 49.5, 2, 59] as const;
const MESOPOTAMIA = [38, 29, 50, 38] as const;
const LEVANT = [33.5, 29, 38.5, 37] as const;
const AEGEAN = [19.5, 34.8, 28.5, 41.5] as const;
const ITALY = [6.5, 36.5, 18.6, 47] as const;
const CHINA = [100, 20, 125, 42] as const;
/** Astronomical year for a BCE date. */
const B = (year: number) => 1 - year;

function purchaseOf(c: PlotContext): HouseholdPurchase | undefined {
  const h = c.household;
  if (!h) return;
  const eligible = (b: HouseholdPurchase) => {
    const supplier = c.households.find((s) => s.id === b.from);
    return supplier && supplier.id !== h.id &&
      (supplier.fortune ?? 0) > (h.fortune ?? 0) + 0.2 &&
      sellerOf(b, c.households, c.actors);
  };
  if (h.credit) return h.credit.from !== h.id && sellerOf(h.credit, c.households, c.actors) ? h.credit : undefined;
  if (!h.owes && (h.fortune ?? 1) >= 0.4) return;
  return (h.buys ?? []).filter((b) => (!h.owes || b.from === h.owes) && eligible(b))
    .sort((a, b) => (["bread", "grain", "milk", "oil"].includes(b.good) ? 3 : b.good === "drink" ? 0 : 1) -
      (["bread", "grain", "milk", "oil"].includes(a.good) ? 3 : a.good === "drink" ? 0 : 1) ||
      random(c.seed, h.id, "debt-purchase", a.good, a.from) - random(c.seed, h.id, "debt-purchase", b.good, b.from))[0];
}

function creditorOf(c: PlotContext): Actor | undefined {
  if (c.setting?.economyRevision) {
    const buy = purchaseOf(c);
    return buy && sellerOf(buy, c.households, c.actors);
  }
  const h = c.household;
  if (!h) return;
  const byId = new Map(c.households.map((o) => [o.id, o]));
  const from = h.owes
    ? byId.get(h.owes)
    : (h.fortune ?? 1) < 0.4
      ? (h.buys ?? [])
          .map((b) => byId.get(b.from))
          .filter((o) => o && (o.fortune ?? 0) > (h.fortune ?? 0) + 0.2)
          .sort((a, b) => (b!.fortune ?? 0) - (a!.fortune ?? 0))[0]
      : undefined;
  return from && c.actors
    .filter((a) => a.kind === "human" && !a.dead && from.members.includes(a.id) && (a.age ?? 30) >= 18)
    .sort((a, b) => (b.age ?? 30) - (a.age ?? 30))[0];
}

const plea: Effect = {
  type: "choose", line: "plea", focus: "creditor",
  choices: [{ id: "part" }, { id: "labour" }, { id: "surety", check: { stat: "extraversion", skill: "speech", odds: 0.45 } }],
};

export const debt: PlotTemplate = {
  id: "debt",
  shape: "claim",
  // Slate, chalk and a joiner's frame: the tally of a debt as it was kept on a wall.
  look: {
    emblem: "slate",
    palette: { ink: "#141a1c", fill: "#1f2a29", edge: "#5a3d26", light: "#e9e5d6", accent: "#b8483a" },
  },
  // Where nobody rules, help without a recorded debt is a gift to return; see gift.ts.
  weight: (c) => (!creditorOf(c) ? 0 : c.household?.owes ? 1.2 : !c.setting || ruled(c.setting) ? 0.45 : 0),
  cast: (c) => {
    const creditor = creditorOf(c);
    return creditor && { creditor };
  },
  begin: (c, cast) => {
    const creditor = cast.creditor!;
    const purchase = c.setting?.economyRevision ? purchaseOf(c) : undefined;
    const owed = c.household?.credit?.amount ?? 4 + Math.floor(random(c.seed, "plot", "debt", "owed") * 5);
    const hour = Math.floor(c.clock / 3600) % 24;
    const midnight = Math.floor(c.clock / 86400) * 86400;
    const deadline = hour < 11 ? midnight + 18 * 3600 : midnight + 36 * 3600;
    const buy = purchase ?? c.household?.buys?.find((b) => b.from === creditor.householdId);
    const kinOf = (kind: string) => c.actors.filter((a) =>
      c.player.relations?.some((r) => r.kind === kind && r.other === a.id) && !a.dead);
    const child = kinOf("child").find((a) => (a.age ?? 0) >= 6 && (a.age ?? 0) < 16);
    const partner = kinOf("partner")[0];
    const coined = c.household?.credit
      ? c.household.credit.repayment === "money"
      : !!c.setting && capabilitiesFor(c.setting).has("coinage");
    const childKin = child && (sexOf(child) === "female" ? "daughter" : sexOf(child) === "male" ? "son" : "child");
    // Why the household is in debt at all: the latest hardship, if it is recent.
    const year = c.setting?.year;
    const hard = year === undefined || c.household?.credit?.reason === "household" ? undefined : [...(c.household?.history ?? [])].reverse()
      .find((e) => ["bad-year", "fire", "robbed"].includes(e.kind) && year - e.year <= 2);
    if (purchase && c.household && !c.household.credit) {
      c.household.credit = {
        ...purchase, seller: creditor.id, debtor: c.player.id, amount: owed,
        reason: hard ? "hardship" : "household", repayment: coined ? "money" : "produce",
      };
      c.household.owes = purchase.from;
    }
    const since = !hard || year === undefined ? "For months"
      : hard.kind === "bad-year" ? year >= 1900 ? `Since money got tight ${year - hard.year === 0 ? "this" : "last"} year`
        : `Since ${year - hard.year === 0 ? "this" : "last"} year's bad harvest`
      : hard.kind === "fire" ? "Since the fire" : "Since the robbery";
    return {
      deadline,
      owed,
      words: {
        creditor: creditor.name,
        creditorRole: creditor.role.toLowerCase(),
        amount: c.setting ? amountIn(c.setting, owed, coined) : "a good deal",
        // "Grain" is the economy's word for whatever the fields grow; say which.
        good: buy ? (buy.good === "grain" && !buy.product && c.setting && stapleOf(c.setting)) || goodName(buy.good, buy.product) : "food",
        due: hour < 11 ? "by sundown" : "by noon tomorrow",
        pledge: child ? `your ${childKin} ${child.name}` : "you",
        since,
        ...pronounWords(creditor),
        owing: coined ? "the money back" : "it made good",
        ...(child && { child: child.name, childKin }),
        ...(partner && {
          partner: partner.name,
          partnerKin: sexOf(partner) === "female" ? "wife" : sexOf(partner) === "male" ? "husband" : "partner",
        }),
      },
      refs: {
        creditor: creditor.id,
        ...(child && { child: child.id }),
        ...(partner && { partner: partner.id }),
      },
    };
  },
  opening: [{ type: "approach", role: "creditor", line: "dun" }],
  developments: [
    {
      id: "plea",
      when: { type: "all", of: [{ type: "talked", role: "creditor" }, { type: "not", of: { type: "fired", id: "plea-late" } }, { type: "not", of: { type: "settled" } }] },
      then: [plea],
    },
    {
      id: "plea-late",
      when: { type: "all", of: [{ type: "since", hours: 1.5 }, { type: "not", of: { type: "fired", id: "plea" } }, { type: "not", of: { type: "settled" } }] },
      then: [plea],
    },
    { id: "part-paid", when: { type: "fired", id: "part" }, then: [{ type: "seize", role: "creditor" }] },
    { id: "terms", when: { type: "fired", id: "labour" }, then: [{ type: "extend", hours: 12 }] },
    {
      id: "remind",
      when: { type: "all", of: [{ type: "due", hours: -3 }, { type: "not", of: { type: "settled" } }] },
      then: [{ type: "approach", role: "creditor", line: "remind" }],
    },
    {
      id: "seize",
      when: { type: "all", of: [{ type: "due" }, { type: "not", of: { type: "settled" } }] },
      then: [
        { type: "seize", role: "creditor" },
        { type: "regard", role: "creditor", delta: -2 },
        { type: "approach", role: "creditor", line: "seize" },
        { type: "extend", hours: 6 },
      ],
    },
    {
      id: "final",
      when: {
        type: "all",
        of: [{ type: "fired", id: "seize" }, { type: "due" }, { type: "not", of: { type: "settled" } }],
      },
      then: [
        { type: "walk-off", role: "creditor", to: "authority" },
        { type: "card", line: "denounced", focus: "creditor" },
        { type: "gather", at: "authority", when: "morning", label: "hearing", scene: "hearing", aim: "aim-hearing" },
      ],
    },
    {
      id: "verdict",
      when: { type: "all", of: [{ type: "came" }, { type: "not", of: { type: "settled" } }] },
      then: [{ type: "seize", role: "creditor" }],
    },
    {
      id: "default",
      when: { type: "all", of: [{ type: "gathered" }, { type: "not", of: { type: "came" } }, { type: "not", of: { type: "settled" } }] },
      then: [{ type: "seize", role: "creditor" }, { type: "regard", role: "official", delta: -2 }],
    },
  ],
  endings: [
    { id: "fled", when: { type: "gone", role: "creditor" } },
    { id: "judged", when: { type: "fired", id: "verdict" } },
    { id: "absent", when: { type: "fired", id: "default" } },
    { id: "paid", when: { type: "all", of: [{ type: "settled" }, { type: "not", of: { type: "seized" } }] } },
    { id: "paid", when: { type: "all", of: [{ type: "settled" }, { type: "fired", id: "part-paid" }] } },
    { id: "seized", when: { type: "settled" } },
    { id: "respite", when: { type: "fired", id: "part-paid" } },
    { id: "worked", when: { type: "all", of: [{ type: "fired", id: "labour" }, { type: "brought", role: "creditor" }] } },
    { id: "surety", when: { type: "all", of: [{ type: "fired", id: "surety" }, { type: "not", of: { type: "fired", id: "surety:failed" } }] } },
  ],
  // `intro` opens the plot's paragraph; then `pledge` where a child can be
  // taken for the debt, else `threat`; then `partner` when there is no pledge.
  wording: [
    {
      // Old Babylonian loans of barley and silver; Hammurabi §117 caps debt service of a wife or child at three years.
      scope: { years: [-2400, -500], bounds: MESOPOTAMIA },
      title: "The Debt",
      lines: {
        aim: "Repay {creditor} the loan of {good}, with its interest, {due}.",
        intro: "{since}, your household has had {good} from {creditor} the {creditorRole}, on credit and at interest. {He} {wants} it repaid {due}.",
        pledge: "If you can't pay, {he} can take your {childKin} {child} into {his} house to work off the debt, for up to three years.",
        threat: "If you can't pay, {he} will go to the elders at the gate with the tablet.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much the interest has come to.",
        "kin-partner": "{creditor} came to the door about the loan. How much is owed now, with the interest?",
        "cast-creditor": "Lent you the {good} at interest, and holds the tablet that records it.",
        dun: "You owe me {amount} for the {good}, with its interest. Pay it {due}, or {pledge} will work it off in my house.",
        remind: "It's getting late. There were witnesses to the loan, and I haven't forgotten it.",
        seize: "I've taken what I could find in your store toward the loan. You still owe the rest, and I still have the tablet.",
        paid: "The debt to {creditor} is paid, and the tablet recording it is broken. Your household owes nothing.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone to the elders at the gate. Under the law, {pledge} can be taken into that house to work off the debt for up to three years.",
        fled: "You've left {creditor} and the loan behind, but the tablet with your name on it is still in that house.",
        surety: "A neighbour agrees to stand guarantor, and a new tablet is written in front of witnesses. {creditor} will wait until the harvest; if you don't pay then, your guarantor must.",
      },
    },
    {
      // Nehemiah 5:1–5: families pledging sons and daughters for grain in a dearth.
      scope: { years: [B(1000), 136], bounds: LEVANT },
      title: "The Debt",
      lines: {
        aim: "Repay {creditor} for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}. {He} {wants} it repaid {due}.",
        pledge: "If you can't pay, {he} can take your {childKin} {child} to work in {his} house until the debt is cleared.",
        threat: "If you can't pay, {he} will take the matter to the elders at the gate.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much is owed.",
        "kin-partner": "{creditor} was at the door about the {good}. How much do we owe now?",
        "cast-creditor": "Lent you the {good} when the harvest failed.",
        dun: "You owe me {amount} for the {good}. Pay it {due}, or {pledge} will work it off in my house.",
        remind: "It's getting late. Don't make me go to the elders.",
        seize: "I've taken what I could find in your store toward the debt. You still owe the rest.",
        paid: "The debt to {creditor} is paid, and your household owes nobody.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone to the elders at the gate. By custom, {pledge} can be taken into that house to work off the debt.",
        fled: "You've left {creditor} and the debt behind, and with them your place in the community.",
      },
    },
    {
      // Solon's cancellation of 594 BCE ended debt slavery in Athens; creditors sued instead.
      scope: { years: [B(594), B(30)], bounds: AEGEAN },
      title: "The Debt",
      lines: {
        aim: "Pay {creditor} what you owe for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}. {He} {wants} {owing} {due}.",
        threat: "If you can't pay, {he} will sue you in front of the magistrates.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much it has come to.",
        "kin-partner": "{creditor} came by asking for you. What do we owe for the {good}?",
        "cast-creditor": "Sold you the {good} on credit, and wants to be paid.",
        dun: "You owe me {amount} for the {good}. I want it {due}, or we go before the magistrates.",
        remind: "It's getting late. I haven't forgotten.",
        seize: "I've taken goods from your store toward the debt. You still owe the rest.",
        paid: "The debt to {creditor} is paid, and everyone in the market knows it.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has brought suit against you. The court can take what you owe from your house, and the whole town will hear about it.",
        fled: "You have left {creditor} and the debt behind. It won't be easy to come home.",
      },
    },
    {
      // The lex Poetelia of 326 BCE abolished nexum; a creditor went to the praetor instead.
      scope: { years: [B(326), 285], bounds: ITALY },
      title: "The Debt",
      lines: {
        aim: "Pay {creditor} what you owe for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}. {He} {wants} {owing} {due}.",
        threat: "If you can't pay, {he} will take you to the praetor, and the law is on {his} side.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much it has come to.",
        "kin-partner": "{creditor} was here asking for you. What do we owe?",
        "cast-creditor": "Sold you the {good} on credit, and keeps the account.",
        dun: "You owe me {amount} for the {good}. Pay it {due}, or we go before the praetor.",
        remind: "I said {due}, and I've written it down.",
        seize: "I've taken what I could from your store toward the debt. You still owe the rest.",
        paid: "The debt to {creditor} is paid, and the account is closed.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone to the praetor. The court can sell what you own to pay what you owe.",
        fled: "You've left {creditor} and the debt behind, but it's still written in {his} accounts.",
      },
    },
    {
      // Loans were written contracts; in hard years children were pawned or sold into service against them.
      scope: { years: [B(221), 1912], bounds: CHINA },
      title: "The Debt",
      lines: {
        aim: "Repay {creditor} for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}, against a written contract. {He} {wants} it repaid {due}.",
        pledge: "If you can't pay, {he} has said {he} will take your {childKin} {child} into service against it.",
        threat: "If you can't pay, {he} will take the contract to the magistrate.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much is owed.",
        "kin-partner": "{creditor} came asking about you. How much do we owe for the {good}?",
        "cast-creditor": "Lent you the {good} against a written contract, and holds it.",
        dun: "You owe me {amount} for the {good}. It is written in the contract, and I want it {due}.",
        remind: "It's getting late. I still have the contract.",
        seize: "I've taken goods from your store toward the debt. You still owe the rest.",
        paid: "The debt to {creditor} is paid, and the contract is burned.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone to the magistrate with the contract. The magistrate's men will come to collect.",
        fled: "You've left {creditor} and the debt behind, but your name is still on the contract.",
        surety: "A neighbour signs the contract as your guarantor. {creditor} will wait until after the harvest; if you don't pay then, your guarantor must.",
      },
    },
    {
      scope: { years: [1066, 1500], bounds: BRITAIN },
      title: "The Debt",
      lines: {
        aim: "Settle what you owe {creditor} for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}. {He} {wants} {owing} {due}.",
        threat: "If you can't pay, {he} will take you to the manor court.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much it has come to.",
        "kin-partner": "{creditor} was asking about you. What do we owe for the {good}?",
        "cast-creditor": "Sold you the {good} on credit, and will take you to the manor court if necessary.",
        dun: "You owe me {amount} for the {good}. I want it {due}, or I'll take you to the manor court.",
        remind: "I haven't forgotten. I want it {due}.",
        seize: "I've taken goods from your store toward what you owe. Pay the rest, or I'll see you at the manor court.",
        paid: "The debt to {creditor} is paid. It won't go to court.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has taken the debt to the manor court. You'll be made to pay, and fined on top of it.",
        fled: "You have left {creditor} and the debt behind, and with it your place on the manor.",
      },
    },
    {
      scope: { years: [1650, 1840], bounds: BRITAIN },
      title: "The Debt",
      lines: {
        aim: "Settle what you owe {creditor} for the {good}, {due}.",
        intro: "{since}, your household has run up a slate for {good} with {creditor} the {creditorRole}. {He} {wants} it settled {due}.",
        threat: "If you can't pay, {he} will send for a bailiff, and debtors go to prison.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much is on the slate.",
        "kin-partner": "{creditor} came by asking for you. How much is on that slate?",
        "cast-creditor": "Has your name on the slate for the {good}.",
        dun: "You owe me {amount} for the {good}, and I'll have it {due}. I don't want any more promises.",
        remind: "Still nothing? I said {due}, and I meant it.",
        seize: "I've taken goods from your store toward the debt. Pay the rest, or next time I'll bring a bailiff.",
        paid: "The debt to {creditor} is paid and the slate wiped clean. You can walk past the shop again.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone for a bailiff. Debtors can be held in the Fleet or the Marshalsea prisons until they pay.",
        fled: "You have left {creditor} and the slate behind. In a city this size, you can disappear for a while.",
      },
    },
    {
      // Corner-shop credit written in a book behind the counter: fiado in Latin America, khata at an Indian kirana, "on tick" in Britain.
      scope: { years: [1945, 2100] },
      title: "The Tab",
      lines: {
        aim: "Settle your tab with {creditor} for the {good}, {due}.",
        intro: "{since}, your household has been buying {good} on credit from {creditor}, who writes it in a notebook behind the counter. {He} {wants} the tab paid {due}.",
        threat: "If you don't pay, {he} will stop serving you, and take you to court if {he} has to.",
        partner: "Your {partnerKin} {partner} doesn't know how big the tab has got.",
        "kin-partner": "{creditor} was asking for you. How much is in that notebook?",
        "cast-creditor": "Keeps your household's tab for the {good} in a notebook behind the counter.",
        dun: "Your tab for the {good} has come to {amount}. I need it paid {due}. I can't carry it any longer.",
        "dun.reluctant": "I hate to ask, but your tab for the {good} is up to {amount}. I need it {due}. My suppliers want paying too.",
        "dun.bully": "Your tab's at {amount}, and I'm done waiting. Pay it {due}, or don't bother coming in again.",
        "dun.gossip": "Your tab's at {amount} for the {good}, and people have noticed your name's been in my book a long time. Pay it {due} and I'll cross it out.",
        "dun.stickler": "Your tab is {amount} for the {good}. It's all written down. I want it {due}, and after that I go to court.",
        "dun.unsure": "I'm sorry, I have to ask about your tab. It's {amount} for the {good}. Can you pay it {due}?",
        "dun.talker": "There you are. I've been meaning to say: the tab for the {good} is up to {amount}, and it's been a while. I need it {due}, all right?",
        remind: "I haven't forgotten the tab. {due}, I said.",
        seize: "I came round and took the radio and the iron toward the tab. You'll get them back when you pay the rest. Otherwise it goes to court.",
        paid: "The tab is paid, and {creditor} tears the page out of the notebook.",
        seized: "{creditor} has kept what {he} took from your home against the tab. It's settled, but the household will go without.",
        denounced: "{creditor} has taken the tab to court. There will be a hearing.",
        fled: "You've started shopping three streets away. The tab is still in {creditor}'s notebook, and everyone on the street knows it.",
        hearing: "At the hearing",
        "aim-hearing": "Answer {creditor}'s claim in court {meet}, or pay the tab before then.",
        judged: "{creditor} shows the court the notebook, and you don't deny it. You're ordered to pay, and the bailiffs can take goods if you don't.",
        plea: "{creditor} wants {amount} {due}, and you don't have it all. What do you offer?",
        "part:label": "Pay what you have and ask for time",
        "labour:label": "Offer to work in the shop to pay it off",
        "labour:then": "{creditor} agrees to take a day's work against the tab. Do your own work first, then come back to {him}.",
        "surety:label": "Get someone to guarantee it",
        "surety:failed": "You ask around, but nobody will put their name to your tab.",
        respite: "{creditor} takes what you have and gives you until payday for the rest. The tab isn't cleared, but you have time.",
        worked: "You spend the evening stacking shelves and unloading crates for {creditor}, and {he} takes it off the tab. {He} gives you another month for the rest.",
        surety: "A neighbour agrees to guarantee the tab. {creditor} gives you another month, and if you don't pay by then, your neighbour will.",
        absent: "You didn't come to the hearing, so it was decided without you. The bailiffs will come for what's still owed.",
      },
    },
    {
      title: "The Debt",
      lines: {
        aim: "Settle what you owe {creditor} for the {good}, {due}.",
        intro: "{since}, your household has had {good} on credit from {creditor} the {creditorRole}. {He} {wants} {owing} {due}.",
        threat: "If you can't pay, {he} will take it to {authority}, and everyone will know.",
        partner: "Your {partnerKin} {partner} doesn't know yet how much it has come to.",
        "kin-partner": "{creditor} came asking for you. How much do we owe?",
        "cast-creditor": "Let you have the {good} on credit, and wants {owing}.",
        dun: "You owe me {amount} for the {good}. I want it {due}.",
        "dun.reluctant": "I'm sorry to bring this up, but you still owe me {amount} for the {good}. I need it {due}. I wouldn't ask if I could wait.",
        "dun.bully": "You owe me {amount} for the {good}, and I'm done waiting. Pay me {due}, or I'll come and take it out of your store.",
        "dun.gossip": "You still owe me {amount} for the {good}, and people have started asking me about it. Pay me {due} and I'll tell them it's settled.",
        "dun.stickler": "You owe me {amount} for the {good}. That was the agreement. It's due {due}, and after that I take it to {authority}.",
        "dun.unsure": "I need to ask about the {good}. You owe me {amount} for it. Can you pay me {due}? I can't let it go any longer.",
        "dun.talker": "There you are. I've been meaning to come by about the {good}. It's {amount} you owe me, and it's been a while now. I need it {due}, all right?",
        remind: "I haven't forgotten. I want it {due}.",
        seize: "I have taken what I could find in your store. Pay me the rest, or I'll go to {authority}.",
        paid: "The debt to {creditor} is paid. Your household owes nothing now.",
        seized: "{creditor} has taken what you owed from your store. The debt is settled, but the household will go short.",
        denounced: "{creditor} has gone to {authority} about the debt. You still owe it, and now everyone knows.",
        fled: "You've left {creditor} behind, but the debt and your bad name stay there.",
        hearing: "At the hearing before {authority}",
        "aim-hearing": "Answer {creditor} before {authority} {meet}, or pay what's still owed before then.",
        judged: "{creditor} puts the debt before {authority}, and you don't deny it. What's still owed is to be taken from your house.",
        plea: "{creditor} wants {amount} {due}, and you don't have it all. What do you offer?",
        "part:label": "Pay what's in the store, ask for time",
        "labour:label": "Offer to work it off",
        "labour:then": "{creditor} agrees to take a day's work against the debt. Do the work, then come back to {him}.",
        "surety:label": "Find someone to stand surety",
        "surety:failed": "You go from door to door, but nobody will put their name to your debt.",
        respite: "{creditor} takes what's in your store and gives you until the next market day for the rest. The debt isn't cleared, but you have time.",
        worked: "You put in a hard day's work for {creditor}, and {he} counts it against the debt. {He} gives you another month for the rest.",
        surety: "A neighbour agrees to stand surety for you. {creditor} gives you another month, and if you don't pay by then, your neighbour will.",
        absent: "You didn't come to answer for the debt, so it was decided without you. What's still owed is to be taken from your house, and everyone heard you stayed away.",
      },
    },
  ],
};

const fired = (id: string): Condition => ({ type: "fired", id });
const not = (id: string): Condition => ({ type: "not", of: fired(id) });
const all = (...of: Condition[]): Condition => ({ type: "all", of });
const speaking = (role: "creditor" | "friend"): Condition => ({ type: "speaking", role });
const offer: Condition = all(not("closed"), not("credit"), not("cash"), not("pass"));
const other = { id: "other", requires: "friend" } as const;
const pass = { id: "pass" };

export const washdayDebt: PlotTemplate = {
  ...debt,
  cast: (c) => {
    const { player, setting, household } = c, credit = household?.credit;
    if (!setting || !matchesCharacterScope({ places: ["city-richmond"], years: [1853, 1854] }, setting) ||
      ((c.clock % 86400) + 86400) % 86400 >= 10 * 3600 ||
      player.origin?.livelihood !== "washerwoman" || player.origin.standing !== "free" || (player.age ?? 0) < 18 ||
      ((player.age ?? 0) >= PAST_WORK && !setting.brief?.figure) ||
      !["african-diaspora", "us-anglo"].includes(player.origin.community) ||
      !credit || credit.repayment !== "money" || credit.debtor !== player.id || credit.amount < 1) return;
    const creditor = sellerOf(credit, c.households, c.actors);
    if (!creditor || creditor.id !== credit.seller || creditor.origin?.standing !== "free" ||
      creditor.householdId === household.id || (creditor.age ?? 0) < 18) return;
    const friend = c.actors.find(a => a.kind === "human" && !a.dead && a.origin?.standing === "free" &&
      (a.age ?? 0) >= 18 && a.trust > 0 && (a.inventory.coin ?? 0) >= 1 && a.householdId &&
      a.householdId !== household.id && a.householdId !== creditor.householdId &&
      player.relations?.some(r => r.other === a.id && r.kind === "friend"));
    return friend ? { creditor, friend } : { creditor };
  },
  begin: (c, cast) => {
    const start = debt.begin(c, cast), friend = cast.friend;
    const registered = c.player.origin?.community === "african-diaspora";
    return {
      ...start,
      words: {
        ...start.words,
        dueNow: String(start.owed),
        customer: start.words.creditor,
        friend: friend?.name ?? "",
        linen: friend?.origin?.livelihood === "innkeeper" ? "My guests need sheets tonight." : "I've got one clean shirt left.",
        load: cast.creditor?.origin?.livelihood === "baker" ? "aprons" : "shirts",
        proof: registered ? "Your sealed copy of the register is at home. Virginia requires free Black residents like you to register every five years." : "",
        trust: registered ? "I know you have your papers. You don't need to fetch them for me. " : "",
      },
      refs: { ...start.refs, ...(friend && { friend: friend.id }) },
    };
  },
  opening: [],
  journal: { opens: "washday", missed: "unpaid", notes: [
    { after: "washday", line: "intro", label: "The bill", roles: ["creditor"] },
    { after: "registered", line: "risk", label: "The law" },
    { after: "other", line: "alternative", label: "Cash", roles: ["friend"] },
  ] },
  developments: [
    { id: "check", when: all(offer, fired("registered"), speaking("creditor")),
      then: [{ type: "choose", line: "check", from: "creditor", at: "creditor", choices: [{ id: "fetch" }, other, pass] }] },
    { id: "home", when: all(offer, fired("fetch"), { type: "at", scene: "doorstep" }),
      then: [{ type: "choose", line: "home", at: "doorstep", choices: [{ id: "copy" }, pass] }] },
    { id: "order", when: all(offer, not("other"), { type: "any", of: [not("registered"), fired("copy")] }, speaking("creditor")),
      then: [{ type: "choose", line: "order", from: "creditor", at: "creditor", choices: [{ id: "credit" }, other, pass] }] },
    { id: "sheets", when: all(offer, fired("other"), speaking("friend")),
      then: [{ type: "choose", line: "sheets", from: "friend", at: "friend", choices: [{ id: "cash" }, pass] }] },
    { id: "credit-ready", when: all(fired("credit"), fired("worked"), speaking("creditor")),
      then: [{ type: "choose", line: "credit-ready", from: "creditor", at: "creditor", choices: [{ id: "deliver" }] }] },
    { id: "cash-ready", when: all(fired("cash"), fired("worked"), speaking("friend")),
      then: [{ type: "choose", line: "cash-ready", from: "friend", at: "friend", choices: [{ id: "deliver" }] }] },
    { id: "missed-credit", when: all(fired("credit"), not("deliver"), { type: "due" }),
      then: [{ type: "regard", role: "creditor", delta: -1 }] },
    { id: "missed-cash", when: all(fired("cash"), not("deliver"), { type: "due" }),
      then: [{ type: "regard", role: "friend", delta: -1 }] },
  ],
  endings: [
    { id: "missed", when: { type: "any", of: [fired("missed-credit"), fired("missed-cash")] } },
    { id: "paid", when: all({ type: "settled" }, { type: "any", of: [not("cash"), fired("deliver")] }), quiet: true },
    { id: "away", when: { type: "any", of: [
      all({ type: "gone", role: "creditor" }, { type: "any", of: [not("cash"), fired("deliver")] }),
      all(fired("other"), not("deliver"), not("pass"), not("closed"), { type: "gone", role: "friend" }),
    ] } },
    { id: "unpaid", when: { type: "due" }, quiet: true },
  ],
  wording: [{ title: "A basket against the bill", lines: {
    intro: "You owe {creditor}, the {creditorRole}, {amount} for {good}. You've been invited in to discuss washing a basket of clothes for a dollar off the bill.",
    threat: "{proof}",
    aim: "{creditor} invited you in. Talk before you start work. Bring the washing back before 6 pm.",
    balance: "Pay {creditor} what you can before 6 pm. The unpaid balance carries over.",
    return: "Take the clean washing to {customer} and confirm delivery before 6 pm.",
    risk: "Virginia Code, ch. 107, §§10–14: without the copy, a justice could jail you. Unpaid jail fees could mean being hired out against your will. Asking to see it is the customer's choice.",
    alternative: "{friend} has washing too. A cash job won't pay the bill unless you take the money to {creditor}.",
    check: "I can take a dollar off for the {load}. But I want to see the clerk's seal first. If I hire you and you haven't got your register, that could cost me five dollars.",
    "fetch:label": "Go home for my copy",
    "fetch:then": "The copy is at your front door. Bring it back before you start the washing.",
    "other:label": "Turn down this load. Ask {friend} instead",
    "other:then": "You leave the basket. Talk to {friend} before you start work.",
    "pass:label": "No washing for hire today",
    "pass:then": "The day is yours. You still owe for the {good}.",
    home: "The paper is folded inside a dry cloth by your door. The court seal is still clear.",
    "copy:label": "Take the registration copy",
    "copy:then": "You tuck it away from the wet clothes. Take it back to {creditor}.",
    order: "I need the {load} back before six. I'll cross a dollar off what you owe. No cash. Will you do it?",
    "credit:label": "Take the basket for a dollar off",
    "credit:then": "Use Washing day in Today, then bring the {load} back to {creditor} before 6 pm.",
    sheets: "{trust}{linen} I'll give you a dollar in cash if you bring the washing back before six.",
    "cash:label": "Take the basket for a dollar in cash",
    "cash:then": "Use Washing day in Today, then take the clean linen to {friend} before 6 pm.",
    "credit-ready": "Let me see that stain. Yes, it's out. Shall I put it against your bill?",
    "cash-ready": "You got it dry! I was beginning to think I'd have to hang it up in here. Is that the whole basket?",
    "deliver:label": "Hand over the clean washing",
    credited: "That's a dollar off for the washing. {balance}",
    wages: "Here's your dollar. Thank you for getting it back in time.",
    short: "I don't have the dollar I promised you. I'm sorry. I can't pay you today.",
    missed: "Six o'clock passed without the washing. {customer} counted on you. You earned nothing on the basket.",
    paid: "The bill for {good} is paid.",
    away: "The customer is no longer here. No further exchange took place.",
    unpaid: "At six, you still owe {creditor} ${dueNow} for {good}.",
  } }],
};
