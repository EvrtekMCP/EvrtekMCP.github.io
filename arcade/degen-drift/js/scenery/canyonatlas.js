// DEGEN DRIFT: what grows in the canyon, painted (ruling 54: "the variety that a true world would have in it").
// One canvas atlas, made at load: saguaros of five ages (a young spear, one arm, the classic two, an old giant of many
// arms, a scarred veteran with a drooping arm and woodpecker holes), ocotillo, a Joshua tree, dead mesquite, palo
// verde, two chollas, a soaptree yucca in flower, a century plant, prickly pear, sagebrush, creosote, tumbleweed,
// barrel cactus, bunch grasses, brittlebush, rabbitbrush, hedgehog cactus, snakeweed, dry stalks, a cow's skull and a
// coyote. Painted neutral (its own colours under an even sky, darker underneath and in the heart): the warm and cool
// rims and the baked light come from the world (alpineart.js foliageMaterial draws the cards: alpha-to-coverage
// edges, wind in the vertex shader). Cells: [x, y, w, h] in 1024ths.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { cardGeometry, rng } from './alpineart.js?v=1.2.8';

export const CELL = {
  sagA: [0, 0, 128, 384], sagB: [128, 0, 128, 384], sagC: [256, 0, 128, 384], sagD: [384, 0, 128, 384], sagE: [512, 0, 128, 384], ocotillo: [640, 0, 192, 384], joshua: [832, 0, 192, 384],
  mesquite: [0, 384, 256, 256], paloverde: [256, 384, 256, 256], cholla: [512, 384, 128, 256], chollaB: [640, 384, 128, 256], yucca: [768, 384, 128, 256], agave: [896, 384, 128, 256],
  pear: [0, 640, 256, 128], sage: [256, 640, 128, 128], creosote: [384, 640, 128, 128], tumble: [512, 640, 128, 128], barrel: [640, 640, 128, 128], grass: [768, 640, 128, 128], brittle: [896, 640, 128, 128],
  deadbush: [0, 768, 128, 128], rabbit: [128, 768, 128, 128], bunch: [256, 768, 128, 128], skull: [384, 768, 128, 128], rosette: [512, 768, 128, 128], hedgehog: [640, 768, 128, 128], snakeweed: [768, 768, 128, 128], stalks: [896, 768, 128, 128],
  coyote: [0, 896, 256, 128], pearB: [256, 896, 256, 128], sageB: [512, 896, 256, 128],
};
const jit = (R, a) => (R() - 0.5) * 2 * a;
function strokes(g, col, w, segs) { if (!segs.length) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < segs.length; i += 4) { g.moveTo(segs[i], segs[i + 1]); g.lineTo(segs[i + 2], segs[i + 3]); } g.stroke(); }
function dots(g, col, pts, r) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < pts.length; i += 2) { g.moveTo(pts[i] + r, pts[i + 1]); g.arc(pts[i], pts[i + 1], r, 0, 6.3); } g.fill(); }
// a branching plant: segments by depth from (x, y) at angle a (0 = up); out[d] collects [x0, y0, x1, y1], tips the ends
function twigs(R, x, y, a, len, d, o, out, tips) {
  const x1 = x + Math.sin(a) * len, y1 = y - Math.cos(a) * len; (out[d] ||= []).push(x, y, x1, y1);
  if (d >= o.depth) { tips.push(x1, y1); return; }
  const n = o.fork + (R() < 0.4 ? 1 : 0); for (let k = 0; k < n; k++) twigs(R, x1, y1, a + jit(R, o.spread) + (o.up ? -a * o.up : 0), len * (o.shrink + R() * 0.2), d + 1, o, out, tips);
}
const GRN = ['#16291a', '#2c4a2c', '#46683c', '#62864e'];
// one stem of a saguaro along a path [[x, y]...] (from its root to its tip): a body shaded round, ribs, spines
function stem(g, P, w, R, sc) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const draw = (col, lw, off) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); P.forEach(([x, y], k) => (k ? g.lineTo(x + off, y) : g.moveTo(x + off, y))); g.stroke(); };
  draw(GRN[0], w, 0); draw(GRN[1], w * 0.8, 0); draw(GRN[2], w * 0.5, -w * 0.02); draw(GRN[3], w * 0.14, -w * 0.12);
  for (const o of [-0.34, -0.2, 0.08, 0.24, 0.37]) draw('rgba(14,26,18,0.55)', Math.max(0.7, w * 0.035), o * w); // the grooves between the ribs
  const sp = []; for (let k = 1; k < P.length; k++) { const [x0, y0] = P[k - 1], [x1, y1] = P[k], L = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t < L; t += 3.2 * sc) for (const o of [-0.27, -0.06, 0.16, 0.31]) if (R() < 0.6) sp.push(x0 + (x1 - x0) * t / L + o * w, y0 + (y1 - y0) * t / L); }
  dots(g, 'rgba(206,204,160,0.5)', sp, 0.55 * sc);
}
// a saguaro: h (share of the cell's height), arms [[side, where it leaves the trunk 0..1, reach (cell widths), how high its tip 0..1, droop?]]
function saguaro(g, X, Y, W, H, R, { h = 0.95, arms = [], old = 0, lean = 0 } = {}) {
  const sc = W / 128, cx = X + W / 2, y1 = Y + H - 1, y0 = y1 - H * h + 9 * sc, tw = 25 * sc * (0.86 + 0.2 * old), at = (t) => [cx + lean * sc * t * t * 14, y1 + (y0 - y1) * t];
  const armP = ([side, t0, reach, t1, droop]) => { const [ax, ay] = at(t0), ex = ax + side * reach * W, P = [[ax, ay]]; for (let k = 1; k <= 5; k++) { const q = k / 5; P.push([ax + (ex - ax) * Math.sin(q * 1.5708), ay + 5 * sc * q - (1 - Math.cos(q * 1.5708)) * 14 * sc]); } const ty = droop ? ay + 26 * sc : y1 + (y0 - y1) * t1; for (let k = 1; k <= 4; k++) P.push([ex + jit(R, 1.2 * sc), P[5][1] + (ty - P[5][1]) * k / 4]); return P; };
  for (const a of arms.filter((_, k) => k % 2)) stem(g, armP(a), tw * 0.72, R, sc);
  const T = []; for (let k = 0; k <= 12; k++) T.push(at(k / 12)); stem(g, T, tw, R, sc);
  for (const a of arms.filter((_, k) => k % 2 === 0)) stem(g, armP(a), tw * 0.76, R, sc);
  { const gr = g.createLinearGradient(0, y1 - 46 * sc, 0, y1); gr.addColorStop(0, 'rgba(84,62,40,0)'); gr.addColorStop(1, 'rgba(84,62,40,0.85)'); g.fillStyle = gr; g.fillRect(cx - tw * 0.52, y1 - 46 * sc, tw * 1.04, 46 * sc); } // the scarred, woody foot
  if (old) { g.fillStyle = '#0c120c'; for (let k = 0; k < 3; k++) { const [x, y] = at(0.45 + k * 0.16); g.beginPath(); g.ellipse(x + jit(R, 4 * sc), y, 2.6 * sc, 3.6 * sc, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(96,74,48,0.6)'; for (let k = 0; k < 5; k++) { const [x, y] = at(0.1 + R() * 0.7); g.beginPath(); g.ellipse(x + jit(R, 6 * sc), y, 3 * sc, 9 * sc, 0, 0, 7); g.fill(); } }
}
// pads of a prickly pear from a root, each bearing more
function pads(g, R, x, y, r, a, d, sc) {
  const px = x + Math.sin(a) * r * 1.5, py = y - Math.cos(a) * r * 1.5;
  for (const [col, k] of [[GRN[0], 1], [GRN[1], 0.86], [GRN[2], 0.52]]) { g.fillStyle = col; g.beginPath(); g.ellipse(px - (1 - k) * r * 0.2, py - (1 - k) * r * 0.2, r * k, r * 1.28 * k, a, 0, 7); g.fill(); }
  const sp = []; for (let k = 0; k < 9; k++) sp.push(px + jit(R, r * 0.7), py + jit(R, r)); dots(g, 'rgba(214,208,170,0.6)', sp, 0.7 * sc);
  if (d === 0 && R() < 0.5) dots(g, '#9a3048', [px + Math.sin(a) * r * 1.2, py - Math.cos(a) * r * 1.3], 2.3 * sc);
  if (d > 0) for (let k = 0, n = 1 + (R() < 0.6 ? 1 : 0); k < n; k++) pads(g, R, px, py, r * (0.72 + R() * 0.2), a + jit(R, 0.9), d - 1, sc);
}
function pear(g, X, Y, W, H, R) { const sc = W / 256; for (let k = 0; k < 7; k++) pads(g, R, X + W * (0.16 + 0.68 * k / 6) + jit(R, 6 * sc), Y + H - 2 + 5 * sc, (10 + R() * 5) * sc, jit(R, 0.5), 2, sc); }
// a ball or mound of fine twigs and leaves: cols from the heart out
function mound(g, X, Y, W, H, R, cols, { n = 240, len = 9, heart = null, top = 0.9, wide = 0.42, flowers = null, stems = '#3a3024' } = {}) {
  const sc = W / 128, cx = X + W / 2, y1 = Y + H - 1, S = cols.map(() => []), st = [], fl = [];
  g.fillStyle = heart || cols[0]; g.globalAlpha = heart ? 1 : 0.8; g.beginPath(); g.ellipse(cx, y1 - H * top * 0.42, W * wide * 0.8, H * top * 0.4, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  for (let k = 0; k < 14; k++) { const a = jit(R, 1.2); st.push(cx + jit(R, 4 * sc), y1, cx + Math.sin(a) * W * wide * 0.9, y1 - Math.cos(a) * H * top * 0.8 * (0.5 + R() * 0.5)); }
  g.lineCap = 'round'; strokes(g, stems, 1.3 * sc, st);
  for (let k = 0; k < n; k++) { const a = jit(R, 1.45), d = Math.sqrt(R()), x = cx + Math.sin(a) * W * wide * d, y = y1 - Math.cos(a) * H * top * 0.86 * d - 3 * sc, b = a + jit(R, 1.2), c = Math.min(cols.length - 1, Math.floor((0.25 + 0.75 * d) * cols.length * (0.6 + R() * 0.5))); S[c].push(x, y, x + Math.sin(b) * len * sc, y - Math.cos(b) * len * sc); if (flowers && d > 0.55 && R() < flowers.share) fl.push(x + Math.sin(b) * len * sc, y - Math.cos(b) * len * sc); }
  cols.forEach((c, i) => strokes(g, c, 1.6 * sc, S[i])); if (flowers) dots(g, flowers.col, fl, flowers.r * sc);
}
function blades(g, X, Y, W, H, R, n, cols, { len = [0.5, 0.95], lean = 0.5, w = 1.6, spread = 0.36, heads = null } = {}) {
  const cx = X + W / 2, y1 = Y + H - 1, sc = W / 128, S = cols.map(() => []), hd = [];
  for (let k = 0; k < n; k++) { const x0 = cx + jit(R, W * spread * 0.4), L = H * (len[0] + R() * (len[1] - len[0])), dx = jit(R, lean) * L, c = Math.floor(R() * cols.length); let px = x0, py = y1; for (let q = 1; q <= 5; q++) { const t = q / 5, x = x0 + dx * t * t, y = y1 - L * t * (1.15 - 0.15 * t); S[c].push(px, py, x, y); px = x; py = y; } if (heads && R() < heads.share) hd.push(px, py); }
  g.lineCap = 'round'; cols.forEach((c, i) => strokes(g, c, w * sc, S[i])); if (heads) dots(g, heads.col, hd, heads.r * sc);
}
// a rosette of stiff leaves from a point (yucca, agave, sotol): n leaves of length L fanned through `fan` radians
function rosette(g, R, x, y, L, n, cols, w, fan = 2.7) { g.lineCap = 'round'; const S = cols.map(() => []); for (let k = 0; k < n; k++) { const a = -fan / 2 + fan * (k + R() * 0.8) / n, l = L * (0.65 + R() * 0.4); S[k % cols.length].push(x, y, x + Math.sin(a) * l, y - Math.cos(a) * l * 0.92); } cols.forEach((c, i) => strokes(g, c, w, S[i])); }

// the atlas itself; size 2048 on the high tier, 1024 on medium. Returns { tex, size, canvas }
export function atlas(ctx, size = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), k = size / 1024, R = rng(2077);
  let open = false; const cell = (n) => { if (open) g.restore(); g.save(); open = true; const c = CELL[n].map((v) => v * k); g.beginPath(); g.rect(c[0], c[1], c[2], c[3]); g.clip(); return c; }; // (each cell clipped to itself: nothing bleeds into a neighbour)
  saguaro(g, ...cell('sagA'), R, { h: 0.62 });
  saguaro(g, ...cell('sagB'), R, { h: 0.86, arms: [[1, 0.42, 0.3, 0.74]], lean: 0.3 });
  saguaro(g, ...cell('sagC'), R, { h: 0.96, arms: [[-1, 0.36, 0.3, 0.72], [1, 0.5, 0.27, 0.86]] });
  saguaro(g, ...cell('sagD'), R, { h: 0.98, old: 1, arms: [[-1, 0.3, 0.33, 0.66], [1, 0.34, 0.2, 0.8], [1, 0.52, 0.34, 0.9], [-1, 0.56, 0.2, 0.84], [-1, 0.72, 0.3, 0.95]] });
  saguaro(g, ...cell('sagE'), R, { h: 0.9, old: 1, lean: -0.4, arms: [[1, 0.4, 0.3, 0.7], [-1, 0.5, 0.32, 0, 1], [1, 0.66, 0.2, 0.84]] });
  { const [X, Y, W, H] = cell('ocotillo'), sc = W / 192, cx = X + W / 2, y1 = Y + H - 1, st = [], lf = [], tip = []; // ocotillo: whips from one root, leaves along them, a red flame at each tip
    for (let w = 0; w < 13; w++) { const a = jit(R, 0.19), L = H * (0.56 + R() * 0.36), bend = jit(R, 0.08); let px = cx + jit(R, 5 * sc), py = y1; for (let q = 1; q <= 10; q++) { const t = q / 10, aa = a + bend * t * t, x = px + Math.sin(aa) * L / 10, y = py - Math.cos(aa) * L / 10; st.push(px, py, x, y); for (let m = 0; m < 2; m++) { const s = m ? 1 : -1; lf.push(x, y, x + s * 3.4 * sc, y - 1.6 * sc); } px = x; py = y; } tip.push(px, py); }
    g.lineCap = 'round'; strokes(g, '#3c3a2c', 3 * sc, st); strokes(g, '#6c6e50', 1.6 * sc, st); strokes(g, '#4e6a38', 1.5 * sc, lf);
    for (let i = 0; i < tip.length; i += 2) { g.fillStyle = '#b8402e'; g.beginPath(); g.ellipse(tip[i], tip[i + 1] - 4 * sc, 2.6 * sc, 7.5 * sc, jit(R, 0.3), 0, 7); g.fill(); } }
  { const [X, Y, W, H] = cell('joshua'), sc = W / 192, out = [], tips = []; twigs(R, X + W / 2, Y + H - 1, jit(R, 0.06), H * 0.3, 0, { depth: 3, fork: 2, spread: 0.5, shrink: 0.5, up: 0.45 }, out, tips); // a Joshua tree: shaggy forking limbs, a ball of spikes at each end
    g.lineCap = 'round'; out.forEach((s, d) => { strokes(g, '#2c221a', (15 - d * 3) * sc, s); strokes(g, '#5a4a36', (10 - d * 2.4) * sc, s); strokes(g, '#7a6a4c', (3 - d * 0.5) * sc, s.map((v, i) => v - (i % 2 ? 0 : 2.5 * sc))); });
    for (let i = 0; i < tips.length; i += 2) { g.fillStyle = '#18261a'; g.beginPath(); g.arc(tips[i], tips[i + 1], 11 * sc, 0, 7); g.fill(); rosette(g, R, tips[i], tips[i + 1] + 3 * sc, 21 * sc, 26, ['#2c4a30', '#4a6a40', '#6e8a54'], 1.8 * sc, 5.6); } }
  { const [X, Y, W, H] = cell('mesquite'), sc = W / 256, out = [], tips = []; twigs(R, X + W * 0.5, Y + H - 1, -0.1, H * 0.2, 0, { depth: 5, fork: 2, spread: 0.7, shrink: 0.6, up: 0.3 }, out, tips); twigs(R, X + W * 0.53, Y + H - 1, 0.5, H * 0.17, 1, { depth: 5, fork: 2, spread: 0.7, shrink: 0.6, up: 0.3 }, out, tips); // dead mesquite: a twisted trunk, bare
    g.lineCap = 'round'; out.forEach((s, d) => { strokes(g, '#221a18', Math.max(1, 12 - d * 2.4) * sc, s); strokes(g, '#5c5048', Math.max(0.7, 7 - d * 1.5) * sc, s); }); }
  { const [X, Y, W, H] = cell('paloverde'), sc = W / 256, out = [], tips = [], lf = []; twigs(R, X + W / 2, Y + H - 1, jit(R, 0.1), H * 0.22, 0, { depth: 5, fork: 2, spread: 0.8, shrink: 0.68, up: 0.05 }, out, tips); // palo verde: green bark, a haze of fine twigs
    g.lineCap = 'round'; out.forEach((s, d) => { strokes(g, '#243420', Math.max(1, 9 - d * 1.7) * sc, s); strokes(g, '#5e7a3a', Math.max(0.7, 5.4 - d * 1.1) * sc, s); });
    for (let i = 0; i < tips.length; i += 2) for (let m = 0; m < 16; m++) { const a = jit(R, 3.1), l = (5 + R() * 14) * sc, x = tips[i] + jit(R, 12 * sc), y = tips[i + 1] + jit(R, 12 * sc); lf.push(x, y, x + Math.sin(a) * l, y - Math.cos(a) * l * 0.6); }
    strokes(g, '#56702e', 1.3 * sc, lf.filter((_, i) => (i >> 2) % 2 === 0)); strokes(g, '#8a9a44', 1.2 * sc, lf.filter((_, i) => (i >> 2) % 2 === 1)); }
  for (const [name, sd] of [['cholla', 0.6], ['chollaB', 0.8]]) { const [X, Y, W, H] = cell(name), sc = W / 128, out = [], tips = []; twigs(R, X + W / 2, Y + H - 1, 0, H * 0.24, 0, { depth: 3, fork: 2, spread: sd, shrink: 0.56, up: 0.35 }, out, tips); // cholla: a dark trunk, jointed arms in a pale fur of spines
    g.lineCap = 'round'; strokes(g, '#2a2018', 8 * sc, out[0]); out.forEach((s, d) => { if (!d) return; strokes(g, 'rgba(226,214,160,0.4)', (13 - d * 2) * sc, s); strokes(g, '#5a6a3c', (8 - d * 1.5) * sc, s); strokes(g, '#a8a868', (3.4 - d * 0.6) * sc, s); });
    const fz = []; out.forEach((s, d) => { if (d) for (let i = 0; i < s.length; i += 4) for (let m = 0; m < 9; m++) { const t = R(), a = R() * 6.3; const x = s[i] + (s[i + 2] - s[i]) * t, y = s[i + 1] + (s[i + 3] - s[i + 1]) * t; fz.push(x, y, x + Math.cos(a) * 5 * sc, y + Math.sin(a) * 5 * sc); } }); strokes(g, 'rgba(236,226,176,0.55)', 0.8 * sc, fz); }
  { const [X, Y, W, H] = cell('yucca'), sc = W / 128, cx = X + W / 2, y1 = Y + H - 1, yt = y1 - H * 0.5; g.lineCap = 'round'; // a soaptree yucca: a trunk in a skirt of dead leaves, a head of blades, a tall stalk in flower
    strokes(g, '#2e241c', 9 * sc, [cx, y1, cx + 3 * sc, yt]); rosette(g, R, cx + 2 * sc, yt + 40 * sc, 30 * sc, 30, ['#6a5a40', '#8a7650'], 1.5 * sc, 5.0);
    strokes(g, '#7a7450', 2 * sc, [cx + 3 * sc, yt, cx + 6 * sc, Y + 10 * sc]); const fl = []; for (let m = 0; m < 46; m++) fl.push(cx + 6 * sc + jit(R, 7 * sc), Y + 10 * sc + R() * H * 0.2); dots(g, '#d8d2b4', fl, 2 * sc);
    rosette(g, R, cx + 3 * sc, yt + 6 * sc, 46 * sc, 60, ['#2c4a34', '#4c6c48', '#76926a'], 1.5 * sc, 4.6); }
  { const [X, Y, W, H] = cell('agave'), sc = W / 128, cx = X + W / 2, y1 = Y + H - 1, br = []; g.lineCap = 'round'; // a century plant: a rosette of thick blue blades, its one great stalk
    strokes(g, '#6e7450', 3 * sc, [cx, y1 - 20 * sc, cx + 2 * sc, Y + 8 * sc]); for (let m = 0; m < 9; m++) { const y = Y + 12 * sc + m * H * 0.045, s = m % 2 ? 1 : -1, l = (22 - m * 1.4) * sc; br.push(cx + 2 * sc, y, cx + s * l, y - 5 * sc); } strokes(g, '#6e7450', 1.6 * sc, br); const fl = []; for (let i = 0; i < br.length; i += 4) for (let m = 0; m < 5; m++) fl.push(br[i + 2] + jit(R, 4 * sc), br[i + 3] - R() * 4 * sc); dots(g, '#c8b860', fl, 2.4 * sc);
    rosette(g, R, cx, y1 + 2 * sc, 50 * sc, 17, ['#1e3836', '#34585a', '#5a8482'], 6.5 * sc, 3.0); rosette(g, R, cx, y1 + 2 * sc, 40 * sc, 9, ['#7aa29c'], 2 * sc, 2.6); }
  pear(g, ...cell('pear'), R); pear(g, ...cell('pearB'), R);
  mound(g, ...cell('sage'), R, ['#36423a', '#56665a', '#80907e', '#a0ac98'], { n: 300, len: 8 });
  mound(g, ...cell('creosote'), R, ['#2c3a20', '#465a2c', '#62783a'], { n: 190, len: 6, heart: 'rgba(0,0,0,0)', top: 0.98, wide: 0.46, flowers: { share: 0.12, col: '#b4a03c', r: 1.5 } });
  { const [X, Y, W, H] = cell('tumble'), sc = W / 128, cx = X + W / 2, cy = Y + H / 2, r = W * 0.44, S = [[], []]; for (let m = 0; m < 230; m++) { const a = R() * 6.3, b = a + 1.2 + R() * 2.4, d = 0.55 + R() * 0.45; S[m % 2].push(cx + Math.cos(a) * r * d, cy + Math.sin(a) * r * d, cx + Math.cos(b) * r * d, cy + Math.sin(b) * r * d); } g.lineCap = 'round'; strokes(g, '#5a4630', 1.5 * sc, S[0]); strokes(g, '#9a8258', 1.2 * sc, S[1]); }
  { const [X, Y, W, H] = cell('barrel'), sc = W / 128, cx = X + W / 2, y1 = Y + H - 1, rb = []; for (const [c, q] of [[GRN[0], 1], [GRN[1], 0.86], [GRN[2], 0.5]]) { g.fillStyle = c; g.beginPath(); g.ellipse(cx - (1 - q) * 6 * sc, y1 - 44 * sc, 34 * sc * q, 46 * sc * q, 0, 0, 7); g.fill(); } // a barrel cactus: ribs, a crown of red spines and yellow flowers
    for (let m = -4; m <= 4; m++) for (let q = 0; q < 8; q++) { const a0 = q / 8 * 3.14 - 1.57, a1 = (q + 1) / 8 * 3.14 - 1.57, u = m / 4.6; rb.push(cx + Math.sin(u * 1.4) * 33 * sc * Math.cos(a0), y1 - 44 * sc + Math.sin(a0) * 45 * sc, cx + Math.sin(u * 1.4) * 33 * sc * Math.cos(a1), y1 - 44 * sc + Math.sin(a1) * 45 * sc); }
    strokes(g, 'rgba(12,22,14,0.6)', 1.6 * sc, rb); strokes(g, 'rgba(196,90,70,0.5)', 0.9 * sc, rb.map((v, i) => v + (i % 2 ? 0 : 2 * sc))); const fl = []; for (let m = 0; m < 9; m++) fl.push(cx + jit(R, 14 * sc), y1 - 88 * sc + jit(R, 4 * sc)); dots(g, '#c8a43a', fl, 3.4 * sc); }
  blades(g, ...cell('grass'), R, 60, ['#6a5a34', '#8e7c48', '#b4a468'], { len: [0.4, 0.92], lean: 0.6 });
  mound(g, ...cell('brittle'), R, ['#4a5648', '#72806c', '#98a48e'], { n: 200, len: 7, top: 0.62, flowers: { share: 0.2, col: '#bca63c', r: 2.2 } });
  { const [X, Y, W, H] = cell('deadbush'), sc = W / 128, out = [], tips = []; for (const a of [-0.7, -0.2, 0.3, 0.8]) twigs(R, X + W / 2 + jit(R, 5 * sc), Y + H - 1, a, H * 0.3, 1, { depth: 5, fork: 2, spread: 0.8, shrink: 0.64 }, out, tips); g.lineCap = 'round'; out.forEach((s, d) => strokes(g, d < 3 ? '#3a2e26' : '#6a5c4e', Math.max(0.8, 5 - d) * sc, s)); }
  mound(g, ...cell('rabbit'), R, ['#3e4a2a', '#62722e', '#8a943c'], { n: 260, len: 10, top: 0.8, flowers: { share: 0.3, col: '#b0a23a', r: 1.8 } });
  blades(g, ...cell('bunch'), R, 46, ['#5e5234', '#86764a'], { len: [0.25, 0.6], lean: 0.8, w: 1.4 });
  { const [X, Y, W, H] = cell('skull'), sc = W / 128, cx = X + W / 2, y1 = Y + H - 4 * sc; g.fillStyle = '#b8b09a'; g.beginPath(); g.moveTo(cx - 20 * sc, y1 - 44 * sc); g.quadraticCurveTo(cx, y1 - 56 * sc, cx + 20 * sc, y1 - 44 * sc); g.lineTo(cx + 9 * sc, y1); g.lineTo(cx - 9 * sc, y1); g.fill(); // a cow's skull, horns out
    g.strokeStyle = '#a49a84'; g.lineWidth = 5 * sc; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 18 * sc, y1 - 46 * sc); g.quadraticCurveTo(cx + s * 44 * sc, y1 - 50 * sc, cx + s * 52 * sc, y1 - 70 * sc); g.stroke(); }
    g.fillStyle = '#2a241e'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 10 * sc, y1 - 36 * sc, 5 * sc, 6.5 * sc, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 3.4 * sc, y1 - 7 * sc, 2 * sc, 4 * sc, 0, 0, 7); g.fill(); } }
  { const [X, Y, W, H] = cell('rosette'); rosette(g, R, X + W / 2, Y + H + 2 * k, H * 0.52, 56, ['#34503a', '#587456', '#869c78'], 1.5 * W / 128, 2.6); }
  { const [X, Y, W, H] = cell('hedgehog'), sc = W / 128, fl = []; for (let m = 0; m < 8; m++) { const x = X + W * (0.2 + 0.6 * m / 7) + jit(R, 3 * sc), hh = (26 + R() * 30) * sc; stem(g, [[x, Y + H - 1], [x + jit(R, 3 * sc), Y + H - hh]], 15 * sc, R, sc); if (R() < 0.6) fl.push(x, Y + H - hh - 6 * sc); } dots(g, '#a8386e', fl, 5 * sc); }
  mound(g, ...cell('snakeweed'), R, ['#4a5226', '#727c30', '#98a03e'], { n: 220, len: 8, top: 0.6 });
  blades(g, ...cell('stalks'), R, 16, ['#5a4a34', '#7a6846'], { len: [0.6, 0.97], lean: 0.25, w: 1.6, spread: 0.5, heads: { share: 0.8, col: '#4a3a28', r: 3.4 } });
  mound(g, cell('sageB')[0], cell('sageB')[1], cell('sageB')[2], cell('sageB')[3], R, ['#36423a', '#56665a', '#80907e', '#a0ac98'], { n: 520, len: 13, wide: 0.42, top: 0.66 });
  { const [X, Y, W, H] = cell('coyote'), s = W / 256, x = X + 128 * s, y = Y + H - 2, B = '#6a5440'; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = B; g.lineWidth = 6 * s; // a coyote, head up to the moon
    for (const [x0, x1] of [[-42, -46], [-30, -28], [30, 28], [42, 46]]) { g.beginPath(); g.moveTo(x + x0 * s, y - 56 * s); g.lineTo(x + x1 * s, y); g.stroke(); }
    g.fillStyle = B; g.beginPath(); g.ellipse(x, y - 62 * s, 52 * s, 17 * s, -0.05, 0, 7); g.fill(); g.lineWidth = 15 * s; g.beginPath(); g.moveTo(x + 40 * s, y - 68 * s); g.lineTo(x + 62 * s, y - 100 * s); g.stroke();
    g.beginPath(); g.moveTo(x + 54 * s, y - 104 * s); g.lineTo(x + 84 * s, y - 124 * s); g.lineTo(x + 70 * s, y - 96 * s); g.fill(); g.beginPath(); g.moveTo(x + 56 * s, y - 106 * s); g.lineTo(x + 52 * s, y - 122 * s); g.lineTo(x + 64 * s, y - 110 * s); g.fill();
    g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x - 48 * s, y - 64 * s); g.quadraticCurveTo(x - 74 * s, y - 56 * s, x - 84 * s, y - 30 * s); g.stroke(); }
  if (open) g.restore();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; ctx.disposables.push(tex);
  return { tex, size, canvas: cv };
}

