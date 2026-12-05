// DEGEN DRIFT: the canyon's landmarks, modelled in code (ruling 54: "landmarks a player would name"). As alpinekit.js
// and props.js make theirs: each piece a small geometry in metres, standing on its base at the origin and facing +z,
// its own colours per vertex and an `emit` share for what lights itself. No words on anything: signs carry neon
// pictograms (kit.js signs) and bulbs. canyonmarks.js stands them in the world.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { merge } from './props.js?v=1.2.8';

const col = new THREE.Color();
function part(g, hex, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, emit = 0 } = {}) {
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  const n = g.index ? g.toNonIndexed() : g, cnt = n.attributes.position.count; col.set(hex);
  const c = new Float32Array(cnt * 3), e = new Float32Array(cnt).fill(emit);
  for (let i = 0; i < cnt; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  n.setAttribute('color', new THREE.BufferAttribute(c, 3)); n.setAttribute('emit', new THREE.BufferAttribute(e, 1));
  if (n.attributes.uv) n.deleteAttribute('uv');
  return n;
}
const box = (w, h, d, hex, o = {}) => part(new THREE.BoxGeometry(w, h, d), hex, o);
const cyl = (rt, rb, h, seg, hex, o = {}) => part(new THREE.CylinderGeometry(rt, rb, h, seg), hex, o);
function beam(a, b, t, hex, emit = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), g = new THREE.BoxGeometry(t, L, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)));
  return part(g, hex, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, emit });
}
// a pitched roof over w x d, its ridge along x, eave height y, rise r, overhang o
function roof(w, d, y, r, hex, o = 0.5) { const P = [], hw = w / 2 + o, hd = d / 2 + o; for (const sg of [1, -1]) P.push(part(new THREE.BoxGeometry(2 * hw, 0.16, Math.hypot(hd, r) + 0.1), hex, { rx: sg * Math.atan2(r, hd), y: y + r / 2, z: sg * hd / 2 })); return P; }
const WIN = '#ffc880', LIT = '#fff0d0';

