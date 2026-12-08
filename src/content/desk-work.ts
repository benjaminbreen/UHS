/** The work a desk job does at its machine (a computer, a typewriter, a
 * telegraph key, a switchboard, a type case), as short rounds the player
 * answers: find the line that is wrong, choose what to do, or type a line.
 * `ui/devices/ComputerPanel.tsx` plays them; the engine's `deskwork` command
 * turns the score into the day's step. */

import { random } from "../core/random";
import type { ComputerSite } from "./computers";

export type DeskTask = "typing" | "ledger" | "records" | "debug" | "triage" | "calls" | "batch" | "plans"
  | "morse" | "exchange" | "setting" | "sheet" | "tickets" | "moderate" | "proof" | "punch" | "weave";

/** What each desk job mostly does. A job not listed sorts the inbox. */
const TASK_OF: Record<string, DeskTask> = {
  typist: "typing", secretary: "typing", stenographer: "typing", "office-assistant": "typing", "office-lady": "typing", paralegal: "typing",
  clerk: "ledger", "bank-clerk": "ledger", accountant: "ledger", bookkeeper: "ledger", "payroll-clerk": "ledger", "financial-analyst": "ledger", "data-analyst": "ledger", "bank-manager": "ledger",
  "data-entry-clerk": "records",
  programmer: "debug", "software-developer": "debug", "systems-administrator": "debug", "it-support": "debug", "web-designer": "debug",
  telemarketer: "calls", "insurance-agent": "calls", "customer-service-agent": "calls", receptionist: "calls",
  "computer-operator": "batch",
  draughtsman: "plans", "commercial-artist": "plans", "cad-technician": "plans",
  telegraphist: "morse", "telephone-operator": "exchange", printer: "setting", "power-loom-weaver": "weave", "mill-worker": "weave",
  "data-scientist": "sheet", "site-reliability-engineer": "debug",
  "content-moderator": "moderate", "social-media-manager": "moderate",
  "sub-editor": "proof", "technical-writer": "proof", translator: "proof", "desktop-publisher": "proof",
};
/** Analysts moved from the ledger to the spreadsheet; the help desk got its queue with the office network. */
export const deskTaskFor = (job: string, year = 0): DeskTask =>
  job === "data-entry-clerk" && year < 1980 ? "punch" : year >= 1980 && (job === "financial-analyst" || job === "data-analyst") ? "sheet" : year >= 1990 && job === "it-support" ? "tickets" : TASK_OF[job] ?? "triage";

/** Before terminals reached every desk, only the people who ran the machine sat at it. */
export const usesComputer = (job: string, year: number) =>
  year >= 1980 || (year >= 1955 && ["computer-operator", "programmer"].includes(job));

/** The machine a job's desk work is done at in a year. `office` stands for whatever computer the room has. */
export function deskMachine(job: string, year: number): ComputerSite | undefined {
  if (job === "printer") return year >= 1800 ? "press" : undefined;
  if (job === "telegraphist") return "telegraph";
  if (job === "telephone-operator") return "switchboard";
  if (job === "power-loom-weaver" || job === "mill-worker") return "loom";
  if (job === "data-entry-clerk" && year < 1980) return "keypunch";
  if (usesComputer(job, year)) return "office";
  if (year < 1700) return undefined;
  return year < 1900 || TASK_OF[job] === "ledger" ? "adding" : "typewriter";
}

export const DESK_TASK_NAMES: Record<DeskTask, { title: string; brief: string }> = {
  typing: { title: "Type the letters", brief: "Copy each line exactly as it is written." },
  ledger: { title: "Check the figures", brief: "One line in each sheet does not add up. Find it." },
  records: { title: "Key the records", brief: "One keyed record does not match its form. Find it." },
  debug: { title: "Find the fault", brief: "One line in each listing is wrong. Find it." },
  triage: { title: "Clear the inbox", brief: "Decide what to do with each message." },
  calls: { title: "Take the calls", brief: "Choose the best thing to say to each caller." },
  batch: { title: "Run the machine", brief: "Decide what the machine room does next." },
  plans: { title: "Check the drawings", brief: "One dimension in each schedule does not add up. Find it." },
  morse: { title: "Send the wires", brief: "Send each word down the line, letter by letter." },
  exchange: { title: "Work the board", brief: "A lamp shows who is calling. Put each caller through to the right line." },
  setting: { title: "Set the type", brief: "Set each line letter by letter. It reads backwards in the stick and prints the right way round." },
  sheet: { title: "Build the sheet", brief: "Choose the formula that gives the figure asked for." },
  tickets: { title: "Clear the help desk", brief: "Choose the first thing to try for each fault." },
  moderate: { title: "Review the posts", brief: "Decide what happens to each post that was reported." },
  proof: { title: "Read the proofs", brief: "One line in each proof has a mistake. Find it." },
  punch: { title: "Punch the cards", brief: "Key each record on to a card exactly as it is written on the form." },
  weave: { title: "Weave the pattern", brief: "For each row of the design, lift the dark threads and leave the light ones, then throw the shuttle." },
};

