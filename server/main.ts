import { fileURLToPath } from "node:url";
import { createApp } from "./app.ts";
import { turnstile } from "./captcha.ts";
import { brevo, consoleMailer } from "./mail.ts";

const { PORT = "8787", HOST = "127.0.0.1", DB_PATH, DEV, TRUST_CF, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, BREVO_API_KEY, MAIL_FROM } =
  process.env;
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// half a configuration must not silently leave signup open
if (!TURNSTILE_SITE_KEY !== !TURNSTILE_SECRET_KEY) {
  throw new Error("Set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY, or neither.");
}
const captcha =
  TURNSTILE_SITE_KEY && TURNSTILE_SECRET_KEY ? turnstile(TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY) : undefined;
if (!captcha && DEV !== "1") console.warn("No Turnstile keys: account creation has no anti-bot check.");

if (!BREVO_API_KEY !== !MAIL_FROM) throw new Error("Set both BREVO_API_KEY and MAIL_FROM, or neither.");
// fetch would refuse it and print it in the logs
if (/\s/.test(BREVO_API_KEY ?? "")) throw new Error("BREVO_API_KEY contains a space or a line break.");
const mailer = BREVO_API_KEY && MAIL_FROM ? brevo(BREVO_API_KEY, MAIL_FROM) : DEV === "1" ? consoleMailer : undefined;
if (!mailer) console.warn("No Brevo settings: e-mail addresses are not verified.");

createApp({
  dbPath: DB_PATH || local("../data/urletters.db"),
  distDir: local("../dist"),
  dev: DEV === "1",
  trustCf: TRUST_CF === "1",
  captcha,
  mailer,
}).listen(Number(PORT), HOST, () => console.log(`UrLetters: http://${HOST}:${PORT}`));