// ---------------------------------------------------------------- the stop on the highway
// a filling station: a lit canopy on two pylons over two pump islands, a glass-fronted kiosk behind, an ice box, a
// sign pole at one end (its panel carries a neon pictogram)
export function gasStation() {
  const P = [box(17, 0.5, 9.5, '#e8e2d8', { y: 5.4, z: 1 }), box(17.1, 0.36, 9.6, '#c8342c', { y: 5.14, z: 1 }), box(15, 0.06, 7.5, LIT, { y: 5.06, z: 1, emit: 0.9 })];
  for (const x of [-4.4, 4.4]) { P.push(box(0.5, 5.1, 0.5, '#d8d2c8', { x, y: 2.55, z: 1 }), box(5.4, 0.22, 1.5, '#8a8680', { x, y: 0.11, z: 1 })); for (const dz of [-0.2, 2.2]) P.push(box(0.7, 1.7, 0.5, '#c8342c', { x: x + (dz > 0 ? 1.4 : -1.4), y: 1.05, z: 1 }), box(0.5, 0.42, 0.52, LIT, { x: x + (dz > 0 ? 1.4 : -1.4), y: 1.5, z: 1, emit: 0.4 }), box(0.72, 0.2, 0.52, '#e8e2d8', { x: x + (dz > 0 ? 1.4 : -1.4), y: 1.98, z: 1 })); }
  P.push(box(11, 3.5, 5, '#d8c4a8', { y: 1.75, z: -8 }), box(11.6, 0.3, 5.8, '#e8e2d8', { y: 3.62, z: -8 }), box(11.62, 0.3, 5.82, '#c8342c', { y: 3.3, z: -8 }), box(8, 1.9, 0.08, WIN, { x: -1, y: 1.8, z: -5.47, emit: 0.85 }), box(1.1, 2.2, 0.1, '#3a4a52', { x: 4.2, y: 1.1, z: -5.46 }));
  P.push(box(1.6, 1.2, 0.8, '#e0e6ea', { x: -6.6, y: 0.6, z: -5 }), box(1.62, 0.3, 0.82, '#3a6aa0', { x: -6.6, y: 1.05, z: -5 })); // the ice box
  P.push(cyl(0.16, 0.2, 10, 8, '#c8c2b8', { x: 10.5, y: 5, z: 4 }), box(3.2, 3.2, 0.3, '#1a1418', { x: 10.5, y: 8.6, z: 4 }), box(3.5, 0.2, 0.34, '#c8342c', { x: 10.5, y: 10.3, z: 4 }), box(2.2, 0.9, 0.3, '#1a1418', { x: 10.5, y: 6.2, z: 4 }), box(0.5, 0.5, 0.32, '#ff5a40', { x: 9.9, y: 6.2, z: 4, emit: 0.9 }), box(0.5, 0.5, 0.32, '#60ff90', { x: 11.1, y: 6.2, z: 4, emit: 0.6 }));
  return merge(P);
}
// a diner: a streamlined car of ribbed steel, rounded at both ends, a band of lit windows, a red stripe, a sign frame on the roof
export function diner() {
  const S = '#b4bcc4', P = [box(13, 3.1, 5, S, { y: 1.95 }), cyl(2.5, 2.5, 3.1, 14, S, { x: -6.5, y: 1.95 }), cyl(2.5, 2.5, 3.1, 14, S, { x: 6.5, y: 1.95 }), box(18.4, 0.4, 5.6, '#5a6068', { y: 0.2 })];
  P.push(box(13.2, 0.34, 5.1, '#c8342c', { y: 1.35 }), cyl(2.56, 2.56, 0.34, 14, '#c8342c', { x: -6.5, y: 1.35 }), cyl(2.56, 2.56, 0.34, 14, '#c8342c', { x: 6.5, y: 1.35 }));
  P.push(box(12, 1.15, 0.1, WIN, { y: 2.45, z: 2.5, emit: 0.85 }), box(13.3, 0.3, 5.3, '#e0e4e8', { y: 3.62 }), cyl(2.66, 2.66, 0.3, 14, '#e0e4e8', { x: -6.5, y: 3.62 }), cyl(2.66, 2.66, 0.3, 14, '#e0e4e8', { x: 6.5, y: 3.62 }));
  P.push(box(1.3, 2.3, 0.5, '#8a9098', { x: 0.9, y: 1.55, z: 2.7 }), box(1.0, 1.2, 0.08, WIN, { x: 0.9, y: 2.0, z: 2.97, emit: 0.7 }), box(2.2, 0.14, 1.6, '#c8342c', { x: 0.9, y: 2.9, z: 3.2 }), box(2.2, 0.3, 1.2, '#6a6a70', { x: 0.9, y: 0.25, z: 3.2 }));
  P.push(box(0.2, 2.6, 0.2, '#3a3e44', { x: -2.6, y: 5 }), box(0.2, 2.6, 0.2, '#3a3e44', { x: 2.6, y: 5 }), box(6.2, 2.6, 0.3, '#16121a', { y: 5.6 }), box(6.5, 0.16, 0.36, '#c8342c', { y: 6.98 }));
  return merge(P);
}
// a motor court: a long low row of rooms under a walkway roof (doors, windows, some lit), an office at one end
export function motel(n = 8) {
  const W = n * 3.6 + 5, A = '#c8906c', P = [box(W, 3.1, 6, A, { y: 1.55 }), box(W + 0.4, 0.4, 6.4, '#e0cdb4', { y: 3.3 }), box(W + 0.4, 0.14, 2.4, '#6a8a8a', { y: 2.75, z: 4.1 }), box(5, 4.4, 6.6, '#d8a078', { x: W / 2 - 2.5, y: 2.2, z: 0.3 }), box(5.4, 0.4, 7, '#e0cdb4', { x: W / 2 - 2.5, y: 4.6, z: 0.3 }), box(3.4, 1.7, 0.1, WIN, { x: W / 2 - 2.5, y: 2.1, z: 3.62, emit: 0.85 })];
  for (let k = 0; k < n; k++) { const x = -W / 2 + 2 + k * 3.6; P.push(box(1, 2.1, 0.1, '#3a8a8a', { x, y: 1.05, z: 3.02 }), box(1.3, 1.1, 0.1, WIN, { x: x + 1.6, y: 1.8, z: 3.02, emit: [0.8, 0.1, 0.75, 0.1, 0.1, 0.85, 0.7, 0.1][k % 8] }), box(0.16, 2.7, 0.16, '#e0cdb4', { x: x - 0.9, y: 1.35, z: 5.1 }), box(0.25, 0.2, 0.2, '#ffb060', { x, y: 2.5, z: 3.1, emit: 1 })); }
  return merge(P);
}
// its sign: a pole, an arrow of bulbs pointing in, a dark panel for a neon pictogram, a small lit box under it
export function motelSign() {
  const T = '#2a9a9a', P = [cyl(0.2, 0.26, 12, 8, '#c8c2b8', { y: 6 }), box(3.6, 3.6, 0.36, '#16121a', { y: 10.2 }), box(3.9, 0.22, 0.42, '#ff4a8a', { y: 12.1, emit: 0.5 }), box(5.6, 1.3, 0.34, T, { x: -0.6, y: 7.3 }), part(new THREE.CylinderGeometry(0, 1.5, 1.7, 3), T, { rz: Math.PI / 2, rx: Math.PI / 2, x: -4.2, y: 7.3 }), box(2.6, 0.8, 0.34, '#1a1418', { y: 5.9 }), box(2.2, 0.5, 0.36, '#ff4a40', { y: 5.9, emit: 0.85 })];
  for (let x = -3; x <= 2; x += 1) for (const y of [6.74, 7.86]) P.push(box(0.24, 0.2, 0.44, '#ffe090', { x, y, emit: 1 }));
  return merge(P);
}
// a water tower: a riveted tank under a cone on four braced legs, a ladder, a standpipe
export function waterTower(h = 15) {
  const S = '#4a3a34', P = [], a = 3.3, b = 2.5;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push(beam([sx * a, 0, sz * a], [sx * b, h, sz * b], 0.3, S));
  for (let k = 0; k < 3; k++) { const y0 = h * k / 3, y1 = h * (k + 1) / 3, r0 = a + (b - a) * k / 3, r1 = a + (b - a) * (k + 1) / 3; for (const sg of [1, -1]) P.push(beam([-r0, y0, sg * r0], [r1, y1, sg * r1], 0.22, S), beam([sg * r0, y0, -r0], [sg * r1, y1, r1], 0.22, S)); P.push(box(2 * r1 + 0.3, 0.22, 0.22, S, { y: y1, z: r1 }), box(2 * r1 + 0.3, 0.22, 0.22, S, { y: y1, z: -r1 }), box(0.22, 0.22, 2 * r1, S, { x: r1, y: y1 }), box(0.22, 0.22, 2 * r1, S, { x: -r1, y: y1 })); }
  P.push(cyl(4.4, 4.4, 0.2, 18, S, { y: h + 0.1 }), cyl(3.9, 3.9, 5.2, 18, '#b4a894', { y: h + 2.8 }), cyl(3.94, 3.94, 0.5, 18, '#8a5a3c', { y: h + 1.2 }), cyl(3.94, 3.94, 0.3, 18, '#7a6a5a', { y: h + 4.2 }), part(new THREE.ConeGeometry(4.3, 2.3, 18), '#6a4636', { y: h + 6.55 }), box(0.2, 0.5, 0.2, '#ff3020', { y: h + 7.9, emit: 1 }));
  P.push(cyl(0.18, 0.18, h, 6, '#6a6a6a', { y: h / 2 }), beam([b + 0.3, h, 0.85], [a + 0.3, 0, 0.85], 0.2, '#7a7a7a'));
  return merge(P);
}
// a billboard: a dark board on two posts, a catwalk and two lamps under it
export function billboard() { const P = [box(0.4, 9, 0.4, '#2a1e22', { x: -4, y: 4.5 }), box(0.4, 9, 0.4, '#2a1e22', { x: 4, y: 4.5 }), box(11, 5.5, 0.4, '#140c14', { y: 9.5 }), box(11.4, 0.2, 0.5, '#4a3a34', { y: 12.35 }), box(11, 0.1, 1.2, '#3a2e2e', { y: 6.6, z: 0.7 })]; for (const x of [-3, 3]) P.push(beam([x, 6.7, 1.2], [x, 7.1, 1.9], 0.1, '#3a2e2e'), box(0.4, 0.2, 0.3, LIT, { x, y: 7.2, z: 1.9, emit: 0.9 })); return merge(P); }

