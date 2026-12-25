import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { LIMITS, PLAIN, PRIVACY_VERSION } from "../shared/api.ts";
import { createApp, type Options } from "./app.ts";
import { turnstile } from "./captcha.ts";
import { brevo } from "./mail.ts";

const PASSWORD = "correct horse battery";
const CONSENT = { privacy: PRIVACY_VERSION, lang: "fr" };
const ALICE = { email: "alice@example.com", password: PASSWORD, ...CONSENT };
const BOB = { email: "bob@example.com", password: PASSWORD, ...CONSENT };
const LETTER = {
  title: "Hello",
  body: "Dear you,\n\nSee you soon.",
  signature: "A.",
  cover: "collines",
  look: { font: "hand", ink: "blue", paper: "kraft", stickers: [{ id: "cat", x: 20, y: 80, w: 22, r: 100, left: false }], opening: "gift" },
};
const url = (type: string, data: Buffer) => `data:image/${type};base64,${data.toString("base64")}`;
const WEBP = Buffer.from("RIFF\0\0\0\0WEBPVP8 pixels");
const withPhotos = (...photos: unknown[]) => ({
  ...LETTER,
  look: { ...LETTER.look, stickers: photos.map((photo) => ({ id: "photo", x: 50, y: 50, w: 60, r: 75, left: true, photo })) },
});

async function start(t: TestContext, options: Partial<Options> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "urletters-"));
  const distDir = join(dir, "dist");
  mkdirSync(join(distDir, "assets"), { recursive: true });
  writeFileSync(join(distDir, "index.html"), "<!doctype html>INDEX");
  writeFileSync(join(distDir, "assets", "app.js"), "APP");
  writeFileSync(join(dir, "secret.txt"), "SECRET");
  const dbPath = join(dir, "data", "test.db");

  const server = createApp({ dbPath, distDir, ...options });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
    rmSync(dir, { recursive: true, force: true });
  });

  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;

  // one cookie jar per client
  function client() {
    let cookie = "";
    return async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const res = await fetch(base + path, {
        method,
        headers: {
          Origin: base,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
      });
      const setCookie = res.headers.get("set-cookie") ?? "";
      if (setCookie) cookie = setCookie.split(";")[0];
      const text = await res.text();
      const json = res.headers.get("content-type")?.startsWith("application/json");
      return { status: res.status, headers: res.headers, setCookie, cookie, body: json ? JSON.parse(text) : text };
    };
  }

  // fetch would normalise dot segments, so send the path untouched
  function raw(path: string, method = "GET") {
    return new Promise<{ status: number; body: string }>((done, fail) => {
      request({ host: "127.0.0.1", port, path, method }, (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => done({ status: res.statusCode!, body }));
      })
        .on("error", fail)
        .end();
    });
  }

  function sql(query: string) {
    const db = new DatabaseSync(dbPath);
    try {
      return db.prepare(query).all();
    } finally {
      db.close();
    }
  }

  return { base, client, raw, sql };
}

test("signup, me, logout, login", async (t) => {
  const { client, sql } = await start(t);
  const api = client();

  assert.deepEqual((await api("GET", "/api/me")).body, { user: null });

  const signup = await api("POST", "/api/signup", { ...ALICE, email: "  Alice@Example.COM " });
  assert.equal(signup.status, 201);
  assert.deepEqual(signup.body, { email: ALICE.email, verified: true });
  assert.match(signup.setCookie, /^__Host-sid=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Secure; Max-Age=2592000$/);
  assert.deepEqual((await api("GET", "/api/me")).body, { user: { email: ALICE.email, verified: true } });

  // neither the password nor the session token is stored as is
  const [user] = sql("SELECT pass FROM users");
  assert.ok(!Buffer.from(user.pass as Uint8Array).includes(PASSWORD));
  const [session] = sql("SELECT hash FROM sessions");
  assert.equal((session.hash as Uint8Array).length, 32);
  assert.notEqual(Buffer.from(session.hash as Uint8Array).toString("base64url"), signup.cookie.split("=")[1]);

  const logout = await api("POST", "/api/logout", {});
  assert.equal(logout.status, 204);
  assert.match(logout.setCookie, /Max-Age=0/);
  assert.equal(sql("SELECT * FROM sessions").length, 0);
  const replay = await client()("GET", "/api/me", undefined, { Cookie: signup.cookie });
  assert.deepEqual(replay.body, { user: null });

  const login = await api("POST", "/api/login", ALICE);
  assert.equal(login.status, 200);
  assert.deepEqual(login.body, { email: ALICE.email, verified: true });
  assert.deepEqual((await api("GET", "/api/me")).body, { user: { email: ALICE.email, verified: true } });
});

