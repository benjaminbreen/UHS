import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { costForUsage, parseModelResponse, reserveCost } from "../src/agents/budget";

const micros = (amount: number) => Math.ceil(amount * 1_000_000);
const unavailable = () => Response.json({ error: "This month's AI allowance is unavailable." }, { status: 402 });

export class Ledger {
  private db: DatabaseSync;
  private pending = new Map<string, Promise<Response>>();
  private cleanup: NodeJS.Timeout;

  constructor(path: string, private limit = 50, private upstream = fetch) {
    if (!Number.isFinite(limit) || limit < 0 || limit > 50) throw Error("Invalid monthly allowance");
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS charges(month TEXT, story INTEGER, amount INTEGER);
      CREATE INDEX IF NOT EXISTS months ON charges(month);
      CREATE TABLE IF NOT EXISTS lives(id TEXT PRIMARY KEY, fingerprint TEXT, expires INTEGER, result TEXT);
      CREATE INDEX IF NOT EXISTS expiring ON lives(expires) WHERE result IS NOT NULL;
    `);
    const expire = () => this.db.prepare("UPDATE lives SET result = NULL WHERE result IS NOT NULL AND expires <= ?").run(Date.now());
    expire();
    this.cleanup = setInterval(expire, 30_000).unref();
  }

  close() {
    clearInterval(this.cleanup);
    this.db.close();
  }

  provider(story: boolean): typeof fetch {
    return async (input, init) => {
      const url = String(input);
      const exa = url === "https://api.exa.ai/search";
      if ((!exa && !url.startsWith("https://api.openai.com/v1/")) || typeof init?.body !== "string") return unavailable();
      const body = JSON.parse(init.body);
      const amount = micros(exa ? 0.01 : reserveCost(init.body, url));
      if (!Number.isSafeInteger(amount) || amount <= 0) return unavailable();
      const month = new Date().toISOString().slice(0, 7);
      const reservation = this.db.prepare(`
        INSERT INTO charges(month, story, amount)
        SELECT ?, ?, ? WHERE
          (SELECT COALESCE(SUM(amount), 0) FROM charges WHERE month = ?) + ? <= ?
          AND (? = 0 OR (SELECT COALESCE(SUM(amount), 0) FROM charges WHERE month = ? AND story = 1) + ? <= ?)
      `).run(month, +story, amount, month, amount, Math.floor(this.limit * 1_000_000), +story, month, amount, Math.floor(this.limit * 600_000));
      if (!reservation.changes) return unavailable();
      const response = await this.upstream(input, init);
      if (exa || !response.ok) return response;
      const settle = async (copy: Response) => {
        const data = await copy.text();
        if (body.stream && !data.includes('"response.completed"')) return;
        const { usage, model } = parseModelResponse(data);
        if (!usage || usage.in <= 0 || usage.out <= 0 || !model?.startsWith(body.model)) return;
        const actual = micros(costForUsage(body.model, usage, url, body.service_tier));
        if (Number.isSafeInteger(actual) && actual > 0)
          this.db.prepare("UPDATE charges SET amount = ? WHERE rowid = ?").run(actual, reservation.lastInsertRowid);
      };
      // A timeout or missing usage never frees the reservation.
      const settled = settle(response.clone()).catch(() => {});
      if (!body.stream) await settled;
      return response;
    };
  }

  async once(request: Request, run: () => Promise<Response>) {
    const raw = await request.clone().text();
    const { id } = JSON.parse(raw);
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id)) return new Response(null, { status: 400 });
    const fingerprint = createHash("sha256").update(raw).digest("hex");
    const now = Date.now();
    const claim = this.db.prepare("INSERT OR IGNORE INTO lives VALUES (?, ?, ?, NULL)").run(id, fingerprint, now + 30_000);
    if (!claim.changes) {
      const row = this.db.prepare("SELECT * FROM lives WHERE id = ?").get(id)!;
      if (row.fingerprint === fingerprint && Number(row.expires) > now) {
        if (typeof row.result === "string") return new Response(row.result, { headers: { "Content-Type": "application/json" } });
        const active = this.pending.get(id);
        if (active) return (await active).clone();
      }
      return new Response(null, { status: 409 });
    }
    const job = run();
    this.pending.set(id, job);
    try {
      const response = await job;
      if (response.ok) {
        const text = await response.clone().text();
        this.db.prepare("UPDATE lives SET result = ? WHERE id = ? AND expires > ?").run(text, id, Date.now());
      }
      return response;
    } finally {
      this.pending.delete(id);
    }
  }
}
