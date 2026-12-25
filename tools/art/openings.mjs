// Draws the openings, layer by layer, and writes public/art/openings.
// node tools/art/openings.mjs      BROWSER=<path> if Edge or Chrome is not found
// Every layer has the shape of the card, 500 x 700: src/components/Opening.css moves them.
import { mkdirSync } from "node:fs";
import * as K from "./kit.mjs";
import { run } from "./run.mjs";

const { C, E, GOLD, L, P, R, at, bloom, bow, butterfly, daisy, dust, heart, lg, n, pick, plant, polar, rg, rnd, rose, sparkle, star, times } = K;

let cuts = 0;
const cut = (d, body) => `<clipPath id="cut${++cuts}"><path d="${d}"/></clipPath><g clip-path="url(#cut${cuts})">${body}</g>`;
const shade = (d, o = 0.18, color = "#3a1c14") => P(d, color, ` opacity="${o}"`);
// pieces thrown all around, for the moment the card comes out
const burst = (count, draw) => times(count, (i) => { const [x, y] = polar(250, 300, rnd(110, 235), (360 / count) * i + rnd(-8, 8)); return draw(x, y, rnd(0, 360), i); });
const strip = (x, y, a, i) => at(x, y, 1, R(-4, -9, 8, 18, ["#d8453a", "#f2b84b", "#4fa3a5", "#e98a9c", "#7d6bb0"][i % 5], 1.5), a);

/* ── envelope ── */
const liner = (shape) => cut(shape, `${R(0, 180, 500, 470, lg([[0, "#f6e3cf"], [1, "#d9b795"]]))}${times(9, (r) => times(11, (i) => { const x = 14 + i * 48 + (r % 2) * 24, y = 206 + r * 36; return at(x, y, 1, bloom(0, 0, 9, "pale", i * 40 + r * 20) + plant("sage", 6, 6, 0.16, 40) + plant("sage", -6, 6, 0.16, 140)); }))}`);
const FLAP = "M14 190 H486 L276 442 Q250 470 224 442 Z", BODY = "M10 196 Q10 188 18 188 H482 Q490 188 490 196 V632 Q490 642 480 642 H20 Q10 642 10 632 Z";
const PAPER = ["#fbeee0", "#efd6bd", "#dcb896"];
const envelope = {
  back: () => P(BODY, PAPER[2]) + liner("M22 198 H478 V600 H22 Z") + shade("M22 198 H478 V236 H22 Z", 0.16),
  flapin: () => P(FLAP, PAPER[1]) + liner("M42 200 H458 L268 428 Q250 446 232 428 Z") + L("M42 200 H458 L268 428 Q250 446 232 428 Z", GOLD, 2),
  front: () =>
    P("M10 192 L262 436 L10 640 Z", lg([[0, PAPER[1]], [1, PAPER[2]]], 0, 0, 1, 0)) + P("M490 192 L238 436 L490 640 Z", lg([[0, PAPER[2]], [1, PAPER[1]]], 0, 0, 1, 0)) +
    shade("M10 642 L226 410 Q250 388 274 410 L490 642 Z", 0.14) +
    P("M10 634 L226 420 Q250 398 274 420 L490 634 Q488 642 480 642 H20 Q12 642 10 634 Z", lg([[0, PAPER[0]], [1, PAPER[1]]])) +
    L("M14 634 L228 422 Q250 402 272 422 L486 634", GOLD, 1.8) +
    // pressed flowers in both corners
    [1, -1].map((f) => `<g transform="translate(${f > 0 ? 0 : 500} 0) scale(${f} 1)">${plant("sage", 34, 624, 0.86, -38)}${plant("olive", 34, 624, 0.7, -12)}${plant("sage", 34, 624, 0.7, -66)}${plant("gold", 40, 620, 0.6, -50)}${rose(46, 604, 24, "red")}${bloom(82, 618, 15, "pale", 10)}${bloom(32, 566, 13, "cream", 30)}${daisy(108, 628, 11, "white")}</g>`).join(""),
  flap: () => P(FLAP, lg([[0, PAPER[1]], [0.55, PAPER[0]], [1, PAPER[1]]])) + L("M30 198 H470 L270 434 Q250 454 230 434 Z", GOLD, 1.8) + times(7, (i) => sparkle(130 + i * 40, 222, i % 2 ? 4 : 6)) + at(250, 292, 1, heart(0, 0, 0.55, ["#d98a92", "#b9546a", "#8c3b2e"]) + plant("gold", 22, 6, 0.66, -10) + plant("gold", -22, 6, 0.66, 190)),
  // wax over a sprig
  seal: () => {
    const edge = Array.from({ length: 26 }, (_, i) => polar(250, 446, 44 + rnd(-2.5, 3.5), i * (360 / 26))), [first] = edge;
    const blob = `M${edge.map(([x, y], i) => { const [a, b] = edge[(i + 1) % 26]; return `${i ? "" : `${n((first[0] + edge[25][0]) / 2)} ${n((first[1] + edge[25][1]) / 2)} `}Q${n(x)} ${n(y)} ${n((x + a) / 2)} ${n((y + b) / 2)}`; }).join(" ")} Z`;
    return plant("olive", 236, 452, 1, -158) + plant("sage", 264, 452, 1, -22) + plant("gold", 240, 458, 0.8, 160) + plant("gold", 260, 458, 0.8, 20) + daisy(190, 440, 15, "white") + daisy(312, 440, 15, "white") + bloom(172, 462, 11, "pale") + bloom(330, 462, 11, "pale", 30) +
      P(blob, rg([[0, "#d2564f"], [0.55, "#a62f33"], [1, "#6f1a22"]], 0.36, 0.3, 0.8)) + C(250, 446, 33, "none", ' stroke="#6f1a22" stroke-width="3" opacity=".7"') + C(249, 444.5, 33, "none", ' stroke="#ee8f80" stroke-width="1.6" opacity=".75"') +
      at(251, 448, 1, heart(0, 0, 0.62, ["#6f1a22", "#6f1a22", "#6f1a22"])) + at(249.5, 446, 1, heart(0, 0, 0.58, ["#f0948a", "#bd3d3d", "#8c2529"])) + E(232, 422, 13, 6, "#fff", ' opacity=".3" transform="rotate(-32 232 422)"');
  },
  burst: () => burst(26, (x, y, a, i) => (i % 3 ? at(x, y, 1, P("M0 -11 C10 -8 10 6 0 11 C-8 5 -8 -7 0 -11 Z", pick(["#f3b5b4", "#e98a9c", "#fbdcd6"])), a) : sparkle(n(x), n(y), 9))) + dust(40, 60, 90, 440, 520, "#f2d08a", 1.5, 3),
};

