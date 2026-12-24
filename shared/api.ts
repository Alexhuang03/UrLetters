// Contract between src/ and server/. All bodies are JSON.
//
// POST   /api/signup          Credentials  -> 201 User + session cookie
// POST   /api/login           Credentials  -> 200 User + session cookie
// POST   /api/logout          {}           -> 204
// GET    /api/me                           -> 200 { user: User | null }
// POST   /api/account/password PasswordChange -> 204, new cookie (session; other sessions end)
// POST   /api/account/delete   { password }   -> 204 (session; letters and links go too)
// POST   /api/letters         LetterDraft  -> 201 { token }      (session)
// GET    /api/letters                      -> 200 OwnLetter[]    (session, newest first)
// GET    /api/letters/:token               -> 200 Letter         (public)
// DELETE /api/letters/:token               -> 204                (session, owner)
//
// Errors: { error: ErrorCode } with a matching HTTP status.

export const LIMITS = {
  email: 254,
  passwordMin: 10,
  passwordMax: 128,
  title: 80, // required
  body: 5000, // required
  signature: 60, // may be empty
  cover: 40, // id of a drawing in src/data/cards.ts, may be empty
  lettersPerUser: 200,
} as const;

export type Credentials = { email: string; password: string };
export type User = { email: string };
export type PasswordChange = { current: string; password: string };
export type LetterDraft = { title: string; body: string; signature: string; cover: string };
export type Letter = LetterDraft & { createdAt: number };
export type OwnLetter = Letter & { token: string };

export type ErrorCode =
  | "invalid_input" // 400
  | "unauthorized" // 401
  | "invalid_credentials" // 401
  | "forbidden" // 403, bad Origin
  | "not_found" // 404
  | "email_taken" // 409
  | "quota" // 409
  | "too_large" // 413
  | "rate_limited" // 429
  | "server_error"; // 500