// an instanced mesh of cards: items [x, y, z, rotY, width, height, cell name, tint [r,g,b] (with the light), sway]
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function cards(ctx, mat, items, { n = 2, name = 'cyn-plants' } = {}) {
  if (!items.length) return null;
  const g = cardGeometry(n), cnt = items.length, aUV = new Float32Array(cnt * 4), aSw = new Float32Array(cnt * 2), im = new THREE.InstancedMesh(g, mat, cnt);
  items.forEach((t, k) => {
    const [x, y, z, ry, w, h, cell, tint, sway] = t, c = CELL[cell];
    _e.set(0, ry, 0); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(w, h, w)); im.setMatrixAt(k, _m);
    im.setColorAt(k, _c.setRGB(tint[0], tint[1], tint[2]));
    aUV.set([(c[0] + 1.5) / 1024, 1 - (c[1] + c[3] - 0.5) / 1024, (c[2] - 3) / 1024, (c[3] - 2) / 1024], k * 4);
    aSw[k * 2] = sway; aSw[k * 2 + 1] = (x * 0.37 + z * 0.61) % 6.283;
  });
  g.setAttribute('aUV', new THREE.InstancedBufferAttribute(aUV, 4)); g.setAttribute('aSway', new THREE.InstancedBufferAttribute(aSw, 2));
  im.name = name; im.frustumCulled = false;
  return im;
}
