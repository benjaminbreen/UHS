import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { createServer, type ServerResponse } from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";
import serveStatic from "serve-static";
import { handler, routes } from "./node-handler";
import { Ledger } from "./ledger";
import { overLimit } from "./rate-limit";

const sessionName = "__Host-uhs";
const lifetime = 12 * 60 * 60;
const derive = promisify(scrypt);
const redirect = (res: ServerResponse, location: string) => {
  res.writeHead(303, { Location: location });
  res.end();
};

function login(res: ServerResponse, error = "") {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Enter · Universal History Simulator</title>
<style>
*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100svh;background:#20302d;color:#f5e5c3;font:18px/1.5 Georgia,serif;padding:1.25rem}
main{width:min(100%,22rem)}h1{font-size:2.35rem;line-height:1.08;font-weight:normal;margin:0 0 2rem}
input,button{display:block;width:100%;font:inherit;border-radius:.25rem;padding:.65rem;margin:.4rem 0 1rem;border:1px solid #b89d68}
input{background:#fff7e4;color:#202722}button{background:#efc478;color:#2a281e;cursor:pointer;font-weight:bold}small{display:block;color:#e1d3b9}
</style><main><h1>Universal History Simulator</h1>
<form method="post"><label>Passcode<input name="passcode" type="password" autocomplete="current-password" maxlength="256" required></label>
${error ? `<p role="alert">${error}</p>` : ""}
<button>Enter the game</button></form>
<small>As you explore, the game uses paid AI to write people's stories and replies. Stories can also be written locally.</small></main></html>`);
}

export function production(env = process.env, upstream = fetch, root = "dist") {
  const origin = new URL(env.UHS_ORIGIN ?? "");
  const hash = /^scrypt:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(env.UHS_PASSWORD_HASH ?? "");
  if (!hash || !env.UHS_DATA_DIR || origin.protocol !== "https:" || origin.origin !== env.UHS_ORIGIN)
    throw Error("Set UHS_ORIGIN, UHS_PASSWORD_HASH and UHS_DATA_DIR before starting the private game.");
  const salt = Buffer.from(hash[1], "hex");
  const expected = Buffer.from(hash[2], "hex");
  const sessions = new Map<string, number>();
  const ledger = new Ledger(join(env.UHS_DATA_DIR, "usage.sqlite"), Number(env.UHS_LIMIT_USD ?? 50), upstream);
  const keys = { UHS_ORIGIN: origin.origin, OPENAI_API_KEY: env.OPENAI_API_KEY, EXA_API_KEY: env.EXA_API_KEY, UHS_WORLD_WEAVER_ENABLED: env.UHS_WORLD_WEAVER_ENABLED };
  const files = serveStatic(root, { cacheControl: false, redirect: false });
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      if (req.headers.host !== origin.host) return res.writeHead(400).end();
      const url = new URL(req.url ?? "/", origin);
      if (url.origin !== origin.origin) return res.writeHead(400).end();
      const path = url.pathname;
      const token = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith(`${sessionName}=`))?.slice(sessionName.length + 1) ?? "";
      const read = req.method === "GET" || req.method === "HEAD";
      if (path !== "/login" && (sessions.get(token) ?? 0) <= Date.now()) {
        if (path.startsWith("/api/")) {
          res.writeHead(401, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "Your session expired. Sign in again." }));
        }
        return redirect(res, `/login?next=${encodeURIComponent(path + url.search)}`);
      }
      if (!read && (req.method !== "POST" || req.headers.origin !== origin.origin)) return res.writeHead(403).end();
      if (path === "/login") {
        if (read) return login(res);
        const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress);
        if (overLimit(new Request(url, { headers: { "x-forwarded-for": ip } }), "login", 8)) {
          res.statusCode = 429;
          return login(res, "Too many attempts. Wait a minute and try again.");
        }
        let body = "";
        req.setEncoding("utf8");
        for await (const part of req) {
          body += part;
          if (body.length > 3072) return res.writeHead(413).end();
        }
        const pass = new URLSearchParams(body).get("passcode");
        if (!pass || pass.length > 256 || !timingSafeEqual(expected, await derive(pass, salt, 64) as Buffer)) {
          res.statusCode = 401;
          return login(res, "That passcode didn’t match. Try again.");
        }
        const id = randomBytes(32).toString("base64url");
        const now = Date.now();
        for (const [key, expiry] of sessions) if (expiry <= now) sessions.delete(key);
        sessions.delete(token);
        sessions.set(id, now + lifetime * 1000);
        res.setHeader("Set-Cookie", `${sessionName}=${id}; Path=/; Max-Age=${lifetime}; HttpOnly; Secure; SameSite=Strict`);
        const next = url.searchParams.get("next");
        return redirect(res, next && /^\/(?![\\/])/.test(next) && !/[\x00-\x20\x7f-\uffff]/.test(next) ? next : "/");
      }
      if (path === "/logout" && !read) {
        sessions.delete(token);
        res.setHeader("Set-Cookie", `${sessionName}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict`);
        return redirect(res, "/login");
      }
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
