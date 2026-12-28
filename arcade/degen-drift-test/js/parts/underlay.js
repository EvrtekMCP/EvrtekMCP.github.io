
import { THREE, PGeo, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { bayOf, familyOf } from './bayplace.js?v=1.5.2-t1';
const PI = Math.PI;
export const ELEN = { four: 0.5, six: 0.72, v8: 0.6, v6: 0.47, rotary: 0.34, flat: 0.4 };
const LAY = new Map();
export function lay(C) {
const key = C.id + '|' + (C.car ? C.car.engine : ''); let L = LAY.get(key); if (L) return L;
const { S, B } = C, W = B.wheels, R = W.R, zr = W.r, Tr = S.track(zr) / 2, bay = bayOf(C), rear = !!bay.rear, fam = rear ? 'flat' : familyOf(C), floor = S.section(0)[0][1];
const D = [0, R, zr], Rh = 0.155, xo = 0.205, nose = [0, R - 0.032, zr + 0.285];
const za = bay.at[2], ya = bay.at[1], dir = bay.dir, el = Math.min(ELEN[fam], bay.long - 0.09), V = fam === 'v8' || fam === 'v6' || fam === 'flat';
const gl = 0.8, tail = rear ? [0, ya - 0.02, zr + 0.6] : [0, ya, za - gl], e = rear ? [0, 0, -1] : [0, 0, 1];
const E = B.exhaust, tips = E.x.map((x0) => { const z = S.rearAt(x0, E.y + E.r + 0.03), zt = Math.min(z, S.zR + 0.15) - 0.065; return [x0, E.y, zt + 0.016, E.r * 1.07]; });
const centre = E.x.length === 1 && E.x[0] < 0.2;
const out = rear ? [-1, 1].map((s) => [s * 0.34, ya - 0.115, za - el * 0.5]) : V ? [-1, 1].map((s) => [s * (fam === 'flat' ? 0.3 : 0.25), ya + (fam === 'flat' ? -0.1 : 0.0), za + 0.13]) : [[-0.185, ya + (fam === 'rotary' ? -0.03 : 0.1), za + (fam === 'rotary' ? 0.15 : 0.13)]];
L = { S, B, R, zr, Tr, D, Rh, nose, xo, gl, el, tail, e, rear, mid: rear, bay, fam, V, floor, za, ya, dir, tips, centre, out, E, y0: floor + 0.088, xm: -0.27, xh: -0.31 };
LAY.set(key, L); return L;
}
export function into(P, Q, k = 1) {
for (const [f, g] of Object.entries(Q.g)) { const G = P.of(f), b = G.n; for (const v of g.p) G.p.push(v); for (const v of g.c) G.c.push(v * k); for (const v of g.q) G.q.push(v); for (const i of g.i) G.i.push(i + b); }
return P;
}
export function curve(pts, ds = 0.02) {
if (pts.length < 3) { const n = Math.max(1, Math.round(Math.hypot(...sub(pts[1], pts[0])) / ds)); return Array.from({ length: n + 1 }, (_, k) => [0, 1, 2].map((j) => lerp(pts[0][j], pts[1][j], k / n))); }
const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / ds))).map((p) => p.toArray());
}
export const way = (P, k) => unit(sub(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)]));
export function along(P) { const s = [0]; for (let k = 1; k < P.length; k++) s.push(s[k - 1] + Math.hypot(...sub(P[k], P[k - 1]))); return s; }
export function shell(P, fin, c, ax, prof, a0, a1, th, inside, { seg = 26, col = 1, step = [1, 4], cut = 'alu' } = {}) {
const n = prof.length, [a, u, w] = PGeo.frame(ax), pt = ([r, t], g) => [0, 1, 2].map((j) => c[j] + a[j] * t + u[j] * Math.cos(g) * r + w[j] * Math.sin(g) * r);
const inn = prof.map((p, k) => { const A = prof[Math.max(0, k - 1)], Bq = prof[Math.min(n - 1, k + 1)], d = [Bq[0] - A[0], Bq[1] - A[1]], l = Math.hypot(...d) || 1; let nx = -d[1] / l, nt = d[0] / l; if (nx * (inside[0] - p[0]) + nt * (inside[1] - p[1]) < 0) { nx = -nx; nt = -nt; } return [Math.max(0.002, p[0] + nx * th), p[1] + nt * th]; });
let G = P.of(fin); G.step = step; G.lathe(c, ax, prof, { seg, caps: false, a0, a1, col });
G = P.of('plastic'); G.step = [9, 9]; G.lathe(c, ax, inn, { seg, caps: false, a0, a1, col: 0.55 });
G = P.of(cut); G.step = [n, 1];
for (const g of [a0, a1]) G.grid(prof.map((p, k) => [pt(p, g), pt(inn[k], g)]), false, () => 1);
G.step = [seg, 1]; for (const k of [0, n - 1]) if (prof[k][0] > 0.01) G.grid(Array.from({ length: seg + 1 }, (_, m) => { const g = lerp(a0, a1, m / seg); return [pt(prof[k], g), pt(inn[k], g)]; }), false, () => 1);
}
export function teeth(G, c, ax, r0, t0, r1, t1, h, N, col = 1) {
const [a, u, w] = PGeo.frame(ax), nr = unit([t1 - t0, -(r1 - r0)]), rows = [[], []];
for (let m = 0; m <= N * 2; m++) { const g = m / (N * 2) * PI * 2, q = m % 2 ? h : 0; for (const [i, r, t] of [[0, r0, t0], [1, r1, t1]]) { const rr = r + nr[0] * q, tt = t + nr[1] * q; rows[i].push([0, 1, 2].map((j) => c[j] + a[j] * tt + u[j] * Math.cos(g) * rr + w[j] * Math.sin(g) * rr)); } }
const st = G.step; G.step = [1, 2]; G.grid(rows, false, (k, m) => (m % 2 ? col : col * 0.55)); G.step = st;
}
export function ringOf(c, u, v, w, h, N, sq = 0, g0 = 0) {
const p = 2 + sq * 6; return Array.from({ length: N + 1 }, (_, k) => { const g = g0 + k / N * PI * 2, cx = Math.cos(g), sy = Math.sin(g), x = Math.sign(cx) * Math.abs(cx) ** (2 / p) * w, y = Math.sign(sy) * Math.abs(sy) ** (2 / p) * h; return [0, 1, 2].map((j) => c[j] + u[j] * x + v[j] * y); });
}
export function bolts(G, c, ax, r, n, br, col = 1, a0 = 0.5) { const [, u, w] = PGeo.frame(ax); for (let k = 0; k < n; k++) { const g = (k + a0) / n * PI * 2; G.bolt([0, 1, 2].map((j) => c[j] + u[j] * Math.cos(g) * r + w[j] * Math.sin(g) * r), ax, br, col); } }
export { add3, unit, sub, lerp };

