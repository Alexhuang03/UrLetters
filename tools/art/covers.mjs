// Draws the covers, has them repainted by brush.js in a headless browser, writes public/art.
// node tools/art/covers.mjs [id ...]      BROWSER=<path> if Edge or Chrome is not found
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import * as K from "./kit.mjs";
import { birth, birthMore } from "./birth.mjs";
import { birthday, birthdayMore } from "./birthday.mjs";
import { christmas, christmasMore } from "./christmas.mjs";
import { everyday } from "./everyday.mjs";
import { halloween, halloweenMore } from "./halloween.mjs";
import { love, loveMore, wedding, weddingMore } from "./love.mjs";
import { lunar, lunarMore, newyear, newyearMore } from "./newyear.mjs";
import { run } from "./run.mjs";

const { L, svg } = K;
// new covers go at the end: the rank of a cover sets its random draws
const covers = {
  ...everyday, ...christmas, ...newyear, ...lunar, ...birthday, ...love, ...wedding, ...birth, ...halloween,
  ...christmasMore, ...newyearMore, ...lunarMore, ...birthdayMore, ...loveMore, ...weddingMore, ...birthMore, ...halloweenMore,
};
const STYLE = {
  fenetre: "ink", minuit: "ink", halloween: "ink",
  bouquet: "oil", couronne: "oil", roses: "oil", ourson: "oil", citrouille: "oil",
  collines: "impression", anniversaire: "impression", mariage: "impression", ballons: "impression", "nouvel-an": "impression",
  phare: "romantic", noel: "romantic", lanternes: "romantic",
  bateau: "watercolour", prunier: "watercolour", coeurs: "watercolour", naissance: "watercolour", colombes: "watercolour",
  cheminee: "oil", bonhomme: "watercolour", traineau: "ink", "feu-artifice": "romantic", masque: "oil", champagne: "watercolour", dragon: "ink", lion: "impression", carpes: "oil",
  surprise: "watercolour", manege: "romantic", invites: "ink", chats: "ink", velo: "impression", chocolats: "romantic", "piece-montee": "oil", voiture: "ink", "double-bonheur": "romantic",
  cigogne: "impression", elephant: "watercolour", berceau: "romantic", chaudron: "romantic", fantomes: "watercolour", "chat-noir": "impression",
};

// all the frame there is: one thin line around the window
const frame = svg(500, 700, L("M47 582 V257 A203 202 0 0 1 453 257 V582 Q453 596 439 596 H61 Q47 596 47 582 Z", "#b8934f", 1.4, ' opacity="0.75"'));
writeFileSync(new URL("../../src/frame.svg", import.meta.url), frame);

// the window in the frame, as cut by styles.css
const arch = "M55 582 V257 A195 194 0 0 1 445 257 V582 Q445 588 439 588 H61 Q55 588 55 582 Z";
const only = process.argv.slice(2);
const jobs = Object.entries(covers).flatMap(([id, draw], i) => {
  K.reseed(1000 + (i + 1) * 97);
  const { mat, scene, front } = draw();
  if (only.length && !only.includes(id)) return [];
  console.log(id, mat, "scene", scene.length, "front", front.length);
  return { id, mat, arch, style: STYLE[id], scenes: scene.length, layers: [...scene.map((body) => svg(400, 500, body)), ...front.map((body) => svg(500, 700, body))] };
});

const out = new URL("../../public/art/", import.meta.url);
mkdirSync(new URL("relief/", out), { recursive: true });
const known = new Set(jobs.flatMap(({ id, layers }) => [`${id}.webp`, ...layers.map((_, i) => `relief/${id}-${i + 1}.webp`)]));
const html = `<script type="module">
const { jobs, frame, hands } = await (await fetch("/jobs")).json();
const draw = async (text, w, h) => { const img = new Image(); img.src = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })); await img.decode(); const g = new OffscreenCanvas(w, h).getContext("2d"); g.drawImage(img, 0, 0, w, h); return g; };
const gilt = (await draw(frame, 1000, 1400)).canvas;
const work = async () => { const worker = new Worker("/brush.js"); for (let job; (job = jobs.shift()); ) { try {
  const layers = []; for (const [i, text] of job.layers.entries()) { const [w, h] = i < job.scenes ? [640, 800] : [750, 1050]; layers.push((await draw(text, w, h)).getImageData(0, 0, w, h)); }
  const done = new Promise((ok, no) => { worker.onmessage = (e) => ok(e.data.files); worker.onerror = (e) => no(new Error(e.message)); });
  worker.postMessage({ ...job, layers, frame: await createImageBitmap(gilt) });
  for (const [name, blob] of await done) await fetch("/save/" + name, { method: "POST", body: blob });
  } catch (e) { await fetch("/fail/" + job.id, { method: "POST", body: String(e) }); } } };
await Promise.all(Array.from({ length: hands }, work)); await fetch("/end", { method: "POST" });
</script>`;

run(html, { jobs, frame, hands: Math.max(1, Math.min(6, availableParallelism() - 2)) }, known, out);
