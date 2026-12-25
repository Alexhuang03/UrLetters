// Contract between src/ and server/. All bodies are JSON.
//
// GET    /api/config                       -> 200 Config
// POST   /api/signup          SignupRequest -> 201 User + session cookie
// POST   /api/login           Credentials  -> 200 User + session cookie
// POST   /api/logout          {}           -> 204
// POST   /api/verify          { code }     -> 204 (session)
// POST   /api/verify/resend   { lang }     -> 204 (session)
// GET    /api/me                           -> 200 { user: User | null }
// POST   /api/account/password PasswordChange -> 204, new cookie (session; other sessions end)
// POST   /api/account/delete   { password }   -> 204 (session; letters and links go too)
// POST   /api/letters         LetterDraft  -> 201 { token }      (session)
// GET    /api/letters                      -> 200 OwnLetter[]    (session, newest first)
// GET    /api/letters/:token               -> 200 Letter         (public)
// DELETE /api/letters/:token               -> 204                (session, owner)
//
// Errors: { error: ErrorCode } with a matching HTTP status.

export const LANGS = ["fr", "en", "zh"] as const;
export type Lang = (typeof LANGS)[number];

// change it with the privacy policy: new accounts accept the version they were shown
export const PRIVACY_VERSION = "2026-12-25";

export const LIMITS = {
  email: 254,
  passwordMin: 10,
  passwordMax: 128,
  title: 80, // required
  body: 5000, // required
  signature: 60, // may be empty
  cover: 40, // id of a drawing in src/data/cards.ts, may be empty
  stickers: 12, // on one page
  lettersPerUser: 200,
  captcha: 2048, // Turnstile token
} as const;

export type Credentials = { email: string; password: string };
export type User = { email: string; verified: boolean };
// captcha is required when Config has a site key
export type SignupRequest = Credentials & { captcha?: string; privacy: string; lang: Lang };
export type Config = { captchaSiteKey: string | null };
export type PasswordChange = { current: string; password: string };
// how the page looks: ids only, drawn by src/styles.css. sent letters keep them: do not rename one
export const FONTS = ["book", "hand", "script", "type", "round", "modern"] as const;
export const INKS = ["black", "brown", "blue", "green", "red", "pink", "purple", "gold"] as const;
export const PAPERS = ["plain", "ruled", "grid", "xin", "blush", "kraft", "parchment", "night"] as const;
// what the recipient opens to get the card: see src/components/Opening.tsx
export const OPENINGS = ["envelope", "gift", "mailbox", "curtain", "bottle", "none"] as const;
// id: see src/data/stickers.ts. x, y: its centre, whole percents of the page
export type Sticker = { id: string; x: number; y: number };
export type Look = {
  font: (typeof FONTS)[number];
  ink: (typeof INKS)[number];
  paper: (typeof PAPERS)[number];
  stickers: Sticker[];
  opening: (typeof OPENINGS)[number];
};
export const PLAIN: Look = { font: "book", ink: "black", paper: "plain", stickers: [], opening: "envelope" };

export type LetterDraft = { title: string; body: string; signature: string; cover: string; look: Look };
export type Letter = LetterDraft & { createdAt: number };
export type OwnLetter = Letter & { token: string };

export type ErrorCode =
  | "invalid_input" // 400
  | "unauthorized" // 401
  | "invalid_credentials" // 401
  | "forbidden" // 403, bad Origin
  | "captcha_failed" // 403
  | "unverified" // 403, address not confirmed yet
  | "wrong_code" // 400, or expired
  | "not_found" // 404
  | "email_taken" // 409
  | "quota" // 409
  | "too_large" // 413
  | "rate_limited" // 429
  | "server_error"; // 500
