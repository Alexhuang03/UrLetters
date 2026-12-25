import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { FONTS, INKS, LIMITS, OPENINGS, PAPERS } from "../../shared/api.ts";
import type { Look } from "../../shared/api.ts";
import type { Theme } from "../data/cards.ts";
import { stickerName, stickersOf, stickerSrc } from "../data/stickers.ts";
import { loadFont } from "../fonts.ts";
import { useLang, useStrings } from "../i18n/index.ts";
import { openingSrc } from "./Opening.tsx";

const PARTS = ["font", "ink", "paper", "stickers", "opening"] as const;
// where the next sticker lands: corners first
const SPOTS = [[18, 86], [82, 14], [82, 86], [18, 14], [50, 88], [84, 50], [16, 50], [50, 12]] as const;

// shown while the card is open: see .look in styles.css
export function LookPanel({
  look,
  theme,
  onLook,
  onPreview,
}: {
  look: Look;
  theme: Theme;
  onLook: (look: Look) => void;
  onPreview: () => void;
}) {
  const t = useStrings();
  const lang = useLang();
  // on a small screen, one part at a time
  const [part, setPart] = useState<(typeof PARTS)[number]>("font");
  // each choice is written in its own font
  useEffect(() => FONTS.forEach(loadFont), []);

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
            {key === "opening" && (id === "none" ? "–" : <img src={openingSrc(id)} alt="" />)}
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
        {stickersOf(theme).map((id) => (
          <button
            key={id}
            type="button"
            aria-label={t.look.add(stickerName(id, lang)!)}
            disabled={look.stickers.length >= LIMITS.stickers}
            onClick={() => {
              const [x, y] = SPOTS[look.stickers.length % SPOTS.length]!;
              onLook({ ...look, stickers: [...look.stickers, { id, x, y }] });
            }}
          >
            <img src={stickerSrc(id)} alt="" />
          </button>
        ))}
        <p id="stickers-hint" className="hint">
          {t.look.hint(look.stickers.length)}
        </p>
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
