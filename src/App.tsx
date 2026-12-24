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