export type DeskRound = {
  heading: string;
  lines: string[];
  /** `line`: pick one of `lines`. `choice`: pick one of `choices`. `type`: type `answer`. */
  pick: "line" | "choice" | "type";
  choices?: string[];
  answer: number | string;
  /** Said once the round is answered. */
  why: string;
  /** On the switchboard: the jack whose lamp is lit. */
  lamp?: number;
};
/** The writing a place's office machines were built for. */
export type DeskScript = "cyrillic" | "ja" | "hant" | "hans";
export type DeskWorld = { seed: string; day: number; year: number; place: string; user: string; people: readonly string[]; news?: readonly string[]; script?: DeskScript };

type Roll = (...keys: (string | number)[]) => number;
const pickOf = <T>(roll: Roll, list: readonly T[], ...keys: (string | number)[]) => list[Math.floor(roll(...keys) * list.length)];
const money = (n: number) => n.toFixed(2).padStart(9);

const COSTS = ["Stationery", "Freight", "Rent", "Wages", "Telephone", "Postage", "Insurance", "Travel", "Repairs", "Electricity", "Cleaning", "Printing"];
function ledger(roll: Roll, n: number): DeskRound {
  const rows = Array.from({ length: 5 }, (_, i) => {
    const qty = 2 + Math.floor(roll("q", n, i) * 18), price = Math.round((1 + roll("p", n, i) * 40) * 4) / 4;
    return { name: COSTS[Math.floor(roll("c", n) * 12 + i * 5) % 12], qty, price, total: qty * price };
  });
  const bad = Math.floor(roll("bad", n) * 5), slip = pickOf(roll, [10, -10, 1, -1, 100, 9], "slip", n);
  rows[bad].total += slip;
  return {
    heading: "Which line does not add up?",
    lines: rows.map((r) => `${r.name.padEnd(12)}${String(r.qty).padStart(3)} @${money(r.price)} =${money(r.total)}`),
    pick: "line", answer: bad,
    why: `${rows[bad].name}: ${rows[bad].qty} at ${rows[bad].price.toFixed(2)} is ${(rows[bad].qty * rows[bad].price).toFixed(2)}.`,
  };
}

const PARTS = ["North wall", "Stair", "Bay", "Corridor", "Plinth", "Opening", "Pier", "Landing", "Margin", "Column", "Gutter", "Title block"];
function plans(roll: Roll, n: number, year: number): DeskRound {
  const unit = year < 1975 ? "ft" : "mm";
  const rows = Array.from({ length: 5 }, (_, i) => {
    const a = 2 + Math.floor(roll("a", n, i) * 30), b = 1 + Math.floor(roll("b", n, i) * 20), c = 1 + Math.floor(roll("c", n, i) * 12);
    return { name: PARTS[Math.floor(roll("part", n) * 12 + i * 5) % 12], a, b, c, total: a + b + c };
  });
  const bad = Math.floor(roll("bad", n) * 5);
  rows[bad].total += pickOf(roll, [1, -1, 2, 10, -2], "slip", n);
  const k = unit === "mm" ? 25 : 1;
  return {
    heading: "Which dimension does not add up?",
    lines: rows.map((r) => `${r.name.padEnd(12)} ${r.a * k} + ${r.b * k} + ${r.c * k} = ${r.total * k} ${unit}`),
    pick: "line", answer: bad,
    why: `${rows[bad].name} should come to ${(rows[bad].a + rows[bad].b + rows[bad].c) * k} ${unit}.`,
  };
}

const GOODS = ["BOXES", "REAMS", "CASES", "DRUMS", "CRATES", "ROLLS"], SURNAMES = ["ADAMS", "BAKER", "COSTA", "DIAZ", "EVANS", "FARAH", "GUPTA", "HAYES", "IVANOV", "JONES", "KHAN", "LOPEZ", "MEYER", "NAKATA", "OKAFOR", "PARK"];
function records(roll: Roll, n: number): DeskRound {
  const rows = Array.from({ length: 5 }, (_, i) => `${4000 + Math.floor(roll("no", n, i) * 5000)} ${pickOf(roll, SURNAMES, "who", n, i).padEnd(7)} ${String(1 + Math.floor(roll("q", n, i) * 98)).padStart(2)} ${pickOf(roll, GOODS, "g", n, i)}`);
  const bad = Math.floor(roll("bad", n) * 5), row = rows[bad];
  // Swap two neighbouring digits or letters, the commonest keying slip.
  const at = [1, 2, 5, 6, 14].find((i) => row[i] !== row[i + 1] && row[i] !== " " && row[i + 1] !== " ") ?? 1;
  const keyed = rows.map((r, i) => (i === bad ? r.slice(0, at) + r[at + 1] + r[at] + r.slice(at + 2) : r));
  return {
    heading: "Form on the left, keyed on the right. Which record is wrong?",
    lines: rows.map((r, i) => `${r}  |  ${keyed[i]}`),
    pick: "line", answer: bad,
    why: `It should read ${row.trim()}.`,
  };
}

