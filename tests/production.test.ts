import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { get as httpsGet } from "node:https";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, expect, it, vi } from "vitest";
import { costForUsage, reserveCost } from "../src/agents/budget";
import { Ledger } from "../server/ledger";
import { production } from "../server/production";
import vite from "../vite.config";

const tmp = () => mkdtempSync(join(tmpdir(), "uhs-"));
const origin = "https://play.example";
const openai = "https://api.openai.com/v1/responses";
const model = "gpt-6.3-astra";
const body = JSON.stringify({ model, input: "A memory", max_output_tokens: 1200, service_tier: "fast" });
const cost = reserveCost(body, openai);
afterEach(() => vi.useRealTimers());

it("keeps automatic life generation off the unmetered Vite dev and preview servers", () => {
  const root = tmp();
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(root);
  vi.stubEnv("UHS_OFFLINE", "0");
  vi.stubEnv("OPENAI_API_KEY", "fixture");
  vi.stubEnv("EXA_API_KEY", "fixture");
  try {
    const api = vite.plugins!.flat().find(p => p && "name" in p && p.name === "world-weaver-local-api");
    if (!api || !("name" in api)) throw Error("Missing local API plugin");
    for (const hook of ["configureServer", "configurePreviewServer"] as const) {
      const use = vi.fn();
      const configure = api[hook];
      if (typeof configure !== "function") throw Error(`Missing ${hook}`);
      Reflect.apply(configure, {}, [{ config: { mode: "development" }, middlewares: { use } }]);
      const paths = use.mock.calls.map(([path]) => path);
      expect(paths).toContain("/api/dialogue");
      expect(paths).not.toContain("/api/life");
    }
  } finally {
    cwd.mockRestore();
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  }
});

