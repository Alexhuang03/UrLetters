import { useEffect, useRef, useState } from "react";
import type { AnimationEvent, ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Look } from "../../shared/api.ts";
import { useStrings } from "../i18n/index.ts";
import "./Opening.css";

// from the back to the front. drawn by tools/art/openings.mjs, moved by Opening.css
const LAYERS: Record<Look["opening"], string[]> = {
  envelope: ["back", "flapin", "front", "flap", "seal", "burst"],
  gift: ["back", "front", "lid", "burst"],
  mailbox: ["back", "door", "flag", "garden", "burst"],
  curtain: ["back", "left", "right", "valance", "burst"],
  bottle: ["roll", "glass", "cork", "sea", "burst"],
  none: [],
};

export const openingSrc = (id: string) => `/art/openings/${id}.webp`;

/* What the recipient receives: a click brings the card out, then the card opens as usual. */
export function Opening({ kind, children }: { kind: Look["opening"]; children: ReactNode }) {
  const t = useStrings();
  const root = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<"closed" | "opening" | "out">(kind === "none" ? "out" : "closed");
  // the layers appear together. the button does not wait for them
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const layers = [...root.current!.querySelectorAll<HTMLImageElement>(":scope > img")];
    Promise.allSettled(layers.map((img) => img.decode())).then(() => setReady(true));
  }, []);

  // the card is in place: from now on, an ordinary card
  function end(e: AnimationEvent) {
    if (stage !== "opening" || !(e.target as Element).matches(".card3d-scene")) return;
    flushSync(() => setStage("out"));
    root.current?.querySelector<HTMLElement>(".card3d-front")?.focus({ preventScroll: true });
  }

  return (
    <div className="opening" data-kind={kind} data-stage={stage} data-ready={ready || undefined} ref={root} onAnimationEnd={end}>
      <div inert={stage !== "out"}>{children}</div>
      {stage !== "out" && LAYERS[kind].map((name) => <img key={name} src={openingSrc(`${kind}-${name}`)} alt="" className={`op-${name}`} />)}
      {stage === "closed" && (
        <button type="button" className="opening-tap" onClick={() => setStage("opening")}>
          <span aria-hidden="true">{t.common.forYou}</span>
          <span>{t.letter.tap}</span>
        </button>
      )}
    </div>
  );
}
