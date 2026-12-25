import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { FONTS, INKS, LIMITS, OPENINGS, PAPERS, STUCK } from "../../shared/api.ts";
import type { Look, Sticker } from "../../shared/api.ts";
import type { Theme } from "../data/cards.ts";
import { stickerName, stickersOf, stickerSrc } from "../data/stickers.ts";
import { loadFont } from "../fonts.ts";
import { useLang, useStrings } from "../i18n/index.ts";
import { readPhoto } from "../photo.ts";
import { openingSrc } from "./Opening.tsx";
import { fit, pageAt } from "./Stickers.tsx";

const PARTS = ["font", "ink", "paper", "stickers", "opening"] as const;
// where the next sticker lands: corners first
const SPOTS = [[18, 86], [82, 14], [82, 86], [18, 14], [50, 88], [84, 50], [16, 50], [50, 12]] as const;
const PHOTO_SPOTS = [[36, 26], [64, 70], [68, 28], [32, 72], [50, 48], [50, 20]] as const;

// shown while the card is open: see .look in styles.css
export function LookPanel({
  look,
  theme,
  left,
  onLeft,
  onLook,
  onPreview,
}: {
  look: Look;
  theme: Theme;
  left: boolean;
  onLeft: (left: boolean) => void;
  onLook: (look: Look) => void;
  onPreview: () => void;
}) {
  const t = useStrings();
  const lang = useLang();
  // on a small screen, one part at a time
  const [part, setPart] = useState<(typeof PARTS)[number]>("font");
  const file = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [refused, setRefused] = useState(false);
  // the letter can change, or be sent, while a photo is being read
  const latest = useRef({ look, onLook });
  latest.current = { look, onLook };
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => void (gone.current = true);
  }, []);
  const onPage = (items: Sticker[], side: boolean) => items.filter((s) => s.left === side).length;
  const photos = look.stickers.filter((s) => s.photo).length;
  // each choice is written in its own font
  useEffect(() => FONTS.forEach(loadFont), []);

  const stick = (s: Sticker) => {
    const { look, onLook } = latest.current;
    const next = { ...look, stickers: [...look.stickers, fit(s)] };
    latest.current.look = next;
    onLook(next);
  };

  // pulled from the panel, a sticker follows the pointer and lands where it is let go.
  // not the browser's own drag: over the text, that one pastes the address of the picture
  const pull = useRef({ x: 0, y: 0, moved: false });
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number }>();

  function grab(e: PointerEvent<HTMLElement>) {
    if (e.button) return;
    pull.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function drag(e: PointerEvent<HTMLElement>, id: string) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    pull.current.moved ||= Math.hypot(e.clientX - pull.current.x, e.clientY - pull.current.y) > 10; // a finger shakes
    if (pull.current.moved) setGhost({ id, x: e.clientX, y: e.clientY });
  }

  function drop(e: PointerEvent, id: string) {
    setGhost(undefined);
    const spot = pull.current.moved ? pageAt(e.clientX, e.clientY) : undefined;
    if (!spot) return;
    onLeft(spot.left);
    if (onPage(latest.current.look.stickers, spot.left) < LIMITS.stickers) stick({ ...STUCK, id, ...spot });
  }

  // on the left page only: under the text, a photo would make it unreadable
  async function addPhotos(files: File[]) {
    setReading(true);
    setRefused(false);
    onLeft(true);
    for (const f of files) {
      try {
        const { src, ratio, cutout } = await readPhoto(f);
        if (gone.current) return;
        const { stickers } = latest.current.look;
        const n = stickers.filter((s) => s.photo).length;
        if (n >= LIMITS.photos || onPage(stickers, true) >= LIMITS.stickers) break;
        const [x, y] = PHOTO_SPOTS[n % PHOTO_SPOTS.length]!;
        const r = Math.round(Math.min(1000, Math.max(10, ratio * 100)));
        stick({ id: cutout ? "cutout" : "photo", x, y, w: ratio > 1 ? 44 : 58, r, left: true, photo: src });
      } catch {
        setRefused(true);
      }
    }
    setReading(false);
  }

  const choices = <K extends "font" | "ink" | "paper" | "opening">(
    key: K,
    ids: readonly Look[K][],
    names: Record<Look[K], string>,
    chip: string,
    more?: ReactNode,
  ) => (
    <fieldset className={`look-${key}`} data-shown={part === key || undefined}>
      <legend>{t.look[key]}</legend>
      {ids.map((id) => (
        <label key={id} title={names[id]}>
          <input type="radio" name={key} className="sr-only" checked={look[key] === id} onChange={() => onLook({ ...look, [key]: id })} />
          <span className={`chip ${chip}`} {...{ [`data-${key}`]: id }}>
            {key === "font" && "Aa 字"}
            {key === "opening" && (id === "none" ? "–" : <img src={openingSrc(id)} alt="" draggable={false} />)}
          </span>
          <span className={key === "ink" ? "sr-only" : undefined}>{names[id]}</span>
        </label>
      ))}
      {more}
    </fieldset>
  );

  return (
    <section className="look" aria-label={t.look.title}>
      <h2>{t.look.title}</h2>
      <div className="look-tabs">
        {PARTS.map((p) => (
          <button key={p} type="button" aria-pressed={p === part} onClick={() => setPart(p)}>
            {t.look[p]}
          </button>
        ))}
      </div>
      {choices("font", FONTS, t.look.fonts, "chip-font")}
      {choices("ink", INKS, t.look.inks, "chip-ink")}
      {choices("paper", PAPERS, t.look.papers, "paper")}
      <fieldset className="look-stickers" data-shown={part === "stickers" || undefined} aria-describedby="stickers-hint">
        <legend>{t.look.stickers}</legend>
        <div className="look-side" role="group" aria-label={t.look.side}>
          {[true, false].map((side) => (
            <button key={String(side)} type="button" aria-pressed={side === left} onClick={() => onLeft(side)}>
              {side ? t.card.left : t.card.right}
            </button>
          ))}
        </div>
        {stickersOf(theme).map((id) => (
          <button
            key={id}
            type="button"
            aria-label={t.look.add(stickerName(id, lang)!)}
            className="look-sticker"
            disabled={onPage(look.stickers, left) >= LIMITS.stickers}
            onPointerDown={grab}
            onPointerMove={(e) => drag(e, id)}
            onPointerUp={(e) => drop(e, id)}
            onPointerCancel={() => setGhost(undefined)}
            onClick={(e) => {
              if (e.detail && pull.current.moved) return; // the end of a pull, not a click. 0: the keyboard
              const [x, y] = SPOTS[onPage(look.stickers, left) % SPOTS.length]!;
              stick({ ...STUCK, id, x, y, left });
            }}
          >
            <img src={stickerSrc(id)} alt="" draggable={false} />
          </button>
        ))}
        {ghost &&
          createPortal(
            <img className="look-ghost" src={stickerSrc(ghost.id)} alt="" style={{ left: ghost.x, top: ghost.y }} />,
            document.body,
          )}
        <p id="stickers-hint" className="hint">
          {t.look.hint(onPage(look.stickers, left))}
        </p>
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = [...e.target.files!];
            e.target.value = ""; // the same file can be chosen again
            if (files.length) addPhotos(files);
          }}
        />
        <button
          type="button"
          className="look-photo"
          disabled={reading || photos >= LIMITS.photos || onPage(look.stickers, true) >= LIMITS.stickers}
          onClick={() => file.current!.click()}
        >
          {reading ? t.common.wait : t.look.addPhoto(photos)}
        </button>
        {refused && (
          <p role="alert" className="error">
            {t.look.refused}
          </p>
        )}
      </fieldset>
      {choices(
        "opening",
        OPENINGS,
        t.look.openings,
        "chip-opening",
        <button type="button" className="quiet" disabled={look.opening === "none"} onClick={onPreview}>
          {t.look.preview}
        </button>,
      )}
    </section>
  );
}
