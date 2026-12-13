import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { reserveCost } from "../src/agents/budget";
import { Ledger } from "../server/ledger";
import { production } from "../server/production";

const tmp = () => mkdtempSync(join(tmpdir(), "uhs-"));
const origin = "https://play.example";
const salt = randomBytes(16);
const passcode = randomBytes(16).toString("hex");
const config = {
  UHS_ORIGIN: origin,
  UHS_PASSWORD_HASH: `scrypt:${salt.toString("hex")}:${scryptSync(passcode, salt, 64).toString("hex")}`,
};
const openai = "https://api.openai.com/v1/responses";
const model = "gpt-6.3-astra";
const body = JSON.stringify({ model, input: "A memory", max_output_tokens: 1200, service_tier: "fast" });
const cost = reserveCost(body, openai);
afterEach(() => vi.useRealTimers());

it("gates the whole game and its services, preserves scenario links and revokes sessions", async () => {
  const root = tmp();
  const upstream = vi.fn<typeof fetch>();
  expect(() => production({ UHS_ORIGIN: origin, UHS_DATA_DIR: root })).toThrow();
  const server = production({ ...config, UHS_DATA_DIR: root }, upstream, root);
  writeFileSync(join(root, "index.html"), "game");
  writeFileSync(join(root, "art.png"), "art");
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw Error("No port");
  const base = `http://127.0.0.1:${address.port}`;
  const request = (path: string, cookie = "", post?: string, from = origin) => {
    return new Promise<{ status: number; text: string; headers: IncomingHttpHeaders }>((resolve, reject) => {
      const req = httpRequest(base + path, {
        method: post === undefined ? "GET" : "POST",
        headers: { host: "play.example", cookie, origin: from },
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
    expect((await request("/login")).headers["referrer-policy"]).toBe("same-origin");
    for (const path of ["/", "/1350/Kyoto", "/art.png"]) expect((await request(path)).status).toBe(303);
    for (const path of ["/api/narrator", "/api/og", "/api/dialogue", "/api/life"])
      expect((await request(path, "", "{}")).status).toBe(401);
    expect((await request("/login", "", "passcode=wrong")).status).toBe(401);
    const login = await request("/login?next=%2F1350%2FKyoto", "", `passcode=${passcode}`);
    expect(login.headers.location).toBe("/1350/Kyoto");
    const set = login.headers["set-cookie"]![0];
    expect(set).toContain("HttpOnly; Secure; SameSite=Strict");
    const cookie = set.split(";")[0];
    expect((await request("/", cookie)).text).toBe("game");
    expect((await request("/art.png", cookie)).text).toBe("art");
    const scenario = await request("/1350/Kyoto", cookie);
    expect(scenario.status).toBe(200);
    expect(scenario.headers["cache-control"]).toBe("private, no-store");
    expect((await request("/api/narrator", cookie)).status).toBe(200);
    expect((await request("/api/dialogue", cookie, "{}", "https://other.example")).status).toBe(403);
    expect((await request("/logout", cookie, "")).status).toBe(303);
    expect((await request("/api/narrator", cookie)).status).toBe(401);
    const again = await request("/login", "", `passcode=${passcode}`);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 13 * 60 * 60 * 1000);
    expect((await request("/api/narrator", again.headers["set-cookie"]![0].split(";")[0])).status).toBe(401);
    for (let i = 0; i < 8; i++) expect((await request("/login", "", "passcode=")).status).toBe(401);
    expect((await request("/login", "", `passcode=${passcode}`)).status).toBe(429);
    vi.setSystemTime(Date.now() + 60_001);
    expect((await request("/login", "", `passcode=${passcode}`)).status).toBe(303);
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
  const limit = cost + 0.000002;
  let ledger = new Ledger(path, limit, upstream);
  try {
    const first = ledger.provider(false)(openai, { body });
    const second = ledger.provider(true)(openai, { body });
    await expect(first).rejects.toThrow("Timed out");
    expect((await second).status).toBe(402);
    ledger.close();
    ledger = new Ledger(path, limit, upstream);
    expect((await ledger.provider(true)("https://api.exa.ai/search", { body: "{}" })).status).toBe(402);
    expect((await ledger.provider(false)(openai, { body })).status).toBe(402);
    expect(upstream).toHaveBeenCalledOnce();
  } finally {
    ledger.close();
    rmSync(root, { recursive: true, force: true });
  }
});

it("settles confirmed usage and never dispatches the same story twice", async () => {
  const response = () => Response.json({ model, usage: { input_tokens: 10, output_tokens: 10 } });
  const upstream = vi.fn<typeof fetch>().mockImplementation(async () => response());
  const ledger = new Ledger(":memory:", (cost + 0.01) / 0.6, upstream);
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
  } finally {
    ledger.close();
  }
});
