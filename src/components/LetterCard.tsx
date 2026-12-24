import { useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import { findDrawing } from "../data/cards.ts";

export const formatDate = (time: number) => new Date(time).toLocaleDateString("fr-FR", { dateStyle: "long" });

type Content = { title: string; body: string; signature?: string; createdAt?: number };

export function LetterSheet({ title, body, signature, createdAt }: Content) {
  return (
    <>
      {createdAt !== undefined && <p className="sheet-date">{formatDate(createdAt)}</p>}
      <h2 className="sheet-title">{title}</h2>
      <p className="sheet-body">{body}</p>
      {signature && <p className="sheet-sign">{signature}</p>}
    </>
  );
}

/* A folded card: the cover is hinged on the left edge of the inside page.
   Tilt is written straight to CSS variables, so the pointer causes no render.
   `cover` is a drawing id. `children` replaces the written page: the editor's fields. */
export function LetterCard({ cover: drawingId, children, ...letter }: Content & { cover?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const tilt = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const inside = useRef<HTMLElement>(null);
  // the src that failed, so that picking another drawing tries again
  const [broken, setBroken] = useState<string>();
  const drawing = findDrawing(drawingId);
  const picture = drawing?.src === broken ? undefined : drawing;

  // focus follows the card, once the target is no longer inert
  function toggle(next: boolean) {
    flushSync(() => setOpen(next));
    (next ? inside : cover).current?.focus({ preventScroll: true });
  }

  function lean(e: PointerEvent<HTMLDivElement>) {
    // the page stays still while writing
    if (children || e.pointerType !== "mouse" || !tilt.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const max = open ? 2 : 8; // nearly flat while reading
    tilt.current.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * max}deg`);
    tilt.current.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * max}deg`);
  }

  function rest() {
    tilt.current?.style.removeProperty("--rx");
    tilt.current?.style.removeProperty("--ry");
  }

  return (
    <div className="card3d" data-open={open || undefined}>
      <div className="card3d-scene" onPointerMove={lean} onPointerLeave={rest}>
        <div className="card3d-tilt" ref={tilt}>
          <article
            className={children ? "card3d-inside paper writing" : "card3d-inside paper"}
            ref={inside}
            tabIndex={0}
            inert={!open}
            aria-label={children ? "Page de la lettre" : "Contenu de la lettre"}
          >
            {children ?? <LetterSheet {...letter} />}
          </article>
          <div className="card3d-cover">
            <button
              type="button"
              className="card3d-front"
              data-picture={picture ? true : undefined}
              ref={cover}
              inert={open}
              onClick={() => toggle(true)}
            >
              {picture ? (
                <img src={picture.src} alt={picture.alt ?? picture.title} onError={() => setBroken(picture.src)} />
              ) : (
                <>
                  <span className="card3d-kicker">Une lettre pour vous</span>
                  <span className="card3d-name">{letter.title}</span>
                  <span className="card3d-seal" aria-hidden="true">
                    U
                  </span>
                </>
              )}
              <span className="card3d-hint">{children ? "Ouvrir la carte" : "Ouvrir la lettre"}</span>
            </button>
            <div className="card3d-back paper" />
          </div>
        </div>
      </div>
      <button type="button" className="card3d-fold" onClick={() => toggle(false)}>
        Refermer la carte
      </button>
    </div>
  );
}
