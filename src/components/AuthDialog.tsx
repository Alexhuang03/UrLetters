import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LIMITS, PRIVACY_VERSION } from "../../shared/api.ts";
import { ApiError, errorMessage, getConfig, login, resendCode, signup, verify } from "../api.ts";
import { useLang, useStrings } from "../i18n/index.ts";
import { Modal } from "./Modal.tsx";
import { Turnstile } from "./Turnstile.tsx";

export type AuthStep = "login" | "signup" | "code";

export function AuthDialog({
  intro,
  start = "login",
  mustVerify = false,
  onDone,
  onClose,
}: {
  intro: string;
  start?: AuthStep;
  mustVerify?: boolean; // the caller needs a confirmed address, not only a session
  onDone: () => void;
  onClose: () => void;
}) {
  const t = useStrings();
  const lang = useLang();
  const [step, setStep] = useState(start);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  // a dismissed dialog must not go on to send or load anything
  const dismissed = useRef(false);
  // the back button removes it without closing it
  useEffect(() => {
    dismissed.current = false;
    return () => {
      dismissed.current = true;
    };
  }, []);
  // undefined: not known yet. null: no anti-bot check on this server
  const [siteKey, setSiteKey] = useState<string | null>();
  const [captcha, setCaptcha] = useState("");
  const [attempt, setAttempt] = useState(0);
  const isNew = step === "signup";
  const waiting = isNew && (siteKey === undefined || (siteKey !== null && !captcha));

  useEffect(() => {
    getConfig().then(
      (c) => setSiteKey(c.captchaSiteKey),
      () => setSiteKey(null),
    );
  }, []);

  const go = (next: AuthStep) => {
    setStep(next);
    setError("");
    setResent(false);
  };

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setResent(false);
    try {
      await task();
    } catch (err) {
      if (err instanceof ApiError && err.code === "unauthorized") setStep("login");
      setError(errorMessage(err));
      setAttempt((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  const done = () => {
    if (!dismissed.current) onDone();
  };

  function enter(e: FormEvent) {
    e.preventDefault();
    if (waiting) return;
    run(async () => {
      const user = isNew
        ? await signup({ email, password, captcha, privacy: PRIVACY_VERSION, lang })
        : await login({ email, password });
      if (!user.verified && (isNew || mustVerify)) go("code");
      else done();
    });
  }

  function confirmCode(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await verify(code);
      done();
    });
  }

  const resend = () =>
    run(async () => {
      await resendCode(lang);
      setCode("");
      setResent(true);
    });

  const alert = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );

  return (
    <Modal
      label={step === "code" ? t.auth.verify : isNew ? t.auth.signup : t.auth.login}
      className="auth"
      onClose={() => {
        // the session exists already: only a confirmed address is missing
        if (step === "code" && !mustVerify) return done();
        dismissed.current = true;
        onClose();
      }}
    >
      {step === "code" ? (
        <form onSubmit={confirmCode}>
          <h2>{t.auth.verify}</h2>
          <p>{t.auth.codeIntro}</p>
          <label htmlFor="auth-code">{t.auth.code}</label>
          <input
            id="auth-code"
            className="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="[0-9]{6}"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
          {alert}
          {resent && (
            <p role="status" className="hint">
              {t.auth.resent}
            </p>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? t.common.wait : t.auth.doVerify}
          </button>
          <button type="button" className="quiet" disabled={busy} onClick={resend}>
            {t.auth.resend}
          </button>
        </form>
      ) : (
        <>
          <p>{intro}</p>
          <div className="switch">
            <button type="button" aria-pressed={!isNew} disabled={busy} onClick={() => go("login")}>
              {t.auth.login}
            </button>
            <button type="button" aria-pressed={isNew} disabled={busy} onClick={() => go("signup")}>
              {t.auth.signup}
            </button>
          </div>
          <form onSubmit={enter}>
            <label htmlFor="auth-email">{t.auth.email}</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              maxLength={LIMITS.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label htmlFor="auth-password">{t.auth.password}</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isNew ? "new-password" : "current-password"}
              required
              minLength={LIMITS.passwordMin}
              maxLength={LIMITS.passwordMax}
              aria-describedby={isNew ? "auth-hint" : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {isNew && (
              <>
                <p id="auth-hint" className="hint">
                  {t.auth.passwordHint}
                </p>
                <div className="consent">
                  <input
                    id="auth-consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  <label htmlFor="auth-consent">
                    {t.auth.consent}{" "}
                    {/* new tab: leaving the page would lose the letter */}
                    <a href="/confidentialite" target="_blank" rel="noopener">
                      {t.auth.policy}
                    </a>
                  </label>
                </div>
                {siteKey && (
                  <Turnstile
                    key={attempt}
                    siteKey={siteKey}
                    onToken={setCaptcha}
                    onFail={() => setError(t.auth.captchaBlocked)}
                  />
                )}
              </>
            )}
            {alert}
            <button type="submit" className="primary" disabled={busy || waiting}>
              {busy ? t.common.wait : isNew ? t.auth.doSignup : t.auth.doLogin}
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}