/** A listing, and the lines that can be broken: [line, the broken text, why it is wrong]. */
type Listing = { from: number; to: number; name: string; lines: string[]; bugs: [number, string, string][] };
const LISTINGS: Listing[] = [
  { from: 1955, to: 1984, name: "PAYROLL", lines: ["      READ (5,100) HOURS, RATE", "      IF (HOURS .GT. 40.0) GO TO 20", "      PAY = HOURS * RATE", "      GO TO 30", "   20 PAY = 40.0*RATE + (HOURS-40.0)*RATE*1.5", "   30 WRITE (6,200) PAY"],
    bugs: [[1, "      IF (HOURS .LT. 40.0) GO TO 20", "Overtime starts above forty hours, not below."], [4, "   20 PAY = 40.0*RATE + (HOURS-40.0)*RATE", "Overtime is paid at time and a half."], [3, "      GO TO 20", "It jumps into the overtime line instead of past it."]] },
  { from: 1955, to: 1984, name: "STOCK", lines: ["10 LET T = 0", "20 FOR I = 1 TO 12", "30 READ Q", "40 LET T = T + Q", "50 NEXT I", "60 PRINT \"TOTAL\"; T"],
    bugs: [[3, "40 LET T = Q", "The total is replaced each time instead of added to."], [4, "50 NEXT J", "The loop counts with I, not J."], [0, "10 LET T = 1", "A running total starts at nothing."]] },
  { from: 1955, to: 1984, name: "INVOICE", lines: ["     MOVE ZERO TO TOTAL.", "     PERFORM ADD-LINE UNTIL END-OF-FILE.", "     MULTIPLY TOTAL BY TAX-RATE GIVING TAX.", "     ADD TAX TO TOTAL.", "     WRITE INVOICE-LINE.", "     STOP RUN."],
    bugs: [[3, "     SUBTRACT TAX FROM TOTAL.", "Tax is added to the bill, not taken off."], [1, "     PERFORM ADD-LINE UNTIL TOTAL = ZERO.", "It would stop before reading a single line."]] },
  { from: 1985, to: 2001, name: "AVERAGE.C", lines: ["int sum = 0;", "for (i = 0; i < n; i++)", "    sum += marks[i];", "if (n > 0)", "    average = sum / n;", "printf(\"%d\\n\", average);"],
    bugs: [[1, "for (i = 0; i <= n; i++)", "It reads one mark past the end of the list."], [3, "if (n = 0)", "One equals sign sets n to nothing instead of testing it."], [0, "int sum;", "The total is never set to nothing before it is added to."]] },
  { from: 1985, to: 2001, name: "REPORT.PAS", lines: ["total := 0;", "for i := 1 to count do", "  total := total + sales[i];", "if total > target then", "  writeln('Target met')", "else", "  writeln('Short by ', target - total);"],
    bugs: [[3, "if total < target then", "It congratulates the month that fell short."], [1, "for i := 0 to count do", "The list starts at one; nothing is kept at nought."], [6, "  writeln('Short by ', total - target);", "The shortfall is the target less the total."]] },
  { from: 2002, to: 10001, name: "basket.js", lines: ["let total = 0;", "for (const item of basket) {", "  total += item.price * item.qty;", "}", "if (total >= 50) shipping = 0;", "return total + shipping;"],
    bugs: [[2, "  total = item.price * item.qty;", "Each item replaces the total instead of adding to it."], [4, "if (total <= 50) shipping = 0;", "Free delivery is for the bigger orders."], [5, "return total - shipping;", "Delivery is charged, not refunded."]] },
  { from: 2002, to: 10001, name: "signup.py", lines: ["def can_register(user):", "    if user.age < 18:", "        return False", "    if not user.email:", "        return False", "    return True"],
    bugs: [[1, "    if user.age > 18:", "It turns away the adults and lets in the children."], [3, "    if user.email:", "It refuses everyone who gave an address."], [5, "    return False", "Nobody could ever register."]] },
  { from: 1996, to: 10001, name: "index.html", lines: ["<ul>", "  <li><a href=\"news.html\">News</a></li>", "  <li><a href=\"shop.html\">Shop</a></li>", "  <li><a href=\"contact.html\">Contact</a></li>", "</ul>"],
    bugs: [[2, "  <li><a href=\"shop.html\">Shop</li>", "The link is never closed, so the rest of the page becomes one."], [3, "  <li><a href=\"news.html\">Contact</a></li>", "Contact leads to the news page."], [4, "</ol>", "The list was opened as ul."]] },
];
function debug(roll: Roll, n: number, year: number, web: boolean): DeskRound {
  const dated = LISTINGS.filter((l) => year >= l.from && year < l.to);
  const fits = dated.filter((l) => (web ? /html|js/.test(l.name) : !l.name.endsWith(".html")));
  const pool = fits.length ? fits : dated.length ? dated : LISTINGS;
  const listing = pool[Math.floor(roll("listing", n) * pool.length)];
  const [at, broken, why] = pickOf(roll, listing.bugs, "bug", n);
  return { heading: `${listing.name}: which line is wrong?`, lines: listing.lines.map((l, i) => (i === at ? broken : l)), pick: "line", answer: at, why };
}