it.runIf(process.env.CADDY_BIN)("requires the Caddy prompt across the whole HTTPS site", async () => {
  const caddy = process.env.CADDY_BIN!;
  const password = randomUUID();
  const hash = execFileSync(caddy, ["hash-password"], { input: `${password}\n`, encoding: "utf8" }).trim();
  const root = tmp();
  const listen = async (server: ReturnType<typeof createServer>) => {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw Error("No port");
    return address.port;
  };
  const upstream = vi.fn((req, res) => res.end(req.headers.authorization ? "unexpected credentials" : req.url));
  const server = createServer(upstream);
  const port = await listen(server);
  const probe = createServer();
  const site = `https://127.0.0.1:${await listen(probe)}`;
  probe.close();
  const file = join(root, "Caddyfile");
  writeFileSync(file, `{
    admin off
    auto_https disable_redirects
    local_certs
    skip_install_trust
    default_bind 127.0.0.1
  }
  ${readFileSync("Caddyfile", "utf8")}`);
  const edge = spawn(caddy, ["run", "--config", file], {
    env: { HOME: root, PATH: process.env.PATH, PORT: String(port), UHS_ORIGIN: site, UHS_CADDY_HASH: hash },
    stdio: "ignore",
  });
  const get = (path: string, signedIn = false) => new Promise<{ status?: number; challenge?: string; body: string }>((resolve, reject) => {
    httpsGet(site + path, { rejectUnauthorized: false, auth: signedIn ? `uhs:${password}` : undefined }, res => {
      let body = "";
      res.on("data", part => body += part);
      res.on("end", () => resolve({ status: res.statusCode, challenge: res.headers["www-authenticate"], body }));
    }).on("error", reject);
  });
  try {
    await vi.waitFor(async () => expect((await get("/")).status).toBe(401), { timeout: 10000 });
    const paths = ["/", "/art.png", "/1350/Kyoto", "/api/narrator", "/api/og", "/api/dialogue", "/api/life"];
    for (const path of paths) expect(await get(path)).toMatchObject({ status: 401, challenge: expect.stringMatching(/^Basic /i) });
    expect(upstream).not.toHaveBeenCalled();
    for (const path of paths) expect(await get(path, true)).toMatchObject({ status: 200, body: path });
  } finally {
    if (edge.kill()) await once(edge, "exit");
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("serves Caddy's upstream requests, preserves scenario links and enforces the public origin", async () => {
  const root = tmp();
  const upstream = vi.fn<typeof fetch>();
  expect(() => production({ UHS_ORIGIN: "http://play.example", UHS_DATA_DIR: root })).toThrow();
  const server = production({ UHS_ORIGIN: origin, UHS_DATA_DIR: root }, upstream, root);
  writeFileSync(join(root, "index.html"), "game");
  writeFileSync(join(root, "art.png"), "art");
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw Error("No port");
  const base = `http://127.0.0.1:${address.port}`;
  const request = (path: string, post?: string, from = origin, host = "play.example") => {
    return new Promise<{ status: number; text: string; headers: IncomingHttpHeaders }>((resolve, reject) => {
      const req = httpRequest(base + path, {
        method: post === undefined ? "GET" : "POST",
        headers: { host, origin: from, accept: "text/html" },
      }, res => {
        let text = "";
        res.setEncoding("utf8");
        res.on("data", part => text += part);
        res.on("end", () => resolve({ status: res.statusCode!, text, headers: res.headers }));
      });
      req.on("error", reject);
      req.end(post);
    });
  };
  try {
    const home = await request("/");
    expect(home.text).toBe("game");
    expect(home.headers["referrer-policy"]).toBe("same-origin");
    expect(home.headers["set-cookie"]).toBeUndefined();
    expect((await request("/art.png")).text).toBe("art");
    expect((await request("/world")).text).toBe("game");
    const scenario = await request("/1350/Kyoto");
    expect(scenario.status).toBe(200);
    expect(scenario.headers["cache-control"]).toBe("private, no-store");
    expect((await request("/api/narrator")).status).toBe(200);
    expect((await request("/", undefined, origin, "other.example")).status).toBe(400);
    expect((await request("/api/dialogue", "{}", "https://other.example")).status).toBe(403);
    expect((await request("/api/dialogue", "x".repeat(10001))).status).toBe(413);
    expect((await request("/api/missing")).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  } finally {
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("recovers a completed story after restart but never resubmits interrupted work", async () => {
  const root = tmp();
  const path = join(root, "claims.sqlite");
  const story = (id: string) => new Request(origin, { method: "POST", body: JSON.stringify({ id }) });
  const done = randomUUID(), lost = randomUUID();
  let ledger = new Ledger(path);
  const run = vi.fn(async () => Response.json({ paragraphs: ["Recovered"] }));
  try {
    await ledger.once(story(done), run);
    await expect(ledger.once(story(lost), async () => { throw Error("Disconnected"); })).rejects.toThrow();
    ledger.close();
    ledger = new Ledger(path);
    expect(await (await ledger.once(story(done), run)).json()).toEqual({ paragraphs: ["Recovered"] });
    expect((await ledger.once(story(lost), run)).status).toBe(409);
    expect(run).toHaveBeenCalledOnce();
  } finally {
    ledger.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("keeps ambiguous charges across concurrent requests, restarts and paid routes", async () => {
  const root = tmp();
  const path = join(root, "usage.sqlite");
  const upstream = vi.fn<typeof fetch>().mockRejectedValue(new Error("Timed out"));
  let ledger = new Ledger(path, upstream);
  const db = new DatabaseSync(path);
  try {
    const month = new Date().toISOString().slice(0, 7);
    db.prepare("INSERT INTO charges VALUES (?, 1, 30000000)").run(month);
    await Promise.all([false, true].map(story =>
      expect(ledger.provider(story)(openai, { body })).rejects.toThrow("Timed out")));
    ledger.close();
    db.prepare("INSERT INTO charges VALUES (?, 0, 20000000)").run(month);
    ledger = new Ledger(path, upstream);
    upstream.mockImplementation(async () => Response.json({}));
    expect((await ledger.provider(true)("https://api.exa.ai/search", { body: "{}" })).status).toBe(200);
    expect((await ledger.provider(false)(openai, { body })).status).toBe(200);
    expect((await ledger.provider(false)(openai, { body: JSON.stringify({ model: "unpriced" }) })).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(5);
    const estimate = Math.ceil(cost * 1_000_000);
    expect(db.prepare("SELECT story, amount FROM charges ORDER BY rowid").all()).toEqual([
      { story: 1, amount: 30_000_000 }, { story: 0, amount: estimate }, { story: 1, amount: estimate },
      { story: 0, amount: 20_000_000 }, { story: 1, amount: 10_000 }, { story: 0, amount: estimate },
      { story: 0, amount: null },
    ]);
  } finally {
    db.close();
    ledger.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("settles confirmed usage and never dispatches the same story twice", async () => {
  const response = () => Response.json({ model, usage: { input_tokens: 10, output_tokens: 10 } });
  const upstream = vi.fn<typeof fetch>().mockImplementation(async () => response());
  const root = tmp();
  const path = join(root, "usage.sqlite");
  const ledger = new Ledger(path, upstream);
  const db = new DatabaseSync(path, { readOnly: true });
  const id = randomUUID();
  const request = () => new Request(origin, { method: "POST", body: JSON.stringify({ id }) });
  const run = () => ledger.provider(true)(openai, { body });
  try {
    const pair = await Promise.all([ledger.once(request(), run), ledger.once(request(), run)]);
    expect(await pair[0].text()).toEqual(await pair[1].text());
    expect((await ledger.once(request(), run)).status).toBe(200);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 31_000);
    expect((await ledger.once(request(), run)).status).toBe(409);
    expect(upstream).toHaveBeenCalledOnce();
    expect((await run()).status).toBe(200);
    const amount = Math.ceil(costForUsage(model, { in: 10, out: 10 }, openai, "fast") * 1_000_000);
    expect(db.prepare("SELECT amount FROM charges").all()).toEqual([{ amount }, { amount }]);
  } finally {
    db.close();
    ledger.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("enables WAL with bounded timeout, fails closed 503 on charge write errors, preserves paid life responses, rejects invalid bodies, and settles 100% cached prompts", async () => {
  const root = tmp();
  const path = join(root, "usage.sqlite");
  const upstream = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
    model, service_tier: "default",
    usage: { input_tokens: 1000, input_tokens_details: { cached_tokens: 1000 }, output_tokens: 200 },
  }));
  const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const ledger = new Ledger(path, upstream);
  const db = new DatabaseSync(path);
  try {
    expect((db.prepare("PRAGMA journal_mode").get() as { journal_mode: string }).journal_mode.toLowerCase()).toBe("wal");
    for (const bad of ["null", "[]", "123", "not-json"])
      expect((await ledger.provider(false)(openai, { body: bad })).status).toBe(502);
    expect((await ledger.provider(false)("https://example.com/v1/responses", { body })).status).toBe(502);
    expect((await ledger.provider(false)(openai, {})).status).toBe(502);
    expect(upstream).not.toHaveBeenCalled();

    expect((await ledger.provider(false)(openai, { body })).status).toBe(200);
    const cachedActual = Math.ceil(costForUsage(model, { in: 0, out: 200, cacheRead: 1000 }, openai, "default") * 1_000_000);
    expect(db.prepare("SELECT amount FROM charges").all()).toEqual([{ amount: cachedActual }]);

    // Failing charge writes must fail closed with 503 and log rather than dispatch unrecorded spend.
    db.exec("CREATE TRIGGER block_charges BEFORE INSERT ON charges BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
    expect((await ledger.provider(false)(openai, { body })).status).toBe(503);
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(errSpy).toHaveBeenCalledWith("Ledger charge write failed:", expect.stringContaining("disk full"));

    // Failing life cache writes must still return the completed 200 response and log.
    db.exec("CREATE TRIGGER block_lives_update BEFORE UPDATE ON lives BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
    const id = randomUUID();
    const lifeRes = await ledger.once(
      new Request(origin, { method: "POST", body: JSON.stringify({ id }) }),
      async () => Response.json({ paragraphs: ["Kept"] }),
    );
    expect(lifeRes.status).toBe(200);
    expect(await lifeRes.json()).toEqual({ paragraphs: ["Kept"] });
    expect(errSpy).toHaveBeenCalledWith("Ledger life cache write failed:", expect.stringContaining("disk full"));
  } finally {
    errSpy.mockRestore();
    db.close();
    ledger.close();
    rmSync(root, { recursive: true, force: true });
  }
});