// ---------------------------------------------------------------- the mine
// the headframe: two tall legs and their back stays, sheave wheels at the head, the shaft's collar at its foot
export function headframe(h = 15) {
  const T = '#4e3a2a', P = [];
  for (const z of [-1.5, 1.5]) P.push(beam([-1.2, 0, z], [-0.5, h, z * 0.5], 0.4, T), beam([1.2, 0, z], [0.5, h, z * 0.5], 0.4, T), beam([-0.5, h, z * 0.5], [-9, 0, z], 0.34, T));
  for (let k = 1; k <= 4; k++) { const y = h * k / 5, w = 1.2 - 0.7 * k / 5, d = 1.5 - 0.75 * k / 5; P.push(box(2 * w + 0.4, 0.2, 0.2, T, { y, z: d }), box(2 * w + 0.4, 0.2, 0.2, T, { y, z: -d }), box(0.2, 0.2, 2 * d, T, { x: w, y }), box(0.2, 0.2, 2 * d, T, { x: -w, y }), beam([-w, y, d], [w, y - h / 5, d], 0.14, T), beam([-w, y, -d], [w, y - h / 5, -d], 0.14, T)); }
  P.push(box(1.8, 0.3, 2.2, T, { y: h + 0.15 }), cyl(1.3, 1.3, 0.16, 16, '#3a3a40', { rx: Math.PI / 2, y: h + 1.4, z: 0.45 }), cyl(1.3, 1.3, 0.16, 16, '#3a3a40', { rx: Math.PI / 2, y: h + 1.4, z: -0.45 }), box(0.3, 0.3, 1.4, '#2a2a30', { y: h + 1.4 }), beam([-1.2, h + 1.6, 0], [-11, 2.2, 0], 0.07, '#1a1a1e'), box(3.2, 0.7, 3.8, '#5a4a3c', { y: 0.35 }), box(2, 0.9, 2.4, '#0c0a0c', { y: 0.5 }));
  return merge(P);
}
// the hoist house: a shed of rusted sheet under a pitched roof, a stack, one lit window
export function hoistHouse() { const R = '#7a4a34'; return merge([box(8, 4.4, 6, R, { y: 2.2 }), ...roof(8, 6, 4.4, 1.7, '#5a382c', 0.5), cyl(0.4, 0.5, 5, 8, '#3a3034', { x: 2.6, y: 6.5, z: -1.4 }), box(1.6, 1.1, 0.1, WIN, { x: -1.6, y: 2.4, z: 3.02, emit: 0.8 }), box(1.4, 2.4, 0.1, '#2a1e1a', { x: 2, y: 1.2, z: 3.02 }), box(0.3, 0.2, 0.2, '#ffb060', { x: 2, y: 2.8, z: 3.12, emit: 1 }), box(8.04, 0.12, 6.04, '#5a382c', { y: 1.5 }), box(8.04, 0.12, 6.04, '#5a382c', { y: 3 })]); }
// the tipple: an ore bin on stilts with a chute down to the track
export function tipple() { const T = '#4e3a2a', P = [box(5, 3.6, 4, '#6a4a36', { y: 7 }), ...roof(5, 4, 8.8, 1.2, '#5a382c', 0.3), beam([0, 5.4, 2], [0, 2.4, 5.4], 0.9, '#5a4434'), box(5.04, 0.14, 4.04, '#3a2a22', { y: 6.2 }), box(5.04, 0.14, 4.04, '#3a2a22', { y: 7.8 })]; for (const [x, z] of [[-2.2, -1.7], [2.2, -1.7], [-2.2, 1.7], [2.2, 1.7]]) P.push(box(0.34, 5.2, 0.34, T, { x, y: 2.6, z })); P.push(beam([-2.2, 0.4, 1.7], [2.2, 5, 1.7], 0.18, T), beam([2.2, 0.4, -1.7], [-2.2, 5, -1.7], 0.18, T), beam([-2.2, 0.4, -1.7], [-2.2, 5, 1.7], 0.18, T), beam([2.2, 0.4, 1.7], [2.2, 5, -1.7], 0.18, T)); return merge(P); }
// an ore cart on its rails (a short length of track under it), heaped
export function oreCart() { const P = [box(1.5, 0.9, 1.0, '#6a3e2c', { y: 0.95 }), box(1.7, 0.12, 1.2, '#4a2e22', { y: 1.42 }), part(new THREE.ConeGeometry(0.62, 0.5, 6), '#8a6a52', { y: 1.66 }), box(3.4, 0.08, 0.08, '#3a3a40', { y: 0.12, z: 0.42 }), box(3.4, 0.08, 0.08, '#3a3a40', { y: 0.12, z: -0.42 })]; for (const [x, z] of [[-0.5, 0.42], [0.5, 0.42], [-0.5, -0.42], [0.5, -0.42]]) P.push(cyl(0.24, 0.24, 0.1, 10, '#2a2a30', { rx: Math.PI / 2, x, y: 0.36, z })); for (let x = -1.5; x <= 1.5; x += 0.6) P.push(box(0.16, 0.08, 1.3, '#3e2e24', { x, y: 0.05 })); return merge(P); }
// an adit: a timbered mouth into the hill, black inside, a lantern on its post
export function adit() { const T = '#4e3a2a'; return merge([box(0.4, 2.8, 0.4, T, { x: -1.5, y: 1.4 }), box(0.4, 2.8, 0.4, T, { x: 1.5, y: 1.4 }), box(3.8, 0.44, 0.5, T, { y: 3 }), box(2.7, 2.7, 3, '#070607', { y: 1.35, z: -1.4 }), box(3.6, 0.3, 3.2, T, { y: 3.3, z: -1.5 }), box(0.3, 0.3, 0.3, '#ffb060', { x: 1.5, y: 2.4, z: 0.36, emit: 1 }), box(2.4, 0.06, 3, '#3a3a40', { y: 0.05, z: 1.4 })]); }

