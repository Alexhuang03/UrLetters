import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import { PLAIN } from "../../shared/api.ts";
import type { Lang, Look } from "../../shared/api.ts";
import { drawings } from "../data/cards.ts";
import { Effects } from "./Effects.tsx";
import { Stickers } from "./Stickers.tsx";
import { loadFont } from "../fonts.ts";
import { LOCALES, useLang, useStrings } from "../i18n/index.ts";

export const formatDate = (time: number, lang: Lang) =>
  new Date(time).toLocaleDateString(LOCALES[lang], { dateStyle: "long" });

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

type Content = { title: string; body: string; signature?: string; createdAt?: number };

export function LetterSheet({ title, body, signature, createdAt }: Content) {
  const lang = useLang();
  return (
    <>
      {createdAt !== undefined && <p className="sheet-date">{formatDate(createdAt, lang)}</p>}
      <h2 className="sheet-title">{title}</h2>
      <p className="sheet-body">{body}</p>
      {signature && <p className="sheet-sign">{signature}</p>}
    </>
  );
}

/* A folded card: the cover is hinged on the left edge of the inside page.
   Tilt is written straight to CSS variables, so the pointer causes no render.
   `cover` is a drawing id. `children` replaces the written page: the editor's fields.
   `left` lies on the page facing it. A narrow screen shows one page at a time: `turned` is the left one. */
export function LetterCard({
  cover: drawingId,
  look = PLAIN,
  hint,
  children,
  left,
  turned,
  onTurn,
  ...letter
}: Content & {
  cover?: string;
  look?: Look;
  hint?: string;
  children?: ReactNode;
  left?: ReactNode;
  turned?: boolean;
  onTurn?: (turned: boolean) => void;
}) {
  const t = useStrings();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [still, setStill] = useState(false);
  const [own, setOwn] = useState(false);
  const turn = onTurn ?? setOwn;
  const isLeft = turned ?? own;
  const twoPages = left !== undefined || look.stickers.some((s) => s.left);
  const tilt = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const inside = useRef<HTMLElement>(null);
  // files that failed: a relief falls back to its flat picture, a picture to the titled cover
  const [broken, setBroken] = useState<string[]>([]);
  const drawing = drawings(lang).find((d) => d.id === drawingId);
  const fine = (files: string[]) => !files.some((src) => broken.includes(src));
  const relief = drawing?.relief && fine([...drawing.relief.scene, ...drawing.relief.front]) ? drawing.relief : undefined;
  const picture = drawing && (relief || fine([drawing.src])) ? drawing : undefined;

  useEffect(() => loadFont(look.font), [look.font]);

  const effect = picture?.effect;
  // these fly over the whole card, the others stay in the scene
  const over = effect === "confetti" || effect === "petals" || effect === "hearts";

  const layer = (src: string, i: number, alt = "") => (
    <img key={src} src={src} alt={alt} style={vars({ "--i": i })} onError={() => setBroken((b) => [...b, src])} />
  );

  // focus follows the card, once the target is no longer inert
  function toggle(next: boolean) {
    rest();
    turn(false);
    flushSync(() => setOpen(next));
    (next ? inside : cover).current?.focus({ preventScroll: true });
  }

  function lean(e: PointerEvent<HTMLDivElement>) {
    // the page stays still while writing
    if ((children && open) || !tilt.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const from = (at: number) => String(Math.max(-1, Math.min(1, at * 2 - 1)));
    tilt.current.style.animation = "none"; // the hand takes over from the greeting sway
    tilt.current.style.setProperty("--tx", from((e.clientX - box.left) / box.width));
    tilt.current.style.setProperty("--ty", from(1 - (e.clientY - box.top) / box.height));
  }

  function rest() {
    tilt.current?.style.removeProperty("--tx");
    tilt.current?.style.removeProperty("--ty");
  }

  return (
    <div
      className="card3d"
      data-open={open || undefined}
      data-turned={(open && isLeft) || undefined}
      data-still={still || undefined}
      data-font={look.font}
      data-ink={look.ink}
      data-paper={look.paper}
    >
      <div className="card3d-scene" onPointerMove={lean} onPointerLeave={rest} onPointerCancel={rest}>
        <div className="card3d-tilt" ref={tilt}>
          <article
            className={children ? "card3d-inside paper writing" : "card3d-inside paper"}
            ref={inside}
            tabIndex={0}
            inert={!open}
            aria-label={children ? t.card.page : t.card.inside}
          >
            <div className="sheet">
              <Stickers items={look.stickers} />
              {children ?? <LetterSheet {...letter} />}
            </div>
          </article>
          <div className="card3d-cover">
            <button
              type="button"
              className="card3d-front"
              data-picture={picture ? true : undefined}
              style={relief && vars({ "--mat": relief.mat })}
              ref={cover}
              inert={open}
              onClick={() => toggle(true)}
            >
              {picture ? (
                <>
                  <span
                    className="card3d-window"
                    data-arch={relief ? true : undefined}
                    style={vars({ "--n": relief?.scene.length ?? 1 })}
                  >
                    {(relief?.scene ?? [picture.src]).map((src, i) => layer(src, i, i ? "" : picture.alt))}
                    {effect && !over && <Effects key={effect} kind={effect} />}
                  </span>
                  {relief?.front.map((src, i) => layer(src, i))}
                  {effect && over && <Effects key={effect} kind={effect} />}
                </>
              ) : (
                <>
                  <span className="card3d-kicker">{t.common.forYou}</span>
                  <span className="card3d-name">{letter.title}</span>
                  <span className="card3d-seal" aria-hidden="true">
                    U
                  </span>
                </>
              )}
              <span className="card3d-hint">{hint ?? (children ? t.card.openCard : t.card.openLetter)}</span>
            </button>
            <section className="card3d-back paper" aria-label={twoPages ? t.card.left : undefined} inert={!open}>
              <div className="sheet">
                <Stickers items={look.stickers} left />
                {left}
              </div>
            </section>
          </div>
        </div>
      </div>
      <div className="card3d-bar">
        {effect && !open && (
          <button type="button" className="quiet card3d-pause" onClick={() => setStill(!still)}>
            {still ? t.card.play : t.card.pause}
          </button>
        )}
        <div className="card3d-fold">
          {twoPages && (
            <button type="button" className="card3d-turn" onClick={() => turn(!isLeft)}>
              {isLeft ? t.card.seeRight : t.card.seeLeft}
            </button>
          )}
          <button type="button" onClick={() => toggle(false)}>
            {t.card.fold}
          </button>
        </div>
      </div>
    </div>
  );
}
