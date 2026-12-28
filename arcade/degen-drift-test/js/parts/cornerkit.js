
import { lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
export const PI = Math.PI, AX = [1, 0, 0], IN = [-1, 0, 0], UP = [0, 1, 0];
export const CAL = -0.26;
export const EAR = -0.062;
export const YA = -0.21, YT = -0.156, ZT = 0.2;
export function cornerOf(C, rear = false) {
const B = C.B, W = B.wheels, z0 = rear ? W.r : W.f, T = C.S.track(z0) / 2, R = W.R, rr = W.rim, tw = W.tw, st = C.rim, stock = !st || st === 'spoke';
const hubA = tw * 0.36 - (stock ? (B.rims.dish ? 0.07 : 0.028) : st === 'dish' ? 0.095 : 0.032);
const p = (a, y, z) => [T + a, R + y, z0 + z], aT = -tw / 2, sD = unit([-0.004, 0.43, -0.004]), sB = p(aT - 0.032, 0, 0), sAt = (t) => add3(sB, sD, t);
return { T, R, rr, tw, z0, hubA, arch: W.arch, k: rr / 0.29,
aM: hubA - 0.014,
aD: hubA - 0.058,
aW: Math.max(0.2, T - tw / 2 - 0.07) - T,
aT,
sB, sD, sAt,
J: sAt(YA / sD[1]),
aE: Math.min(-0.121, -tw * 0.4 - 0.022),
aP: -0.5, zP: [0.05, -0.235],
p, pol: (a, r, f) => [T + a, R + r * Math.cos(f), z0 + r * Math.sin(f)] };
}
export function mirrored(P) { for (const g of Object.values(P.g)) { for (let k = 0; k < g.p.length; k += 3) g.p[k] = -g.p[k]; for (let k = 0; k < g.i.length; k += 3) { const t = g.i[k + 1]; g.i[k + 1] = g.i[k + 2]; g.i[k + 2] = t; } } if (P.from) P.from = [-P.from[0], P.from[1], P.from[2]]; return P; }
export function merge(P, Q) { for (const [f, g] of Object.entries(Q.g)) { if (!g.n) continue; const G = P.of(f), b = G.n; for (const v of g.p) G.p.push(v); for (const v of g.c) G.c.push(v); for (const v of g.q) G.q.push(v); for (const v of g.i) G.i.push(v + b); } return P; }
export function turnPt(p, at, d, ang) {
const c = Math.cos(ang), s = Math.sin(ang), v = sub(p, at), k = (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) * (1 - c), x = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]];
return [0, 1, 2].map((j) => at[j] + v[j] * c + x[j] * s + d[j] * k);
}
export function turned(P, at, d, ang) { if (ang) { for (const g of Object.values(P.g)) for (let k = 0; k < g.p.length; k += 3) { const q = turnPt([g.p[k], g.p[k + 1], g.p[k + 2]], at, d, ang); g.p[k] = q[0]; g.p[k + 1] = q[1]; g.p[k + 2] = q[2]; } if (P.from) P.from = turnPt(P.from, at, d, ang); } return P; }
export function arc(G, F, sec, f0, f1, { col = 1, bev = 0.0025, seg = 0 } = {}) {
const n = seg || Math.max(1, Math.ceil(Math.abs(f1 - f0) / 0.085)), c = [0, 1].map((j) => sec.reduce((s, p) => s + p[j], 0) / sec.length), e = Math.min(bev / Math.max(0.03, c[0]), Math.abs(f1 - f0) * 0.2) * Math.sign(f1 - f0);
const ring = (f, b) => [...sec, sec[0]].map(([r, a]) => { const d = Math.hypot(r - c[0], a - c[1]) || 1, q = Math.min(0.6, b / d); return F.pol(lerp(a, c[1], q), lerp(r, c[0], q), f); });
const rows = [ring(f0, bev)]; for (let k = 0; k <= n; k++) rows.push(ring(lerp(f0 + e, f1 - e, k / n), 0)); rows.push(ring(f1, bev));
G.grid(rows, false, typeof col === 'function' ? col : () => col);
const cf = typeof col === 'function' ? col(0, 0) : col; G.fan(F.pol(c[1], c[0], f0), rows[0].slice(0, -1), true, cf); G.fan(F.pol(c[1], c[0], f1), rows[rows.length - 1].slice(0, -1), false, cf);
}
export function bar(G, p0, p1, w, h, side = UP, col = 1, e = 0.003) {
const d = unit(sub(p1, p0)), q = side[0] * d[0] + side[1] * d[1] + side[2] * d[2], s = unit([side[0] - d[0] * q, side[1] - d[1] * q, side[2] - d[2] * q]), u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
const st = G.step; G.step = [3, 1]; G.plate([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => add3(add3(p0, s, i * w / 2), u, j * h / 2)), sub(p1, p0), col, e); G.step = st;
}
export const bellows = (G, c, ax, r0, r1, len, n, col = 1) => G.lathe(c, ax, Array.from({ length: n * 2 + 1 }, (_, i) => [lerp(r0, r1, i / (n * 2)) * (i % 2 ? 1 : 0.8), len * i / (n * 2)]), { seg: 14, col, caps: false });
export const shade = (G, n0, col) => { const c = Array.isArray(col) ? col : [col, col, col]; for (let i = n0 * 3; i < G.c.length; i++) G.c[i] *= c[i % 3]; };
export const CAST = 1.75;
export const hoseAt = (F) => F.p(F.aW + 0.021, 0.3 * F.k, -0.075);
export function thread(G, c, ax, r, t0, t1, { pitch = 0.0042, deep = 0.0013, seg = 16, col = 1, every = 4 } = {}) {
const n = Math.max(2, Math.round((t1 - t0) / pitch)), prof = []; for (let i = 0; i <= n * 2; i++) prof.push([i % 2 ? r : r - deep, lerp(t0, t1, i / (n * 2))]);
const st = G.step; G.step = [every * 2, 4]; G.lathe(c, ax, prof, { seg, caps: false, col: (i) => (i % 2 ? col : col * 0.5) }); G.step = st;
}
export function rodEnd(G, c, ax, to, r = 0.014, col = 1) {
const st = G.step; G.step = [1, 4]; G.lathe(add3(c, ax, -r * 0.42), ax, [[r * 0.5, 0], [r, 0], [r * 1.08, r * 0.1], [r * 1.08, r * 0.74], [r, r * 0.84], [r * 0.5, r * 0.84]], { seg: 14, col });
G.lathe(add3(c, to, r * 0.95), to, [[r * 0.62, 0], [r * 0.62, r * 1.5], [r * 0.52, r * 1.6], [r * 0.52, r * 2.6]], { seg: 10, caps: false, col: col * 0.85 }); G.step = [1, 2]; G.lathe(add3(c, to, r * 2.0), to, [[r * 0.86, 0], [r * 0.86, r * 0.55]], { seg: 6, col: col * 1.05 }); G.step = st;
}

