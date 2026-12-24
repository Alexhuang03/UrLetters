// Runs in a worker: repaints a drawing, layer by layer, in one of five techniques.
// Images are planes of floats, colours multiplied by alpha.

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(xi, yi, s), hash(xi + 1, yi, s), a), mix(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), a), b);
};
const fbm = (x, y, s, octaves = 3) => { let t = 0, k = 0.5, sum = 0; for (let i = 0; i < octaves; i++) { t += k * noise(x, y, s + i); sum += k; x *= 2.03; y *= 2.03; k *= 0.5; } return t / sum; };

const image = (w, h) => ({ w, h, p: [0, 1, 2, 3].map(() => new Float32Array(w * h)) });
const load = ({ width: w, height: h, data }) => { const im = image(w, h); for (let i = 0; i < w * h; i++) { const a = data[i * 4 + 3] / 255; im.p[3][i] = a; for (let c = 0; c < 3; c++) im.p[c][i] = (data[i * 4 + c] / 255) * a; } return im; };
const save = (im) => { const out = new ImageData(im.w, im.h); for (let i = 0; i < im.w * im.h; i++) { const a = clamp(im.p[3][i]); out.data[i * 4 + 3] = a * 255; for (let c = 0; c < 3; c++) out.data[i * 4 + c] = a > 0.002 ? clamp(im.p[c][i] / a) * 255 : 0; } return out; };

// three box blurs, close to a gaussian
const blur = (src, w, h, radius) => {
  let a = Float32Array.from(src), b = new Float32Array(w * h);
  const r = Math.max(1, Math.round(radius)), n = 2 * r + 1;
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) { const o = y * w; let t = a[o] * (r + 1); for (let i = 1; i <= r; i++) t += a[o + Math.min(i, w - 1)]; for (let x = 0; x < w; x++) { b[o + x] = t / n; t += a[o + Math.min(x + r + 1, w - 1)] - a[o + Math.max(x - r, 0)]; } }
    for (let x = 0; x < w; x++) { let t = b[x] * (r + 1); for (let i = 1; i <= r; i++) t += b[x + Math.min(i, h - 1) * w]; for (let y = 0; y < h; y++) { a[y * w + x] = t / n; t += b[Math.min(y + r + 1, h - 1) * w + x] - b[Math.max(y - r, 0) * w + x]; } }
  }
  return a;
};
const soften = (im, r) => ({ ...im, p: im.p.map((plane) => blur(plane, im.w, im.h, r)) });
const lift = (plane, w, h, x, y) => {
  x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001);
  const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, i = yi * w + xi;
  return (plane[i] * (1 - u) + plane[i + 1] * u) * (1 - v) + (plane[i + w] * (1 - u) + plane[i + w + 1] * u) * v;
};
// hand tremor: straight edges stop being straight
const wobble = (im, amount, size, s, dx = 0, dy = 0) => {
  const out = image(im.w, im.h);
  for (let y = 0, i = 0; y < im.h; y++) for (let x = 0; x < im.w; x++, i++) {
    const sx = x + dx + (fbm(x / size, y / size, s) - 0.5) * 2 * amount, sy = y + dy + (fbm(x / size, y / size, s + 50) - 0.5) * 2 * amount;
    for (let c = 0; c < 4; c++) out.p[c][i] = lift(im.p[c], im.w, im.h, sx, sy);
  }
  return out;
};
const light = (im) => { const l = new Float32Array(im.w * im.h); for (let i = 0; i < l.length; i++) l[i] = 0.3 * im.p[0][i] + 0.59 * im.p[1][i] + 0.11 * im.p[2][i]; return l; };
const tint = (im, fn) => { const [r, g, b, a] = im.p; for (let y = 0, i = 0; y < im.h; y++) for (let x = 0; x < im.w; x++, i++) { const k = a[i]; if (k < 0.003) continue; const [nr, ng, nb] = fn(r[i] / k, g[i] / k, b[i] / k, x / im.w, y / im.h); r[i] = clamp(nr) * k; g[i] = clamp(ng) * k; b[i] = clamp(nb) * k; } return im; };
const saturate = (r, g, b, k) => { const l = 0.3 * r + 0.59 * g + 0.11 * b; return [l + (r - l) * k, l + (g - l) * k, l + (b - l) * k]; };
const contrast = (v, k) => clamp(0.5 + (v - 0.5) * k + (v - 0.5) * (1 - Math.abs(v - 0.5) * 2) * (k - 1) * 0.6);

