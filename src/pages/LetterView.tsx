import { useEffect, useState } from "react";
import type { Letter } from "../../shared/api.ts";
import { ApiError, errorMessage, getLetter } from "../api.ts";
import { LetterCard } from "../components/LetterCard.tsx";
import { Opening } from "../components/Opening.tsx";
import { useStrings } from "../i18n/index.ts";
import { Link } from "../router.tsx";

export function LetterView({ token }: { token: string }) {
  const t = useStrings();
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
        <h1 className="sr-only">{t.common.forYou}</h1>
        <Opening kind={letter.look.opening}>
          <LetterCard {...letter} />
        </Opening>
        <p className="after">
          <Link to="/">{t.letter.reply}</Link>
        </p>
      </>
    );
  }

  if (error instanceof ApiError && (error.code === "not_found" || error.code === "invalid_input")) {
    return (
      <div className="panel">
        <h1>{t.letter.gone}</h1>
        <p>{t.letter.goneText}</p>
        <Link className="button" to="/">
          {t.common.home}
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <h1>{t.letter.failed}</h1>
        <p role="alert" className="error">
          {errorMessage(error)}
        </p>
        <button type="button" onClick={() => setAttempt(attempt + 1)}>
          {t.common.retry}
        </button>
      </div>
    );
  }

  return <p role="status">{t.letter.loading}</p>;
}
