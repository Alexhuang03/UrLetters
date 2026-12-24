import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import { errorMessage, login, signup } from "../api.ts";
import { Modal } from "./Modal.tsx";

export function AuthDialog({
  intro,
  onDone,
  onClose,
}: {
  intro: string;
  onDone: () => void;
  onClose: () => void;
}) {
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // a dismissed dialog must not go on to send or load anything
  const dismissed = useRef(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await (isNew ? signup : login)({ email, password });
      if (!dismissed.current) onDone();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const choose = (next: boolean) => {
    setIsNew(next);
    setError("");
  };

  return (
    <Modal
      label={isNew ? "Créer un compte" : "Se connecter"}
      className="auth"
      onClose={() => {
        dismissed.current = true;
        onClose();
      }}
    >
      <p>{intro}</p>
      <div className="switch">
        <button type="button" aria-pressed={!isNew} disabled={busy} onClick={() => choose(false)}>
          Se connecter
        </button>
        <button type="button" aria-pressed={isNew} disabled={busy} onClick={() => choose(true)}>
          Créer un compte
        </button>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="auth-email">Adresse e-mail</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          required
          maxLength={LIMITS.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="auth-password">Mot de passe</label>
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
          <p id="auth-hint" className="hint">
            Au moins {LIMITS.passwordMin} caractères.
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Un instant…" : isNew ? "Créer mon compte" : "Me connecter"}
        </button>
      </form>
    </Modal>
  );
}
