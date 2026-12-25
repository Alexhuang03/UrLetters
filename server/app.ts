import { createHash, randomBytes, randomInt } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { resolve } from "node:path";
import {
  FONTS,
  INKS,
  LANGS,
  LIMITS,
  OPENINGS,
  PAPERS,
  PLAIN,
  PRIVACY_VERSION,
  STUCK,
  type Credentials,
  type Lang,
  type LetterDraft,
  type Look,
  type Sticker,
} from "../shared/api.ts";
import { checkPassword, createSessions, DUMMY_HASH, hashPassword } from "./auth.ts";
import type { Captcha } from "./captcha.ts";
import { openDb } from "./db.ts";
import { Fail, MAX_BODY, readJson, send, sendError } from "./http.ts";
import type { Mailer } from "./mail.ts";
import { clientIp, createLimiter } from "./rate.ts";
import { serveStatic } from "./static.ts";

export type Options = {
  dbPath: string;
  distDir: string;
  dev?: boolean;
  trustCf?: boolean;
  captcha?: Captcha;
  mailer?: Mailer; // without one, addresses are not verified
};

const CSP =
  "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
// only when Turnstile is on
const CAPTCHA_CSP = "; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CODE_TTL = 15 * MINUTE;
const CODE_TRIES = 5;
const DAY = 24 * HOUR;
// codes sent, for one mailbox and for the whole site. keep the second under the daily quota of the Brevo plan
const MAILS_PER_ADDRESS = 6;
const MAILS_PER_DAY = 250;
const LETTER_COLUMNS = "title, body, signature, cover, look, created_at AS createdAt";
// photos travel in base64: 4 characters for 3 bytes
const LETTER_BODY = MAX_BODY + LIMITS.photos * (Math.ceil(LIMITS.photo / 3) * 4 + 100);

// PLAIN and STUCK complete the letters sent before a choice existed. a stored photo is only its number
function withLook(token: string, row: Record<string, unknown>) {
  const look: Look = { ...PLAIN, ...JSON.parse(row.look as string) };
  const stickers = look.stickers.map((s) => ({
    ...STUCK,
    ...s,
    ...(s.photo !== undefined && { photo: `/api/letters/${token}/photos/${s.photo}` }),
  }));
  return { ...row, look: { ...look, stickers } };
}

function field(input: unknown, key: string) {
  const value = (input as Record<string, unknown> | null)?.[key];
  if (typeof value !== "string") throw new Fail("invalid_input");
  return value;
}

// a password being set or used to sign in
function secret(input: unknown) {
  const value = field(input, "password");
  if (value.length < LIMITS.passwordMin || value.length > LIMITS.passwordMax) throw new Fail("invalid_input");
  return value;
}