/** A message and what should be done with it: 0 answer it, 1 send it on, 2 file it, 3 throw it away. */
const MESSAGES: { from: number; text: string; who: string; act: number; why: string }[] = [
  { from: 0, who: "{person}", text: "Can you confirm you are coming to Thursday's meeting?", act: 0, why: "A question to you wants an answer." },
  { from: 0, who: "{person}", text: "Where did you put the file on the {place} order? I need it by noon.", act: 0, why: "Someone is waiting on you." },
  { from: 0, who: "A customer", text: "Invoice 4471 was paid twice. Please refund the second payment.", act: 1, why: "Money is for accounts to put right." },
  { from: 0, who: "A supplier", text: "Our prices rise by 4% from the first of next month.", act: 1, why: "Whoever does the buying needs to know." },
  { from: 0, who: "Head office", text: "Minutes of last month's meeting, for your records.", act: 2, why: "Nothing to do but keep it." },
  { from: 0, who: "Head office", text: "The fire drill will be at eleven on Friday.", act: 2, why: "Note it and keep it." },
  { from: 0, who: "Unknown", text: "You have been chosen to receive a set of encyclopaedias at no cost.", act: 3, why: "Nobody gives away encyclopaedias." },
  { from: 0, who: "{person}", text: "Has anyone seen my umbrella? Black, wooden handle.", act: 3, why: "Sent to the whole floor; not your umbrella." },
  { from: 1996, who: "Unknown", text: "URGENT: your account will be closed. Send your password to keep it open.", act: 3, why: "Nobody honest asks for a password." },
  { from: 1996, who: "{person}", text: "FWD: FWD: You have to see this picture of a cat.", act: 3, why: "It has been round the building twice already." },
  { from: 1996, who: "A customer", text: "Your web page gives the wrong telephone number for the {place} branch.", act: 1, why: "Whoever keeps the page has to change it." },
  { from: 2008, who: "Calendar", text: "Reminder: your training certificate runs out in thirty days.", act: 2, why: "Keep it where you will see it again." },
  { from: 2008, who: "{person}", text: "Quick one: are you free for a call at three?", act: 0, why: "A quick question wants a quick answer." },
];
const ACTIONS = (year: number) => [year < 1990 ? "Write a reply" : "Reply", year < 1990 ? "Pass it on" : "Forward", "File", year < 1990 ? "Waste-paper basket" : "Delete"];
function triage(roll: Roll, n: number, w: DeskWorld): DeskRound {
  const fits = MESSAGES.filter((m) => w.year >= m.from);
  const m = fits[(Math.floor(roll("first") * fits.length) + n * 5) % fits.length];
  const fill = (t: string) => t.replace("{person}", pickOf(roll, w.people.length ? w.people : ["A colleague"], "who", n)).replace("{place}", w.place);
  return { heading: w.year < 1990 ? "From the in-tray" : "New message", lines: [`From: ${fill(m.who)}`, "", fill(m.text)], pick: "choice", choices: ACTIONS(w.year), answer: m.act, why: m.why };
}

const CALLS: { says: string; replies: [string, string, string]; why: string }[] = [
  { says: "I have been cut off three times already. Do you people know what you are doing?", replies: ["I am sorry about that. Let me take your number in case it happens again.", "That is not my department.", "Please hold."], why: "Sorry first, then make sure it cannot happen a fourth time." },
  { says: "How much is it? Just tell me the price.", replies: ["The price is on the form and I can read it to you now.", "It depends on a number of factors.", "Can I first tell you about our other offers?"], why: "A straight question gets a straight answer." },
  { says: "I am not interested. Take me off your list.", replies: ["Of course. I will take you off it today.", "Can I ask why you are not interested?", "This will only take a minute."], why: "They said no. Leave it there." },
  { says: "My husband died last month and the policy was in his name.", replies: ["I am sorry for your loss. I can help you with the policy now.", "I will need the policy number.", "You will have to write in."], why: "A person first, a policy second." },
  { says: "Is that the right number for the manager? I was told to ring before five.", replies: ["It is. I will put you through now.", "The manager is very busy.", "Who told you that?"], why: "They did what they were told; help them finish it." },
  { says: "I do not understand this bill at all.", replies: ["Let us go through it line by line.", "It is all explained on the back.", "Most people find it quite clear."], why: "Explaining is the job." },
  { says: "You delivered the wrong one. I ordered the blue.", replies: ["I am sorry. I will send the blue today and have the other collected.", "Are you sure you ordered the blue?", "You will need to send it back before we can do anything."], why: "Put it right at your cost, not theirs." },
  { says: "Can you just give me my son's account details?", replies: ["I can only give those to him, but I can tell you how he can get them.", "Yes, what is his name?", "No."], why: "Not without him, and say what will work instead." },
];
function calls(roll: Roll, n: number): DeskRound {
  const c = CALLS[(Math.floor(roll("first") * CALLS.length) + n * 3) % CALLS.length];
  const order = [0, 1, 2].sort((a, b) => roll("order", n, a) - roll("order", n, b));
  return { heading: "Line " + (1 + Math.floor(roll("line", n) * 8)) + " is ringing", lines: [`"${c.says}"`], pick: "choice", choices: order.map((i) => c.replies[i]), answer: order.indexOf(0), why: c.why };
}

