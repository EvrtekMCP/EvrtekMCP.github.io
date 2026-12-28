
import { Part, lerp, sub, add3, unit } from './kit.js?v=1.5.2-t1';
import { shade } from './corner.js?v=1.5.2-t1';
import { familyOf, induceOf } from './bayplace.js?v=1.5.2-t1';
import { lay, place, mounts, manifold, tract, snail, band, piped, merge, RUSTY, HOT } from './engine.js?v=1.5.2-t1';
import * as BLOW from './blower.js?v=1.5.2-t1';
const PI = Math.PI, Y = [0, 1, 0], Z = [0, 0, 1], BACK = [0, 0, -1];
export function one(P, t) {
const { s, f, c, zk, big } = t, cc = add3(c, Z, zk); let G, n0;
G = P.of('plastic'); n0 = G.n; G.step = [3, 5];
snail(G, c, Z, 0.03 * s, 0.011 * s, 0.03 * s, 0.07 * s - 0.004, { a0: 0, turn: -1, seg: 22 });
G.step = [1, 4]; G.lathe(c, Z, [[0.034 * s, -0.07 * s], [0.04 * s, -0.062 * s], [0.04 * s, -0.036 * s], [0.052 * s, -0.03 * s], [0.052 * s, 0.03 * s], [0.03 * s, 0.036 * s]], { seg: 18, caps: false });
shade(G, n0, big ? HOT : RUSTY);
G = P.of('steel'); G.step = [9, 4]; G.lathe(f, Y, [[0.02 * s, -0.012], [0.047 * s, -0.012], [0.047 * s, 0.002], [0.03 * s, 0.002]], { seg: 14, caps: false, col: 0.7 }); for (let k = 0; k < 4; k++) { const g = (k + 0.5) / 4 * PI * 2; G.bolt([f[0] + Math.cos(g) * 0.039 * s, f[1] + 0.002, f[2] + Math.sin(g) * 0.039 * s], Y, 0.0048, 0.75); }
band(P.of(big ? 'chrome' : 'steel'), add3(c, Z, -0.066 * s), Z, 0.04 * s, 0.01, big ? 1 : 0.6);
G = P.of('plastic'); n0 = G.n; G.step = [1, 4]; G.lathe(c, Z, [[0.03 * s, 0.03 * s], [0.04 * s, 0.036 * s], [0.04 * s, 0.044 * s], [0.027 * s, 0.05 * s], [0.027 * s, zk - 0.034 * s], [0.05 * s, zk - 0.028 * s]], { seg: 14, caps: false }); shade(G, n0, [2.1, 2.05, 2]);
const oil = add3(c, [0, 0.027 * s, zk * 0.5]); P.of('brass').bolt(oil, Y, 0.0065, 1); G = P.of('steel'); G.step = [1, 2]; G.tube([add3(oil, Y, 0.006), add3(oil, [0.03, 0.03, 0]), [-0.14, 0.31, oil[2] + 0.02], [-0.118, 0.285, oil[2] + 0.02]], 0.004, { seg: 5, smooth: 10, col: (k, m) => (m % 2 ? 1 : 0.6) });
const cf = big ? 'alu' : 'satin', ccol = big ? 1 : 0.95;
G = P.of(cf); G.step = [3, 5]; const out = snail(G, cc, Z, 0.036 * s, 0.011 * s, 0.024 * s, 0.045 * s, { a0: PI / 2, turn: -1, seg: 22, col: ccol });
G.step = [1, 4]; G.lathe(cc, Z, [[0.03 * s, -0.03 * s], [0.07 * s, -0.026 * s], [0.074 * s, -0.018 * s], [0.06 * s, -0.012 * s]], { seg: 18, caps: false, col: ccol * 0.85 });
G.lathe(cc, Z, [[0.05 * s, 0.014 * s], [0.058 * s, 0.022 * s], [0.047 * s, 0.03 * s], [0.043 * s, 0.036 * s], [0.043 * s, 0.056 * s], [0.046 * s, 0.058 * s], [0.046 * s, 0.062 * s], [0.039 * s, 0.062 * s], [0.039 * s, 0.03 * s]], { seg: 18, caps: false, col: ccol });
G = P.of('steel'); G.step = [9, 2]; G.lathe(cc, Z, [[0.039 * s, 0.03 * s], [0.012 * s, 0.036 * s], [0.008 * s, 0.05 * s], [0, 0.052 * s]], { seg: 18, caps: false, col: (k, m) => (m % 2 ? 0.95 : 0.4) });
if (big) band(P.of('steel'), add3(cc, Z, -0.02 * s), Z, 0.072 * s, 0.008, 0.9);
if (!big || t.twin) {
const a = add3(cc, [-0.03 * s, -0.098 * s, -0.012]); G = P.of(big ? 'violet' : 'brass'); G.step = [9, 4]; G.lathe(a, Z, [[0.012, -0.022], [0.03 * s, -0.018], [0.034 * s, 0], [0.03 * s, 0.018], [0.012, 0.022], [0, 0.022]], { seg: 12, col: big ? 1 : 0.7 });
G = P.of('steel'); G.step = [9, 9]; G.tube([add3(a, BACK, 0.02), add3(c, [-0.045 * s, -0.085 * s, -0.01 * s])], 0.0035, { seg: 5 }); G.tube([add3(a, [0, 0.03 * s, 0]), add3(cc, [-0.02 * s, -0.062 * s, -0.012])], 0.006, { seg: 5, col: 0.6 }); }
if (!big) {
G = P.of('satin'); G.step = [3, 3]; G.lathe(c, Z, [[0.06 * s, -0.05 * s], [0.096 * s, -0.04 * s], [0.098 * s, 0.03 * s], [0.07 * s, 0.04 * s]], { seg: 10, caps: false, a0: PI * 0.28, a1: PI * 1.12, col: (k, m) => [0.62, 0.55, 0.5].map((v) => v * (m % 2 ? 1 : 0.9)) });
G = P.of('steel'); for (const g of [0.45, 0.95]) G.bolt(add3(c, [Math.cos(PI * g) * 0.098 * s, Math.sin(PI * g) * 0.098 * s, 0]), [Math.cos(PI * g), Math.sin(PI * g), 0], 0.005, 0.6); }
return { out, mouth: add3(cc, Z, 0.062 * s), pipe: add3(c, Z, -0.07 * s) };
}
function gate(P, t) {
const x = -0.215, gz = Math.max(0.07, t.f[2] - 0.2), yb = 0.228, b = [x, yb, gz]; let G = P.of('plastic'); const n0 = G.n;
G.step = [3, 3]; G.tube([[t.f[0], t.f[1] - 0.05, t.f[2] - 0.02], [-0.222, 0.195, lerp(t.f[2], gz, 0.5)], [x, 0.195, gz + 0.025], [x, yb + 0.004, gz]], 0.02, { seg: 8, smooth: 12, caps: false }); shade(G, n0, HOT);
band(P.of('chrome'), add3(b, Y, 0.006), Y, 0.031, 0.01);
G = P.of('alu'); G.step = [1, 4]; G.lathe(b, Y, [[0.026, 0], [0.034, 0.006], [0.034, 0.046], [0.047, 0.053], [0.051, 0.058], [0.051, 0.066]], { seg: 16, caps: false });
G = P.of('violet'); G.step = [2, 4]; G.lathe(b, Y, [[0.051, 0.066], [0.051, 0.084], [0.043, 0.1], [0.02, 0.109], [0.013, 0.11], [0.013, 0.122], [0, 0.123]], { seg: 16, caps: false });
G = P.of('steel'); for (let k = 0; k < 6; k++) { const g = k / 6 * PI * 2; G.bolt([x + Math.cos(g) * 0.044, yb + 0.085, gz + Math.sin(g) * 0.044], Y, 0.0036, 0.9); }
G.step = [3, 3]; G.tube([[x - 0.03, yb + 0.028, gz], [x - 0.062, yb + 0.02, gz + 0.004], [x - 0.07, yb - 0.04, gz + 0.02], [x - 0.066, yb - 0.1, gz + 0.03]], 0.015, { seg: 8, smooth: 10, col: 0.8 });
G.step = [1, 2]; G.tube([[x, yb + 0.122, gz], [x - 0.012, yb + 0.142, gz + 0.02], [lerp(x, t.c[0], 0.7), t.c[1] + 0.085 * t.s, lerp(gz, t.c[2] + t.zk, 0.6)], [t.c[0] + 0.02 * t.s, t.c[1] + 0.066 * t.s, t.c[2] + t.zk - 0.024 * t.s]], 0.0042, { seg: 5, smooth: 14, col: (i, m) => (m % 2 ? 1 : 0.6) });
}
export function hardware(P, L) {
const { turbos, E, I, zf, cross, tl } = L, big = tl > 0, two = turbos.length > 1; if (!turbos.length) return P; let G;
const made = turbos.map((t) => one(P, t)); if (big && !two) gate(P, turbos[0]);
turbos.forEach((t, k) => { const o = made[k].pipe, r = (two ? 0.026 : 0.03) * (big ? 1.1 : 1), pts = k === 0 ? [o, add3(o, [-0.006, -0.012, -0.04]), [t.c[0] - 0.02, t.c[1] - 0.12, o[2] - 0.075], [-0.275, 0.09, Math.max(0.1, o[2] - 0.1)], [-0.21, 0.02, 0.085], E] : [o, add3(o, [0, -0.02, -0.04]), [t.c[0] + 0.01, 0.13, o[2] - 0.075], [-0.225, 0.075, o[2] - 0.14], [-0.22, 0.07, L.Lb * 0.5 - 0.08], [-0.205, 0.04, 0.12], E];
if (big) piped(P, 'gold', pts, r, { wrap: true, smooth: 30, col: 1 }); else { G = P.of('plastic'); const n0 = G.n; G.step = [4, 3]; G.tube(pts, r, { seg: 10, smooth: 24 }); shade(G, n0, RUSTY); } });
G = P.of('steel'); G.step = [9, 9]; G.lathe(E, unit([0, -0.4, -1]), [[0.03, -0.004], [0.044, -0.002], [0.044, 0.007], [0.03, 0.009]], { seg: 12, col: 0.7 });
const r = big ? (two ? 0.03 : 0.034) : 0.025, e = made[made.length - 1].out, y0 = Math.min(e.end[1], 0.43 - r - 0.004);
const run = [e.end, add3(e.end, [0.025, y0 - e.end[1], 0.012]), [-0.178, y0, e.end[2] + 0.06], [-0.172, 0.355, lerp(e.end[2] + 0.06, cross, 0.6)], [-0.11, 0.335, cross - 0.012], [0.02, 0.33, cross], [I[0] - 0.07, I[1] + 0.003, cross - 0.012], [I[0] - 0.004, I[1], lerp(cross, zf, 0.45)], [I[0], I[1], zf + 0.012], I];
if (big) piped(P, 'chrome', run, r, { joints: [0.3, 0.86], smooth: 40, seg: 12, hose: 'blue' }); else { G = P.of('rubber'); G.step = [4, 3]; G.tube(run, r, { seg: 10, smooth: 36, col: 1.25 }); for (const p of [0, run.length - 1]) band(P.of('steel'), add3(run[p], p ? Z : [1, 0, 0], p ? 0.02 : 0.012), p ? Z : [1, 0, 0], r + 0.002, 0.009, 0.7); }
if (two) { const a = made[0].out, y1 = Math.min(0.43 - 0.03, a.end[1] + 0.035), join = [-0.176, y0, e.end[2] + 0.075], pts = [a.end, add3(a.end, [0.03, 0.008, 0.012]), [-0.15, y1, a.end[2] + 0.07], [-0.15, y1, lerp(a.end[2], e.end[2], 0.75)], join];
if (big) piped(P, 'chrome', pts, r * 0.86, { joints: [0.5], smooth: 24, hose: 'blue' }); else { G = P.of('rubber'); G.step = [4, 3]; G.tube(pts, r * 0.9, { seg: 10, smooth: 20, col: 1.25 }); } }
return P;
}
function foreign(C, lv, M) {
const P = new Part('turbo'), L = lay(C, { tl: lv }), ind = induceOf(C), k = lv > 0 ? ind.bought : ind.factory, T = k === 'turbo' || k === 'twin';
const fl = M.exhaust.map(L.loc), I = L.loc(M.intake), big = lv > 0, s = (fl.length > 1 ? [0.64, 0.84] : [0.76, 1.08])[big ? 1 : 0]; let G;
fl.forEach((f, i) => { const sx = f[0] > 0.02 ? 1 : -1, Q = new Part('t'), g = [-Math.abs(f[0]), f[1], f[2]];
if (!T) { G = Q.of('plastic'); const n0 = G.n; G.step = [4, 3]; G.tube([g, add3(g, [-0.01, -0.06, -0.03]), add3(g, [0, -0.13, -0.1])], 0.028, { seg: 10, smooth: 8 }); shade(G, n0, RUSTY); merge(P, Q, sx > 0); return; }
const fT = add3(g, fl.length > 1 ? [-0.075, 0.1, 0.07] : [-0.05, 0.25, 0.1]),
t = { s, f: fT, c: [fT[0] - 0.06 * s, fT[1] + 0.07 * s, fT[2]], zk: 0.105 * s, big, twin: fl.length > 1 }, m = one(Q, t);
G = Q.of('plastic'); const n0 = G.n; G.step = [4, 3]; G.tube([g, add3(g, [-0.035, 0.02, 0.02]), add3(fT, [0, -0.05, 0]), add3(fT, [0, -0.012, 0])], 0.026 * Math.min(1, s), { seg: 10, smooth: 12, caps: false }); shade(G, n0, big ? HOT : RUSTY);
const pts = [m.pipe, add3(m.pipe, [0, -0.015, -0.045]), [t.c[0] + 0.02, t.c[1] - 0.14, m.pipe[2] - 0.08], add3(g, [-0.02, -0.1, -0.08]), add3(g, [0.01, -0.17, -0.16])];
if (big) piped(Q, 'gold', pts, 0.028, { wrap: true, smooth: 24 }); else { G = Q.of('plastic'); const n1 = G.n; G.step = [4, 3]; G.tube(pts, 0.026, { seg: 10, smooth: 20 }); shade(G, n1, RUSTY); }
const e = m.out, to = [sx > 0 ? -I[0] : I[0], I[1], I[2]], r = big ? 0.03 : 0.024, run = [e.end, add3(e.end, [0.03, 0.004, 0.015]), [lerp(e.end[0], to[0], 0.45), Math.max(e.end[1], to[1]) + 0.02, lerp(e.end[2], to[2], 0.5) + 0.05], add3(to, [-0.05 * (i ? 1 : 1), 0.012, 0.06]), add3(to, [0, 0, 0.03]), to];
if (big) piped(Q, 'chrome', run, r, { joints: [0.5], smooth: 28, hose: 'blue' }); else { G = Q.of('rubber'); G.step = [4, 3]; G.tube(run, r, { seg: 10, smooth: 24, col: 1.25 }); }
if (big) { const R = 0.043 * s, to2 = add3(m.mouth, Z, 0.03); G = Q.of('chrome'); G.step = [9, 4]; G.lathe(m.mouth, Z, [[R, 0], [R, 0.03]], { seg: 16, caps: false }); G.lathe(to2, Z, [[R, -0.004], [R + 0.024, 0], [R + 0.024, 0.012], [R + 0.018, 0.014]], { seg: 18, caps: false }); G.lathe(to2, Z, [[R + 0.004, 0.103], [R + 0.008, 0.107], [R + 0.004, 0.116], [0, 0.12]], { seg: 18, caps: false }); G = Q.of('red'); G.step = [1, 2]; G.lathe(to2, Z, [[R + 0.02, 0.012], [R + 0.004, 0.105]], { seg: 26, caps: false, col: (a, b) => (b % 2 ? 0.95 : 0.42) }); }
merge(P, Q, sx > 0);
});
return place(P, L);
}
export function turbo(C, lv = 0) {
const fam = familyOf(C), ind = induceOf(C), kind = lv > 0 ? ind.bought : ind.factory;
if (kind && kind !== 'turbo' && kind !== 'twin') { if (BLOW && BLOW.supercharger) return BLOW.supercharger(C, lv); return standIn(C, lv); }
if (fam !== 'four' && fam !== 'six') { const M = mounts(C, C.have.engine || 0); if (M && M.exhaust && M.exhaust.length && M.intake) return foreign(C, lv, M); return standIn(C, lv); }
const L = lay(C, { tl: lv }), P = new Part('turbo'), st = C.have.engine || 0;
manifold(P, L, st); tract(P, L, st); hardware(P, L);
return place(P, L);
}
export function fitted(C) {
const fam = familyOf(C), lv = (C.have.induction || 0) > 0 ? 1 : 0, ind = induceOf(C), kind = lv > 0 ? ind.bought : ind.factory; if (!kind) return null;
if (kind !== 'turbo' && kind !== 'twin') return BLOW && BLOW.supercharger ? BLOW.supercharger(C, lv) : null;
if (fam !== 'four' && fam !== 'six') { const M = mounts(C, C.have.engine || 0); return M && M.exhaust && M.exhaust.length && M.intake ? foreign(C, lv, M) : null; }
const L = lay(C, { tl: lv }), P = new Part('turbo'); hardware(P, L); return place(P, L);
}
function standIn(C, lv) { const L = lay(C), P = new Part('turbo'), G = P.of(lv ? 'alu' : 'plastic'); G.step = [1, 1]; G.block(0.2, 0.05, 0.3, [0, 0.33, 0.25], { e: 0.01, r: 0.02 }); return place(P, L); }