/* ── present ── */
const BOX = ["#3f8f8a", "#256663", "#7cc4bb"], BAND = ["#f7d58c", "#c08a35", "#fff1c9"];
const present = {
  back: () => P("M66 332 H434 V420 H66 Z", "#123f3e") + P("M66 332 H434 L420 352 H80 Z", "#2f7773"),
  front: () =>
    R(60, 346, 380, 300, lg([[0, BOX[1]], [0.12, BOX[0]], [0.7, BOX[0]], [1, BOX[1]]], 0, 0, 1, 0), 5) +
    times(6, (r) => times(9, (i) => { const x = 84 + i * 42 + (r % 2) * 21, y = 376 + r * 48; return x < 428 ? flakeDot(x, y, i + r) : ""; })) +
    shade("M60 346 H440 V372 Q250 384 60 372 Z", 0.3, "#0a2b2a") + shade("M340 346 H440 V646 H340 Z", 0.12, "#0a2b2a") +
    R(222, 346, 56, 300, lg([[0, BAND[1]], [0.25, BAND[2]], [0.5, BAND[0]], [1, BAND[1]]], 0, 0, 1, 0)) + L("M228 346 V646 M272 346 V646", "#a87527", 1.4) + shade("M222 346 H278 V366 H222 Z", 0.25),
  lid: () =>
    R(44, 272, 412, 82, lg([[0, BOX[1]], [0.12, BOX[2]], [0.6, BOX[0]], [1, BOX[1]]], 0, 0, 1, 0), 6) + L("M50 278 H450", "#cdeee8", 2, ' opacity=".7"') + L("M48 348 H452", "#1b5452", 3) +
    times(9, (i) => (i === 4 ? "" : flakeDot(78 + i * 43, 312, i))) + R(218, 272, 64, 82, lg([[0, BAND[1]], [0.25, BAND[2]], [0.5, BAND[0]], [1, BAND[1]]], 0, 0, 1, 0)) + L("M224 272 V354 M276 272 V354", "#a87527", 1.4) +
    bow(250, 262, 1.32, [BAND[0], BAND[1], BAND[2]], "#a87527") + at(250, 262, 1, bloom(0, 0, 20, "coral") + plant("fir", 14, 6, 0.4, 20) + plant("fir", -14, 6, 0.4, 160)),
  burst: () => burst(40, (x, y, a, i) => (i % 4 ? strip(x, y, a, i) : star(n(x), n(y), 15))) + times(10, (i) => { const [x, y] = polar(250, 300, rnd(80, 190), i * 36); return L(`M${n(x)} ${n(y)} q10 -12 18 0 t18 0`, ["#d8453a", "#f2b84b", "#4fa3a5"][i % 3], 4); }),
};
const flakeDot = (x, y, i) => (i % 2 ? sparkle(x, y, 8, "#d9f0ea") : C(x, y, 3.6, "#f7d58c"));

