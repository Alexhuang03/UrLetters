import { useEffect, useState } from "react";
import { Home } from "./pages/Home.tsx";
import { LetterView } from "./pages/LetterView.tsx";
import { MyLetters } from "./pages/MyLetters.tsx";
import { EMPTY_DRAFT, Write } from "./pages/Write.tsx";
import { Link, navigate, usePath } from "./router.tsx";

export function App() {
  const path = usePath().replace(/(.)\/$/, "$1");
  const token = /^\/l\/([^/]+)$/.exec(path)?.[1];
  // kept here so that changing page does not lose it
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const [title, page] = token
    ? ["Une lettre pour vous", <LetterView key={token} token={token} />]
    : path === "/"
      ? [
          "",
          <Home
            onWrite={(cover) => {
              setDraft((d) => ({ ...d, cover }));
              navigate("/ecrire");
            }}
          />,
        ]
      : path === "/ecrire"
        ? ["Écrire une lettre", <Write draft={draft} setDraft={setDraft} />]
        : path === "/mes-lettres"
          ? ["Mes lettres", <MyLetters />]
          : [
              "Page introuvable",
              <div className="panel">
                <h1>Page introuvable</h1>
                <Link className="button" to="/">
                  Retour à l'accueil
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
        <nav aria-label="Navigation principale">
          <Link to="/ecrire">Écrire</Link>
          <Link to="/mes-lettres">Mes lettres</Link>
        </nav>
      </header>
      <main>{page}</main>
    </>
  );
}
