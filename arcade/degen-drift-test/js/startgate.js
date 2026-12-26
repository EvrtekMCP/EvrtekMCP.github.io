
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { colorGeom, mergeGeoms } from './world.js?v=1.4.2-smooth1';
import { letters } from './art.js?v=1.4.2-smooth1';
const STEEL = new THREE.Color(0.24, 0.22, 0.31), CASE = new THREE.Color(0.07, 0.06, 0.09), CONC = new THREE.Color(0.4, 0.38, 0.42), WHITE1 = new THREE.Color(1, 1, 1);
const TWO = { harbour: ['#36f2ff', '#ff3fa4'], canyon: ['#ffc247', '#ff4f2a'], mountain: ['#5dffb0', '#4aa0ff'], neon: ['#36f2ff', '#ff3fa4'], summit: ['#a8f0ff', '#8d7bff'], caldera: ['#ffb83a', '#ff3a1a'], starway: ['#5affc8', '#a066ff'] };
const BH = 1.36, Y0 = 4.78, LAMPY = Y0 - 0.42;
const LIT = { off: [0.16, 0.025, 0.04], red: [2.4, 0.07, 0.12], go: [0.35, 2.5, 1.1], idle: [1.9, 1.6, 1.25] };
function board(name, bw, W, A, Z) {
const hex = (c, k = 0) => '#' + c.clone().lerp(WHITE1, k).getHexString();
const k = W / bw, H = Math.round(BH * k), c = document.createElement('canvas'); c.width = W; c.height = H + 24;
const g = c.getContext('2d'), G = (x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [o, col] of st) q.addColorStop(o, col); return q; };
g.fillStyle = '#fff'; g.fillRect(0, H, W, 24);
g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
g.fillStyle = G(0, 0, 0, H, [[0, '#2a1250'], [0.6, '#12071f'], [1, '#33103a']]); g.fillRect(0, 0, W, H);
const L = letters(name, 2.6), s = Math.min(H * 0.6 / 10, W * 0.8 / (L.w + 3)), tw = (L.w + 4) * s, y0 = (H - 10 * s) / 2;
const q = H / 4, m = (W - tw) / 2 - q * 0.6;
for (const sd of [0, 1]) for (let i = -1; i * q < m; i++) for (let j = 0; j < 4; j++) {
if ((i + j) & 1) continue; const a = 1 - 0.75 * Math.max(0, i) * q / Math.max(m, q);
const x = sd ? W - (i + 1) * q : i * q, lean = (1.5 - j) * q * 0.21; if ((sd ? W - x : x + q) > m + q * 0.5) continue;
g.globalAlpha = a; g.fillStyle = '#f4efff'; g.beginPath(); g.moveTo(x + lean + q * 0.105, j * q); g.lineTo(x + q + lean + q * 0.105, j * q); g.lineTo(x + q + lean - q * 0.105, (j + 1) * q); g.lineTo(x + lean - q * 0.105, (j + 1) * q); g.fill();
}
g.globalAlpha = 1;
g.fillStyle = G(0, 0, W, 0, [[0, hex(A)], [0.5, hex(A.clone().lerp(Z, 0.5))], [1, hex(Z)]]); g.fillRect(0, 0, W, H * 0.045); g.fillRect(0, H * 0.955, W, H * 0.045);
g.setTransform(s, 0, -0.21 * s, s, (W - L.w * s) / 2 + 1.05 * s, y0);
const p = new Path2D(L.d); g.lineCap = 'square'; g.lineJoin = 'miter'; g.miterLimit = 2;
g.shadowColor = hex(Z); g.shadowBlur = H * 0.2; g.strokeStyle = hex(Z); g.lineWidth = 2.6; g.stroke(p); g.shadowBlur = 0;
g.strokeStyle = '#14072a'; g.lineWidth = 2.5; g.stroke(p);
g.strokeStyle = G(0, -0.8, 0, 10.8, [[0, '#ffffff'], [0.34, hex(A, 0.7)], [0.42, '#3a3f8c'], [0.46, hex(Z, 0.35)], [1, hex(Z, 0.8)]]); g.lineWidth = 1.6; g.stroke(p);
g.restore();
return { c, H };
}
export function startGate(ctx) {
const { track, course } = ctx, S = 1.2, i = Math.floor(S / track.step) % track.n, psi = track.psi[i], half = track.half[i], c = track.point(S, 0), y = c[1], bridge = track.kind[i] === 3, p = [0, 0, 0], rich = ctx.tier >= 2;
const [A, Z] = (TWO[course.region] || TWO.harbour).map((h) => new THREE.Color(h));
const parts = [], uvAt = (geo, u, v) => { const a = geo.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, u, v); return geo; };
const put = (geo, col, k = 1, plain = true) => { geo.rotateY(psi); geo.translate(c[0], y, c[2]); if (plain) uvAt(geo, 0.5, WHITE); parts.push(colorGeom(geo, col, k)); return geo; };
const box = (w, h, d, x, yy, z, col, k) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, yy, z); put(b, col, k); };
const X = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), q4 = new THREE.Quaternion();
const bar = (a, b, t, col = STEEL, k = 1) => { dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = dir.length(), g = new THREE.BoxGeometry(L, t, t); g.applyQuaternion(q4.setFromUnitVectors(X, dir.multiplyScalar(1 / L))); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); put(g, col, k); };
const w = bridge ? 0.36 : 0.62, d = w / 2; let span = half + (bridge ? 0.98 : 1.55); const feet = [];
if (!bridge) for (let t = 0; t < 4; t++) { if (ctx.mounts.every((M) => [1, -1].every((sd) => { track.point(S, sd * span, p); return Math.hypot(M.x - p[0], M.z - p[2]) > 1.1; }))) break; span += 0.35; }
const top = Y0 + BH + 0.1, cut = 1.35, xi = span - d, xo = span + d;
const bw = 2 * (xi - cut) - 0.3, W = Math.min(rich ? 2048 : 1024, ctx.maxTex || 2048), B = board(course.name, bw, W, A, Z), WHITE = 10 / (B.H + 24);
for (const sd of [1, -1]) {
track.point(S, sd * span, p); const g0 = ctx.ground(p[0], p[2], 0.6), foot = bridge ? -0.15 : Math.min(y, g0) - 0.3 - y, col = sd > 0 ? A : Z, ff = bridge ? foot : Math.max(foot + 0.9, Math.min(0, g0 - y) + 0.55);
if (!bridge) { const b = new THREE.CylinderGeometry(0.62, 0.78, ff - foot, 4, 1); b.rotateY(Math.PI / 4); b.translate(sd * span, (foot + ff) / 2, 0); put(b, CONC); box(w + 0.16, 0.06, w + 0.16, sd * span, ff + 0.03, 0, CASE); }
const I = [[sd * xi, ff], [sd * xi, Y0 - cut * 0.55], [sd * (xi - cut), Y0]], O = [[sd * xo, ff], [sd * xo, top - cut], [sd * (xo - cut), top]], e = sd * (bw / 2 - 0.1);
for (const z of [-d, d]) {
for (const L of [I, O]) { bar([...L[0], z], [...L[1], z], 0.09); bar([...L[1], z], [...L[2], z], 0.09); }
bar([...I[2], z], [e, Y0, z], 0.09); bar([...O[2], z], [e, top, z], 0.09);
const n = 6, h = (I[1][1] - ff) / n; for (let k = 0; k < n; k++) { const a = ff + k * h, s = (k & 1) === (z < 0 ? 0 : 1); bar([sd * (s ? xi : xo), a, z], [sd * (s ? xo : xi), a + h, z], 0.055); if (k) bar([sd * xi, a, z], [sd * xo, a, z], 0.055); }
bar([...I[1], z], [...O[1], z], 0.055); bar([...I[2], z], [...O[1], z], 0.055); bar([...I[2], z], [...O[2], z], 0.055); bar([...O[2], z], [e, Y0, z], 0.055);
}
if (rich) { const n = 6, h = (I[1][1] - ff) / n; for (let k = 0; k < n; k++) { const s = k & 1 ? 1 : -1; for (const x of [xi, xo]) bar([sd * x, ff + k * h, -d * s], [sd * x, ff + (k + 1) * h, d * s], 0.055); } }
for (const [x, yy] of [I[1], I[2], O[1], O[2]]) box(0.08, 0.08, w, x, yy, 0, STEEL);
const z = -d - 0.08, o = 0.03, T = [[sd * (xo + o), Math.max(ff + 0.2, 0.7), z], [sd * (xo + o), top - cut + 0.02, z], [sd * (xo - cut + 0.02), top + o, z]]; bar(T[0], T[1], 0.11, col, 2.4); bar(T[1], T[2], 0.11, col, 2.4);
{ const m = 7, x1 = xo - cut + 0.02; for (let k = 0; k < m; k++) bar([sd * x1 * (1 - k / m), top + o, z], [sd * x1 * (1 - (k + 1) / m), top + o, z], 0.11, A.clone().lerp(Z, sd > 0 ? 0.5 * (k + 0.5) / m : 1 - 0.5 * (k + 0.5) / m), 2.4); }
if (!bridge) ctx.placed.push({ x: p[0], z: p[2], r: 0.55, y0: y + foot, what: 'start gate post' });
feet.push({ x: p[0], z: p[2], foot: y + foot, ground: ctx.ground(p[0], p[2], 0), road: y, bridge });
}
const zb = -d - 0.02; box(bw, 0.12, w, 0, Y0 - 0.02, 0, STEEL); box(bw, BH + 0.08, 0.12, 0, Y0 + BH / 2, zb + 0.05, CASE);
{ const f = new THREE.PlaneGeometry(bw - 0.04, BH - 0.04), a = f.attributes.uv, v0 = 24 / (B.H + 24); for (let k = 0; k < a.count; k++) a.setY(k, v0 + a.getY(k) * (1 - v0)); f.rotateY(Math.PI); f.translate(0, Y0 + BH / 2, zb - 0.025); put(f, WHITE1, 1.55, false); }
const lens = [], order = [0, 1, 2, 2, 1, 0], first = ctx.glows.length / 8, r = 0.28;
for (let k = 0; k < 6; k++) {
const x = bw * [0.44, 0.32, 0.2, -0.2, -0.32, -0.44][k];
box(0.1, 0.2, 0.1, x, Y0 - 0.1, 0, STEEL); box(0.78, 0.8, 0.24, x, LAMPY, 0.04, CASE); box(0.84, 0.07, 0.62, x, LAMPY + 0.41, -0.14, STEEL);
{ const cs = new THREE.CylinderGeometry(r + 0.09, r + 0.05, 0.16, 16, 1); cs.rotateX(-Math.PI / 2); cs.translate(x, LAMPY, -0.12); put(cs, STEEL, 0.8); }
const l = new THREE.CircleGeometry(r, 18); l.rotateY(Math.PI); l.translate(x, LAMPY, -0.21); put(l, WHITE1, 2); lens.push(parts.length - 1);
track.point(S - 0.35, x, p); ctx.glow(p[0], y + LAMPY, p[2], LIT.idle.map((v) => v * 0.4), 1.7);
}
const at = []; let n = 0; parts.forEach((q, k) => { const m = q.index ? q.index.count : q.attributes.position.count; if (lens.includes(k)) at.push([n, n + m]); n += m; });
const tex = new THREE.CanvasTexture(B.c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
const mesh = new THREE.Mesh(mergeGeoms(parts), new THREE.MeshBasicMaterial({ map: tex, vertexColors: true })); mesh.name = 'gantry'; ctx.root.add(mesh); ctx.disposables.push(tex);
const col = mesh.geometry.attributes.color; let glows = null, was = null, goAt = 0, now = 0;
const lights = (q) => {
if (q === was) return; was = q; goAt = q === 0 ? now : 0;
at.forEach(([a, b], k) => {
const L = q < 0 ? LIT.idle : q === 0 ? LIT.go : order[k] <= 3 - q ? LIT.red : LIT.off, d = q > 0 && L === LIT.off ? 0 : 0.42;
for (let v = a; v < b; v++) col.setXYZ(v, L[0], L[1], L[2]);
if (glows) { glows.color.setXYZ(first + k, L[0] * d, L[1] * d, L[2] * d); glows.aSize.setX(first + k, q < 0 ? 1.7 : 2.6); }
});
col.needsUpdate = true; if (glows) { glows.color.needsUpdate = true; glows.aSize.needsUpdate = true; }
};
lights(-1);
return { lights, get on() { return was; }, feet, under: [c[0], y + Y0 - 0.1, c[2]], glows(a) { glows = a; }, update(t) { now = t; if (goAt && t - goAt > 2.2) lights(-1); } };
}