// ---------------------------------------------------------------- the railroad
// a length of track on its ballast (L along x), and a trestle bent h tall under it
export function track(L = 13) { const P = [box(L, 0.5, 3.4, '#5a4a44', { y: -0.25 }), box(L, 0.16, 2.7, '#2e241e', { y: 0.08 }), box(L, 0.14, 0.12, '#8a8a92', { y: 0.23, z: 0.75 }), box(L, 0.14, 0.12, '#8a8a92', { y: 0.23, z: -0.75 })]; return merge(P); }
export function bent(h = 8) { const T = '#4a3626', P = [box(0.5, 0.5, 4.4, T, { y: -0.75 })], w = 1.6, f = 1.6 + h * 0.16; for (const s of [-1, 1]) P.push(beam([0, -1, s * w], [0, -h - 1.5, s * f], 0.42, T), beam([0, -1, s * 0.5], [0, -h - 1.5, s * 0.55], 0.36, T)); for (let y = 3.2; y < h; y += 3.2) { const ww = w + (f - w) * y / h; P.push(box(0.2, 0.26, 2 * ww + 0.6, T, { y: -1 - y }), beam([0, -1 - y + 3.1, -ww * 0.9], [0, -1 - y, ww], 0.16, T)); } return merge(P); }
export function railPortal() { const C = '#6a625c'; return merge([box(1, 6.4, 1.2, C, { x: -3, y: 3.2 }), box(1, 6.4, 1.2, C, { x: 3, y: 3.2 }), box(7.4, 1.2, 1.2, C, { y: 6.6 }), box(5, 5.8, 1.6, '#060506', { y: 2.9, z: -0.3 })]); }
// a freight train, its head at the origin running toward +z: a diesel, then box cars, a hopper, a tanker, a flat of
// crates, a caboose with its windows lit
export function freight() {
  const P = [], truck = (z) => { for (const dz of [-3.6, 3.6]) P.push(box(2.2, 0.8, 2.4, '#1a1a1e', { y: 0.7, z: z + dz })); };
  P.push(box(2.9, 2.5, 9.4, '#d8782a', { y: 2.5, z: -5.2 }), box(3, 3.4, 3.2, '#d8782a', { y: 2.95, z: -11.4 }), box(2.9, 2, 2, '#d8782a', { y: 2.25, z: -14 }), box(3.02, 0.5, 15, '#1e1e24', { y: 1.35, z: -7.6 }), box(2.6, 0.9, 0.1, '#1c2634', { y: 3.9, z: -9.78 }), box(0.5, 0.4, 0.2, '#fff4d0', { y: 3.4, z: -0.42, emit: 1 }), box(0.3, 0.3, 0.2, '#fff4d0', { x: -0.9, y: 1.7, z: -0.42, emit: 1 }), box(0.3, 0.3, 0.2, '#fff4d0', { x: 0.9, y: 1.7, z: -0.42, emit: 1 }), box(2.95, 0.5, 9.5, '#2a2a30', { y: 3.9, z: -5.2 }), cyl(0.3, 0.36, 0.7, 8, '#2a2a30', { y: 4.3, z: -3 }));
  truck(-7.6);
  const cars = [['box', '#7a3a2a'], ['hopper', '#6a6a70'], ['box', '#3a5a4a'], ['tank', '#1e1e22'], ['flat', '#5a4a3a'], ['box', '#8a6a2a'], ['caboose', '#b8322a']];
  cars.forEach(([kind, hex], k) => {
    const z = -24.6 - k * 14.6; truck(z); P.push(box(2.9, 0.4, 13.2, '#1e1e24', { y: 1.3, z }));
    if (kind === 'box') P.push(box(2.9, 3, 13, hex, { y: 3, z }), box(2.96, 2.7, 2.6, '#3a221a', { y: 2.9, z: z + 0.4 }), box(3, 0.16, 13.1, '#2a2226', { y: 4.56, z }));
    if (kind === 'hopper') { P.push(box(2.9, 2.2, 13, hex, { y: 3.4, z })); for (const dz of [-4, 0, 4]) P.push(part(new THREE.CylinderGeometry(1.5, 0.5, 1.3, 4), hex, { ry: Math.PI / 4, y: 1.9, z: z + dz })); P.push(box(2.6, 0.3, 12.4, '#8a6a52', { y: 4.6, z })); }
    if (kind === 'tank') P.push(cyl(1.45, 1.45, 12.4, 14, hex, { rx: Math.PI / 2, y: 3, z }), cyl(0.5, 0.5, 0.7, 10, hex, { y: 4.6, z }), box(0.1, 0.5, 12, '#c8c8c8', { x: 1.46, y: 3, z }));
    if (kind === 'flat') for (const [dz, c2] of [[-4, '#8a7a5a'], [-0.6, '#6a7a8a'], [3.4, '#9a5a3a']]) P.push(box(2.4, 2, 3, c2, { y: 2.5, z: z + dz }));
    if (kind === 'caboose') P.push(box(2.9, 2.7, 10, hex, { y: 2.85, z: z + 1 }), box(2, 1, 2.6, hex, { y: 4.7, z: z + 1 }), box(2.2, 0.16, 2.9, '#2a2226', { y: 5.28, z: z + 1 }), box(2.94, 0.8, 1.4, WIN, { y: 3.2, z: z + 3.4, emit: 0.8 }), box(2.94, 0.8, 1.4, WIN, { y: 3.2, z: z - 1.2, emit: 0.8 }), box(0.3, 0.3, 0.2, '#ff3020', { y: 2.2, z: z - 4.1, emit: 1 }));
  });
  return merge(P);
}

