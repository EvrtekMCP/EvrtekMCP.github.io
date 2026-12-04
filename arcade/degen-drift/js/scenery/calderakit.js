// DEGEN DRIFT: the caldera's landmarks and growing things, modelled in code (ruling 61). As canyonkit.js and
// alpinekit.js make theirs: each piece a small geometry in metres, standing on its base at the origin and facing +z,
// its own colours per vertex and an `emit` share for what lights itself. No words on anything. calderamarks.js and
// calderarock.js stand them in the world.
//   the volcano watchers: observatory, gasMast, monitor (a GPS and seismic station), deck (a viewing platform)
//   the steam plant: turbineHall, coolingTower, separator, wellhead, pipe (a run of pipeline on its supports)
//   what the flow took: church (its tower and the stumps of its walls), ruin (a house, three ways), roadSlab
//   the sulphur men: sulphurPipes (the ceramic pipes the sulphur drips from), baskets, blocks
//   growing: palm, palmDead, snag (a burnt trunk, five ways), stump, log, coals, ohia (the first tree on new lava, its red
//            blossom), fern
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { merge } from './props.js?v=1.2.8';

const col = new THREE.Color();
function part(g, hex, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, emit = 0 } = {}) {
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  const n = g.index ? g.toNonIndexed() : g, cnt = n.attributes.position.count; col.set(hex);
  if (!n.attributes.normal) n.computeVertexNormals();
  const c = new Float32Array(cnt * 3), e = new Float32Array(cnt).fill(emit);
  for (let i = 0; i < cnt; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  n.setAttribute('color', new THREE.BufferAttribute(c, 3)); n.setAttribute('emit', new THREE.BufferAttribute(e, 1));
  if (n.attributes.uv) n.deleteAttribute('uv');
  return n;
}
const box = (w, h, d, hex, o = {}) => part(new THREE.BoxGeometry(w, h, d), hex, o);
const cyl = (rt, rb, h, seg, hex, o = {}) => part(new THREE.CylinderGeometry(rt, rb, h, seg), hex, o);
function beam(a, b, t, hex, emit = 0, seg = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), g = seg ? new THREE.CylinderGeometry(t / 2, t / 2, L, seg) : new THREE.BoxGeometry(t, L, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)));
  return part(g, hex, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, emit });
}
// a pitched roof over w x d, its ridge along x, eave height y, rise r, overhang o
function roof(w, d, y, r, hex, o = 0.5) { const P = [], hw = w / 2 + o, hd = d / 2 + o; for (const sg of [1, -1]) P.push(part(new THREE.BoxGeometry(2 * hw, 0.16, Math.hypot(hd, r) + 0.1), hex, { rx: sg * Math.atan2(r, hd), y: y + r / 2, z: sg * hd / 2 })); return P; }
const WIN = '#ffc880', LIT = '#fff0d0', RED = '#ff2a10';
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- the volcano watchers
// the observatory: a white dome on its drum (the slit open, a red light inside), the lab beside it with lit windows,
// a lattice mast with its beacon, a bank of solar panels
export function observatory() {
  const W = '#d8d6d0', G = '#8a8884', P = [cyl(4.6, 4.6, 5, 20, W, { y: 2.5 }), part(new THREE.SphereGeometry(4.75, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#e8e6e0', { y: 5 }), box(1.6, 4.4, 0.5, '#1a1618', { y: 7.1, z: 4.1, rx: -0.55 }), box(1.2, 2, 0.3, '#ff6a40', { y: 6.2, z: 4.0, rx: -0.4, emit: 0.35 }), box(9.6, 0.3, 9.6, G, { y: 0.15 })];
  P.push(box(11, 3.6, 6, '#cfcac0', { x: 10.5, y: 1.8, z: -1 }), box(11.4, 0.3, 6.4, G, { x: 10.5, y: 3.75, z: -1 }));
  for (const x of [7, 10, 13]) P.push(box(1.6, 1.1, 0.08, WIN, { x, y: 2, z: 2.03, emit: 0.8 }));
  P.push(box(1.1, 2.1, 0.1, '#3a4048', { x: 15, y: 1.05, z: 2.04 }), box(0.5, 0.3, 0.1, LIT, { x: 15, y: 2.4, z: 2.1, emit: 1 }));
  // the mast: three legs latticed, a beacon
  const H = 16, mx = 17.5, mz = -6;
  for (let k = 0; k < 3; k++) { const a = k * 2.094, b = (k + 1) * 2.094; P.push(beam([mx + Math.cos(a) * 0.9, 0, mz + Math.sin(a) * 0.9], [mx + Math.cos(a) * 0.3, H, mz + Math.sin(a) * 0.3], 0.12, '#b0aca4')); for (let y = 2; y < H; y += 2.5) { const s0 = 0.9 - 0.6 * y / H, s1 = 0.9 - 0.6 * (y + 2.5) / H; P.push(beam([mx + Math.cos(a) * s0, y, mz + Math.sin(a) * s0], [mx + Math.cos(b) * s1, y + 2.5, mz + Math.sin(b) * s1], 0.05, '#b0aca4')); } }
  P.push(box(0.6, 1.2, 0.2, '#e0e0e0', { x: mx, y: H - 2, z: mz + 0.5 }), part(new THREE.SphereGeometry(0.25, 8, 6), RED, { x: mx, y: H + 0.2, z: mz, emit: 1 }));
  for (let k = 0; k < 4; k++) P.push(box(2.2, 0.08, 1.3, '#1a2a4a', { x: -9 + k * 2.4, y: 1.3, z: -6, rx: -0.6 }), box(0.1, 1.2, 0.1, G, { x: -9 + k * 2.4, y: 0.6, z: -6.4 }));
  return merge(P);
}
// a gas sensor on the rim: a tripod, its box, a small panel, an aerial with a winking light
export function gasMast() {
  const M = '#b8b4ac', P = [];
  for (let k = 0; k < 3; k++) { const a = k * 2.094; P.push(beam([Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], [0, 2.6, 0], 0.06, M)); }
  P.push(box(0.5, 0.6, 0.35, '#e8e4dc', { y: 1.6, z: 0.2 }), box(0.9, 0.05, 0.6, '#1a2a4a', { y: 2.7, rx: -0.5 }), cyl(0.02, 0.02, 2, 4, M, { y: 3.6 }), box(0.12, 0.12, 0.12, RED, { y: 4.6, emit: 1 }));
  return merge(P);
}
// a monitoring station: a GPS dome on a post, the seismometer's hut, a panel, a short fence round it
export function monitor() {
  const P = [box(1.6, 1.4, 1.4, '#d8d4c8', { y: 0.7 }), box(1.8, 0.12, 1.6, '#8a8680', { y: 1.46 }), cyl(0.06, 0.06, 2.6, 6, '#a0a0a0', { x: 1.8, y: 1.3 }), part(new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f0f0f0', { x: 1.8, y: 2.6 }), box(1.4, 0.06, 0.9, '#1a2a4a', { x: -1.6, y: 1.1, rx: -0.6 }), box(0.08, 1, 0.08, '#8a8680', { x: -1.6, y: 0.5, z: -0.3 }), box(0.1, 0.1, 0.1, '#30ff60', { x: 0.5, y: 1.1, z: 0.72, emit: 1 })];
  for (const [x, z, L, ry] of [[0, 2.4, 6, 0], [0, -2.4, 6, 0], [3, 0, 4.8, Math.PI / 2], [-3, 0, 4.8, Math.PI / 2]]) { P.push(box(L, 0.05, 0.05, '#8a8680', { x, y: 1.0, z, ry }), box(L, 0.05, 0.05, '#8a8680', { x, y: 0.55, z, ry })); }
  for (const [x, z] of [[-3, -2.4], [3, -2.4], [-3, 2.4], [3, 2.4], [0, 2.4], [0, -2.4]]) P.push(box(0.08, 1.1, 0.08, '#6a6660', { x, y: 0.55, z }));
  return merge(P);
}
// a viewing platform: a deck on posts, its rail, a coin telescope
export function deck(w = 9, d = 5) {
  const T = '#5a4a3e', P = [box(w, 0.2, d, '#6e5a48', { y: 0.9 })];
  for (const x of [-w / 2 + 0.3, 0, w / 2 - 0.3]) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) P.push(box(0.25, 1.9, 0.25, T, { x, y: 0.0, z }));
  P.push(box(w, 0.08, 0.08, '#8a8a90', { y: 2.0, z: d / 2 - 0.1 }), box(w, 0.08, 0.08, '#8a8a90', { y: 1.5, z: d / 2 - 0.1 }), box(0.08, 0.08, d, '#8a8a90', { x: -w / 2 + 0.1, y: 2.0 }), box(0.08, 0.08, d, '#8a8a90', { x: w / 2 - 0.1, y: 2.0 }));
  for (let x = -w / 2 + 0.1; x <= w / 2; x += 1.5) P.push(box(0.06, 1.1, 0.06, '#8a8a90', { x, y: 1.5, z: d / 2 - 0.1 }));
  P.push(cyl(0.07, 0.09, 1.2, 6, '#4a6a5a', { x: 1.5, y: 1.6, z: 1.4 }), cyl(0.18, 0.16, 0.7, 8, '#4a6a5a', { x: 1.5, y: 2.3, z: 1.5, rx: 1.3 }));
  return merge(P);
}

// ---------------------------------------------------------------- the steam plant
// the turbine hall: a long shed in grey steel, a band of lit windows, a stack, lamps over its doors
export function turbineHall() {
  const S = '#8a8c90', P = [box(26, 9, 12, S, { y: 4.5 }), box(26.4, 0.5, 12.4, '#5a5c60', { y: 9.25 }), box(8, 3, 6, '#9a9ca0', { x: -6, y: 10.5 })];
  for (let x = -11; x <= 11; x += 2.2) P.push(box(1.4, 0.9, 0.08, WIN, { x, y: 6.5, z: 6.03, emit: 0.7 }));
  P.push(box(4.6, 5, 0.1, '#3a3c42', { x: 7, y: 2.5, z: 6.03 }), box(0.6, 0.3, 0.3, LIT, { x: 7, y: 5.4, z: 6.3, emit: 1 }), box(0.6, 0.3, 0.3, LIT, { x: -7, y: 5.4, z: 6.3, emit: 1 }));
  P.push(cyl(0.9, 1.1, 18, 10, '#b0b0b4', { x: 10, y: 9, z: -4 }), box(0.3, 0.3, 0.3, RED, { x: 10, y: 18.2, z: -4, emit: 1 }));
  return merge(P);
}
// a cooling tower: the waisted shell (its rim lit by the plant), the steam is the air's
export function coolingTower(h = 22, r = 9) {
  const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector2(r * (0.62 + 0.38 * Math.pow(Math.abs(t - 0.72) / 0.72, 1.8) * (t < 0.72 ? 1 : 0.55)), h * t)); }
  const g = new THREE.LatheGeometry(pts, 22);
  return merge([part(g, '#9a9894'), cyl(r * 0.64, r * 0.64, 0.4, 22, '#6a6864', { y: h - 0.2 }), box(r * 2.2, 1.4, 0.3, '#5a5854', { y: 0.7, z: r * 0.95 })]);
}
// a separator: a fat vessel on legs, a ladder
export function separator() {
  const P = [cyl(1.6, 1.6, 7, 14, '#c8c4bc', { rz: Math.PI / 2, y: 3.2 }), part(new THREE.SphereGeometry(1.6, 12, 8), '#c8c4bc', { x: 3.5, y: 3.2 }), part(new THREE.SphereGeometry(1.6, 12, 8), '#c8c4bc', { x: -3.5, y: 3.2 })];
  for (const x of [-2.4, 2.4]) P.push(box(0.3, 2.2, 2.4, '#6a6864', { x, y: 1.1 }));
  P.push(cyl(0.35, 0.35, 3, 8, '#a8a49c', { y: 6.2, x: 1 }), box(0.06, 5, 0.5, '#d0a020', { x: -1, y: 2.5, z: 1.7 }));
  return merge(P);
}
// a wellhead: its valve tree on a concrete pad, a fence of rails, the silencer beside (a squat open drum the steam comes from)
export function wellhead() {
  const P = [box(6, 0.3, 6, '#8a8680', { y: 0.15 }), cyl(0.35, 0.35, 2.4, 10, '#c03020', { y: 1.5 }), box(1.4, 0.3, 0.3, '#c03020', { y: 2.1 }), cyl(0.3, 0.3, 0.2, 10, '#e0e0e0', { y: 2.75, rx: Math.PI / 2 }), cyl(0.3, 0.3, 0.2, 10, '#e0e0e0', { y: 1.4, x: 0.5, rx: Math.PI / 2 })];
  P.push(cyl(2.2, 2.4, 4.6, 16, '#7a7874', { x: 6, y: 2.3 }), cyl(2.0, 2.0, 0.3, 16, '#1a1818', { x: 6, y: 4.5 }), beam([0.5, 1.4, 0], [6, 1.4, 0], 0.4, '#b0aca4', 0, 8));
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) P.push(box(0.08, 1.1, 0.08, '#d0a020', { x, y: 0.85, z }));
  for (const [x, z, L, ry] of [[0, -3, 6, 0], [0, 3, 6, 0], [-3, 0, 6, Math.PI / 2]]) P.push(box(L, 0.06, 0.06, '#d0a020', { x, y: 1.3, z, ry }));
  return merge(P);
}
// a run of pipeline along x, L long: the pipe in its silver cladding on saddles every 6 m
export function pipe(L = 12, r = 0.4) {
  const P = [cyl(r, r, L, 10, '#c8ccd0', { rz: Math.PI / 2, y: 1.4 })];
  for (let x = -L / 2 + 1; x < L / 2; x += 6) P.push(box(0.3, 1.0, 1.2, '#6a6864', { x, y: 0.5 }), box(0.5, 0.2, 1.3, '#5a5854', { x, y: 1.0 }));
  return merge(P);
}
// an expansion loop: the pipe up, across and down again (it lets the hot pipe grow)
export function pipeLoop(r = 0.4) {
  const P = [beam([-4, 1.4, 0], [-4, 6, 0], r * 2, '#c8ccd0', 0, 10), beam([-4, 6, 0], [4, 6, 0], r * 2, '#c8ccd0', 0, 10), beam([4, 6, 0], [4, 1.4, 0], r * 2, '#c8ccd0', 0, 10)];
  for (const x of [-4, 4]) P.push(box(1.2, 1.4, 1.2, '#6a6864', { x, y: 0.7 }));
  return merge(P);
}

// ---------------------------------------------------------------- what the flow took
// the church: its tower standing (the belfry open, the bell gone), the nave's walls broken off at different heights,
// the gable at the far end still up; whitewash gone grey with smoke. The flow is the land's: it lies round the stumps
export function church() {
  const W = '#a8a29a', D = '#2a2224', P = [];
  // the tower, 4.4 m square, 15 m, the belfry's four arches
  P.push(box(4.4, 11, 4.4, W, { y: 5.5 }), box(4.8, 0.4, 4.8, '#8a847c', { y: 11.2 }));
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) P.push(box(0.6, 3.2, 0.6, W, { x, y: 13, z }));
  P.push(box(4.6, 0.5, 4.6, W, { y: 14.8 }), part(new THREE.ConeGeometry(2.9, 3.4, 4), '#5a3a34', { y: 16.7, ry: Math.PI / 4 }), box(0.14, 1.4, 0.14, '#3a3434', { y: 18.9 }), box(0.8, 0.14, 0.14, '#3a3434', { y: 19.1 }));
  P.push(box(1.4, 2.6, 0.12, D, { y: 1.3, z: 2.22 }), box(0.9, 1.4, 0.1, D, { y: 7.5, z: 2.22 }));
  // the nave behind (toward -z): its side walls broken, the far gable
  const hs = [5.2, 3.4, 4.6, 1.8, 3.8, 2.2], hs2 = [4.4, 5.6, 2.6, 4.2, 1.4, 3.2];
  for (let k = 0; k < 6; k++) { P.push(box(0.6, hs[k], 3, W, { x: -4.2, y: hs[k] / 2, z: -3.7 - k * 3 })); P.push(box(0.6, hs2[k], 3, W, { x: 4.2, y: hs2[k] / 2, z: -3.7 - k * 3 })); if (hs[k] > 3) P.push(box(0.64, 1.6, 0.9, D, { x: -4.2, y: 2.4, z: -3.7 - k * 3 })); }
  const gb = new THREE.CylinderGeometry(5.2, 5.2, 0.6, 3); gb.rotateX(-Math.PI / 2); gb.scale(1, 0.5, 1); // (the gable: a triangle 9 m wide, 3.9 high)
  P.push(box(9, 6, 0.6, W, { y: 3, z: -21.5 }), part(gb, W, { y: 7.3, z: -21.5 }));
  return merge(P);
}
// a house the flow took: 0 the shell burnt out (walls, a chimney, the roof's frame fallen in), 1 the roof alone above
// the flow (the walls are under it), 2 a corner standing
export function ruin(v = 0) {
  const W = ['#8a8078', '#6a6a70', '#9a8a70'][v % 3], R = '#4a3c36', P = [];
  if (v === 0) {
    for (const [x, z, w, d, h] of [[0, 4, 9, 0.3, 2.8], [0, -4, 9, 0.3, 1.6], [-4.5, 0, 0.3, 8, 2.6], [4.5, 0, 0.3, 8, 1.2]]) P.push(box(w, h, d, W, { x, y: h / 2, z }));
    P.push(box(1.2, 5, 1.2, '#5a4a44', { x: 3.4, y: 2.5, z: -3 }), beam([-4, 2.6, 3.6], [3, 0.4, -2], 0.18, R), beam([-4, 2.5, -3.6], [2, 0.3, 1.5], 0.18, R), beam([-1, 2.7, 4], [0.5, 0.2, -3], 0.16, R));
    P.push(box(1.4, 1.3, 0.12, '#141012', { x: -1.6, y: 1.5, z: 4.16 }), box(1.4, 1.3, 0.12, '#141012', { x: 1.8, y: 1.5, z: 4.16 }));
  } else if (v === 1) {
    P.push(...roof(8, 6.5, 0, 2.2, '#5a4a48', 0.4), box(0.9, 1.6, 0.9, '#6a5a50', { x: 2, y: 2.4, z: -1 }), box(1.4, 0.6, 0.1, '#141012', { y: 0.4, z: 3.3 }));
  } else {
    P.push(box(6, 3, 0.3, W, { x: -1.5, y: 1.5, z: 2.5 }), box(0.3, 3, 5, W, { x: -4.5, y: 1.5 }), box(1.4, 1.2, 0.34, '#141012', { x: -1.2, y: 1.6, z: 2.5 }), beam([-4.4, 3, 2.4], [1.5, 0.3, -1], 0.16, R));
  }
  return merge(P);
}
// the old road: a slab of asphalt along z, its centre line, a guard rail on posts on one side; where the flow
// crossed it the land is over it (calderamarks.js lays it so its end runs under the flow's front)
export function roadSlab(L = 24) {
  const P = [box(7, 0.4, L, '#2a2a2e', { y: -0.1 }), box(7.4, 0.3, L, '#3a3634', { y: -0.25 })];
  for (let z = -L / 2 + 1.5; z < L / 2 - 1; z += 4) P.push(box(0.14, 0.02, 2, '#b89a40', { y: 0.11, z }));
  for (const x of [-3.2, 3.2]) P.push(box(0.1, 0.02, L, '#9a9a96', { x, y: 0.11 }));
  for (let z = -L / 2 + 1; z < L / 2; z += 3) P.push(box(0.14, 0.9, 0.14, '#6a6a6a', { x: 3.9, y: 0.45, z }));
  P.push(box(0.08, 0.32, L - 0.6, '#a8a8a4', { x: 3.82, y: 0.78 }));
  return merge(P);
}

