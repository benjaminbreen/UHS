import { createServer } from "node:http";
import { join } from "node:path";
import serveStatic from "serve-static";
import { handler, routes } from "./node-handler";
import { Ledger } from "./ledger";
import { overLimit } from "./rate-limit";

export function production(env = process.env, upstream = fetch, root = "dist") {
  const origin = new URL(env.UHS_ORIGIN ?? "");
  if (!env.UHS_DATA_DIR || origin.protocol !== "https:" || origin.origin !== env.UHS_ORIGIN)
    throw Error("Set UHS_ORIGIN and UHS_DATA_DIR before starting the private game.");
  const ledger = new Ledger(join(env.UHS_DATA_DIR, "usage.sqlite"), Number(env.UHS_LIMIT_USD ?? 50), upstream);
  const keys = { UHS_ORIGIN: origin.origin, OPENAI_API_KEY: env.OPENAI_API_KEY, EXA_API_KEY: env.EXA_API_KEY, UHS_WORLD_WEAVER_ENABLED: env.UHS_WORLD_WEAVER_ENABLED };
  const files = serveStatic(root, { cacheControl: false, redirect: false });
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      if (req.headers.host !== origin.host) return res.writeHead(400).end();
      const url = new URL(req.url ?? "/", origin);
      if (url.origin !== origin.origin) return res.writeHead(400).end();
      const path = url.pathname;
      const read = req.method === "GET" || req.method === "HEAD";
      if (!read && (req.method !== "POST" || req.headers.origin !== origin.origin)) return res.writeHead(403).end();
      const scenario = /^\/(-?\d{1,7})\/([^/]+)(?:\/([^/]+))?$/.exec(path);
      if (scenario) {
        url.searchParams.set("_year", scenario[1]);
        url.searchParams.set("_place", decodeURIComponent(scenario[2]));
        if (scenario[3]) url.searchParams.set("_role", decodeURIComponent(scenario[3]));
        url.pathname = "/api/og";
        req.url = url.pathname + url.search;
      }
      if (url.pathname.startsWith("/api/")) {
        if (!Object.hasOwn(routes, url.pathname)) return res.writeHead(404).end();
        req.headers["x-forwarded-host"] = origin.host;
        req.headers["x-forwarded-proto"] = "https";
        const story = url.pathname === "/api/life";
        return handler(url.pathname as keyof typeof routes, (request, route) => {
          if (story && overLimit(request, "life", 60)) return Promise.resolve(new Response(null, { status: 429 }));
          const run = () => route(request, keys, ledger.provider(story));
          return story && !read ? ledger.once(request, run) : run();
        })(req, res);
      }
      if (!read) return res.writeHead(405).end();
      files(req, res, () => {
        if (!req.headers.accept?.includes("text/html")) return res.writeHead(404).end();
        req.url = "/index.html";
        files(req, res, () => res.writeHead(404).end());
      });
    } catch {
      if (res.headersSent) return res.destroy();
      res.writeHead(400).end();
    }
  });
  server.on("close", () => ledger.close());
  return server;
}
