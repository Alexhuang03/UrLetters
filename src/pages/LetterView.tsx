import { useEffect, useState } from "react";
import type { Letter } from "../../shared/api.ts";
import { ApiError, errorMessage, getLetter } from "../api.ts";
import { LetterCard } from "../components/LetterCard.tsx";
import { Link } from "../router.tsx";

export function LetterView({ token }: { token: string }) {
  const [letter, setLetter] = useState<Letter>();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setError(undefined);
    getLetter(token).then(
      (l) => live && setLetter(l),
      (e) => live && setError(e),
    );
    return () => {
      live = false;
    };
  }, [token, attempt]);

  if (letter) {
    return (
      <>
        <h1 className="sr-only">Une lettre pour vous</h1>
        <LetterCard {...letter} />
        <p className="after">
          <Link to="/ecrire">Écrire à votre tour</Link>
        </p>
      </>
    );
  }

  if (error instanceof ApiError && (error.code === "not_found" || error.code === "invalid_input")) {
    return (
      <div className="panel">
        <h1>Lettre introuvable</h1>
        <p>Ce lien ne mène à aucune lettre. Elle a peut-être été supprimée.</p>
        <Link className="button" to="/">
          Retour à l'accueil
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <h1>Impossible d'afficher la lettre</h1>
        <p role="alert" className="error">
          {errorMessage(error)}
        </p>
        <button type="button" onClick={() => setAttempt(attempt + 1)}>
          Réessayer
        </button>
      </div>
    );
  }

  return <p role="status">Chargement de la lettre…</p>;
}