// ---------------------------------------------------------------- the sulphur men
// the ceramic pipes the vent's gas is led through (the sulphur condenses and drips, red-orange when molten, yellow cold)
export function sulphurPipes(n = 4) {
  const P = []; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.9; P.push(beam([x, 2.2, -3.5], [x, 0.7, 1.2], 0.55, '#8a7a6a', 0, 8), part(new THREE.ConeGeometry(0.4, 1.2, 6), '#e0b020', { x, y: 0.4, z: 1.5, rx: Math.PI }), box(0.5, 0.2, 0.6, '#ff6a10', { x, y: 0.62, z: 1.4, emit: 0.7 })); }
  P.push(box(n * 0.9 + 1, 1.2, 1.4, '#7a7060', { y: 0.6, z: -3.8 }));
  return merge(P);
}
// two baskets of sulphur on their carrying pole, set down
export function baskets() {
  const P = []; for (const x of [-0.7, 0.7]) P.push(cyl(0.32, 0.26, 0.4, 8, '#7a5a30', { x, y: 0.2 }), cyl(0.3, 0.3, 0.12, 8, '#e8c830', { x, y: 0.42 }));
  P.push(beam([-0.9, 0.55, 0], [0.9, 0.62, 0], 0.07, '#8a6a40'));
  return merge(P);
}
// a pile of sulphur in blocks
export function blocks() {
  const P = [], R = rnd(7); for (let k = 0; k < 9; k++) { const s = 0.35 + R() * 0.25; P.push(box(s * 1.4, s, s, k % 3 ? '#e0c030' : '#d8b028', { x: (R() - 0.5) * 2.2, y: s / 2 + (k > 5 ? s : 0), z: (R() - 0.5) * 1.4, ry: R() * 3 })); }
  return merge(P);
}