/* ── brush strokes: coarse first, then finer where the painting is still wrong ── */
function brushwork(ref, o) {
  const { w, h } = ref, cv = new OffscreenCanvas(w, h), g = cv.getContext("2d", { willReadFrequently: true });
  const hv = new OffscreenCanvas(w, h), hg = hv.getContext("2d", { willReadFrequently: true });
  for (const q of [g, hg]) { q.lineCap = "round"; q.lineJoin = "round"; }
  hg.fillStyle = "#777"; hg.fillRect(0, 0, w, h);
  g.putImageData(save(tint(soften(ref, 14), (r, gg, b) => [mix(r, o.ground[0], o.show), mix(gg, o.ground[1], o.show), mix(b, o.ground[2], o.show)])), 0, 0);
  o.passes.forEach(([R, limit, long, detail], pass) => {
    const b = soften(ref, Math.max(1, R * (detail ?? 0.5))), [pr, pg, pb, pa] = b.p, l = light(b);
    // direction: along the edges, or along the flow where nothing happens
    const xx = new Float32Array(w * h), xy = new Float32Array(w * h), yy = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = l[i + 1] - l[i - 1], gy = l[i + w] - l[i - w]; xx[i] = gx * gx; yy[i] = gy * gy; xy[i] = gx * gy; }
    const [jx, jm, jy] = [xx, xy, yy].map((plane) => blur(plane, w, h, R * 1.5 + 1));
    const angle = (x, y) => {
      const i = (clamp(y, 0, h - 1) | 0) * w + (clamp(x, 0, w - 1) | 0), f = o.flow(x / w, y / h) + (fbm(x / 90, y / 90, 7) - 0.5) * o.swirl;
      // doubled angles: opposite directions count as the same
      return 0.5 * Math.atan2(-2 * jm[i] + Math.sin(2 * f) * 3e-5, jy[i] - jx[i] + Math.cos(2 * f) * 3e-5);
    };
    const now = g.getImageData(0, 0, w, h).data, list = [], gap = Math.max(1.6, R * o.gap);
    for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) {
      const px = clamp(x + rnd() * gap, 0, w - 1), py = clamp(y + rnd() * gap, 0, h - 1), i = (py | 0) * w + (px | 0), a = pa[i];
      if (a < 0.03) continue;
      const c = [pr[i] / a, pg[i] / a, pb[i] / a];
      const off = now[i * 4 + 3] < 60 ? 1 : (Math.abs(now[i * 4] / 255 - c[0]) + Math.abs(now[i * 4 + 1] / 255 - c[1]) + Math.abs(now[i * 4 + 2] / 255 - c[2])) / 3;
      if (pass && off < limit) continue;
      list.push([px, py, c]);
    }
    for (let i = list.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
    for (const [px, py, c] of list) {
      const pts = [[px, py]];
      let x = px, y = py, a0 = angle(px, py) + (rnd() < 0.5 ? Math.PI : 0);
      const count = Math.max(1, Math.round(long * (0.6 + rnd() * 0.8)));
      for (let k = 0; k < count; k++) {
        let a = angle(x, y); if (Math.cos(a - a0) < 0) a += Math.PI;
        a0 = a; x += Math.cos(a) * R; y += Math.sin(a) * R;
        if (x < -R || y < -R || x > w + R || y > h + R) break;
        const i = (clamp(y, 0, h - 1) | 0) * w + (clamp(x, 0, w - 1) | 0), al = pa[i];
        if (al < 0.03 || (Math.abs(pr[i] / al - c[0]) + Math.abs(pg[i] / al - c[1]) + Math.abs(pb[i] / al - c[2])) / 3 > o.stray) break;
        pts.push([x, y]);
      }
      if (pts.length < 2) pts.push([px + Math.cos(a0) * R * 0.5, py + Math.sin(a0) * R * 0.5]);
      const [ex, ey] = pts[pts.length - 1], len = Math.hypot(ex - px, ey - py) || 1, nx = -(ey - py) / len, ny = (ex - px) / len;
      const bend = (rnd() - 0.5) * o.bend * R, l0 = (rnd() - 0.5) * o.shade, tone = c.map((v) => v + l0 + (rnd() - 0.5) * o.jitter), hairs = clamp(Math.round(R * o.hairs), 2, 9);
      for (let k = 0; k < hairs; k++) {
        if (rnd() < o.dry && hairs > 2) continue;
        const d = (((k + 0.5) / hairs) * 2 - 1) * R * 0.92, v = (rnd() - 0.5) * o.hair, from = rnd() * 0.25 * R, last = pts.length - 1;
        const width = ((2 * R) / hairs) * (0.9 + rnd() * 0.7);
        const path = (q) => { q.beginPath(); pts.forEach(([qx, qy], j) => { const t = j / last, s = Math.sin(t * Math.PI) * bend, e = j ? 0 : from; const X = qx + nx * (d * (1 - t * 0.25) + s) + (ey === py ? e : 0), Y = qy + ny * (d * (1 - t * 0.25) + s); j ? q.lineTo(X, Y) : q.moveTo(X, Y); }); q.lineWidth = width; q.stroke(); };
        g.strokeStyle = `rgba(${tone.map((t) => (clamp(t + v) * 255) | 0)},${o.opacity})`; path(g);
        // thickness of the paint, higher at the rim of the stroke
        const thick = ((clamp(0.35 + rnd() * 0.35 + Math.abs(d / R) * 0.3) * 255) | 0); hg.strokeStyle = `rgb(${thick},${thick},${thick})`; path(hg);
      }
    }
  });
  const out = load(g.getImageData(0, 0, w, h)), hd = hg.getImageData(0, 0, w, h).data, height = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) height[i] = hd[i * 4] / 255 + o.weave * (Math.sin(x * 1.9) * Math.sin(y * 1.9) + noise(x / 2, y / 2, 3) - 0.5);
  const soft = blur(height, w, h, 1), edge = wobble(ref, o.ragged, 5, 90).p[3];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const a = out.p[3][i]; if (a < 0.003) continue;
    const dx = soft[y * w + Math.min(x + 1, w - 1)] - soft[y * w + Math.max(x - 1, 0)], dy = soft[Math.min(y + 1, h - 1) * w + x] - soft[Math.max(y - 1, 0) * w + x];
    const s = -(dx + dy) * o.impasto, m = Math.min(1, edge[i] * 1.12), shine = Math.max(0, s - 0.12) * 0.7;
    for (let c = 0; c < 3; c++) out.p[c][i] = clamp((out.p[c][i] / a) * (1 + s) + shine) * m;
    out.p[3][i] = m;
  }
  return out;
}
const halo = (im, amount, r) => { const b = tint(soften(im, r), (x, y, z) => [x, y, z].map((v) => Math.max(0, v - 0.55) * amount)); for (let c = 0; c < 3; c++) for (let i = 0; i < im.w * im.h; i++) { const a = im.p[3][i]; if (a > 0.003) im.p[c][i] = (1 - (1 - clamp(im.p[c][i] / a)) * (1 - clamp(b.p[c][i]))) * a; } return im; };

