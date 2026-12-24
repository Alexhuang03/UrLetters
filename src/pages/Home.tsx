import { useState } from "react";
import CircularGallery from "../components/CircularGallery.tsx";
import { LetterCard } from "../components/LetterCard.tsx";
import { Modal } from "../components/Modal.tsx";
import { Themes } from "../components/Themes.tsx";
import { drawings } from "../data/cards.ts";
import { useLang, useStrings } from "../i18n/index.ts";

function Picture({ src, alt }: { src: string; alt: string }) {
  const t = useStrings();
  const [broken, setBroken] = useState(false);
  if (broken) return <p className="missing">{t.common.missing}</p>;
  return <img className="picture" src={src} alt={alt} onError={() => setBroken(true)} />;
}

// cover: id of the drawing in the middle of the gallery, which is also the one to write with
export function Home({ cover, onCover, onWrite }: { cover: string; onCover: (id: string) => void; onWrite: () => void }) {
  const t = useStrings();
  const [open, setOpen] = useState(false);
  const cards = drawings(useLang());
  const card = cards.find((d) => d.id === cover) ?? cards[0];

  const write = (
    <button type="button" className="primary" onClick={onWrite}>
      {t.home.use}
    </button>
  );

  return (
    <div className="home">
      <section className="intro">
        <h1>{t.home.title}</h1>
        <p>{t.home.intro}</p>
      </section>

      <Themes cards={cards} value={card?.theme} onPick={onCover} />

      {card && (
        <div className="stage">
          <div className="stage-cards">
            <CircularGallery
              aria-label={t.home.cards}
              items={cards.map((d) => ({ image: d.src, text: d.title, alt: d.alt }))}
              current={cards.indexOf(card)}
              onActiveChange={(i) => onCover(cards[i]!.id)}
              onItemClick={(_, i) => {
                onCover(cards[i]!.id);
                setOpen(true);
              }}
              bend={0}
              textColor="#221d18"
              font="600 22px Georgia, serif"
              borderRadius={0.05}
              scrollEase={0.05}
              itemSize={1.3}
              itemAspect={5 / 7}
              gap={0.26}
              wave={1}
              fadeEdges={0.12}
              shadow={0.25}
              scrollSpeed={2}
              snap
              showTitles
              // the page opens the animated card instead
              openOnClick={false}
              intro
            />
          </div>
          {write}
          <p className="hint">{t.home.hint}</p>
        </div>
      )}

      {open && card && (
        <Modal label={card.title} className="viewer" onClose={() => setOpen(false)}>
          <figure>
            {/* a relief comes alive in its card; a plain photo is shown whole */}
            {card.relief ? (
              <LetterCard cover={card.id} title={card.title} body={card.alt} hint={t.card.openCard} />
            ) : (
              <Picture src={card.src} alt={card.alt} />
            )}
            <figcaption>{card.title}</figcaption>
            {write}
          </figure>
        </Modal>
      )}
    </div>
  );
}
