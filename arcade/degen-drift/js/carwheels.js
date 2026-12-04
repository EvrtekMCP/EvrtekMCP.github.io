// DEGEN DRIFT: a car's wheels (11-28 (9), ruling 47; moved out of carmesh.js and rebuilt round): the tyre with its bulged
// sidewall and rounded shoulders, the rim turned as one piece (flange, lip, dish, dark barrel), each car's own spokes with
// chamfered edges and the upgrade rims' (mesh, dish), hub, cap and nuts, the slotted disc, and the caliper hugging it.
// Axle along x, the outer face +x (carmesh.js turns the right side's over).
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';
import { Geo, clamp, lerp } from './cargeo.js?v=1.2.8';

const TYRE = 36, RIM = 32, DISC = 24, HUB = 14; // the sides each is turned in
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
// a profile [[r, x, colour]] turned round the axle (from the outer side in: its faces look out of the wheel)
function lathe(g, prof, seg, col) {
  const rows = prof.map(([r, x]) => { const row = []; for (let m = 0; m <= seg; m++) { const a = m / seg * Math.PI * 2; row.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return row; });
  const base = g.grid(rows, true, (k, m) => (col ? col(k, m) : prof[k][2] ?? 1));
  // (the seam's two columns are the same points: the same normals, so it does not show)
  (g.seams || (g.seams = [])).push([base, prof.length, seg + 1]);
}
function finish(g) {
  const b = g.geometry(), N = b.attributes.normal.array;
  for (const [base, rows, w] of g.seams || []) for (let k = 0; k < rows; k++) { const p = (base + k * w) * 3, q = (base + k * w + w - 1) * 3, n = [0, 1, 2].map((j) => N[p + j] + N[q + j]), l = Math.hypot(...n) || 1; for (let j = 0; j < 3; j++) N[p + j] = N[q + j] = n[j] / l; }
  return b;
}
export function tyreGeo(W) {
  const R = W.R, rr = W.rim, h = W.tw / 2, g = new Geo();
  lathe(g, [[rr + 0.004, h - 0.02], [rr + 0.02, h - 0.004], [lerp(rr, R, 0.55), h + 0.001], [R - 0.022, h - 0.008], [R - 0.006, h - 0.026], [R, h - 0.052], [R, -h + 0.052], [R - 0.012, -h + 0.016], [rr + 0.03, -h + 0.002]], TYRE);
  return finish(g);
}
// where the disc and the caliper stand (behind the spokes): shared by the rim and the caliper
function hubX(B, style) {
  const stock = !style || style === 'spoke', Rm = B.rims, face = B.wheels.tw * 0.36;
  const dish = stock ? (Rm.dish ? 0.07 : 0.028) : style === 'dish' ? 0.095 : 0.032;
  return { face, dish, hub: face - dish };
}
export function rimGeo(B, style) {
  const W = B.wheels, tw = W.tw, rr = W.rim, g = new Geo(), Rm = B.rims;
  const stock = !style || style === 'spoke', st = stock ? Rm.style : style;
  // the rim's colours: the matcap carries the brightest, the vertices darken the rest (the lip polished, the cap painted)
  const spokeC = stock ? Rm.col : style === 'mesh' ? '#c99a3a' : '#c8ccd8', lipC = stock && Rm.lip ? Rm.lip : spokeC;
  const lum = (h) => { const c = new THREE.Color(h); return Math.max(c.r, c.g, c.b); };
  const top = lum(spokeC) > lum(lipC) ? spokeC : lipC, base = rgb(top);
  const rel = (h) => { const c = rgb(h); return c.map((v, k) => clamp(v / Math.max(0.05, base[k]), 0, 1.4)); };
  const SP = rel(spokeC), LIP = rel(lipC), CAP = stock ? rel(Rm.cap) : SP, dim = (c, k) => c.map((v) => v * k);
  const { face, dish, hub } = hubX(B, style), deep = dish > 0.05, lipW = deep ? 0.06 : 0.024;
  const rIn = 0.066, rOut = rr - lipW + 0.004, xOut = deep ? face - dish * 0.78 : face - 0.008;
  // the rim in one turning: the flange (rounded over the tyre's bead), the lip sloping in to the spokes' feet, the barrel
  lathe(g, [[rr + 0.011, face + 0.0, LIP], [rr + 0.001, face + 0.007, LIP], [rr - 0.009, face + 0.001, LIP], [rr - lipW, xOut - 0.004, dim(LIP, 0.9)], [rr - lipW - 0.002, xOut - 0.02, 0.2], [rr - lipW - 0.006, -tw * 0.4, 0.06]], RIM);
  // a spoke, hub to lip: a chamfered section with a shallow groove down its middle (slim: a ridge), turned to angle a,
  // twist: the outer end turned on by that much
  const spoke = (a, wIn, wOut, th, seg, slim, twist = 0) => {
    const rows = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, r = lerp(rIn, rOut, t), aa = a + twist * t, e = 1 - Math.sin(t * Math.PI) * 0.14, w = lerp(wIn, wOut, t) * (slim ? 1 : e) * (k === seg ? 1.18 : 1);
      const x = deep ? lerp(hub, xOut, t) + Math.sin(t * Math.PI) * 0.01 : lerp(hub, xOut, Math.pow(t, 0.6));
      const cy = Math.cos(aa) * r, cz = Math.sin(aa) * r, ty = -Math.sin(aa), tz = Math.cos(aa), at = (d, dx) => [x + dx, cy + ty * d, cz + tz * d], ch = Math.min(0.009, w * 0.2);
      rows.push(slim
        ? [at(-w / 2, -th), at(-w / 2, -th * 0.35), at(0, 0), at(w / 2, -th * 0.35), at(w / 2, -th)]
        : [at(-w / 2, -th), at(-w / 2, -ch), at(-w / 2 + ch, 0), at(-w * 0.13, 0), at(0, -ch * 0.7), at(w * 0.13, 0), at(w / 2 - ch, 0), at(w / 2, -ch), at(w / 2, -th)]);
    }
    // (each face of the section its own strip, so its edges are crisp)
    const cols = slim ? [0.5, 1, 1, 0.5].map((q) => dim(SP, q)) : [0.4, 0.9, 1, 0.72, 0.72, 1, 0.9, 0.4].map((q) => dim(SP, q));
    const face = slim ? [[0, 1], [1, 3], [3, 4]] : [[0, 1], [1, 2], [2, 3], [3, 5], [5, 6], [6, 7], [7, 8]];
    for (const [m0, m1] of face) g.grid(rows.map((r) => r.slice(m0, m1 + 1)), true, () => cols[m0]);
  };
  const N = { five: 5, fived: 5, six: 6, multi: 15, turbine: 18, mesh: 14, dish: 6 }[st] || 5;
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2;
    if (st === 'five') spoke(a, 0.088, 0.064, 0.04, 4, false);
    if (st === 'six') spoke(a, 0.074, 0.066, 0.034, 3, false);
    if (st === 'fived') spoke(a, 0.074, 0.046, 0.04, 4, false, 0.22);
    if (st === 'dish') spoke(a, 0.056, 0.046, 0.03, 4, false);
    if (st === 'multi') spoke(a, 0.024, 0.017, 0.024, 3, true, 0.12);
    if (st === 'mesh') spoke(a, 0.019, 0.015, 0.02, 3, true, k % 2 ? 0.5 : -0.5);
    if (st === 'turbine') { // a curved blade, pitched so it reads as a fan, with a back edge
      const rows = [], seg = 4, w = 0.036, pitch = 0.75;
      for (let j = 0; j <= seg; j++) {
        const t = j / seg, r = lerp(0.075, rOut, t), aa = a + 0.95 * t, x = lerp(hub, xOut, t);
        const cy = Math.cos(aa) * r, cz = Math.sin(aa) * r, ty = -Math.sin(aa), tz = Math.cos(aa), u = [Math.sin(pitch) * w / 2, ty * Math.cos(pitch) * w / 2, tz * Math.cos(pitch) * w / 2];
        rows.push([[x - u[0] - 0.012, cy - u[1], cz - u[2]], [x - u[0], cy - u[1], cz - u[2]], [x + 0.005, cy, cz], [x + u[0], cy + u[1], cz + u[2]]]);
      }
      g.grid(rows, true, (j, m) => (m === 0 ? dim(SP, 0.35) : m === 1 ? dim(SP, 0.7) : SP));
    }
  }
  // the hub, its painted cap, the nuts
  lathe(g, [[0.084, hub - 0.012, dim(SP, 0.5)], [0.078, hub + 0.004, SP], [0.05, hub + 0.009, dim(SP, 0.85)], [0.046, hub + 0.024, CAP], [0.034, hub + 0.033, CAP], [0.0, hub + 0.036, CAP]], HUB);
  if (st !== 'turbine' && st !== 'mesh') for (let k = 0; k < 5; k++) {
    const a = (k + 0.5) / 5 * Math.PI * 2, y = Math.cos(a) * 0.063, z = Math.sin(a) * 0.063, rows = [[], []];
    for (let j = 0; j <= 5; j++) { const b = j / 5 * Math.PI * 2; for (const [q, r] of [[0, 0.0085], [1, 0.007]]) rows[q].push([hub + (q ? 0.02 : 0.005), y + Math.cos(b) * r, z + Math.sin(b) * r]); }
    g.grid(rows, false, () => dim(SP, 0.55)); g.fan([hub + 0.021, y, z], rows[1].slice(0, 5), false, dim(SP, 0.4));
  }
  // the disc: a face with slots, its edge, and the bell behind the hub
  const xd = hub - 0.058, Rd = rr * 0.8;
  lathe(g, [[Rd, xd - 0.024], [Rd, xd], [rr * 0.44, xd], [rr * 0.42, xd + 0.02], [rr * 0.2, xd + 0.026]], DISC, (k, m) => [0.14, m % 4 === 0 ? 0.1 : 0.26, m % 4 === 0 ? 0.12 : 0.2, 0.12, 0.1][k]);
  return { geo: finish(g), col: top };
}
// the caliper over the top of the disc, a little behind the axle: a bevelled arc
export function caliperGeo(B, style) {
  const rr = B.wheels.rim, { hub } = hubX(B, style), xo = hub - 0.044, xi = xo - 0.06, g = new Geo(), rows = [], a0 = -0.82, a1 = 0.3, seg = 7;
  const sec = [[0.54, xo - 0.026], [0.585, xo - 0.006], [0.62, xo], [0.78, xo], [0.85, xo - 0.016], [0.86, xi]];
  for (let k = 0; k <= seg; k++) {
    const t = k / seg, a = lerp(a0, a1, t), e = k === 0 || k === seg ? 0.012 : 0; // (the ends bevelled)
    rows.push(sec.map(([q, x], j) => { const r = rr * (j === 0 || j === 5 ? q : lerp(q, 0.7, e * 10)); return [x - e, Math.cos(a) * r, Math.sin(a) * r]; }));
  }
  g.gridTo(rows, [1, 0, 0]);
  for (const [r, f] of [[rows[0], true], [rows[seg], false]]) { const c = [0, 1, 2].map((j) => r.reduce((s, p) => s + p[j], 0) / r.length); g.fan(c, r, f); }
  return g.geometry();
}
