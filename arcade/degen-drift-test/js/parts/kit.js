
import * as THREE from '../../vendor/three/three.module.min.js?v=1.5.2-t1';
import { Geo, lerp, sub, add3, cross, unit } from '../cargeo.js?v=1.5.2-t1';
import { finish } from '../carpaint.js?v=1.5.2-t1';
import * as TX from '../textures.js?v=1.5.2-t1';
export const GREEN = [0.16, 1.0, 0.42];
export class PGeo extends Geo {
constructor() { super(); this.q = []; this.step = [1, 1]; }
v(x, y, z, c = 1) { this.q.push(0.5, 0.5); return super.v(x, y, z, c); }
grid(rows, flip = false, col = () => 1) {
const b = super.grid(rows, flip, col), M = rows[0].length, [a, d] = this.step;
for (let k = 0; k < rows.length; k++) for (let m = 0; m < M; m++) { const j = (b + k * M + m) * 2; this.q[j] = k / a; this.q[j + 1] = m / d; }
return b;
}
fan(ctr, per, flip = false, col = 1) { const c = this.n; super.fan(ctr, per, flip, col); for (let k = 1; k <= per.length; k++) this.q[(c + k) * 2] = 1; }
mirror(v0, i0) { const n = this.n; super.mirror(v0, i0); for (let k = v0; k < n; k++) this.q.push(this.q[k * 2], this.q[k * 2 + 1]); }
geometry() { const g = super.geometry(); g.setAttribute('q', new THREE.Float32BufferAttribute(this.q, 2)); return g; }
static frame(ax) { const a = unit(ax), h = Math.abs(a[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], u = unit(cross(h, a)); return [a, u, cross(a, u)]; }
lathe(c, ax, prof, { seg = 24, col = 1, caps = true, a0 = 0, a1 = Math.PI * 2 } = {}) {
const [a, u, w] = PGeo.frame(ax), P = (r, t, k) => { const g = lerp(a0, a1, k / seg), x = Math.cos(g) * r, y = Math.sin(g) * r; return [0, 1, 2].map((j) => c[j] + a[j] * t + u[j] * x + w[j] * y); };
const rows = prof.map(([r, t]) => Array.from({ length: seg + 1 }, (_, k) => P(r, t, k))), cf = typeof col === 'function' ? col : () => col;
this.grid(rows, prof[prof.length - 1][1] < prof[0][1], (k, m) => cf(k, m));
if (caps && a1 - a0 > 6.28) for (const [e, s] of [[0, -1], [prof.length - 1, 1]]) { const [r, t] = prof[e]; if (r < 1e-5) continue; const up = prof[prof.length - 1][1] >= prof[0][1] ? s : -s; this.fan([0, 1, 2].map((j) => c[j] + a[j] * t), rows[e].slice(0, seg), up < 0, cf(e, 0)); }
}
tube(pts, r, { seg = 10, col = 1, caps = true, smooth = 0 } = {}) {
let P = pts; if (smooth) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); P = c.getPoints(smooth).map((p) => p.toArray()); }
const R = typeof r === 'function' ? r : () => r, n = P.length; let [, u] = PGeo.frame(sub(P[1], P[0])); const rows = [];
for (let k = 0; k < n; k++) {
const t = unit(sub(P[Math.min(n - 1, k + 1)], P[Math.max(0, k - 1)])), d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = unit([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]);
const w = cross(t, u), q = R(k / (n - 1)); rows.push(Array.from({ length: seg + 1 }, (_, m) => { const g = m / seg * Math.PI * 2, x = Math.cos(g) * q, y = Math.sin(g) * q; return [0, 1, 2].map((j) => P[k][j] + u[j] * x + w[j] * y); }));
}
this.grid(rows, false, typeof col === 'function' ? col : () => col);
if (caps) { this.fan(P[0], rows[0].slice(0, seg), true, typeof col === 'function' ? col(0, 0) : col); this.fan(P[n - 1], rows[n - 1].slice(0, seg), false, typeof col === 'function' ? col(n - 1, 0) : col); }
}
block(w, h, d, at, { e = 0.004, r = 0, rx = 0, ry = 0, rz = 0, col = 1 } = {}) {
const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX')).setPosition(...at), v = new THREE.Vector3(), T = (p) => v.set(...p).applyMatrix4(m).toArray(), D = v.set(0, 0, d).transformDirection(m).multiplyScalar(d).toArray();
const q = r > 0 ? 4 : 0, pts = []; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= q; k++) { const g = (a + (q ? k / q : 0)) * Math.PI / 2; pts.push([sx * (w / 2 - r) + Math.cos(g) * r, sy * (h / 2 - r) + Math.sin(g) * r, -d / 2]); }
this.plate(pts.map(T), D, col, e);
}
bolt(at, n, r = 0.008, col = 1) { const s = this.step; this.step = [9, 1]; this.lathe(at, n, [[r * 1.5, 0], [r * 1.5, r * 0.25], [r * 1.5, r * 0.25], [r * 1.05, r * 0.25]], { seg: 14, col: col * 0.8, caps: false }); this.step = [1, 1]; this.lathe(at, n, [[r, r * 0.25], [r, r * 0.9], [r * 0.86, r * 1.05]], { seg: 6, col }); this.step = s; }
spring(c, ax, R, r, turns, len, { col = 1, seg = 8, per = 18 } = {}) { const [a, u, w] = PGeo.frame(ax), n = Math.round(turns * per), P = []; for (let k = 0; k <= n; k++) { const g = k / per * Math.PI * 2, t = k / n * len; P.push([0, 1, 2].map((j) => c[j] + a[j] * t + u[j] * Math.cos(g) * R + w[j] * Math.sin(g) * R)); } this.tube(P, r, { seg, col }); }
}
export const FINISH = {
chrome: ['rim', 'chrome', '#dfe3ec', 0.05], steel: ['rim', 'chrome', '#a9afba', 0.22], alu: ['rim', 'chrome', '#e6e9ee', 0.14], satin: ['rim', 'chrome', '#8b909a', 0.36], iron: ['rim', 'dark', '#5b5753', 0.55],
gold: ['rim', 'gold', '#ffc23d', 0.12], brass: ['rim', 'gold', '#c99b45', 0.2], violet: ['rim', 'chrome', '#8a3dff', 0.1], cyan: ['rim', 'chrome', '#36f2ff', 0.1], magenta: ['rim', 'chrome', '#ff3fa4', 0.1],
red: ['paint', 'paint', '#d0142a', 0.12], blue: ['paint', 'paint', '#1450ff', 0.06], carbon: ['paint', 'paint', '#24252b', 0.08], gloss: ['paint', 'paint', '#121216', 0.1],
plastic: ['matte', 'dark', '#2a2a30', 0.5], rubber: ['matte', 'rubber', '#17171a', 0.8], leather: ['matte', 'rubber', '#26232a', 0.6], cloth: ['matte', 'rubber', '#5a5d68', 0.95], cloth2: ['matte', 'rubber', '#1d1d22', 0.95],
stripe: ['matte', 'paint', '#ff3fa4', 0.8], stitch: ['matte', 'paint', '#36f2ff', 0.7], carpet: ['matte', 'rubber', '#24212b', 1], rust: ['matte', 'dark', '#7a4a34', 0.9], bare: ['paint', 'paint', '#6f6b7c', 0.35],
};
export class Part {
constructor(name) { this.name = name; this.g = {}; }
of(f) { if (!FINISH[f]) throw new Error('no finish ' + f); return (this.g[f] ||= new PGeo()); }
both(fn) { const m = {}; for (const k of Object.keys(this.g)) m[k] = this.g[k].mark(); fn(); for (const [k, g] of Object.entries(this.g)) g.mirror(...(m[k] || [0, 0])); }
get tris() { return Object.values(this.g).reduce((s, g) => s + g.tris, 0); }
box() { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const g of Object.values(this.g)) for (let k = 0; k < g.p.length; k++) { const j = k % 3; b[j] = Math.min(b[j], g.p[k]); b[j + 3] = Math.max(b[j + 3], g.p[k]); } return b; }
}
const MESH_VS = `attribute vec2 q; varying vec2 vQ; varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main() { vQ = q; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const MESH_FS = `uniform float uFill, uDraw, uT, uK, uPx; uniform vec2 uY; uniform vec3 uC; varying vec2 vQ; varying vec3 vP; varying vec3 vN; varying vec3 vV;
void main() {
  if (vP.y < uFill || vP.y > uDraw) discard;
  vec2 w = fwidth(vQ) + 1e-6, d = abs(fract(vQ + 0.5) - 0.5) / w, l = (1.0 - smoothstep(uPx * 0.5, uPx * 0.5 + 1.0, d)) * (1.0 - smoothstep(0.16, 0.4, w));
  float line = max(l.x, l.y), rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5), h = (vP.y - uY.x) / max(uY.y - uY.x, 0.05), b = fract(uT * 0.42) * 1.5 - 0.25;
  float band = exp(-pow((h - b) * 7.0, 2.0)), tip = exp(-abs(uDraw - vP.y) * 55.0) + exp(-abs(vP.y - uFill) * 55.0);
  gl_FragColor = vec4(uC * uK * ((line * 1.15 + rim * 0.5 + 0.06) * (0.86 + 0.14 * sin(uT * 3.4)) + (line * 0.8 + 0.1) * band + tip * 1.2), 1.0);
}`;
function upTo(m, u) {
const was = m.onBeforeCompile;
m.onBeforeCompile = (s, r) => {
was.call(m, s, r); s.uniforms.uFill = u.uFill; s.uniforms.uTip = u.uTip;
s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vFy;\nvoid main() {\n  vFy = position.y;');
s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uFill; uniform vec3 uTip; varying float vFy;\nvoid main() {\n  if (vFy > uFill) discard;').replace('#include <fog_fragment>', 'gl_FragColor.rgb += uTip * exp((vFy - uFill) * 45.0);\n  #include <fog_fragment>');
};
m.customProgramCacheKey = () => 'fill1'; return m;
}
export class Shown {
constructor(part, uCar, old = false) {
const b = part.box(); this.part = part; this.y = [b[1], b[4]]; this.group = new THREE.Group(); this.group.name = 'part-' + part.name; this.mats = [];
this.u = { uFill: { value: 1e3 }, uTip: { value: new THREE.Color(0, 0, 0) } };
this.um = { uFill: this.u.uFill, uDraw: { value: 1e3 }, uT: { value: 0 }, uK: { value: 1 }, uPx: { value: 1.6 }, uY: { value: new THREE.Vector2(b[1], b[4]) }, uC: { value: new THREE.Color(...GREEN) } };
this.solid = new THREE.Group(); this.wire = new THREE.Group(); this.group.add(this.solid, this.wire);
const onPaint = part.name === 'panels';
const dep = new THREE.ShaderMaterial({ uniforms: this.um, vertexShader: MESH_VS, fragmentShader: 'uniform float uFill, uDraw; varying vec3 vP; void main() { if (vP.y < uFill || vP.y > uDraw) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, 0.78); }', colorWrite: onPaint, transparent: onPaint, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false });
const lin = new THREE.ShaderMaterial({ uniforms: this.um, vertexShader: MESH_VS, fragmentShader: MESH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, extensions: { derivatives: true } });
this.mats.push(dep, lin);
for (const [f, G] of Object.entries(part.g)) {
if (!G.n) continue; const [kind, cap, base, rough] = FINISH[f], g = G.geometry(), S = THREE.DoubleSide;
const m = upTo(old ? new THREE.MeshMatcapMaterial({ matcap: (typeof old === 'function' ? old : TX.matcap)(cap, base), vertexColors: true, side: S }) : finish(kind, uCar, { base, rough, vertexColors: true, side: S }), this.u); m.userData = { name: f, base, metal: kind === 'rim' ? 0.9 : 0.1, rough };
const o = new THREE.Mesh(g, m), d = new THREE.Mesh(g, dep), l = new THREE.Mesh(g, lin); o.name = f; d.renderOrder = 7; l.renderOrder = 8; this.mats.push(m); this.solid.add(o); this.wire.add(d, l);
}
this.set(1);
}
set(fill, draw = 1, k = 1) {
const [a, b] = this.y, at = (v) => (v >= 1 ? 1e3 : v <= 0 ? -1e3 : lerp(a - 0.01, b + 0.01, v)), going = fill > 0 && fill < 1;
this.u.uFill.value = at(fill); this.um.uDraw.value = at(draw); this.um.uK.value = k; this.u.uTip.value.setRGB(...GREEN).multiplyScalar(going ? 1.6 : 0);
this.solid.visible = fill > 0; this.wire.visible = fill < 1 && draw > 0 && k > 0;
}
tick(dt) { this.um.uT.value += dt; }
dispose() { this.group.removeFromParent(); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const m of this.mats) { if (m.matcap && !m.matcap.userData.kept) m.matcap.dispose(); if (m.map) m.map.dispose(); m.dispose(); } }
}
export { THREE, lerp, sub, add3, cross, unit };