test("expired sessions are refused and purged", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  sql("UPDATE sessions SET expires_at = 1");

  assert.deepEqual((await api("GET", "/api/me")).body, { user: null });
  assert.equal((await api("POST", "/api/letters", LETTER)).status, 401);
  await client()("POST", "/api/login", ALICE);
  assert.equal(sql("SELECT * FROM sessions").length, 1);
});

test("duplicate email", async (t) => {
  const { client } = await start(t);
  await client()("POST", "/api/signup", ALICE);
  const again = await client()("POST", "/api/signup", { ...ALICE, email: " ALICE@example.com" });
  assert.equal(again.status, 409);
  assert.deepEqual(again.body, { error: "email_taken" });
  assert.equal(again.setCookie, "");
});

test("bad password and unknown email look the same", async (t) => {
  const { client } = await start(t);
  await client()("POST", "/api/signup", ALICE);
  for (const attempt of [{ ...ALICE, password: "wrong password!" }, BOB]) {
    const res = await client()("POST", "/api/login", attempt);
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { error: "invalid_credentials" });
    assert.equal(res.setCookie, "");
  }
});

test("letter create, list, read, delete", async (t) => {
  const { client } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);

  const first = await api("POST", "/api/letters", LETTER);
  assert.equal(first.status, 201);
  assert.match(first.body.token, /^[\w-]{22}$/);
  const second = await api("POST", "/api/letters", { ...LETTER, title: "Second", signature: "" });

  const list = await api("GET", "/api/letters");
  assert.deepEqual(
    list.body.map((l: { token: string }) => l.token),
    [second.body.token, first.body.token],
  );
  assert.deepEqual(Object.keys(list.body[0]).sort(), ["body", "cover", "createdAt", "look", "signature", "title", "token"]);

  const read = await client()("GET", `/api/letters/${first.body.token}`);
  assert.equal(read.status, 200);
  const { createdAt, ...rest } = read.body;
  assert.deepEqual(rest, LETTER);
  assert.ok(Math.abs(Date.now() - createdAt) < 60_000);

  assert.equal((await api("DELETE", `/api/letters/${first.body.token}`)).status, 204);
  assert.equal((await api("GET", `/api/letters/${first.body.token}`)).status, 404);
  assert.equal((await api("DELETE", `/api/letters/${first.body.token}`)).status, 404);
  assert.equal((await api("GET", "/api/letters")).body.length, 1);
});

test("only the owner can delete or list a letter", async (t) => {
  const { client } = await start(t);
  const alice = client();
  const bob = client();
  await alice("POST", "/api/signup", ALICE);
  await bob("POST", "/api/signup", BOB);
  const { token } = (await alice("POST", "/api/letters", LETTER)).body;

  const res = await bob("DELETE", `/api/letters/${token}`);
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: "not_found" });
  assert.deepEqual((await bob("GET", "/api/letters")).body, []);
  assert.equal((await alice("GET", `/api/letters/${token}`)).status, 200);
});

test("session required", async (t) => {
  const { client } = await start(t);
  const api = client();
  for (const res of [
    await api("POST", "/api/letters", LETTER),
    await api("GET", "/api/letters"),
    await api("DELETE", "/api/letters/abc"),
  ]) {
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { error: "unauthorized" });
  }
});

test("letter quota", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  sql(`
    WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 200)
    INSERT INTO letters (token, user_id, title, body, signature, created_at)
    SELECT 't' || i, (SELECT id FROM users), 'x', 'x', '', i FROM n
  `);
  const res = await api("POST", "/api/letters", LETTER);
  assert.equal(res.status, 409);
  assert.deepEqual(res.body, { error: "quota" });
});

test("POST and DELETE need a matching Origin", async (t) => {
  const { client } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const { token } = (await api("POST", "/api/letters", LETTER)).body;

  for (const Origin of ["", "null", "https://evil.example", "http://127.0.0.1:1"]) {
    for (const res of [
      await api("POST", "/api/letters", LETTER, { Origin }),
      await api("DELETE", `/api/letters/${token}`, undefined, { Origin }),
      await api("POST", "/api/logout", {}, { Origin }),
    ]) {
      assert.equal(res.status, 403);
      assert.deepEqual(res.body, { error: "forbidden" });
    }
  }
  assert.equal((await api("GET", "/api/letters")).body.length, 1);
});

