import { useCallback, useEffect, useState } from "react";
import type { OwnLetter } from "../../shared/api.ts";
import { ApiError, deleteLetter, errorMessage, listLetters, logout } from "../api.ts";
import { Account } from "../components/Account.tsx";
import { AuthDialog } from "../components/AuthDialog.tsx";
import { formatDate } from "../components/LetterCard.tsx";
import { LinkField, letterUrl } from "../components/LinkField.tsx";
import { useLang, useStrings } from "../i18n/index.ts";
import { Link } from "../router.tsx";

export function MyLetters() {
  const t = useStrings();
  const lang = useLang();
  const [letters, setLetters] = useState<OwnLetter[]>();
  const [anonymous, setAnonymous] = useState(false);
  const [askAuth, setAskAuth] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const signedOut = () => {
    setLetters(undefined);
    setAnonymous(true);
  };

  // true when the failure was a missing session, and the login dialog is up
  const fail = useCallback((e: unknown) => {
    const expired = e instanceof ApiError && e.code === "unauthorized";
    if (expired) {
      signedOut();
      setAskAuth(true);
    } else setError(errorMessage(e));
    return expired;
  }, []);

  const load = useCallback(async () => {
    setError("");
    setAnonymous(false);
    setDeleted(false);
    try {
      setLetters(await listLetters());
    } catch (e) {
      fail(e);
    }
  }, [fail]);

  useEffect(() => {
    load();
  }, [load]);

  const drop = (token: string) => setLetters((all) => all?.filter((l) => l.token !== token));

  async function remove({ token, title }: OwnLetter) {
    if (!confirm(t.mine.confirm(title))) return;
    setBusy(true);
    setError("");
    try {
      await deleteLetter(token);
      drop(token);
    } catch (e) {
      if (e instanceof ApiError && e.code === "not_found") drop(token);
      else fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    setError("");
    try {
      await logout();
      signedOut();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>{t.mine.title}</h1>
      {error && (
        <div role="alert" className="error">
          <p>{error}</p>
          {!letters && (
            <button type="button" onClick={load}>
              {t.common.retry}
            </button>
          )}
        </div>
      )}

      {anonymous ? (
        <div className="panel">
          <p role="status">
            {deleted ? t.mine.deleted : t.mine.anonymous}
          </p>
          <button type="button" className="primary" onClick={() => setAskAuth(true)}>
            {t.auth.login}
          </button>
        </div>
      ) : !letters ? (
        !error && <p role="status">{t.mine.loading}</p>
      ) : (
        <>
          <button type="button" className="quiet" disabled={busy} onClick={leave}>
            {t.mine.logout}
          </button>
          {letters.length === 0 ? (
            <div className="panel">
              <p>{t.mine.empty}</p>
              <Link to="/" className="button primary">
                {t.home.cards}
              </Link>
            </div>
          ) : (
            <ul className="letters">
              {letters.map((letter) => {
                const id = `t-${letter.token}`;
                return (
                  <li key={letter.token} className="panel">
                    <h2 id={id}>{letter.title}</h2>
                    <p className="hint">{formatDate(letter.createdAt, lang)}</p>
                    <LinkField link={letterUrl(letter.token)} describedBy={id} />
                    <div className="actions">
                      <Link className="button" to={`/l/${letter.token}`} aria-describedby={id}>
                        {t.mine.open}
                      </Link>
                      <button
                        type="button"
                        className="danger"
                        disabled={busy}
                        aria-describedby={id}
                        onClick={() => remove(letter)}
                      >
                        {t.mine.remove}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Account
            onExpired={fail}
            onDeleted={() => {
              signedOut();
              setDeleted(true);
            }}
          />
        </>
      )}

      {askAuth && (
        <AuthDialog
          intro={t.mine.auth}
          onDone={() => {
            setAskAuth(false);
            load();
          }}
          onClose={() => setAskAuth(false)}
        />
      )}
    </>
  );
}
