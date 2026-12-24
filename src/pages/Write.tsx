import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import type { LetterDraft } from "../../shared/api.ts";
import { ApiError, createLetter, errorMessage } from "../api.ts";
import { AuthDialog } from "../components/AuthDialog.tsx";
import { LetterSheet } from "../components/LetterCard.tsx";
import { LinkField, letterUrl } from "../components/LinkField.tsx";
import { Link } from "../router.tsx";

export const EMPTY_DRAFT: LetterDraft = { title: "", body: "", signature: "" };

const SUBJECT = "Une lettre pour vous";

function Share({ token, onAgain }: { token: string; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const link = letterUrl(token);
  const text = `Je vous ai écrit une lettre. Vous pouvez la lire ici :\n${link}`;
  const mail = `mailto:?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(text)}`;

  return (
    <section className="panel share">
      <h1 ref={heading} tabIndex={-1}>
        Votre lettre est prête
      </h1>
      <p>Envoyez ce lien à vos destinataires. Toute personne qui le reçoit peut lire la lettre.</p>
      <LinkField link={link} />
      <div className="actions">
        {"share" in navigator && (
          <button
            type="button"
            className="primary"
            // rejects when the share sheet is dismissed: nothing to report
            onClick={() => navigator.share({ title: SUBJECT, url: link }).catch(() => {})}
          >
            Partager…
          </button>
        )}
        <a className="button" href={mail}>
          Envoyer par e-mail
        </a>
        <Link className="button" to={`/l/${token}`}>
          Voir la lettre
        </Link>
      </div>
      <button type="button" className="quiet" onClick={onAgain}>
        Écrire une autre lettre
      </button>
    </section>
  );
}

export function Write({ draft, setDraft }: { draft: LetterDraft; setDraft: (draft: LetterDraft) => void }) {
  const [token, setToken] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [askAuth, setAskAuth] = useState(false);
  const sending = useRef(false);

  // the server says whether we are logged in: on 401, ask, then send again
  async function send() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const { token } = await createLetter(draft);
      setToken(token);
      setDraft(EMPTY_DRAFT);
    } catch (e) {
      if (e instanceof ApiError && e.code === "unauthorized") setAskAuth(true);
      else setError(errorMessage(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (draft.title.trim() && draft.body.trim()) send();
    else setError("Ajoutez un titre et un texte avant d'envoyer.");
  }

  const field = (name: keyof LetterDraft) => ({
    id: name,
    maxLength: LIMITS[name],
    value: draft[name],
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }),
  });

  if (token) return <Share token={token} onAgain={() => setToken(undefined)} />;

  return (
    <>
      <h1>Écrire une lettre</h1>
      <div className="writer">
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <label htmlFor="title">Titre</label>
            <input {...field("title")} required />
            <label htmlFor="body">Votre lettre</label>
            <textarea {...field("body")} required rows={12} aria-describedby="count" />
            <p id="count" className="hint">
              {draft.body.length} / {LIMITS.body} caractères
            </p>
            <label htmlFor="signature">Signature (facultatif)</label>
            <input {...field("signature")} />
          </fieldset>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Envoi…" : "Envoyer"}
          </button>
        </form>

        <section aria-label="Aperçu">
          <p className="hint">Aperçu</p>
          <div className="preview paper" tabIndex={0}>
            <LetterSheet
              title={draft.title || "Titre de votre lettre"}
              body={draft.body || "Votre texte apparaîtra ici."}
              signature={draft.signature}
            />
          </div>
        </section>
      </div>

      {askAuth && (
        <AuthDialog
          intro="Connectez-vous ou créez un compte pour envoyer votre lettre. Votre texte est conservé."
          onDone={() => {
            setAskAuth(false);
            send();
          }}
          onClose={() => setAskAuth(false)}
        />
      )}
    </>
  );
}
