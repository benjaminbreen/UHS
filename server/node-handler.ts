import { timeArrival } from "./time-arrival";
import { taskLore } from "./task-lore";
import type { IncomingMessage, ServerResponse } from "node:http";
import { worldWeaver } from "./world-weaver";
import { narrator } from "./narrator";
import { dialogue } from "./dialogue";
import { life } from "./life";
import { jevRoute } from "./jev";
import { education } from "./edu";
import { craft } from "./craft";
import { og } from "./og";
type Route = (request: Request, env: NodeJS.ProcessEnv, provider: typeof fetch) => Promise<Response>;
export const routes = {
  "/api/edu": [(request, env = process.env) => education(request, env), 100000],
  "/api/time-arrival": [timeArrival, 6000],
  "/api/task-lore": [taskLore, 3000],
  "/api/world-weaver": [worldWeaver, 12000],
  "/api/narrator": [narrator, 32000],
  "/api/dialogue": [dialogue, 10000],
  "/api/life": [life, 12000],
  "/api/jev": [jevRoute, 16000],
  "/api/craft": [craft, 2000],
  "/api/og": [og, 2000],
} satisfies Record<string, [Route, number]>;
export function handler(path: keyof typeof routes, run?: (request: Request, route: Route) => Promise<Response>) {
  const [route, limit] = routes[path];
  return async (
    req: IncomingMessage & { body?: unknown },
    res: ServerResponse,
  ) => {
    try {
      let body = "";
      if (req.method !== "GET" && req.method !== "HEAD") {
        if (req.body !== undefined)
          body =
            typeof req.body === "string" ? req.body : JSON.stringify(req.body);
        else {
          req.setEncoding("utf8");
          for await (const chunk of req) {
            body += chunk;
            if (Buffer.byteLength(body) > limit) break;
          }
        }
        if (Buffer.byteLength(body) > limit) {
          res.writeHead(413, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Request is too long." }));
          return;
        }
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers))
        if (value)
          headers.set(key, Array.isArray(value) ? value.join(",") : value);
      const abort = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) abort.abort();
      });
      const query = new URL(req.url ?? path, "http://localhost").search;
      const request = new Request(`http://localhost${path}${query}`, {
        method: req.method,
        headers,
        ...(body ? { body } : {}),
        signal: abort.signal,
      });
      const result = run ? await run(request, route) : await route(request);
      res.writeHead(result.status, { ...Object.fromEntries(result.headers), "Cache-Control": "private, no-store" });
      if (result.body) for await (const chunk of result.body as unknown as AsyncIterable<Uint8Array>) res.write(chunk);
      res.end();
    } catch {
      if (res.headersSent) return res.destroy();
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Could not read the request." }));
    }
  };
}
export const handleEdu = handler("/api/edu");
export const handleTimeArrival = handler("/api/time-arrival");
export const handleTaskLore = handler("/api/task-lore");
export const handleWorldWeaver = handler("/api/world-weaver");
export const handleNarrator = handler("/api/narrator");
export const handleDialogue = handler("/api/dialogue");
export const handleLife = handler("/api/life");
export const handleJev = handler("/api/jev");
export const handleCraft = handler("/api/craft");
export const handleOg = handler("/api/og");
