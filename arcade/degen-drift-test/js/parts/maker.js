
import * as P from './index.js?v=1.5.2-t1';
import { FINISH } from './kit.js?v=1.5.2-t1';
import * as TX from '../textures.js?v=1.5.2-t1';
import { bayOf } from './bayplace.js?v=1.5.2-t1';
import { BODIES, shapeOf } from '../carbodies.js?v=1.5.2-t1';
import { carById } from '../data/cars.js?v=1.5.2-t1';
const shapes = new Map(), bodyOf = (id) => { if (!shapes.has(id)) shapes.set(id, { id, S: shapeOf(BODIES[id]), B: BODIES[id] }); return shapes.get(id); };
export function build(j) {
const D = P.PLACES[j.place], C = P.carOf(bodyOf(j.body), carById(j.car), j.have, j.show); C.noBrakes = true;
const make = (more) => (j.what === 'with' ? D.with(C, j.side) : (D.each || D.make)(C, j.lv, j.side, ...more)), part = make(j.swing ? [{ turn: j.swing[0] }] : j.more || []), two = j.swing && j.swing[0] !== j.swing[1] ? make([{ turn: j.swing[1] }]) : null, g = []; if (j.what === 'with' && D.open === 'bonnet' && bayOf(C).rear) under(part, C); const b = part.box();
if (two) { const q = two.box(); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k + 3]); } }
for (const [f, G] of Object.entries(part.g)) {
if (!G.n) continue; const o = G.geometry(), a = o.attributes, r = { position: a.position.array, normal: a.normal.array, color: a.color.array, q: a.q.array, index: o.index.array }, H = two && two.g[f];
if (H && H.n === G.n) { const w = H.geometry(); r.position2 = w.attributes.position.array; r.normal2 = w.attributes.normal.array; }
o.computeBoundingSphere(); const s = o.boundingSphere; r.look = FINISH[f]; r.ball = [s.center.x, s.center.y, s.center.z, s.radius + (r.position2 ? 0.12 : 0)]; g.push([f, r]);
}
const pts = /bonnet|cabin/.test(D.open) && j.what !== 'with' ? some(g) : null;
return { name: part.name, tris: part.tris, box: b, hull: P.PLACES[j.place].tight && j.what !== 'with' ? hull(g) : null, some: pts, view: pts && D.open === 'cabin' && D.clear ? clear(D, pts, j, C) : null, g };
}
const DIRS = []; for (let i = 0; i < 62; i++) { const y = 1 - 2 * (i + 0.5) / 62, r = Math.sqrt(1 - y * y), a = i * 2.399963; DIRS.push([r * Math.cos(a), y, r * Math.sin(a)]); }
function hull(g) {
const best = new Float64Array(62).fill(-1e9), at = DIRS.map(() => [0, 0, 0]);
for (const [, a] of g) for (const p of [a.position, a.position2]) if (p) for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 62; k++) { const D = DIRS[k], v = D[0] * p[i] + D[1] * p[i + 1] + D[2] * p[i + 2]; if (v > best[k]) { best[k] = v; at[k][0] = p[i]; at[k][1] = p[i + 1]; at[k][2] = p[i + 2]; } }
return at;
}
function some(g) { const all = g.reduce((n, [, a]) => n + a.position.length / 3, 0), step = Math.max(1, Math.floor(all / 260)), o = []; let n = 0; for (const [, a] of g) for (let i = 0; i < a.position.length; i += 3) if (n++ % step === 0) o.push([a.position[i], a.position[i + 1], a.position[i + 2], a.normal[i], a.normal[i + 1], a.normal[i + 2]]); return o; }
function under(P, C) { const y = C.S.bot(-1) + 0.03, x = C.B.wheels.arch ? 0.6 : 0.5; P.of('plastic').grid([-2, -1.4, -0.9, -0.3].map((z) => [-x, 0, x].map((X) => [X, y, z])), true, () => 0.35); }
function clear(D, pts, j, C) {
const geo = Object.values(D.with(C, j.side).g).filter((G) => G.n), some = pts.filter((_, i) => i % 5 === 0);
const free = (az, el) => {
const d = [j.side * Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], r = [Math.cos(az), 0, -j.side * Math.sin(az)], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], on = (p, i, a) => p[i] * a[0] + p[i + 1] * a[1] + p[i + 2] * a[2];
const q = some.filter((p) => p[3] * d[0] + p[4] * d[1] + p[5] * d[2] > 0).map((p) => [on(p, 0, r), on(p, 0, u), on(p, 0, d), 1]); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
for (const G of geo) { const p = G.p, n = p.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); for (let i = 0; i < n; i++) { X[i] = on(p, i * 3, r); Y[i] = on(p, i * 3, u); Z[i] = on(p, i * 3, d); }
for (let k = 0; k < G.i.length; k += 3) { const a = G.i[k], b = G.i[k + 1], c = G.i[k + 2]; if (Math.max(X[a], X[b], X[c]) < x0 || Math.min(X[a], X[b], X[c]) > x1 || Math.max(Y[a], Y[b], Y[c]) < y0 || Math.min(Y[a], Y[b], Y[c]) > y1) continue; const D2 = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(D2) < 1e-9) continue;
for (const s of q) { if (!s[3]) continue; const px = s[0] - X[a], py = s[1] - Y[a], v = (px * (Y[c] - Y[a]) - (X[c] - X[a]) * py) / D2, w = ((X[b] - X[a]) * py - px * (Y[b] - Y[a])) / D2; if (v >= 0 && w >= 0 && v + w <= 1 && Z[a] + v * (Z[b] - Z[a]) + w * (Z[c] - Z[a]) > s[2] + 0.02) s[3] = 0; } } }
return q.filter((s) => s[3]).length / Math.max(1, q.length);
};
if (free(D.az, D.el) > 0.55) return null; let best = -9, at = null; for (const el of [0, 0.15, 0.3]) for (const da of [0, 0.2, 0.4, 0.6, -0.2, -0.4]) { const v = free(D.az + da, D.el + el) - Math.abs(da) * 0.2 - el * 0.2; if (v > best) { best = v; at = [D.az + da, D.el + el]; } } return at;
}
const seen = new Set();
export async function caps(g) {
const out = []; globalThis.document ||= { createElement: () => new OffscreenCanvas(1, 1) };
for (const [f] of g) { const [, cap, base] = FINISH[f], key = cap + base; if (seen.has(key)) continue; seen.add(key); out.push([key, await createImageBitmap(TX.matcap(cap, base).image, { imageOrientation: 'flipY' })]); }
return out;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async (e) => {
const { n, j } = e.data; let r; try { r = build(j); if (j.caps) r.caps = await caps(r.g).catch(() => []); } catch (er) { self.postMessage({ n, err: String((er && er.stack) || er) }); return; }
self.postMessage({ n, r }, [...new Set([...r.g.flatMap(([, a]) => Object.values(a).filter((x) => x.buffer).map((x) => x.buffer)), ...(r.caps || []).map(([, m]) => m)])]);
};

