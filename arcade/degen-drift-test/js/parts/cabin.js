
import { Part, PGeo, FINISH, lerp, sub, add3, cross, unit } from './kit.js?v=1.5.2-t1';
import { handbrake } from './handbrake.js?v=1.5.2-t1';
import { bare } from './strip.js?v=1.5.2-t1';
Object.assign(FINISH, {
velour: ['matte', 'rubber', '#4d5168', 0.95], cloth0: ['matte', 'rubber', '#4d4e5b', 0.95], vinyl: ['matte', 'rubber', '#2c2b34', 0.7], boot: ['matte', 'rubber', '#2d2d33', 0.75], cfibre: ['matte', 'dark', '#1d1e26', 0.42], dial: ['matte', 'paint', '#e8e4d6', 0.6],
ablue: ['rim', 'chrome', '#2f7dff', 0.1], bottle: ['paint', 'paint', '#0a2a9c', 0.07], mark: ['matte', 'paint', '#f4f1e6', 0.6], needle: ['matte', 'paint', '#ff3524', 0.6],
});
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2, PI = Math.PI;
const range = (n, f) => Array.from({ length: n }, (_, k) => f(k)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, t, o = [0, 0, 0]) => [0, 1, 2].map((j) => lerp(a[j], b[j], t) + o[j]);
const loops = (G, L, col = () => 1, flip = false) => G.grid(L.map((r) => [...r, r[0]]), flip, col);
function rrect(c, u, v, a, b, r, n = 4) {
const o = []; r = Math.min(r, a, b);
for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= n; k++) { const g = (q + k / n) * PI / 2, x = sx * (a - r) + Math.cos(g) * r, y = sy * (b - r) + Math.sin(g) * r; o.push([0, 1, 2].map((j) => c[j] + u[j] * x + v[j] * y)); }
return o;
}
const marks = (P) => Object.fromEntries(Object.entries(P.g).map(([k, g]) => [k, g.mark()]));
function move(P, m, f, flip = false) {
for (const [k, g] of Object.entries(P.g)) {
const [v0, i0] = m[k] || [0, 0];
for (let i = v0; i < g.n; i++) { const p = f(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]); g.p[i * 3] = p[0]; g.p[i * 3 + 1] = p[1]; g.p[i * 3 + 2] = p[2]; }
if (flip) for (let i = i0; i < g.i.length; i += 3) { const t = g.i[i + 1]; g.i[i + 1] = g.i[i + 2]; g.i[i + 2] = t; }
}
}
const LAY = new Map();
export function lay(C) {
let L = LAY.get(C.id); if (L) return L;
const S = C.S, B = C.B, K = B.cabin, Wh = B.wheels;
const zS = Math.min(K.bpillar + 0.3, K.roofF - 0.32);
const yF = S.bot(zS) + 0.055;
const wall = (z) => S.cabRing(clamp(z, K.deck + 0.002, K.screen - 0.002))[0][0] - 0.03;
const zFW = Math.min(K.screen - 0.02, Wh.f - Wh.arch - 0.03);
let zD = K.screen - 0.5; for (; zD > K.screen - 0.85; zD -= 0.02) if (S.topAt(zD - 0.02, 0.36) - S.belt(zD) > 0.25) break;
const sx = Math.min(0.375, (wall(zS) + 0.1) / 2 - 0.02);
const zSh = zS + 0.4, yC = yF + 0.235; zD = Math.max(zD, zSh + 0.12);
const zR0 = zS - 0.3, zP0 = zS - 0.46;
const zB = Math.max(K.deck + 0.08, K.glassEnd - 0.02);
const yP = Math.min(Wh.R + 0.25, S.belt(zP0) - 0.3);
const roof = Math.min(S.roofTop(zS - 0.2), S.roofTop(zS - 0.36)) - 0.045;
const ySill = yF + 0.115;
const tunT = (z) => yF + 0.168 + 0.075 * ss(zSh + 0.12, zFW - 0.06, z), ridge = (z) => lerp(tunT(z), yP, ss(zR0, zP0, z));
const wheel = { c: [sx, S.belt(zD) - 0.1, zD - 0.125], ax: unit([0, 0.4, -1]), R: 0.182 };
L = { S, B, K, Wh, zS, yF, wall, zFW, zD, sx, zSh, yC, zR0, zP0, zB, yP, roof, ySill, wheel, tunT, ridge, shift: [0, yC, zSh], long: zP0 - zB >= 0.7 };
LAY.set(C.id, L); return L;
}
export function spots(C) {
const L = lay(C);
return { shifter: { at: [0, L.yC + 0.13, L.zSh], noSeat: true, view: [-84, 26, 1.6] }, seats: { at: [0, L.yF + 0.6, L.zS - 0.08], view: [-68, 22, 2.0] }, bottles: { at: [0, L.yP + 0.16, lerp(L.zP0, L.zB, 0.45)], noSeat: true, cut: L.zB, view: [-72, 24, 1.9] } };
}
const DIM = 1.0;
export function forms(C) {
const L = lay(C), { S, Wh, wall, zFW, zR0, zP0, yP } = L, hb = 0.118, ht = 0.088, wS = (z) => wall(z) - 0.075;
const yT = L.tunT;
const toe = (z) => 0.27 * ss(zFW - 0.21, zFW + 0.01, z);
const rise = (z) => ss(zR0, zP0, z);
const xi = S.track(Wh.r) / 2 - Wh.tw / 2 - 0.05, hump = (x, z) => { const d = z - Wh.r, a = Wh.arch + 0.035; if (Math.abs(d) >= a) return 0; const ya = Wh.R + Math.sqrt(a * a - d * d) - yP; return ya > 0 ? ya * ss(xi - 0.035, xi + 0.04, Math.abs(x)) : 0; };
return { hb, ht, wS, yT, toe, rise, xi, hump };
}
export function join(P, Q) {
for (const [f, g] of Object.entries(Q.g)) { if (!g.n) continue; const G = P.of(f), b = G.n; for (const v of g.p) G.p.push(v); for (const v of g.c) G.c.push(v); for (const v of g.q) G.q.push(v); for (const v of g.i) G.i.push(v + b); }
return P;
}
const CLEAR = ['shifter', 'handbrake', 'bottles'];
export function tub(C, side = -1) {
const sh = C.show, H = C.have || {}, P = cabin(C, side, sh ? 'fixed' : 'all', 'tub');
if (!sh) return join(P, handbrake(C, 0));
if (sh === '*') return P;
if (sh !== 'bare') join(P, bare(C, (H.weight || 0) >= 2 ? 2 : 0, side));
if (sh !== 'seats') { const lv = (H.weight || 0) >= 1 ? 1 : 0; oneSeat(P, C, lv, 1); if (!CLEAR.includes(sh)) oneSeat(P, C, lv, -1); }
if (sh !== 'shifter') join(P, shifter(C, (H.transmission || 0) >= 1 ? 1 : 0));
if (sh !== 'handbrake') join(P, handbrake(C, (H.brakes || 0) >= 3 ? 3 : 0));
if (sh !== 'bottles') join(P, bottles(C, Math.min(2, H.nos || 0)));
return P;
}
export function soft(C, side = -1) { return cabin(C, side, 'soft', 'cabin'); }
function cabin(C, side, want, name) {
const L = lay(C), { S, B, K, Wh, zS, yF, wall, zFW, zD, sx, zSh, yC, zR0, zP0, zB, yP, ySill } = L, P = new Part(name), d0 = B.doors[0], d1 = B.doors[1];
const belt = (z) => S.belt(z), { hb, ht, wS, yT, toe, rise, xi, hump } = forms(C), SOFT = want !== 'fixed', FIXED = want !== 'soft';
const cp = P.of('carpet'), rb = P.of('rubber'), pl = P.of('plastic'), sat = P.of('satin'), vy = P.of('vinyl'), tw = P.of('cloth2'); cp.step = [2, 2];
if (SOFT) {
const zf = []; for (let z = zFW; z > zR0 + 0.04; z -= z > zFW - 0.24 ? 0.035 : 0.09) zf.push(z); for (let k = 0; k <= 6; k++) zf.push(lerp(zR0, zP0, k / 6));
const fl = zf.map((z) => {
const w = wS(z), T = yT(z) - yF, t = toe(z), r = rise(z);
const h = [[wall(z) + 0.004, 0.105, 0.5], [w, 0.105, 0.5], [w, 0.04, 0.42], [w - 0.035, 0, 0.55], [(w + hb) / 2 + 0.06, 0, 0.82], [(w + hb) / 2 - 0.06, 0, 0.82], [hb + 0.04, 0, 0.6], [hb, 0.035, 0.46], [ht + 0.014, T - 0.025, 0.6], [ht - 0.016, T, 0.74], [0, T, 0.78]];
const row = [...h, ...h.slice(0, -1).reverse().map(([x, y, c]) => [-x, y, c])];
return row.map(([x, dy, c]) => [x, lerp(yF + Math.max(dy, t), yP, r), z, c * (1 - 0.3 * t / 0.27) * lerp(1, 0.8, Math.sin(r * PI))]);
});
cp.grid(fl, false, (k, m) => fl[k][m][3] * DIM);
const zp = []; for (let z = zP0; z > zB + 0.03; z -= 0.065) zp.push(z); zp.push(zB);
const xq = (z) => { const w = wall(z) - 0.004; return [w, w - 0.03, xi + 0.04, xi, xi - 0.035, xi - 0.1, 0.3, 0.1].filter((x, i, a) => i === 0 || x < a[i - 1] - 0.004); };
const nq = xq(zP0).length, pf = zp.map((z) => { let h = xq(z); while (h.length < nq) h.splice(1, 0, (h[0] + h[1]) / 2); h = h.slice(0, nq); return [...h, ...h.slice().reverse().map((x) => -x)].map((x) => { const u = hump(x, z); return [x, yP + u, z, 0.8 - 0.22 * ss(0, 0.1, u) + 0.12 * ss(0.3, 0.1, Math.abs(x))]; }); });
cp.grid(pf, false, (k, m) => pf[k][m][3] * DIM * lerp(1, 0.72, ss(zB + 0.25, zB, zp[k])));
{ const yt = S.shoulder(zB) - 0.05, w = wall(zB) - 0.004; cp.grid([[yP, 0], [yP + 0.03, -0.012], [lerp(yP, yt, 0.6), -0.03], [yt, -0.05]].map(([y, dz]) => [1, 0.5, 0, -0.5, -1].map((q) => [q * w, Math.max(y, yP + hump(q * w, zB) * (y < yP + 0.05 ? 1 : 0)), zB + dz])), false, (k) => [0.45, 0.55, 0.62, 0.55][k] * DIM); }
for (const s of [1, -1]) {
const x = s * (wS(zS) + hb) / 2, z0 = zS + 0.36, z1 = zFW - 0.23, zc = (z0 + z1) / 2, w = wS(zS) - hb - 0.07;
rb.step = [1, 1]; rb.block(w, z1 - z0, 0.01, [x, yF + 0.006, zc], { rx: PI / 2, r: 0.03, e: 0.003, col: 0.9 });
for (let k = 0; k < 7; k++) rb.block(w - 0.07, 0.012, 0.008, [x, yF + 0.012, lerp(z0 + 0.05, z1 - 0.05, k / 6)], { rx: PI / 2, e: 0.003, col: 1.25 });
}
}
pl.step = [1, 1];
if (FIXED) for (const s of [1, -1]) {
const zr = [zFW - 0.02, d0 + 0.012, d0, (d0 + d1) / 2, d1, d1 - 0.012, zR0 + 0.02], open = (z) => z <= d0 + 0.001 && z >= d1 - 0.001;
const rows = zr.map((z) => { const a = wS(z), b = open(z) ? S.halfAt(z, ySill + 0.03) - 0.04 : wall(z) + 0.004; return [[a - 0.002, ySill - 0.03], [a, ySill], [lerp(a, b, 0.5), ySill + 0.004], [b, ySill], [b + 0.006, ySill - 0.04]].map(([x, y]) => [s * x, y, z]); });
pl.grid(rows, s < 0, (k, m) => [0.5, 0.78, 0.86, 0.74, 0.5][m] * DIM);
const zm = (d0 + d1) / 2, xm = (wS(zm) + S.halfAt(zm, ySill + 0.03) - 0.04) / 2; sat.step = [9, 9]; sat.block(0.055, d0 - d1 - 0.22, 0.004, [s * xm, ySill + 0.005, zm], { rx: PI / 2, e: 0.002, r: 0.012, col: 0.55 });
for (let k = 0; k < 9; k++) sat.block(0.04, 0.006, 0.003, [s * xm, ySill + 0.008, lerp(d1 + 0.16, d0 - 0.16, k / 8)], { rx: PI / 2, e: 0.001, col: 0.8 });
}
const wallStrip = (s, za, zb, n, lo, shade) => {
const rows = range(n + 1, (k) => { const z = lerp(za, zb, k / n), y0 = lo(z), y1 = belt(z) - 0.004, w = wall(z); return [[w - 0.01, y0, 0.5], [w, y0 + 0.03, 0.62], [w + 0.004, lerp(y0, y1, 0.35), 0.74], [w + 0.004, lerp(y0, y1, 0.75), 0.8], [w, y1 - 0.02, 0.86], [w - 0.012, y1, 0.95], [w + 0.01, y1 + 0.006, 0.6]].map(([x, y, c]) => [s * x, y, z, c]); });
vy.grid(rows, s < 0, (k, m) => rows[k][m][3] * shade * DIM);
};
const lowQ = (z) => lerp(yF + 0.105, yP, rise(z)) + (z < zP0 ? hump(wall(z), z) : 0) - 0.012;
if (SOFT) for (const s of side === 0 ? [1, -1] : [1]) {
vy.step = [1, 1];
wallStrip(s, zFW - 0.01, d0, 3, () => ySill - 0.01, 0.8);
wallStrip(s, d1, zB, 9, lowQ, 0.8);
wallStrip(s, d0, d1, 8, () => ySill + 0.006, 1);
const xw = (z) => s * (wall(z) + 0.004), dl = d0 - d1, zc = (d0 + d1) / 2, yb = belt(zc), ry = s > 0 ? -PI / 2 : PI / 2;
tw.step = [2, 2]; tw.block(dl - 0.2, 0.2, 0.012, [xw(zc) - s * 0.004, yb - 0.17, zc - 0.02], { ry, r: 0.03, e: 0.004, col: 0.9 });
const ar = range(9, (k) => { const z = lerp(d1 + 0.1, d0 - 0.2, k / 8), e = Math.sin(k / 8 * PI) ** 0.4, y = yb - 0.335 + 0.03 * (k / 8); return [[0, 0.03], [0.05 * e, 0.034], [0.066 * e, 0.012], [0.06 * e, -0.022], [0.02 * e, -0.045], [0, -0.05]].map(([dx, dy]) => [xw(z) - s * dx, y + dy * (0.5 + 0.5 * e), z]); });
vy.step = [1, 2]; vy.grid(ar, s > 0, (k, m) => [0.9, 1.15, 1.0, 0.7, 0.5, 0.4][m] * DIM);
vy.block(dl - 0.5, 0.11, 0.03, [xw(zc - 0.06) - s * 0.012, ySill + 0.1, zc - 0.06], { ry, r: 0.02, e: 0.006, col: 0.62 });
pl.step = [3, 3]; pl.lathe([xw(d0 - 0.17) - s * 0.002, ySill + 0.15, d0 - 0.17], [-s, 0, 0], [[0.085, 0], [0.085, 0.01], [0.07, 0.014], [0.062, 0.008], [0.04, 0.012], [0.02, 0.008], [0.001, 0.01]], { seg: 20, col: (k) => [0.8, 0.8, 0.9, 0.4, 0.55, 0.4, 0.5][k] * DIM, caps: false });
{ const c = [xw(d0 - 0.36), yb - 0.2, d0 - 0.36]; pl.step = [9, 9]; pl.lathe(c, [-s, 0, 0], [[0.026, 0], [0.026, 0.012], [0.02, 0.016], [0.001, 0.016]], { seg: 14, col: 0.9 * DIM, caps: false }); pl.block(0.016, 0.085, 0.008, [c[0] - s * 0.02, c[1] - 0.028, c[2] + 0.016], { ry, e: 0.003, r: 0.007, col: DIM }); pl.lathe([c[0] - s * 0.022, c[1] - 0.062, c[2] + 0.034], [-s, 0, 0], [[0.011, 0], [0.013, 0.012], [0.011, 0.028], [0.001, 0.03]], { seg: 10, col: 1.1 * DIM, caps: false }); }
sat.step = [9, 9]; sat.block(0.085, 0.02, 0.012, [xw(d0 - 0.2) - s * 0.012, yb - 0.3, d0 - 0.2], { ry, r: 0.008, e: 0.003, col: 0.6 });
}
if (SOFT && side !== 0) { vy.step = [1, 1]; wallStrip(-1, zFW - 0.01, d0, 3, () => ySill - 0.01, 0.8); }
if (FIXED) {
rb.step = [1, 1]; rb.grid([yF + 0.26, belt(zFW) - 0.2].map((y) => [1, 0.3, -0.3, -1].map((q) => [q * (wall(zFW) - 0.07), y, zFW + 0.004])), false, () => 0.9);
const prof = (x) => {
const cs = 1 - ss(0.1, 0.17, Math.abs(x)), zt = K.screen - 0.035, yc = yF + 0.37 - belt(zD);
return [[zt, -0.005, 0.5], [lerp(zt, zD, 0.5), 0.02, 0.8], [zD + 0.1, 0.03, 0.95], [zD + 0.035, 0.026, 1.1], [zD + 0.004, 0.006, 1.0], [zD - 0.004 * cs, -0.03, 0.8], [zD + 0.012 - 0.012 * cs, -0.13, 0.7], [lerp(zD + 0.05, zD + 0.006, cs), lerp(-0.2, -0.3, cs), 0.6], [lerp(zD + 0.1, zD + 0.012, cs), lerp(-0.235, yc, cs), 0.45], [lerp(zD + 0.2, zD + 0.1, cs), lerp(-0.25, yc - 0.01, cs), 0.3]];
};
const wDz = wall(zD), dx = [1, 0.8, 0.6, 0.4, 0.25, 0.17 / wDz, 0.1 / wDz, 0.03 / wDz], dq = [...dx, ...dx.slice().reverse().map((q) => -q)];
const drows = dq.map((q) => prof(q * wDz).map(([z, dy, c]) => [q * (wall(z) - 0.003), belt(z) + dy, z, c]));
pl.step = [2, 1]; pl.grid(drows, false, (k, m) => drows[k][m][3] * DIM * 0.92);
for (const e of [0, drows.length - 1]) { const r = drows[e], q = e ? -1 : 1; pl.fan([r[0][0] + q * 0.008, belt(zD) - 0.12, zD + 0.14], r.map((p) => [p[0], p[1], p[2]]), e > 0, 0.72 * DIM); pl.block(0.15, 0.085, 0.005, [r[0][0] + q * 0.006, belt(zD) - 0.1, zD + 0.115], { ry: PI / 2, r: 0.012, e: 0.002, col: 0.95 * DIM }); }
{ const hood = (z, h, w) => range(9, (i) => { const a = i / 8 * PI; return [sx + Math.cos(a) * w, belt(z) + 0.022 + Math.sin(a) * h, z]; }); pl.step = [1, 2]; pl.grid([hood(zD + 0.2, 0.004, 0.2), hood(zD + 0.1, 0.06, 0.2), hood(zD + 0.0, 0.078, 0.2), hood(zD - 0.012, 0.074, 0.195), hood(zD - 0.006, 0.058, 0.18), hood(zD + 0.06, 0.05, 0.175)], false, (k) => [0.7, 0.95, 1.1, 0.9, 0.4, 0.25][k] * DIM);
const gl = P.of('gloss'), di = P.of('dial'); gl.step = [9, 9]; gl.block(0.34, 0.052, 0.004, [sx, belt(zD) + 0.048, zD + 0.045], { e: 0.001, r: 0.02, col: 0.5 });
for (const q of [-1, 1]) { gl.lathe([sx + q * 0.075, belt(zD) + 0.047, zD + 0.04], [0, 0, -1], [[0.04, 0], [0.04, 0.006], [0.034, 0.007], [0.001, 0.004]], { seg: 16, col: 0.8, caps: false }); di.step = [9, 9]; di.block(0.003, 0.03, 0.002, [sx + q * 0.075 + 0.008, belt(zD) + 0.056, zD + 0.033], { rz: -0.7 * q, e: 0, col: 0.9 }); }
}
{ const gl = P.of('gloss'), f = (dy, dz = 0) => [0, belt(zD) + dy, zD - 0.006 + dz]; gl.step = [9, 9]; pl.step = [9, 9];
for (const q of [-1, 1]) { gl.block(0.1, 0.045, 0.008, add3(f(-0.065), [q * 0.062, 0, 0]), { r: 0.008, e: 0.002, col: 0.45 }); for (let k = 0; k < 3; k++) pl.block(0.088, 0.004, 0.012, add3(f(-0.065 + (k - 1) * 0.012, -0.004), [q * 0.062, 0, 0]), { e: 0.001, rx: 0.4, col: 0.75 }); }
gl.block(0.19, 0.055, 0.008, f(-0.14, 0.004), { r: 0.006, e: 0.002, col: 0.55 });
for (const q of [-1, 1]) pl.lathe(add3(f(-0.14, 0.0), [q * 0.075, 0, 0]), [0, 0, -1], [[0.012, 0], [0.011, 0.014], [0.001, 0.015]], { seg: 10, col: 0.95, caps: false });
sat.block(0.1, 0.012, 0.004, f(-0.14, -0.002), { e: 0.001, col: 0.45 });
for (const q of [-1, 0, 1]) pl.lathe(add3(f(-0.215, 0.006), [q * 0.058, 0, 0]), [0, 0, -1], [[0.019, 0], [0.017, 0.014], [0.001, 0.016]], { seg: 12, col: 0.9, caps: false });
pl.block(0.36, 0.13, 0.008, [-sx - 0.01, belt(zD) - 0.115, zD + 0.006], { r: 0.014, e: 0.003, rx: -0.1, col: 0.82 * DIM }); sat.block(0.05, 0.014, 0.006, [-sx - 0.01, belt(zD) - 0.065, zD - 0.002], { r: 0.004, e: 0.002, col: 0.5 });
}
{ const { c, ax, R } = L.wheel, [, u, w] = PGeo.frame(ax), at = (a, r, o = 0) => [0, 1, 2].map((j) => c[j] + (u[j] * Math.cos(a) + w[j] * Math.sin(a)) * r + ax[j] * o);
const le = P.of('leather'); le.step = [2, 9]; le.tube(range(33, (k) => at(k / 32 * TAU, R)), 0.0155, { seg: 8, caps: false, col: (k, m) => (0.75 + 0.35 * Math.cos((m / 8) * TAU + 2.4)) });
const down = [0, 1, 2].map((j) => ax[1] * ax[j] - (j === 1 ? 1 : 0)), aD = Math.atan2(dot(down, w), dot(down, u));
sat.step = [9, 9]; for (const a of [aD + PI / 2 + 0.12, aD - PI / 2 - 0.12, aD]) { const p0 = at(a, 0.04, -0.03), p1 = at(a, R - 0.008, 0), d = unit(sub(p1, p0)), n = unit(cross(d, ax)); sat.grid([0, 0.5, 1].map((t) => { const q = add3(p0, sub(p1, p0), t), hw = lerp(0.03, 0.017, t); return [add3(q, n, hw), add3(add3(q, n, hw * 0.4), ax, 0.01), add3(add3(q, n, -hw * 0.4), ax, 0.01), add3(q, n, -hw), add3(add3(q, n, -hw * 0.4), ax, -0.008), add3(add3(q, n, hw * 0.4), ax, -0.008), add3(q, n, hw)]; }), false, (k, m) => [0.3, 0.42, 0.42, 0.3, 0.2, 0.2, 0.3][m]); }
pl.step = [2, 3]; pl.lathe(add3(c, ax, -0.055), ax, [[0.05, 0], [0.066, 0.02], [0.07, 0.045], [0.06, 0.058], [0.03, 0.064], [0.001, 0.065]], { seg: 16, col: (k) => [0.5, 0.7, 0.9, 1, 0.9, 0.8][k] * DIM });
const zin = (zD + 0.06 - c[2]) / ax[2]; pl.lathe(add3(c, ax, zin), ax, [[0.06, 0], [0.058, -zin - 0.07], [0.05, -zin - 0.052]], { seg: 12, col: (k) => [0.45, 0.7, 0.6][k] * DIM, caps: false });
for (const q of [1, -1]) { const b = add3(c, ax, -0.1); pl.tube([add3(b, [q * 0.05, 0, 0]), add3(b, [q * 0.13, 0.004, -0.008]), add3(b, [q * 0.16, 0.006, -0.012])], (t) => 0.007 + (t > 0.7 ? 0.004 : 0), { seg: 6, col: 0.9 * DIM }); }
}
{ const st = P.of('iron'); st.step = [9, 9]; rb.step = [9, 9];
for (const [x, w, h, dz] of [[sx + 0.115, 0.055, 0.05, 0], [sx - 0.005, 0.07, 0.05, 0], [sx - 0.125, 0.045, 0.11, 0.03]]) {
const top = [x, belt(zD) - 0.26, zFW - 0.1], pad = [x, yF + 0.17 + (dz ? -0.02 : 0), zFW - 0.19 - dz];
st.tube([top, lerp3(top, pad, 0.5, [0, -0.02, -0.02]), pad], 0.008, { seg: 5, col: 0.7 }); rb.block(w, h, 0.012, pad, { rx: -0.5, r: 0.008, e: 0.003, col: 1.5 }); for (let k = -1; k <= 1; k++) rb.block(w - 0.012, 0.005, 0.016, add3(pad, [0, k * h * 0.28, k * h * 0.28 * -0.55]), { rx: -0.5, e: 0.001, col: 2.2 });
}
rb.block(0.07, 0.17, 0.012, [wS(zFW - 0.14) - 0.045, yF + 0.13, zFW - 0.15], { rx: -0.85, r: 0.01, e: 0.003, col: 1.4 });
}
}
if (SOFT) { const hc = 0.083, z1 = zD + 0.012, zh0 = zSh - 0.125, zl0 = zS + 0.02, zl1 = Math.max(zR0 + 0.02, zS - 0.26), yL = yF + 0.3;
const top = [[z1, yF + 0.37], [zSh + 0.16, yC + 0.02], [zSh + 0.115, yC], [zSh, yC], [zh0, yC], [zh0 - 0.03, yC - 0.018], [zl0 + 0.03, yC - 0.018], [zl0, yC + 0.0], [zl0 - 0.004, yL - 0.02], [zl1, yL - 0.02], [zl1 - 0.012, yL - 0.05], [zl1 - 0.02, yT(zl1) - 0.004]];
const rows = top.map(([z, y]) => { const yb = Math.min(y - 0.004, yT(z) - 0.004); return [[hc + 0.008, yb, 0.5], [hc + 0.004, lerp(yb, y, 0.5), 0.68], [hc, y - 0.008, 0.8], [hc - 0.008, y, 0.95], [0, y, 0.9], [-hc + 0.008, y, 0.95], [-hc, y - 0.008, 0.8], [-hc - 0.004, lerp(yb, y, 0.5), 0.68], [-hc - 0.008, yb, 0.5]].map(([x, yy, c]) => [x, yy, z, c]); });
pl.step = [1, 4]; pl.grid(rows, false, (k, m) => rows[k][m][3] * DIM);
const ld = P.of('leather'); ld.step = [2, 2]; const zl = range(7, (k) => lerp(zl0 - 0.008, zl1 + 0.004, k / 6));
ld.grid(zl.map((z, k) => { const e = Math.sin(k / 6 * PI) ** 0.35; return [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((q) => [q * (hc - 0.004), yL - 0.02 + (Math.abs(q) === 1 ? 0 : 0.008 + 0.022 * e * Math.cos(q * 1.35) ** 0.6), z]); }), false, (k, m) => (0.75 + 0.35 * Math.sin(k / 6 * PI) * Math.cos((m - 3) / 3 * 1.2)) * 0.9);
}
if (FIXED) { const ir = P.of('iron'); ir.step = [9, 9]; for (const sgx of [1, -1]) for (const z of [zP0 - 0.07, Math.max(zB + 0.1, zP0 - 0.62)]) { const c = [sgx * (xi - 0.09), yP + 0.004, z]; ir.block(0.04, 0.004, 0.03, c, { rx: PI / 2, e: 0.001, col: 0.7 }); ir.tube(range(9, (k) => add3(c, [Math.cos(k / 8 * PI) * 0.014, Math.sin(k / 8 * PI) * 0.016 + 0.002, 0])), 0.003, { seg: 5, col: 1 }); } }
return P;
}
const sharp = (a) => a.flatMap((p, i) => (i && i < a.length - 1 ? [p, p] : [p]));
const turned = (G, c, ax, prof, seg = 32) => { const q = sharp(prof); G.lathe(c, ax, q, { seg, caps: false, col: (k) => q[k][2] ?? 1 }); };
const sell = (c, u, v, a, b, n, N, f = () => 1) => range(N, (k) => { const g = k / N * TAU, cs = Math.cos(g), sn = Math.sin(g), q = f(g, k), x = Math.sign(cs) * Math.abs(cs) ** (2 / n) * a * q, y = Math.sign(sn) * Math.abs(sn) ** (2 / n) * b * q; return [0, 1, 2].map((j) => c[j] + u[j] * x + v[j] * y); });
export function shifter(C, lv = 0) {
const L = lay(C), P = new Part('shifter'), o = L.shift, X = [1, 0, 0], Z = [0, 0, 1], Y = [0, 1, 0];
const ax = unit([0.0, 1, -0.17]), [, au, av] = PGeo.frame(ax), up = (h) => add3(o, ax, h);
if (!lv) {
const H = 0.28, rk = 0.0265, pl = P.of('plastic'), ch = P.of('chrome');
pl.step = [2, 4]; turned(pl, o, Y, [[0.084, 0, 0.55], [0.083, 0.008, 0.8], [0.077, 0.0125, 1.25], [0.0685, 0.0115, 1.0], [0.065, 0.002, 0.45]]);
for (let q = 0; q < 4; q++) { const g = q * PI / 2, r = [Math.cos(g), 0, Math.sin(g)], t = [-Math.sin(g), 0, Math.cos(g)], rc = (d, w, y0, y1) => [[w, y0], [w, y1], [-w, y1], [-w, y0]].map(([a, y]) => [o[0] + r[0] * d + t[0] * a, o[1] + y, o[2] + r[2] * d + t[2] * a]), tab = [rc(0.08, 0.0105, 0.0005, 0.0092), rc(0.0868, 0.0105, 0.0005, 0.0092), rc(0.0876, 0.009, 0.0015, 0.008)]; pl.step = [9, 9]; loops(pl, tab, (k) => [0.6, 1.15, 0.9][k]); cap(pl, tab[2], false, 0.9); const nt = rc(0.0879, 0.0045, 0.0028, 0.0066); P.of('rubber').step = [9, 9]; P.of('rubber').grid([[nt[0], nt[3]], [nt[1], nt[2]]], false, () => 0.5); }
const NB = 28, NF = 4, n = NF * 6, base = add3(o, Y, 0.003), top = up(0.094), bt = P.of('boot'), env = (t) => Math.sin(Math.min(1, t * 1.15 + 0.08) * PI) ** 0.5, fold = (t) => Math.abs(Math.sin(t * PI * NF)) ** 0.75, wind = (t, g) => t + g / TAU / NF + 0.03 * Math.sin(3 * g + 1) * (1 - t);
const rows = range(n + 1, (k) => { const t = k / n, e = t ** 0.85, i = Math.floor(t * NF - 1e-6), c = lerp3(base, top, e, [0.0025 * Math.sin(i * 2.4) * env(t), -0.004 * fold(t) * (1 - t), 0.003 * Math.cos(i * 1.7) * env(t)]), a = lerp(0.0655, 0.0105, t ** 0.62), fo = (g) => (fold(wind(t, g)) - 0.35) * 0.0105 * env(t) * ss(0, 0.07, t) * lerp(1, 0.55, t);
return sell(c, unit(lerp3(X, au, e)), unit(lerp3(Z, av, e)), a, a, 2, NB, (g) => 1 + fo(g) / a); });
bt.step = [6, 4]; loops(bt, rows, (k, m) => { const t = k / n; return (0.42 + 1.15 * fold(wind(t, (m % NB) / NB * TAU)) ** 1.3) * lerp(0.85, 1.2, t); });
bt.step = [9, 9]; bt.lathe(up(0.09), ax, [[0.0105, 0], [0.0125, 0.002], [0.0125, 0.009], [0.0095, 0.011]], { seg: 14, col: 1.3, caps: false });
ch.step = [3, 2]; ch.lathe(up(0.08), ax, [[0.0085, 0], [0.0085, 0.03], [0.0062, 0.036], [0.0058, H - rk * 2 - 0.085], [0.0058, H - rk * 2 - 0.082]], { seg: 12, caps: false });
const st = P.of('steel'); st.step = [9, 9]; st.lathe(up(H - rk * 2 - 0.006), ax, [[0.009, 0], [0.009, 0.007]], { seg: 6, col: 0.8 });
const kc = up(H - rk), ft = 0.4; pl.step = [2, 3];
pl.lathe(kc, ax, [[0.0105, -rk * 0.955], ...range(13, (i) => { const a = lerp(-1.15, PI / 2 - ft, i / 12); return [Math.cos(a) * rk, Math.sin(a) * rk]; }), [Math.sin(ft) * rk - 0.0012, Math.cos(ft) * rk - 0.0002]], { seg: 24, col: (k) => 0.85 + 1.1 * ss(5, 13, k), caps: false });
const yk = Math.cos(ft) * rk - 0.0006, kt = add3(kc, ax, yk), mk = P.of('mark'); pl.step = [9, 9]; pl.fan(kt, range(24, (i) => add3(add3(kt, au, Math.cos(i / 24 * TAU) * (Math.sin(ft) * rk - 0.0012)), av, Math.sin(i / 24 * TAU) * (Math.sin(ft) * rk - 0.0012))), false, 0.5);
mk.step = [9, 9]; const bar = (x0, z0, x1, z1) => { const a = add3(add3(kt, au, x0), av, z0), b = add3(add3(kt, au, x1), av, z1), d = unit(sub(b, a)), nn = cross(ax, d); mk.grid([a, b].map((p) => [add3(add3(p, nn, 0.0007), ax, 0.0004), add3(add3(p, nn, -0.0007), ax, 0.0004)]), false, () => 0.85); };
for (const x of [-0.0048, 0, 0.0048]) bar(x, -0.005, x, 0.005); bar(-0.0048, 0, 0.0048, 0);
} else {
const H = 0.152, al = P.of('alu'), le = P.of('leather'), sti = P.of('stitch'), st = P.of('steel'), vi = P.of('violet');
P.of('rubber').step = [9, 9]; P.of('rubber').lathe(o, Y, [[0.081, 0], [0.081, 0.002], [0.05, 0.002]], { seg: 32, col: 1.2, caps: false });
al.step = [2, 4]; turned(al, add3(o, Y, 0.002), Y, [[0.0785, 0, 0.75], [0.0785, 0.0065, 0.9], [0.0755, 0.0105, 1], [0.0645, 0.0105, 0.95], [0.0625, 0.0125, 0.7], [0.0625, 0.018, 0.85], [0.0595, 0.021, 1], [0.0545, 0.021, 1], [0.052, 0.0185, 0.75], [0.052, 0.008, 0.45]]);
for (let k = 0; k < 4; k++) { const g = PI / 4 + k * PI / 2, c = [o[0] + Math.cos(g) * 0.07, o[1] + 0.0125, o[2] + Math.sin(g) * 0.07]; st.step = [9, 9]; st.lathe(c, Y, [[0.0062, 0], [0.0062, 0.0055], [0.0052, 0.0065], [0.0032, 0.0065], [0.003, 0.003]], { seg: 10, col: (i) => [0.5, 0.6, 0.75, 0.6, 0.25][i], caps: false }); }
const NB = 32, n = 12, base = add3(o, Y, 0.016), top = up(0.056), sag = (t) => 0.006 * Math.sin(t ** 0.75 * PI);
const sec = (t) => { const e = t ** 0.9, c = lerp3(base, top, e, [0, 0, 0.004 * Math.sin(t * PI)]), a = lerp(0.052, 0.0155, t ** 0.8) + sag(t), u = unit(lerp3(X, au, e)), v = unit(lerp3(Z, av, e)); return { c, u, v, a, n: lerp(2.9, 2.2, t) }; };
const rows = range(n + 1, (k) => { const s = sec(k / n); return sell(s.c, s.u, s.v, s.a, s.a, s.n, NB); });
le.step = [3, 4]; loops(le, rows, (k, m) => { const d = Math.abs(((m + 4) % 8) - 4) / 4; return (0.85 + 0.5 * Math.sin(k / n * PI) ** 0.5) * (0.55 + 0.45 * ss(0, 0.5, 1 - d) + 0.0) * lerp(0.85, 1.1, k / n); });
sti.step = [9, 9];
for (let q = 0; q < 4; q++) for (const sg of [-1, 1]) for (let i = 0; i < 9; i++) {
const pt = (t) => { const s = sec(t), g = PI / 4 + q * PI / 2 + sg * 0.085 / (0.3 + s.a * 12), cs = Math.cos(g), sn = Math.sin(g), x = Math.sign(cs) * Math.abs(cs) ** (2 / s.n) * (s.a + 0.0012), y = Math.sign(sn) * Math.abs(sn) ** (2 / s.n) * (s.a + 0.0012); return [0, 1, 2].map((j) => s.c[j] + s.u[j] * x + s.v[j] * y); };
const t0 = 0.06 + i * 0.098, a = pt(t0), b = pt(t0 + 0.058), d = unit(sub(b, a)), s0 = sec(t0 + 0.03), out = unit(sub(lerp3(a, b, 0.5), s0.c)), w = unit(cross(d, out));
sti.grid([a, b].map((p) => [add3(p, w, 0.0011), add3(add3(p, out, 0.0012), w, 0), add3(p, w, -0.0011)]), false, () => 1.15);
}
al.step = [9, 9]; turned(al, up(0.052), ax, [[0.0165, 0, 0.7], [0.019, 0.002, 1], [0.019, 0.008, 1], [0.0165, 0.0105, 0.85], [0.0125, 0.0105, 0.6]], 20);
const lp = [[0.0115, 0.06], [0.0115, 0.066]]; for (let k = 0; k < 3; k++) { const h = 0.067 + k * 0.006; lp.push([0.0098, h], [0.0098, h + 0.0025], [0.0115, h + 0.004]); } lp.push([0.0115, H - 0.058], [0.0095, H - 0.055]);
st.step = [3, 3]; st.lathe(o, ax, lp, { seg: 14, caps: false, col: (k) => (lp[k][0] < 0.011 ? 0.6 : 1) });
const rK = 0.0225, k0 = H - 0.066, flute = (g) => 1 - 0.035 * (0.5 - 0.5 * Math.cos(g * 10)) , kp = [[0.0125, 0, 0.6, 0], [0.0195, 0.002, 0.9, 0], [rK, 0.006, 1, 0], [rK, 0.011, 1, 0], [rK, 0.0145, 1, 1], [rK, 0.0385, 1, 1], [rK, 0.042, 1, 0], [rK, 0.0445, 1, 0], [rK, 0.0555, 1, 0], [rK, 0.0615, 1.05, 0], [rK - 0.003, 0.0655, 1.15, 0], [0.0125, 0.066, 0.95, 0]];
const kA = sharp(kp.slice(0, 8)), kB = sharp(kp.slice(8)); al.step = [2, 4];
loops(al, kA.map(([r, h, , fl]) => sell(up(k0 + h), au, av, r, r, 2, 40, (g) => (fl ? flute(g) : 1))), (k, m) => kA[k][2] * (kA[k][3] ? 0.72 + 0.28 * (0.5 + 0.5 * Math.cos(m / 40 * TAU * 10)) : 1));
loops(al, kB.map(([r, h, , fl]) => sell(up(k0 + h), au, av, r, r, 2, 40, (g) => (fl ? flute(g) : 1))), (k, m) => kB[k][2] * (kB[k][3] ? 0.72 + 0.28 * (0.5 + 0.5 * Math.cos(m / 40 * TAU * 10)) : 1));
vi.step = [9, 4]; vi.lathe(up(k0 + 0.0445), ax, [[rK - 0.0005, 0], [rK + 0.0012, 0.0012], [rK + 0.0012, 0.0098], [rK - 0.0005, 0.011]], { seg: 40, caps: false });
al.step = [9, 9]; al.lathe(up(k0 + 0.066), ax, [[0.0125, 0], [0.0095, 0.0005], [0.0085, 0.0002], [0.0052, 0.0007], [0.0042, 0.0004], [0.0005, 0.0009]], { seg: 20, caps: false, col: (k) => [0.9, 1.15, 0.7, 1.15, 0.7, 1.1][k] });
}
return P;
}
function pad(secs, T, ns = 4, nb = 4) {
return secs.map((s) => {
const at = (X, Y) => [0, 1, 2].map((j) => s.c[j] + s.ex[j] * X + s.en[j] * Y), o = [], wb = s.wb ?? s.w, sw = s.sw ?? 0.012, bow = s.bow ?? 0, y1 = s.f(1), y0 = s.f(-1);
for (const t of T) o.push(at(t * s.w, s.f(t)));
for (let j = 1; j < ns; j++) { const a = j / ns * PI, k = (1 - Math.cos(a)) / 2; o.push(at(lerp(s.w, wb, k) + sw * Math.sin(a), lerp(y1, -s.d, k))); }
for (let i = 0; i <= nb; i++) { const u = 1 - 2 * i / nb; o.push(at(u * wb, -s.d - bow * (1 - u * u))); }
for (let j = ns - 1; j >= 1; j--) { const a = j / ns * PI, k = (1 - Math.cos(a)) / 2; o.push(at(-(lerp(s.w, wb, k) + sw * Math.sin(a)), lerp(y0, -s.d, k))); }
return o;
});
}
const mid = (row) => [0, 1, 2].map((j) => row.reduce((s, p) => s + p[j], 0) / row.length);
const roll = (row, dir, r, n = 3) => { const c = mid(row); return range(n, (k) => { const a = (k + 1) / n * PI / 2 * 0.97, sh = r * (1 - Math.cos(a)); return row.map((p) => { const v = sub(p, c), l = Math.hypot(...v) || 1; return add3(add3(c, v, Math.max(l - sh, l * 0.1) / l), dir, r * Math.sin(a)); }); }); };
function sheet(G, rows, r0, r1, c0, c1, col, skip) {
const R = rows.slice(r0, r1 + 1).map((r) => [...r, r[0]].slice(c0, c1 + 1)), i0 = G.i.length, M = c1 - c0; G.grid(R, false, (k, m) => col(k + r0, m + c0));
if (skip) { const keep = []; for (let k = 0; k < r1 - r0; k++) for (let m = 0; m < M; m++) if (!skip(k + r0, m + c0)) for (let j = 0; j < 6; j++) keep.push(G.i[i0 + (k * M + m) * 6 + j]); G.i.length = i0; for (const v of keep) G.i.push(v); }
}
const cap = (G, row, flip, col) => G.fan(mid(row), row, flip, col);
function flecks(P, rows, kA, np, per, m0, m1, nrm, n, seed) {
let sd = seed; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const S = (kf, mf) => { const k = clamp(Math.floor(kf), 0, rows.length - 2), m = clamp(Math.floor(mf), m0, m1 - 1), a = kf - k, b = mf - m; return lerp3(lerp3(rows[k][m], rows[k][m + 1], b), lerp3(rows[k + 1][m], rows[k + 1][m + 1], b), a); };
for (let i = 0; i < n; i++) {
const kf = kA + per * (i % np) + lerp(0.7, per - 0.7, rnd()), mf = lerp(m0 + 0.2, m1 - 0.2, rnd()), th = rnd() * PI, G = P.of(['stripe', 'stitch', 'mark'][i % 3]), sh = [0.4, 0.3, 0.3][i % 3];
const c = S(kf, mf), dk = sub(S(kf + 0.05, mf), c), dm = sub(S(kf, mf + 0.05), c), lk = Math.hypot(...dk) / 0.05, lm = Math.hypot(...dm) / 0.05; let nn = unit(cross(dk, dm)); if (dot(nn, nrm) < 0) nn = nn.map((v) => -v);
const len = 0.008, pts = [-1, 0, 1].map((e) => S(kf + e * Math.cos(th) * len / lk, mf + e * Math.sin(th) * len / lm)), w = unit(cross(nn, unit(sub(pts[2], pts[0]))));
G.step = [9, 9]; G.grid(pts.map((p) => [add3(add3(p, nn, 0.0012), w, 0.0019), add3(add3(p, nn, 0.0012), w, -0.0019)]), false, () => sh);
}
}
function rails(P, lv, yTop) {
const st = P.of(lv ? 'satin' : 'steel'), ir = P.of('iron'), bo = P.of('steel'), q0 = 0.185;
for (const q of [q0, -q0]) {
ir.step = [9, 9]; for (const z of [0.42, -0.085]) { ir.block(0.052, 0.07, 0.007, [q, 0.0045, z], { rx: PI / 2, r: 0.01, e: 0.002, col: 0.75 }); bo.step = [9, 9]; bo.bolt([q, 0.008, z + (z > 0 ? 0.018 : -0.018)], [0, 1, 0], 0.0065, 0.85); }
st.step = [2, 1]; st.block(0.036, 0.024, 0.47, [q, 0.02, 0.167], { r: 0.004, e: 0.003, col: lv ? 0.55 : 0.6 });
st.block(0.026, 0.02, 0.4, [q, 0.04, 0.165], { r: 0.003, e: 0.003, col: lv ? 0.8 : 0.82 });
if (!lv) for (const z of [0.02, 0.3]) ir.block(0.028, yTop - 0.045, 0.045, [q, (yTop + 0.05) / 2, z], { e: 0.003, col: 0.6 });
}
if (!lv) { const ch = P.of('steel'); ch.step = [9, 9]; ch.tube([[-q0, 0.05, 0.34], [-q0 + 0.01, 0.05, 0.43], [-0.1, 0.055, 0.47], [0.1, 0.055, 0.47], [q0 - 0.01, 0.05, 0.43], [q0, 0.05, 0.34]], 0.0055, { seg: 6, smooth: 20, col: 0.9 }); }
}
function seatFactory(P, L) {
const cl = P.of('cloth0'), ve = P.of('velour'), pl = P.of('plastic'), ch = P.of('chrome'), X = [1, 0, 0];
const kH = clamp((L.roof - 0.05 - L.yF) / 1.03, 0.84, 1), T = [-1, -0.93, -0.82, -0.7, -0.61, -0.56, -0.3, 0, 0.3, 0.56, 0.61, 0.7, 0.82, 0.93, 1], nt = 14, i0 = 5, i1 = 9, ns = 4, nb = 4, M = nt + nb + 2 * ns;
const bol = (a, H) => H * ss(0.6, 0.82, a) * (1 - 0.28 * ss(0.84, 1, a));
const face = (H, p) => (t) => { const a = Math.abs(t); return a <= 0.57 ? -0.003 + 0.011 * p * (1 - 0.25 * (a / 0.57) ** 2) : bol(a, H); };
const shade = (p, k0 = 1) => (k, m) => { const z = m <= nt ? 0 : m <= nt + ns ? 1 : m <= nt + ns + nb ? 2 : 1; if (z === 2) return 0.5 * k0; if (z === 1) { const j = m <= nt + ns ? m - nt : M - m; return lerp(0.92, 0.6, j / ns) * k0; } const a = Math.abs(T[m]); return (a <= 0.57 ? 0.62 + 0.42 * p[k] : a < 0.65 ? 0.55 : 0.78 + 0.3 * ss(0.62, 0.82, a) - 0.1 * ss(0.86, 1, a)) * k0; };
const pleats = (s0, s1, n, per = 4) => { const o = []; for (let k = 0; k < n; k++) for (let j = 0; j < per; j++) { const u = j / per; o.push([lerp(s0, s1, (k + u) / n), Math.sin(u * PI) ** 0.55]); } o.push([s1, 0]); return o; };
{ const yt = (z) => 0.262 + 0.08 * z, en = unit([0, 1, -0.08]), list = [[-0.06, 0.5], [-0.045, 0.5], [-0.03, 0.5], [-0.015, 0.4], ...pleats(0.0, 0.4, 5), [0.425, 0.75], [0.445, 0.8]];
const secs = list.map(([z, p]) => ({ c: [0, yt(z), z], ex: X, en, w: 0.243 - 0.012 * ss(0.2, 0.45, z), d: 0.15 + 0.02 * ss(0.3, 0, z), f: face(0.03 + 0.008 * ss(0.3, 0.05, z), p), sw: 0.014, bow: -0.006 })), p = list.map((e) => e[1]);
let rows = pad(secs, T, ns, nb); const nr = rows.length, fr = roll(rows[nr - 1], unit([0, -0.42, 1]), 0.078, 5); rows = [...rows, ...fr]; for (let k = 0; k < 5; k++) p.push(0.8);
const sh = shade(p), col = (k, m) => sh(k, m) * (k >= nr ? lerp(1.05, 0.6, (k - nr + 1) / 5) : 1) * lerp(0.72, 1, ss(-0.06, 0.08, list[Math.min(k, nr - 1)][0]));
cl.step = [4, 2]; sheet(cl, rows, 0, rows.length - 1, 0, i0, col); sheet(cl, rows, 0, rows.length - 1, i1, M, col); cl.step = [9, 2]; sheet(cl, rows, nr - 1, rows.length - 1, i0, i1, col);
ve.step = [4, 2]; sheet(ve, rows, 0, nr - 1, i0, i1, col); flecks(P, rows, 4, 5, 4, i0, i1, [0, 1, 0], 60, 7);
cl.step = [9, 9]; cap(cl, rows[rows.length - 1], false, 0.58); cap(cl, rows[0], true, 0.4);
}
const h0 = [0, 0.2, -0.035], rec = 0.37, b = [0, Math.cos(rec), -Math.sin(rec)], n = [0, Math.sin(rec), Math.cos(rec)], Lb = 0.62 * kH;
{ const list = [[0.0, 0.4], [0.025, 0.5], [0.045, 0.6], [0.06, 0.5], ...pleats(0.07, 0.5 * kH, 5), [0.53 * kH, 0.5], [0.565 * kH, 0.55], [Lb - 0.03, 0.55]];
const secs = list.map(([s, p]) => ({ c: add3(add3(h0, b, s), n, 0.05 + 0.012 * Math.sin(clamp(s / 0.36, 0, 1) * PI)), ex: X, en: n, w: 0.238 + 0.008 * ss(0, 0.16, s) - 0.02 * ss(0.3, Lb, s), d: lerp(0.14, 0.085, s / Lb), f: s > 0.5 * kH + 0.001 ? ((H) => (t) => bol(Math.abs(t), H) + 0.004)(0.02) : face(lerp(0.04, 0.024, s / Lb), p), sw: 0.013, bow: 0.012 })), p = list.map((e) => e[1]);
let rows = pad(secs, T, ns, nb); const nr = rows.length, iy = list.findIndex(([s]) => s >= 0.5 * kH - 1e-6), tr = roll(rows[nr - 1], b, 0.05, 4); rows = [...rows, ...tr]; for (let k = 0; k < 4; k++) p.push(0.75);
const sh = shade(p), col = (k, m) => (k > iy && m > i0 && m < i1 ? 0.95 : sh(k, m)) * (k >= nr ? lerp(1.08, 0.8, (k - nr + 1) / 4) : 1) * lerp(0.62, 1, ss(0, 0.12, list[Math.min(k, nr - 1)][0]));
cl.step = [4, 2]; sheet(cl, rows, 0, rows.length - 1, 0, i0, col); sheet(cl, rows, 0, rows.length - 1, i1, M, col); sheet(cl, rows, iy, rows.length - 1, i0, i1, col);
ve.step = [4, 2]; sheet(ve, rows, 0, iy, i0, i1, col); flecks(P, rows, 4, 5, 4, i0, i1, n, 60, 23);
cl.step = [9, 9]; cap(cl, rows[rows.length - 1], false, 0.8); cap(cl, rows[0], true, 0.4);
const pk = P.of('vinyl'), at = (s, x, o) => add3(add3(add3(h0, b, s), n, 0.05 - lerp(0.14, 0.085, s / Lb) - 0.012 * (1 - (x / 0.2) ** 2) - o), X, x); pk.step = [9, 9];
pk.grid([0.08, 0.1, 0.2, 0.3, 0.32].map((s, i) => [-0.17, -0.1, 0, 0.1, 0.17].map((x) => at(s, x * (i === 0 || i === 4 ? 0.94 : 1), i === 0 ? 0.002 : i === 4 ? 0.004 : 0.012 + 0.006 * (1 - (x / 0.17) ** 2)))), false, (k) => [1.1, 1.5, 1.7, 1.6, 1.0][k]);
}
{ const top = add3(add3(h0, b, Lb + 0.018), n, 0.0), hb = unit(add3(b, n, 0.16)), hn = unit(cross(X, hb)), hc = add3(add3(top, hb, 0.135), n, 0.02), us = [-1, -0.5, 0, 0.5, 1];
const secs = us.map((u) => ({ c: add3(add3(hc, hb, u * 0.06), hn, 0.045 - 0.006 * u * u), ex: X, en: hn, w: 0.128 - 0.004 * u * u, d: 0.095 - 0.004 * u * u, f: (t) => 0.014 * (1 - t * t), sw: 0.016, bow: 0.012 }));
const Th = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1], body = pad(secs, Th, 4, 3), lo = roll(body[0], [-hb[0], -hb[1], -hb[2]], 0.036, 4).reverse(), hi = roll(body[body.length - 1], hb, 0.038, 4), rows = [...lo, ...body, ...hi], nr = rows.length;
cl.step = [3, 3]; sheet(cl, rows, 0, nr - 1, 0, 6 + 3 + 8, (k, m) => (m <= 6 ? 0.85 + 0.22 * (1 - Math.abs(Th[m])) : m > 10 && m < 13 ? 0.6 : 0.78) * lerp(0.7, 1.08, k / (nr - 1)));
cap(cl, rows[0], true, 0.55); cap(cl, rows[nr - 1], false, 1);
for (const q of [0.062, -0.062]) { const a = add3(add3(top, X, q), n, 0.0); ch.step = [9, 9]; ch.tube([add3(a, b, -0.03), add3(a, hb, 0.075)], 0.0058, { seg: 8, caps: false }); pl.step = [9, 9]; pl.lathe(add3(a, b, -0.004), b, [[0.014, 0], [0.014, 0.006], [0.0095, 0.009], [0.006, 0.009]], { seg: 10, col: 0.9, caps: false }); }
}
for (const q of [1, -1]) {
pl.step = [9, 9]; pl.block(0.4, 0.085, 0.02, [q * 0.25, 0.138, 0.15], { ry: PI / 2, r: 0.035, e: 0.006, col: q > 0 ? 0.8 : 0.6 });
pl.step = [3, 3]; pl.lathe([q * 0.249, h0[1] + 0.012, h0[2] + 0.004], [q, 0, 0], [[0.058, 0], [0.056, 0.012], [0.04, 0.02], [0.016, 0.022], [0.001, 0.022]], { seg: 16, col: (k) => [0.6, 0.85, 1, 0.8, 0.8][k] * (q > 0 ? 1 : 0.7), caps: false });
}
pl.step = [9, 9]; pl.block(0.17, 0.03, 0.014, [0.277, 0.19, 0.075], { ry: PI / 2, rz: 0, rx: 0, r: 0.012, e: 0.004, col: 1.15 }); pl.block(0.05, 0.036, 0.02, [0.28, 0.192, 0.15], { ry: PI / 2, r: 0.012, e: 0.005, col: 1.3 });
rails(P, 0, 0.115);
}
function seatBucket(P, L) {
const cl = P.of('cloth2'), sp = P.of('stripe'), cb = P.of('cfibre'), al = P.of('alu'), X = [1, 0, 0];
const kH = clamp((L.roof - 0.05 - L.yF) / 0.98, 0.84, 1), sy = (y) => (y > 0.2 ? 0.2 + (y - 0.2) * kH : y);
const K = [[0.46, 0.2, 0.214, 0.05, 0.036], [0.31, 0.184, 0.226, 0.1, 0.042], [0.14, 0.158, 0.228, 0.1, 0.048], [0.02, 0.15, 0.222, 0.085, 0.052], [-0.062, 0.2, 0.218, 0.15, 0.052], [-0.108, 0.32, 0.2, 0.125, 0.048], [-0.158, 0.49, 0.2, 0.085, 0.044], [-0.205, 0.67, 0.268, 0.165, 0.044], [-0.232, 0.82, 0.2, 0.06, 0.04], [-0.243, 0.945, 0.15, 0.04, 0.036]];
const cat = (a, i, t) => { const p = (k) => K[clamp(k, 0, K.length - 1)][a], p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2); return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
const at = (u) => { const g = clamp(u, 0, 1) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(g)), t = g - i; return [0, 1, 2, 3, 4].map((a) => cat(a, i, t)); };
const T = [-1, -0.92, -0.8, -0.66, -0.52, -0.3, -0.1, 0.1, 0.3, 0.52, 0.66, 0.8, 0.92, 1], nt = 13, s0 = 5, s1 = 8, ns = 4, nb = 4, M = nt + nb + 2 * ns;
const NQ = 12, U0 = 0.03, U1 = 0.755, us = []; for (let k = 0; k < NQ; k++) for (let j = 0; j < 3; j++) us.push([lerp(U0, U1, (k + j / 3) / NQ), Math.sin(j / 3 * PI) ** 0.5]); us.push([U1, 0]); for (const u of [0.775, 0.795, 0.817, 0.84, 0.87, 0.91, 0.95, 0.98]) us.push([u, 0.6]); us.unshift([0.0, 0.6], [0.01, 0.6], [0.02, 0.5]);
const secs = us.map(([u, p]) => { const [z, y, w, wing, d] = at(u), e = 0.004, [z1, y1] = at(u + e), [z0, y0] = at(u - e), tz = z1 - z0, ty = sy(y1) - sy(y0), l = Math.hypot(tz, ty) || 1, en = [0, -tz / l, ty / l];
return { c: [0, sy(y), z], ex: X, en, w, d, wb: w * lerp(0.95, 0.86, ss(0.4, 0.6, u)), sw: 0.01, bow: 0.02, f: (t) => { const a = Math.abs(t); return wing * ss(0.5, 1, a) ** 1.25 + (a < 0.5 ? 0.007 * p * (1 - (a / 0.5) ** 2) : 0); }, wing }; });
const body = pad(secs, T, ns, nb), fr = roll(body[0], unit([0, -0.5, 1]), 0.03, 3).reverse(), tp = roll(body[body.length - 1], unit([0, 1, -0.12]), 0.05, 4), rows = [...fr, ...body, ...tp], nr = rows.length, o = fr.length;
const uOf = (k) => us[clamp(k - o, 0, us.length - 1)][0], pOf = (k) => us[clamp(k - o, 0, us.length - 1)][1], iS = o + us.findIndex(([u]) => u >= U1 - 1e-6), iT = o + us.length - 1;
const kOf = (u) => o + us.reduce((b, e, i) => (Math.abs(e[0] - u) < Math.abs(us[b][0] - u) ? i : b), 0), kS = kOf(0.795), kL = kOf(0.345);
const slots = [[kS, kS + 1, 4, 5], [kS, kS + 1, 8, 9], [kL, kL + 2, 2, 3], [kL, kL + 2, 10, 11]], inSlot = (k, m) => slots.some(([a, b2, c, d]) => k >= a && k < b2 && m >= c && m < d);
const col = (k, m) => {
if (m > nt && m < M) { const j = m <= nt + ns ? m - nt : m >= nt + ns + nb ? M - m : ns; return lerp(1.25, 0.7, j / ns) * lerp(0.75, 1, ss(0, 0.5, uOf(k))); }
const a = Math.abs(T[clamp(m, 0, nt)] ?? 1), w = ss(0.5, 1, a); return (a < 0.5 ? 0.8 + 0.5 * pOf(k) : 0.75 + 1.0 * w) * (k < o ? lerp(0.6, 1, k / o) : 1) * (k > nr - 5 ? 1.1 : 1);
};
cl.step = [3, 2]; sheet(cl, rows, 0, nr - 1, 0, s0 - 1, col, inSlot); sheet(cl, rows, 0, nr - 1, s1 + 1, nt, col, inSlot); cl.step = [3, 1]; sheet(cl, rows, 0, nr - 1, s0 - 1, s0, col, inSlot); sheet(cl, rows, 0, nr - 1, s1, s1 + 1, col, inSlot); cl.step = [3, 3]; sheet(cl, rows, iT, nr - 1, s0, s1, col); sheet(cl, rows, 0, o, s0, s1, col);
sp.step = [3, 3]; sheet(sp, rows, o, iT, s0, s1, (k, m) => (0.5 + 0.34 * pOf(k)) * (m === s0 || m === s1 ? 0.8 : 1) * lerp(0.8, 1, ss(0.25, 0.5, Math.abs(uOf(k) - 0.36))));
cb.step = [3, 2]; sheet(cb, rows, 0, nr - 1, nt, M, col);
cap(cb, rows[0], true, 0.8); cl.step = [9, 9]; cap(cl, rows[nr - 1], false, 1.2);
for (const [a, b2, c, d] of slots) {
const R = rows.map((r) => [...r, r[0]]), ring = [...range(b2 - a + 1, (i) => R[a + i][c]), ...range(b2 - a + 1, (i) => R[b2 - i][d])], m0 = mid(ring), nn = unit(cross(sub(ring[1], ring[0]), sub(ring[ring.length - 1], ring[0])));
const sgn = dot(nn, secs[clamp(a - o, 0, secs.length - 1)].en) > 0 ? -1 : 1, out = nn.map((v) => -sgn * v), e1 = sub(R[b2][c], R[a][c]), e2 = sub(R[a][d], R[a][c]), l1 = Math.hypot(...e1) / 2, l2 = Math.hypot(...e2) / 2, U = unit(l1 >= l2 ? e1 : e2), V = unit(cross(out, U)), A = Math.max(l1, l2), B = Math.min(l1, l2);
const stad = (a2, b3, h) => { const o2 = [], sl = Math.max(a2 - b3, 0); for (const e of [1, -1]) for (let i = 0; i <= 6; i++) { const g = -PI / 2 + i / 6 * PI; o2.push(add3(add3(add3(m0, U, e * (sl + b3 * Math.cos(g))), V, e * b3 * Math.sin(g)), out, h)); } return o2; };
al.step = [9, 9]; loops(al, [stad(A + 0.012, B + 0.012, -0.002), stad(A + 0.012, B + 0.012, 0.003), stad(A + 0.008, B + 0.008, 0.0058), stad(A + 0.001, B + 0.001, 0.0058), stad(A * 0.93, B * 0.84, 0.0035), stad(A * 0.93, B * 0.84, -0.012)], (k) => [0.55, 0.85, 1.1, 1.1, 0.8, 0.35][k]);
const dk = P.of('rubber'); dk.step = [9, 9]; dk.grid([ring.map((p) => lerp3(p, m0, 0)), ring.map((p) => add3(lerp3(p, m0, 0.3), nn, sgn * 0.02))].map((r) => [...r, r[0]]), false, (k) => (k ? 0.3 : 0.7)); dk.fan(add3(m0, nn, sgn * 0.02), ring.map((p) => add3(lerp3(p, m0, 0.3), nn, sgn * 0.02)), false, 0.25);
}
for (const q of [1, -1]) {
const x = q * 0.229, al = P.of('satin'); al.step = [9, 9];
al.plate([[0.33, 0.055], [0.33, 0.1], [0.27, 0.165], [0.02, 0.165], [-0.06, 0.1], [-0.06, 0.055]].map(([z, y]) => [x - q * 0.003, y, z]), [q * 0.006, 0, 0], 0.95, 0.0015);
al.block(0.05, 0.4, 0.005, [q * 0.21, 0.053, 0.135], { rx: PI / 2, e: 0.001, col: 0.8 });
const bo = P.of('steel'); bo.step = [9, 9]; for (const [z, y] of [[0.25, 0.137], [0.14, 0.137], [0.03, 0.137]]) bo.bolt([x + q * 0.003, y, z], [q, 0, 0], 0.0075, 0.8); for (const z of [0.3, -0.03]) bo.bolt([q * 0.2, 0.0555, z], [0, 1, 0], 0.006, 0.8);
const dk = P.of('gloss'); dk.step = [9, 9]; dk.block(0.07, 0.014, 0.002, [x + q * 0.0035, 0.09, 0.2], { ry: PI / 2, r: 0.007, e: 0, col: 0.3 }); dk.block(0.07, 0.014, 0.002, [x + q * 0.0035, 0.09, 0.06], { ry: PI / 2, r: 0.007, e: 0, col: 0.3 });
}
rails(P, 1, 0.055);
}
function oneSeat(P, C, lv, side) {
const L = lay(C), m = marks(P), s = side < 0 ? -1 : 1; (lv ? seatBucket : seatFactory)(P, L);
for (const k of Object.keys(P.g)) if (!m[k]) m[k] = [0, 0];
move(P, m, (x, y, z) => [s * (L.sx + x), L.yF + y, L.zS + z], s < 0);
}
export function seat(C, lv = 0, side = 1) { const P = new Part('seat'); oneSeat(P, C, lv, side); return P; }
export function seats(C, lv = 0) { const P = new Part('seats'); oneSeat(P, C, lv, 1); oneSeat(P, C, lv, -1); return P; }
function bottle(P, xb) {
const R = 0.089, Z = [0, 0, 1], c = [xb, 0, 0], bl = P.of('bottle'), ch = P.of('chrome'), br = P.of('brass'), al = P.of('alu'), gl = P.of('gloss');
bl.step = [2, 4]; bl.lathe(c, Z, [[0.001, -0.25], [0.04, -0.252], [0.066, -0.262], [0.079, -0.262], [0.086, -0.254], [R, -0.238], [R, -0.14], [R, -0.04], [R, 0.06], [R, 0.118]], { seg: 32, caps: false, col: (k) => [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1, 1, 1, 1][k] });
ch.step = [2, 4]; ch.lathe(c, Z, [[R + 0.0012, 0.116], [R + 0.0012, 0.124], [R, 0.126], [0.086, 0.146], [0.074, 0.168], [0.056, 0.187], [0.038, 0.2], [0.03, 0.208], [0.03, 0.222], [0.024, 0.226]], { seg: 32, caps: false });
{ const mk = P.of('mark'), g0 = PI * 0.74, at = (s, a) => { const g = g0 - a / R; return [xb + Math.cos(g) * (R + 0.0012), Math.sin(g) * (R + 0.0012), s]; }; mk.step = [9, 9];
for (const q of [[[0.1, 0.0], [0.1, 0.04], [-0.022, 0.0], [-0.022, -0.036]], [[0.02, -0.01], [0.02, 0.038], [-0.14, -0.022], [-0.14, -0.02]]]) mk.grid(range(5, (i) => range(5, (j) => { const u = i / 4, v = j / 4, l = lerp3([...q[0], 0], [...q[2], 0], u), r = lerp3([...q[1], 0], [...q[3], 0], u); return at(lerp(l[0], r[0], v), lerp(l[1], r[1], v)); })), false, () => 1); }
br.step = [9, 9]; br.lathe(c, Z, [[0.02, 0.224], [0.02, 0.232], [0.024, 0.234], [0.024, 0.262], [0.02, 0.265], [0.011, 0.266], [0.011, 0.284]], { seg: 6, caps: false, col: (k) => [0.7, 0.8, 1, 1, 0.9, 0.7, 0.8][k] });
{ const hw = P.of('ablue'); hw.step = [9, 3]; loops(hw, [[0.012, 0.284, 0.5], [0.033, 0.285, 0.9], [0.036, 0.29, 1.2], [0.036, 0.298, 1.2], [0.031, 0.302, 1], [0.008, 0.303, 0.8]].map(([r, z]) => sell([xb, 0, z], [1, 0, 0], [0, 1, 0], r, r, 2, 24, (g) => 1 - 0.12 * (0.5 - 0.5 * Math.cos(g * 6)))), (k, m) => [0.55, 0.8, 1, 1, 0.9, 0.7][k] * (0.8 + 0.2 * Math.cos(m / 24 * TAU * 6))); }
br.lathe([xb, 0, 0.303], Z, [[0.008, 0], [0.008, 0.004], [0.001, 0.005]], { seg: 8, caps: false });
const gd = unit([-0.55, 0.8, 0.12]), gb = [xb, 0, 0.248], gc = add3(gb, gd, 0.05), [, gu, gv] = PGeo.frame(gd);
br.lathe(gb, gd, [[0.007, 0.02], [0.007, 0.036], [0.01, 0.036], [0.01, 0.046]], { seg: 6, caps: false });
gl.step = [9, 9]; gl.lathe(gc, gd, [[0.022, -0.006], [0.03, -0.004], [0.03, 0.014]], { seg: 20, caps: false, col: 1.4 }); ch.step = [9, 9]; ch.lathe(gc, gd, [[0.03, 0.014], [0.032, 0.016], [0.032, 0.02], [0.027, 0.022], [0.026, 0.018]], { seg: 20, caps: false });
const di = P.of('dial'); di.step = [9, 9]; di.fan(add3(gc, gd, 0.018), range(20, (k) => add3(add3(add3(gc, gd, 0.018), gu, Math.cos(k / 20 * TAU) * 0.026), gv, Math.sin(k / 20 * TAU) * 0.026)), false, 1);
{ const gl2 = P.of('gloss'), nd = P.of('needle'), f = add3(gc, gd, 0.0188), tk = (a, r0, r1, w, G, col) => { const d = add3([0, 0, 0], gu, Math.cos(a)), e = add3(d, gv, Math.sin(a)), t = cross(gd, e); G.grid([r0, r1].map((r) => [add3(add3(f, e, r), t, w), add3(add3(f, e, r), t, -w)]), false, () => col); };
gl2.step = [9, 9]; for (let k = 0; k <= 6; k++) tk(PI * 1.25 - k / 6 * PI * 1.5, 0.019, 0.0245, 0.0011, gl2, 0.5); nd.step = [9, 9]; tk(PI * 0.3, -0.006, 0.021, 0.0013, nd, 1); }
const od = unit([-0.75, -0.55, 0.3]), ob = [xb, 0, 0.25];
br.lathe(ob, od, [[0.008, 0.02], [0.008, 0.034]], { seg: 6, caps: false }); const ab = P.of('ablue'); ab.step = [9, 9]; ab.lathe(ob, od, [[0.0085, 0.032], [0.012, 0.034], [0.012, 0.048], [0.009, 0.05], [0.0075, 0.058]], { seg: 6, caps: false });
for (const z of [-0.165, 0.065]) {
al.step = [9, 4]; al.lathe([xb, 0, z], Z, [[R + 0.001, -0.017], [R + 0.0058, -0.017], [R + 0.0058, -0.011], [R + 0.0045, -0.009], [R + 0.0045, 0.009], [R + 0.0058, 0.011], [R + 0.0058, 0.017], [R + 0.001, 0.017]], { seg: 32, caps: false, col: (k) => [0.7, 1, 1, 0.8, 0.8, 1, 1, 0.7][k] });
const g = PI * 0.3, e = [Math.cos(g), Math.sin(g), 0]; al.block(0.03, 0.022, 0.03, [xb + e[0] * (R + 0.013), e[1] * (R + 0.013), z], { rz: g - PI / 2, e: 0.003, col: 0.95 }); P.of('steel').step = [9, 9]; P.of('steel').bolt([xb + e[0] * (R + 0.024), e[1] * (R + 0.024), z], e, 0.0065, 0.8);
gl.step = [9, 9]; gl.lathe([xb, 0, z], Z, [[R + 0.006, -0.02], [R + 0.024, -0.02], [R + 0.024, 0.02], [R + 0.006, 0.02], [R + 0.006, -0.02]], { seg: 14, caps: false, a0: PI * 1.2, a1: PI * 1.8, col: 0.9 });
for (const sg of [1.2, 1.8]) { const a = PI * sg; gl.grid([[R + 0.006, R + 0.024], [R + 0.006, R + 0.024]].map((rr, i) => rr.map((r) => [xb + Math.cos(a) * r, Math.sin(a) * r, z + (i ? 0.02 : -0.02)])), false, () => 0.7); }
gl.block(0.07, 0.02, 0.04, [xb, -R - 0.03, z], { e: 0.003, col: 0.8 });
}
return { out: add3(ob, od, 0.058), od };
}
export function bottles(C, lv = 0) {
const L = lay(C), P = new Part('bottles'), R = 0.089, { yP, zP0, zB } = L, th = 0.13, yaw = L.long ? 0 : PI / 2, n = lv > 1 ? 2 : 1, dx = 0.118;
const c0 = L.long ? [0, yP + R + 0.083, zP0 - 0.345] : [-0.02, yP + R + 0.083, lerp(zP0, zB, 0.5)];
const f = (x, y, z) => { const y1 = y * Math.cos(th) + z * Math.sin(th), z1 = z * Math.cos(th) - y * Math.sin(th); return [c0[0] + x * Math.cos(yaw) - z1 * Math.sin(yaw), c0[1] + y1, c0[2] + x * Math.sin(yaw) + z1 * Math.cos(yaw)]; };
const hw = n > 1 ? dx + 0.07 : 0.07, feet = [[hw, -R - 0.046, -0.2], [-hw, -R - 0.046, -0.2], [hw, -R - 0.046, 0.1], [-hw, -R - 0.046, 0.1]].map((p) => f(...p));
const gz = lerp(L.zR0, zP0, 0.5), gy = L.ridge(gz), sl = unit([0, L.ridge(gz - 0.02) - L.ridge(gz + 0.02), 0.04]), gn = unit([0, sl[2], -sl[1] * -1]).map((v, i) => (i === 2 ? Math.abs(v) : v)), gp = [0, gy, gz];
const st = P.of('steel'), rb = P.of('rubber');
if (!lv) {
st.step = [9, 9]; for (const p of feet) st.lathe([p[0], yP, p[2]], [0, 1, 0], [[0.011, 0], [0.011, 0.003], [0.0055, 0.0035], [0.005, 0.001]], { seg: 10, caps: false, col: (k) => [0.7, 0.9, 0.9, 0.3][k] });
rb.step = [9, 9]; rb.lathe(gp, gn, [[0.02, 0], [0.02, 0.004], [0.014, 0.007], [0.001, 0.007]], { seg: 14, caps: false, col: (k) => [1.5, 2.2, 2.6, 2.2][k] });
return P;
}
const m = marks(P), outs = []; for (let k = 0; k < n; k++) outs.push(bottle(P, n > 1 ? (k ? -dx : dx) : 0));
const gl = P.of('gloss'), al = P.of('alu'), ab = P.of('ablue'); gl.step = [9, 9];
for (const z of [-0.165, 0.065]) gl.block(2 * hw + 0.03, 0.014, 0.036, [0, -R - 0.047, z], { e: 0.003, col: 1 });
for (const q of [hw, -hw]) gl.block(0.022, 0.016, 0.36, [q, -R - 0.046, -0.05], { e: 0.003, col: 0.85 });
let from, fd;
if (n > 1) {
const bk = [0, -R - 0.012, 0.085]; al.step = [9, 9]; al.block(0.07, 0.034, 0.04, bk, { e: 0.004, col: 1 }); al.block(0.02, 0.022, 0.02, [0, -R - 0.04, 0.085], { e: 0.002, col: 0.7 });
for (const [k, o] of outs.entries()) { const sg = k ? -1 : 1, end = [sg * 0.035, bk[1], bk[2]], path = [o.out, add3(o.out, o.od, 0.035), [sg * 0.075, -R + 0.01, 0.2], [sg * 0.06, bk[1], bk[2] + 0.012], end]; braid(P, path, 0.005); ab.step = [9, 9]; ab.lathe(end, [sg, 0, 0], [[0.008, 0.016], [0.011, 0.014], [0.011, 0.002], [0.008, 0]], { seg: 6, caps: false }); }
const pv = add3(bk, [0, 0.017, 0]); st.step = [9, 9]; st.lathe(pv, [0, 1, 0], [[0.008, 0], [0.008, 0.006], [0.014, 0.007], [0.014, 0.03], [0.011, 0.032], [0.006, 0.032], [0.006, 0.04]], { seg: 6, caps: false, col: (k) => [0.7, 0.8, 1, 1, 0.9, 0.7, 0.7][k] }); ab.step = [9, 9]; loops(ab, [[0.006, 0.04, 0.5], [0.016, 0.041, 0.85], [0.0175, 0.044, 1], [0.0175, 0.05, 1], [0.015, 0.053, 0.9], [0.001, 0.0535, 0.75]].map(([r, y]) => sell(add3(pv, [0, y, 0]), [1, 0, 0], [0, 0, 1], r, r, 2, 18, (g) => 1 - 0.12 * (0.5 - 0.5 * Math.cos(g * 6)))), (k) => [0.5, 0.85, 1, 1, 0.9, 0.75][k]);
st.step = [9, 9]; st.tube([add3(pv, [0, 0.03, 0.017]), add3(pv, [0, 0.04, 0.05]), add3(pv, [0, 0.085, 0.075])], 0.004, { seg: 6, smooth: 8, col: 0.9 });
from = add3(bk, [0, 0, 0.02]); fd = [0, -0.3, 1]; ab.lathe(from, [0, 0, 1], [[0.008, 0], [0.011, 0.002], [0.011, 0.014], [0.008, 0.016]], { seg: 6, caps: false }); from = add3(from, [0, 0, 0.016]);
} else { from = outs[0].out; fd = outs[0].od; }
for (const k of Object.keys(P.g)) if (!m[k]) m[k] = [0, 0];
move(P, m, f);
for (const p of feet) { const h = p[1] - yP; gl.step = [9, 9]; gl.block(0.02, h + 0.004, 0.02, [p[0], yP + h / 2, p[2]], { e: 0.003, col: 0.8 }); gl.block(0.045, 0.06, 0.006, [p[0], yP + 0.003, p[2] + 0.012 * Math.cos(yaw)], { rx: PI / 2, r: 0.008, e: 0.002, col: 0.9 }); st.step = [9, 9]; st.bolt([p[0], yP + 0.006, p[2] + 0.03 * Math.cos(yaw) + 0.0], [0, 1, 0], 0.006, 0.85); }
const w0 = f(...from), wd = unit(sub(f(...add3(from, unit(fd), 0.1)), w0)), edge = [gp[0] * 0.5 + w0[0] * 0.5, yP + 0.012, zP0 + 0.0];
braid(P, [w0, add3(w0, wd, 0.05), lerp3(add3(w0, wd, 0.08), edge, 0.55, [0, -0.01, 0]), add3(edge, [0, 0, -0.03]), add3(edge, [0, -0.004, 0.02]), add3(gp, gn, 0.035), add3(gp, gn, -0.004)], 0.0052, 36);
rb.step = [9, 9]; rb.lathe(gp, gn, [[0.022, 0], [0.022, 0.004], [0.015, 0.01], [0.009, 0.01]], { seg: 14, caps: false, col: (k) => [1.5, 2.2, 2.8, 1.5][k] });
return P;
}
function braid(P, pts, r, smooth = 14) { const st = P.of('steel'); st.step = [9, 9]; st.tube(pts, r, { seg: 8, smooth, col: (k, m) => ((k + m) & 1 ? 1.05 : 0.6) }); }