// ---------------------------------------------------------------- growing
// a coconut palm, v its lean: the trunk in ringed segments curving up, the crown's fronds arching out and down
export function palm(v = 0) {
  const R = rnd(31 + v * 7), P = [], H = 7 + (v % 3) * 1.6, lean = 0.12 + (v % 4) * 0.07, segs = 7; let px = 0, py = 0, pz = 0;
  for (let k = 0; k < segs; k++) { const t0 = k / segs, t1 = (k + 1) / segs, x1 = Math.pow(t1, 1.6) * H * lean, y1 = t1 * H; P.push(beam([px, py, pz], [x1, y1, 0], 0.34 - 0.12 * t0, k % 2 ? '#5a4a3c' : '#4e4034', 0, 6)); px = x1; py = y1; }
  const top = [px, py, pz];
  // each frond a rib arching out and down, its leaflets hanging from it either side in a narrow V that tapers to the
  // tip (both faces, so it reads from below as well as above)
  const up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), sv = new THREE.Vector3();
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * 6.283 + R() * 0.3, L = 3.6 + R() * 1.2, ca = Math.cos(a), sa = Math.sin(a), arch = 0.5 + R() * 0.4, fall = 1.7 + R() * 0.8, segs = 4;
    const rib = []; for (let j = 0; j <= segs; j++) { const t = j / segs; rib.push([top[0] + ca * L * t, top[1] + arch * t - fall * t * t, top[2] + sa * L * t]); }
    for (let j = 0; j < segs; j++) {
      const q = rib[j], p2 = rib[j + 1], t0 = j / segs, t1 = (j + 1) / segs, w0 = 0.12 + 0.72 * Math.sin(Math.PI * Math.min(1, t0 * 1.3 + 0.08)), w1 = 0.12 + 0.72 * Math.sin(Math.PI * Math.min(1, t1 * 1.3 + 0.08)) * (j === segs - 1 ? 0.2 : 1);
      dv.set(p2[0] - q[0], p2[1] - q[1], p2[2] - q[2]).normalize(); sv.crossVectors(dv, up).normalize();
      const pos = [];
      for (const sg of [1, -1]) {
        const C1 = [p2[0] + sv.x * sg * w1, p2[1] - w1 * 0.5, p2[2] + sv.z * sg * w1], D1 = [q[0] + sv.x * sg * w0, q[1] - w0 * 0.5, q[2] + sv.z * sg * w0];
        pos.push(...q, ...p2, ...C1, ...q, ...C1, ...D1, ...q, ...C1, ...p2, ...q, ...D1, ...C1);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      P.push(part(g, j >= segs - 1 ? '#3e5a2c' : j === 0 ? '#2a4422' : '#2e4e26'));
    }
  }
  for (let k = 0; k < 4; k++) P.push(part(new THREE.SphereGeometry(0.16, 6, 4), '#5a4a2a', { x: top[0] + Math.cos(k * 1.6) * 0.3, y: top[1] - 0.35, z: top[2] + Math.sin(k * 1.6) * 0.3 }));
  return merge(P);
}
// a palm the heat killed: the trunk, its dead fronds hanging down round it
export function palmDead(v = 0) {
  const R = rnd(53 + v), P = [], H = 6 + v % 3 * 1.4, lean = 0.08 + (v % 3) * 0.06;
  P.push(beam([0, 0, 0], [H * lean, H, 0], 0.32, '#3a3230', 0, 6));
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + R() * 0.4; P.push(beam([H * lean, H, 0], [H * lean + Math.cos(a) * 1.1, H - 2.2 - R(), Math.sin(a) * 1.1], 0.14, '#5a4a38')); }
  return merge(P);
}
// a burnt trunk: charred, a few broken branches; v its form (12-02 round 2: five, as a burnt forest stands: 0 tall and
// straight, 1 forked, 2 snapped off low, 3 leaning, 4 a thin one that kept its twigs). The upper limbs have gone grey
// with ash where the fire finished them
export function snag(v = 0) {
  const R = rnd(71 + v * 3), P = [], K = '#161112', G = '#3a3433';
  if (v === 1) { // forked
    const H = 3.4, top = [0.2, H, 0.1]; P.push(beam([0, -0.3, 0], top, 0.34, K, 0, 6));
    for (const [a, L, hh] of [[0.4, 1.4, 3.2], [3.4, 1.1, 2.6]]) { const t = [top[0] + Math.cos(a) * L, H + hh, top[2] + Math.sin(a) * L]; P.push(beam(top, t, 0.2, K, 0, 5)); P.push(beam([(top[0] + t[0]) / 2, H + hh * 0.6, (top[2] + t[2]) / 2], [(top[0] + t[0]) / 2 + Math.cos(a + 1.6) * 1.1, H + hh * 0.6 + 0.8, (top[2] + t[2]) / 2 + Math.sin(a + 1.6) * 1.1], 0.08, G, 0, 4)); }
  } else if (v === 2) { // snapped off low, the break splintered
    const H = 2.3 + R() * 0.6; P.push(beam([0, -0.3, 0], [0.05, H, 0], 0.42, K, 0, 7));
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(), r = 0.13; P.push(beam([Math.cos(a) * r, H - 0.1, Math.sin(a) * r], [Math.cos(a) * (r + 0.08), H + 0.3 + R() * 0.7, Math.sin(a) * (r + 0.08)], 0.09, k % 2 ? K : G, 0, 4)); }
    P.push(beam([0, H * 0.55, 0], [0.9, H * 0.55 + 0.5, 0.3], 0.09, K, 0, 4));
  } else if (v === 3) { // leaning, as the wind left it
    const H = 5.6, top = [1.5, H, 0.3]; P.push(beam([0, -0.3, 0], top, 0.28, K, 0, 6));
    for (let k = 0; k < 3; k++) { const t = 0.45 + k * 0.17, b = [top[0] * t, H * t, top[2] * t], a = k * 2.2 + R(), L = 0.7 + R() * 1.2; P.push(beam(b, [b[0] + Math.cos(a) * L, b[1] + 0.5 + R() * 0.8, b[2] + Math.sin(a) * L], 0.09, k ? G : K, 0, 4)); }
  } else if (v === 4) { // thin, its twigs kept
    const H = 7.4; P.push(beam([0, -0.3, 0], [0.2, H, -0.15], 0.18, K, 0, 5));
    for (let k = 0; k < 7; k++) { const y = H * (0.35 + k * 0.09), a = k * 2.4 + R(), L = 0.6 + R() * 0.9 * (1 - k / 9); P.push(beam([0.2 * y / H, y, -0.15 * y / H], [Math.cos(a) * L, y + 0.3 + R() * 0.5, Math.sin(a) * L], 0.05, G, 0, 3)); }
  } else { // tall and straight, a few broken limbs
    const H = 6.6; P.push(beam([0, -0.3, 0], [(R() - 0.5) * 0.6, H, (R() - 0.5) * 0.6], 0.3, K, 0, 6));
    for (let k = 0; k < 3; k++) { const y = H * (0.45 + R() * 0.4), a = R() * 6.28, L = 0.8 + R() * 1.6; P.push(beam([0, y, 0], [Math.cos(a) * L, y + 0.4 + R() * 1.2, Math.sin(a) * L], 0.1, k === 2 ? G : K, 0, 4)); }
  }
  return merge(P);
}
// what the fire left lower down: a stump (its top split, roots gripping the cinders) and a fallen trunk (its root plate
// torn up at one end, a broken limb or two), each charred black
export function stump(v = 0) {
  const R = rnd(131 + v * 7), P = [], K = '#161112', r = 0.34 + (v % 2) * 0.1, H = 0.6 + (v % 3) * 0.3;
  P.push(cyl(r * 0.85, r, H, 7, K, { y: H / 2 - 0.1 }));
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); P.push(beam([Math.cos(a) * r * 0.5, H - 0.12, Math.sin(a) * r * 0.5], [Math.cos(a) * r * 0.7, H + 0.2 + R() * 0.45, Math.sin(a) * r * 0.7], 0.12, K, 0, 4)); }
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + R() * 0.6; P.push(beam([Math.cos(a) * r * 0.6, 0.25, Math.sin(a) * r * 0.6], [Math.cos(a) * (r + 0.7), -0.12, Math.sin(a) * (r + 0.7)], 0.14, K, 0, 4)); }
  return merge(P);
}
export function log(v = 0) {
  const P = [], K = '#161112', G = '#34302f', L = 5 + (v % 2) * 1.6, r = 0.3 + (v % 2) * 0.05;
  P.push(beam([-L / 2, r * 0.75, 0], [L / 2, r * 0.75 + 0.18, 0.15], r * 2, K, 0, 7));
  // the root plate, torn up on edge
  P.push(part(new THREE.CylinderGeometry(0.95, 0.75, 0.32, 8), K, { rz: Math.PI / 2, x: -L / 2 - 0.1, y: 0.62 }));
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; P.push(beam([-L / 2 - 0.2, 0.62, 0], [-L / 2 - 0.35, 0.62 + Math.cos(a) * 1.25, Math.sin(a) * 1.25], 0.1, K, 0, 3)); }
  for (let k = 0; k < 2; k++) { const x = -L / 2 + L * (0.35 + k * 0.3), a = k ? 0.9 : -1.2; P.push(beam([x, r * 0.9, 0], [x + 0.5, r * 0.9 + Math.cos(a) * 0.9, Math.sin(a) * 1.1], 0.1, k ? G : K, 0, 4)); }
  return merge(P);
}
// coals: what still burns at a stump's foot or under a log (instanced beside them): a few embers on a patch of ash
export function coals(v = 0) {
  const R = rnd(171 + v), P = [];
  P.push(part(new THREE.CircleGeometry(0.75, 9), '#4a4442', { rx: -Math.PI / 2, y: 0.04 }));
  for (let k = 0; k < 9; k++) { const a = R() * 6.28, d = 0.15 + R() * 0.5, s = 0.1 + R() * 0.12; P.push(box(s, s * 0.6, s * 1.3, k % 3 ? '#ff4a0c' : '#ffb040', { x: Math.cos(a) * d, y: 0.06, z: Math.sin(a) * d, ry: R() * 3, emit: k % 3 ? 0.85 : 1 })); }
  return merge(P);
}
// an ohia: the first tree on the new lava, gnarled, its crowns in clumps flecked with its red blossom
export function ohia(v = 0) {
  const R = rnd(97 + v * 5), P = [], H = 3 + (v % 3) * 1.1;
  P.push(beam([0, -0.2, 0], [0.4, H * 0.6, 0.2], 0.22, '#3a3028', 0, 5), beam([0.4, H * 0.6, 0.2], [-0.2, H, -0.1], 0.16, '#3a3028', 0, 5));
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + R(), x = Math.cos(a) * (0.6 + R() * 0.6), z = Math.sin(a) * (0.6 + R() * 0.6), y = H * (0.75 + R() * 0.3), s = 0.8 + R() * 0.5; const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.62, 1); P.push(part(g, k % 2 ? '#203a22' : '#264226', { x, y, z })); for (let m = 0; m < 3; m++) P.push(box(0.2, 0.2, 0.2, '#c02a20', { x: x + (R() - 0.5) * s * 1.4, y: y + s * 0.4, z: z + (R() - 0.5) * s * 1.4 })); }
  return merge(P);
}
// a tree fern's young cousin on the cracks of the old flows: a spray of fronds
export function fern() {
  const P = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; P.push(beam([0, 0, 0], [Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6], 0.16, '#2e5a30'), beam([Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6], [Math.cos(a) * 1.0, 0.3, Math.sin(a) * 1.0], 0.12, '#3a6a34')); }
  return merge(P);
}
export { box, cyl, beam, part, roof };
