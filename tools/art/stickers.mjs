// Draws the stickers, cuts them out with a white edge, writes public/art/stickers.
// node tools/art/stickers.mjs      BROWSER=<path> if Edge or Chrome is not found
import { mkdirSync } from "node:fs";
import * as K from "./kit.mjs";
import { block, bunny, sleepyMoon, teddy, train } from "./birth.mjs";
import { aerostat, balloon, macaron, stick } from "./birthday.mjs";
import { cat, koi, paperBoat } from "./everyday.mjs";
import { bat, hat, spider } from "./halloween.mjs";
import { envelope, rings } from "./love.mjs";
import { crane, flute, lantern, pagoda } from "./newyear.mjs";
import { run } from "./run.mjs";

const { C, E, GOLD, L, P, R, at, bauble, bloom, bow, butterfly, castle, daisy, dove, flake, fox, gift, goldHeart, heart, lg, n, polar, posy, pumpkin, ribbonText, rose, stag, star, svg, swan, times, tree } = K;

const firework = () => ["#d8453a", "#f2b84b", "#4f7fc4"].map((color, k) => times(14, (i) => {
  const [a, b] = polar(0, 0, 44 + k * 34, i * (360 / 14) + k * 13), [c, d] = polar(0, 0, 72 + k * 36, i * (360 / 14) + k * 13);
  return L(`M${n(a)} ${n(b)} L${n(c)} ${n(d)}`, color, 9) + C(c, d, 8, color);
})).join("") + star(0, 0, 40);
const clock = () => C(0, 0, 100, GOLD) + C(0, 0, 86, "#fffaf0") + times(12, (i) => { const [x, y] = polar(0, 0, 72, i * 30); return C(x, y, i % 3 ? 3.5 : 6.5, "#6f4527"); }) + L("M0 0 V-56 M0 0 L-19 -34", "#3a2a22", 7) + C(0, 0, 8, "#c8322f") + R(-12, -124, 24, 26, GOLD, 6);
const partyHat = () => P("M0 -120 L78 70 Q0 100 -78 70 Z", lg([[0, "#7d6bb0"], [1, "#4f4189"]])) + [[-10, -40, 9], [18, -10, 11], [-26, 20, 12], [30, 44, 10], [-2, 58, 9], [-52, 62, 8]].map(([x, y, r], i) => C(x, y, r, ["#f2b84b", "#ff9aa8", "#8fd6d2"][i % 3])).join("") + star(0, -122, 34);
const hongbao = () => R(-66, -96, 132, 192, lg([[0, "#e0402f"], [1, "#a81f22"]]), 10) + P("M-66 -86 Q-66 -96 -56 -96 H56 Q66 -96 66 -86 V-58 Q0 -8 -66 -58 Z", "#c62b28") + L("M-66 -58 Q0 -8 66 -58", GOLD, 4) + C(0, 22, 40, GOLD) + ribbonText(0, 40, 50, "\u798f", "#a81f22", ' font-weight="700"');
const cupcake = () => P("M-62 10 H62 L44 92 Q0 102 -44 92 Z", lg([[0, "#7fb8c9"], [1, "#4a8296"]])) + L("M-42 16 L-30 92 M-20 16 L-14 96 M0 16 V97 M20 16 L14 96 M42 16 L30 92", "#dff0f3", 4) + E(0, 6, 76, 26, "#e98a9c") + E(0, -18, 58, 24, "#f3a6b2") + E(0, -42, 38, 20, "#f9c3cb") + times(9, (i) => at(-52 + i * 13, (i % 3) * -18 + 6, 1, R(-6, -2, 12, 4, ["#4fa3a5", "#f2b84b", "#7d6bb0", "#ffffff"][i % 4], 2), i * 40)) + C(0, -68, 16, "#c8322f") + C(-5, -73, 5, "#ff9a8f");
const plum = () => L("M-92 78 C-40 52 -34 14 10 -6 C40 -20 60 -52 74 -92 M-20 24 C-28 -10 -50 -26 -58 -54", "#5a3a2e", 11) + bloom(-46, 40, 34, "plum") + bloom(22, -14, 38, "plum", 30) + bloom(-58, -56, 28, "plum", 12) + bloom(70, -78, 26, "plum", 50);

