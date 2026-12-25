import { useRef } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { LIMITS } from "../../shared/api.ts";
import type { Sticker } from "../../shared/api.ts";
import { stickerName, stickerSrc } from "../data/stickers.ts";
import { useLang, useStrings } from "../i18n/index.ts";

const at = ({ x, y, w, r }: Sticker) => ({ "--x": x, "--y": y, "--w": w, "--r": r }) as CSSProperties;

// under the text, so that they never hide a word, however it wraps on the reader's screen
export function Stickers({ items, left = false }: { items: Sticker[]; left?: boolean }) {
  const t = useStrings();
  const lang = useLang();
  return (
    <div className="stickers">
      {items.map((s, i) => {
        if (s.left !== left) return null;
        const name = s.photo ? t.look.photo : stickerName(s.id, lang);
        return (
          name && (
            <img
              key={i}
              className={s.id === "photo" ? "sticker print" : "sticker"}
              style={at(s)}
              src={s.photo ?? stickerSrc(s.id)}
              alt={name}
              draggable={false}
            />
          )
        );
      })}
    </div>
  );
}

// a whole sticker stays on the page, which is 5:7
export function fit(s: Sticker): Sticker {
  const w = Math.round(Math.max(12, Math.min(s.w, 92, 12_600 / s.r)));
  const inside = (value: number, half: number) => Math.round(Math.min(100 - half, Math.max(half, value)));
  return { ...s, w, x: inside(s.x, w / 2 + 2), y: inside(s.y, (w * s.r) / 280 + 1) };
}

// the page of the open card under the pointer, and the place on it
export function pageAt(x: number, y: number) {
  const page = document.elementFromPoint(x, y)?.closest(".card3d-inside, .card3d-back");
  if (!page) return;
  const box = page.getBoundingClientRect();
  return {
    left: page.matches(".card3d-back"),
    x: ((x - box.left) / box.width) * 100,
    y: ((y - box.top) / box.height) * 100,
  };
}

// over the text: what the writer grabs
export function StickerHandles({
  items,
  left = false,
  onItems,
}: {
  items: Sticker[];
  left?: boolean;
  onItems: (items: Sticker[]) => void;
}) {
  const t = useStrings();
  const lang = useLang();
  const layer = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; y: number; from: Sticker }>(undefined);

  const set = (i: number, next: Sticker) => onItems(items.map((s, k) => (k === i ? fit(next) : s)));
  const remove = (i: number) => onItems(items.filter((_, k) => k !== i));

  function grab(e: PointerEvent<HTMLElement>, i: number) {
    grip.current = { x: e.clientX, y: e.clientY, from: items[i]! };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus(); // Safari does not do it by itself
  }

  // from where it was grabbed: the left page leans, a position read on it would jump
  function drag(e: PointerEvent<HTMLElement>, i: number, resize = false) {
    if (!grip.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { from } = grip.current;
    const { width } = layer.current!.getBoundingClientRect();
    const dx = ((e.clientX - grip.current.x) / width) * 100;
    const dy = ((e.clientY - grip.current.y) / width) * 100;
    set(i, resize ? { ...from, w: from.w + dx + dy } : { ...from, x: from.x + dx, y: from.y + dy / 1.4 });
  }

  // let go over the other page: it goes there. a photo stays on the left one, see LookPanel
  function drop(e: PointerEvent, i: number) {
    const s = items[i]!;
    const spot = s.photo ? undefined : pageAt(e.clientX, e.clientY);
    if (!spot || spot.left === left || items.filter((o) => o.left === spot.left).length >= LIMITS.stickers) return;
    set(i, { ...s, ...spot });
  }

  function press(e: KeyboardEvent, i: number) {
    const s = items[i]!;
    if (e.key === "ArrowLeft") set(i, { ...s, x: s.x - 2 });
    else if (e.key === "ArrowRight") set(i, { ...s, x: s.x + 2 });
    else if (e.key === "ArrowUp") set(i, { ...s, y: s.y - 2 });
    else if (e.key === "ArrowDown") set(i, { ...s, y: s.y + 2 });
    else if (e.key === "+" || e.key === "=") set(i, { ...s, w: s.w + 4 });
    else if (e.key === "-") set(i, { ...s, w: s.w - 4 });
    else if (e.key === "Delete" || e.key === "Backspace") remove(i);
    else return;
    e.preventDefault();
  }

  return (
    <div className="stickers handles" ref={layer}>
      {items.map((s, i) => {
        if (s.left !== left) return null;
        const name = s.photo ? t.look.photo : (stickerName(s.id, lang) ?? s.id);
        return (
          <div key={i} className="sticker" style={at(s)}>
            <button
              type="button"
              className="sticker-move"
              aria-label={t.look.move(name)}
              onPointerDown={(e) => grab(e, i)}
              onPointerMove={(e) => drag(e, i)}
              onPointerUp={(e) => drop(e, i)}
              onKeyDown={(e) => press(e, i)}
            />
            <button type="button" className="sticker-off" aria-label={t.look.remove(name)} onClick={() => remove(i)}>
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="m1 1 8 8M9 1 1 9" />
              </svg>
            </button>
            {/* the keyboard has + and - */}
            <span
              className="sticker-size"
              aria-hidden="true"
              onMouseDown={(e) => e.preventDefault()} // keeps the focus, which shows this handle on a touch screen
              onPointerDown={(e) => grab(e, i)}
              onPointerMove={(e) => drag(e, i, true)}
            >
              <svg viewBox="0 0 10 10">
                <path d="M1.5 1.5l7 7M1.5 4.5v-3h3M8.5 5.5v3h-3" />
              </svg>
            </span>
          </div>
        );
      })}
    </div>
  );
}
