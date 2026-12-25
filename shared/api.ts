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
// GET    /api/letters/:token/photos/:n      -> 200 the picture    (public)
// DELETE /api/letters/:token               -> 204                (session, owner)
//
// Errors: { error: ErrorCode } with a matching HTTP status.

export const LANGS = ["fr", "en", "zh"] as const;
export type Lang = (typeof LANGS)[number];

// change it with the privacy policy: new accounts accept the version they were shown
// the date, then a number when it changes twice in a day
export const PRIVACY_VERSION = "2026-12-25.2";

export const LIMITS = {
  email: 254,
  passwordMin: 10,
  passwordMax: 128,
  title: 80, // required
  body: 5000, // required
  signature: 60, // may be empty
  cover: 40, // id of a drawing in src/data/cards.ts, may be empty
  stickers: 12, // on each page, photos included
  photos: 6, // in one letter
  photo: 200 * 1024, // bytes
  photosPerUser: 200,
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
// all whole numbers. x, y: its centre, percents of the page. w: its width, percent of that of the page.
// r: its height, percent of its width. left: on the left page, else on the written one
export type Sticker = {
  id: string; // see src/data/stickers.ts
  x: number;
  y: number;
  w: number;
  r: number;
  left: boolean;
  photo?: string; // of the writer: a data URL when sent, an address when read
};
// those of the stickers sent before a choice existed
export const STUCK = { w: 22, r: 100, left: false };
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
  | "photo_quota" // 409
  | "too_large" // 413
  | "rate_limited" // 429
  | "server_error"; // 500
