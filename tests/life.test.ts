import { describe, expect, it, vi } from "vitest";
import { life } from "../server/life";
import type { LifeOutline } from "../src/narrator/life";

const outline: LifeOutline = {
  name: "Hana", age: 31, year: 1350, place: "Kyoto", role: "Dyer", community: "Town",
  about: "Kept a red thread.", ties: ["A sister nearby"], real: false,
  events: ["Hana lost a batch of silk.", "She kept the stained binding cord."],
};
const request = (changes: Partial<LifeOutline> = {}, id: string = crypto.randomUUID()) =>
  new Request("https://example.com/api/life", {
    method: "POST", body: JSON.stringify({ id, outline: { ...outline, ...changes } }),
  });
const keys = { OPENAI_API_KEY: "mock", EXA_API_KEY: "mock" };
function story(words = 400) {
  const scene = "The cloth hung above the wooden bench in the shade. ";
  const paragraphs = Array<string>(4).fill(scene.repeat(Math.floor((words - 12) / 40)).trim());
  paragraphs[0] = `${outline.events.join(" ")} ${"Silk ".repeat((words - 12) % 40)}${paragraphs[0]}`;
  return paragraphs;
}
function result(paragraphs = story(), overrides = {}) {
  return Response.json({
    model: "gpt-6.3-astra", service_tier: "default", status: "completed",
    output: [{ type: "reasoning" }, { type: "message", status: "completed",
      content: [{ type: "output_text", text: JSON.stringify({ paragraphs }) }] }],
    ...overrides,
  });
}
describe("life story provider", () => {
  it("asks standard Astra once, with no storage, no search and no client id", async () => {
    const provider = vi.fn<typeof fetch>(async () => result());
    const id = crypto.randomUUID();
    const response = await life(request({}, id), keys, provider);
    expect(await response.json()).toEqual({ paragraphs: story(), sources: [], local: false });
    expect(provider).toHaveBeenCalledTimes(1);
    const [url, init] = provider.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(init?.body).not.toContain(id);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: "gpt-6.3-astra", service_tier: "default", reasoning: { effort: "low" }, store: false,
      max_output_tokens: 2000, text: { format: { type: "json_schema", strict: true } },
    });
  });
  it("rejects missing access, malformed ids and oversized input before either provider", async () => {
    const provider = vi.fn<typeof fetch>();
    expect((await life(request({ gap: "dyer" }), {}, provider)).status).toBe(503);
    expect((await life(request({}, "x-x-x-x-x"), keys, provider)).status).toBe(400);
    expect((await life(request({ age: -1 }), keys, provider)).status).toBe(400);
    expect((await life(request({ about: "雪".repeat(3400) }), keys, provider)).status).toBe(413);
    expect(provider).not.toHaveBeenCalled();
  });
  it.each([299, 300, 1000, 1001])("checks %i words of prose only", async words => {
    const response = await life(request(), keys, async () => result(story(words)));
    expect(response.ok).toBe(words >= 300 && words <= 1000);
  });
  it.each([
    { status: "incomplete" }, { output: [] }, { model: "gpt-6-luna" }, { service_tier: "fast" },
    { output: [{ type: "message", status: "completed", content: [{ type: "refusal" }] }] },
  ])("rejects unconfirmed or malformed responses: %j", async overrides => {
    expect((await life(request(), keys, async () => result(story(), overrides))).status).toBe(502);
  });
  it.each(["She was 75 years old.", "That never happened.", "Her sister died.", "Hana was a merchant.", "She had no sisters."])("rejects contradictions: %s", async claim => {
    const paragraphs = story();
    paragraphs[0] += ` ${claim}`;
    expect((await life(request(), keys, async () => result(paragraphs))).status).toBe(502);
  });
  it("requires the actual events and explicit reconstruction for real people", async () => {
    expect((await life(request({ events: ["She dyed wool instead."] }), keys, async () => result())).status).toBe(502);
    expect((await life(request({ events: [...outline.events].reverse() }), keys, async () => result())).status).toBe(502);
    expect((await life(request({ real: true }), keys, async () => result())).status).toBe(502);
  });
  it("settles a failed or aborted job without retrying the model", async () => {
    const provider = vi.fn<typeof fetch>().mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    const signal = AbortSignal.abort();
    expect((await life(new Request(request({ gap: "dyer" }), { signal }), keys, provider)).ok).toBe(false);
    expect((await life(request(), keys, provider)).ok).toBe(false);
    expect(provider).toHaveBeenCalledTimes(1);
  });
  it("coalesces a public gap across people and cites only dated, trusted context", async () => {
    const source = { title: "A dyer in Kyoto", url: "https://www.metmuseum.org/art", text: "Kyoto dyers used this vat in the 14th century." };
    const provider = vi.fn<typeof fetch>(async url => String(url).includes("exa.ai")
      ? Response.json({ results: [source, { ...source, url: "https://metmuseum.org.invalid/", text: `${source.text} Forgery` }] })
      : result());
    const [a, b] = await Promise.all([1350, 1380].map(year => life(request({ year, gap: "dyer" }), keys, provider)));
    for (const response of [a, b]) expect((await response.json()).sources).toEqual([{ title: source.title, url: source.url }]);
    expect(provider).toHaveBeenCalledTimes(3);
    const search = String(provider.mock.calls[0][1]?.body);
    for (const privateText of [outline.name, outline.about, ...outline.ties, ...outline.events]) expect(search).not.toContain(privateText);
    expect(JSON.parse(search)).toMatchObject({ type: "lite", numResults: 2, query: "Kyoto 14th century CE Dyer materials and daily work" });
    const sent = String(provider.mock.calls[1][1]?.body);
    expect(sent).toContain(source.text);
    expect(sent).not.toContain("Forgery");
  });
  it("caches misses and ignores private search terms and unrelated dates", async () => {
    const provider = vi.fn<typeof fetch>(async url => String(url).includes("exa.ai")
      ? Response.json({ results: [{ title: "London dyers", url: "https://www.britannica.com/", text: "London in the 19th century" }] })
      : result());
    for (const place of ["London", "London", "Unknown private place"]) {
      const response = await life(request({ place, gap: "Dyer" }), keys, provider);
      expect((await response.json()).sources).toEqual([]);
    }
    await life(request({ gap: "unknown private words" }), keys, provider);
    expect(provider.mock.calls.filter(([url]) => String(url).includes("exa.ai"))).toHaveLength(1);
  });
  it("keeps writing from the outline after a search timeout and does not retry", async () => {
    const provider = vi.fn<typeof fetch>(async url => {
      if (String(url).includes("exa.ai")) throw new DOMException("timed out", "TimeoutError");
      return result();
    });
    for (let i = 0; i < 2; i++) expect((await life(request({ place: "Rome", gap: "dyer" }), keys, provider)).ok).toBe(true);
    expect(provider).toHaveBeenCalledTimes(3);
  });
});