/* ── mailbox ── */
const arch = (inset, top = 232, bottom = 560) => { const [l, r] = [95 + inset, 405 - inset], k = (r - l) / 2; return `M${l} ${bottom - inset} V${top + inset + k} A${k} ${k} 0 0 1 ${r} ${top + inset + k} V${bottom - inset} Z`; };
const RED = ["#d9574a", "#a83328", "#f2917f"];
const mailbox = {
  back: () =>
    R(222, 540, 56, 112, lg([[0, "#6f4a2e"], [0.4, "#a87850"], [1, "#6f4a2e"]], 0, 0, 1, 0), 3) + times(5, (i) => L(`M${230 + i * 10} 566 q${rnd(-3, 3)} 40 0 80`, "#5c3b22", 1.3, ' opacity=".6"')) + shade("M222 558 H278 V584 H222 Z", 0.35) +
    P(arch(-12, 232, 560), lg([[0, RED[2]], [0.2, RED[0]], [1, RED[1]]], 0, 0, 1, 1)) + P(arch(4), "#7c1f18") + P(arch(12), lg([[0, "#2c1512"], [0.7, "#54251d"], [1, "#7c3a2c"]])) + shade(arch(12), 0.25, "#000") +
    P("M107 548 H393 L372 512 H128 Z", "#8a4433", ' opacity=".8"'),
  door: () =>
    P(arch(0), lg([[0, RED[2]], [0.3, RED[0]], [1, RED[1]]], 0, 0, 1, 1)) + L(arch(13), "#f7b9a8", 2.4, ' opacity=".8"') + L(arch(18), "#7c1f18", 1.6, ' opacity=".5"') +
    // an envelope and a wreath painted on it
    [plant("white", 250, 462, 0.95, 200), plant("white", 250, 462, 0.95, -20), plant("gold", 250, 466, 0.8, 215), plant("gold", 250, 466, 0.8, -35)].join("") +
    at(250, 398, 1, R(-62, -40, 124, 82, lg([[0, "#fffdf6"], [1, "#f0dcc0"]]), 5) + L("M-60 -38 L-6 8 Q0 13 6 8 L60 -38 M-60 40 L-14 2 M60 40 L14 2", "#c79a72", 2.6) + heart(0, 6, 0.4, ["#d98a92", "#b9546a", "#8c3b2e"])) +
    bloom(206, 468, 15, "cream") + bloom(294, 468, 15, "cream", 20) + daisy(250, 480, 17, "white") + R(222, 516, 56, 13, GOLD, 6) + E(250, 522, 8, 8, "#b98431") + E(172, 290, 34, 14, "#fff", ' opacity=".22" transform="rotate(-42 172 290)"'),
  flag: () => R(414, 300, 12, 128, GOLD, 5) + P("M420 300 H482 L468 324 L482 348 H420 Z", lg([[0, "#ffe08a"], [1, "#e0a030"]])) + heart(444, 322, 0.24, ["#d98a92", "#b9546a", "#8c3b2e"]) + C(420, 424, 10, "#7c1f18") + C(418, 422, 5, RED[2]),
  garden: () =>
    E(250, 646, 210, 16, "#3a2410", ' opacity=".18"') + times(64, (i) => { const x = 62 + i * 6 + rnd(-3, 3), h = rnd(26, 74) * (1 - Math.abs(i - 32) / 70); return L(`M${n(x)} 650 q${n(rnd(-6, 6))} ${n(-h * 0.6)} ${n(rnd(-12, 12))} ${n(-h)}`, pick(["#3f6b45", "#5b8f55", "#7fae66", "#33593b"]), 3.6); }) +
    [[96, 606, 20, "red"], [150, 618, 15, "cream"], [404, 606, 20, "pink"], [350, 620, 15, "cream"], [66, 630, 13, "pale"], [436, 632, 13, "coral"]].map(([x, y, r, c]) => L(`M${x} ${y} V650`, "#4b7a50", 3.4) + (r > 16 ? rose(x, y, r, c) : bloom(x, y, r, c))).join("") + daisy(196, 630, 14, "white") + daisy(306, 628, 14, "white") + daisy(122, 640, 10, "white") + daisy(382, 640, 10, "white") + butterfly(112, 548, 0.8, undefined, -14),
  burst: () => burst(18, (x, y, a, i) => (i % 3 ? heart(x, y, rnd(0.2, 0.36), ["#f3b5b4", "#d9574a", "#a83328"]) : butterfly(x, y, 0.62, undefined, a / 6 - 30))) + dust(30, 60, 90, 440, 520, "#f2d08a", 1.5, 3),
};

