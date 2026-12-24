import { useEffect, useRef, useState } from "react";
import type { drawings } from "../data/cards.ts";
import { useStrings } from "../i18n/index.ts";
import { Burst } from "./Effects.tsx";
import type { Effect } from "./Effects.tsx";

type Drawing = ReturnType<typeof drawings>[number];

// thrown by the button when it is pressed. how its picture moves is in styles.css
const THROWN: Record<Drawing["theme"], Effect> = {
  everyday: "butterflies",
  christmas: "snow",
  newyear: "stars",
  lunar: "embers",
  birthday: "confetti",
  love: "hearts",
  wedding: "petals",
  birth: "bubbles",
  halloween: "bats",
};

export function Themes({ cards, value, onPick }: { cards: Drawing[]; value?: string; onPick: (id: string) => void }) {
  const t = useStrings();
  const [burst, setBurst] = useState({ theme: "", n: 0 });
  const themes = [...new Set(cards.map((d) => d.theme))];

  // on a small screen this is a strip: keep the chosen one in sight
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chosen = strip.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (chosen) strip.current!.scrollTo({ left: chosen.offsetLeft - (strip.current!.clientWidth - chosen.offsetWidth) / 2, behavior: "smooth" });
  }, [value]);

  if (themes.length < 2) return null;

  return (
    <div className="themes" role="group" aria-label={t.write.theme} ref={strip}>
      {themes.map((theme) => {
        const first = cards.find((d) => d.theme === theme)!;
        return (
          <button
            key={theme}
            type="button"
            data-theme={theme}
            aria-pressed={theme === value}
            onClick={() => {
              setBurst({ theme, n: burst.n + 1 });
              onPick(first.id);
            }}
          >
            {/* only this grows: the button keeps its size, so it never moves under the pointer */}
            <span className="theme-in">
              <span className="theme-pic">
                <img src={first.src} alt="" />
                {burst.theme === theme && <Burst key={burst.n} kind={THROWN[theme]} onEnd={() => setBurst((b) => ({ ...b, theme: "" }))} />}
              </span>
              {t.themes[theme]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
