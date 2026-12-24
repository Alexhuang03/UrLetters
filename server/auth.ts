import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { DatabaseSync } from "node:sqlite";
import { Fail } from "./http.ts";

const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const SALT = 16;
const KEY = 64;
const TTL = 30 * 24 * 60 * 60; // seconds

// scrypt shares libuv's four threads with file reads: hash two at a time, refuse a long queue
const SLOTS = 2;
const QUEUE = 16;
let running = 0;
const waiting: (() => void)[] = [];

async function derive(password: string, salt: Uint8Array) {
  if (running < SLOTS) running++;
  else if (waiting.length < QUEUE) await new Promise<void>((turn) => waiting.push(turn));
  else throw new Fail("rate_limited");

  try {
    return await new Promise<Buffer>((resolve, reject) => {
      scrypt(password, salt, KEY, SCRYPT, (err, key) => (err ? reject(err) : resolve(key)));
    });
  } finally {
    // hand the slot over, or give it back
    const turn = waiting.shift();
    if (turn) turn();
    else running--;
  }
}

// stored form: salt || key
export async function hashPassword(password: string) {
  const salt = randomBytes(SALT);
  return Buffer.concat([salt, await derive(password, salt)]);
}

export async function checkPassword(password: string, stored: Uint8Array) {
  const key = await derive(password, stored.subarray(0, SALT));
  return timingSafeEqual(key, stored.subarray(SALT));
}

// checked when the email is unknown, so both paths cost the same
export const DUMMY_HASH = randomBytes(SALT + KEY);

const digest = (token: string) => createHash("sha256").update(token).digest();

export function createSessions(db: DatabaseSync, dev: boolean) {
  const name = dev ? "sid" : "__Host-sid";
  const flags = `Path=/; HttpOnly; SameSite=Lax${dev ? "" : "; Secure"}`;
  const purge = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");
  const insert = db.prepare("INSERT INTO sessions (hash, user_id, expires_at) VALUES (?, ?, ?)");
  const remove = db.prepare("DELETE FROM sessions WHERE hash = ?");
  const find = db.prepare(
    `SELECT users.id, users.email, users.verified FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.hash = ? AND sessions.expires_at > ?`,
  );
  purge.run(Date.now());

  const read = (req: IncomingMessage) =>
    req.headers.cookie
      ?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`))
      ?.slice(name.length + 1);

  return {
    start(res: ServerResponse, userId: number) {
      const now = Date.now();
      purge.run(now);
      const token = randomBytes(32).toString("base64url");
      insert.run(digest(token), userId, now + TTL * 1000);
      res.setHeader("Set-Cookie", `${name}=${token}; ${flags}; Max-Age=${TTL}`);
    },
    user(req: IncomingMessage) {
      const token = read(req);
      if (!token) return undefined;
      return find.get(digest(token), Date.now()) as { id: number; email: string; verified: number } | undefined;
    },
    end(req: IncomingMessage, res: ServerResponse) {
      const token = read(req);
      if (token) remove.run(digest(token));
      res.setHeader("Set-Cookie", `${name}=; ${flags}; Max-Age=0`);
    },
  };
}
