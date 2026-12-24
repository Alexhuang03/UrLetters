import type { CSSProperties } from "react";
import "./Effects.css";

const COUNT = { snow: 30, stars: 14, embers: 20, fireworks: 6, bats: 6, gulls: 5, butterflies: 7, bubbles: 14, confetti: 28, petals: 16, hearts: 14 };
export type Effect = keyof typeof COUNT;

// spread out without a pattern, and the same at every render
const spread = (i: number, step: number) => ((i + 1) * step) % 1;

// particles only: their look and movement are in Effects.css
export function Effects({ kind }: { kind: Effect }) {
  return (
    <span className="fx" data-fx={kind} aria-hidden="true">
      {Array.from({ length: COUNT[kind] }, (_, i) => (
        <i key={i} style={{ "--x": spread(i, 0.618), "--y": spread(i, 0.755), "--r": spread(i, 0.367) } as CSSProperties} />
      ))}
    </span>
  );
}

// a few of the same particles, thrown once from the middle of a button. all end together
export function Burst({ kind, onEnd }: { kind: Effect; onEnd: () => void }) {
  return (
    <span className="burst" data-fx={kind} aria-hidden="true" onAnimationEnd={onEnd}>
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={{ "--a": i / 12, "--x": spread(i, 0.618), "--y": spread(i, 0.755), "--r": spread(i, 0.367) } as CSSProperties} />
      ))}
    </span>
  );
}