/* ── water: pigment settles at the edges and in the grain of the paper ── */
// flat patches with clean borders: mean of the calmest of four neighbouring squares
const patches = (im, r) => {
  const { w, h } = im, l = light(im), W = w + 1, sums = [...im.p, l, l.map((v) => v * v)].map((plane) => { const s = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let t = 0; for (let x = 0; x < w; x++) { t += plane[y * w + x]; s[(y + 1) * W + x + 1] = s[y * W + x + 1] + t; } } return s; });
  const out = image(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    let best = Infinity, box;
    for (const [ox, oy] of [[-r, -r], [0, -r], [-r, 0], [0, 0]]) {
      const x1 = clamp(x + ox, 0, w - 1), y1 = clamp(y + oy, 0, h - 1), x2 = clamp(x + ox + r + 1, 1, w), y2 = clamp(y + oy + r + 1, 1, h), n = (x2 - x1) * (y2 - y1);
      const at = (s) => (s[y2 * W + x2] - s[y1 * W + x2] - s[y2 * W + x1] + s[y1 * W + x1]) / n, m = at(sums[4]), v = at(sums[5]) - m * m;
      if (v < best) { best = v; box = at; }
    }
    for (let c = 0; c < 4; c++) out.p[c][i] = box(sums[c]);
  }
  return out;
};
function water(ref, o) {
  const { w, h } = ref, base = patches(wobble(ref, o.tremble, 26, 11), o.patch), wet = soften(base, o.wet), out = image(w, h);
  const thin = new Float32Array(w * h), cover = blur(base.p[3], w, h, 3);
  for (let i = 0; i < w * h; i++) { const a = base.p[3][i]; thin[i] = a > 0.02 ? (0.3 * base.p[0][i] + 0.59 * base.p[1][i] + 0.11 * base.p[2][i]) / a : 1; }
  const wide = blur(thin, w, h, 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const a = base.p[3][i]; if (a < 0.01) continue;
    const run = step(0.48, 0.7, fbm(x / 120, y / 120, 21, 4)) * o.run, wa = wet.p[3][i];
    const grain = fbm(x / 2.6, y / 2.6, 31, 3), pool = fbm(x / 70, y / 70, 41, 4), back = fbm(x / 95 + 9, y / 95, 51, 5);
    // backruns: a thin dark rim where water pushed the pigment
    const rim = Math.exp(-(((back - 0.52) / 0.006) ** 2)) * 0.4 + step(0.52, 0.6, back) * -0.12;
    const edge = clamp((wide[i] - thin[i]) * 2.4) + (1 - clamp(cover[i])) * 0.7;
    const force = o.force * (0.72 + pool * 0.56 + rim + edge * o.edge) * (1 + (grain - 0.5) * o.grain) * (grain > 0.68 && pool > 0.56 ? 0.45 : 1);
    const lit = 0.97 + (noise(x / 1.7, y / 1.7, 61) - 0.5) * 0.06 + (grain - 0.5) * 0.06;
    for (let c = 0; c < 3; c++) {
      const v = mix(base.p[c][i] / a, wa > 0.02 ? wet.p[c][i] / wa : 1, run);
      out.p[c][i] = clamp(o.paper[c] * lit * Math.exp(Math.log(clamp(v, 0.035, 1)) * force)) * a;
    }
    out.p[3][i] = a;
  }
  return out;
}
// white rim of the paper left around a cut-out
const cutout = (im, r, paper) => { const wide = blur(im.p[3].map((a) => (a > 0.62 ? 1 : 0)), im.w, im.h, r); for (let y = 0, i = 0; y < im.h; y++) for (let x = 0; x < im.w; x++, i++) { const a = im.p[3][i], t = Math.max(a, step(0.1, 0.32, wide[i])), k = t - a; for (let c = 0; c < 3; c++) im.p[c][i] += paper[c] * k; im.p[3][i] = t; } return im; };