function credentials(input: unknown): Credentials {
  const email = field(input, "email").trim().toLowerCase();
  if (email.length > LIMITS.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Fail("invalid_input");
  return { email, password: secret(input) };
}

function choice<T extends string>(list: readonly T[], value: string): T {
  if (!list.includes(value as T)) throw new Fail("invalid_input");
  return value as T;
}

const whole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function sticker(input: unknown): Sticker {
  const id = field(input, "id");
  const { x, y, w, r, left, photo }: Record<string, unknown> = { ...STUCK, ...(input as object) };
  if (
    !/^[\w-]{1,20}$/.test(id) ||
    !whole(x, 0, 100) ||
    !whole(y, 0, 100) ||
    !whole(w, 5, 100) ||
    !whole(r, 10, 1000) ||
    typeof left !== "boolean" ||
    (photo !== undefined && typeof photo !== "string")
  ) {
    throw new Fail("invalid_input");
  }
  return { id, x, y, w, r, left, photo };
}

// the type is read in the bytes, whatever the sender says: this site serves them
const PICTURES = { jpeg: /^\xff\xd8\xff/, png: /^\x89PNG\r\n\x1a\n/, webp: /^RIFF[^]{4}WEBP/ };

function picture(url: string) {
  const base64 = /^data:image\/\w+;base64,([A-Za-z0-9+/]+={0,2})$/.exec(url)?.[1];
  const data = Buffer.from(base64 ?? "", "base64");
  const head = data.toString("latin1", 0, 12);
  const type = Object.entries(PICTURES).find(([, start]) => start.test(head))?.[0];
  if (!type) throw new Fail("invalid_input");
  if (data.length > LIMITS.photo) throw new Fail("too_large");
  return { type, data };
}

function look(input: unknown): Look {
  const font = choice(FONTS, field(input, "font"));
  const ink = choice(INKS, field(input, "ink"));
  const paper = choice(PAPERS, field(input, "paper"));
  const opening = choice(OPENINGS, field(input, "opening"));
  const { stickers: list } = input as Record<string, unknown>;
  if (!Array.isArray(list) || list.length > 2 * LIMITS.stickers) throw new Fail("invalid_input");
  const stickers = list.map(sticker);
  const left = stickers.filter((s) => s.left).length;
  if (
    left > LIMITS.stickers ||
    stickers.length - left > LIMITS.stickers ||
    stickers.filter((s) => s.photo !== undefined).length > LIMITS.photos
  ) {
    throw new Fail("invalid_input");
  }
  return { font, ink, paper, stickers, opening };
}

function draft(input: unknown): LetterDraft {
  const title = field(input, "title").trim();
  const body = field(input, "body");
  const signature = field(input, "signature").trim();
  const cover = field(input, "cover");
  if (
    !title ||
    title.length > LIMITS.title ||
    !body.trim() ||
    body.length > LIMITS.body ||
    signature.length > LIMITS.signature ||
    cover.length > LIMITS.cover ||
    !/^[\w-]*$/.test(cover)
  ) {
    throw new Fail("invalid_input");
  }
  return { title, body, signature, cover, look: look((input as Record<string, unknown>).look) };
}

function language(input: unknown) {
  const lang = field(input, "lang") as Lang;
  if (!LANGS.includes(lang)) throw new Fail("invalid_input");
  return lang;
}

const digest = (code: string) => createHash("sha256").update(code).digest("hex");

// CSRF: browsers always send Origin on POST and DELETE
function sameOrigin(req: IncomingMessage) {
  try {
    return new URL(req.headers.origin ?? "").host === req.headers.host;
  } catch {
    return false;
  }
}

export function createApp({ dbPath, distDir, dev = false, trustCf = false, captcha, mailer }: Options) {
  const csp = captcha ? CSP + CAPTCHA_CSP : CSP;
  const db = openDb(dbPath);
  const sessions = createSessions(db, dev);
  const limit = createLimiter();
  // apart, so that a flood of IP addresses cannot push these out. keyed by address: SQLite reuses ids
  const limitAccount = createLimiter();
  const root = resolve(distDir);

  const isVerified = (user: { verified: number }) => !mailer || user.verified === 1;

  // accounts nobody confirmed are not kept. no created_at: made while no mail could be sent, left alone
  function purgeUnverified() {
    if (!mailer) return;
    db.prepare(
      "DELETE FROM users WHERE verified = 0 AND created_at < ? AND id NOT IN (SELECT user_id FROM letters)",
    ).run(Date.now() - DAY);
  }
  purgeUnverified();
  setInterval(purgeUnverified, HOUR).unref();

  // a new code replaces the previous one
  async function sendCode(userId: number, email: string, lang: Lang) {
    // name+anything@ is one mailbox
    limitAccount(`mail ${email.replace(/\+[^@]*/, "")}`, MAILS_PER_ADDRESS, DAY);
    limitAccount("mail", MAILS_PER_DAY, DAY);
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    db.prepare("UPDATE users SET code = ?, code_expires = ?, code_tries = 0 WHERE id = ?").run(
      digest(code),
      Date.now() + CODE_TTL,
      userId,
    );
    await mailer!(email, lang, code);
  }

  // call it after readJson: while a slow body arrives, the account can go and its id be given to another
  function requireUser(req: IncomingMessage) {
    const user = sessions.user(req);
    if (!user) throw new Fail("unauthorized");
    return user;
  }

  // returns the stored hash once the password is confirmed. limited per account: a stolen session must not guess it
  async function confirm(user: { id: number; email: string }, password: string) {
    limitAccount(`account ${user.email}`, 10, 15 * MINUTE);
    const row = db.prepare("SELECT pass FROM users WHERE id = ?").get(user.id);
    const hash = (row?.pass as Uint8Array) ?? DUMMY_HASH;
    if (!(await checkPassword(password, hash))) throw new Fail("invalid_credentials");
    return hash;
  }

  // all or nothing: a letter never goes without its photos
  function saveLetter(userId: number, { title, body, signature, cover, look }: LetterDraft) {
    const photos: ReturnType<typeof picture>[] = [];
    const stickers = look.stickers.map((s) =>
      s.photo === undefined ? s : { ...s, photo: String(photos.push(picture(s.photo)) - 1) },
    );
    const owned = db
      .prepare("SELECT COUNT(*) AS n FROM photos JOIN letters ON letters.id = letter_id WHERE user_id = ?")
      .get(userId);
    if (photos.length && (owned!.n as number) + photos.length > LIMITS.photosPerUser) throw new Fail("photo_quota");
    const token = randomBytes(16).toString("base64url");
    db.exec("BEGIN");
    try {
      const { id } = db
        .prepare(
          "INSERT INTO letters (token, user_id, title, body, signature, cover, look, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
        )
        .get(token, userId, title, body, signature, cover, JSON.stringify({ ...look, stickers }), Date.now())!;
      const add = db.prepare("INSERT INTO photos (letter_id, n, type, data) VALUES (?, ?, ?, ?)");
      photos.forEach(({ type, data }, n) => add.run(id, n, type, data));
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
    return token;
  }

  async function requireHuman(input: unknown) {
    if (!captcha) return;
    const token = (input as { captcha?: unknown }).captcha;
    if (typeof token !== "string" || !token || token.length > LIMITS.captcha || !(await captcha.verify(token))) {
      throw new Fail("captcha_failed");
    }
  }

  async function api(req: IncomingMessage, res: ServerResponse, path: string) {
    const { method } = req;
    if ((method === "POST" || method === "DELETE") && !sameOrigin(req)) throw new Fail("forbidden");
    const ip = clientIp(req, trustCf);

    switch (`${method} ${path}`) {
      case "POST /api/signup": {
        limit(`signup ${ip}`, 10, HOUR);
        const input = await readJson(req);
        const { email, password } = credentials(input);
        const lang = language(input);
        // kept as proof that the current privacy policy was accepted
        if (field(input, "privacy") !== PRIVACY_VERSION) throw new Fail("invalid_input");
        limit(`signup ${ip} ${email}`, 5, HOUR);
        // checked before hashing, so that bots cost nothing
        await requireHuman(input);
        const hash = await hashPassword(password);
        const now = Date.now();
        // an account nobody confirmed does not hold the address against its owner
        if (mailer) {
          db.prepare(
            "DELETE FROM users WHERE email = ? AND verified = 0 AND created_at IS NOT NULL AND id NOT IN (SELECT user_id FROM letters)",
          ).run(email);
        }
        const row = db
          .prepare(
            "INSERT INTO users (email, pass, created_at, privacy, privacy_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id",
          )
          .get(email, hash, mailer ? now : null, PRIVACY_VERSION, now);
        if (!row) throw new Fail("email_taken");
        sessions.start(res, row.id as number);
        // a failed send is not fatal: the visitor can ask for another code
        if (mailer) await sendCode(row.id as number, email, lang).catch((err) => console.error(err));
        return send(res, 201, { email, verified: !mailer });
      }
      case "POST /api/login": {
        limit(`login ${ip}`, 30, 15 * MINUTE);
        const { email, password } = credentials(await readJson(req));
        limit(`login ${ip} ${email}`, 10, 15 * MINUTE);
        const row = db.prepare("SELECT id, pass, verified FROM users WHERE email = ?").get(email);
        const valid = await checkPassword(password, (row?.pass as Uint8Array) ?? DUMMY_HASH);
        if (!row || !valid) throw new Fail("invalid_credentials");
        // password changed or account deleted while hashing: no session
        if (!db.prepare("SELECT 1 FROM users WHERE id = ? AND pass = ?").get(row.id, row.pass)) {
          throw new Fail("invalid_credentials");
        }
        sessions.start(res, row.id as number);
        return send(res, 200, { email, verified: isVerified(row as { verified: number }) });
      }
      case "POST /api/logout": {
        await readJson(req);
        sessions.end(req, res);
        return send(res, 204);
      }
      case "POST /api/verify": {
        const code = field(await readJson(req), "code");
        const user = requireUser(req);
        limitAccount(`verify ${user.email}`, 10, 15 * MINUTE);
        // counts the try and reads the code in one statement
        const row = db
          .prepare("UPDATE users SET code_tries = code_tries + 1 WHERE id = ? AND code_tries < ? AND code_expires > ? RETURNING code")
          .get(user.id, CODE_TRIES, Date.now());
        if (row?.code !== digest(code)) throw new Fail("wrong_code");
        db.prepare("UPDATE users SET verified = 1, code = NULL, code_expires = NULL WHERE id = ?").run(user.id);
        return send(res, 204);
      }
      case "POST /api/verify/resend": {
        const lang = language(await readJson(req));
        const user = requireUser(req);
        if (!isVerified(user)) {
          limitAccount(`resend ${user.email}`, 3, HOUR);
          limit(`resend ${ip}`, 10, HOUR);
          await sendCode(user.id, user.email, lang);
        }
        return send(res, 204);
      }
      case "POST /api/account/password": {
        const input = await readJson(req);
        const user = requireUser(req);
        const next = secret(input);
        const old = await confirm(user, field(input, "current"));
        const hash = await hashPassword(next);
        // compare and swap: never overwrite a concurrent change
        const { changes } = db.prepare("UPDATE users SET pass = ? WHERE id = ? AND pass = ?").run(hash, user.id, old);
        if (!changes) throw new Fail("invalid_credentials");
        // signs out every other device
        db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
        sessions.start(res, user.id);
        return send(res, 204);
      }
      case "POST /api/account/delete": {
        const input = await readJson(req);
        const user = requireUser(req);
        const old = await confirm(user, field(input, "password"));
        // letters and sessions go with the row (ON DELETE CASCADE)
        const { changes } = db.prepare("DELETE FROM users WHERE id = ? AND pass = ?").run(user.id, old);
        if (!changes) throw new Fail("invalid_credentials");
        sessions.end(req, res);
        return send(res, 204);
      }
      case "GET /api/config":
        return send(res, 200, { captchaSiteKey: captcha?.siteKey ?? null });
      case "GET /api/me": {
        const user = sessions.user(req);
        return send(res, 200, { user: user ? { email: user.email, verified: isVerified(user) } : null });
      }
      case "POST /api/letters": {
        // before reading too: only a confirmed account may send a body this large
        if (!isVerified(requireUser(req))) throw new Fail("unverified");
        limit(`letter ${ip}`, 30, HOUR);
        const input = await readJson(req, LETTER_BODY);
        const user = requireUser(req);
        if (!isVerified(user)) throw new Fail("unverified");
        const letter = draft(input);
        const count = db.prepare("SELECT COUNT(*) AS n FROM letters WHERE user_id = ?").get(user.id);
        if ((count!.n as number) >= LIMITS.lettersPerUser) throw new Fail("quota");
        return send(res, 201, { token: saveLetter(user.id, letter) });
      }
      case "GET /api/letters": {
        const user = requireUser(req);
        const letters = db
          .prepare(`SELECT token, ${LETTER_COLUMNS} FROM letters WHERE user_id = ? ORDER BY created_at DESC, id DESC`)
          .all(user.id);
        return send(res, 200, letters.map((letter) => withLook(letter.token as string, letter)));
      }
    }

    const photo = /^\/api\/letters\/([\w-]+)\/photos\/(\d{1,2})$/.exec(path);
    if (photo && method === "GET") {
      const row = db
        .prepare("SELECT type, data FROM photos JOIN letters ON letters.id = letter_id WHERE token = ? AND n = ?")
        .get(photo[1]!, Number(photo[2]));
      if (!row) throw new Fail("not_found");
      const data = row.data as Uint8Array;
      res.writeHead(200, { "Content-Type": `image/${row.type}`, "Content-Length": data.length });
      return void res.end(data);
    }
    const token = /^\/api\/letters\/([\w-]+)$/.exec(path)?.[1];
    if (token && method === "GET") {
      const letter = db.prepare(`SELECT ${LETTER_COLUMNS} FROM letters WHERE token = ?`).get(token);
      if (!letter) throw new Fail("not_found");
      return send(res, 200, withLook(token, letter));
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

    res.setHeader("Content-Security-Policy", csp);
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
    // time for a letter full of photos on a slow phone
    { headersTimeout: 10_000, requestTimeout: 60_000, connectionsCheckingInterval: 5_000 },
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
