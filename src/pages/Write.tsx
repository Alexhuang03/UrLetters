import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import type { LetterDraft } from "../../shared/api.ts";
import { ApiError, createLetter, errorMessage } from "../api.ts";
import { AuthDialog } from "../components/AuthDialog.tsx";
import { LetterCard } from "../components/LetterCard.tsx";
import { LinkField, letterUrl } from "../components/LinkField.tsx";
import { drawings } from "../data/cards.ts";
import { Link } from "../router.tsx";

export const EMPTY_DRAFT: LetterDraft = { title: "", body: "", signature: "", cover: drawings[0]?.id ?? "" };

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
    else setError("Ouvrez la carte et écrivez un titre et un texte avant d'envoyer.");
  }

  const field = (name: "title" | "body" | "signature") => ({
    id: name,
    maxLength: LIMITS[name],
    value: draft[name],
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }),
  });

  if (token) return <Share token={token} onAgain={() => setToken(undefined)} />;

  return (
    <>
      <h1>Écrire une lettre</h1>
      {/* no native validation: it cannot point at a field inside a closed card */}
      <form className="writer" onSubmit={submit} noValidate>
        <fieldset disabled={busy}>
          {drawings.length > 0 && (
            <fieldset className="covers">
              <legend>Choisissez la couverture</legend>
              {drawings.map((d) => (
                <label key={d.id}>
                  <input
                    type="radio"
                    name="cover"
                    className="sr-only"
                    checked={draft.cover === d.id}
                    onChange={() => setDraft({ ...draft, cover: d.id })}
                  />
                  <img src={d.src} alt="" />
                  <span>{d.title}</span>
                </label>
              ))}
            </fieldset>
          )}
          <p className="hint">Ouvrez la carte, puis écrivez directement sur la page.</p>
          <LetterCard cover={draft.cover} title={draft.title} body={draft.body}>
            <label className="sr-only" htmlFor="title">
              Titre
            </label>
            <input {...field("title")} className="ink sheet-title" placeholder="Chère…" />
            <label className="sr-only" htmlFor="body">
              Votre lettre
            </label>
            <textarea {...field("body")} className="ink sheet-body" placeholder="Votre lettre" aria-describedby="count" />
            <label className="sr-only" htmlFor="signature">
              Signature (facultatif)
            </label>
            <input {...field("signature")} className="ink sheet-sign" placeholder="Votre signature" />
            <p id="count" className="hint">
              {draft.body.length} / {LIMITS.body} caractères
            </p>
          </LetterCard>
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