test("oversize body", async (t) => {
  const { client, base } = await start(t);
  const huge = JSON.stringify({ ...ALICE, pad: "x".repeat(40_000) });
  const sized = await client()("POST", "/api/signup", huge);
  assert.equal(sized.status, 413);
  assert.deepEqual(sized.body, { error: "too_large" });

  // chunked: no Content-Length to go by
  const chunked = await fetch(`${base}/api/signup`, {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: new Blob([huge]).stream(),
    duplex: "half",
  } as RequestInit);
  assert.equal(chunked.status, 413);
});

test("the longest allowed letter fits under the body cap", async (t) => {
  const { client } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const look = { font: "script", ink: "purple", paper: "parchment", stickers: [true, false].flatMap((left) => Array(12).fill({ id: "x".repeat(20), x: 100, y: 100, w: 100, r: 1000, left })), opening: "envelope" };
  const photo = url("webp", Buffer.concat([WEBP, Buffer.alloc(LIMITS.photo - WEBP.length)]));
  look.stickers.splice(0, LIMITS.photos, ...look.stickers.slice(0, LIMITS.photos).map((s) => ({ ...s, photo })));
  // control characters are the worst case once JSON-escaped
  const worst = { title: "é".repeat(80), body: `a${"\u0001".repeat(4999)}`, signature: "é".repeat(60), cover: "x".repeat(40), look };
  assert.equal((await api("POST", "/api/letters", worst)).status, 201);
});

test("invalid input", async (t) => {
  const { client } = await start(t);
  const api = client();
  const signups = [
    "not json",
    "null",
    "[]",
    {},
    { email: 1, password: PASSWORD },
    { email: "no-at-sign", password: PASSWORD },
    { email: `${"a".repeat(250)}@b.co`, password: PASSWORD },
  ];
  for (const input of signups) {
    const res = await client()("POST", "/api/signup", input, {});
    assert.equal(res.status, 400, JSON.stringify(input));
    assert.deepEqual(res.body, { error: "invalid_input" });
  }
  for (const password of ["short", "x".repeat(129), ["x".repeat(12)]]) {
    assert.equal((await client()("POST", "/api/login", { ...ALICE, password })).status, 400);
  }
  const form = await api("POST", "/api/login", ALICE, { "Content-Type": "text/plain" });
  assert.equal(form.status, 400);

  await api("POST", "/api/signup", ALICE);
  const letters = [
    { ...LETTER, title: "   " },
    { ...LETTER, title: "x".repeat(81) },
    { ...LETTER, body: "" },
    { ...LETTER, body: "x".repeat(5001) },
    { ...LETTER, signature: "x".repeat(61) },
    { ...LETTER, signature: undefined },
    { ...LETTER, cover: undefined },
    { ...LETTER, cover: "x".repeat(41) },
    { ...LETTER, cover: "https://evil.test/a.png" },
    { ...LETTER, look: undefined },
    { ...LETTER, look: null },
    { ...LETTER, look: { ...LETTER.look, font: "url(https://evil.test)" } },
    { ...LETTER, look: { ...LETTER.look, ink: "#fff" } },
    { ...LETTER, look: { ...LETTER.look, paper: ["plain"] } },
    { ...LETTER, look: { ...LETTER.look, opening: undefined } },
    { ...LETTER, look: { ...LETTER.look, opening: "../gift" } },
    { ...LETTER, look: { ...LETTER.look, stickers: "cat" } },
    { ...LETTER, look: { ...LETTER.look, stickers: Array(13).fill({ id: "cat", x: 1, y: 1 }) } },
    { ...LETTER, look: { ...LETTER.look, stickers: [null] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "../cat", x: 1, y: 1 }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: "1", y: 1 }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: 1.5, y: 1 }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: 1, y: 101 }] } },
    { ...LETTER, body: 5 },
  ];
  for (const input of letters) {
    assert.equal((await api("POST", "/api/letters", input)).status, 400, JSON.stringify(input).slice(0, 80));
  }
  assert.equal((await api("GET", "/api/unknown")).status, 404);
});