const BATCH: { says: string[]; choices: [string, string, string]; why: string }[] = [
  { says: ["Three decks are waiting:", "  PAYROLL   due 17:00 today    40 min", "  CENSUS    due next week     6 hours", "  TEST      no due time       2 min"], choices: ["Run PAYROLL", "Run CENSUS", "Run TEST"], why: "Wages are due today; the rest can wait." },
  { says: ["TAPE UNIT 2: LOAD CHECK"], choices: ["Rewind and mount the reel again", "Carry on with the job", "Switch the unit off at the wall"], why: "A badly seated reel gives a load check. Mount it again." },
  { says: ["PRINTER: FORMS OUT", "The payroll run is halfway through."], choices: ["Load a new box of paper and resume", "Start the run again from the top", "Cancel the run"], why: "The printer holds its place. Feed it and go on." },
  { says: ["CARD READER: JAM", "One card is bent in the feed."], choices: ["Clear it, punch a fresh copy of the card and reload", "Feed the bent card again", "Leave the card out"], why: "A missing or bent card spoils the whole deck." },
  { says: ["The room is at 29 degrees and climbing.", "The air conditioning has stopped."], choices: ["Halt the machine and ring the engineer", "Open a window", "Finish the long job first"], why: "Heat kills the machine before it finishes anything." },
  { says: ["JOB 4471 ABENDED: DIVIDE BY ZERO", "It belongs to a programmer upstairs."], choices: ["Send the printout back to the programmer", "Run it again", "Change a card and try"], why: "It will fail the same way. The fault is in the program, not the room." },
  { says: ["End of shift.", "Tonight's tapes are still on the drives."], choices: ["Label them and take them to the fire safe", "Leave them mounted for the morning", "Put them on the desk"], why: "A backup is only a backup once it is somewhere else." },
];
function batch(roll: Roll, n: number): DeskRound {
  const c = BATCH[(Math.floor(roll("first") * BATCH.length) + n * 2) % BATCH.length];
  const order = [0, 1, 2].sort((a, b) => roll("order", n, a) - roll("order", n, b));
  return { heading: "Operator's console", lines: c.says, pick: "choice", choices: order.map((i) => c.choices[i]), answer: order.indexOf(0), why: c.why };
}

const LETTERS = [
  "We thank you for your letter of the 14th.", "Please find enclosed our invoice for March.", "The goods were sent by rail this morning.", "We regret the delay and hope to hear from you soon.",
  "Kindly confirm the order by return of post.", "The meeting is moved to Tuesday at ten.", "Payment is due within thirty days.", "I look forward to your reply.",
  "Our representative will call on you next week.", "Please sign both copies and return one to us.",
];
/** Letters that name someone the typist knows or the town they are in, mixed in among the stock ones. */
const LOCAL_LETTERS = ["Dear {person}, thank you for your letter.", "The goods for {place} went by rail today.", "{person} will call on you next week.", "Our {place} office is closed on Monday."];
const RUSSIAN = [["Просим подтвердить заказ", "Please confirm the order"], ["Товар отправлен сегодня", "The goods were sent today"], ["Собрание во вторник", "The meeting is on Tuesday"], ["Оплата в течение месяца", "Payment within a month"], ["Письмо получили вчера", "We received the letter yesterday"], ["Отчет готов к пятнице", "The report is ready by Friday"]];
/** Business words for a character typewriter: Japanese, and Chinese in the traditional and the simplified forms. */
const TRAY_WORDS: Record<"ja" | "hant" | "hans", [string, string][]> = {
  ja: [["請求書", "invoice"], ["領収書", "receipt"], ["注文書", "order form"], ["見積書", "estimate"], ["契約書", "contract"], ["至急", "urgent"], ["会議", "meeting"], ["東京", "Tokyo"]],
  hant: [["發票", "invoice"], ["收據", "receipt"], ["合同", "contract"], ["通知", "notice"], ["報告", "report"], ["訂單", "order"], ["會議", "meeting"], ["電報", "telegram"]],
  hans: [["发票", "invoice"], ["收据", "receipt"], ["合同", "contract"], ["通知", "notice"], ["报告", "report"], ["订单", "order"], ["会议", "meeting"], ["电报", "telegram"]],
};
/** The characters in a typist's tray for the day: every one the work needs, among others. */
export const trayOf = (script: "ja" | "hant" | "hans") =>
  [...new Set([...TRAY_WORDS[script].flatMap(([word]) => [...word]), ..."人大中小上下日月年本国市店金銀品工商部長"])].sort((a, b) => a.codePointAt(0)! * 7919 % 101 - b.codePointAt(0)! * 7919 % 101);
function typing(roll: Roll, n: number, w: DeskWorld): DeskRound {
  const first = Math.floor(roll("first") * 12);
  if (w.script && w.script !== "cyrillic") {
    const words = TRAY_WORDS[w.script], [word, means] = words[(first + n * 3) % words.length];
    return { heading: "Pick out these characters", lines: [`${word}  (${means})`], pick: "type", answer: word, why: word };
  }
  if (w.script === "cyrillic") {
    const [text, means] = RUSSIAN[(first + n) % RUSSIAN.length];
    return { heading: "Copy this line", lines: [text, `(${means})`], pick: "type", answer: text, why: text };
  }
  const local = n % 3 === 1 && w.people.length ? LOCAL_LETTERS[(first + n) % LOCAL_LETTERS.length].replace("{person}", pickOf(roll, w.people, "who", n)).replace("{place}", w.place) : undefined;
  const text = local ?? LETTERS[(first + n * 3) % LETTERS.length];
  return { heading: "Copy this line", lines: [text], pick: "type", answer: text, why: text };
}

const WIRE_WORDS = ["STOP", "RAIN", "GOLD", "SHIP", "COAL", "SEND", "LATE", "PAID", "NOON", "FIRE", "DOCK", "SOLD", "WHEAT", "COME", "SAFE", "TRAIN"];
function morse(roll: Roll, n: number, w: DeskWorld): DeskRound {
  // The town's own name goes down the wire once a day, where it is short enough to send.
  const town = w.place.toUpperCase(), own = n === 2 && /^[A-Z]{3,6}$/.test(town) ? town : undefined;
  const word = own ?? WIRE_WORDS[(Math.floor(roll("first") * WIRE_WORDS.length) + n * 5) % WIRE_WORDS.length];
  return { heading: "Send this word", lines: [word], pick: "type", answer: word, why: word };
}