/* ── theatre ── */
const VELVET = ["#5a0f1c", "#a3202f", "#d9525a"];
const drape = (x1, x2) => {
  const folds = 9, w = (x2 - x1) / folds;
  return times(folds, (i) => P(`M${n(x1 + i * w)} 150 H${n(x1 + (i + 1) * w + 0.6)} V${640 + (i % 2) * 5} Q${n(x1 + (i + 0.5) * w)} ${652 + (i % 2) * 5} ${n(x1 + i * w)} ${640 + (i % 2) * 5} Z`, lg([[0, VELVET[0]], [0.3, VELVET[1]], [0.5, VELVET[2]], [0.72, VELVET[1]], [1, VELVET[0]]], 0, 0, 1, 0))) +
    times(folds * 4, (i) => { const x = x1 + (i + 0.5) * (w / 4); return L(`M${n(x)} 618 V${n(642 + rnd(0, 6))}`, i % 2 ? "#f0d68e" : "#b98431", 2.6); }) + R(x1, 610, x2 - x1, 9, GOLD) + R(x1, 584, x2 - x1, 3.4, GOLD) +
    times(6, (i) => sparkle(n(x1 + (i + 0.5) * ((x2 - x1) / 6)), 598, 6, "#f7e3a0")) + shade(`M${x1} 150 H${x2} V240 H${x1} Z`, 0.3, "#20040a");
};
const swag = (x, w) => P(`M${x} 138 H${x + w} V176 Q${x + w / 2} 262 ${x} 176 Z`, lg([[0, VELVET[1]], [0.5, VELVET[2]], [1, VELVET[0]]])) + times(4, (i) => L(`M${x + 2} ${150 + i * 9} Q${x + w / 2} ${190 + i * 17} ${x + w - 2} ${150 + i * 9}`, VELVET[0], 2.2, ' opacity=".55"')) + L(`M${x} 176 Q${x + w / 2} 262 ${x + w} 176`, GOLD, 6) + times(13, (i, t) => { const px = x + w * t, py = 176 + 172 * t * (1 - t); return L(`M${n(px)} ${n(py)} v12`, "#e9c873", 2.4); });
const tassel = (x) => L(`M${x} 170 V206`, GOLD, 4) + C(x, 210, 9, GOLD) + P(`M${x - 8} 214 H${x + 8} L${x + 12} 252 H${x - 12} Z`, GOLD) + times(6, (i) => L(`M${x - 6 + i * 2.4} 218 L${x - 10 + i * 4} 251`, "#9a6a22", 1.2));
const theatre = {
  back: () => R(10, 150, 480, 496, lg([[0, "#241018"], [0.6, "#4a1c28"], [1, "#2a1018"]]), 6) + P("M250 130 L52 600 H448 Z", lg([[0, "#ffe9b0", 0.55], [1, "#ffe9b0", 0.06]])) + times(9, (i) => P(`M${10 + i * 53.4} 646 L${90 + i * 35.6} 588 H${125.6 + i * 35.6} L${63.4 + i * 53.4} 646 Z`, i % 2 ? "#9a6238" : "#b27845")) + E(250, 616, 180, 22, "#ffe9b0", ' opacity=".45"') + times(26, () => star(n(rnd(30, 470)), n(rnd(170, 520)), n(rnd(2, 6)))),
  left: () => drape(10, 256),
  right: () => drape(244, 490),
  valance: () => swag(4, 128) + swag(368, 128) + swag(120, 130) + swag(250, 130) + [66, 128, 250, 372, 434].map((x, i) => (i === 0 || i === 4 ? "" : tassel(x))).join("") + R(0, 126, 500, 24, lg([[0, "#f7e3a0"], [0.5, "#c08a35"], [1, "#7d531c"]]), 8) + times(17, (i) => C(18 + i * 29, 138, 4.4, i % 2 ? "#fff1c9" : "#a3202f")) + at(250, 134, 1, plant("gold", 14, 4, 0.8, -10) + plant("gold", -14, 4, 0.8, 190) + star(0, 0, 32)),
  burst: () => burst(26, (x, y, a, i) => (i % 2 ? star(n(x), n(y), n(rnd(8, 20))) : sparkle(n(x), n(y), n(rnd(8, 14)), "#f7e3a0"))) + dust(70, 40, 80, 460, 540, "#f2d08a", 1.4, 3.4),
};