test("invalid stickers and photos", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const letters = [
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: 1, y: 1, w: 101 }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: 1, y: 1, r: "100" }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: [{ id: "cat", x: 1, y: 1, left: 1 }] } },
    { ...LETTER, look: { ...LETTER.look, stickers: Array(13).fill({ id: "cat", x: 1, y: 1, left: true }) } },
    withPhotos(...Array(LIMITS.photos + 1).fill(url("webp", WEBP))),
    withPhotos(5),
    withPhotos("https://evil.test/a.webp"),
    withPhotos("0"),
    withPhotos(url("webp", Buffer.from("<svg onload=alert(1)>"))),
    withPhotos(`${url("webp", WEBP)}" onerror="`),
  ];
  for (const input of letters) {
    const res = await api("POST", "/api/letters", input);
    assert.deepEqual([res.status, res.body], [400, { error: "invalid_input" }], JSON.stringify(input.look.stickers[0]));
  }
  assert.equal(sql("SELECT * FROM letters").length, 0);
});

test("login is rate limited per IP and email", async (t) => {
  const { client } = await start(t);
  const api = client();
  for (let i = 0; i < 10; i++) assert.equal((await api("POST", "/api/login", ALICE)).status, 401);
  const res = await api("POST", "/api/login", ALICE);
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, { error: "rate_limited" });
  // another email is still allowed; CF-Connecting-IP is ignored by default
  assert.equal((await api("POST", "/api/login", BOB)).status, 401);
  assert.equal((await api("POST", "/api/login", ALICE, { "CF-Connecting-IP": "203.0.113.9" })).status, 429);
});

test("signup and login are rate limited per client IP behind Cloudflare", async (t) => {
  const { client } = await start(t, { trustCf: true });
  const api = client();
  const from = (ip: string) => ({ "CF-Connecting-IP": ip });
  // invalid bodies count too, and cost no hashing
  for (let i = 0; i < 10; i++) assert.equal((await api("POST", "/api/signup", {}, from("2001:db8::1"))).status, 400);
  assert.equal((await api("POST", "/api/signup", {}, from("2001:db8::1"))).status, 429);
  assert.equal((await api("POST", "/api/signup", {}, from("2001:db8:0:0:ffff::2"))).status, 429, "same /64");
  assert.equal((await api("POST", "/api/signup", {}, from("2001:db8:0:1::1"))).status, 400);
  assert.equal((await api("POST", "/api/signup", {}, from("203.0.113.9"))).status, 400);

  for (let i = 0; i < 30; i++) await api("POST", "/api/login", {}, from("203.0.113.9"));
  assert.equal((await api("POST", "/api/login", {}, from("203.0.113.9"))).status, 429);
});

test("a login flood from many addresses is refused, not queued without bound", async (t) => {
  const { client } = await start(t, { trustCf: true });
  const login = (i: number) => client()("POST", "/api/login", ALICE, { "CF-Connecting-IP": `203.0.113.${i}` });
  const statuses = (await Promise.all(Array.from({ length: 60 }, (_, i) => login(i)))).map((res) => res.status);

  assert.ok(statuses.every((status) => status === 401 || status === 429), String(statuses));
  assert.ok(statuses.includes(429));
  assert.ok(statuses.filter((status) => status === 401).length >= 18, "2 hashing + 16 waiting");
  assert.equal((await login(200)).status, 401, "slots are given back");
});

test("letter creation is rate limited", async (t) => {
  const { client } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  for (let i = 0; i < 30; i++) assert.equal((await api("POST", "/api/letters", LETTER)).status, 201);
  assert.equal((await api("POST", "/api/letters", LETTER)).status, 429);
});

test("static files, SPA fallback and path traversal", async (t) => {
  const { raw } = await start(t);

  for (const path of ["/", "/ecrire", "/mes-lettres", "/l/abc_-123", "/ecrire?x=../y.js"]) {
    assert.deepEqual(await raw(path), { status: 200, body: "<!doctype html>INDEX" }, path);
  }
  assert.deepEqual(await raw("/assets/app.js"), { status: 200, body: "APP" });
  assert.deepEqual(await raw("/assets/app.js", "HEAD"), { status: 200, body: "" });
  assert.equal((await raw("/assets/missing.js")).status, 404);
  assert.equal((await raw("/favicon.ico")).status, 404);
  assert.equal((await raw("/ecrire", "PUT")).status, 404);

  for (const path of [
    "/../secret.txt",
    "/%2e%2e/secret.txt",
    "/..%2fsecret.txt",
    "/..%5csecret.txt",
    "/assets/..%2f..%2fsecret.txt",
    "/assets/../../secret.txt",
    "//..//secret.txt",
    "/%00.txt",
    "/..%2f..%2fetc",
  ]) {
    const res = await raw(path);
    assert.equal(res.status, 404, path);
    assert.ok(!res.body.includes("SECRET"), path);
  }
  for (const path of ["/%", "/%E0%A4%A", "/l/%zz"]) assert.equal((await raw(path)).status, 400, path);
  assert.equal((await raw("/")).status, 200, "still up");
});

