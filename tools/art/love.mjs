import { C, E, GOLD, L, P, R, arc, at, bloom, bow, castle, cloud, daisy, dove, dust, fade, forest, garland, glow, goldHeart, grass, heart, heartLine, hill, lg, n, near, oak, peak, plant, polar, posy, rg, rnd, rose, sea, sky, sparkle, stars, swan, times, vine } from "./kit.mjs";

const paper = (w, h, lines) => {
  let ink = "";
  for (let i = 0; i < lines; i++) { let x = -w / 2 + 22; const y = -h / 2 + 46 + i * 14, end = w / 2 - 22 - (i % 4 === 3 ? w * 0.35 : 0); ink += `M${n(x)} ${n(y)}`; while (x < end) { const l = rnd(8, 20); ink += times(Math.round(l / 4), () => `q1 ${n(-rnd(2, 7))} 2 0 t2 0`) + "m5 0"; x += l + 6; } }
  return L(ink, "#6b3f52", 1.2, ' opacity=".8"');
};
export const envelope = (x, y, s) =>
  at(x, y, s, `${P("M-150 -20 L-14 -146 Q0 -158 14 -146 L150 -20 Z", lg([[0, "#d98a92"], [1, "#c06a78"]]))}${P("M-128 -20 L-10 -130 Q0 -138 10 -130 L128 -20 Z", "#f7dfd6")}${times(5, (r) => times(r + 1, (i) => heart(n((i - r / 2) * 40), -112 + r * 23, 0.22, ["#e59aa2", "#d9707e", "#c25466"])))}
<g transform="translate(0 -72) rotate(-2)">${R(-116, -112, 232, 250, "#d9c4ae", 4, ' opacity=".6"')}${R(-118, -116, 232, 250, lg([[0, "#fffdf6"], [1, "#f4e6d0"]]), 4)}${R(-109, -107, 214, 232, "none", 3, ` stroke="${GOLD}" stroke-width="1.6"`)}${at(-2, -78, 1, heart(0, 0, 0.72) + plant("gold", 18, 6, 0.44, -14) + plant("gold", -18, 6, 0.44, 194))}<g transform="translate(-2 24)">${paper(214, 200, 9)}</g></g>
${P("M-150 -20 L0 72 L150 -20 V96 Q150 104 142 104 H-142 Q-150 104 -150 96 Z", lg([[0, "#f3b5b4"], [1, "#d98a92"]]))}${P("M-150 -20 L-6 66 L-146 102 Q-150 100 -150 94 Z", "#eda6a8")}${P("M150 -20 L6 66 L146 102 Q150 100 150 94 Z", "#e2979c")}${P("M-146 102 L-18 42 Q0 34 18 42 L146 102 Q144 104 140 104 H-140 Q-144 104 -146 102 Z", lg([[0, "#f8c6c2"], [1, "#e59fa2"]]))}${L("M-146 101 L-18 42 Q0 34 18 42 L146 101 M-148 -17 L-34 50 M148 -17 L34 50", GOLD, 1.6)}
${P("M-30 40 C-36 22 -20 8 -2 12 C16 4 34 18 30 38 C38 56 20 72 2 68 C-16 76 -36 58 -30 40 Z", rg([[0, "#d8414f"], [0.7, "#a51f33"], [1, "#74121f"]], 0.4, 0.3, 0.8))}${C(0, 40, 21, "none", ' stroke="#74121f" stroke-width="2"')}${C(-0.8, 39, 21, "none", ' stroke="#ee8088" stroke-width="1"')}${goldHeart(0, 40, 0.4)}`);
export const rings = (x, y, s) => {
  const band = (cx, cy, a, b) => { const [ax, ay] = polar(cx, cy, 40, a), [bx, by] = polar(cx, cy, 40, b), d = `M${n(ax)} ${n(ay)} A40 40 0 1 1 ${n(bx)} ${n(by)}`; return L(d, "#8f6320", 13) + L(d, GOLD, 10) + L(d, "#fff6cf", 2.2, ' opacity=".9"'); };
  return at(x, y, s, band(26, 6, 0, 359) + band(-26, 0, 0, 359) + `<path d="M${n(26 + 40 * Math.cos(3.75))} ${n(6 + 40 * Math.sin(3.75))} A40 40 0 0 1 ${n(26 + 40 * Math.cos(4.5))} ${n(6 + 40 * Math.sin(4.5))}" fill="none" stroke="#8f6320" stroke-width="13"/><path d="M${n(26 + 40 * Math.cos(3.7))} ${n(6 + 40 * Math.sin(3.7))} A40 40 0 0 1 ${n(26 + 40 * Math.cos(4.55))} ${n(6 + 40 * Math.sin(4.55))}" fill="none" stroke="#e3bd66" stroke-width="10"/>` + at(-26, -52, 1, P("M-16 -4 L-9 -14 H9 L16 -4 L0 14 Z", "#e6f4fb", ' stroke="#9fc0d6" stroke-width="1"') + P("M-16 -4 H16 L0 14 Z", "#b9dcee") + P("M-6 -4 L0 14 L6 -4 L0 -14 Z", "#ffffff") + sparkle(18, -16, 11, "#ffffff") + L("M-10 4 L-6 12 M10 4 L6 12", GOLD, 3)));
};
const swing = (x, y) => plant("white", x, y, 0.5, 90);

