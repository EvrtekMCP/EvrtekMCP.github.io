
import { Part, FINISH, lerp, sub, add3, cross, unit } from './kit.js?v=1.5.2-t1';
import { Geo, Skin } from '../cargeo.js?v=1.5.2-t1';
import { bodyGeo } from '../carbody.js?v=1.5.2-t1';
Object.assign(FINISH, { weave: ['paint', 'paint', '#1b1c22', 0.06], cedge: ['paint', 'paint', '#0d0d11', 0.1], pinplate: ['rim', 'chrome', '#c9ccd4', 0.2] });
const H = 0.0045, TOW = 0.024, TRIS = 11000, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
const round = (d, r) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))));
let LAST = null;
function skinOf(C) {
if (LAST && LAST.id === C.id) return LAST.skin;
const g = new Geo(), b = bodyGeo(C.S, g), skin = new Skin(Float32Array.from(g.p), Float32Array.from(b.N), g.i); LAST = { id: C.id, skin }; return skin;
}
function lay(P, N, lv, fin, { mir = false, holes = [], lines = [5, 5], shade = 1 } = {}) {
const ni = N.length - 1, nj = N[0].length - 1, G = P.of(fin), E = P.of(lv ? 'cedge' : fin), up = (i, j, h = H) => add3(N[i][j].p, N[i][j].n, h);
const a = N[0][0].p, fl = dot(cross(sub(N[0][1].p, a), sub(N[1][0].p, a)), N[0][0].n) < 0, base = G.n, nor = [];
const put = (i, j, c) => { const p = up(i, j), k = G.v(p[0], p[1], p[2], c); G.q[k * 2] = i / lines[0]; G.q[k * 2 + 1] = j / lines[1]; nor.push(...N[i][j].n); return k; };
const inHole = (i, j) => holes.some(([i0, i1, j0, j1]) => i >= i0 && i < i1 && j >= j0 && j < j1);
if (lv) {
for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
if (inHole(i, j)) continue;
const jj = mir && j >= nj / 2 ? nj - 1 - j : j, warp = ((i + jj) & 3) < 2, f = 0.94 + 0.12 * (((i * 7 + j * 13) % 5) / 4);
const c = warp ? [1.45 * f, 1.45 * f, 0.8 * f, 0.8 * f] : [0.3 * f, 0.66 * f, 0.3 * f, 0.66 * f];
const A = put(i, j, c[0] * shade), B = put(i, j + 1, c[1] * shade), Cc = put(i + 1, j, c[2] * shade), D = put(i + 1, j + 1, c[3] * shade);
if (fl) G.i.push(A, Cc, B, B, Cc, D); else G.i.push(A, B, Cc, B, D, Cc);
}
} else {
const st = 4, is = [], js = []; for (let i = 0; i < ni; i += st) is.push(i); is.push(ni); for (let j = 0; j < nj; j += st) js.push(j); js.push(nj);
const b0 = G.n; for (const i of is) for (const j of js) put(i, j, shade);
for (let a2 = 0; a2 < is.length - 1; a2++) for (let b2 = 0; b2 < js.length - 1; b2++) { const A = b0 + a2 * js.length + b2, B = A + 1, Cc = A + js.length, D = Cc + 1; if (fl) G.i.push(A, Cc, B, B, Cc, D); else G.i.push(A, B, Cc, B, D, Cc); }
}
(G.nFix ||= []).push([base, nor]);
const edge = [...range(nj + 1, (j) => [0, j]), ...range(ni + 1, (i) => [i, nj]).slice(1), ...range(nj + 1, (j) => [ni, nj - j]).slice(1), ...range(ni + 1, (i) => [ni - i, 0]).slice(1)];
const cen = N[ni >> 1][nj >> 1].p; E.step = [9, 9];
const rows = [H + 0.0002, 0.0002].map((h, r) => edge.map(([i, j]) => { const q = up(i, j, h), o = unit(sub(N[i][j].p, cen)), t = sub(o, N[i][j].n.map((v) => v * dot(o, N[i][j].n))); return add3(q, t, r ? 0.0016 : 0.0004); }));
E.gridTo(rows, sub(rows[0][nj >> 1], cen), (k) => [lv ? 2.2 : 1.15, 0.45][k] * shade);
for (const [i0, i1, j0, j1] of holes) { const ring = [...range(j1 - j0 + 1, (j) => [i0, j0 + j]), ...range(i1 - i0 + 1, (i) => [i0 + i, j1]).slice(1), ...range(j1 - j0 + 1, (j) => [i1, j1 - j]).slice(1), ...range(i1 - i0 + 1, (i) => [i1 - i, j0]).slice(1)]; E.grid([H + 0.0002, 0.0012].map((h) => ring.map(([i, j]) => up(i, j, h))), fl, (k) => [1.6, 0.3][k]); }
}
function vent(P, N, [i0, i1, j0, j1], per = 2) {
const G = P.of('cedge'), up = (i, j, h) => add3(N[i][j].p, N[i][j].n, h), js = range(j1 - j0 + 1, (j) => j0 + j); G.step = [9, 9];
G.grid([i0, i1].map((i) => js.map((j) => up(i, j, 0.0014))), false, () => 0.12);
for (let i = i0; i < i1; i += per) {
const ib = Math.min(i1, i + per), top = js.map((j) => up(i, j, H + 0.0105)), lip = js.map((j) => add3(up(i, j, H + 0.0105), sub(N[ib][j].p, N[i][j].p), 0.16)), low = js.map((j) => up(ib, j, H - 0.001)), foot = js.map((j) => up(i, j, 0.0016));
G.grid([top, lip, low], false, (k) => [3.2, 2.0, 0.8][k]); G.grid([foot, top], false, (k) => [0.05, 0.3][k]);
for (const e of [0, js.length - 1]) G.grid([[top[e], low[e]], [up(i, js[e], H - 0.001), low[e]]], false, () => 0.7);
}
}
function pin(P, at, n, toward) {
const al = P.of('pinplate'), st = P.of('steel'), u = unit(sub(toward, n.map((v) => v * dot(toward, n)))), v = cross(n, u), o = add3(at, n, H);
al.step = [9, 9]; al.lathe(o, n, [[0.0235, 0], [0.0235, 0.0012], [0.021, 0.002], [0.0075, 0.002], [0.0075, 0.0008]], { seg: 20, caps: false, col: (k) => [0.6, 0.95, 1.1, 1.0, 0.35][k] });
st.step = [9, 9]; st.lathe(o, n, [[0.0052, 0.0008], [0.0052, 0.015], [0.0036, 0.0175], [0.0005, 0.018]], { seg: 10, caps: false, col: (k) => [0.6, 1, 1.15, 1.2][k] });
const c = add3(add3(o, n, 0.0095), u, 0.012); st.tube([add3(o, add3(n.map((q) => q * 0.0095), u, -0.008)), ...range(11, (k) => { const g = -PI * 0.85 + k / 10 * PI * 1.7; return add3(add3(c, u, Math.cos(g) * 0.0105), v, Math.sin(g) * 0.0105); })], 0.0016, { seg: 5, col: 1.1 });
for (const s of [1, -1]) st.lathe(add3(add3(o, v, s * 0.0165), n, 0.0018), n, [[0.003, 0], [0.003, 0.0012], [0.0005, 0.0016]], { seg: 6, caps: false, col: 0.7 });
}
export function panels(C, lv = 0) {
const P = new Part('panels'), { S, B } = C, K = B.cabin, Wh = B.wheels, sk = skinOf(C), carbon = lv >= 3;
let fin = 'weave'; if (!carbon) { const hex = String((C.car && C.car.paint) || '#68147f').toLowerCase(); fin = 'carpaint' + hex; FINISH[fin] ||= ['paint', 'paint', hex, 0.05]; }
let area = 0; { const a = K.screen + 0.048, b = S.zF - 0.248; if (b - a > 0.3) area += (b - a) * 1.32 * S.plan((a + b) / 2); const d = B.doors || []; if (d.length > 1) { const zc = (d[0] + d[1]) / 2; area += 2 * (d[0] - d[1]) * (S.shoulder(zc) - S.bot(zc) - 0.07); } area += 0.45 * 1.28 * S.plan(K.deck - 0.2); }
const CELL = carbon ? Math.max(TOW, Math.sqrt(2 * area / TRIS)) : 0.03;
const top = (x, z, zc) => sk.hit('top', x, z) || sk.near('top', x, z, 0, zc), bow = (za, zb, f) => { const xa = S.plan(za) * f, xb = S.plan(zb) * f; return (z) => { const t = clamp((z - za) / (zb - za), 0, 1); return lerp(xa, xb, t) + 4 * t * (1 - t) * 0.02; }; };
const lid = (za, zb, hw, r = 0.04) => {
const len = Math.abs(zb - za), ni = Math.max(4, Math.round(len / CELL)), wmax = Math.max(hw(za), hw(zb), hw((za + zb) / 2)), nj = 2 * Math.max(3, Math.round(wmax / CELL)), zc = (za + zb) / 2, N = [];
for (let i = 0; i <= ni; i++) { const z = lerp(za, zb, i / ni), d = Math.min(i, ni - i) / ni * len, w = hw(z) - round(d, r), row = []; for (let j = 0; j <= nj; j++) { const h = top((j / nj * 2 - 1) * w, z, zc); if (!h) return null; row.push(h); } N.push(row); }
return N;
};
{ const za = K.screen + 0.048, zb = S.zF - 0.248, sd = bow(K.screen + 0.04, S.zF - 0.24, 0.66);
if (zb - za > 0.3) { const N = lid(za, zb, (z) => sd(z) - 0.008); if (N) {
const ni = N.length - 1, nj = N[0].length - 1, holes = [], hwm = sd((za + zb) / 2), sc = B.scoop ? Math.max(B.scoop.w, 0) + 0.1 : 0;
if (carbon) { const xc = Math.max(hwm * 0.6, sc + 0.085), vw = 0.085, jc = Math.round(xc / hwm * nj / 2), jw = Math.max(2, Math.round(vw / hwm * nj / 2)), i0 = Math.round(ni * 0.24), i1 = i0 + 2 * Math.max(2, Math.round(0.2 / CELL / 2));
if ((jc + jw) / (nj / 2) < 0.9 && i1 < ni - 3) for (const s of [1, -1]) holes.push([i0, i1, nj / 2 + (s > 0 ? jc - jw : -jc - jw), nj / 2 + (s > 0 ? jc + jw : -jc + jw)]); }
lay(P, N, carbon, fin, { mir: true, holes });
if (carbon) { for (const h of holes) vent(P, N, h);
for (const [fi, fj] of [[0.07, 0.11], [0.07, 0.89], [0.93, 0.14], [0.93, 0.86]]) { const i = Math.round(fi * ni), j = Math.round(fj * nj); pin(P, N[i][j].p, N[i][j].n, [fj < 0.5 ? 1 : -1, 0, 0]); } }
} } }
{ let boot = S.zR + 0.1; for (; boot < K.deck - 0.1; boot += 0.02) { const h = sk.hit('top', 0, boot); if (h && h.n[1] > 0.93) break; } boot += 0.03;
const za = K.deck - 0.038, zb = (B.wing && B.wing.t === 'lip' ? B.wing.z0 + 0.04 : boot) + 0.008;
if (za - zb > 0.2) { const sd = bow(K.deck - 0.03, zb - 0.008, 0.64), N = lid(za, zb, (z) => sd(z) - 0.008, 0.035); if (N) lay(P, N, carbon, fin, { mir: true }); } }
{ const zs = B.doors || [], za = zs[0] - 0.008, zb = zs[1] + 0.008, yb = (z) => S.bot(z) + 0.055 + 0.008, yt = (z) => S.shoulder(z) - 0.006 - 0.007, zc = (za + zb) / 2, yc = (yb(zc) + yt(zc)) / 2;
if (zs.length > 1 && za - zb > 0.4 && zb > Wh.r + Wh.arch) {
const len = za - zb, ni = Math.round(len / CELL), nj = Math.max(4, Math.round((yt(zc) - yb(zc)) / CELL)), N = []; let ok = true;
for (let i = 0; i <= ni && ok; i++) { const z = lerp(za, zb, i / ni), ins = round(Math.min(i, ni - i) / ni * len, 0.035), y0 = yb(z) + ins, y1 = yt(z) - ins, row = []; for (let j = 0; j <= nj; j++) { const y = lerp(y0, y1, j / nj), h = sk.hit('side', z, y) || sk.near('side', z, y, zc, yc); if (!h) { ok = false; break; } row.push(h); } N.push(row); }
if (ok) { lay(P, N, carbon, fin); lay(P, N.map((r) => r.map(({ p, n }) => ({ p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }))), carbon, fin); }
} }
return P;
}

