// DEGEN DRIFT: the mountain's landmarks, modelled in code (ruling 54, the mountain showpiece: "more unique elements").
// Each piece is a small geometry in metres, standing on its base at the origin and facing +z, with its own colours per
// vertex and an `emit` share for what lights itself (a window, a lamp, a beacon, a fire), exactly as props.js makes the
// roadside kit: pure geometry, so Node can build them too (tools/kitglb.mjs). alpinemarks.js stands them in the world.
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
// a beam from a to b (metres), t thick
function beam(a, b, t, hex, emit = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), g = new THREE.BoxGeometry(t, L, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)));
  return part(g, hex, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, emit });
}
// a pitched roof over w x d, its ridge along x, eave height y, rise r, overhang o
function roof(w, d, y, r, hex, o = 0.5, snow = null) {
  const P = [], hw = w / 2 + o, hd = d / 2 + o;
  for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(2 * hw, 0.16, Math.hypot(hd, r) + 0.1); P.push(part(g, snow || hex, { rx: sg * Math.atan2(r, hd), y: y + r / 2, z: sg * hd / 2 })); }
  return P;
}
const WIN = '#ffc880';

// ---------------------------------------------------------------- houses
// a log chalet: v 0 small cabin, 1 chalet with a balcony, 2 a long woodshed open at the front
export function chalet(v = 0) {
  const W = v === 1 ? 9 : v === 2 ? 7 : 6.2, Dp = v === 1 ? 7 : v === 2 ? 3.4 : 5, H = v === 1 ? 5 : 2.7, wood = ['#5a3c2a', '#4a3026', '#6a4a34'][v], P = [];
  P.push(box(W + 0.4, 0.7, Dp + 0.4, '#6a6a72', { y: 0.35 })); // a stone footing
  if (v === 2) { for (const x of [-W / 2, 0, W / 2]) P.push(box(0.22, H, 0.22, wood, { x, y: 0.7 + H / 2, z: Dp / 2 })); P.push(box(W, H, 0.2, wood, { y: 0.7 + H / 2, z: -Dp / 2 }), box(W - 0.5, 1.5, Dp - 0.8, '#7a5a3c', { y: 1.45 })); }
  else {
    P.push(box(W, H, Dp, wood, { y: 0.7 + H / 2 }));
    for (let y = 1.1; y < 0.7 + H; y += 0.42) P.push(box(W + 0.06, 0.05, Dp + 0.06, '#2e1e16', { y })); // the logs' shadow lines
    for (const x of v === 1 ? [-3, -1, 1, 3] : [-1.8, 1.8]) for (const y of v === 1 ? [2, 4.3] : [2]) P.push(box(0.9, 0.95, 0.08, WIN, { x, y, z: Dp / 2 + 0.03, emit: x * y % 2 > -5 && (x + y) % 3 !== 0 ? 0.95 : 0.12 }), box(1.06, 0.1, 0.12, '#2e1e16', { x, y: y - 0.55, z: Dp / 2 + 0.05 }));
    P.push(box(0.95, 1.9, 0.08, '#2e1e16', { x: v === 1 ? 0 : 0.2, y: 1.65, z: Dp / 2 + 0.03 }), box(0.9, 0.9, 0.08, WIN, { x: W / 2 + 0.03, y: 2, z: 0, ry: Math.PI / 2, emit: 0.9 }));
    if (v === 1) { P.push(box(W + 0.6, 0.14, 1.3, wood, { y: 3.4, z: Dp / 2 + 0.6 })); for (let x = -W / 2; x <= W / 2; x += 0.6) P.push(box(0.07, 0.9, 0.07, '#3a281c', { x, y: 3.9, z: Dp / 2 + 1.2 })); P.push(box(W + 0.6, 0.08, 0.1, '#3a281c', { y: 4.35, z: Dp / 2 + 1.2 })); }
    P.push(box(0.7, 1.9, 0.7, '#6e6a70', { x: W * 0.28, y: 0.7 + H + 1.4, z: -Dp * 0.15 }), box(0.3, 0.2, 0.12, '#ffb060', { x: -W / 2 + 0.6, y: 2.75, z: Dp / 2 + 0.1, emit: 1 }));
  }
  P.push(...roof(W, Dp, 0.7 + H, v === 1 ? 2.4 : 1.7, '#3a2c2a', 0.7));
  return merge(P);
}
// a chapel: a nave, a square tower with a spire, lit lancet windows
export function chapel() {
  const P = [box(6, 5, 10, '#b8b0a4', { y: 2.5 }), box(3.4, 11, 3.4, '#b0a89c', { y: 5.5, z: 6 }), ...roof(6, 10, 5, 3, '#4a3a38', 0.4)];
  P.push(part(new THREE.ConeGeometry(2.7, 7, 4), '#4a3a38', { ry: Math.PI / 4, y: 14.5, z: 6 }), box(0.14, 1.3, 0.14, '#c8b060', { y: 18.5, z: 6 }));
  for (const z of [-3, 0, 3]) for (const x of [-3.02, 3.02]) P.push(box(0.08, 2.4, 0.9, WIN, { x, y: 2.7, z, emit: 0.85 }));
  P.push(box(1.5, 2.6, 0.1, '#3a2a22', { y: 1.3, z: 7.72 }), box(0.8, 1.2, 0.08, '#ffe0a0', { y: 8.6, z: 7.72, emit: 0.9 }), box(0.8, 1.2, 0.08, '#ffe0a0', { x: 1.72, y: 8.6, z: 6, ry: Math.PI / 2, emit: 0.9 }));
  return merge(P);
}
// the old sawmill: an open shed on posts over a saw bench, a log ramp, a sawdust heap, a stack
export function sawmill() {
  const W = 16, Dp = 8, P = [box(W, 0.5, Dp, '#5a5a60', { y: 0.25 })];
  for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-3.6, 3.6]) P.push(box(0.35, 5, 0.35, '#4a3226', { x, y: 3 }), box(0.35, 5, 0.35, '#4a3226', { x, y: 3, z }));
  P.push(box(W, 3.4, 0.2, '#5a3c2a', { y: 3.8, z: -3.7 }), ...roof(W, Dp, 5.5, 2, '#4a3030', 0.8));
  P.push(box(9, 0.9, 1.4, '#6a6a70', { y: 0.95 }), cyl(1.15, 1.15, 0.08, 20, '#c0c4cc', { rx: Math.PI / 2, y: 1.9, x: 1 }), box(5, 0.5, 0.9, '#b08a5a', { x: -2.6, y: 1.65 })); // the bench, the blade, a log on it
  for (let k = 0; k < 5; k++) P.push(cyl(0.32, 0.32, 5, 8, '#8a6442', { rz: Math.PI / 2, x: 11.5, y: 0.4 + k * 0.5, z: -2 + k * 0.5 })); // the ramp's logs
  P.push(beam([8.4, 0.2, 2], [14, 2.6, 2], 0.25, '#4a3226'), beam([8.4, 0.2, -1], [14, 2.6, -1], 0.25, '#4a3226'));
  P.push(part(new THREE.ConeGeometry(3, 2.4, 9), '#c8a468', { x: -11, y: 1.2, z: 1 }), cyl(0.45, 0.6, 9, 8, '#3a3438', { x: -6, y: 6, z: -4.6 }));
  P.push(box(2.2, 1.2, 0.1, WIN, { x: 4, y: 3.6, z: -3.58, emit: 0.9 }), box(0.4, 0.25, 0.4, '#ffb060', { x: 0, y: 5.2, z: 3.4, emit: 1 }), box(0.4, 0.25, 0.4, '#ffb060', { x: -7, y: 5.2, z: 3.4, emit: 1 }));
  return merge(P);
}
// a fire lookout: a cab on four splayed timber legs with cross braces, a stair up the middle, a walk round it
export function lookout(h = 16) {
  const P = [], T = '#4a3628', s0 = 3.4, s1 = 2.1;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P.push(beam([sx * s0, 0, sz * s0], [sx * s1, h, sz * s1], 0.32, T));
  for (let k = 0; k < 4; k++) { const y0 = h * k / 4, y1 = h * (k + 1) / 4, a = s0 + (s1 - s0) * k / 4, b = s0 + (s1 - s0) * (k + 1) / 4;
    for (const sg of [1, -1]) { P.push(beam([-a, y0, sg * a], [b, y1, sg * b], 0.16, T), beam([a, y0, sg * a], [-b, y1, sg * b], 0.16, T), beam([sg * a, y0, -a], [sg * b, y1, b], 0.16, T), beam([sg * a, y0, a], [sg * b, y1, -b], 0.16, T)); }
    P.push(beam([-b, y1, -b], [b, y1, -b], 0.14, T), beam([-b, y1, b], [b, y1, b], 0.14, T), beam([-b, y1, -b], [-b, y1, b], 0.14, T), beam([b, y1, -b], [b, y1, b], 0.14, T));
    P.push(beam([k % 2 ? 0.9 : -0.9, y0, 0], [k % 2 ? -0.9 : 0.9, y1, 0], 0.5, '#5a4432')); }
  P.push(box(6.4, 0.2, 6.4, T, { y: h + 0.1 }), box(4.2, 2.5, 4.2, '#6a4c36', { y: h + 1.45 }));
  for (const [x, z, ry] of [[0, 2.12, 0], [0, -2.12, 0], [2.12, 0, 1.5708], [-2.12, 0, 1.5708]]) P.push(box(3.4, 1.2, 0.06, WIN, { x, y: h + 1.8, z, ry, emit: 0.8 }));
  for (const [x, z] of [[3.1, 0], [-3.1, 0], [0, 3.1], [0, -3.1]]) P.push(box(x ? 0.08 : 6.3, 0.08, x ? 6.3 : 0.08, T, { x, y: h + 1.2, z }));
  P.push(part(new THREE.ConeGeometry(3.8, 1.8, 4), '#3a2c2a', { ry: Math.PI / 4, y: h + 3.6 }), box(0.25, 0.25, 0.25, '#ff3020', { y: h + 4.7, emit: 1 }));
  return merge(P);
}
// a cell mast: a solid three-sided tower (lattice shimmers), panels, a dish, a red beacon
export function mast(h = 34) {
  const P = [part(new THREE.CylinderGeometry(0.28, 1.1, h, 3), '#8a8e98', { y: h / 2 }), box(2.6, 2.4, 2.2, '#5a5e66', { x: 2.2, y: 1.2 })];
  for (let y = 6; y < h - 6; y += 5) P.push(part(new THREE.CylinderGeometry(0.34 + (h - y) * 0.024, 0.34 + (h - y) * 0.024, 0.12, 3), '#c02820', { y }));
  for (const a of [0, 2.1, 4.2]) P.push(box(0.45, 2.4, 0.16, '#d8dce4', { x: Math.sin(a) * 0.8, y: h - 3, z: Math.cos(a) * 0.8, ry: a }), box(0.45, 2.4, 0.16, '#d8dce4', { x: Math.sin(a) * 0.9, y: h - 7, z: Math.cos(a) * 0.9, ry: a }));
  P.push(cyl(0.9, 0.9, 0.2, 12, '#d0d4dc', { rx: Math.PI / 2, y: h - 10, z: 0.8 }), box(0.3, 0.3, 0.3, '#ff2010', { y: h + 0.3, emit: 1 }), cyl(0.04, 0.04, 2.6, 4, '#a0a4ac', { y: h + 1.3 }));
  return merge(P);
}
// a stone lantern (lit) and a gate of two posts and two beams
export function lantern() { return merge([box(0.7, 0.25, 0.7, '#7c7a80', { y: 0.12 }), cyl(0.16, 0.2, 1.0, 6, '#86848a', { y: 0.75 }), box(0.62, 0.12, 0.62, '#7c7a80', { y: 1.3 }), box(0.42, 0.42, 0.42, '#ffc070', { y: 1.57, emit: 0.92 }), part(new THREE.ConeGeometry(0.62, 0.42, 4), '#6c6a70', { ry: Math.PI / 4, y: 1.99 }), box(0.12, 0.14, 0.12, '#6c6a70', { y: 2.26 })]); }
export function gate() { const R = '#c0382a'; return merge([cyl(0.22, 0.26, 4.6, 8, R, { x: -2.1, y: 2.3 }), cyl(0.22, 0.26, 4.6, 8, R, { x: 2.1, y: 2.3 }), box(6.2, 0.34, 0.5, '#2a2024', { y: 4.75 }), box(5.6, 0.3, 0.36, R, { y: 4.42 }), box(4.8, 0.26, 0.3, R, { y: 3.6 }), box(0.5, 0.2, 0.5, '#5a5a60', { x: -2.1, y: 0.1 }), box(0.5, 0.2, 0.5, '#5a5a60', { x: 2.1, y: 0.1 })]); }
// a small roadside shrine house on a stone
export function shrine() { return merge([box(1.6, 0.8, 1.3, '#7a787e', { y: 0.4 }), box(1.1, 1.0, 0.9, '#6a3a2a', { y: 1.3 }), box(0.5, 0.6, 0.06, '#ffc070', { y: 1.3, z: 0.46, emit: 0.85 }), ...roof(1.1, 0.9, 1.8, 0.55, '#3a2c2a', 0.3)]); }
// a camper van (v: its colour), a ridge tent, a fire, a picnic table
export function van(v = 0) {
  const B = ['#d8d2c4', '#4a8a9a', '#c86a3a'][v % 3], K = '#141418', P = [box(2, 1.25, 4.6, B, { y: 1.0 }), box(1.92, 0.75, 3.3, B, { y: 1.95, z: -0.5 }), box(1.94, 0.5, 0.06, '#1c2634', { y: 1.95, z: 1.2, rx: -0.5 }), box(2.02, 0.16, 4.62, '#e8e4dc', { y: 0.72 })];
  for (const z of [-1.2, 0.2]) P.push(box(2.04, 0.45, 0.9, '#1c2634', { y: 2.0, z }));
  P.push(box(2.04, 0.42, 0.9, WIN, { y: 2.0, z: -1.2, emit: 0.55 }));
  for (const [x, z] of [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]]) P.push(cyl(0.36, 0.36, 0.24, 10, K, { rz: Math.PI / 2, x, y: 0.36, z }));
  P.push(box(1.4, 0.3, 1.9, B, { y: 2.48, z: -0.6 }), box(0.3, 0.16, 0.06, '#ff3020', { x: -0.75, y: 1.0, z: -2.31, emit: 0.5 }), box(0.3, 0.16, 0.06, '#ff3020', { x: 0.75, y: 1.0, z: -2.31, emit: 0.5 }));
  return merge(P);
}
export function tent() { const P = roof(2.6, 2.4, 0, 1.5, '#d07030', 0); P.push(box(0.05, 1.5, 0.05, '#5a5a60', { x: 1.3, y: 0.75 }), box(0.05, 1.5, 0.05, '#5a5a60', { x: -1.3, y: 0.75 }), box(0.3, 0.3, 0.06, '#ffd090', { x: 1.31, y: 0.5, emit: 0.5, ry: Math.PI / 2 })); return merge(P); }
export function campfire() { const P = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; P.push(box(0.3, 0.22, 0.3, '#6a686e', { x: Math.cos(a) * 0.6, y: 0.1, z: Math.sin(a) * 0.6 })); } for (const a of [0.3, 1.4, 2.5]) P.push(cyl(0.07, 0.07, 0.9, 5, '#2a1c16', { rz: 1.1, ry: a, y: 0.25 })); P.push(part(new THREE.ConeGeometry(0.3, 0.8, 5), '#ff8a20', { y: 0.5, emit: 1 }), part(new THREE.ConeGeometry(0.16, 0.5, 5), '#ffe080', { y: 0.45, emit: 1 })); for (const [x, z, r] of [[1.6, 0.4, 0.3], [-1.3, 1.1, 2], [0.2, -1.7, 4]]) P.push(cyl(0.2, 0.2, 1.3, 7, '#5a4030', { rz: Math.PI / 2, ry: r, x, y: 0.2, z })); return merge(P); }
export function picnic() { const W = '#7a5a3c'; return merge([box(1.8, 0.07, 0.8, W, { y: 0.76 }), box(1.8, 0.06, 0.28, W, { y: 0.45, z: 0.7 }), box(1.8, 0.06, 0.28, W, { y: 0.45, z: -0.7 }), beam([-0.7, 0, 0.8], [-0.7, 0.76, -0.3], 0.08, W), beam([-0.7, 0, -0.8], [-0.7, 0.76, 0.3], 0.08, W), beam([0.7, 0, 0.8], [0.7, 0.76, -0.3], 0.08, W), beam([0.7, 0, -0.8], [0.7, 0.76, 0.3], 0.08, W)]); }
// a cable car's pylon (a portal of two legs and a head) and its cabin (hung under the origin, lit)
export function pylon(h = 22) { const S = '#5a626e'; return merge([beam([-2.4, 0, 0], [-0.7, h, 0], 0.5, S), beam([2.4, 0, 0], [0.7, h, 0], 0.5, S), box(5.4, 0.5, 0.7, S, { y: h }), beam([-1.9, h * 0.3, 0], [1.3, h * 0.62, 0], 0.22, S), beam([1.9, h * 0.3, 0], [-1.3, h * 0.62, 0], 0.22, S), box(0.9, 0.5, 1.6, '#3a4048', { x: -2.2, y: h + 0.4 }), box(0.9, 0.5, 1.6, '#3a4048', { x: 2.2, y: h + 0.4 }), box(1.2, 0.8, 1.2, '#6a6a70', { x: -2.4, y: 0.4 }), box(1.2, 0.8, 1.2, '#6a6a70', { x: 2.4, y: 0.4 })]); }
export function gondola() { const B = '#c8342c'; return merge([box(0.12, 1.5, 0.12, '#3a4048', { y: -0.75 }), box(0.5, 0.2, 1.1, '#3a4048', { y: -0.05 }), box(2.0, 0.85, 3.0, B, { y: -3.2 }), box(2.02, 0.95, 3.02, WIN, { y: -2.35, emit: 0.7 }), box(2.1, 0.22, 3.1, '#e4e0d8', { y: -1.78 }), box(2.04, 0.1, 3.04, '#2a2024', { y: -3.65 })]); }
// one bay of a trestle or truss under a deck: length L along x, the deck's underside at y = 0, depth D; v 0 timber truss, 1 a stone arch
export function bay(L = 26, D = 6, v = 0, w = 9) {
  const P = [];
  if (v === 1) { // a stone arch between two piers: a ring of voussoirs and the wall over it
    const N = 12, R = L / 2 - 1.4; for (let k = 0; k < N; k++) { const a0 = Math.PI * k / N, a1 = Math.PI * (k + 1) / N, am = (a0 + a1) / 2, x = -Math.cos(am) * R, y = -D * 1.9 + Math.sin(am) * (D * 1.9 - 1.1); P.push(box(2 * R * Math.PI / N / 1.55, 1.1, w, k % 2 ? '#8a8690' : '#7a7680', { x, y, rz: Math.PI / 2 - am })); P.push(box(Math.abs(Math.cos(a0) - Math.cos(a1)) * R + 0.05, Math.max(0.2, -y - 0.5), w - 0.6, '#6e6a74', { x, y: (y + 0.5) / 2 - 0.2 })); }
    for (const sx of [-1, 1]) P.push(box(3.2, D * 6, w + 0.8, '#76727c', { x: sx * L / 2, y: -D * 3 }), box(3.8, 0.6, w + 1.4, '#8a8690', { x: sx * L / 2, y: -D * 1.9 }));
    return merge(P);
  }
  const T = '#5a3e2c', N = 4, hw = w / 2 - 0.5;
  for (const z of [-hw, hw]) { P.push(beam([-L / 2, -0.3, z], [L / 2, -0.3, z], 0.5, T), beam([-L / 2, -D, z], [L / 2, -D, z], 0.5, T)); for (let k = 0; k < N; k++) { const x0 = -L / 2 + L * k / N, x1 = x0 + L / N; P.push(beam([x0, -D, z], [(x0 + x1) / 2, -0.3, z], 0.36, T), beam([(x0 + x1) / 2, -0.3, z], [x1, -D, z], 0.36, T)); } }
  for (let k = 0; k <= N; k++) { const x = -L / 2 + L * k / N; P.push(beam([x, -D, -hw], [x, -D, hw], 0.3, T), beam([x, -D, -hw], [x, -0.3, hw], 0.2, T)); }
  // the bent under each end: legs splayed down, braced
  for (const sx of [-1, 1]) for (const z of [-hw, hw]) P.push(beam([sx * L / 2, -D, z], [sx * L / 2, -D * 7, z * 1.5], 0.55, T));
  for (const sx of [-1, 1]) for (let k = 1; k < 6; k++) { const y = -D - k * D, s = 1 + 0.5 * (k / 6), s0 = 1 + 0.5 * ((k - 1) / 6); P.push(beam([sx * L / 2, y, -hw * s], [sx * L / 2, y, hw * s], 0.26, T), beam([sx * L / 2, y + D, -hw * s0], [sx * L / 2, y, hw * s], 0.2, T)); }
  return merge(P);
}
// a railway trestle's bent and a short train (an engine with a lamp and lit coaches)
export function train() { const P = [box(2.6, 2.6, 8, '#2a2c34', { y: 1.9 }), cyl(1.0, 1.0, 5, 10, '#22242a', { rx: Math.PI / 2, y: 2.4, z: 1.2 }), cyl(0.3, 0.42, 1.2, 8, '#22242a', { y: 4, z: 2.6 }), box(0.5, 0.5, 0.2, '#fff0c0', { y: 2.6, z: 4.1, emit: 1 })]; for (let k = 1; k <= 3; k++) { const z = -k * 9.4; P.push(box(2.6, 2.4, 8.6, ['#7a2a2a', '#2a4a5a', '#5a4a2a'][k - 1], { y: 2.0, z }), box(2.64, 0.7, 7.6, WIN, { y: 2.5, z, emit: 0.75 }), box(2.7, 0.2, 8.8, '#1e1e24', { y: 3.3, z })); } return merge(P); }
// a deer-crossing free piece of road life: a kilometre stone, a culvert's headwall, a rockfall fence post, a reflector post
export function kmStone() { return merge([box(0.34, 0.7, 0.2, '#d8d4cc', { y: 0.35 }), box(0.36, 0.16, 0.22, '#c03020', { y: 0.72 })]); }
export function culvert() { return merge([box(2.6, 1.3, 0.4, '#7c7a82', { y: 0.45 }), cyl(0.42, 0.42, 0.5, 10, '#0c0c10', { rx: Math.PI / 2, y: 0.45, z: 0.06 }), box(3, 0.16, 0.6, '#8c8a92', { y: 1.16 }), box(0.9, 0.05, 1.2, '#3a3c44', { y: 0.03, z: 0.8 })]); }
export function fencePost() { return merge([beam([0, 0, 0], [0.5, 3.2, 0], 0.14, '#6a6e78'), beam([0.2, 1.6, 0], [-1.3, 0, 0], 0.07, '#5a5e68')]); }
export function delineator() { return merge([box(0.12, 1.0, 0.05, '#e4e4e8', { y: 0.5 }), box(0.13, 0.18, 0.06, '#18181c', { y: 0.8 }), box(0.09, 0.12, 0.02, '#ffb040', { y: 0.8, z: 0.035, emit: 0.8 })]); }
export function railFence(L = 3) { const W = '#6a5038'; return merge([box(0.14, 1.2, 0.14, W, { x: -L / 2, y: 0.6 }), box(L, 0.1, 0.07, W, { y: 0.95 }), box(L, 0.1, 0.07, W, { y: 0.5 })]); }
export function cairn() { const P = []; for (let k = 0; k < 5; k++) P.push(box(0.9 - k * 0.16, 0.26, 0.8 - k * 0.14, k % 2 ? '#8a8890' : '#76747c', { y: 0.13 + k * 0.25, ry: k * 0.7 })); return merge(P); }
// the face carved over a tunnel's mouth: brows, two hollow eyes with a light deep in each, a nose, cheekbones
export function face(w = 15) {
  const S = '#8a8892', D = '#3a3a44', P = [box(w, 6.2, 1.4, S, { y: 3.1, z: -0.2 })];
  for (const sx of [-1, 1]) { P.push(box(w * 0.3, 0.9, 1.5, S, { x: sx * w * 0.24, y: 4.9, z: 0.55, rz: sx * 0.24 }), box(w * 0.2, 1.5, 0.5, D, { x: sx * w * 0.24, y: 3.7, z: 0.4 }), box(0.9, 0.5, 0.2, '#ffb060', { x: sx * w * 0.24, y: 3.6, z: 0.3, emit: 0.9 }), box(w * 0.2, 0.7, 1.3, S, { x: sx * w * 0.3, y: 2.0, z: 0.5, rz: -sx * 0.3 }), box(1.0, 6.2, 1.6, S, { x: sx * (w / 2 + 0.3), y: 3.1 })); }
  P.push(box(1.7, 3.4, 1.9, S, { y: 2.9, z: 0.75 }), box(2.6, 0.9, 2.1, S, { y: 1.3, z: 0.85 }), box(w + 1.6, 0.8, 2, '#76747e', { y: 6.5 }));
  return merge(P);
}
