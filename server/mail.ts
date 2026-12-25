export type Mailer = (to: string, code: string) => Promise<void>;

// in English, whatever the language of the page
const SUBJECT = "Your UrLetters verification code";
const body = (code: string) =>
  `Hello,\n\nYour UrLetters verification code is: ${code}\n\nIt expires in 15 minutes. If you did not create an account, ignore this message.`;

// https://developers.brevo.com/reference/sendtransacemail
export const brevo =
  (apiKey: string, from: string): Mailer =>
  async (to, code) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: "UrLetters" },
        to: [{ email: to }],
        subject: SUBJECT,
        textContent: body(code),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    // status only: the answer may quote the address
    if (!res.ok) throw new Error(`Brevo answered ${res.status}`);
  };

// development only: no mail service, the code shows in the terminal
export const consoleMailer: Mailer = async (to, code) => console.log(`[dev] code for ${to}: ${code}`);
