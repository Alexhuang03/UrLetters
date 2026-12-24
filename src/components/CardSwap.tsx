// Card swap, from Bencho (https://bencho.dev/blocks/card-swap). MIT licence: bencho.dev/licence
import { useEffect, useRef, useState } from "react";
import "./CardSwap.css";

/* ══ Card swap ════════════════════════════════════════════
   A stack of photo cards in depth, each a step further back and up
   to the right, slanted. Press the front card, or drag and fling it,
   and it goes straight to the back while the rest step forward.
   With Auto on it also does that by itself every few seconds,
   pausing while a pointer is on the stack.

   ── A CARD IS ITS SLOT ──────────────────────────────────
   The order is the only state: which card is in front, which is
   behind it. A slot is a fixed transform, so moving a card is
   changing its slot and letting the transition carry it — the card
   sent back takes the back slot's paint order AT ONCE and travels
   there behind the others. That needs the paint order to be the
   z-index and not the depth, so the stage is flat (no preserve-3d)
   and the perspective sits on the stage itself, aimed at the
   block's middle as it was when it sat on .csw. */

const W = 360;
const H = 350;
const CW = 196;
const CH = 246;
const STEP_X = 34;
const STEP_Y = 26;
const STEP_Z = 70;
// block has room for slots 0..3. extra cards wait on slot 3, hidden
const DEPTH = 3;

export type CardItem =
  | { kind: "image"; id: string; title: string; src: string; alt?: string }
  | { kind: "letter"; id: string; title: string; body: string; signature?: string; cover?: string };

const slot = (k: number) =>
  `translate3d(${k * STEP_X}px, ${-k * STEP_Y}px, ${-k * STEP_Z}px) skewY(6deg)`;

// cards can change after mount: keep known order, drop gone, append new
const merge = (order: string[], ids: string[]) => [
  ...order.filter((id) => ids.includes(id)),
  ...ids.filter((id) => !order.includes(id)),
];

export function CardSwap({
  cards,
  label,
  onOpen,
  /* off by default: a stack that reshuffles itself on a timer is a
     thing that keeps moving while you are reading the page */
  auto = false,
  /* seconds between swaps, when it is on */
  every = 4,
}: {
  cards: CardItem[];
  label: string;
  onOpen?: (card: CardItem) => void;
  auto?: boolean;
  every?: number;
}) {
  const ids = cards.map((c) => c.id);
  const [order, setOrder] = useState(ids);
  const [broken, setBroken] = useState<string[]>([]);
  const els = useRef<Record<string, HTMLDivElement | null>>({});
  const st = useRef({ hover: false, drag: null as null | { id: string; real: boolean; pid: number; x: number; y: number; dx: number; dy: number; t: number } });

  /* send the front card to the back: it takes the back slot now, from
     wherever it is — the front slot, or where a drag left it */
  /* every card goes back to its slot: no drag survives a swap, so a
     card can never be left holding where a hand once put it */
  const settle = () => {
    for (const el of Object.values(els.current)) if (el) { el.style.transition = ""; el.style.transform = ""; }
  };

  const swap = () => {
    settle();
    setOrder((o) => {
      const now = merge(o, ids);
      return [...now.slice(1), ...now.slice(0, 1)];
    });
  };

  /* ── the drag ────────────────────────────────────────────
     Only the card that was grabbed moves, and the window hears the
     gesture, so it cannot be lost off the edge of the block or picked
     up by a card the pointer passes over. A real press takes over from
     a scripted one. Past a little way the card is on a rubber band, so
     a long drag cannot carry it out of the block. */
  const unhook = useRef(() => {});
  useEffect(() => () => unhook.current(), []);
  const grab = (e: React.PointerEvent<HTMLDivElement>, id: string, front: boolean) => {
    const s = st.current;
    if (s.drag && e.nativeEvent.isTrusted && !s.drag.real) { unhook.current(); s.drag = null; settle(); }
    if (!front || s.drag || e.button !== 0) return;
    const el = e.currentTarget;
    s.drag = { id, real: e.nativeEvent.isTrusted, pid: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now() };
    el.style.transition = "none";
    const rub = (d: number) => 160 * Math.tanh(d / 160);
    const mine = (ev: PointerEvent) => !!s.drag && ev.pointerId === s.drag.pid && ev.isTrusted === s.drag.real;
    const mv = (ev: PointerEvent) => {
      if (!mine(ev) || !s.drag) return;
      const d = s.drag;
      d.dx = ev.clientX - d.x;
      d.dy = ev.clientY - d.y;
      const x = rub(d.dx), y = rub(d.dy);
      el.style.transform = `${slot(0)} translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(x * 0.05).toFixed(2)}deg)`;
    };
    const up = (ev: PointerEvent) => {
      if (!mine(ev) || !s.drag) return;
      const d = s.drag;
      s.drag = null;
      unhook.current();
      const far = Math.hypot(d.dx, d.dy);
      const quick = far / Math.max(1, performance.now() - d.t) > 0.6;
      /* a press, or a drag far or quick enough: to the back */
      if (ev.type !== "pointercancel" && (far < 6 || far > 70 || (quick && far > 24))) { swap(); return; }
      /* not far enough: it springs back into the front slot */
      settle();
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    unhook.current = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      unhook.current = () => {};
    };
  };

  /* the timer: one swap every few seconds, unless a hand is on it */
  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(() => {
      if (!st.current.hover && !st.current.drag && !document.hidden) swap();
    }, Math.max(1.5, every) * 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, every, order, cards]);

  const now = merge(order, ids);
  const top = cards.find((c) => c.id === now[0]);
  if (!top) return null;

  return (
    <section className="csw-set" aria-label={label}>
      <div
        className="csw"
        style={{ width: W, height: H }}
        onPointerEnter={() => { st.current.hover = true; }}
        onPointerLeave={() => { st.current.hover = false; }}
      >
        <div className="csw-stage" style={{ width: CW, height: CH }}>
          {cards.map((c) => {
            const k = now.indexOf(c.id);
            const front = k === 0;
            return (
              <div
                key={c.id}
                ref={(el) => { els.current[c.id] = el; }}
                className="csw-card"
                data-front={front || undefined}
                data-hidden={k > DEPTH || undefined}
                aria-hidden={!front}
                /* the slot is a variable the stylesheet turns into the
                   transform; the drag writes the transform itself, which
                   wins until it is cleared */
                style={{
                  zIndex: cards.length - k,
                  ["--t" as string]: slot(Math.min(k, DEPTH)),
                }}
                onPointerDown={(e) => grab(e, c.id, front)}
              >
                {c.kind === "letter" ? (
                  <div className="csw-letter">
                    <p className="csw-excerpt">{c.body}</p>
                    {c.signature && <p className="csw-sign">{c.signature}</p>}
                  </div>
                ) : broken.includes(c.src) ? (
                  <div className="csw-photo csw-missing">Image indisponible</div>
                ) : (
                  <img
                    className="csw-photo"
                    src={c.src}
                    alt={c.alt ?? c.title}
                    draggable={false}
                    onError={() => setBroken((b) => [...b, c.src])}
                  />
                )}
                <div className="csw-tag">{c.title}</div>
              </div>
            );
          })}
        </div>
      </div>
      {/* keyboard and screen reader path: same actions, no drag needed */}
      <div className="csw-controls">
        <button type="button" onClick={swap}>Carte suivante</button>
        {onOpen && <button type="button" onClick={() => onOpen(top)}>Ouvrir « {top.title} »</button>}
      </div>
      <p className="csw-sr" aria-live={auto ? "off" : "polite"}>Au premier plan : {top.title}</p>
    </section>
  );
}
