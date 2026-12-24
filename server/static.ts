import { readFile } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { Fail } from "./http.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const load = (file: string) => readFile(file).catch(() => null);

/** `root` must be absolute; `path` is the raw URL path. */
export async function serveStatic(res: ServerResponse, root: string, path: string, head: boolean) {
  let name: string;
  try {
    name = decodeURIComponent(path);
  } catch {
    throw new Fail("invalid_input");
  }

  let file = resolve(root, `.${name}`);
  if (file !== root && !file.startsWith(root + sep)) throw new Fail("not_found");

  let data = await load(file);
  if (!data) {
    if (extname(name)) throw new Fail("not_found");
    file = join(root, "index.html"); // client-side route
    data = await load(file);
    if (!data) throw new Fail("not_found");
  }

  // Vite puts content hashes in asset names
  const hashed = file.startsWith(join(root, "assets") + sep);
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
    "Content-Length": data.length,
    "Cache-Control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
  });
  res.end(head ? undefined : data);
}