test("security headers", async (t) => {
  const { client } = await start(t);
  const api = client();
  for (const path of ["/", "/l/abc", "/assets/app.js", "/nope.png", "/api/me", "/api/nope"]) {
    const { headers } = await api("GET", path);
    assert.equal(
      headers.get("content-security-policy"),
      "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      path,
    );
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "no-referrer", path);
    assert.equal(headers.get("strict-transport-security"), "max-age=31536000", path);
    const hidden = path.startsWith("/api/") || path.startsWith("/l/");
    assert.equal(headers.get("x-robots-tag"), hidden ? "noindex" : null, path);
    if (path.startsWith("/api/")) assert.equal(headers.get("cache-control"), "no-store", path);
  }
});

test("dev mode drops Secure, __Host- and HSTS", async (t) => {
  const { client } = await start(t, { dev: true });
  const res = await client()("POST", "/api/signup", ALICE);
  assert.match(res.setCookie, /^sid=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000$/);
  assert.equal(res.headers.get("strict-transport-security"), null);
});

test("password change ends other sessions", async (t) => {
  const { client } = await start(t);
  const phone = client();
  const laptop = client();
  await phone("POST", "/api/signup", ALICE);
  await laptop("POST", "/api/login", ALICE);
  const next = "a brand new passphrase";

  const wrong = await phone("POST", "/api/account/password", { current: "not the password", password: next });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error, "invalid_credentials");
  assert.equal((await phone("POST", "/api/account/password", { current: PASSWORD, password: "short" })).status, 400);

  const done = await phone("POST", "/api/account/password", { current: PASSWORD, password: next });
  assert.equal(done.status, 204);
  assert.deepEqual((await phone("GET", "/api/me")).body, { user: { email: ALICE.email, verified: true } });
  assert.deepEqual((await laptop("GET", "/api/me")).body, { user: null });
  assert.equal((await client()("POST", "/api/login", ALICE)).status, 401);
  assert.equal((await client()("POST", "/api/login", { ...ALICE, password: next })).status, 200);
});

test("account deletion removes user, sessions and letters", async (t) => {
  const { client, sql } = await start(t);
  const alice = client();
  const bob = client();
  await alice("POST", "/api/signup", ALICE);
  await bob("POST", "/api/signup", BOB);
  const { token } = (await alice("POST", "/api/letters", LETTER)).body;
  await bob("POST", "/api/letters", LETTER);

  assert.equal((await alice("POST", "/api/account/delete", { password: "not the password" })).status, 401);
  const gone = await alice("POST", "/api/account/delete", { password: PASSWORD });
  assert.equal(gone.status, 204);
  assert.match(gone.setCookie, /Max-Age=0/);

  assert.equal((await client()("GET", `/api/letters/${token}`)).status, 404);
  assert.equal((await client()("POST", "/api/login", ALICE)).status, 401);
  assert.deepEqual(
    ["users", "sessions", "letters"].map((table) => sql(`SELECT * FROM ${table}`).length),
    [1, 1, 1],
  );
});

test("account routes need a session, same origin, and are rate limited", async (t) => {
  const { client } = await start(t);
  const api = client();
  assert.equal((await client()("POST", "/api/account/delete", { password: PASSWORD })).status, 401);
  await api("POST", "/api/signup", ALICE);

  const foreign = await api("POST", "/api/account/delete", { password: PASSWORD }, { Origin: "http://evil.test" });
  assert.equal(foreign.status, 403);

  const statuses = [];
  for (let i = 0; i < 11; i++) {
    statuses.push((await api("POST", "/api/account/delete", { password: "not the password" })).status);
  }
  assert.deepEqual(statuses, [...Array(10).fill(401), 429]);
});

test("a database without covers and looks is upgraded", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "urletters-old-"));
  const path = join(dir, "old.db");
  const old = new DatabaseSync(path);
  old.exec("CREATE TABLE letters (id INTEGER PRIMARY KEY, token TEXT, user_id INTEGER, title TEXT, body TEXT, signature TEXT, created_at INTEGER)");
  old.exec("INSERT INTO letters (token, title, body, signature) VALUES ('old', 'Hello', 'Dear you', '')");
  old.close();
  const server = createApp({ dbPath: path, distDir: dir });
  server.emit("close");
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const db = new DatabaseSync(path);
  const letter = db.prepare("SELECT cover, look FROM letters").get()!;
  db.close();
  assert.equal(letter.cover, "");
  assert.deepEqual(JSON.parse(letter.look as string), PLAIN);
});

