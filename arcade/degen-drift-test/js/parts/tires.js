
import { Part, lerp } from './kit.js?v=1.5.2-t1';
import { PI, AX, cornerOf, mirrored, shade } from './cornerkit.js?v=1.5.2-t1';
const LINE = [null, null, 'stitch', 'stripe', 'stripe'];
const GOLD = [1, 10.8, 0.13];
const SPEC = [
{ sq: 0, np: 46, g: 0.26, deep: 0.0058, grooves: [[-0.5, 0.008], [0, 0.009], [0.5, 0.008]], sh: (u, rib) => (rib % 2 ? 0.5 : 0) + 0.12 * u, unit: 1 },
{ sq: 0.35, np: 26, g: 0.3, deep: 0.0075, grooves: [[0, 0.011]], sh: (u) => -Math.abs(u) * 0.2 - u * u * 0.06 },
{ sq: 0.9, np: 30, g: 0.3, deep: 0.006, grooves: [[-0.34, 0.019], [0.34, 0.019]], sh: (u) => -Math.sign(u) * (Math.abs(u) - 0.7) * 0.08, lat: (u) => Math.abs(u) > 0.7 },
{ sq: 1, np: 18, g: 0.36, deep: 0.007, grooves: [[0.08, 0.011]], sh: (u) => 0.2 * u + 0.13 * u * u, lat: (u, p) => (p % 2 ? u > -0.28 : u < 0.2) },
{ sq: 1, np: 0, g: 0, deep: 0.0045, grooves: [[-0.3, 0.012], [0.3, 0.012]], sh: () => 0 },
];
export function tire(C, lv = 0, side = 1, rear = false) {
const P = new Part('tire'), F = cornerOf(C, rear), { R, rr, tw } = F, h = tw / 2, K = SPEC[Math.max(0, Math.min(4, lv))], e = 0.0075, sq = K.sq;
const aE = h - lerp(0.05, 0.017, sq), top = (a) => R + e - 0.0016 * (a / aE) ** 2;
const sw = (o) => { const s = o ? 1 : -1, b = o ? 0.0025 : 0, rib = lv >= 2 ? 1 : 0; return [
[rr + 0.004, s * (h - 0.02), 0, 0.9], [rr + 0.018, s * (h - 0.004) + s * b * 0.4, 0, 1.15],
...(rib ? [[rr + 0.024, s * (h + 0.0005 + b), 0, 1.9], [rr + 0.036, s * (h + 0.0015 + b), 0, 1.9], [rr + 0.04, s * (h - 0.0012 + b), 0, 1.1]] : []),
[lerp(rr, R, 0.56), s * (h + 0.0008 + b), 0, 1.45], [R - 0.027, s * (h - 0.0005 + b * 0.6), 0, 1.35],
[R + e - lerp(0.0125, 0.0042, sq), s * (h - lerp(0.019, 0.0052, sq)), 1, 2.1], [top(aE), s * aE, 2, 2.9]]; };
const cols = sw(true), ribs = []; let rib = 0;
const G0 = K.grooves.map(([u, w]) => [u * aE, w]).sort((x, y) => y[0] - x[0]), marks = [aE]; for (const [a, w] of G0) marks.push(a + w / 2, a - w / 2); marks.push(-aE);
for (let k = 0; k < marks.length - 1; k += 2) {
const a0 = marks[k], a1 = marks[k + 1], n = Math.max(1, Math.round((a0 - a1) / (K.np ? 0.021 : 0.05)));
for (let i = k ? 0 : 1; i <= (k + 2 < marks.length ? n : n - 1); i++) { const a = lerp(a0, a1, i / n); cols.push([top(a), a, 2, 3.3 - 0.3 * Math.abs(a / aE), rib]); }
if (k + 2 < marks.length) { const w = a1 - marks[k + 2], d = Math.min(w * 0.22, 0.002); cols.push([top(a1) - K.deep, a1 - d, 3, 0.3, rib], [top(a1) - K.deep, marks[k + 2] + d, 3, 0.3, rib + 1]); rib++; }
}
for (const c of sw(false).reverse()) cols.push(c);
for (const c of cols) if (c[4] === undefined) c[4] = c[1] > 0 ? 0 : rib;
const rings = [], np = K.np, g = K.g, wl = g * 0.16;
if (np) for (let p = 0; p < np; p++) for (const [f, cut] of [[0, 0], [(1 - g - wl) / 2, 0], [1 - g - wl, 0], [1 - g, 1], [1 - wl, 1]]) rings.push([(p + f) / np * PI * 2, cut, p]);
else for (let k = 0; k < 64; k++) rings.push([k / 64 * PI * 2, 0, 0]);
rings.push([PI * 2, 0, 0]);
const pitch = np ? PI * 2 / np : 0, lat = K.lat || (() => true);
const rows = rings.map(([f, cut, p]) => cols.map(([r, a, kind, , rb]) => {
const u = a / aE, sh = kind ? K.sh(Math.max(-1.15, Math.min(1.15, u)), rb) * (K.unit ? pitch : 1) * (kind === 1 ? 0.6 : 1) : 0;
const dn = cut && kind && kind < 3 && lat(u, p) ? (kind === 1 ? K.deep * 0.75 : K.deep) : 0;
return F.pol(a, r - dn, f + sh);
}));
const G = P.of('rubber'); G.step = [np ? 5 : 8, 1];
G.grid(rows, false, (k, m) => { const [, cut, p] = rings[k], c = cols[m], dn = cut && c[2] && c[2] < 3 && lat(c[1] / aE, p); return c[3] * (dn ? 0.1 : 1) * (c[2] === 2 ? 0.93 + 0.07 * Math.cos(k * 2.4 + m) : 1); });
if (LINE[lv]) { const S = sw(true), rl = lerp(rr, R, 0.47), aAt = (r) => { for (let i = 0; i < S.length - 1; i++) if (r >= S[i][0] && r <= S[i + 1][0]) return lerp(S[i][1], S[i + 1][1], (r - S[i][0]) / (S[i + 1][0] - S[i][0])); return h; };
const L = P.of(LINE[lv]), w = lv === 4 ? 0.0034 : 0.0026; L.step = [1, 6]; L.lathe(F.p(0, 0, 0), AX, [[rl - w, aAt(rl - w) + 0.0002], [rl - w + 0.0006, aAt(rl - w) + 0.0013], [rl + w - 0.0006, aAt(rl + w) + 0.0013], [rl + w, aAt(rl + w) + 0.0002]], { seg: 60, caps: false }); if (lv === 4) shade(L, 0, GOLD); }
return side < 0 ? mirrored(P) : P;
}