export const love = {
  coeurs: () => {
    const left = arc(250, 262, 196, 196, -96, -186, 10), right = arc(250, 262, 196, 196, -84, 6, 10);
    return {
      mat: "#f2c9c9",
      scene: [
        sky([0, "#a14c74"], [0.4, "#e58a92"], [0.75, "#fbc9b0"], [1, "#fdeacb"]) + glow(200, 300, 210, "#fff0c0", 0.8) + stars(50, 150) + times(12, (i) => { const [a, b] = polar(200, 330, 420, 190 + i * 14.5), [c, d] = polar(200, 330, 420, 195 + i * 14.5); return P(`M200 330 L${n(a)} ${n(b)} L${n(c)} ${n(d)} Z`, "#fff3cf", ' opacity=".16"'); }),
        cloud(70, 210, 0.8, ["#ffe6de", "#eaa6a8"]) + cloud(340, 170, 0.74, ["#ffe6de", "#eaa6a8"], -1) + [[96, 90, 0.5], [150, 130, 0.36], [262, 96, 0.44], [310, 140, 0.3], [206, 64, 0.34]].map(([x, y, s]) => L(`M${x} -5 V${n(y - 9 * s)}`, "#fff0dc", 1.2) + heart(x, y, s)).join("") + [[122, 60, 0.26], [236, 128, 0.24], [288, 56, 0.24]].map(([x, y, s]) => L(`M${x} -5 V${n(y - 9 * s)}`, "#fff0dc", 1) + goldHeart(x, y, s)).join(""),
        castle(200, 344, 0.62, ["#fbe3d6", "#e0a9a4", "#a35f86"]) + hill("M-5 356 C80 316 150 346 210 344 S340 320 405 346 V505 H-5 Z", lg([[0, "#d9808a"], [1, "#a14c68"]])) + forest(366, 34, 16, 34, "#94466a") + cloud(60, 384, 1, ["#ffeae2", "#f0b4b0"]) + cloud(200, 398, 1.1, ["#ffeae2", "#f0b4b0"]) + cloud(350, 386, 1, ["#ffeae2", "#f0b4b0"], -1) + R(0, 410, 400, 95, "#f3bfba") + times(16, (i) => cloud(rnd(0, 400), 430 + (i % 4) * 22, rnd(0.4, 0.7), ["#fff2ec", "#f3bfba"])),
      ],
      front: [
        garland([...left, ...right], { back: ["sage", "wine", "olive"], mid: ["gold", "white"], s: 0.56, spread: 30 }) + envelope(250, 450, 1),
        near([...left, ...right], 3, 0, (x, y, i) => rose(x, y, i % 2 ? 23 : 28, ["red", "pink", "white", "peach"][i % 4], i * 20)) + near([...left, ...right], 3, 1, (x, y, i) => bloom(x + 6, y + 4, 14, i % 2 ? "pale" : "cream", i * 15)) + bow(250, 66, 0.72, ["#c9344a", "#861a30", "#f08a94"]) + posy(70, 594, 1, [["rose", 0, -6, 33, "red"], ["rose", 40, 14, 23, "pink"], ["rose", -30, 18, 20, "peach"], ["bloom", 34, -20, 14, "cream"], ["berries", 62, 26, 5, "red"]], ["green", "gold", "sage"]) + posy(430, 594, 1, [["rose", 0, -6, 33, "pink"], ["rose", -40, 14, 23, "red"], ["rose", 30, 18, 20, "white"], ["bloom", -34, -20, 14, "cream"], ["berries", -62, 26, 5, "red"]], ["green", "gold", "sage"]),
      ],
    };
  },
  roses: () => {
    const line = heartLine(250, 318, 12.4, 46);
    return {
      mat: "#f5ebe0",
      scene: [
        sky([0, "#6b5a94"], [0.4, "#d98fa6"], [0.7, "#fbcaa6"], [1, "#fdeccb"]) + glow(200, 232, 180, "#fff0c0", 0.95) + C(200, 232, 32, rg([[0, "#fffbe6"], [1, "#ffdf9a"]])) + fade(0.8, cloud(92, 170, 0.7, ["#f7c9cf", "#b98ab0"]) + cloud(316, 140, 0.8, ["#f7c9cf", "#b98ab0"], -1)),
        [[80, 276, 230, 100], [320, 276, 250, 116], [200, 276, 160, 60]].map(([x, b, w, h]) => peak(x, b, w, h, lg([[0, "#c9a0c0"], [1, "#f3bfb4"]]), lg([[0, "#9f7aa8"], [1, "#e0a3a8"]]), "#8a6a9a")).join("") + forest(284, 40, 14, 28, "#94688f") + sea(290, 14, 3, ["#f3b9a8", "#7f7fae"], "#fff0dc") + E(200, 330, 26, 40, "#fff3cf", ' opacity=".45"'),
        swan(163, 332, 0.56) + swan(237, 332, 0.56, -1) + fade(0.3, `<g transform="translate(0 674) scale(1 -1)">${swan(163, 332, 0.56)}${swan(237, 332, 0.56, -1)}</g>`) + L("M116 340 q40 7 84 0 M200 340 q44 7 86 0 M132 349 q30 4 56 0 M212 349 q30 4 56 0", "#fff6e6", 1.6) + times(7, (i) => { const x = 30 + i * 56, y = 446 + (i % 2) * 16; return E(x, y, 22, 6, "#5f8a6a") + E(x - 3, y - 1, 16, 4, "#8ab58a") + bloom(x + 4, y - 6, 9, i % 2 ? "pale" : "plum"); }) + hill("M-5 478 C70 452 140 486 200 480 S330 460 405 474 V505 H-5 Z", lg([[0, "#7f9a62"], [1, "#4b6a45"]])) + grass(0, 400, 486, 20, ["#8fae6a", "#5f8350", "#b5c97f"], 110),
      ],
      front: [
        line.map(([x, y, a], i) => plant(["green", "olive", "wine", "sage"][i % 4], x, y, 0.56, a - 40) + plant(["olive", "green", "gold"][i % 3], x, y, 0.5, a + 48)).join(""),
        line.map(([x, y], i) => (i % 2 ? "" : rose(x, y, [29, 21, 25, 19][(i / 2) % 4], ["red", "pink", "wine", "peach", "red", "white"][(i / 2) % 6], i * 17))).join("") + line.map(([x, y, a], i) => { const [px, py] = polar(x, y, i % 4 === 1 ? 20 : -18, a + 90); return i % 2 ? (i % 4 === 1 ? bloom(px, py, 12, "cream", i * 9) : daisy(px, py, 9, "white")) : ""; }).join("") + bow(250, 540, 0.92, ["#a51f33", "#6b1022", "#dd6a74"]) + posy(76, 614, 0.66, [["rose", 0, -4, 32, "red"], ["rose", 38, 10, 22, "peach"], ["bloom", -30, 10, 15, "cream"]], ["green", "gold"]) + posy(424, 614, 0.66, [["rose", 0, -4, 32, "red"], ["rose", -38, 10, 22, "peach"], ["bloom", 30, 10, 15, "cream"]], ["green", "gold"]) + goldHeart(76, 96, 0.6, -14) + goldHeart(424, 96, 0.6, 14) + dust(24, 110, 600, 390, 632, "#d8a946", 1, 2.4),
      ],
    };
  },
};

