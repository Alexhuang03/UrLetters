import { C, E, GOLD, L, P, SNOW, arc, at, bauble, berries, bow, candle, church, cloud, cone, drift, dust, fade, flake, forest, garland, gift, glow, house, lamppost, lg, moon, near, peak, plant, rnd, sky, smoke, stag, star, stars, tree } from "./kit.mjs";

// storm lantern with a candle, 90 x 150
const stormLantern = (x, y, s) =>
  at(x, y, s, `${glow(0, -58, 120, "#ffcf7a", 0.7)}${L("M-20 -118 C-24 -158 24 -158 20 -118", "#7c5a2a", 5)}${L("M-20 -118 C-24 -158 24 -158 20 -118", GOLD, 2.4)}${P("M-34 -10 L-30 -96 H30 L34 -10 Z", rgGlass())}${candle(0, -12, 20, 38)}${L("M-32 -12 L-29 -96 M32 -12 L29 -96 M0 -96 V-88 M-31 -52 H31", "#8a6426", 4)}${L("M-32 -12 L-29 -96 M32 -12 L29 -96 M-31 -52 H31", GOLD, 1.8)}${P("M-38 -96 L-22 -120 H22 L38 -96 Z", lg([[0, "#e9c873"], [1, "#8a6426"]]))}${P("M-42 0 L-37 -14 H37 L42 0 Z", lg([[0, "#e9c873"], [1, "#8a6426"]]))}${L("M-34 -99 H34 M-37 -4 H37", "#fbeeb8", 1.6)}${P("M-40 -95 Q-30 -124 0 -126 Q30 -124 40 -95 Q28 -103 18 -97 Q6 -106 -8 -98 Q-24 -104 -40 -95 Z", SNOW)}${L("M-22 -84 L-25 -30 M-15 -86 L-16 -60", "#fff", 2.4, ' opacity=".55"')}`);
const rgGlass = () => lg([[0, "#ffe9b0", 0.5], [1, "#ffb95a", 0.65]]);

