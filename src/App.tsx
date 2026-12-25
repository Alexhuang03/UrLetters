import { useEffect, useState } from "react";
import { LANGS } from "../shared/api.ts";
import { LANG_NAMES, LOCALES, setLang, useLang, useStrings } from "./i18n/index.ts";
import { Home } from "./pages/Home.tsx";
import { LetterView } from "./pages/LetterView.tsx";
import { MyLetters } from "./pages/MyLetters.tsx";
import { Privacy } from "./pages/Privacy.tsx";
import { EMPTY_DRAFT, Write } from "./pages/Write.tsx";
import { Link, navigate, usePath } from "./router.tsx";

export function App() {
  const t = useStrings();
  const lang = useLang();
  const path = usePath().replace(/(.)\/$/, "$1");
  const token = /^\/l\/([^/]+)$/.exec(path)?.[1];
  // kept here so that changing page does not lose it
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const [title, page] = token
    ? [t.common.forYou, <LetterView key={token} token={token} />]
    : path === "/"
      ? [
          "",
          <Home
            cover={draft.cover}
            onCover={(cover) => setDraft((d) => ({ ...d, cover }))}
            onWrite={() => navigate("/ecrire")}
          />,
        ]
      : path === "/ecrire"
        ? [t.write.title, <Write draft={draft} setDraft={setDraft} />]
        : path === "/mes-lettres"
          ? [t.mine.title, <MyLetters />]
          : path === "/confidentialite"
            ? [t.nav.privacy, <Privacy />]
            : [
                t.common.lost,
                <div className="panel">
                  <h1>{t.common.lost}</h1>
                  <Link className="button" to="/">
                    {t.common.home}
                  </Link>
                </div>,
              ];

  useEffect(() => {
    document.title = title ? `${title} · UrLetters` : "UrLetters";
  }, [title]);

  return (
    <>
      <header>
        <Link to="/" className="brand">
          UrLetters
        </Link>
        <nav aria-label={t.nav.label}>
          <Link to="/mes-lettres">{t.nav.mine}</Link>
          {/* new tab: leaving the page would lose the letter being written */}
          <a className="github" href="https://github.com/Alexhuang03/UrLetters" target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub">
            <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
            </svg>
          </a>
          <div className="langs" role="group" aria-label={t.nav.language}>
            {LANGS.map((l) => (
              <button key={l} type="button" lang={LOCALES[l]} aria-pressed={l === lang} aria-label={LANG_NAMES[l]} onClick={() => setLang(l)}>
                {l === "zh" ? "中文" : l.toUpperCase()}
              </button>
            ))}
          </div>
        </nav>
      </header>
      <main>{page}</main>
      <footer>
        <Link to="/confidentialite">{t.nav.privacy}</Link>
      </footer>
    </>
  );
}