export const wedding = {
  mariage: () => {
    const left = [[52, 520, -92], [50, 470, -92], [50, 420, -90], [50, 370, -90], [50, 318, -88], ...arc(250, 262, 198, 198, 182, 268, 9)], right = left.map(([x, y, a]) => [500 - x, y, 180 - a]);
    const tones = ["white", "peach", "pink", "white", "peach"];
    const post = (x, y, s) => at(x, y, s, L("M0 0 V-60", "#cdb9a0", 4) + L("M0 0 V-60", "#fff6e6", 1.6) + plant("sage", 0, -60, 0.3, 40) + plant("sage", 0, -60, 0.3, 140) + plant("sage", 0, -60, 0.3, 100) + rose(-6, -64, 11, "white") + rose(8, -62, 9, "pink") + rose(1, -72, 8, "peach"));
    return {
      mat: "#f4efe4",
      scene: [
        sky([0, "#8fbfdd"], [0.6, "#d8ebf0"], [1, "#fdf1dc"]) + glow(200, 220, 170, "#fff6d8", 0.9) + cloud(92, 130, 0.7) + cloud(322, 100, 0.8, undefined, -1) + cloud(250, 190, 0.46),
        [[50, 330, 240, 90], [340, 330, 260, 110]].map(([x, b, w, h]) => peak(x, b, w, h, "#b5cfd6", "#93b3c0", "#86a5b4")).join("") + hill("M-5 330 C90 296 160 320 210 318 S330 296 405 318 V505 H-5 Z", lg([[0, "#b9d39c"], [1, "#86b07c"]])) + castle(200, 320, 0.92) + [[92, 330, 0.62], [122, 326, 0.5], [284, 326, 0.52], [314, 330, 0.62], [60, 336, 0.7], [346, 336, 0.7]].map(([x, y, s]) => oak(x, y, s)).join(""),
        hill("M-5 366 C100 336 300 336 405 366 V505 H-5 Z", lg([[0, "#a3c98a"], [1, "#5f9560"]])) + P("M186 340 H214 C220 390 262 440 300 505 H100 C138 440 180 390 186 340 Z", lg([[0, "#f7e6cf"], [1, "#fff8ec"]])) + L("M186 340 C180 390 138 440 100 505 M214 340 C220 390 262 440 300 505", "#e0c49c", 2) + dust(90, 150, 380, 250, 500, "#f0a5ae", 1.4, 3.2) + grass(0, 130, 470, 12, ["#8fbf78", "#5f9560"], 60) + grass(270, 400, 470, 12, ["#8fbf78", "#5f9560"], 60) + [[170, 372, 0.42], [152, 402, 0.6], [128, 440, 0.86]].map(([x, y, s]) => post(x, y, s) + post(400 - x, y, s)).join("") + times(20, (i) => daisy(i % 2 ? rnd(2, 90) : rnd(310, 398), rnd(420, 494), rnd(4, 7), i % 3 ? "white" : "pink")),
      ],
      front: [
        P("M62 96 C120 60 190 58 250 84 C310 58 380 60 438 96 C444 170 434 250 446 330 C416 300 402 230 398 170 C360 132 300 128 250 132 C200 128 140 132 102 170 C98 230 84 300 54 330 C66 250 56 170 62 96 Z", lg([[0, "#ffffff"], [1, "#e9e0d2"]]), ' opacity=".96"') + L("M80 104 C84 180 74 250 62 312 M92 98 C96 160 86 230 72 296 M420 104 C416 180 426 250 438 312 M408 98 C404 160 414 230 428 296 M110 92 C160 110 210 112 250 100 C290 112 340 110 390 92 M116 118 C160 120 210 122 250 116 C290 122 340 120 384 118", "#cbbfac", 1.6) + garland([...left, ...right], { back: ["sage", "green", "olive"], mid: ["white", "gold"], s: 0.6, spread: 36 }),
        [left, right].map((side) => side.map(([x, y], i) => rose(x + rnd(-7, 7), y + rnd(-6, 6), i % 2 ? 19 : 27, tones[i % 5], i * 23)).join("") + near(side, 2, 1, (x, y, i) => bloom(x + 18 * (x < 250 ? 1 : -1), y + 14, 12, i % 2 ? "pale" : "cream", i * 11))).join("") + rose(250, 60, 33, "white") + rose(214, 70, 23, "pink") + rose(286, 70, 23, "pink") + [[170, 112], [200, 104], [300, 104], [330, 112]].map(([x, y]) => swing(x, y)).join("") +
          posy(78, 590, 1, [["rose", -6, 0, 35, "peach"], ["rose", 38, 12, 25, "white"], ["rose", -38, 24, 20, "pink"], ["bloom", 30, -22, 15, "cream"], ["berries", 66, 26, 5, "gold"]], ["sage", "green", "gold"]) + posy(422, 590, 1, [["rose", 6, 0, 35, "peach"], ["rose", -38, 12, 25, "white"], ["rose", 38, 24, 20, "pink"], ["bloom", -30, -22, 15, "cream"], ["berries", -66, 26, 5, "gold"]], ["sage", "green", "gold"]) + bow(250, 538, 0.8, ["#f3ddd0", "#d0a898", "#ffffff"]) + rings(250, 586, 0.78),
      ],
    };
  },
  colombes: () => {
    const left = [[70, 560, -112], [54, 512, -98], [48, 460, -92], [47, 408, -90], [48, 356, -88], [50, 304, -86], [58, 250, -76], [76, 196, -66], [106, 146, -52], [148, 106, -36], [198, 80, -20]], right = left.map(([x, y, a]) => [500 - x, y, 180 - a]);
    return {
      mat: "#d3deec",
      scene: [
        sky([0, "#2f5a9c"], [0.45, "#6b9ccf"], [0.7, "#a9c8e4"], [0.85, "#f7cdb0"], [1, "#f3b3a0"]) + glow(200, 300, 170, "#fff3d6", 0.6) + times(16, (i) => { const [a, b] = polar(200, 260, 460, i * 22.5), [c, d] = polar(200, 260, 460, i * 22.5 + 8); return P(`M200 260 L${n(a)} ${n(b)} L${n(c)} ${n(d)} Z`, "#ffffff", ' opacity=".2"'); }),
        cloud(60, 130, 0.6, ["#eaf1fa", "#9db9de"]) + cloud(338, 110, 0.7, ["#eaf1fa", "#9db9de"], -1) + cloud(90, 380, 1, ["#fff4ea", "#d8b9c4"]) + cloud(310, 376, 1.1, ["#fff4ea", "#d8b9c4"], -1),
        times(14, (i) => cloud(rnd(-10, 410), 424 + (i % 4) * 22, rnd(0.7, 1), ["#ffffff", "#b9c9e4"], i % 2 ? 1 : -1)) + R(0, 480, 400, 25, "#ffffff"),
      ],
      front: [
        vine(left) + vine(right) + garland([...left, ...right], { back: ["olive", "sage", "blue"], mid: ["gold", "white"], s: 0.52, spread: 40 }),
        L("M218 300 C228 330 236 340 250 346 C264 340 272 330 282 300 M250 346 C226 372 206 396 214 430 M250 346 C274 372 294 396 286 430", "#b98431", 6) + L("M218 300 C228 330 236 340 250 346 C264 340 272 330 282 300 M250 346 C226 372 206 396 214 430 M250 346 C274 372 294 396 286 430", "#f3d98b", 3) + bow(250, 348, 0.6, ["#e9c873", "#a87527", "#fff3c4"], "#8f6320") + rings(250, 452, 0.86) + dove(154, 326, 1.02) + dove(346, 326, 1.02, -1) +
          near([...left, ...right], 3, 1, (x, y, i) => rose(x, y, i % 2 ? 20 : 25, ["white", "pink", "white", "peach"][i % 4], i * 19)) + near([...left, ...right], 3, 2, (x, y, i) => bloom(x, y, 13, i % 2 ? "blue" : "cream", i * 13)) + goldHeart(250, 72, 0.7) + posy(88, 598, 0.96, [["rose", 0, -6, 34, "white"], ["rose", 40, 10, 24, "peach"], ["bloom", -32, 10, 18, "blue"], ["bloom", 26, -26, 14, "blue"], ["berries", 68, 22, 5, "blue"]], ["olive", "sage", "gold"]) + posy(412, 598, 0.96, [["rose", 0, -6, 34, "white"], ["rose", -40, 10, 24, "peach"], ["bloom", 32, 10, 18, "blue"], ["bloom", -26, -26, 14, "blue"], ["berries", -68, 22, 5, "blue"]], ["olive", "sage", "gold"]),
      ],
    };
  },
};