// theme by theme, as listed in src/data/looks.ts
const STICKERS = {
  cat: () => cat(0, 0, 2.6), boat: () => paperBoat(0, 0, 1.4), koi: () => koi(0, 0, 2.6, -14), butterfly: () => butterfly(0, 0, 3, undefined, 12), daisy: () => daisy(0, 0, 110, "white"),
  tree: () => tree(0, 0, 2.4), bauble: () => bauble(0, 0, 100), gift: () => gift(-90, 90, 180, 150), stag: () => stag(0, 0, 1.6), flake: () => flake(0, 0, 130, "#4f86bd"),
  flute: () => at(0, 0, 1, flute(0, 80, 1.6, 12)), firework, clock, star: () => star(0, 0, 130), hat: partyHat,
  lantern: () => lantern(0, 0, 1.7, -130), crane: () => crane(0, 0, 2), plum, hongbao, pagoda: () => pagoda(0, 0, 1.3),
  balloon: () => balloon(0, 0, 2.4, ["#ffb8ac", "#e4604e", "#96302a"], 120), aerostat: () => aerostat(0, 0, 1.2, ["#d8453a", "#fff1d6", "#f2b84b", "#fff1d6", "#4fa3a5"]), cupcake, macaron: () => macaron(0, 0, 5, ["#fbc7c8", "#e08a94"]), candle: () => stick(0, 0, ["#4fa3a5", "#dff2ee"]),
  heart: () => heart(0, 0, 3.6), envelope: () => envelope(0, 0, 0.9), rose: () => rose(0, 0, 110, "red"), swan: () => swan(0, 0, 2), goldheart: () => goldHeart(0, 0, 3.6),
  rings: () => rings(0, 0, 1.8), dove: () => dove(0, 0, 2), bow: () => bow(0, 0, 1.6, ["#e9a9b5", "#b9687c", "#ffe0e4"]), castle: () => castle(0, 0, 1.8), posy: () => posy(0, 0, 1.6, [["rose", 0, -4, 31, "white"], ["rose", 38, 12, 22, "pink"], ["rose", -38, 12, 22, "pink"], ["daisy", 26, -26, 13, "white"], ["bloom", -26, -24, 15, "cream"]]),
  teddy: () => teddy(0, 0, 1), bunny: () => bunny(0, 0, 1.8), moon: () => sleepyMoon(0, 0, 1), block: () => block(0, 0, 3.4, "A", ["#e4604e", "#a83a30", "#f58f7c"]), train: () => train(0, 0, 1.3),
  pumpkin: () => pumpkin(0, 0, 1.6, true), bat: () => bat(0, 0, 2.2), spider: () => spider(0, 0, 3.4, -130), witch: () => hat(0, 0, 2.2), fox: () => fox(0, 0, 1.7),
};

const jobs = Object.entries(STICKERS).map(([id, draw], i) => (K.reseed(500 + i * 37), { id, art: svg(1000, 1000, at(500, 500, 1.2, draw())) }));
const out = new URL("../../public/art/stickers/", import.meta.url);
mkdirSync(out, { recursive: true });

const page = `<script type="module">
const jobs = await (await fetch("/jobs")).json(), SIZE = 256, EDGE = 7;
const board = (w, h = w) => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
for (const { id, art } of jobs) try {
  const img = new Image(); img.src = URL.createObjectURL(new Blob([art], { type: "image/svg+xml" })); await img.decode();
  const big = board(1600); big.drawImage(img, 0, 0, 1600, 1600);
  const px = big.getImageData(0, 0, 1600, 1600).data; let [l, t, r, b] = [1600, 1600, 0, 0];
  for (let y = 0; y < 1600; y++) for (let x = 0; x < 1600; x++) if (px[(y * 1600 + x) * 4 + 3] > 120) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  if (l < 2 || t < 2 || r > 1597 || b > 1597) throw new Error("larger than its board");
  const k = (SIZE - EDGE * 2 - 2) / Math.max(r - l, b - t), w = (r - l) * k, h = (b - t) * k;
  const small = board(SIZE); small.imageSmoothingQuality = "high"; small.drawImage(big.canvas, l, t, r - l, b - t, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
  // outline: the solid part, in white, stamped all around
  const solid = small.getImageData(0, 0, SIZE, SIZE); for (let i = 0; i < solid.data.length; i += 4) { solid.data[i] = solid.data[i + 1] = solid.data[i + 2] = 255; solid.data[i + 3] = solid.data[i + 3] > 120 ? 255 : 0; }
  const mask = board(SIZE); mask.putImageData(solid, 0, 0);
  const g = board(SIZE); for (let q = 0; q < 48; q++) for (const d of [EDGE, EDGE / 2]) g.drawImage(mask.canvas, Math.cos(q * Math.PI / 24) * d, Math.sin(q * Math.PI / 24) * d);
  g.globalCompositeOperation = "source-atop"; g.drawImage(small.canvas, 0, 0);
  await fetch("/save/" + id + ".webp", { method: "POST", body: await g.canvas.convertToBlob({ type: "image/webp", quality: 0.86 }) });
} catch (e) { await fetch("/fail/" + id, { method: "POST", body: String(e) }); }
await fetch("/end", { method: "POST" });
</script>`;
run(page, jobs, new Set(jobs.map(({ id }) => `${id}.webp`)), out);
