// Cloudflare Turnstile: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type Captcha = { siteKey: string; verify: (token: string) => Promise<boolean> };

// throws when Cloudflare cannot be reached: no account is created then
export const turnstile = (siteKey: string, secret: string): Captcha => ({
  siteKey,
  async verify(token) {
    const res = await fetch(VERIFY, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok && ((await res.json()) as { success?: boolean }).success === true;
  },
});
