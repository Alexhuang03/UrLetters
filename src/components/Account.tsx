import { useState } from "react";
import type { FormEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import { ApiError, changePassword, deleteAccount, errorMessage } from "../api.ts";

type Form = "change" | "delete";

export function Account({ onExpired, onDeleted }: { onExpired: (e: unknown) => void; onDeleted: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ form: Form; text: string; ok?: boolean }>();

  async function run(form: Form, task: () => Promise<void>) {
    setBusy(true);
    setNote(undefined);
    try {
      await task();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined;
      if (code === "unauthorized") onExpired(e);
      else setNote({ form, text: code === "invalid_credentials" ? "Mot de passe actuel incorrect." : errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  function change(e: FormEvent) {
    e.preventDefault();
    run("change", async () => {
      await changePassword({ current, password: next });
      setCurrent("");
      setNext("");
      setNote({ form: "change", ok: true, text: "Mot de passe modifié. Vos autres appareils sont déconnectés." });
    });
  }

  function remove(e: FormEvent) {
    e.preventDefault();
    if (!confirm("Supprimer définitivement votre compte et toutes vos lettres ? Les liens partagés ne fonctionneront plus.")) return;
    run("delete", async () => {
      await deleteAccount(password);
      onDeleted();
    });
  }

  const message = (form: Form) =>
    note?.form === form && (
      <p role={note.ok ? "status" : "alert"} className={note.ok ? "hint" : "error"}>
        {note.text}
      </p>
    );

  return (
    <details className="panel account">
      <summary>Mon compte</summary>
      <form onSubmit={change}>
        <h2>Changer le mot de passe</h2>
        <label htmlFor="pw-current">Mot de passe actuel</label>
        <input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          required
          maxLength={LIMITS.passwordMax}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <label htmlFor="pw-new">Nouveau mot de passe</label>
        <input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          required
          minLength={LIMITS.passwordMin}
          maxLength={LIMITS.passwordMax}
          aria-describedby="pw-hint"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <p id="pw-hint" className="hint">
          Au moins {LIMITS.passwordMin} caractères.
        </p>
        {message("change")}
        <button type="submit" disabled={busy}>
          Changer le mot de passe
        </button>
      </form>
      <form onSubmit={remove}>
        <h2>Supprimer le compte</h2>
        <p className="hint">Votre compte, vos lettres et leurs liens seront effacés. Cette action est irréversible.</p>
        <label htmlFor="pw-delete">Votre mot de passe</label>
        <input
          id="pw-delete"
          type="password"
          autoComplete="current-password"
          required
          maxLength={LIMITS.passwordMax}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {message("delete")}
        <button type="submit" className="danger" disabled={busy}>
          Supprimer mon compte
        </button>
      </form>
    </details>
  );
}
