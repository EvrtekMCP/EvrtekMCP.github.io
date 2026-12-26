
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { Geo, clamp, lerp } from './cargeo.js?v=1.4.2-smooth1';
const TYRE = 36, RIM = 32, DISC = 24, HUB = 14;
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
function lathe(g, prof, seg, col) {
const rows = prof.map(([r, x]) => { const row = []; for (let m = 0; m <= seg; m++) { const a = m / seg * Math.PI * 2; row.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return row; });
const base = g.grid(rows, true, (k, m) => (col ? col(k, m) : prof[k][2] ?? 1));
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
function hubX(B, style) {
const stock = !style || style === 'spoke', Rm = B.rims, face = B.wheels.tw * 0.36;
const dish = stock ? (Rm.dish ? 0.07 : 0.028) : style === 'dish' ? 0.095 : 0.032;
return { face, dish, hub: face - dish };
}
export function rimGeo(B, style) {
const W = B.wheels, tw = W.tw, rr = W.rim, g = new Geo(), Rm = B.rims;
const stock = !style || style === 'spoke', st = stock ? Rm.style : style;
const spokeC = stock ? Rm.col : style === 'mesh' ? '#c99a3a' : '#c8ccd8', lipC = stock && Rm.lip ? Rm.lip : spokeC;
const lum = (h) => { const c = new THREE.Color(h); return Math.max(c.r, c.g, c.b); };
const top = lum(spokeC) > lum(lipC) ? spokeC : lipC, base = rgb(top);
const rel = (h) => { const c = rgb(h); return c.map((v, k) => clamp(v / Math.max(0.05, base[k]), 0, 1.4)); };
const SP = rel(spokeC), LIP = rel(lipC), CAP = stock ? rel(Rm.cap) : SP, dim = (c, k) => c.map((v) => v * k);
const { face, dish, hub } = hubX(B, style), deep = dish > 0.05, lipW = deep ? 0.06 : 0.024;
const rIn = 0.066, rOut = rr - lipW + 0.004, xOut = deep ? face - dish * 0.78 : face - 0.008;
lathe(g, [[rr + 0.011, face + 0.0, LIP], [rr + 0.001, face + 0.007, LIP], [rr - 0.009, face + 0.001, LIP], [rr - lipW, xOut - 0.004, dim(LIP, 0.9)], [rr - lipW - 0.002, xOut - 0.02, 0.2], [rr - lipW - 0.006, -tw * 0.4, 0.06]], RIM);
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
const cols = slim ? [0.5, 1, 1, 0.5].map((q) => dim(SP, q)) : [0.4, 0.9, 1, 0.72, 0.72, 1, 0.9, 0.4].map((q) => dim(SP, q));
const face = slim ? [[0, 1], [1, 3], [3, 4]] : [[0, 1], [1, 2], [2, 3], [3, 5], [5, 6], [6, 7], [7, 8]];
for (const [m0, m1] of face) g.grid(rows.map((r) => r.slice(m0, m1 + 1)), true, () => cols[m0]);
};
const at = [g.i.length];
const N = { five: 5, fived: 5, six: 6, multi: 15, turbine: 18, mesh: 14, dish: 6 }[st] || 5;
for (let k = 0; k < N; k++) {
const a = k / N * Math.PI * 2;
if (st === 'five') spoke(a, 0.088, 0.064, 0.04, 4, false);
if (st === 'six') spoke(a, 0.074, 0.066, 0.034, 3, false);
if (st === 'fived') spoke(a, 0.074, 0.046, 0.04, 4, false, 0.22);
if (st === 'dish') spoke(a, 0.056, 0.046, 0.03, 4, false);
if (st === 'multi') spoke(a, 0.024, 0.017, 0.024, 3, true, 0.12);
if (st === 'mesh') spoke(a, 0.019, 0.015, 0.02, 3, true, k % 2 ? 0.5 : -0.5);
if (st === 'turbine') {
const rows = [], seg = 4, w = 0.036, pitch = 0.75;
for (let j = 0; j <= seg; j++) {
const t = j / seg, r = lerp(0.075, rOut, t), aa = a + 0.95 * t, x = lerp(hub, xOut, t);
const cy = Math.cos(aa) * r, cz = Math.sin(aa) * r, ty = -Math.sin(aa), tz = Math.cos(aa), u = [Math.sin(pitch) * w / 2, ty * Math.cos(pitch) * w / 2, tz * Math.cos(pitch) * w / 2];
rows.push([[x - u[0] - 0.012, cy - u[1], cz - u[2]], [x - u[0], cy - u[1], cz - u[2]], [x + 0.005, cy, cz], [x + u[0], cy + u[1], cz + u[2]]]);
}
g.grid(rows, true, (j, m) => (m === 0 ? dim(SP, 0.35) : m === 1 ? dim(SP, 0.7) : SP));
}
}
at.push(g.i.length);
lathe(g, [[0.084, hub - 0.012, dim(SP, 0.5)], [0.078, hub + 0.004, SP], [0.05, hub + 0.009, dim(SP, 0.85)], [0.046, hub + 0.024, CAP], [0.034, hub + 0.033, CAP], [0.0, hub + 0.036, CAP]], HUB); at.push(g.i.length);
if (st !== 'turbine' && st !== 'mesh') for (let k = 0; k < 5; k++) {
const a = (k + 0.5) / 5 * Math.PI * 2, y = Math.cos(a) * 0.063, z = Math.sin(a) * 0.063, rows = [[], []];
for (let j = 0; j <= 5; j++) { const b = j / 5 * Math.PI * 2; for (const [q, r] of [[0, 0.0085], [1, 0.007]]) rows[q].push([hub + (q ? 0.02 : 0.005), y + Math.cos(b) * r, z + Math.sin(b) * r]); }
g.grid(rows, false, () => dim(SP, 0.55)); g.fan([hub + 0.021, y, z], rows[1].slice(0, 5), false, dim(SP, 0.4));
}
const xd = hub - 0.058, Rd = rr * 0.8; at.push(g.i.length, g.n);
lathe(g, [[Rd, xd - 0.024], [Rd, xd], [rr * 0.44, xd], [rr * 0.42, xd + 0.02], [rr * 0.2, xd + 0.026]], DISC, (k, m) => [0.14, m % 4 === 0 ? 0.1 : 0.26, m % 4 === 0 ? 0.12 : 0.2, 0.12, 0.1][k]);
return { geo: finish(g), col: top, at, rr };
}
export function spunGeo(rim) {
const G = rim.geo, P = G.attributes.position.array, C = G.attributes.color.array, I = G.index.array, [s0, s1, n0, n1, v0] = rim.at, R = rim.rr, NA = 256, NR = 32, Q = 224, still = new THREE.BufferGeometry();
still.setAttribute('position', G.attributes.position); still.setAttribute('normal', G.attributes.normal); const c2 = Float32Array.from(C);
for (let v = v0, w = DISC + 1; v + w <= C.length / 3; v += w) for (let k = 0; k < 3; k++) { let s = 0; for (let m = 0; m < DISC; m++) s += C[(v + m) * 3 + k]; for (let m = 0; m < w; m++) c2[(v + m) * 3 + k] = s / DISC; }
still.setAttribute('color', new THREE.BufferAttribute(c2, 3)); still.setIndex([...I.subarray(0, s0), ...I.subarray(s1, n0), ...I.subarray(n1)]);
const X = new Float32Array(Q * Q).fill(-9), K = new Float32Array(Q * Q * 3), px = (v) => (v / R * 0.5 + 0.5) * Q;
for (const [a, b] of [[s0, s1], [n0, n1]]) for (let t = a; t < b; t += 3) {
const i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3, ay = px(P[i + 1]), az = px(P[i + 2]), by = px(P[j + 1]), bz = px(P[j + 2]), cy = px(P[k + 1]), cz = px(P[k + 2]), det = (by - ay) * (cz - az) - (bz - az) * (cy - ay); if (Math.abs(det) < 1e-6) continue;
const ux = P[j] - P[i], vx = P[k] - P[i], ar = det * (2 * R / Q) ** 2, nn = Math.hypot(ar, (P[j + 1] - P[i + 1]) * vx - ux * (P[k + 1] - P[i + 1]), ux * (P[k + 2] - P[i + 2]) - (P[j + 2] - P[i + 2]) * vx), sh = 0.45 + 0.55 * Math.abs(ar) / nn;
for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(Q - 1, Math.max(ay, by, cy)); y++) for (let z = Math.max(0, Math.floor(Math.min(az, bz, cz))); z <= Math.min(Q - 1, Math.max(az, bz, cz)); z++) {
const e = y + 0.5 - ay, f = z + 0.5 - az, w1 = (e * (cz - az) - f * (cy - ay)) / det, w2 = (f * (by - ay) - e * (bz - az)) / det; if (w1 < -0.01 || w2 < -0.01 || w1 + w2 > 1.01) continue;
const x = P[i] + ux * w1 + vx * w2, q = y * Q + z; if (x <= X[q]) continue; X[q] = x; for (let c = 0; c < 3; c++) K[q * 3 + c] = (C[i + c] * (1 - w1 - w2) + C[j + c] * w1 + C[k + c] * w2) * sh;
}
}
const D = new Uint8Array(NA * NR * 4), deep = new Float32Array(NR).fill(-9), r0 = 0.05, rOf = (j) => r0 + (R - r0) * j;
for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { let n = 0; const s = [0, 0, 0]; for (let k = 0; k < 4; k++) { const a = (i + 0.25 + (k & 1) * 0.5) / NA * Math.PI * 2, r = rOf((j + 0.25 + (k >> 1) * 0.5) / NR), y = Math.floor(px(Math.cos(a) * r)), z = Math.floor(px(Math.sin(a) * r)), q = y * Q + z; if (y < 0 || z < 0 || y >= Q || z >= Q || X[q] < -8) continue; n++; deep[j] = Math.max(deep[j], X[q]); for (let c = 0; c < 3; c++) s[c] += K[q * 3 + c]; }
const o = (j * NA + i) * 4; for (let c = 0; c < 3; c++) D[o + c] = Math.min(255, s[c] / 4 / 1.4 * 255); D[o + 3] = n / 4 * 255; }
for (let j = 1; j < NR; j++) if (deep[j] < -8) deep[j] = deep[j - 1]; for (let j = NR - 2; j >= 0; j--) if (deep[j] < -8) deep[j] = deep[j + 1];
const map = new THREE.DataTexture(D, NA, NR); map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
const g = new Geo(), rows = [], uv = [], M = 9; for (let k = 0; k < M; k++) { const f = k / (M - 1), j = Math.min(NR - 1, Math.round(f * (NR - 1))), row = []; for (let m = 0; m <= RIM; m++) { const a = m / RIM * Math.PI * 2; row.push([deep[j] + 0.002, Math.cos(a) * rOf(f), Math.sin(a) * rOf(f)]); uv.push(m / RIM, f); } rows.push(row); }
g.gridTo(rows, [1, 0, 0]); const face = g.geometry(), N = face.attributes.normal;
for (let k = 0; k < M; k++) { const a = rows[Math.max(0, k - 1)][0], b = rows[Math.min(M - 1, k + 1)][0], s = -(b[0] - a[0]) / (b[1] - a[1]) * 0.7, l = Math.hypot(1, s); for (let m = 0; m <= RIM; m++) { const t = m / RIM * Math.PI * 2; N.setXYZ(k * (RIM + 1) + m, 1 / l, s * Math.cos(t) / l, s * Math.sin(t) / l); } }
face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
return { still, face, map };
}
export function caliperGeo(B, style) {
const rr = B.wheels.rim, { hub } = hubX(B, style), xo = hub - 0.044, xi = xo - 0.06, g = new Geo(), rows = [], a0 = -0.82, a1 = 0.3, seg = 7;
const sec = [[0.54, xo - 0.026], [0.585, xo - 0.006], [0.62, xo], [0.78, xo], [0.85, xo - 0.016], [0.86, xi]];
for (let k = 0; k <= seg; k++) {
const t = k / seg, a = lerp(a0, a1, t), e = k === 0 || k === seg ? 0.012 : 0;
rows.push(sec.map(([q, x], j) => { const r = rr * (j === 0 || j === 5 ? q : lerp(q, 0.7, e * 10)); return [x - e, Math.cos(a) * r, Math.sin(a) * r]; }));
}
g.gridTo(rows, [1, 0, 0]);
for (const [r, f] of [[rows[0], true], [rows[seg], false]]) { const c = [0, 1, 2].map((j) => r.reduce((s, p) => s + p[j], 0) / r.length); g.fan(c, r, f); }
return g.geometry();
}

