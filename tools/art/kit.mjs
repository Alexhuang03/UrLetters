// Drawing kit for the covers: every motif is generated, detail comes from repetition.
// Shapes are strings of SVG. Gradients and symbols register themselves and are
// copied only into the files that use them.

let seed = 1;
export const reseed = (n) => void (seed = n);
export const rnd = (a, b) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};
export const pick = (list) => list[Math.floor(rnd(0, list.length))];
export const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i, count > 1 ? i / (count - 1) : 0)).join("");
export const n = (v) => Math.round(v * 10) / 10;
export const polar = (x, y, d, deg) => [x + Math.cos((deg * Math.PI) / 180) * d, y + Math.sin((deg * Math.PI) / 180) * d];

/* ── registry ── */
const defs = new Map();
const keys = new Map();
const named = (key, make) => {
  if (!keys.has(key)) {
    const id = `d${keys.size.toString(36)}`;
    keys.set(key, id);
    defs.set(id, make(id));
  }
  return keys.get(key);
};
const stop = (stops) => stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ""}/>`).join("");
// linear gradient, top to bottom unless told otherwise
export const lg = (stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `url(#${named(`l${[x1, y1, x2, y2]}${stops}`, (id) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stop(stops)}</linearGradient>`)})`;
export const rg = (stops, cx = 0.5, cy = 0.5, r = 0.5) =>
  `url(#${named(`r${[cx, cy, r]}${stops}`, (id) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stop(stops)}</radialGradient>`)})`;
// a motif drawn once, placed many times
const symbol = (key, make) => named(`s${key}`, (id) => `<g id="${id}">${make()}</g>`);
export const place = (id, x, y, s = 1, r = 0, flip = 1) =>
  `<use href="#${id}" transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${n(r)})` : ""}${s === 1 && flip === 1 ? "" : ` scale(${n(s * flip * 100) / 100} ${n(s * 100) / 100})`}"/>`;

