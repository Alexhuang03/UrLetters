import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { resolve } from "node:path";
import { LIMITS, type Credentials, type LetterDraft } from "../shared/api.ts";
import { checkPassword, createSessions, DUMMY_HASH, hashPassword } from "./auth.ts";
import { openDb } from "./db.ts";
import { Fail, readJson, send, sendError } from "./http.ts";
import { clientIp, createLimiter } from "./rate.ts";
import { serveStatic } from "./static.ts";

export type Options = {
  dbPath: string;
  distDir: string;
  dev?: boolean;
  trustCf?: boolean;
};

const CSP =
  "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const LETTER_COLUMNS = "title, body, signature, created_at AS createdAt";

function field(input: unknown, key: string) {
  const value = (input as Record<string, unknown> | null)?.[key];
  if (typeof value !== "string") throw new Fail("invalid_input");
  return value;
}

function credentials(input: unknown): Credentials {
  const email = field(input, "email").trim().toLowerCase();
  const password = field(input, "password");
  if (
    email.length > LIMITS.email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < LIMITS.passwordMin ||
    password.length > LIMITS.passwordMax
  ) {
    throw new Fail("invalid_input");
  }
  return { email, password };
}

function draft(input: unknown): LetterDraft {
  const title = field(input, "title").trim();
  const body = field(input, "body");
  const signature = field(input, "signature").trim();
  if (
    !title ||
    title.length > LIMITS.title ||
    !body.trim() ||
    body.length > LIMITS.body ||
    signature.length > LIMITS.signature
  ) {
    throw new Fail("invalid_input");
  }
  return { title, body, signature };
}

// CSRF: browsers always send Origin on POST and DELETE
function sameOrigin(req: IncomingMessage) {
  try {
    return new URL(req.headers.origin ?? "").host === req.headers.host;
  } catch {
    return false;
  }
}

export function createApp({ dbPath, distDir, dev = false, trustCf = false }: Options) {
  const db = openDb(dbPath);
  const sessions = createSessions(db, dev);
  const limit = createLimiter();
  const root = resolve(distDir);

  function requireUser(req: IncomingMessage) {
    const user = sessions.user(req);
    if (!user) throw new Fail("unauthorized");
    return user;
  }

  async function api(req: IncomingMessage, res: ServerResponse, path: string) {
    const { method } = req;
    if ((method === "POST" || method === "DELETE") && !sameOrigin(req)) throw new Fail("forbidden");
    const ip = clientIp(req, trustCf);

    switch (`${method} ${path}`) {
      case "POST /api/signup": {
        limit(`signup ${ip}`, 10, HOUR);
        const { email, password } = credentials(await readJson(req));
        limit(`signup ${ip} ${email}`, 5, HOUR);
        const hash = await hashPassword(password);
        const row = db
          .prepare("INSERT INTO users (email, pass) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING id")
          .get(email, hash);
        if (!row) throw new Fail("email_taken");
        sessions.start(res, row.id as number);
        return send(res, 201, { email });
      }
      case "POST /api/login": {
        limit(`login ${ip}`, 30, 15 * MINUTE);
        const { email, password } = credentials(await readJson(req));
        limit(`login ${ip} ${email}`, 10, 15 * MINUTE);
        const row = db.prepare("SELECT id, pass FROM users WHERE email = ?").get(email);
        const valid = await checkPassword(password, (row?.pass as Uint8Array) ?? DUMMY_HASH);
        if (!row || !valid) throw new Fail("invalid_credentials");
        sessions.start(res, row.id as number);
        return send(res, 200, { email });
      }
      case "POST /api/logout": {
        await readJson(req);
        sessions.end(req, res);
        return send(res, 204);
      }
      case "GET /api/me": {
        const user = sessions.user(req);
        return send(res, 200, { user: user ? { email: user.email } : null });
      }
      case "POST /api/letters": {
        const user = requireUser(req);
        limit(`letter ${ip}`, 30, HOUR);
        const { title, body, signature } = draft(await readJson(req));
        const count = db.prepare("SELECT COUNT(*) AS n FROM letters WHERE user_id = ?").get(user.id);
        if ((count!.n as number) >= LIMITS.lettersPerUser) throw new Fail("quota");
        const token = randomBytes(16).toString("base64url");
        db.prepare(
          "INSERT INTO letters (token, user_id, title, body, signature, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(token, user.id, title, body, signature, Date.now());
        return send(res, 201, { token });
      }
      case "GET /api/letters": {
        const user = requireUser(req);
        const letters = db
          .prepare(`SELECT token, ${LETTER_COLUMNS} FROM letters WHERE user_id = ? ORDER BY created_at DESC, id DESC`)
          .all(user.id);
        return send(res, 200, letters);
      }
    }

    const token = /^\/api\/letters\/([\w-]+)$/.exec(path)?.[1];
    if (token && method === "GET") {
      const letter = db.prepare(`SELECT ${LETTER_COLUMNS} FROM letters WHERE token = ?`).get(token);
      if (!letter) throw new Fail("not_found");
      return send(res, 200, letter);
    }
    if (token && method === "DELETE") {
      const user = requireUser(req);
      const { changes } = db.prepare("DELETE FROM letters WHERE token = ? AND user_id = ?").run(token, user.id);
      if (!changes) throw new Fail("not_found");
      return send(res, 204);
    }
    throw new Fail("not_found");
  }

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const path = (req.url ?? "/").split("?")[0];
    const isApi = path === "/api" || path.startsWith("/api/");

    res.setHeader("Content-Security-Policy", CSP);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (!dev) res.setHeader("Strict-Transport-Security", "max-age=31536000");
    if (isApi) res.setHeader("Cache-Control", "no-store");
    if (isApi || path.startsWith("/l/")) res.setHeader("X-Robots-Tag", "noindex");

    if (isApi) return api(req, res, path);
    if (req.method !== "GET" && req.method !== "HEAD") throw new Fail("not_found");
    return serveStatic(res, root, path, req.method === "HEAD");
  }

  const server = createServer(
    { headersTimeout: 10_000, requestTimeout: 15_000, connectionsCheckingInterval: 5_000 },
    (req, res) => {
      handle(req, res).catch((err: unknown) => {
        if (err instanceof Fail) return sendError(res, err.code);
        console.error(err); // never the request: URLs and bodies hold secrets
        if (res.headersSent) res.destroy();
        else sendError(res, "server_error");
      });
    },
  );
  server.on("close", () => db.close());
  return server;
}