test("photos are kept with their letter, and go with it", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  // the type comes from the bytes, not from the sender
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const { token } = (await api("POST", "/api/letters", withPhotos(url("webp", WEBP), url("html", jpeg)))).body;

  const { look } = (await client()("GET", `/api/letters/${token}`)).body;
  const paths = look.stickers.map((s: { photo: string }) => s.photo);
  assert.deepEqual(paths, [0, 1].map((n) => `/api/letters/${token}/photos/${n}`));
  assert.deepEqual((await api("GET", "/api/letters")).body[0].look, look);

  const first = await client()("GET", paths[0]);
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("content-type"), "image/webp");
  assert.equal(first.headers.get("x-content-type-options"), "nosniff");
  assert.equal(first.headers.get("cache-control"), "no-store");
  assert.equal(first.body, WEBP.toString());
  assert.equal((await client()("GET", paths[1])).headers.get("content-type"), "image/jpeg");
  for (const path of [`/api/letters/${token}/photos/2`, `/api/letters/${"x".repeat(22)}/photos/0`, `/api/letters/${token}/photos/-1`]) {
    assert.equal((await client()("GET", path)).status, 404);
  }

  await api("DELETE", `/api/letters/${token}`);
  assert.equal((await client()("GET", paths[0])).status, 404);
  await api("POST", "/api/letters", withPhotos(url("webp", WEBP)));
  assert.equal(sql("SELECT * FROM photos").length, 1);
  await api("POST", "/api/account/delete", { password: PASSWORD });
  assert.equal(sql("SELECT * FROM photos").length, 0);
});

test("a photo too large or past the quota is refused, and leaves nothing behind", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const large = await api("POST", "/api/letters", withPhotos(url("webp", Buffer.concat([WEBP, Buffer.alloc(LIMITS.photo)]))));
  assert.equal(large.status, 413);
  assert.deepEqual(large.body, { error: "too_large" });
  assert.equal(sql("SELECT * FROM letters").length, 0);

  await api("POST", "/api/letters", withPhotos(url("webp", WEBP)));
  sql(`WITH RECURSIVE k(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM k WHERE n < ${LIMITS.photosPerUser - 1})
       INSERT INTO photos SELECT id, n, 'webp', x'00' FROM letters, k`);
  const full = await api("POST", "/api/letters", withPhotos(url("webp", WEBP)));
  assert.equal(full.status, 409);
  assert.deepEqual(full.body, { error: "photo_quota" });
  assert.equal((await api("POST", "/api/letters", LETTER)).status, 201);
});

test("only a signed-in account may send a large body", async (t) => {
  const { client } = await start(t);
  const letter = withPhotos(...Array(3).fill(url("webp", Buffer.concat([WEBP, Buffer.alloc(100_000)]))));
  assert.equal((await client()("POST", "/api/letters", letter)).status, 401);
  assert.equal((await client()("POST", "/api/login", { ...ALICE, letter })).status, 413);
});

