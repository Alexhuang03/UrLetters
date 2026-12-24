import { useState } from "react";
import type { FormEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import { ApiError, changePassword, deleteAccount, errorMessage } from "../api.ts";
import { useStrings } from "../i18n/index.ts";

type Form = "change" | "delete";

export function Account({ onExpired, onDeleted }: { onExpired: (e: unknown) => void; onDeleted: () => void }) {
  const t = useStrings();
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
      else setNote({ form, text: code === "invalid_credentials" ? t.account.wrong : errorMessage(e) });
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
      setNote({ form: "change", ok: true, text: t.account.changed });
    });
  }

  function remove(e: FormEvent) {
    e.preventDefault();
    if (!confirm(t.account.confirm)) return;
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
      <summary>{t.account.title}</summary>
      <form onSubmit={change}>
        <h2>{t.account.change}</h2>
        <label htmlFor="pw-current">{t.account.current}</label>
        <input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          required
          maxLength={LIMITS.passwordMax}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <label htmlFor="pw-new">{t.account.next}</label>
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
          {t.auth.passwordHint}
        </p>
        {message("change")}
        <button type="submit" disabled={busy}>
          {t.account.change}
        </button>
      </form>
      <form onSubmit={remove}>
        <h2>{t.account.remove}</h2>
        <p className="hint">{t.account.removeHint}</p>
        <label htmlFor="pw-delete">{t.account.password}</label>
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
          {t.account.doRemove}
        </button>
      </form>
    </details>
  );
}