// ---------------------------------------------------------------- power, the drive-in, the dish
// a transmission tower: four legs to a waist, a mast, three cross-arms with their insulators; arms along x
export function pylon(h = 30) {
  const S = '#6a7078', P = [], w = 3.2, top = h, waist = h * 0.55;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push(beam([sx * w, 0, sz * w], [sx * 0.9, waist, sz * 0.9], 0.3, S), beam([sx * 0.9, waist, sz * 0.9], [sx * 0.35, top, sz * 0.35], 0.24, S));
  for (let k = 0; k < 3; k++) { const y0 = waist * k / 3, y1 = waist * (k + 1) / 3, r0 = w - (w - 0.9) * k / 3, r1 = w - (w - 0.9) * (k + 1) / 3; for (const sg of [1, -1]) P.push(beam([-r0, y0, sg * r0], [r1, y1, sg * r1], 0.26, S), beam([sg * r0, y0, r0], [sg * r1, y1, -r1], 0.26, S)); }
  for (const [y, L] of [[top - 1.5, 5.5], [top - 6, 7.5], [top - 10.5, 6]]) { P.push(box(2 * L, 0.36, 0.5, S, { y }), beam([-L, y, 0], [0, y + 2.2, 0], 0.24, S), beam([L, y, 0], [0, y + 2.2, 0], 0.24, S)); for (const sx of [-1, 1]) P.push(box(0.26, 1.6, 0.26, '#3a4a5a', { x: sx * (L - 0.4), y: y - 0.9 })); }
  P.push(box(0.3, 0.3, 0.3, '#ff3020', { y: top + 0.6, emit: 1 }), cyl(0.05, 0.05, 1, 4, S, { y: top + 0.3 }));
  return merge(P);
}
// the drive-in's screen: a great pale board on a braced frame (it faces +z), dimly lit
export function driveInScreen() {
  const S = '#4a4a50', P = [box(27, 12, 0.5, '#9a968e', { y: 10 }), box(26, 11, 0.06, '#98a2c0', { y: 10, z: 0.28, emit: 0.2 }), box(27.4, 0.4, 0.7, S, { y: 16.2 }), box(27.4, 0.4, 0.7, S, { y: 3.8 })];
  for (let x = -12; x <= 12; x += 6) P.push(box(0.4, 16, 0.4, S, { x, y: 8, z: -0.5 }), beam([x, 13, -0.5], [x, 0, -6.5], 0.34, S), beam([x, 6, -0.5], [x, 0, -3.2], 0.24, S));
  for (const y of [5, 9, 13]) P.push(box(24.4, 0.2, 0.2, S, { y, z: -0.5 }));
  return merge(P);
}
export function speakerPost() { return merge([cyl(0.08, 0.09, 1.3, 6, '#6a6a70', { y: 0.65 }), box(0.6, 0.3, 0.2, '#8a8478', { y: 1.3 })]); }
export function booth() { return merge([box(4.4, 3, 3.4, '#b89a7a', { y: 1.5 }), box(4.8, 0.3, 3.8, '#6a4636', { y: 3.15 }), box(1.4, 0.4, 0.1, LIT, { y: 2.2, z: 1.72, emit: 1 }), box(1, 2, 0.1, '#3a2a22', { x: -1.4, y: 1, z: 1.72 }), box(1.2, 0.8, 0.1, WIN, { x: 1.3, y: 1.6, z: 1.72, emit: 0.6 })]); }
// a radio telescope: a dish of radius r tilted to the sky on its yoke and tower, the receiver on four struts, a beacon
export function dish(r = 11) {
  const W = '#d4d8dc', P = [box(r * 0.7, 0.8, r * 0.7, '#8a8680', { y: 0.4 }), part(new THREE.CylinderGeometry(r * 0.12, r * 0.24, r * 0.9, 6), W, { y: 0.8 + r * 0.45 }), box(r * 0.2, r * 0.2, r * 0.9, '#b8bcc2', { y: 0.8 + r * 0.95 })];
  const prof = []; for (let k = 0; k <= 8; k++) { const t = k / 8; prof.push(new THREE.Vector2(t * r, t * t * r * 0.3)); }
  const cup = new THREE.Group(), tilt = 0.75, cy = 0.8 + r * 1.05; void cup;
  const bowl = (hex, flip, emit = 0) => { const g = new THREE.LatheGeometry(prof, 20); if (flip) g.scale(1, 1, -1); const p = part(g, hex, { emit }); p.rotateX(tilt); p.translate(0, cy, 0); return p; };
  P.push(bowl('#e6e8ec', true), bowl('#a8acb4', false));
  const R = new THREE.Matrix4().makeRotationX(tilt), pt = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(R); return [v.x, v.y + cy, v.z]; };
  const f = pt(0, r * 0.85, 0); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P.push(beam(pt(x * r * 0.7, 0.49 * r * 0.3, z * r * 0.7), f, r * 0.02, '#c8ccd2'));
  P.push(box(r * 0.12, r * 0.12, r * 0.12, '#8a8e96', { x: f[0], y: f[1], z: f[2] }), box(0.4, 0.4, 0.4, '#ff3020', { x: f[0], y: f[1] + r * 0.1, z: f[2], emit: 1 }));
  return merge(P);
}