/* ── pen: contours drawn twice, then hatching, more of it in the shadows ── */
function pen(ref, o) {
  const { w, h } = ref, ink = new Float32Array(w * h);
  for (const [s, dx, dy, force] of [[71, 0, 0, 1], [83, 1.2, -0.8, 0.55]]) {
    const im = wobble(ref, 2.4, 34, s, dx, dy);
    for (let c = 0; c < 4; c++) {
      const near = blur(im.p[c], w, h, 1), far = blur(im.p[c], w, h, 2);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const d = c === 3 ? Math.abs(near[i] - far[i]) * 0.8 : far[i] - near[i]; const press = 0.35 + 0.9 * noise(x / 22, y / 22, s); ink[i] = Math.max(ink[i], step(0.007, 0.034, d) * clamp(press) * force); }
    }
  }
  const tone = blur(light(ref), w, h, 2), cover = ref.p[3];
  // night scenes: stretch the tones, else hatching covers everything
  const seen = tone.filter((_, i) => i % 97 === 0 && cover[i] > 0.9).sort(), low = seen[(seen.length * 0.04) | 0] ?? 0, high = Math.max(low + 0.2, seen[(seen.length * 0.93) | 0] ?? 1);
  const HATCH = [[0.62, 0.78, 5.4], [0.44, -0.72, 5], [0.28, 0.12, 4.6], [0.15, 1.5, 4.2]];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const a = cover[i]; if (a < 0.3) continue;
    const l = mix(tone[i] / a, clamp((tone[i] / a - low) / (high - low)), 0.75), bx = (fbm(x / 60, y / 60, 101) - 0.5) * 9, region = (noise(x / 130, y / 130, 111) - 0.5) * 0.5;
    for (const [limit, turn, gap] of HATCH) {
      const dark = step(limit + 0.05, limit - 0.08, l + (noise(x / 14, y / 14, 121) - 0.5) * 0.1); if (dark <= 0) continue;
      const cs = Math.cos(turn + region), sn = Math.sin(turn + region), u = x * cs + y * sn + bx, v = -x * sn + y * cs, line = Math.floor(u / gap);
      const d = Math.abs(u / gap - line - 0.5) * gap, press = noise(v / 26 + line * 7.3, line, 131), wide = 0.5 + dark * 0.35;
      ink[i] = Math.max(ink[i], (1 - step(wide - 0.35, wide + 0.45, d)) * step(0.2, 0.42, press) * (0.5 + dark * 0.35));
    }
  }
  const wash = water(tint(wobble(ref, 0, 30, 1, 2.5, 2), o.wash), o.water);
  for (let i = 0; i < w * h; i++) { const k = ink[i] * o.black, a = Math.max(wash.p[3][i], ink[i] * (cover[i] > 0.05 ? 1 : 0)); for (let c = 0; c < 3; c++) wash.p[c][i] = wash.p[c][i] * (1 - k) + o.ink[c] * k * a; wash.p[3][i] = a; }
  return wash;
}