export const christmas = {
  noel: () => {
    const sweep = [...arc(250, 262, 194, 194, -92, -182, 11), ...arc(250, 262, 194, 194, -88, 2, 11)];
    return {
      mat: "#f3ead9",
      scene: [
        sky([0, "#1b2a58"], [0.22, "#4b558f"], [0.4, "#b47f98"], [0.54, "#f3a878"], [0.68, "#fde0a6"], [1, "#fde8c4"]) + glow(200, 290, 210, "#fff0c0", 0.8) + stars(110, 270) + moon(292, 112, 30) + fade(0.35, cloud(110, 130, 0.7, ["#9db4dc", "#5f7db4"]) + cloud(330, 190, 0.6, ["#9db4dc", "#5f7db4"], -1)),
        [[40, 200, 120], [360, 210, 130], [120, 230, 165], [285, 240, 150], [205, 210, 200]].map(([x, w, h]) => peak(x, 330, w, h, lg([[0, "#fff1dc"], [0.4, "#fbc7a8"], [1, "#b7a9cf"]]), lg([[0, "#a99cc8"], [1, "#6274a8"]]), "#46629a")).join("") + forest(338, 34, 26, 48, "#4c6a96") + forest(350, 30, 30, 54, "#33507a"),
        drift(356, 18) + tree(38, 372, 0.52, "blue") + tree(66, 366, 0.4, "blue") + church(196, 366, 0.78) + smoke(166, 296, 0.8) + house(92, 380, 0.82, "brick") + house(352, 378, 0.86, "cream", -1) + tree(300, 372, 0.36, "blue") + drift(392, 10) + house(150, 412, 0.92, "ochre") + tree(140, 414, 0.44) + tree(262, 408, 0.42) + glow(196, 398, 60, "#ffd98a", 0.5) + lamppost(276, 420, 0.5),
        drift(430, 16) + E(214, 456, 84, 13, lg([[0, "#b8d3ee"], [1, "#8fb2da"]])) + L("M160 454 h40 M190 461 h54 M236 452 h30", "#ffffff", 1.6, ' opacity=".8"') + tree(56, 474, 0.98) + tree(352, 470, 0.92) + tree(318, 478, 0.6) + L("M96 470 v-22 M112 472 v-22 M128 474 v-22 M144 476 v-22 M90 456 L150 463 M90 464 L150 471", "#7c5a44", 3.4) + L("M94 446 h5 M110 448 h5 M126 450 h5 M142 452 h5", "#fff", 3) + drift(482, 8) + dust(40, 10, 400, 390, 490, "#ffffff", 0.6, 1.6),
      ],
      front: [
        garland(sweep, { back: ["fir", "deep", "frost"], mid: ["white", "sage"], s: 0.68, spread: 26 }) + near(sweep, 4, 2, (x, y) => cone(x, y, 0.62, rnd(-60, 60))) + [[92, 88, -0.2], [408, 88, 0.2]].map(([x, y]) => L(`M${x} ${y} v26`, GOLD, 1.4)).join("") + L("M130 130 v30 M370 130 v30 M66 236 v26 M434 236 v26", GOLD, 1.4) + bauble(130, 184, 19) + bauble(370, 184, 19, ["#fff3c4", "#d8a946", "#8f6320"]) + bauble(66, 284, 15, ["#fff3c4", "#d8a946", "#8f6320"]) + bauble(434, 284, 15),
        near(sweep, 3, 1, (x, y, i) => berries(x + rnd(-8, 8), y + rnd(-8, 8), 6.4, i % 3 ? "red" : "white")) + bow(250, 58, 0.82) + star(80, 178, 15) + star(424, 172, 15) + flake(38, 384, 20) + flake(462, 400, 17) + flake(462, 346, 10, "#ffffff", false) + flake(32, 436, 11, "#ffffff", false),
        P("M14 640 C24 604 70 594 112 604 C142 596 170 612 186 636 C140 652 60 654 14 640 Z", SNOW) + plant("fir", 88, 616, 0.86, 200) + plant("frost", 92, 616, 0.8, 164) + plant("fir", 112, 616, 0.8, -18) + plant("white", 108, 612, 0.6, -50) + stormLantern(98, 628, 0.92) + cone(150, 624, 0.7, 70) + berries(56, 622, 7) + berries(138, 604, 6) +
          P("M322 640 C334 612 372 600 410 606 C446 598 480 612 488 640 C440 654 368 652 322 640 Z", SNOW) + plant("fir", 420, 620, 0.8, -14) + plant("frost", 380, 618, 0.72, 190) + gift(384, 630, 58, 50) + gift(430, 634, 42, 34, ["#2f6b50", "#1c4237"]) + gift(352, 636, 36, 28, ["#e6cfa8", "#b99566"], ["#c9343a", "#861a24"], false) + berries(476, 628, 6) + dust(16, 30, 600, 180, 645, "#ffffff", 1, 2),
      ],
    };
  },
  couronne: () => {
    const outer = arc(250, 318, 172, 172, -90, 270, 34), inner = arc(250, 318, 146, 146, -84, 276, 28);
    return {
      mat: "#7f2329",
      scene: [
        sky([0, "#0b1f24"], [0.6, "#1f4a4c"], [1, "#4d7f7c"]) + stars(90, 300) + forest(372, 30, 50, 120, "#1f4b4d") + forest(396, 24, 40, 84, "#143638"),
        glow(200, 250, 190, "#ffd98a", 0.5) + drift(404, 14) + tree(52, 430, 0.9) + tree(350, 432, 0.95) + tree(92, 440, 0.55) + tree(312, 444, 0.5) + dust(40, 20, 400, 380, 490, "#ffffff", 0.6, 1.8),
        tree(118, 372, 0.7) + tree(286, 372, 0.74) + stag(200, 262, 0.86) + P("M40 400 C110 352 160 366 200 362 C250 358 300 356 360 400 V505 H40 Z", SNOW) + dust(40, 90, 150, 310, 350, "#ffffff", 0.8, 2),
      ],
      front: [
        garland(outer, { back: ["fir", "deep", "frost", "fir"], mid: ["white", "gold"], s: 0.62, spread: 40 }) + garland(inner, { back: ["fir", "deep"], mid: ["sage", "white"], s: 0.54, spread: 30 }),
        near(outer, 5, 2, (x, y) => cone(x, y, 0.66, rnd(0, 180))) + near(inner, 3, 1, (x, y, i) => berries(x + rnd(-6, 6), y + rnd(-6, 6), 6, i % 3 === 2 ? "white" : "red")) + near(outer, 5, 4, (x, y, i) => bauble(x, y, 17, i % 2 ? ["#fff3c4", "#d8a946", "#8f6320"] : undefined)) + near(outer, 7, 3, (x, y) => star(x, y, 17)) + bow(250, 486, 1.18) + flake(64, 610, 22) + flake(436, 610, 22) + flake(104, 646, 12, "#ffffff", false) + flake(396, 646, 12, "#ffffff", false) + star(74, 74, 16) + star(426, 74, 16),
      ],
    };
  },
};
