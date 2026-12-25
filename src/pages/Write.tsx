import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { LIMITS, PLAIN } from "../../shared/api.ts";
import type { LetterDraft, Look } from "../../shared/api.ts";
import { ApiError, createLetter, errorMessage } from "../api.ts";
import { AuthDialog } from "../components/AuthDialog.tsx";
import type { AuthStep } from "../components/AuthDialog.tsx";
import { formatDate, LetterCard } from "../components/LetterCard.tsx";
import { LinkField, letterUrl } from "../components/LinkField.tsx";
import { LookPanel } from "../components/LookPanel.tsx";
import { Modal } from "../components/Modal.tsx";
import { Opening } from "../components/Opening.tsx";
import { StickerHandles } from "../components/Stickers.tsx";
import { Themes } from "../components/Themes.tsx";
import { DEFAULT_COVER, drawings } from "../data/cards.ts";
import { useLang, useStrings } from "../i18n/index.ts";
import { Link } from "../router.tsx";

export const EMPTY_DRAFT: LetterDraft = { title: "", body: "", signature: "", cover: DEFAULT_COVER, look: PLAIN };

function Share({ token, onAgain }: { token: string; onAgain: () => void }) {
  const t = useStrings();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const link = letterUrl(token);
  const mail = `mailto:?subject=${encodeURIComponent(t.common.forYou)}&body=${encodeURIComponent(t.share.message(link))}`;

  return (
    <section className="panel share">
      <h1 ref={heading} tabIndex={-1}>
        {t.share.title}
      </h1>
      <p>{t.share.text}</p>
      <LinkField link={link} />
      <div className="actions">
        {"share" in navigator && (
          <button
            type="button"
            className="primary"
            // rejects when the share sheet is dismissed: nothing to report
            onClick={() => navigator.share({ title: t.common.forYou, url: link }).catch(() => {})}
          >
            {t.share.native}
          </button>
        )}
        <a className="button" href={mail}>
          {t.share.mail}
        </a>
        <Link className="button" to={`/l/${token}`}>
          {t.share.view}
        </Link>
      </div>
      <button type="button" className="quiet" onClick={onAgain}>
        {t.share.again}
      </button>
    </section>
  );
}

export function Write({ draft, setDraft }: { draft: LetterDraft; setDraft: (draft: LetterDraft) => void }) {
  const t = useStrings();
  const lang = useLang();
  const [token, setToken] = useState<string>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [askAuth, setAskAuth] = useState<AuthStep>();
  const [preview, setPreview] = useState(false);
  // where the next sticker goes, and the page a narrow screen shows
  const [left, setLeft] = useState(false);
  const sending = useRef(false);

  // the server says whether we are logged in and confirmed: if not, ask, then send again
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
      if (e instanceof ApiError && e.code === "unauthorized") setAskAuth("login");
      else if (e instanceof ApiError && e.code === "unverified") setAskAuth("code");
      else setError(errorMessage(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (draft.title.trim() && draft.body.trim()) send();
    else setError(t.write.incomplete);
  }

  const field = (name: "title" | "body" | "signature") => ({
    id: name,
    maxLength: LIMITS[name],
    value: draft[name],
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }),
  });

  const setLook = (look: Look) => setDraft({ ...draft, look });
  const stuck = { items: draft.look.stickers, onItems: (stickers: Look["stickers"]) => setLook({ ...draft.look, stickers }) };

  const covers = drawings(lang);
  const theme = covers.find((d) => d.id === draft.cover)?.theme;

  if (token) return <Share token={token} onAgain={() => setToken(undefined)} />;

  return (
    <>
      <h1>{t.write.title}</h1>
      {/* no native validation: it cannot point at a field inside a closed card */}
      <form className="writer" onSubmit={submit} noValidate>
        <fieldset disabled={busy}>
          {DEFAULT_COVER && (
            <fieldset className="covers">
              <legend>{t.write.cover}</legend>
              <Themes cards={covers} value={theme} onPick={(cover) => setDraft({ ...draft, cover })} />
              {covers
                .filter((d) => d.theme === theme)
                .map((d) => (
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
          <p className="hint">{t.write.hint}</p>
          <LetterCard
            cover={draft.cover}
            look={draft.look}
            title={draft.title}
            body={draft.body}
            turned={left}
            onTurn={setLeft}
            left={
              <>
                <StickerHandles {...stuck} left />
                {!draft.look.stickers.some((s) => s.left) && <p className="sheet-blank">{t.write.left}</p>}
              </>
            }
          >
            <StickerHandles {...stuck} />
            <p className="sheet-date">{formatDate(Date.now(), lang)}</p>
            <label className="sr-only" htmlFor="title">
              {t.write.greeting}
            </label>
            <input {...field("title")} className="ink sheet-title" placeholder={t.write.greetingHint} />
            <label className="sr-only" htmlFor="body">
              {t.write.body}
            </label>
            <textarea {...field("body")} className="ink sheet-body" placeholder={t.write.body} aria-describedby="count" />
            <label className="sr-only" htmlFor="signature">
              {t.write.signature}
            </label>
            <input {...field("signature")} className="ink sheet-sign" placeholder={t.write.signatureHint} />
            <p id="count" className="hint">
              {t.write.count(draft.body.length)}
            </p>
          </LetterCard>
          <LookPanel
            look={draft.look}
            theme={theme ?? "everyday"}
            left={left}
            onLeft={setLeft}
            onLook={setLook}
            onPreview={() => setPreview(true)}
          />
        </fieldset>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? t.write.sending : t.write.send}
        </button>
      </form>

      {preview && (
        <Modal className="preview" label={t.look.preview} onClose={() => setPreview(false)}>
          <Opening kind={draft.look.opening}>
            <LetterCard {...draft} createdAt={Date.now()} />
          </Opening>
        </Modal>
      )}

      {askAuth && (
        <AuthDialog
          intro={t.write.auth}
          start={askAuth}
          mustVerify
          onDone={() => {
            setAskAuth(undefined);
            send();
          }}
          onClose={() => setAskAuth(undefined)}
        />
      )}
    </>
  );
}