/* ── bottle at sea ── drawn upright: the style sheet leans it */
const GLASS = "M224 214 H276 V318 C276 346 330 350 330 402 V590 Q330 622 300 622 H200 Q170 622 170 590 V402 C170 350 224 346 224 318 Z";
const wave = (y, h, step, [a, b], shift = 0) => P(`M0 ${y} ${times(Math.ceil(500 / step) + 1, (i) => { const x = i * step - shift; return `Q${n(x + step * 0.3)} ${n(y - h)} ${n(x + step * 0.62)} ${n(y - h * 0.35)} T${n(x + step)} ${y} `; })} V650 H0 Z`, lg([[0, a], [1, b]]));
const foam = (y, h, step, shift = 0) => times(Math.ceil(500 / step) + 1, (i) => { const x = i * step - shift; return L(`M${n(x)} ${y} Q${n(x + step * 0.3)} ${n(y - h)} ${n(x + step * 0.62)} ${n(y - h * 0.35)}`, "#ffffff", 4, ' opacity=".85"') + C(x + step * 0.7, y - h * 0.18, 3.4, "#ffffff") + C(x + step * 0.8, y - 1, 2.2, "#ffffff"); });
const SEA = "M16 572 Q30 524 66 538 T138 538 T210 538 T282 538 T354 538 T426 538 Q474 524 484 572 Q490 640 420 646 H80 Q10 640 16 572 Z";
const bottle = {
  roll: () => R(222, 356, 56, 214, lg([[0, "#c9a271"], [0.3, "#fff6df"], [0.6, "#f6e2ba"], [1, "#b98d58"]], 0, 0, 1, 0), 4) + E(250, 357, 28, 8, "#e6c893") + L("M232 357 q18 -7 36 0 M238 358 q12 -4 24 0", "#a87b46", 2) + times(9, (i) => L(`M${230 + (i % 3) * 14} ${384 + i * 19} h${10 + (i % 4) * 5}`, "#b08a5a", 1.6, ' opacity=".45"')) + R(219, 448, 62, 15, lg([[0, "#8c2529"], [0.4, "#e4604e"], [1, "#8c2529"]], 0, 0, 1, 0), 3) + bow(250, 456, 0.42, ["#d8453a", "#8c2529", "#f58f7c"], "#8c2529"),
  glass: () =>
    P(GLASS, lg([[0, "#5fa59a", 0.62], [0.2, "#c9ece2", 0.3], [0.7, "#a9dccf", 0.26], [1, "#3f8579", 0.66]], 0, 0, 1, 0)) + L(GLASS, "#3f8579", 4) + L("M186 408 V580 Q186 604 204 606", "#ffffff", 8, ' opacity=".7"') + L("M234 224 V318 C234 340 206 352 194 372", "#ffffff", 5, ' opacity=".7"') + L("M314 420 V584", "#ffffff", 3, ' opacity=".4"') +
    R(214, 206, 72, 20, lg([[0, "#3f8579"], [0.35, "#cdeee4"], [1, "#3f8579"]], 0, 0, 1, 0), 8) + L("M222 300 Q250 312 278 300 M222 307 Q250 319 278 307 M223 314 Q250 326 277 314", "#c9a271", 4) + at(250, 330, 1, star(0, 8, 15)),
  cork: () => P("M226 226 L222 168 Q250 158 278 168 L274 226 Z", lg([[0, "#8f6038"], [0.35, "#dcae78"], [1, "#8f6038"]], 0, 0, 1, 0)) + E(250, 168, 28, 7.5, "#e9c391") + dust(22, 230, 178, 270, 220, "#7a4f2b", 1, 2.4),
  sea: () => cut(SEA, `${R(0, 510, 500, 140, "#2f7fa0")}${wave(562, 34, 92, ["#4f9fb8", "#2b6f91"], 30)}${foam(562, 34, 92, 30)}${wave(592, 30, 78, ["#3f8fb0", "#1f5c80"])}${foam(592, 30, 78)}${wave(622, 26, 86, ["#2f7fa0", "#174a6b"], 44)}${foam(622, 26, 86, 44)}`) + at(398, 548, 1, P("M-34 0 H34 L22 20 H-22 Z", lg([[0, "#fffdf6"], [1, "#d9c4a4"]])) + P("M0 -2 L0 -40 L26 -2 Z", "#e4604e") + P("M-3 -2 L-3 -32 L-22 -2 Z", "#fff1d6") + L("M-1.5 0 V-42", "#7a4f2b", 2.6)),
  burst: () => burst(30, (x, y, a, i) => (i % 4 ? at(x, y, 1, P("M0 -12 C8 -1 9 9 0 10 C-9 9 -8 -1 0 -12 Z", pick(["#7cc4d9", "#4f9fb8", "#bfe6ee"])) + C(-2.5, 4, 2, "#fff"), a / 5 - 36) : sparkle(n(x), n(y), 10))) + dust(30, 60, 90, 440, 520, "#ffffff", 1.6, 3.4),
};