test("a letter sent before the openings gets the usual one", async (t) => {
  const { client, sql } = await start(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const { token } = (await api("POST", "/api/letters", LETTER)).body;
  assert.equal((await api("GET", `/api/letters/${token}`)).body.look.opening, "gift");

  const { opening, ...old } = LETTER.look;
  // nor a size or a side for its stickers
  sql(`UPDATE letters SET look = '${JSON.stringify({ ...old, stickers: [{ id: "cat", x: 20, y: 80 }] })}'`);
  assert.deepEqual((await api("GET", `/api/letters/${token}`)).body.look, { ...old, opening: PLAIN.opening });
});

test("signup requires a valid captcha when Turnstile is on", async (t) => {
  const seen: string[] = [];
  const captcha = { siteKey: "site-key", verify: async (token: string) => (seen.push(token), token === "human") };
  const { client, sql } = await start(t, { captcha });
  const api = client();

  const config = await api("GET", "/api/config");
  assert.deepEqual(config.body, { captchaSiteKey: "site-key" });
  assert.match(config.headers.get("content-security-policy")!, /script-src 'self' https:\/\/challenges\.cloudflare\.com; frame-src https:\/\/challenges\.cloudflare\.com$/);

  for (const token of [undefined, "", 5, "x".repeat(2049), "robot"]) {
    const res = await api("POST", "/api/signup", { ...ALICE, captcha: token });
    assert.equal(res.status, 403);
    assert.equal(res.body.error, "captcha_failed");
  }
  assert.deepEqual(seen, ["robot"]);
  assert.equal(sql("SELECT * FROM users").length, 0);

  assert.equal((await client()("POST", "/api/signup", { ...BOB, captcha: "human" })).status, 201);
  // signing in does not need one
  assert.equal((await client()("POST", "/api/login", BOB)).status, 200);
});

test("no captcha configured: no key, no third party in the CSP", async (t) => {
  const { client } = await start(t);
  const config = await client()("GET", "/api/config");
  assert.deepEqual(config.body, { captchaSiteKey: null });
  assert.doesNotMatch(config.headers.get("content-security-policy")!, /cloudflare/);
});

test("Turnstile verification sends the secret and token, and trusts only success", async (t) => {
  let answer: unknown = { success: true };
  const fetched = t.mock.method(globalThis, "fetch", async () => Response.json(answer));
  const { verify } = turnstile("site", "secret");

  assert.equal(await verify("token"), true);
  const [url, init] = fetched.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(String(init.body), "secret=secret&response=token");

  answer = { success: false, "error-codes": ["invalid-input-response"] };
  assert.equal(await verify("token"), false);
});

// a server that verifies addresses, and the codes it sent
async function startVerifying(t: TestContext, options: Partial<Options> = {}) {
  const sent: { to: string; lang: string; code: string }[] = [];
  const app = await start(t, { mailer: async (to, lang, code) => void sent.push({ to, lang, code }), ...options });
  return { ...app, sent, last: () => sent.at(-1)!.code };
}
const wrongCode = (code: string) => (code === "000000" ? "111111" : "000000");

test("an address is confirmed by code before a letter can be sent", async (t) => {
  const { client, sent, last, sql } = await startVerifying(t);
  const api = client();

  const signup = await api("POST", "/api/signup", { ...ALICE, lang: "zh" });
  assert.deepEqual(signup.body, { email: ALICE.email, verified: false });
  assert.match(last(), /^\d{6}$/);
  assert.deepEqual([sent[0].to, sent[0].lang], [ALICE.email, "zh"]);
  assert.notEqual(sql("SELECT code FROM users")[0].code, last(), "stored hashed");

  const early = await api("POST", "/api/letters", LETTER);
  assert.equal(early.status, 403);
  assert.equal(early.body.error, "unverified");

  assert.equal((await api("POST", "/api/verify", { code: wrongCode(last()) })).body.error, "wrong_code");
  assert.equal((await client()("POST", "/api/verify", { code: last() })).status, 401);
  assert.equal((await api("POST", "/api/verify", { code: last() })).status, 204);
  assert.deepEqual((await api("GET", "/api/me")).body, { user: { email: ALICE.email, verified: true } });
  assert.equal((await api("POST", "/api/letters", LETTER)).status, 201);
});

test("a code dies after five tries or with time, and a new one replaces it", async (t) => {
  const { client, last, sql } = await startVerifying(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  const first = last();
  for (let i = 0; i < 5; i++) await api("POST", "/api/verify", { code: wrongCode(first) });
  assert.equal((await api("POST", "/api/verify", { code: first })).status, 400);

  assert.equal((await api("POST", "/api/verify/resend", { lang: "en" })).status, 204);
  sql("UPDATE users SET code_expires = 1");
  assert.equal((await api("POST", "/api/verify", { code: last() })).status, 400);

  await api("POST", "/api/verify/resend", { lang: "en" });
  assert.equal((await api("POST", "/api/verify", { code: last() })).status, 204);
});

test("codes cannot be requested without end", async (t) => {
  const { client, sent } = await startVerifying(t);
  const api = client();
  await api("POST", "/api/signup", ALICE);
  for (let i = 0; i < 3; i++) assert.equal((await api("POST", "/api/verify/resend", { lang: "fr" })).status, 204);
  assert.equal((await api("POST", "/api/verify/resend", { lang: "fr" })).status, 429);
  assert.equal(sent.length, 4);
});

test("unconfirmed accounts are dropped after a day, not the others", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { client, last, sql } = await startVerifying(t);
  const alice = client();
  await alice("POST", "/api/signup", ALICE);
  await alice("POST", "/api/verify", { code: last() });
  for (const name of ["bob", "carol", "legacy"]) {
    await client()("POST", "/api/signup", { ...BOB, email: `${name}@example.com` });
  }
  sql("UPDATE users SET created_at = 1 WHERE email IN ('alice@example.com', 'bob@example.com')");
  sql("UPDATE users SET created_at = NULL WHERE email = 'legacy@example.com'");
  t.mock.timers.tick(3_600_000);
  const left = sql("SELECT email FROM users ORDER BY email").map((row) => row.email);
  assert.deepEqual(left, ["alice@example.com", "carol@example.com", "legacy@example.com"]);
});

test("an unconfirmed account does not hold the address, a confirmed one does", async (t) => {
  const { client, last } = await startVerifying(t);
  const squatter = client();
  await squatter("POST", "/api/signup", ALICE);

  const owner = client();
  assert.equal((await owner("POST", "/api/signup", { ...ALICE, password: "another good password" })).status, 201);
  assert.equal((await squatter("POST", "/api/verify", { code: last() })).status, 401);
  assert.equal((await owner("POST", "/api/verify", { code: last() })).status, 204);
  assert.equal((await client()("POST", "/api/signup", ALICE)).status, 409);
});

test("a resend held open cannot confirm the next account", async (t) => {
  const { base, client, sent, sql } = await startVerifying(t);
  const api = client();
  const { cookie } = await api("POST", "/api/signup", ALICE);
  const [{ id }] = sql("SELECT id FROM users");

  const { hostname, port } = new URL(base);
  const body = JSON.stringify({ lang: "fr" });
  const status = new Promise<number>((done, fail) => {
    const held = request(
      {
        hostname,
        port,
        path: "/api/verify/resend",
        method: "POST",
        headers: { Origin: base, Cookie: cookie, "Content-Type": "application/json", "Content-Length": body.length },
      },
      (res) => done(res.resume().statusCode!),
    ).on("error", fail);
    held.write(body.slice(0, 3), async () => {
      await new Promise((r) => setTimeout(r, 50));
      await api("POST", "/api/account/delete", { password: PASSWORD });
      await client()("POST", "/api/signup", BOB);
      held.end(body.slice(3));
    });
  });
  assert.equal(await status, 401);
  assert.equal(sql("SELECT id FROM users")[0].id, id, "the id was reused");
  assert.deepEqual(sent.map((mail) => mail.to), [ALICE.email, BOB.email]);
});

test("one mailbox gets a few codes a day, however it is written", async (t) => {
  t.mock.method(console, "error", () => {});
  const { client, sent } = await startVerifying(t, { trustCf: true });
  for (let i = 0; i < 9; i++) {
    const from = { "CF-Connecting-IP": `203.0.113.${i}` };
    assert.equal((await client()("POST", "/api/signup", { ...ALICE, email: `alice+${i}@example.com` }, from)).status, 201);
  }
  assert.equal(sent.length, 6);
});

test("accounts made while no mail could be sent must confirm later", async (t) => {
  const { client, sql } = await start(t);
  await client()("POST", "/api/signup", ALICE);
  assert.deepEqual({ ...sql("SELECT verified, created_at FROM users")[0] }, { verified: 0, created_at: null });
});

test("signup survives a mail failure", async (t) => {
  t.mock.method(console, "error", () => {});
  const { client } = await start(t, { mailer: async () => Promise.reject(new Error("down")) });
  const api = client();
  assert.equal((await api("POST", "/api/signup", ALICE)).status, 201);
  assert.equal((await api("POST", "/api/verify/resend", { lang: "fr" })).status, 500);
});

test("signup records which privacy policy was accepted", async (t) => {
  const { client, sql } = await start(t);
  for (const bad of [{ privacy: undefined }, { privacy: "1999-01-01" }, { lang: "de" }, { lang: undefined }]) {
    assert.equal((await client()("POST", "/api/signup", { ...ALICE, ...bad })).status, 400);
  }
  await client()("POST", "/api/signup", ALICE);
  const [user] = sql("SELECT privacy, privacy_at FROM users");
  assert.equal(user.privacy, PRIVACY_VERSION);
  assert.ok(Math.abs(Date.now() - (user.privacy_at as number)) < 60_000);
});

test("Brevo gets the key, the address and the code", async (t) => {
  let status = 201;
  const fetched = t.mock.method(globalThis, "fetch", async () => new Response("{}", { status }));
  const send = brevo("key", "lettres@example.com");

  await send("alice@example.com", "en", "123456");
  const [url, init] = fetched.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(url, "https://api.brevo.com/v3/smtp/email");
  assert.equal((init.headers as Record<string, string>)["api-key"], "key");
  const body = JSON.parse(String(init.body));
  assert.deepEqual(body.to, [{ email: "alice@example.com" }]);
  assert.match(body.textContent, /123456/);

  status = 401;
  await assert.rejects(send("alice@example.com", "fr", "123456"), /Brevo answered 401/);
});