/** The jacks of a small exchange: six subscribers, then the doctor, the police and the trunk line out of town. */
export const exchangeLines = (w: DeskWorld) => {
  const names = [...new Set([...w.people, ...SURNAMES.map((n) => n[0] + n.slice(1).toLowerCase())])].slice(0, 6);
  return [...names, "Doctor", "Police", "Trunk"];
};
const TRUNK_TOWNS = ["London", "Chicago", "Paris", "Bombay", "Osaka", "Cairo", "Sydney", "Lima"];
function exchange(roll: Roll, n: number, w: DeskWorld): DeskRound {
  const lines = exchangeLines(w), to = Math.floor(roll("to", n) * 6), lamp = (to + 1 + Math.floor(roll("from", n) * 5)) % 6;
  const kind = Math.floor(roll("kind", n) * 6);
  const [says, answer, why] =
    kind === 0 ? ["I need the doctor, quickly.", 6, "The doctor has a line of his own."]
    : kind === 1 ? ["There is someone breaking into the shop next door.", 7, "That is for the police."]
    : kind === 2 ? [`Get me ${pickOf(roll, TRUNK_TOWNS.filter((t) => t !== w.place), "town", n)}. Long distance.`, 8, "Calls out of town go by the trunk line."]
    : kind === 3 ? [`Number ${to + 1}, please.`, to, `Number ${to + 1} is ${lines[to]}.`]
    : [`Give me ${lines[to]}, please.`, to, `${lines[to]} is on number ${to + 1}.`] as const;
  return { heading: `Number ${lamp + 1} is calling`, lines: [`${lines[lamp]}: "${says}"`], pick: "choice", choices: lines.map((l, i) => `${i + 1} ${l}`), answer: answer as number, why: why as string, lamp };
}