export function svg(w, h, body) {
  const wanted = new Set();
  const collect = (text) => {
    for (const [, id] of text.matchAll(/(?:href="#|url\(#)(\w+)/g)) {
      if (!wanted.has(id) && defs.has(id)) {
        wanted.add(id);
        collect(defs.get(id));
      }
    }
  };
  collect(body);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${[...wanted].map((id) => defs.get(id)).join("")}</defs>${body}</svg>\n`;
}

/* ── shapes ── */
export const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
export const L = (d, stroke, w, more = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${more.includes("linecap") ? "" : ' stroke-linecap="round"'} stroke-linejoin="round"${more}/>`;
export const C = (x, y, r, fill, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more}/>`;
export const E = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${more}/>`;
export const R = (x, y, w, h, fill, rx = 0, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}"${more}/>`;
export const at = (x, y, s, body, r = 0, flip = 1) => `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${n(r)})` : ""} scale(${s * flip} ${s})">${body}</g>`;
export const fade = (o, body) => `<g opacity="${o}">${body}</g>`;
export const sky = (...stops) => R(0, 0, 400, 500, lg(stops));
export const glow = (x, y, r, color, a = 0.8) => C(x, y, r, rg([[0, color, a], [0.35, color, a * 0.45], [1, color, 0]]));

/* ── gold ── */
export const GOLD = lg([[0, "#fbeeb8"], [0.3, "#d5a748"], [0.5, "#f7e3a0"], [0.72, "#b98431"], [1, "#e9c873"]], 0, 0, 1, 1);
const [LIT, DIM] = ["#f8e6a6", "#b5822f"];
// faceted star: each point has a lit and a dim side
export const star = (x, y, r, points = 8) =>
  place(
    symbol(`star${points}`, () =>
      Array.from({ length: points }, (_, i) => {
        const a = (360 / points) * i - 90, d = i % 2 ? 46 : 100, [tx, ty] = polar(0, 0, d, a);
        const [ax, ay] = polar(0, 0, 17, a - 180 / points), [bx, by] = polar(0, 0, 17, a + 180 / points);
        return P(`M0 0 L${n(ax)} ${n(ay)} L${n(tx)} ${n(ty)} Z`, LIT) + P(`M0 0 L${n(bx)} ${n(by)} L${n(tx)} ${n(ty)} Z`, DIM);
      }).join("") + C(0, 0, 5, "#fff6cf"),
    ), x, y, r / 100);
export const sparkle = (x, y, r, fill = GOLD) => P(`M${x} ${n(y - r)} Q${x} ${y} ${n(x + r)} ${y} Q${x} ${y} ${x} ${n(y + r)} Q${x} ${y} ${n(x - r)} ${y} Q${x} ${y} ${x} ${n(y - r)} Z`, fill);
export const dust = (count, x1, y1, x2, y2, fill, r1 = 0.6, r2 = 1.8) => `<g fill="${fill}">${times(count, () => `<circle cx="${n(rnd(x1, x2))}" cy="${n(rnd(y1, y2))}" r="${n(rnd(r1, r2))}" opacity="${n(rnd(0.4, 1))}"/>`)}</g>`;
export const flake = (x, y, r, color = "#ffffff", heart = true) =>
  place(
    symbol(`flake${color}${heart}`, () =>
      times(6, (i) => `<g transform="rotate(${i * 60})">${L("M0 0 V-96 M0 -30 L-15 -46 M0 -30 L15 -46 M0 -54 L-20 -74 M0 -54 L20 -74 M0 -76 L-12 -90 M0 -76 L12 -90", color, 7)}${P("M0 -14 L-9 -26 L0 -40 L9 -26 Z", color)}${C(0, -97, 5, color)}</g>`) +
      (heart ? place(star8(), 0, 0, 0.24) : C(0, 0, 9, color)),
    ), x, y, r / 100, rnd(0, 30));
const star8 = () => /#(\w+)/.exec(star(0, 0, 1))[1];

/* ── greenery ── */
// fir twig pointing right, 100 long, drawn needle by needle
const fir = (tone) =>
  symbol(`fir${tone}`, () => {
    const [dark, mid, light, tip] = { green: ["#1f4a3a", "#2f6b50", "#5b9270", "#9cc3a2"], frost: ["#3c6273", "#5f8b99", "#94b9c1", "#dcebee"], deep: ["#16392f", "#235443", "#3d7558", "#79a688"] }[tone];
    const rows = ["", "", "", ""];
    for (let i = 0; i <= 52; i++) {
      const t = i / 52, x = 4 + 90 * t, y = -20 * t * (1 - t);
      for (const side of [-1, 1]) {
        const [dx, dy] = polar(0, 0, rnd(17, 25) * (1 - t * 0.5), side * rnd(24, 56) * (1 - t * 0.4));
        rows[Math.floor(rnd(0, 3.5))] += `M${n(x)} ${n(y)}l${n(dx)} ${n(dy)}`;
      }
    }
    return L(rows[0], dark, 2.8) + L("M0 0 Q50 -10 96 0", "#6b4d38", 2.4) + L(rows[1], mid, 2.3) + L(rows[2], light, 1.7) + L(rows[3], tip, 1.3);
  });
const LEAF = "M0 0 C8 -15 30 -18 48 0 C30 13 10 11 0 0 Z";
export const leafy = (base, lit, vein) =>
  symbol(`leaf${base}${lit}`, () => P(LEAF, base) + P("M0 0 C8 -15 30 -18 48 0 Z", lit) + L("M0 0 H45 M10 0 L18 -8 M19 0 L28 -8 M28 0 L36 -5 M10 0 L17 6 M19 0 L27 6", vein, 1));
// stem with paired leaves, 110 long
const twig = (base, lit, vein) =>
  symbol(`twig${base}${lit}`, () => L("M0 0 Q50 -14 104 -4", vein, 2) + times(7, (i) => { const t = (i + 0.7) / 7.4, x = 104 * t, y = -28 * t * (1 - t) - 4 * t, s = 0.62 - t * 0.22; return place(leafy(base, lit, vein), x, y, s, -52 + t * 14) + place(leafy(base, lit, vein), x, y, s, 48 - t * 14); }) + place(leafy(base, lit, vein), 100, -4, 0.42, 4));
const PLANTS = {
  fir: () => fir("green"), frost: () => fir("frost"), deep: () => fir("deep"),
  sage: () => twig("#8aa58a", "#b1c7ab", "#6c8a70"), olive: () => twig("#6f8a55", "#9db27c", "#54703f"), green: () => twig("#4b7a50", "#7ba56f", "#355c3e"),
  white: () => twig("#e6ecee", "#ffffff", "#bccad2"), gold: () => twig("#c9973f", "#f0d68e", "#a87527"), blue: () => twig("#7d9dbd", "#b0c8dd", "#5e80a3"),
  autumn: () => twig("#c4582b", "#e88f45", "#8f3d1e"), wine: () => twig("#6d2b3d", "#94465a", "#4f1c2c"),
};
export const plant = (kind, x, y, s = 1, r = 0, flip = 1) => place(PLANTS[kind](), x, y, s, r, flip);
export const leaf = (x, y, s, r, [base, lit, vein] = ["#4b7a50", "#7ba56f", "#355c3e"]) => place(leafy(base, lit, vein), x, y, s, r);

const ball = (light, mid, dark) => rg([[0, light], [0.45, mid], [1, dark]], 0.35, 0.3, 0.75);
export const berry = (x, y, r, tone = "red") => {
  const [a, b, c] = { red: ["#f58a7c", "#cf3434", "#7f1520"], white: ["#ffffff", "#eef2f4", "#aebdc8"], blue: ["#a9bfe0", "#4f6fa8", "#263f73"], gold: ["#fff3c4", "#d8a946", "#8f6320"] }[tone];
  return C(x, y, r, ball(a, b, c)) + C(x - r * 0.35, y - r * 0.4, r * 0.22, "#fff", ' opacity=".85"') + C(x + r * 0.15, y + r * 0.72, r * 0.14, "#3a1a16");
};
export const berries = (x, y, r, tone) => berry(x - r * 0.9, y + r * 0.3, r, tone) + berry(x + r * 0.9, y + r * 0.2, r * 0.95, tone) + berry(x, y - r * 0.9, r * 0.9, tone) + berry(x + r * 0.1, y + r * 1.2, r * 0.85, tone);
export const bauble = (x, y, r, [a, b, c] = ["#f7a08d", "#c8322f", "#74131c"]) =>
  at(x, y, r / 30, `${C(0, 0, 30, ball(a, b, c))}${L("M-28 -8 Q0 4 28 -8 M-29 6 Q0 18 29 6", GOLD, 2)}${times(7, (i) => sparkle(n(-22.5 + i * 7.5), n(4 - Math.abs(i - 3) * 1.4), 3.4))}${E(-11, -13, 7, 4.5, "#fff", ' opacity=".6" transform="rotate(-35 -11 -13)"')}${R(-7, -38, 14, 9, GOLD, 2)}${L("M0 -38 a5 5 0 1 1 .1 0", GOLD, 2)}`);
export const cone = (x, y, s, r = 0) =>
  at(x, y, s, times(6, (row) => times(5 - Math.abs(row - 2), (i) => { const w = 5 - Math.abs(row - 2), px = (i - (w - 1) / 2) * 9, py = row * 8 - 20; return P(`M${n(px - 6)} ${py} Q${n(px)} ${py + 14} ${n(px + 6)} ${py} Q${n(px)} ${py - 6} ${n(px - 6)} ${py} Z`, "#8a5a3a", ' stroke="#4f301e" stroke-width="1"') + L(`M${n(px - 3)} ${py + 5} q3 3 6 0`, "#d8a878", 1.4); })), r);

/* ── flowers ── */
const PETAL = "M0 2 C-20 -4 -26 -28 -12 -37 C-5 -41 5 -41 12 -37 C26 -28 20 -4 0 2 Z";
const ROSES = { red: ["#7c1226", "#b92a3d", "#ea6b70"], pink: ["#c26878", "#eb9ca4", "#ffdcdb"], white: ["#d9c6b0", "#f6ece0", "#ffffff"], peach: ["#d08158", "#f2b48c", "#ffe3cb"], wine: ["#4a0d20", "#7f1f38", "#b9485a"], gold: ["#b9802c", "#ecc061", "#fff0bd"] };
export const rose = (x, y, r, tone = "red", turn = 0) => {
  const [dark, mid, light] = ROSES[tone];
  const fill = lg([[0, light], [0.45, mid], [1, dark]]);
  const ring = (count, s, off) => times(count, (i) => `<g transform="rotate(${n((360 / count) * i + off)}) translate(0 ${n(-8 * s)}) scale(${s})">${P(PETAL, fill, ` stroke="${dark}" stroke-width=".9" stroke-opacity=".55"`)}${L("M-8 -33 Q0 -37 8 -33", light, 1.4)}</g>`);
  return place(symbol(`rose${tone}`, () => ring(6, 1.05, 0) + ring(6, 0.84, 30) + ring(5, 0.64, 10) + ring(4, 0.44, 40) + C(0, 0, 9, mid) + L("M-6 1 C-5 -8 7 -8 6 0 C5 6 -3 6 -3 1 C-3 -2 2 -3 3 0", dark, 1.8)), x, y, r / 48, turn);
};
const BLOOMS = { plum: ["#c93f5f", "#f28aa0", "#ffd3d9"], pale: ["#f0a5ae", "#fbd3d3", "#fff6f3"], cream: ["#e6d2b4", "#fbf3e4", "#ffffff"], blue: ["#5b7fb8", "#9dbbe0", "#e3eefa"], sun: ["#d88a2a", "#f6c04f", "#ffeaa6"], lilac: ["#7a5ba6", "#b496d6", "#e8daf6"], coral: ["#cf5238", "#f28d6b", "#ffd2bb"] };
export const bloom = (x, y, r, tone = "plum", turn = 0) => {
  const [dark, mid, light] = BLOOMS[tone];
  return place(
    symbol(`bloom${tone}`, () =>
      times(5, (i) => `<g transform="rotate(${i * 72})">${P("M0 0 C-22 -8 -25 -34 -9 -43 C-5 -45 -2 -42 0 -39 C2 -42 5 -45 9 -43 C25 -34 22 -8 0 0 Z", lg([[0, light], [0.55, mid], [1, dark]]), ` stroke="${dark}" stroke-width=".8" stroke-opacity=".6"`)}${L("M0 -8 V-28 M-4 -9 L-9 -24 M4 -9 L9 -24", dark, 0.8, ' opacity=".55"')}</g>`) +
      times(11, (i) => { const [px, py] = polar(0, 0, i % 2 ? 17 : 13, i * 33); return L(`M0 0 L${n(px)} ${n(py)}`, "#fff3d0", 1.1) + C(px, py, 2.1, "#eeb13e"); }) + C(0, 0, 4.2, "#b7c26a"),
    ), x, y, r / 44, turn);
};
export const daisy = (x, y, r, tone = "white", turn = 0) => {
  const [a, b] = { white: ["#ffffff", "#d8dfe4"], sun: ["#ffd75e", "#e09a24"], pink: ["#ffd9de", "#e58d9d"], lilac: ["#dccbf0", "#9a7cc4"] }[tone];
  return place(symbol(`daisy${tone}`, () => times(15, (i) => `<g transform="rotate(${i * 24})">${E(0, -27, 5, 16, lg([[0, a], [1, b]]), ` stroke="${b}" stroke-width=".6"`)}</g>`) + C(0, 0, 12, ball("#ffe48a", "#e9a92f", "#a8681a")) + times(14, (i) => C(...polar(0, 0, i % 2 ? 8 : 4.5, i * 26), 1.1, "#8f5a18"))), x, y, r / 43, turn);
};
export const lavender = (x, y, s, r = 0) => place(symbol("lavender", () => L("M0 0 Q3 -40 0 -96", "#6f8a55", 2) + times(13, (i) => { const py = -44 - i * 4.4, w = 6 - i * 0.28; return E(-w, py, 4, 3, i % 2 ? "#8a6bb8" : "#a98ad2") + E(w, py - 2, 4, 3, i % 2 ? "#a98ad2" : "#775aa6"); }) + E(0, -103, 3, 5, "#b9a0dc")), x, y, s, r);

/* ── snow, trees, land ── */
export const SNOW = lg([[0, "#ffffff"], [1, "#c4d6ec"]]);
export const tree = (x, y, s, tone = "green", snowy = true) =>
  place(
    symbol(`tree${tone}${snowy}`, () => {
      const [dark, mid, light] = { green: ["#1c4237", "#2f6650", "#66957a"], blue: ["#274b5e", "#42707f", "#83a9b2"], night: ["#16283f", "#26415c", "#4a6a86"], plum: ["#2a1734", "#43264d", "#6a4270"] }[tone];
      return R(-5, -12, 10, 14, "#4f3626") + times(9, (row) => {
        const y0 = -10 - row * 15.5, w = 46 - row * 4.7;
        const edge = Array.from({ length: 15 }, (_, k) => `L${n(-w + (2 * w * k) / 14)} ${n(y0 + (k % 2 ? -9 : rnd(-2, 4)) - (1 - Math.abs(k - 7) / 7) * -3)}`).join(" ");
        const needles = times(16, () => { const px = rnd(-w * 0.85, w * 0.85), py = y0 - 5 - (1 - Math.abs(px) / w) * rnd(2, 13); return `M${n(px)} ${n(py)}l${n(px * 0.12)} ${n(rnd(5, 8))}`; });
        return P(`M0 ${n(y0 - 29)} ${edge} Z`, lg([[0, mid], [1, dark]])) + L(needles, light, 1.1, ' opacity=".7"') +
          (snowy ? times(row > 6 ? 1 : 3, (k) => { const px = row > 6 ? 0 : (k - 1) * w * 0.56 + rnd(-3, 3), q = w * rnd(0.2, 0.3) + 3, py = y0 - 9 - (1 - Math.abs(px) / w) * 7; return P(`M${n(px - q)} ${n(py + 5)} C${n(px - q * 0.7)} ${n(py - 6)} ${n(px + q * 0.7)} ${n(py - 6)} ${n(px + q)} ${n(py + 5)} Q${n(px + q * 0.5)} ${n(py + 2)} ${n(px + q * 0.2)} ${n(py + 6)} Q${n(px - q * 0.4)} ${n(py + 2)} ${n(px - q)} ${n(py + 5)} Z`, SNOW); }) : "");
      }) + (snowy ? P("M-6 -146 Q0 -172 6 -146 Q0 -150 -6 -146 Z", SNOW) : "");
    }), x, y, s);
// leafy tree, round
export const oak = (x, y, s, [a, b, c] = ["#3f6b45", "#6b9a5a", "#a7c67f"]) =>
  place(symbol(`oak${a}${b}`, () => P("M-5 0 Q-2 -26 -14 -44 L-9 -46 L-1 -34 L4 -52 L8 -50 L5 -30 Q3 -14 6 0 Z", "#6b4b35") + [a, b, c].map((k, z) => times(26 - z * 5, () => { const [px, py] = polar(0, -66, rnd(0, 34 - z * 6), rnd(0, 360)); return C(px - z * 4, py * 1 - z * 6, rnd(7, 12 - z * 2), k, z ? ' opacity=".75"' : ""); })).join("")), x, y, s);
export const forest = (y, count, h1, h2, fill, x1 = -10, x2 = 410) => {
  const d = times(count, (_, t) => {
    const x = x1 + (x2 - x1) * t + rnd(-5, 5), h = rnd(h1, h2), w = h * 0.26;
    return `M${n(x)} ${n(y - h)}${[0.34, 0.58, 0.8, 1].map((k, i) => `L${n(x + w * k)} ${n(y - h + h * k)}l${n(-w * 0.34)} ${i < 3 ? -1 : 0}`).join("")}L${n(x)} ${n(y)}${[1, 0.8, 0.58, 0.34].map((k) => `L${n(x - w * k)} ${n(y - h + h * k)}`).join("")}Z`;
  });
  return P(d, fill) + R(0, y - 2, 400, 502 - y, fill);
};
// one peak: lit slope, shaded slope, broken by rocks
export const peak = (x, base, w, h, lit, shade, rock) => {
  const side = (dir, k) => Array.from({ length: 6 }, (_, i) => [x + dir * (w / 2) * ((i + 1) / 6) * k + rnd(-3, 3), base - h + h * ((i + 1) / 6) + (i < 5 ? rnd(-5, 5) : 0)]);
  const join = (list) => list.map(([a, b]) => `L${n(a)} ${n(b)}`).join("");
  const left = side(-1, 1), right = side(1, 1), ridge = side(1, 0.22).map(([a, b], i) => [a + (i % 2 ? 9 : -7), b]);
  const top = `M${x} ${n(base - h)}`;
  return P(`${top}${join(left)}${join([...ridge].reverse())}Z`, lit) + P(`${top}${join(right)}${join([...ridge].reverse())}Z`, shade) +
    times(22, () => { const t = rnd(0.2, 0.95), d = rnd(-0.9, 0.9), px = x + d * (w / 2) * t, py = base - h + h * t, l = rnd(5, 15) * (h / 150), q = d < 0 ? -1 : 1; return P(`M${n(px)} ${n(py - l)} l${n(q * l * 0.42)} ${n(l * 0.8)} l${n(q * l * 0.1)} ${n(l * 0.7)} l${n(-q * l * 0.34)} ${n(-l * 0.6)} Z`, rock, ' opacity=".38"'); });
};
export const hill = (d, fill, shade) => P(d, fill) + (shade ? P(d, lg([[0, shade, 0], [1, shade, 0.55]])) : "");
export const drift = (y, amp, fill = SNOW) => {
  const d = `M-5 ${y} C${60 + rnd(-20, 20)} ${n(y - amp)} ${130 + rnd(-15, 15)} ${n(y - amp * 0.8)} ${190} ${n(y + rnd(-3, 5))} S${320 + rnd(-20, 20)} ${n(y - amp * 0.9)} 405 ${n(y - rnd(0, 8))} V505 H-5 Z`;
  return P(d, fill) + L(`M10 ${y + 14} q50 ${n(-amp * 0.6)} 110 0 M170 ${y + 20} q60 ${n(-amp * 0.5)} 130 4 M290 ${y + 38} q40 -8 90 0 M40 ${y + 44} q60 -10 100 2`, "#a9c0de", 2, ' opacity=".55"');
};

/* ── clouds ── */
export const cloud = (x, y, s, [top, low] = ["#ffffff", "#cfdcec"], flip = 1) =>
  at(x, y, s, P("M-78 26 C-104 26 -104 -6 -78 -7 C-80 -30 -48 -38 -34 -22 C-26 -54 24 -58 34 -24 C50 -40 82 -28 76 -4 C100 -4 102 26 76 26 Z", lg([[0, top], [1, low]])) + P("M-60 20 C-66 4 -44 -4 -34 6 C-30 -14 2 -16 8 2 C22 -10 44 -2 40 14 C52 10 60 20 52 26 H-54 Z", top, ' opacity=".7"') + L("M-70 6 q4 -8 12 -6 M22 -30 q10 -4 14 8 M58 -18 q12 0 12 12 M-22 -34 q8 -10 20 -8", low, 2.2, ' opacity=".8"'), 0, flip);
// scroll-shaped cloud of Chinese painting
export const scroll = (x, y, s, flip = 1, line = GOLD, fill = "none") =>
  at(x, y, s, P("M-84 18 C-96 -4 -72 -20 -56 -8 C-52 -40 -8 -44 2 -16 C16 -34 48 -26 46 -2 C62 -12 84 2 74 18 Z", fill) + L("M-84 18 C-96 -4 -72 -20 -56 -8 C-52 -40 -8 -44 2 -16 C16 -34 48 -26 46 -2 C62 -12 84 2 74 18 Z", line, 4) + L("M-50 6 C-58 -8 -36 -28 -22 -14 C-12 -2 -28 10 -36 2 C-40 -4 -32 -10 -28 -5 M10 6 C2 -8 22 -20 32 -8 C38 4 24 10 19 3 M56 10 C52 2 64 0 65 8 M-74 12 C-80 2 -68 -4 -64 4", line, 2.6), 0, flip);

/* ── buildings ── */
export const LAMP = rg([[0, "#fffbe0"], [0.5, "#ffd774"], [1, "#ee9a35"]]);
export const pane = (x, y, w, h, round = 0, wood = "#5a4030") =>
  R(x - 2.4, y - 2.4, w + 4.8, h + 4.8, wood, round ? round + 2 : 1) + R(x, y, w, h, LAMP, round) + L(`M${n(x + w / 2)} ${y} V${n(y + h)} M${x} ${n(y + h / 2)} H${n(x + w)}`, wood, 1.4) + R(x - 4, y + h + 1.6, w + 8, 3, "#fff", 1.5);
export const HOUSES = { brick: ["#a5574a", "#7d3d38", "#5b3a3a"], cream: ["#e6cfa8", "#c2a27a", "#7a4a3a"], blue: ["#8aa1bd", "#647c9b", "#3d4d68"], ochre: ["#d49a5c", "#ab7440", "#6b3f30"], rose: ["#d9a19a", "#b57b78", "#74444a"], stone: ["#9aa3ae", "#737d8b", "#4a5262"] };
// seen from the corner: gable in front, long roof on the side. 110 x 110
export const house = (x, y, s, tone = "brick", flip = 1, snowy = true) =>
  place(
    symbol(`house${tone}${snowy}`, () => {
      const [wall, side, roof] = HOUSES[tone];
      const icicles = times(9, (i) => `M${56 + i * 6} ${n(-41 + i * 0.4)}l1.5 ${n(rnd(4, 9))}l1.5 -${n(rnd(3, 5))}`);
      return R(76, -98, 13, 30, side) + L("M76 -90 h13 M76 -83 h13 M82 -98 v8 M80 -90 v7 M85 -90 v7", wall, 1) + (snowy ? P("M73 -97 q9 -10 19 0 l-2 4 h-15 Z", SNOW) : R(73, -100, 19, 5, roof, 1)) +
        P("M52 0 V-46 L106 -42 V0 Z", side) + P("M0 0 V-46 L26 -82 L52 -46 V0 Z", wall) +
        L("M2 -8 H50 M2 -16 H50 M2 -24 H50 M2 -32 H50 M2 -40 H50 M7 -48 H45 M12 -56 H40 M18 -64 H34 M54 -9 H105 M54 -18 H105 M54 -27 H105 M54 -36 H105", side, 1, ' opacity=".6"') +
        P("M26 -84 L52 -46 L110 -40 L86 -78 Z", roof) + times(5, (i) => L(`M${n(30 + i * 5)} ${n(-77 + i * 7)} L${n(90 + i * 4.6)} ${n(-72 + i * 7)}`, "#2e2026", 1, ' opacity=".5"')) +
        (snowy ? P("M22 -88 Q54 -92 86 -84 L112 -42 Q104 -36 96 -42 Q86 -34 77 -42 Q68 -36 60 -44 L52 -42 Q38 -66 26 -78 Q14 -64 0 -41 L-6 -45 Q10 -72 22 -88 Z", SNOW) + L("M40 -78 q20 -3 38 0 M52 -66 q18 -3 38 1 M62 -54 q18 -2 34 2", "#a9c0de", 1.8, ' opacity=".7"') + P(icicles, "#eaf3fb") : P("M20 -86 L26 -88 L88 -80 L86 -76 L27 -82 L-4 -43 L-7 -47 Z", side)) +
        pane(10, -38, 11, 14) + pane(31, -38, 11, 14) + pane(20.5, -62, 11, 12, 5) + R(19, -21, 14, 21, "#5b3726", 5) + L("M26 -20 V0", "#3e2418", 1) + C(30, -10, 1.2, "#f2cf7a") + C(26, -14, 4, "none", ' stroke="#3f7a55" stroke-width="2.4"') + pane(62, -32, 11, 13) + pane(84, -31, 11, 13) + (snowy ? P("M-8 2 q14 -9 30 -3 q30 -7 50 0 q22 -7 42 3 Z", SNOW) : "");
    }), x, y, s, 0, flip);
export const church = (x, y, s) =>
  at(x, y, s, P("M30 0 V-52 L92 -48 V0 Z", "#7d8aa3") + P("M22 -54 L50 -94 L104 -88 L98 -46 Z", "#4a5470") + P("M20 -52 Q36 -80 50 -98 L106 -91 Q104 -64 99 -42 Q88 -50 78 -44 Q62 -52 48 -46 Q34 -54 20 -52 Z", SNOW) + [44, 60, 76].map((a) => pane(a, -36, 8, 18, 4, "#4a5470")).join("") +
    R(-4, -100, 34, 100, "#a9b4c8") + P("M20 -100 H30 V0 H20 Z", "#7d8aa3") + L("M-4 -84 H30 M-4 -62 H30 M-4 -40 H30", "#6b7690", 1.6) + P("M-9 -100 L13 -182 L35 -100 Z", "#4a5470") + P("M-11 -98 Q4 -140 13 -186 Q15 -150 18 -138 Q12 -120 10 -104 Q0 -108 -11 -98 Z", SNOW) + pane(7, -92, 11, 16, 5, "#4a5470") + R(5, -26, 16, 26, "#4b3428", 8) + C(13, -51, 7, "#fdf6df", ' stroke="#4a5470" stroke-width="2"') + L("M13 -51 V-56 M13 -51 L16 -49", "#3a2c22", 1.3)) + star(x + 13 * s, y - 194 * s, 13 * s);
export const smoke = (x, y, s, color = "#e8eef8") => L(`M${x} ${y} c${-8 * s} ${-14 * s} ${14 * s} ${-20 * s} ${4 * s} ${-36 * s} c${-8 * s} ${-12 * s} ${10 * s} ${-18 * s} ${4 * s} ${-30 * s}`, color, 5 * s, ' opacity=".45"');
export const lamppost = (x, y, s) => at(x, y, s, `${glow(0, -112, 60, "#ffd98a", 0.9)}${R(-3, -92, 6, 92, lg([[0, "#4b5a73"], [0.5, "#2b364b"], [1, "#4b5a73"]], 0, 0, 1, 0))}${P("M-11 0 L-7 -18 H7 L11 0 Z M-7 -60 h14 v6 h-14 Z M-9 -92 h18 v5 h-18 Z", "#2b364b")}${P("M-9 -92 L-14 -122 H14 L9 -92 Z", LAMP, ' stroke="#2b364b" stroke-width="2.4"')}${L("M0 -122 V-92", "#2b364b", 1.6)}${P("M-18 -122 L-6 -136 H6 L18 -122 Z", "#2b364b")}${P("M-19 -121 Q-10 -140 0 -140 Q10 -140 19 -121 Q10 -126 0 -123 Q-10 -126 -19 -121 Z", SNOW)}${C(0, -143, 3.4, GOLD)}`);

/* ── gifts and ribbon ── */
export const bow = (x, y, s, [main, dark, light] = ["#c9343a", "#861a24", "#ef7f78"], edge = GOLD) =>
  at(x, y, s, `${P("M-5 6 C-26 28 -26 62 -50 88 L-30 82 L-20 100 C-10 66 2 40 8 12 Z", lg([[0, dark], [0.4, main], [1, dark]]))}${P("M5 6 C26 28 26 62 50 88 L30 82 L20 100 C10 66 -2 40 -8 12 Z", lg([[0, dark], [0.35, main], [1, main]]))}${L("M-9 14 C-26 36 -26 62 -44 84 M9 14 C26 36 26 62 44 84", edge, 1.6)}
${P("M0 2 C-16 -36 -72 -46 -80 -12 C-84 22 -30 32 0 8 Z", lg([[0, light], [0.5, main], [1, dark]]))}${P("M0 2 C16 -36 72 -46 80 -12 C84 22 30 32 0 8 Z", lg([[0, light], [0.5, main], [1, dark]]))}${P("M-10 0 C-24 -18 -50 -26 -62 -14 C-68 2 -40 10 -10 4 Z M10 0 C24 -18 50 -26 62 -14 C68 2 40 10 10 4 Z", dark, ' opacity=".7"')}${L("M-6 -4 C-20 -34 -68 -42 -76 -12 M6 -4 C20 -34 68 -42 76 -12 M-8 9 C-34 26 -74 20 -77 -4 M8 9 C34 26 74 20 77 -4", edge, 1.7)}${L("M-14 -8 C-26 -22 -40 -30 -54 -30 M14 -8 C26 -22 40 -30 54 -30 M-14 12 C-28 18 -42 20 -54 16 M14 12 C28 18 42 20 54 16", light, 1.2, ' opacity=".8"')}
${R(-13, -12, 26, 28, lg([[0, light], [0.5, main], [1, dark]]), 9)}${L("M-6 -10 Q-8 2 -5 14 M4 -10 Q7 2 4 14", dark, 1.4)}${L("M-12 -8 Q0 -13 12 -8 M-12 12 Q0 17 12 12", edge, 1.5)}`);
export const gift = (x, y, w, h, [box, dim] = ["#b8322f", "#841d22"], [band, bandDim] = ["#f0d188", "#b98431"], dots = true) =>
  `${R(x, y - h, w, h, lg([[0, box], [1, dim]], 0, 0, 1, 1), 2)}${dots ? times(Math.floor(w / 12) * Math.floor(h / 12), (i) => { const c = Math.floor(w / 12), px = x + 7 + (i % c) * 12 + (Math.floor(i / c) % 2) * 5, py = y - h + 20 + Math.floor(i / c) * 12; return px < x + w - 4 && py < y - 4 ? sparkle(n(px), n(py), 2.6, "#fff3d6") : ""; }) : ""}${P(`M${x + w * 0.72} ${y - h} H${x + w} V${y} H${x + w * 0.72} Z`, dim, ' opacity=".28"')}${R(x + w / 2 - 6, y - h, 12, h, lg([[0, band], [1, bandDim]], 0, 0, 1, 0))}${R(x - 4, y - h - 11, w + 8, 14, lg([[0, box], [1, dim]]), 2)}${R(x + w / 2 - 7, y - h - 11, 14, 14, band)}${L(`M${x - 3} ${y - h + 3.5} H${x + w + 3}`, dim, 1.6)}${bow(x + w / 2, y - h - 14, 0.36, [band, bandDim, "#fff3cf"], bandDim)}`;

/* ── light and night ── */
export const moon = (x, y, r, [a, b, c] = ["#fffdf0", "#fbe9b0", "#dcb974"]) =>
  glow(x, y, r * 2.6, "#fff0bf", 0.55) + C(x, y, r, ball(a, b, c)) + [[-0.3, -0.2, 0.17], [0.25, 0.1, 0.22], [-0.1, 0.42, 0.13], [0.42, -0.38, 0.11], [-0.52, 0.22, 0.09], [0.02, -0.55, 0.08]].map(([dx, dy, k]) => C(x + dx * r, y + dy * r, k * r, c, ' opacity=".5"') + C(x + dx * r + 1.2, y + dy * r + 1.2, k * r * 0.8, b, ' opacity=".8"')).join("");
export const stars = (count, y2 = 260) => dust(count, 10, 15, 390, y2, "#fff6d8", 0.5, 1.7) + times(7, () => sparkle(n(rnd(40, 360)), n(rnd(40, y2 * 0.8)), n(rnd(3, 6)), "#fff6d8"));
export const candle = (x, y, w, h, wax = ["#fffaf0", "#dcc7a4"]) =>
  `${glow(x, y - h - 16, h * 0.9 + 30, "#ffd27a", 0.75)}${R(x - w / 2, y - h, w, h, lg([[0, wax[1]], [0.35, wax[0]], [1, wax[1]]], 0, 0, 1, 0), 3)}${P(`M${x - w / 2} ${y - h + 4} q${w * 0.1} ${h * 0.3} ${w * 0.2} 2 q${w * 0.12} ${h * 0.45} ${w * 0.26} 0 q${w * 0.14} ${h * 0.22} ${w * 0.26} -2 q${w * 0.12} ${h * 0.3} ${w * 0.28} 0 V${y - h - 1} q${-w / 2} -7 ${-w} 0 Z`, wax[0])}${L(`M${x} ${y - h - 2} v-8`, "#4a3527", 2)}${P(`M${x} ${y - h - 36} c12 16 9 28 0 28 c-9 0 -12 -12 0 -28 Z`, lg([[0, "#ffe9a0"], [0.6, "#ffb43c"], [1, "#e8772a"]]))}${P(`M${x} ${y - h - 24} c5 8 4 14 0 14 c-4 0 -5 -6 0 -14 Z`, "#fffbe6")}`;

/* ── assemblies ── */
// lush garland: points are [x, y, direction], from the first to the last
export const garland = (points, { back = ["fir"], mid = [], s = 0.7, spread = 34 }) =>
  points.map(([x, y, a]) => plant(pick(back), x, y, s * rnd(0.85, 1.15), a - spread + rnd(-10, 10)) + plant(pick(back), x, y, s * rnd(0.85, 1.15), a + spread + rnd(-10, 10))).join("") +
  points.map(([x, y, a], i) => (mid.length && i % 2 === 0 ? plant(pick(mid), x, y, s * rnd(0.7, 0.95), a + rnd(-55, 55)) : "")).join("");
export const arc = (cx, cy, rx, ry, a1, a2, count) =>
  Array.from({ length: count }, (_, i) => { const a = a1 + ((a2 - a1) * i) / (count - 1), k = (a * Math.PI) / 180; return [cx + Math.cos(k) * rx, cy + Math.sin(k) * ry, a + (a2 > a1 ? 90 : -90)]; });
export const near = (points, step, off, fn) => points.filter((_, i) => i % step === off).map(([x, y], i) => fn(x, y, i)).join("");

/* ── more motifs ── */
export const heartPath = (s) => `M0 ${n(28 * s)} C${n(-38 * s)} ${n(2 * s)} ${n(-30 * s)} ${n(-28 * s)} ${n(-10 * s)} ${n(-22 * s)} C${n(-4 * s)} ${n(-20 * s)} 0 ${n(-14 * s)} 0 ${n(-9 * s)} C0 ${n(-14 * s)} ${n(4 * s)} ${n(-20 * s)} ${n(10 * s)} ${n(-22 * s)} C${n(30 * s)} ${n(-28 * s)} ${n(38 * s)} ${n(2 * s)} 0 ${n(28 * s)} Z`;
export const heart = (x, y, s, [a, b, c] = ["#f58b92", "#d63a50", "#8d1a30"], r = 0) =>
  at(x, y, s, P(heartPath(1), rg([[0, a], [0.55, b], [1, c]], 0.35, 0.3, 0.8)) + L("M-17 -12 C-14 -18 -8 -17 -6 -14", "#fff", 3, ' opacity=".6"'), r);
export const goldHeart = (x, y, s, r = 0) => at(x, y, s, P(heartPath(1), GOLD) + P(heartPath(0.76), "none", ' stroke="#fff3c4" stroke-width="1.6"') + L("M-15 -10 q3 -7 9 -5", "#fffbe6", 2.4), r);
// points along a heart outline, with the outward direction
export const heartLine = (cx, cy, s, count) =>
  Array.from({ length: count }, (_, i) => {
    const at1 = (k) => { const t = (k / count) * 2 * Math.PI; return [cx + 16 * Math.sin(t) ** 3 * s, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]; };
    const [x, y] = at1(i), [u, v] = at1(i + 0.2);
    return [x, y, (Math.atan2(v - y, u - x) * 180) / Math.PI];
  });
export const curl = (x, y, s, color, r = 0) => at(x, y, s, L("M0 0 C22 -26 34 10 18 14 C2 16 8 -18 34 -10 C58 -2 58 30 42 32 C28 32 34 2 58 8 C80 14 80 44 66 46", color, 5) + L("M2 -2 C22 -24 32 8 18 12 M34 -10 C56 -2 56 28 42 30 M58 8 C78 14 78 42 66 44", "#fff", 1.2, ' opacity=".6"'), r);
export const butterfly = (x, y, s, [a, b, c] = ["#f7b45c", "#d9703a", "#5a2f22"], r = 0) =>
  at(x, y, s, [1, -1].map((k) => `<g transform="scale(${k} 1)">${P("M2 0 C10 -30 40 -38 46 -22 C48 -8 26 4 2 2 Z", rg([[0, a], [0.75, b], [1, c]], 0.2, 0.7, 1), ` stroke="${c}" stroke-width="2"`)}${P("M2 2 C22 2 36 12 30 26 C22 34 6 20 2 4 Z", rg([[0, a], [1, b]], 0.2, 0.2, 1), ` stroke="${c}" stroke-width="2"`)}${L("M4 -1 L36 -24 M4 0 L40 -14 M5 3 L26 22", c, 1, ' opacity=".6"')}${C(38, -25, 2, "#fff")}${C(42, -18, 1.6, "#fff")}${C(25, 24, 1.8, "#fff")}</g>`).join("") + E(0, 2, 2.6, 13, c) + L("M0 -10 Q-4 -22 -10 -24 M0 -10 Q4 -22 10 -24", c, 1.2), r);
export const bird = (x, y, s, [back, belly, wing] = ["#5f86b5", "#f4d9b8", "#3d5f8c"], flip = 1) =>
  at(x, y, s, P("M-34 6 L-66 18 L-62 8 L-70 4 L-32 -4 Z", wing) + P("M-38 4 C-34 -22 -8 -30 8 -26 C22 -36 40 -26 38 -12 C40 14 14 26 -8 22 C-24 20 -36 14 -38 4 Z", back) + P("M36 -8 C38 14 14 26 -8 22 C-14 10 10 6 18 -8 C24 -14 34 -14 36 -8 Z", belly) + P("M-46 8 C-32 -14 -6 -18 8 -6 C2 10 -22 16 -46 8 Z", wing) + L("M-36 6 Q-16 0 4 -5 M-30 9 Q-14 5 0 1 M-24 -1 Q-10 -7 2 -8", back, 1.6) + P("M37 -17 L49 -12 L37 -9 Z", "#e09a3a") + C(27, -17, 2.6, "#20222c") + C(28, -18, 0.8, "#fff") + L("M0 22 v9 M8 21 v9", "#8a5a3a", 1.8), 0, flip);
export const gull = (x, y, s, r = 0) => at(x, y, s, P("M0 0 C-8 -14 -26 -22 -46 -12 C-30 -12 -14 -4 -3 8 C2 12 8 10 8 6 C16 -6 30 -14 46 -14 C28 -22 10 -14 4 -1 Z", lg([[0, "#ffffff"], [1, "#b9c8d8"]])) + P("M-46 -12 L-34 -16 L-30 -12 Z M46 -14 L34 -17 L30 -13 Z", "#46566b") + P("M6 4 l9 2 l-8 3 Z", "#e9a23b"), r);
// bare branching wood: returns the drawing and the tips, for blossoms
export const wood = (x, y, angle, length, width, depth, [dark, light] = ["#4a2f28", "#8a6250"]) => {
  const tips = [];
  let bark = "", shine = "";
  const grow = (px, py, a, l, w, d) => {
    let [cx, cy, ca] = [px, py, a];
    for (let i = 0; i < 3; i++) {
      const na = ca + rnd(-20, 20), [qx, qy] = polar(cx, cy, l / 3, na), sw = w * (1 - i * 0.14);
      bark += L(`M${n(cx)} ${n(cy)} L${n(qx)} ${n(qy)}`, dark, n(sw));
      if (sw > 3) shine += L(`M${n(cx - sw * 0.2)} ${n(cy - sw * 0.22)} L${n(qx - sw * 0.2)} ${n(qy - sw * 0.22)}`, light, n(sw * 0.22), ' opacity=".7"');
      [cx, cy, ca] = [qx, qy, na];
      if (d > 0 && i > 0) grow(cx, cy, ca + (i % 2 ? 1 : -1) * rnd(26, 58), l * rnd(0.5, 0.68), w * 0.55, d - 1);
      if (d < 2) tips.push([cx, cy, ca]);
    }
    if (d > 0) grow(cx, cy, ca + rnd(-14, 14), l * 0.62, w * 0.62, d - 1);
  };
  grow(x, y, angle, length, width, depth);
  return { art: bark + shine, tips };
};
export const grass = (x1, x2, y, h, colors, count = 60) => colors.map((c) => L(times(Math.round(count / colors.length), () => { const x = rnd(x1, x2); return `M${n(x)} ${n(y + rnd(-2, 4))}q${n(rnd(-3, 3))} ${n(-h * 0.5)} ${n(rnd(-7, 7))} ${n(-h * rnd(0.6, 1.1))}`; }), c, 1.7)).join("");
export const bunting = (x1, x2, y, sag, colors, size = 26) => {
  const count = Math.round((x2 - x1) / (size * 1.25)), on = (t) => [x1 + (x2 - x1) * t, y + sag * 4 * t * (1 - t)];
  return times(count, (i) => { const [ax, ay] = on((i + 0.08) / count), [bx, by] = on((i + 0.92) / count), mx = (ax + bx) / 2, my = (ay + by) / 2 + size * 1.25, c = colors[i % colors.length]; return P(`M${n(ax)} ${n(ay)} L${n(bx)} ${n(by)} L${n(mx)} ${n(my)} Z`, c) + P(`M${n(mx)} ${n((ay + by) / 2)} L${n(bx)} ${n(by)} L${n(mx)} ${n(my)} Z`, "#000", ' opacity=".09"') + (i % 2 ? times(4, (k) => C(mx + (k % 2 ? 3.6 : -3.6) * (k < 2 ? 1 : 0.4), (ay + by) / 2 + 6 + Math.floor(k / 2) * 8, 1.7, "#fff")) : L(`M${n(ax + 4)} ${n(ay + 7)} L${n(bx - 4)} ${n(by + 7)} M${n(ax + 8)} ${n(ay + 14)} L${n(bx - 8)} ${n(by + 14)}`, "#fff", 1.6, ' opacity=".8"')); }) + L(`M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`, "#fffaf0", 2.6);
};
export const bulbs = (x1, x2, y, sag, count) => L(`M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`, "#6b5140", 1.4) + times(count, (_, t) => { const x = x1 + (x2 - x1) * t, py = y + sag * 4 * t * (1 - t); return glow(x, py + 7, 15, "#ffd98a", 0.9) + R(x - 2, py, 4, 4, "#6b5140") + E(x, py + 8, 3.6, 5, "#fff3c8"); });
export const chimneys = (x, y, count) => times(count, (i) => R(x + i * 7, y - 12, 5, 12, "#b0674a") + R(x + i * 7 - 1, y - 13, 7, 2.4, "#8a4a36"));
// Paris-like building with a zinc roof. h: height of the wall
export const mansard = (x, base, w, h, [wall, shade, zinc] = ["#d9cdb8", "#a99b86", "#5d6f86"], lit = 0.6) => {
  const cols = Math.max(2, Math.floor(w / 19)), step = w / cols, rows = Math.floor(h / 26);
  return R(x + w * 0.12, base - h - 44, 22, 18, shade) + chimneys(x + w * 0.12 + 1, base - h - 44, 3) + P(`M${x} ${base - h} L${x + 6} ${base - h - 30} H${x + w - 6} L${x + w} ${base - h} Z`, lg([[0, zinc], [1, "#3c4a5e"]])) + L(times(Math.floor(w / 8), (i) => `M${n(x + 6 + i * 8)} ${base - h - 30} L${n(x + 3 + i * 8.1)} ${base - h} `), "#7f91a8", 0.8, ' opacity=".7"') +
    times(cols - 1, (i) => { const px = x + step * (i + 1); return P(`M${n(px - 6)} ${base - h - 4} V${base - h - 18} Q${n(px)} ${base - h - 26} ${n(px + 6)} ${base - h - 18} V${base - h - 4} Z`, wall) + R(px - 3.4, base - h - 17, 6.8, 12, rnd(0, 1) < lit ? LAMP : "#27364d", 3); }) +
    R(x, base - h, w, h, lg([[0, wall], [1, shade]])) + R(x - 2, base - h - 3, w + 4, 5, wall) + times(rows, (r) => { const y = base - h + 6 + r * 26; return times(cols, (i) => { const px = x + step * (i + 0.5); return R(px - 5, y - 1.6, 10, 18, "#fff8ea", 0, ' opacity=".55"') + R(px - 3.8, y, 7.6, 15, rnd(0, 1) < lit ? LAMP : "#2f405a") + L(`M${n(px)} ${y} v15 M${n(px - 3.8)} ${y + 6} h7.6`, "#5b5148", 0.8); }) + L(`M${x + 2} ${y + 14} H${n(x + w - 2)} M${x + 2} ${y + 18} H${n(x + w - 2)} ${times(Math.floor(w / 4), (i) => `M${n(x + 3 + i * 4)} ${y + 14} v4`)}`, "#3a3f4b", 0.7) + R(x, y + 19, w, 1.6, wall); });
};
export const ribbonText = (x, y, size, text, fill, more = "") => `<text x="${x}" y="${y}" font-family="Georgia, 'Times New Roman', serif" font-size="${size}" text-anchor="middle" fill="${fill}"${more}>${text}</text>`;
export const web = (x, y, r, a1, a2, color = "#d9d2ea") => {
  const rays = Array.from({ length: 7 }, (_, i) => a1 + ((a2 - a1) * i) / 6);
  return L(rays.map((a) => { const [px, py] = polar(x, y, r * (a === a1 || a === a2 ? 1.1 : 1), a); return `M${x} ${y} L${n(px)} ${n(py)}`; }).join(""), color, 1.2) +
    L(times(7, (k) => { const d = (r * (k + 1.2)) / 8; return rays.slice(1).map((a, i) => { const [ax, ay] = polar(x, y, d, rays[i]), [bx, by] = polar(x, y, d, a), [cx, cy] = polar(x, y, d * 0.84, (a + rays[i]) / 2); return `M${n(ax)} ${n(ay)} Q${n(cx)} ${n(cy)} ${n(bx)} ${n(by)}`; }).join(""); }), color, 0.9);
};
// 200 wide, 150 tall, standing on y
export const pumpkin = (x, y, s, face = false, flip = 1) =>
  place(
    symbol(`pumpkin${face}`, () => {
      const rib = (cx, rx, ry, [a, b, c]) => E(cx, -66, rx, ry, rg([[0, a], [0.55, b], [1, c]], 0.4, 0.25, 0.8), ' stroke="#8f3a12" stroke-width="1.4" stroke-opacity=".6"');
      const eye = (k) => P(`M${k * 16} -78 L${k * 58} -72 L${k * 42} -106 Z`, "#7a2c0c") + P(`M${k * 20} -79 L${k * 55} -74 L${k * 41} -102 Z`, LAMP);
      const mouth = "M-68 -48 Q-56 -38 -46 -36 L-42 -48 L-32 -32 Q-20 -28 -12 -28 L-6 -42 L4 -27 Q20 -28 30 -32 L38 -47 L46 -36 Q58 -40 68 -50 Q56 -12 30 -10 L24 -20 L14 -6 Q0 -4 -14 -6 L-22 -20 L-32 -10 Q-58 -14 -68 -48 Z";
      return E(0, 0, 96, 9, "#2a1420", ' opacity=".3"') + [[-66, 36, 54], [66, 36, 54]].map(([a, b, c]) => rib(a, b, c, ["#f0914a", "#d2601f", "#8f3512"])).join("") + [[-42, 36, 62], [42, 36, 62]].map(([a, b, c]) => rib(a, b, c, ["#f9a853", "#e47426", "#a84216"])).join("") + rib(0, 34, 66, ["#ffc070", "#f0852d", "#b84c18"]) +
        L("M-84 -92 C-94 -76 -94 -54 -84 -36 M-58 -112 C-72 -90 -74 -44 -58 -18 M58 -112 C72 -90 74 -44 58 -18 M84 -92 C94 -76 94 -54 84 -36 M-20 -120 C-28 -90 -28 -40 -20 -10 M20 -120 C28 -90 28 -40 20 -10", "#8f3a12", 1.4, ' opacity=".45"') + L("M-8 -122 C-14 -100 -14 -84 -12 -70 M-50 -114 C-58 -100 -62 -86 -62 -74 M34 -118 C40 -104 43 -92 43 -82", "#ffe0a8", 2.6, ' opacity=".55"') +
        (face ? `<g>${eye(1)}${eye(-1)}${P("M0 -72 L-9 -56 H9 Z", "#7a2c0c")}${P("M0 -69 L-6 -58 H6 Z", LAMP)}${P(mouth, "#7a2c0c")}<g transform="translate(0 -1.500) scale(.94 .9)">${P(mouth, LAMP)}</g></g>` : "") +
        P("M-12 -122 C-6 -134 -14 -150 -26 -156 L-12 -166 C4 -156 8 -138 13 -122 Q0 -114 -12 -122 Z", lg([[0, "#8fa05a"], [1, "#4b5a2c"]], 0, 0, 1, 0)) + L("M-4 -122 C2 -138 -6 -152 -16 -160 M4 -122 C6 -138 0 -150 -8 -160", "#36421f", 1.4) + leaf(8, -124, 0.9, -16, ["#5f7f3c", "#8dab57", "#3f5a28"]) + L("M-10 -124 C-34 -140 -52 -128 -46 -118 C-40 -110 -30 -120 -38 -126", "#6f8a44", 2.2);
    }), x, y, s, 0, flip);
export const wheat = (x, y, s, r = 0) => place(symbol("wheat", () => L("M0 0 Q4 -50 0 -104", "#c99a3f", 2) + L("M0 -40 q-14 -8 -22 -30 M1 -26 q14 -8 20 -26", "#b9a04a", 2.4) + times(8, (i) => [-1, 1].map((k) => `<g transform="translate(0 ${-58 - i * 7}) rotate(${k * 28})">${E(0, -6, 3.4, 7.5, i % 2 ? "#e9bd58" : "#d8a03c")}${L("M0 -12 V-26", "#e9c873", 0.8)}</g>`).join("")) + E(0, -120, 3.4, 8, "#e9bd58")), x, y, s, r);
export const poppy = (x, y, r, turn = 0) =>
  place(symbol("poppy", () => [0, 180, 90, 270].map((a) => `<g transform="rotate(${a})">${P("M0 0 C-34 -6 -40 -38 -20 -42 C-10 -46 -4 -40 2 -43 C14 -47 24 -44 28 -36 C36 -18 20 -2 0 0 Z", rg([[0, "#7a1420"], [0.4, "#d8362f"], [1, "#f47a5c"]], 0.5, 1, 1), ' stroke="#a3241f" stroke-width=".9"')}${L("M-6 -8 L-16 -34 M2 -8 L4 -36 M8 -8 L20 -32", "#a3241f", 0.9, ' opacity=".6"')}</g>`).join("") + times(16, (i) => { const [a, b] = polar(0, 0, 14, i * 22.5); return L(`M0 0 L${n(a)} ${n(b)}`, "#2b1a22", 1) + C(a, b, 1.7, "#2b1a22"); }) + C(0, 0, 6.5, "#8fa85a") + L("M-5 0 H5 M0 -5 V5 M-3.500 -3.500 L3.500 3.500 M3.500 -3.500 L-3.500 3.500", "#4b5a2c", 1)), x, y, r / 46, turn);
const quill = () => symbol("quill", () => P("M0 0 C10 -11 52 -13 74 1 C54 10 12 9 0 0 Z", lg([[0, "#ffffff"], [1, "#cdd8e6"]]), ' stroke="#a9b9cd" stroke-width=".9"') + L("M4 0 Q40 -3 70 1", "#b3c1d3", 1));
// facing right, 170 wide
export const dove = (x, y, s, flip = 1, r = 0) =>
  at(x, y, s, `${times(7, (i) => place(quill(), 2 + i * 3, -16, 1.24 - i * 0.05, -74 - i * 11))}${times(6, (i) => place(quill(), -48, 18, 0.72 + (i % 2) * 0.06, 168 + i * 9 - 18))}
${P("M-62 22 C-46 -12 -10 -28 24 -32 C28 -52 54 -56 62 -38 C66 -28 62 -18 56 -8 C44 26 2 42 -34 36 C-48 34 -58 30 -62 22 Z", lg([[0, "#ffffff"], [0.6, "#f4f7fb"], [1, "#c3d0e0"]]))}${times(12, () => { const px = rnd(-34, 34), py = rnd(-4, 24); return L(`M${n(px)} ${n(py)} q4 5 9 0`, "#c3cfde", 1.1); })}${P("M60 -36 L77 -30 L61 -26 Z", "#e59a4a")}${C(49, -36, 3.2, "#23263a")}${C(50, -37, 1, "#fff")}
${times(9, (i) => place(quill(), 16 - i * 2, -8, 1.36 - Math.abs(i - 3) * 0.06, -98 - i * 11))}${times(7, (i) => place(quill(), 18 - i * 3, -6, 0.88, -96 - i * 13))}${times(6, (i) => place(quill(), 20 - i * 4, -4, 0.54, -92 - i * 15))}`, r, flip);
export const swan = (x, y, s, flip = 1) =>
  at(x, y, s, `${P("M-62 -2 C-70 -26 -48 -44 -12 -38 C10 -34 22 -26 28 -16 C36 -30 18 -50 22 -74 C26 -96 54 -98 58 -78 C59 -70 56 -66 50 -65 C47 -76 36 -76 35 -64 C35 -44 58 -26 46 -4 C36 10 -50 12 -62 -2 Z", lg([[0, "#ffffff"], [1, "#c9d6e6"]]))}${times(6, (i) => place(quill(), 14 - i * 4, -18 + i * 1.5, 0.92 - i * 0.05, 186 + i * 5))}${times(5, (i) => place(quill(), 18 - i * 4, -14 + i * 2, 0.62, 180 + i * 6))}${P("M50 -80 L60 -78 L72 -66 L54 -68 Z", "#e88a3a")}${P("M48 -80 L58 -79 L53 -68 L48 -72 Z", "#2a2a38")}${C(47, -80, 2, "#2a2a38")}`, 0, flip);
export const sea = (y, count, amp, [top, low], foam = "#ffffff", shift = 0) => {
  const w = 440 / count, line = (o) => `M${n(-20 + shift)} ${n(y + o)}${times(count + 1, () => `q${n(w * 0.25)} ${n(-amp)} ${n(w * 0.5)} 0 t${n(w * 0.5)} 0`)}`;
  return P(`${line(0)} V505 H-20 Z`, lg([[0, top], [1, low]])) + L(line(0), foam, 2.4) + L(line(5), foam, 1, ' opacity=".6"') + L(line(12), foam, 1, ' opacity=".3"') + L(times(16, () => `M${n(rnd(0, 380))} ${n(y + rnd(16, 60))} q6 -4 ${n(rnd(12, 24))} 0 `), foam, 1.2, ' opacity=".4"');
};
export const vine = (points, tone = "#5f7f4a", w = 3) => L(points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join(""), tone, w);
// posy: leaves behind, flowers in front. items: [kind, dx, dy, r, tone]
export const posy = (x, y, s, items, leaves = ["green", "sage"], spread = [-170, -10], count = 9) =>
  at(x, y, s, times(count, (i, t) => plant(leaves[i % leaves.length], 0, 0, rnd(0.62, 0.86), spread[0] + (spread[1] - spread[0]) * t)) + items.map(([kind, dx, dy, r, tone]) => ({ rose, bloom, daisy, poppy: (a, b, c, _, turn) => poppy(a, b, c, turn), berries: (a, b, c, t) => berries(a, b, c, t) })[kind](dx, dy, r, tone, rnd(0, 60))).join(""));
export const castle = (x, y, s, [wall, shade, top] = ["#f3e7d8", "#cdb9ad", "#7f8fb0"]) => {
  const turret = (px, w, h) => R(px, -h, w, h, lg([[0, wall], [0.6, wall], [1, shade]], 0, 0, 1, 0)) + P(`M${px - 4} ${-h} L${px + w / 2} ${-h - w * 1.7} L${px + w + 4} ${-h} Z`, lg([[0, top], [1, "#55648a"]])) + L(`M${px + w / 2} ${n(-h - w * 1.7)} v-10`, "#b98431", 1.4) + P(`M${px + w / 2} ${n(-h - w * 1.7 - 10)} l9 3 l-9 3 Z`, "#d86a72") + pane(px + w / 2 - 2.5, -h + 10, 5, 9, 2.5, shade) + R(px - 2, -h - 2, w + 4, 4, wall);
  return at(x, y, s, turret(-14, 28, 92) + R(-52, -52, 104, 52, lg([[0, wall], [1, shade]])) + times(9, (i) => R(-52 + i * 12, -58, 7, 7, wall)) + turret(-66, 20, 70) + turret(46, 20, 70) + turret(-36, 14, 64) + turret(22, 14, 64) + times(4, (i) => pane(-24 + i * 14, -40, 5, 9, 2.5, shade)) + P("M-9 0 V-16 Q0 -28 9 -16 V0 Z", "#7a5646"));
};
// short strokes laid over a round shape
export const fur = (cx, cy, rx, ry, color, count, len = 7) => L(times(count, () => { const a = rnd(0, 6.283), d = Math.sqrt(rnd(0.05, 0.95)), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; return `M${n(x)} ${n(y)}l${n(Math.cos(a) * len * 0.5 + rnd(-2, 2))} ${n(Math.sin(a) * len * 0.4 + len * 0.55)}`; }), color, 1.3, ' opacity=".55"');

// seen from the front. head at 0 0, antlers 150 up, chest 150 down
export const stag = (x, y, s) => {
  const coat = lg([[0, "#b98556"], [0.5, "#8f5d38"], [1, "#5b3823"]]), beam = "M12 -36 C16 -62 52 -60 64 -94 C70 -116 62 -136 48 -152";
  const tines = "M22 -56 C16 -70 18 -84 26 -96 M46 -70 C38 -88 40 -108 48 -120 M64 -96 C80 -106 88 -120 88 -138 M66 -112 C58 -124 44 -128 34 -140";
  const side = `${P("M20 -20 C40 -44 70 -46 84 -34 C74 -14 46 -4 24 -6 Z", coat)}${P("M30 -18 C44 -34 64 -38 74 -32 C64 -20 46 -12 30 -12 Z", "#e3c3a2")}${L("M34 -17 L62 -30 M36 -14 L58 -24", "#a97f5d", 1.4)}${L(tines, "#5a3d26", 7)}${L(beam, "#5a3d26", 10)}${L(tines, "#b8905f", 4)}${L(beam, "#b8905f", 6)}${L(beam, "#ecd3a4", 1.6)}`;
  return at(x, y, s, `${P("M-28 6 C-46 40 -70 84 -86 160 H86 C70 84 46 40 28 6 Z", coat)}${fur(0, 96, 62, 60, "#3f2617", 150, 14)}${P("M-22 40 C-40 74 -44 110 -30 160 H30 C44 110 40 74 22 40 Z", "#d9b48c", ' opacity=".55"')}${fur(0, 100, 30, 56, "#fbe9cd", 110, 14)}${side}<g transform="scale(-1 1)">${side}</g>${P("M-29 -26 C-30 -46 30 -46 29 -26 C32 -4 20 20 16 42 C12 62 -12 62 -16 42 C-20 20 -32 -4 -29 -26 Z", coat)}${P("M-15 -38 C-10 -10 -8 14 -8 30 H8 C8 14 10 -10 15 -38 Z", "#5f3c25", ' opacity=".7"')}${fur(0, -10, 24, 30, "#e0b283", 70, 6)}${P("M-16 38 C-14 28 14 28 16 38 C14 60 -14 60 -16 38 Z", "#ead2b2")}${P("M-10 36 C-10 30 10 30 10 36 C9 44 4 47 0 48 C-4 47 -9 44 -10 36 Z", "#241714")}${E(-3, 35, 3, 1.500, "#fff", ' opacity=".7"')}${L("M0 48 V53 M0 53 Q-6 57 -10 54 M0 53 Q6 57 10 54", "#4b3020", 1.600)}${[-1, 1].map((k) => E(k * 21, -8, 7, 6, "#e6c69f", ` transform="rotate(${k * 24} ${k * 21} -8)"`) + E(k * 21, -8, 5, 4.600, "#1b1110") + C(k * 21 - 1.5, -10, 1.500, "#fff")).join("")}`);
};
// sitting, seen from the front. 180 tall
export const fox = (x, y, s, flip = 1) => {
  const coat = lg([[0, "#ea8a3f"], [0.6, "#c95f22"], [1, "#8f3c17"]]);
  return at(x, y, s, `${E(6, 0, 72, 8, "#2a1420", ' opacity=".35"')}${P("M22 -10 C60 -30 84 -54 78 -78 C104 -52 100 -2 44 2 C10 4 -12 0 -20 -8 Z", coat)}${P("M-20 -8 C-34 -14 -36 -4 -30 0 C-20 8 6 4 14 -2 C4 0 -10 -4 -20 -8 Z", "#fff3e2")}${fur(52, -26, 32, 24, "#7a3214", 60, 11)}${P("M-36 -4 C-48 -50 -32 -96 0 -100 C32 -96 48 -50 36 -4 Z", coat)}${fur(0, -50, 32, 44, "#7a3214", 90, 10)}${P("M0 -96 C-24 -74 -20 -34 0 -16 C20 -34 24 -74 0 -96 Z", "#fff3e2")}${fur(0, -58, 14, 34, "#d8b999", 40, 9)}${[-1, 1].map((k) => P(`M${k * 4} -34 C${k * 6} -14 ${k * 6} -8 ${k * 4} 0 H${k * 22} C${k * 25} -14 ${k * 24} -30 ${k * 20} -44 Z`, lg([[0, "#c95f22"], [0.5, "#3a2018"], [1, "#1f1210"]]))).join("")}
${[-1, 1].map((k) => P(`M${k * 40} -128 L${k * 44} -178 L${k * 8} -146 Z`, coat) + P(`M${k * 37} -134 L${k * 40} -166 L${k * 16} -145 Z`, "#2c1814") + P(`M${k * 42} -160 L${k * 44} -178 L${k * 30} -166 Z`, "#2c1814")).join("")}${P("M-44 -130 C-46 -110 -22 -92 0 -78 C22 -92 46 -110 44 -130 C32 -150 -32 -150 -44 -130 Z", coat)}${[-1, 1].map((k) => P(`M${k * 44} -126 C${k * 30} -122 ${k * 14} -114 ${k * 7} -100 L0 -78 C${k * 20} -90 ${k * 44} -108 ${k * 44} -126 Z`, "#fff3e2")).join("")}${fur(0, -134, 32, 12, "#7a3214", 50, 7)}${E(0, -84, 6.500, 5, "#1f1210")}${E(-2, -86, 2, 1.200, "#fff", ' opacity=".8"')}${[-1, 1].map((k) => E(k * 20, -118, 6, 4.400, "#1f1210", ` transform="rotate(${k * -16} ${k * 20} -118)"`) + C(k * 20, -118, 3.200, "#e9a83a") + C(k * 20, -118, 1.700, "#140c0a") + C(k * 20 - 1.200, -119.500, 0.900, "#fff")).join("")}`, 0, flip);
};
