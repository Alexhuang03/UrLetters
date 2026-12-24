import { useRef } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import type { Sticker } from "../../shared/api.ts";
import { stickerName, stickerSrc } from "../data/stickers.ts";
import { useLang, useStrings } from "../i18n/index.ts";

const at = ({ x, y }: Sticker) => ({ "--x": x, "--y": y }) as CSSProperties;

// under the text, so that they never hide a word, however it wraps on the reader's screen
export function Stickers({ items }: { items: Sticker[] }) {
  const lang = useLang();
  return (
    <div className="stickers">
      {items.map((s, i) => {
        const name = stickerName(s.id, lang);
        return name && <img key={i} className="sticker" style={at(s)} src={stickerSrc(s.id)} alt={name} />;
      })}
    </div>
  );
}

// a whole sticker stays on the page
const inside = (value: number, edge: number) => Math.round(Math.min(100 - edge, Math.max(edge, value)));

// over the text: what the writer grabs
export function StickerHandles({ items, onItems }: { items: Sticker[]; onItems: (items: Sticker[]) => void }) {
  const t = useStrings();
  const lang = useLang();
  const layer = useRef<HTMLDivElement>(null);
  const grip = useRef({ x: 0, y: 0 }); // from the pointer to the centre of the sticker

  const place = (i: number, x: number, y: number) =>
    onItems(items.map((s, k) => (k === i ? { ...s, x: inside(x, 13), y: inside(y, 9) } : s)));
  const remove = (i: number) => onItems(items.filter((_, k) => k !== i));

  function grab(e: PointerEvent<HTMLElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    grip.current = { x: box.left + box.width / 2 - e.clientX, y: box.top + box.height / 2 - e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus(); // Safari does not do it by itself
  }

  function drag(e: PointerEvent<HTMLElement>, i: number) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { left, top, width } = layer.current!.getBoundingClientRect();
    // the layer has no height: the page is 5:7
    place(i, ((e.clientX + grip.current.x - left) / width) * 100, ((e.clientY + grip.current.y - top) / (width * 1.4)) * 100);
  }

  function press(e: KeyboardEvent, i: number) {
    const s = items[i]!;
    if (e.key === "ArrowLeft") place(i, s.x - 2, s.y);
    else if (e.key === "ArrowRight") place(i, s.x + 2, s.y);
    else if (e.key === "ArrowUp") place(i, s.x, s.y - 2);
    else if (e.key === "ArrowDown") place(i, s.x, s.y + 2);
    else if (e.key === "Delete" || e.key === "Backspace") remove(i);
    else return;
    e.preventDefault();
  }

  return (
    <div className="stickers handles" ref={layer}>
      {items.map((s, i) => {
        const name = stickerName(s.id, lang) ?? s.id;
        return (
          <div key={i} className="sticker" style={at(s)}>
            <button
              type="button"
              className="sticker-move"
              aria-label={t.look.move(name)}
              onPointerDown={grab}
              onPointerMove={(e) => drag(e, i)}
              onKeyDown={(e) => press(e, i)}
            />
            <button type="button" className="sticker-off" aria-label={t.look.remove(name)} onClick={() => remove(i)}>
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="m1 1 8 8M9 1 1 9" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
