import type { Lang } from "../shared/api.ts";

export type Mailer = (to: string, lang: Lang, code: string) => Promise<void>;

const TEXT: Record<Lang, { subject: string; body: (code: string) => string }> = {
  fr: {
    subject: "Votre code de vérification UrLetters",
    body: (code) =>
      `Bonjour,\n\nVotre code de vérification UrLetters est : ${code}\n\nIl expire dans 15 minutes. Si vous n'avez pas créé de compte, ignorez ce message.`,
  },
  en: {
    subject: "Your UrLetters verification code",
    body: (code) =>
      `Hello,\n\nYour UrLetters verification code is: ${code}\n\nIt expires in 15 minutes. If you did not create an account, ignore this message.`,
  },
  zh: {
    subject: "您的 UrLetters 验证码",
    body: (code) => `您好：\n\n您的 UrLetters 验证码是：${code}\n\n验证码 15 分钟内有效。如果您没有注册账户，请忽略本邮件。`,
  },
};

// https://developers.brevo.com/reference/sendtransacemail
export const brevo =
  (apiKey: string, from: string): Mailer =>
  async (to, lang, code) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: "UrLetters" },
        to: [{ email: to }],
        subject: TEXT[lang].subject,
        textContent: TEXT[lang].body(code),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    // status only: the answer may quote the address
    if (!res.ok) throw new Error(`Brevo answered ${res.status}`);
  };

// development only: no mail service, the code shows in the terminal
export const consoleMailer: Mailer = async (to, _lang, code) => console.log(`[dev] code for ${to}: ${code}`);