/* ── the five techniques ── */
const PAPER = [0.985, 0.972, 0.94];
const warm = (b, k) => b * mix(k, 1, step(0.45, 0.95, b)); // yellowed varnish, spares the lights
const sunk = (r, g, b) => (g > r && g > b ? [r * 1.12 + 0.02, g * 0.9, b * 0.72] : [r, g, b]); // garden green to olive
const STYLES = {
  // urban sketch: pen, hatching, light washes that miss the lines
  ink: (im, front) => { const out = pen(im, { black: 0.93, ink: [0.11, 0.09, 0.12], wash: (r, g, b) => { const l = 0.3 * r + 0.59 * g + 0.11 * b, up = Math.pow(clamp(l), 0.55) / Math.max(l, 0.05); return saturate(r * up, g * up, b * up, 0.95); }, water: { tremble: 5, patch: 3, wet: 9, run: 0.5, force: 0.62, edge: 0.7, grain: 0.7, paper: PAPER } }); return front ? cutout(out, 2, PAPER) : out; },
  // wildlife in oil: dark ground, thick paint, varnish
  oil: (im) => brushwork(tint(wobble(im, 2, 30, 5), (r, g, b, x, y) => { [r, g, b] = saturate(...sunk(r, g, b), 0.84); const v = 1 - 0.36 * Math.hypot((x - 0.5) * 1.1, y - 0.48); return [contrast(r, 1.2) * v * 1.02, contrast(g, 1.2) * v * 0.95, warm(contrast(b, 1.18) * v, 0.76)]; }), { ground: [0.24, 0.14, 0.08], show: 0.35, passes: [[13, 0, 5], [7, 0.05, 5], [3.4, 0.045, 5], [1.8, 0.05, 4, 0.3]], gap: 0.95, stray: 0.09, bend: 0.8, shade: 0.09, jitter: 0.05, hair: 0.09, hairs: 1.3, dry: 0.06, opacity: 0.93, flow: (x, y) => 0.5 + y, swirl: 2.6, impasto: 0.85, weave: 0.06, ragged: 1.6 }),
  // loose touches side by side, warm ground left visible
  impression: (im, front) => brushwork(tint(wobble(im, 4, 40, 5), (r, g, b) => saturate(contrast(r, 1.08), contrast(g, 1.08) * 0.99, contrast(b, 1.06), 1.3)), { ground: [0.86, 0.6, 0.42], show: 0.45, passes: front ? [[8, 0, 2.6], [4.6, 0.05, 3], [2.6, 0.075, 3, 0.4]] : [[14, 0, 2.6], [8.5, 0.05, 2.8], [4.8, 0.075, 3], [2.6, 0.095, 3, 0.4]], gap: 1.12, stray: 0.16, bend: 1.7, shade: 0.12, jitter: 0.13, hair: 0.13, hairs: 1.1, dry: 0.24, opacity: 0.94, flow: (x, y) => 0.15 + Math.sin(x * 4) * 0.5 + y * 0.6, swirl: 2.4, impasto: 0.6, weave: 0.06, ragged: 3 }),
  // luminous landscape: smooth touch, golden haze, dark foreground
  romantic: (im) => halo(brushwork(tint(wobble(im, 2, 30, 5), (r, g, b, x, y) => { [r, g, b] = saturate(...sunk(r, g, b), 0.92); const sun = Math.exp(-(((x - 0.5) / 0.6) ** 2) - ((y - 0.42) / 0.3) ** 2), v = 1 - 0.34 * step(0.55, 1.05, y) - 0.16 * step(0.35, 0, y); return [contrast(r, 1.12) * v * (1 + sun * 0.1) + sun * 0.03, contrast(g, 1.12) * v * (0.97 + sun * 0.05) + sun * 0.02, warm(contrast(b, 1.1) * v, 0.9 - sun * 0.05)]; }), { ground: [0.42, 0.25, 0.14], show: 0.2, passes: [[10, 0, 6], [5, 0.028, 6], [2.6, 0.032, 5], [1.5, 0.045, 4, 0.3]], gap: 0.9, stray: 0.06, bend: 0.5, shade: 0.035, jitter: 0.025, hair: 0.045, hairs: 1.2, dry: 0.02, opacity: 0.9, flow: () => 0.05, swirl: 1.6, impasto: 0.7, weave: 0.07, ragged: 1.2 }), 0.85, 22),
  // wet on wet: washes that run into each other on rough paper
  watercolour: (im, front) => { const out = water(tint(im, (r, g, b) => saturate(r, g, b, 1.12)), { tremble: front ? 3.5 : 6, patch: front ? 3 : 5, wet: front ? 6 : 16, run: front ? 0.45 : 0.85, force: 0.92, edge: 1.15, grain: 0.75, paper: PAPER }); return front ? cutout(out, 2, PAPER) : out; },
};

