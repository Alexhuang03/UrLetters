import type { IncomingMessage, ServerResponse } from "node:http";
import type { ErrorCode } from "../shared/api.ts";

export const MAX_BODY = 32 * 1024;

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  unauthorized: 401,
  invalid_credentials: 401,
  forbidden: 403,
  captcha_failed: 403,
  unverified: 403,
  wrong_code: 400,
  not_found: 404,
  email_taken: 409,
  quota: 409,
  photo_quota: 409,
  too_large: 413,
  rate_limited: 429,
  server_error: 500,
};

export class Fail extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode) {
    super(code);
    this.code = code;
  }
}

export function send(res: ServerResponse, status: number, body?: unknown) {
  if (body === undefined) return void res.writeHead(status).end();
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

export function sendError(res: ServerResponse, code: ErrorCode) {
  send(res, STATUS[code], { error: code });
}

export function readJson(req: IncomingMessage, max = MAX_BODY) {
  const type = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new Fail("invalid_input");

  return new Promise<unknown>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    // past the cap, keep draining without buffering so the client can read the 413
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size <= max) chunks.push(chunk);
      else reject(new Fail("too_large"));
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        reject(new Fail("invalid_input"));
      }
    });
    req.on("error", () => reject(new Fail("invalid_input")));
  });
}
