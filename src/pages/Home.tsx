import { useState } from "react";
import { CardSwap } from "../components/CardSwap.tsx";
import type { CardItem } from "../components/CardSwap.tsx";
import { LetterCard } from "../components/LetterCard.tsx";
import { Modal } from "../components/Modal.tsx";
import { drawings, sampleLetters } from "../data/cards.ts";
import { Link } from "../router.tsx";

function Picture({ src, alt }: { src: string; alt: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <p className="missing">Image indisponible</p>;
  return <img className="picture" src={src} alt={alt} onError={() => setBroken(true)} />;
}

export function Home({ onWrite }: { onWrite: (cover: string) => void }) {
  const [opened, setOpened] = useState<CardItem>();

  return (
    <>
      <section className="intro">
        <h1>Des dessins, des lettres, et la vôtre à écrire.</h1>
        <p>Rédigez quelques mots, puis partagez-les avec vos proches grâce à un lien privé.</p>
        <Link to="/ecrire" className="button primary">
          Écrire une lettre
        </Link>
      </section>

      <div className="shelves">
        <section>
          <h2>Dessins et photos</h2>
          <CardSwap cards={drawings} label="Dessins et photos" onOpen={setOpened} />
        </section>
        <section>
          <h2>Quelques lettres</h2>
          <CardSwap cards={sampleLetters} label="Exemples de lettres" onOpen={setOpened} />
        </section>
      </div>

      {opened && (
        <Modal label={opened.title} className="viewer" onClose={() => setOpened(undefined)}>
          {opened.kind === "letter" ? (
            <LetterCard cover={opened.cover} title={opened.title} body={opened.body} signature={opened.signature} />
          ) : (
            <figure>
              <Picture src={opened.src} alt={opened.alt ?? opened.title} />
              <figcaption>{opened.title}</figcaption>
              <button type="button" className="primary" onClick={() => onWrite(opened.id)}>
                Écrire une lettre avec ce dessin
              </button>
            </figure>
          )}
        </Modal>
      )}
    </>
  );
}