onmessage = async ({ data: { id, style, mat, arch, layers, frame, scenes } }) => {
  const painted = [], files = [];
  layers.forEach((layer, i) => { seed = 1234 + i * 77; const c = new OffscreenCanvas(layer.width, layer.height); c.getContext("2d").putImageData(save(STYLES[style](load(layer), i >= scenes)), 0, 0); painted.push(c); });
  for (const [i, c] of painted.entries()) files.push([`relief/${id}-${i + 1}.webp`, await c.convertToBlob({ type: "image/webp", quality: i < scenes ? 0.78 : 0.8 })]);
  // flat picture: thumbnails, gallery, and fallback when a layer is missing
  const flat = new OffscreenCanvas(750, 1050), g = flat.getContext("2d");
  g.scale(1.5, 1.5); g.imageSmoothingQuality = "high";
  g.fillStyle = mat; g.fillRect(0, 0, 500, 700); g.drawImage(frame, 0, 0, 500, 700);
  g.save(); g.clip(new Path2D(arch)); painted.slice(0, scenes).forEach((c, i) => { if (i) { g.shadowColor = "rgb(20 12 4 / .35)"; g.shadowBlur = 8; } g.drawImage(c, 19, 37, 461.6, 577); }); g.restore();
  g.strokeStyle = "rgb(255 255 255 / .7)"; g.lineWidth = 3; g.stroke(new Path2D(arch));
  g.shadowColor = "rgb(40 22 8 / .4)"; g.shadowBlur = 7; g.shadowOffsetY = 6;
  painted.slice(scenes).forEach((c) => g.drawImage(c, 0, 0, 500, 700));
  files.push([`${id}.webp`, await flat.convertToBlob({ type: "image/webp", quality: 0.82 })]);
  postMessage({ id, files });
};
