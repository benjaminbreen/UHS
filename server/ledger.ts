import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { costForUsage, parseModelResponse, reserveCost } from "../src/agents/budget";

const micros = (amount: number) => Math.ceil(amount * 1_000_000);

export class Ledger {
  private db: DatabaseSync;
  private pending = new Map<string, Promise<Response>>();
  private cleanup: NodeJS.Timeout;

  constructor(path: string, private upstream = fetch) {
    this.db = new DatabaseSync(path, { timeout: 100 });
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS charges(month TEXT, story INTEGER, amount INTEGER);
      CREATE INDEX IF NOT EXISTS months ON charges(month);
      CREATE TABLE IF NOT EXISTS lives(id TEXT PRIMARY KEY, fingerprint TEXT, expires INTEGER, result TEXT);
      CREATE INDEX IF NOT EXISTS expiring ON lives(expires) WHERE result IS NOT NULL;
    `);
    const expire = () => {
      try { this.db.prepare("UPDATE lives SET result = NULL WHERE result IS NOT NULL AND expires <= ?").run(Date.now()); }
      catch (error) { console.error("Ledger expire failed:", error instanceof Error ? error.message : String(error)); }
    };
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
      const unsupported = () => Response.json({ error: "Unsupported provider request." }, { status: 502 });
      if ((!exa && !url.startsWith("https://api.openai.com/v1/")) || typeof init?.body !== "string")
        return unsupported();
      let body: Record<string, unknown>;
      try {
        const parsed = JSON.parse(init.body);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return unsupported();
        body = parsed as Record<string, unknown>;
      } catch {
        return unsupported();
      }
      const amount = micros(exa ? 0.01 : reserveCost(init.body, url));
      const month = new Date().toISOString().slice(0, 7);
      let rowid: number | bigint;
      try {
        rowid = this.db.prepare("INSERT INTO charges(month, story, amount) VALUES (?, ?, ?)")
          .run(month, +story, Number.isSafeInteger(amount) && amount > 0 ? amount : null).lastInsertRowid;
      } catch (error) {
        console.error("Ledger charge write failed:", error instanceof Error ? error.message : String(error));
        return Response.json({ error: "Usage ledger is unavailable." }, { status: 503 });
      }
      const response = await this.upstream(input, init);
      if (exa || !response.ok) return response;
      const requestedModel = typeof body.model === "string" ? body.model : "";
      const requestedTier = typeof body.service_tier === "string" ? body.service_tier : undefined;
      const settle = async (copy: Response) => {
        const data = await copy.text();
        if (body.stream && !data.includes('"response.completed"')) return;
        const { usage, model, serviceTier } = parseModelResponse(data);
        if (!usage || usage.in < 0 || usage.in + (usage.cacheRead ?? 0) <= 0 || usage.out <= 0 || !requestedModel || !model?.startsWith(requestedModel)) return;
        const actual = micros(costForUsage(requestedModel, usage, url, serviceTier ?? requestedTier));
        if (Number.isSafeInteger(actual) && actual > 0)
          this.db.prepare("UPDATE charges SET amount = ? WHERE rowid = ?").run(actual, rowid);
      };
      // Keep the estimate if the provider doesn't report usage.
      const settled = settle(response.clone()).catch(error => {
        console.error("Ledger charge settlement failed:", error instanceof Error ? error.message : String(error));
      });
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
        try {
          const text = await response.clone().text();
          this.db.prepare("UPDATE lives SET result = ? WHERE id = ? AND expires > ?").run(text, id, Date.now());
        } catch (error) {
          console.error("Ledger life cache write failed:", error instanceof Error ? error.message : String(error));
        }
      }
      return response;
    } finally {
      this.pending.delete(id);
    }
  }
}