// ---------------------------------------------------------------- the ghost town
// a false-fronted building of grey boards: v 0 a saloon (two storeys, a balcony), 1 a store, 2 a livery (a barn
// door), 3 a church (a steeple), 4 a stone jail; windows dark, some boarded
export function falseFront(v = 0) {
  const B = ['#57483c', '#5e4e3e', '#4c4037', '#77716a', '#68625a'][v], D = '#2a221e', W = [9, 7, 9, 6, 5][v], H = [6, 3.6, 5, 4.6, 3][v], Dp = [9, 8, 10, 10, 5][v], P = [box(W, H, Dp, B, { y: H / 2 })];
  if (v === 3) { P.push(...roof(W, Dp, H, 2.6, '#4a4038', 0.4).map((g) => { g.rotateY(Math.PI / 2); return g; }), box(2.4, 5, 2.4, B, { y: H + 2.5, z: Dp / 2 - 1.2 }), part(new THREE.ConeGeometry(2, 4.4, 4), '#4a4038', { ry: Math.PI / 4, y: H + 7.2, z: Dp / 2 - 1.2 }), box(0.14, 1.4, 0.14, D, { y: H + 10, z: Dp / 2 - 1.2 }), box(0.8, 0.14, 0.14, D, { y: H + 10.2, z: Dp / 2 - 1.2 }), box(1.4, 2.6, 0.1, D, { y: 1.3, z: Dp / 2 + 0.03 }), box(1, 1.2, 0.1, '#1a1a22', { y: H + 3, z: Dp / 2 + 0.03 })); return merge(P); }
  if (v === 4) { for (const x of [-1.3, 1.3]) P.push(box(0.9, 0.9, 0.1, '#0c0a0c', { x, y: 1.9, z: Dp / 2 + 0.03 }), box(0.06, 0.9, 0.12, '#3a3a40', { x: x - 0.2, y: 1.9, z: Dp / 2 + 0.05 }), box(0.06, 0.9, 0.12, '#3a3a40', { x: x + 0.2, y: 1.9, z: Dp / 2 + 0.05 })); P.push(box(1, 2, 0.1, '#3a3a40', { y: 1, z: Dp / 2 + 0.03 }), box(W + 0.4, 0.3, Dp + 0.4, '#5a544c', { y: H + 0.15 })); return merge(P); }
  for (let y = 0.5; y < H + 1.6; y += 0.5) P.push(box(W + 0.34, 0.05, 0.34, '#3a3028', { y, z: Dp / 2 })); // the boards' shadow lines
  for (let y = 0.5; y < H; y += 0.5) P.push(box(W + 0.05, 0.05, Dp - 0.3, '#3a3028', { y, z: -0.2 }));
  P.push(box(W + 0.3, H + 1.8, 0.3, B, { y: (H + 1.8) / 2, z: Dp / 2 }), box(W + 0.7, 0.3, 0.5, '#4a4038', { y: H + 1.9, z: Dp / 2 }), box(W + 0.4, 0.14, 2.6, '#4a4038', { y: 3, z: Dp / 2 + 1.4, rx: 0.1 }), box(W + 0.4, 0.2, 2.8, '#5a4e42', { y: 0.2, z: Dp / 2 + 1.5 }));
  for (const x of [-W / 2 + 0.3, 0, W / 2 - 0.3]) P.push(box(0.18, 2.8, 0.18, D, { x, y: 1.5, z: Dp / 2 + 2.6 }));
  if (v === 2) P.push(box(3.4, 3.2, 0.1, D, { y: 1.6, z: Dp / 2 + 0.18 }), beam([-1.7, 0.1, Dp / 2 + 0.26], [1.7, 3.1, Dp / 2 + 0.26], 0.14, B), box(1.2, 1.2, 0.1, D, { y: H + 0.3, z: Dp / 2 + 0.18 }));
  else { P.push(box(1.1, 2.2, 0.1, D, { x: v ? 1.6 : 0, y: 1.2, z: Dp / 2 + 0.18 })); for (const x of v ? [-1.6] : [-2.8, 2.8]) P.push(box(1.5, 1.3, 0.1, '#14141a', { x, y: 1.8, z: Dp / 2 + 0.18 }), beam([x - 0.8, 1.3, Dp / 2 + 0.26], [x + 0.8, 2.3, Dp / 2 + 0.26], 0.14, B)); }
  if (v === 0) { P.push(box(W + 0.4, 0.14, 1.6, '#4a4038', { y: 3.2, z: Dp / 2 + 0.95 })); for (let x = -W / 2; x <= W / 2; x += 0.75) P.push(box(0.08, 0.9, 0.08, D, { x, y: 3.7, z: Dp / 2 + 1.7 })); P.push(box(W + 0.4, 0.08, 0.1, D, { y: 4.15, z: Dp / 2 + 1.7 })); for (const x of [-2.8, 0, 2.8]) P.push(box(1.1, 1.5, 0.1, '#14141a', { x, y: 4.6, z: Dp / 2 + 0.18 })); }
  return merge(P);
}
export function trough() { return merge([box(3, 0.7, 1, '#5a4a3c', { y: 0.5 }), box(2.7, 0.1, 0.7, '#1a2a30', { y: 0.82 }), box(0.2, 0.5, 1, '#4a3a2e', { x: -1.2, y: 0.25 }), box(0.2, 0.5, 1, '#4a3a2e', { x: 1.2, y: 0.25 }), box(4, 0.12, 0.12, '#4a3a2e', { y: 1.1, z: 1.6 }), box(0.14, 1.1, 0.14, '#4a3a2e', { x: -1.8, y: 0.55, z: 1.6 }), box(0.14, 1.1, 0.14, '#4a3a2e', { x: 1.8, y: 0.55, z: 1.6 })]); }
export function cross() { return merge([box(0.12, 1.3, 0.1, '#6a5a4a', { y: 0.65, rz: 0.06 }), box(0.7, 0.12, 0.1, '#6a5a4a', { y: 0.95 }), box(0.9, 0.16, 1.7, '#7a6252', { y: 0.08, z: 0.9 })]); }
export function wagon() { const T = '#5a4636', P = [box(1.4, 0.7, 3.2, T, { y: 1.25 }), box(1.5, 0.1, 3.3, '#4a382c', { y: 0.92 }), beam([0, 0.95, 1.6], [0, 0.3, 3.8], 0.1, T)]; for (const [x, z] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1]]) { P.push(cyl(0.6, 0.6, 0.08, 12, '#3a2e26', { rz: Math.PI / 2, x, y: 0.6, z })); } P.push(cyl(0.6, 0.6, 0.08, 12, '#3a2e26', { rx: 1.2, x: 1.3, y: 0.2, z: -1.5 })); return merge(P); }

