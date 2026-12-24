import type { IncomingMessage } from "node:http";
import { isIP } from "node:net";
import { Fail } from "./http.ts";

const MAX_KEYS = 10_000;

// An IPv6 client usually holds a whole /64: count it as one.
function network(ip: string) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).join(":");
}

export function clientIp(req: IncomingMessage, trustCf: boolean) {
  const cf = req.headers["cf-connecting-ip"];
  const ip = trustCf && typeof cf === "string" && isIP(cf) ? cf : (req.socket.remoteAddress ?? "");
  return network(ip);
}

export function createLimiter() {
  const hits = new Map<string, { count: number; until: number }>();
  const sweep = (now: number) => {
    for (const [key, entry] of hits) if (entry.until <= now) hits.delete(key);
  };
  // keys hold IP addresses: the privacy page promises to forget them after about an hour
  setInterval(() => sweep(Date.now()), 60_000).unref();

  return (key: string, max: number, windowMs: number) => {
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.until <= now) {
      if (hits.size >= MAX_KEYS) {
        sweep(now);
        // still full: drop the oldest
        if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value!);
      }
      entry = { count: 0, until: now + windowMs };
      hits.set(key, entry);
    }
    if (++entry.count > max) throw new Fail("rate_limited");
  };
}