const HEADLINES = ["FIRE AT THE MILL", "SALE BY AUCTION", "LOST: A BROWN DOG", "NOTICE TO CREDITORS", "WANTED: A STRONG BOY", "RAIN STOPS PLAY", "MAYOR OPENS BRIDGE", "CORN PRICES RISE", "TO LET: TWO ROOMS", "CONCERT ON FRIDAY", "SHIP DUE MONDAY", "MARKET PRICES"];
/** The opening words of a piece of the town's news, as a headline that fits the stick. */
function headline(news: string) {
  const words = news.toUpperCase().replace(/[^A-Z0-9 .,:'&-]/g, "").split(/\s+/).filter(Boolean);
  let line = "";
  for (const word of words) { if ((line + " " + word).trim().length > 22) break; line = (line + " " + word).trim(); }
  return line.replace(/[ .,:'&-]+$/, "").length >= 8 ? line.replace(/[ .,:'&-]+$/, "") : undefined;
}
function setting(roll: Roll, n: number, w: DeskWorld): DeskRound {
  const own = n % 2 === 0 && w.news?.length ? headline(w.news[(n / 2) % w.news.length]) : undefined;
  const text = own ?? HEADLINES[(Math.floor(roll("first") * HEADLINES.length) + n * 5) % HEADLINES.length];
  return { heading: "Set this line", lines: [text], pick: "type", answer: text, why: text };
}

const REGIONS = ["North", "South", "West"], MONTHS = ["Jan", "Feb", "Mar"];
function sheet(roll: Roll, n: number, year: number): DeskRound {
  const cells = REGIONS.map((_, r) => MONTHS.map((_, c) => 40 + Math.floor(roll("cell", n, r, c) * 160)));
  const row = Math.floor(roll("row", n) * 3), col = Math.floor(roll("col", n) * 3), kind = Math.floor(roll("kind", n) * 4);
  // The early spreadsheets wrote @SUM(B2..D2); the colon and the equals sign came with the mouse.
  const f = (name: string, a: string, b: string) => (year < 1990 ? `@${name}(${a}..${b})` : `=${name}(${a}:${b})`);
  const across = [`B${row + 2}`, `D${row + 2}`] as const, down = [`${"BCD"[col]}2`, `${"BCD"[col]}4`] as const;
  const [ask, good, bad1, bad2] =
    kind === 0 ? [`the quarter's total for ${REGIONS[row]}`, f("SUM", ...across), f("SUM", ...down), f("AVG", ...across)]
    : kind === 1 ? [`the total for ${MONTHS[col]} across all regions`, f("SUM", ...down), f("SUM", ...across), f("MAX", ...down)]
    : kind === 2 ? [`the average month for ${REGIONS[row]}`, f(year < 1990 ? "AVG" : "AVERAGE", ...across), f("SUM", ...across), f(year < 1990 ? "AVG" : "AVERAGE", ...down)]
    : [`the best region in ${MONTHS[col]}`, f("MAX", ...down), f("MAX", ...across), f("SUM", ...down)];
  const order = [0, 1, 2].sort((a, b) => roll("order", n, a) - roll("order", n, b)), options = [good, bad1, bad2];
  return {
    heading: `Which formula gives ${ask}?`,
    lines: [`     A       B     C     D`, `1          ${MONTHS.map((m) => m.padStart(4)).join("  ")}`, ...REGIONS.map((r, i) => `${i + 2}  ${r.padEnd(6)}${cells[i].map((v) => String(v).padStart(6)).join("")}`)],
    pick: "choice", choices: order.map((i) => options[i]), answer: order.indexOf(0),
    why: `${good} takes ${kind === 0 || kind === 2 ? "the row across" : "the column down"}.`,
  };
}

const FAULTS: { from: number; says: string; tries: [string, string, string]; why: string }[] = [
  { from: 0, says: "My screen is blank.", tries: ["Ask whether it is switched on and the lead is in", "Order a new screen", "Reinstall everything"], why: "Start with the plug. It is usually the plug." },
  { from: 0, says: "The printer prints rubbish.", tries: ["Check that the right printer is chosen", "Replace the printer", "Tell them to write it out by hand"], why: "The wrong driver prints rubbish; choosing the right one costs nothing." },
  { from: 0, says: "I have forgotten my password again.", tries: ["Check who they are, then reset it", "Tell them the old one", "Give them yours for today"], why: "Nobody can read a password back, and nobody lends one." },
  { from: 0, says: "I deleted the wrong file.", tries: ["Look in the bin, then last night's backup", "Tell them it has gone for good", "Ask why they deleted it"], why: "That is what the backup is for." },
  { from: 0, says: "It is very slow today.", tries: ["Ask what changed, then restart it", "Buy a faster machine", "Wait and see"], why: "Turning it off and on again fixes more than it should." },
  { from: 1996, says: "I cannot get on to the network.", tries: ["See whether it is only them or the whole floor", "Replace their machine", "Restart the server"], why: "Find out how big the fault is before touching anything." },
  { from: 1996, says: "An e-mail says I have won a prize and must open the attachment.", tries: ["Tell them not to open it and to delete it", "Open it to see what it is", "Forward it round the office as a warning"], why: "Nobody wins a prize by attachment." },
  { from: 2008, says: "My phone will not get the office mail.", tries: ["Check the account settings on the phone", "Wipe the phone", "Tell them to use the computer"], why: "It is nearly always the settings." },
  { from: 2015, says: "The video call has no sound.", tries: ["Check which microphone and speaker it is using", "Reinstall the program", "Tell everyone to type"], why: "It is listening to the wrong microphone." },
];
function tickets(roll: Roll, n: number, year: number): DeskRound {
  const fits = FAULTS.filter((f) => year >= f.from), c = fits[(Math.floor(roll("first") * fits.length) + n * 2) % fits.length];
  const order = [0, 1, 2].sort((a, b) => roll("order", n, a) - roll("order", n, b));
  return { heading: `Ticket ${2000 + Math.floor(roll("no", n) * 7000)}`, lines: [`"${c.says}"`], pick: "choice", choices: order.map((i) => c.tries[i]), answer: order.indexOf(0), why: c.why };
}

/** A reported post and what should happen to it: 0 leave it up, 1 take it down, 2 pass it to a specialist. */
const POSTS: { text: string; act: number; why: string }[] = [
  { text: "This cafe gave me the worst coffee of my life. One star.", act: 0, why: "A bad review is allowed." },
  { text: "Earn a month's pay in a day working from home!!! Click here.", act: 1, why: "Spam." },
  { text: "I know where you live and I am coming round tonight.", act: 2, why: "A threat goes to the people trained to deal with it." },
  { text: "My neighbour's full name, address and telephone number, since he will not move his car.", act: 1, why: "Someone else's private details come down." },
  { text: "The mayor is a fool and should resign.", act: 0, why: "Rude about a politician is not against the rules." },
  { text: "I do not see the point of going on any more.", act: 2, why: "Someone may be in danger. Pass it on at once." },
  { text: "Selling: genuine designer watches, ninety per cent off, message me.", act: 1, why: "Counterfeit goods." },
  { text: "A photograph of a sunset, reported as 'boring'.", act: 0, why: "Boring is allowed." },
  { text: "Miracle drops cure every illness. Doctors hate them.", act: 1, why: "A false cure can hurt someone." },
];
function moderate(roll: Roll, n: number): DeskRound {
  const c = POSTS[(Math.floor(roll("first") * POSTS.length) + n * 2) % POSTS.length];
  return { heading: "Reported post", lines: [c.text], pick: "choice", choices: ["Leave it up", "Take it down", "Pass it to a specialist"], answer: c.act, why: c.why };
}

const COPY = [
  "The council met on Tuesday evening.", "Members agreed to repair the bridge.", "Work will begin before the winter.", "The cost is to be met from the rates.", "A public meeting follows next month.",
  "The harvest festival was well attended.", "Prizes were given for the largest marrow.", "The band played until after dark.", "Thanks are due to the committee.", "Several visitors came by the morning train.",
];
function proof(roll: Roll, n: number): DeskRound {
  const start = (Math.floor(roll("first") * 2) * 5 + n * 5) % COPY.length, lines = COPY.slice(start, start + 5), bad = Math.floor(roll("bad", n) * 5);
  const words = lines[bad].split(" "), at = words.findIndex((x, i) => i >= Math.floor(roll("word", n) * 3) && x.replace(/\W/g, "").length >= 5);
  const word = words[at < 0 ? words.length - 1 : at], k = 1 + Math.floor(roll("k", n) * (word.replace(/\W/g, "").length - 3));
  const wrong = word[k] === word[k + 1] ? word.slice(0, k) + word.slice(k + 1) : word.slice(0, k) + word[k + 1] + word[k] + word.slice(k + 2);
  return { heading: "Which line has the mistake?", lines: lines.map((l, i) => (i === bad ? l.replace(word, wrong) : l)), pick: "line", answer: bad, why: `"${wrong.replace(/\W/g, "")}" should be "${word.replace(/\W/g, "")}".` };
}

function punch(roll: Roll, n: number): DeskRound {
  const text = `${4000 + Math.floor(roll("no", n) * 5000)} ${pickOf(roll, SURNAMES, "who", n)} ${String(1 + Math.floor(roll("q", n) * 98)).padStart(2, "0")} ${pickOf(roll, GOODS, "g", n)}`;
  return { heading: "Punch this record", lines: [text], pick: "type", answer: text, why: text };
}

/** Small repeating figures for cloth, eight threads wide: 1 lifts a thread and shows the dark yarn. */
const DESIGNS = [["00011000", "00111100", "01111110", "11111111", "01111110", "00111100"], ["10001000", "01000100", "00100010", "00010001", "00100010", "01000100"], ["11001100", "11001100", "00110011", "00110011", "11001100", "11001100"], ["00100100", "01011010", "10100101", "10100101", "01011010", "00100100"]];
export const weaveDesign = (w: DeskWorld, stage: number) => DESIGNS[Math.floor(random(w.seed, "desk", "weave", w.day, stage, "design") * DESIGNS.length)];
function weave(n: number, w: DeskWorld, stage: number): DeskRound {
  const row = weaveDesign(w, stage)[n % 6];
  return { heading: `Row ${n + 1} of the design`, lines: [row.replace(/1/g, "■").replace(/0/g, "□")], pick: "type", answer: row, why: row.replace(/1/g, "■").replace(/0/g, "□") };
}

/** What the others in a room of machines are doing, by the room's machine. */
export const MACHINE_WORK: Record<string, string> = {
  "desk-high": "Copying into the ledger", typewriter: "Typing letters", terminal: "Working at a screen", telegraph: "Sending telegrams",
  switchboard: "Connecting calls", press: "Setting type", loom: "Minding a loom", frame: "Minding a spinning frame", lathe: "Turning at a lathe", moulds: "Pouring moulds",
  turbine: "Monitoring the turbines", still: "Checking the process lines", retort: "Tending the retorts", kiln: "Running the kiln floor",
  hydroponic: "Tending the hydroponic racks", growbed: "Tending the propagation beds",
};

/** A word from the next desk, now and then: nothing depends on it. */
const ASIDES = ["Is it nearly dinner time?", "Have you a spare pencil?", "Mind, the supervisor is coming round.", "Did you hear about {other}?", "My feet are frozen.", "I was up half the night with the baby.", "Are you going on Saturday?", "That clock is slow again.", "Save me a seat at dinner."];
export function deskAside(w: DeskWorld, stage: number, n: number): string | undefined {
  if (!w.people.length || random(w.seed, "desk", "aside", w.day, stage, n) > 0.3) return undefined;
  const who = w.people[Math.floor(random(w.seed, "desk", "aside-who", w.day, stage, n) * w.people.length)], other = w.people.find((p) => p !== who) ?? "the new clerk";
  return `${who}, beside you: "${ASIDES[Math.floor(random(w.seed, "desk", "aside-line", w.day, stage, n) * ASIDES.length)].replace("{other}", other)}"`;
}

export const DESK_ROUNDS = 6;
/** The day's rounds for a task. The same day, stage and job always give the same ones. */
export function deskRounds(task: DeskTask, w: DeskWorld, stage: number, job = ""): DeskRound[] {
  const roll: Roll = (...keys) => random(w.seed, "desk", task, w.day, stage, ...keys);
  return Array.from({ length: DESK_ROUNDS }, (_, n) =>
    task === "ledger" ? ledger(roll, n) : task === "plans" ? plans(roll, n, w.year) : task === "records" ? records(roll, n)
    : task === "debug" ? debug(roll, n, w.year, job === "web-designer") : task === "calls" ? calls(roll, n) : task === "batch" ? batch(roll, n)
    : task === "typing" ? typing(roll, n, w) : task === "morse" ? morse(roll, n, w) : task === "exchange" ? exchange(roll, n, w) : task === "setting" ? setting(roll, n, w)
    : task === "punch" ? punch(roll, n) : task === "weave" ? weave(n, w, stage)
    : task === "sheet" ? sheet(roll, n, w.year) : task === "tickets" ? tickets(roll, n, w.year) : task === "moderate" ? moderate(roll, n) : task === "proof" ? proof(roll, n) : triage(roll, n, w));
}

/** International Morse: what the key sends for each letter. */
export const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
};

/** The card code after Hollerith: which of the twelve rows (12, 11, 0 to 9, top to bottom) are punched for a character. */
export function cardHoles(c: string): number[] {
  const row = (digit: number) => digit + 2, u = c.toUpperCase();
  if (u >= "0" && u <= "9") return [row(Number(u))];
  const at = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(u);
  if (at < 0) return [];
  return at < 9 ? [0, row(at + 1)] : at < 18 ? [1, row(at - 8)] : [2, row(at - 16)];
}

/** Whether a typed line is the one asked for: case, spacing and the last full stop do not count. */
export const typedRight = (typed: string, answer: string) => {
  const tidy = (t: string) => t.trim().replace(/\s+/g, " ").replace(/\.$/, "").toLowerCase();
  return tidy(typed) === tidy(answer);
};