// ---------------------------------------------------------------- the wreck
// an old twin-engined airliner that came down long ago: the fuselage broken behind the wing, one wing in the sand,
// the tail up; plane() is the hull, planeWing() the wing that lies apart
export function plane() {
  const A = '#a4aab0', Dk = '#6a7078', P = [];
  P.push(cyl(1.5, 1.5, 9, 12, A, { rx: Math.PI / 2, y: 1.3, z: 3 }), part(new THREE.SphereGeometry(1.5, 12, 8, 0, 6.3, 0, 1.6), A, { rx: Math.PI / 2, y: 1.3, z: 7.5 }), box(2.2, 0.6, 0.1, '#1a2028', { y: 2.2, z: 8.2, rx: -0.5 }), box(3.02, 0.3, 8.6, '#8a4038', { y: 1.5, z: 3 }));
  for (let z = 0; z <= 6; z += 1.2) P.push(box(3.04, 0.42, 0.5, '#1a2028', { y: 2, z }));
  P.push(part(new THREE.CylinderGeometry(1.5, 0.5, 9, 12), A, { rx: Math.PI / 2, ry: 0.28, rz: 0.1, x: -1.4, y: 1.5, z: -6.6 }), box(0.2, 3.4, 2.8, A, { x: -2.6, y: 3.8, z: -10.2, ry: 0.28 }), box(0.22, 1.2, 2.82, '#8a4038', { x: -2.6, y: 4.9, z: -10.2, ry: 0.28 }), box(5.6, 0.2, 1.8, A, { x: -2.6, y: 2.3, z: -10.2, ry: 0.28 }), cyl(1.42, 1.42, 0.1, 12, '#101014', { rx: Math.PI / 2, y: 1.3, z: -1.52 }));
  P.push(box(10, 0.36, 3.6, A, { x: -6.2, y: 0.9, z: 3.2, rz: 0.13 }), cyl(0.8, 0.9, 3.4, 10, Dk, { rx: Math.PI / 2, x: -4.6, y: 1.1, z: 4.4 }), beam([-4.6, 1.1, 6.2], [-5.4, 2.6, 6.3], 0.2, '#2a2a30'), beam([-4.6, 1.1, 6.2], [-3.4, 0.3, 6.5], 0.2, '#2a2a30'), box(2.2, 0.36, 3.2, A, { x: 2.4, y: 1.0, z: 3.2 }));
  return merge(P);
}
export function planeWing() { const A = '#a4aab0'; return merge([box(9, 0.34, 3.2, A, { x: 0, y: 0.45, rz: -0.07 }), box(2.4, 0.36, 3.22, '#8a4038', { x: 3.2, y: 0.36, rz: -0.07 }), cyl(0.8, 0.9, 3.2, 10, '#6a7078', { rx: Math.PI / 2, x: -1.6, y: 0.8, z: 1 }), cyl(0.3, 0.3, 0.3, 8, '#2a2a30', { rx: Math.PI / 2, x: -1.6, y: 0.8, z: 2.7 })]); }
// a telephone pole with its cross-arm, a route marker (a blank shield on a post), a mailbox row
export function telePole(h = 8.5) { return merge([cyl(0.12, 0.17, h, 6, '#3a2c24', { y: h / 2 }), box(2.4, 0.2, 0.2, '#3a2c24', { y: h - 0.6 })]); }
export function routeMarker() { return merge([box(0.08, 2.2, 0.08, '#8a8a90', { y: 1.1 }), box(0.62, 0.5, 0.04, '#e8e8e8', { y: 2.1, z: 0.05 }), part(new THREE.CylinderGeometry(0.31, 0.02, 0.3, 3), '#e8e8e8', { rx: Math.PI / 2, rz: Math.PI, y: 1.72, z: 0.05 }), box(0.5, 0.36, 0.05, '#18181c', { y: 2.1, z: 0.07 })]); }
export function mailboxes() { const P = [box(2.4, 0.1, 0.2, '#5a4636', { y: 1.05 }), box(0.12, 1.05, 0.12, '#5a4636', { x: -1, y: 0.52 }), box(0.12, 1.05, 0.12, '#5a4636', { x: 1, y: 0.52 })]; [['#b8b8c0', -0.8], ['#8a3a30', -0.25], ['#b8b8c0', 0.3], ['#4a6a8a', 0.85]].forEach(([c, x]) => P.push(box(0.26, 0.26, 0.5, c, { x, y: 1.24 }))); return merge(P); }