const OPENINGS = { envelope, gift: present, mailbox, curtain: theatre, bottle };
const jobs = Object.entries(OPENINGS).flatMap(([id, layers], k) => Object.entries(layers).map(([name, draw], i) => (K.reseed(900 + k * 71 + i * 13), { id, name, art: K.svg(500, 700, draw()) })));
const out = new URL("../../public/art/openings/", import.meta.url);
mkdirSync(out, { recursive: true });

const page = `<script type="module">
const jobs = await (await fetch("/jobs")).json(), W = 800, H = 1120, thumbs = new Map();
const board = (w, h) => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
const save = async (g, name, quality) => fetch("/save/" + name + ".webp", { method: "POST", body: await g.canvas.convertToBlob({ type: "image/webp", quality }) });
for (const { id, name, art } of jobs) try {
  const img = new Image(); img.src = URL.createObjectURL(new Blob([art], { type: "image/svg+xml" })); await img.decode();
  const g = board(W, H);
  if (name !== "burst") { g.shadowColor = "rgb(50 32 15 / 0.38)"; g.shadowBlur = 16; g.shadowOffsetY = 6; }
  g.drawImage(img, 0, 0, W, H);
  await save(g, id + "-" + name, 0.84);
  // the picture of the choice: all layers, closed
  if (name === "burst" || name === "flapin") continue;
  if (!thumbs.has(id)) thumbs.set(id, board(W, H));
  thumbs.get(id).drawImage(g.canvas, 0, 0);
} catch (e) { await fetch("/fail/" + id + "-" + name, { method: "POST", body: String(e) }); }
for (const [id, all] of thumbs) { const g = board(144, 144); g.imageSmoothingQuality = "high"; g.drawImage(all.canvas, 0, 190, 800, 860, 5, 0, 134, 144); await save(g, id, 0.86); }
await fetch("/end", { method: "POST" });
</script>`;
run(page, jobs, new Set([...jobs.map(({ id, name }) => `${id}-${name}.webp`), ...Object.keys(OPENINGS).map((id) => `${id}.webp`)]), out);
