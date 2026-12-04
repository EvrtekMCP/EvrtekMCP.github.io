// DEGEN DRIFT: the summit's landmarks, modelled in code (ruling 54 carried to the high alpine: "more unique
// elements"). As alpinekit.js makes the mountain's: each piece a small geometry in metres, standing on its base at the
// origin and facing +z, its own colours per vertex and an `emit` share for what lights itself (a window, a lamp, a
// beacon). Pure geometry, so Node can build them too. summitmarks.js stands them in the world. No words on anything.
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
// a pitched roof over w x d, its ridge along x, eave height y, rise r, overhang o; snow lies on it (a second, thicker
// skin a little inside the eaves)
function roof(w, d, y, r, hex, o = 0.5, snow = 0.28) {
  const P = [], hw = w / 2 + o, hd = d / 2 + o, sl = Math.hypot(hd, r) + 0.1;
  for (const sg of [1, -1]) { P.push(part(new THREE.BoxGeometry(2 * hw, 0.16, sl), hex, { rx: sg * Math.atan2(r, hd), y: y + r / 2, z: sg * hd / 2 })); if (snow) P.push(part(new THREE.BoxGeometry(2 * hw - 0.3, snow, sl - 0.5), SNOW, { rx: sg * Math.atan2(r, hd), y: y + r / 2 + 0.08 + snow / 2, z: sg * hd / 2 })); }
  return P;
}
const WIN = '#ffc880', SNOW = '#dde5f6', STONE = '#7c7a86', STONE2 = '#6a6874', TIMBER = '#4a3226', STEEL = '#5a626e', CONC = '#8a8c98';
// rows of windows on a wall facing +z at depth z: n across w, at heights ys; every third dark
function windows(P, w, z, ys, n, { ww = 0.9, hh = 1.1, ry = 0, x0 = 0, seed = 1 } = {}) {
  for (const y of ys) for (let k = 0; k < n; k++) { const x = x0 + (k - (n - 1) / 2) * (w / n), lit = (k * 7 + Math.round(y * 3) + seed) % 3 !== 0; P.push(box(ww, hh, 0.08, WIN, ry ? { x: z, y, z: x, ry, emit: lit ? 0.9 : 0.1 } : { x, y, z, emit: lit ? 0.9 : 0.1 })); if (!ry) P.push(box(ww + 0.3, 0.1, 0.16, STONE2, { x, y: y - hh / 2 - 0.05, z: z + 0.03 })); }
}

// ---------------------------------------------------------------- shelter
// the mountain hut: a stone ground floor, a timber floor over it under a steep roof heavy with snow, red shutters, lit
// windows, a chimney, a wood stack, a solar panel, a mast for its flag
export function hut() {
  const W = 10, Dp = 7, P = [box(W + 0.6, 0.6, Dp + 0.6, STONE2, { y: 0.3 }), box(W, 2.9, Dp, STONE, { y: 2.05 }), box(W + 0.1, 2.5, Dp + 0.1, TIMBER, { y: 4.75 })];
  for (let y = 3.7; y < 6; y += 0.42) P.push(box(W + 0.16, 0.05, Dp + 0.16, '#2a1a14', { y }));
  windows(P, W - 1.5, Dp / 2 + 0.04, [2.2], 4, { seed: 2 }); windows(P, W - 1.5, Dp / 2 + 0.1, [4.8], 5, { ww: 0.8, hh: 0.95, seed: 4 });
  for (const x of [-3.2, -1.05, 1.05, 3.2]) for (const sx of [-1, 1]) P.push(box(0.36, 1.1, 0.07, '#a8261e', { x: x + sx * 0.66, y: 2.2, z: Dp / 2 + 0.06 }));
  P.push(box(1.1, 2.1, 0.1, '#3a2418', { x: 0, y: 1.65, z: Dp / 2 + 0.05 }), box(2.4, 0.16, 1.5, STONE2, { y: 0.62, z: Dp / 2 + 0.75 }), box(0.3, 0.2, 0.12, '#ffb060', { x: 0.9, y: 2.95, z: Dp / 2 + 0.12, emit: 1 }));
  windows(P, Dp - 2, W / 2 + 0.04, [2.2, 4.8], 2, { ry: Math.PI / 2, seed: 3 });
  P.push(...roof(W, Dp, 6, 2.9, '#3a302e', 0.8, 0.42), box(0.9, 2.4, 0.9, STONE, { x: 2.8, y: 8.4, z: -1 }), box(1.1, 0.25, 1.1, SNOW, { x: 2.8, y: 9.7, z: -1 }));
  P.push(box(2.6, 1.5, 0.08, '#1c2a44', { x: -2.2, y: 7.9, z: 2.9, rx: -0.78 }), box(3, 1.3, 0.9, '#7a5a3c', { x: -W / 2 - 0.6, y: 1.2, z: 0.4, ry: Math.PI / 2 }), box(1.1, 0.25, 3.2, SNOW, { x: -W / 2 - 0.6, y: 1.95, z: 0.4 }));
  P.push(cyl(0.05, 0.07, 7.5, 6, '#c8c8d0', { x: W / 2 + 1.6, y: 3.75, z: 2.4 }));
  return merge(P);
}
// the pass hospice: a long house of stone, three floors of small windows, a hipped roof under snow, a bell turret, a porch
export function hospice() {
  const W = 22, Dp = 9.5, P = [box(W + 0.8, 0.7, Dp + 0.8, STONE2, { y: 0.35 }), box(W, 9.4, Dp, STONE, { y: 5.4 })];
  for (const y of [3.9, 6.9]) P.push(box(W + 0.14, 0.18, Dp + 0.14, STONE2, { y }));
  windows(P, W - 2, Dp / 2 + 0.04, [2.4, 5.4, 8.4], 9, { ww: 0.8, hh: 1.25, seed: 1 }); windows(P, Dp - 2, W / 2 + 0.04, [2.4, 5.4, 8.4], 3, { ww: 0.8, hh: 1.25, ry: Math.PI / 2, seed: 5 });
  P.push(...roof(W, Dp, 10.1, 3.2, '#4a4046', 0.6, 0.45));
  P.push(box(2, 2.6, 2, STONE, { y: 13.9 }), box(1.1, 1.2, 0.1, '#1a1a22', { y: 14.1, z: 1.02 }), part(new THREE.ConeGeometry(1.7, 2, 4), '#4a4046', { ry: Math.PI / 4, y: 16.2 }), cyl(0.28, 0.34, 0.5, 8, '#c8a050', { y: 13.9, z: 0.7 }));
  P.push(box(4.4, 0.3, 2.6, STONE2, { y: 3.3, z: Dp / 2 + 1.3 }), box(4.2, 0.3, 2.4, SNOW, { y: 3.55, z: Dp / 2 + 1.3 }), box(1.6, 2.5, 0.12, '#3a2418', { y: 1.95, z: Dp / 2 + 0.06 }));
  for (const sx of [-1, 1]) P.push(box(0.5, 2.6, 0.5, STONE, { x: sx * 1.9, y: 2, z: Dp / 2 + 2.3 }), box(0.3, 0.3, 0.3, '#ffb060', { x: sx * 1.9, y: 2.9, z: Dp / 2 + 2.6, emit: 1 }));
  return merge(P);
}
// a stone arch standing free beside the road: two piers, a ring of voussoirs, a little roof under snow, a lantern in it
export function stoneArch(span = 5.2) {
  const P = [], R = span / 2, N = 11;
  for (const sx of [-1, 1]) P.push(box(1.7, 4.2, 1.9, STONE, { x: sx * (R + 0.85), y: 2.1 }), box(2, 0.4, 2.2, STONE2, { x: sx * (R + 0.85), y: 4.1 }), box(2.1, 0.5, 2.3, STONE2, { x: sx * (R + 0.85), y: 0.25 }));
  for (let k = 0; k < N; k++) { const a = Math.PI * (k + 0.5) / N; P.push(box(2 * R * Math.PI / N * 0.62 + 0.45, 1.0, 1.8, k % 2 ? STONE : STONE2, { x: -Math.cos(a) * (R + 0.45), y: 4.2 + Math.sin(a) * (R + 0.45), rz: Math.PI / 2 - a })); }
  P.push(box(span + 4, 1.4, 1.7, STONE, { y: 4.2 + R + 1.2 }), ...roof(span + 4.2, 1.9, 4.2 + R + 1.9, 0.9, '#4a4046', 0.3, 0.3).map((g) => g), box(0.34, 0.5, 0.34, '#ffc070', { y: 4.2 + R - 0.5, emit: 0.95 }), box(0.05, 0.5, 0.05, '#2a2a30', { y: 4.2 + R }));
  return merge(P);
}

// ---------------------------------------------------------------- the high stations
// a summit cross on its cairn: two stays, a book box
export function cross(h = 6) {
  const S = '#b8bcc8', P = [box(0.24, h, 0.24, S, { y: h / 2 + 0.6 }), box(h * 0.52, 0.22, 0.22, S, { y: h * 0.74 + 0.6 }), box(0.3, 0.3, 0.3, '#c8a050', { y: h * 0.74 + 0.6, z: 0.05 })];
  for (let k = 0; k < 6; k++) P.push(box(1.8 - k * 0.24, 0.26, 1.6 - k * 0.2, k % 2 ? STONE : STONE2, { y: 0.13 + k * 0.25, ry: k * 0.6 }));
  for (const sx of [-1, 1]) P.push(beam([sx * 2.6, 0.1, 0.2], [0, h * 0.7, 0], 0.04, '#3a3a44'));
  P.push(box(0.4, 0.3, 0.3, '#5a626e', { y: 1.9, z: 0.24 }), box(1.4, 0.16, 1.2, SNOW, { y: 1.62 }));
  return merge(P);
}
// a radar dome: a faceted white sphere on a tower, an annex with a lit window, a beacon, a dish
export function radome(r = 5.2, h = 9) {
  const P = [cyl(r * 0.62, r * 0.7, h, 10, CONC, { y: h / 2 }), cyl(r * 0.8, r * 0.8, 0.5, 10, STEEL, { y: h }), part(new THREE.IcosahedronGeometry(r, 1), '#c4c8d6', { y: h + r * 0.82 })];
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; P.push(box(0.07, 1, 0.07, STEEL, { x: Math.cos(a) * r * 0.8, y: h + 0.75, z: Math.sin(a) * r * 0.8 })); }
  P.push(cyl(r * 0.82, r * 0.82, 0.07, 10, STEEL, { y: h + 1.25 }), box(7, 3.4, 5, CONC, { x: r * 0.7 + 3, y: 1.7 }), box(7.3, 0.4, 5.3, SNOW, { x: r * 0.7 + 3, y: 3.6 }), box(1.6, 1, 0.08, WIN, { x: r * 0.7 + 3, y: 2, z: 2.52, emit: 0.85 }), box(1, 2, 0.08, '#2a2a34', { x: r * 0.7 + 5.4, y: 1.1, z: 2.52 }));
  P.push(box(0.34, 0.34, 0.34, '#ff2010', { y: h + r * 1.82 + 0.3, emit: 1 }), cyl(0.05, 0.05, 3, 4, '#a0a4ac', { y: h + r * 1.82 + 1.5 }), cyl(1.1, 0.2, 0.5, 12, '#d0d4dc', { rx: Math.PI / 2, x: -r * 0.66, y: h * 0.7, z: 0.4 }));
  for (let y = 1.5; y < h; y += 2.6) P.push(box(0.7, 1, 0.08, WIN, { y, z: r * 0.66, emit: y > 3 ? 0.8 : 0.15 }));
  return merge(P);
}
// the observatory: a drum, a dome with its slit open and lit from within, a walk round it, an annex
export function observatory(r = 8) {
  const P = [cyl(r, r + 0.4, 7, 20, '#b4b8c8', { y: 3.5 }), cyl(r + 1.1, r + 1.1, 0.3, 20, STEEL, { y: 7 })];
  { const g = new THREE.SphereGeometry(r + 0.1, 20, 9, 0.16, Math.PI * 2 - 0.32, 0, Math.PI / 2); P.push(part(g, '#c8ccda', { y: 7.1, ry: Math.PI / 2 })); } // (the gap is the slit, facing +z)
  P.push(part(new THREE.SphereGeometry(r - 0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd9a0', { y: 7.1, emit: 0.55 })); // the lit inside, seen through the slit
  P.push(cyl(0.9, 1.1, 5, 8, '#3a3e4a', { y: 9.4, z: 1.2, rx: 0.5 })); // the telescope's tube
  for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; P.push(box(0.07, 1.1, 0.07, STEEL, { x: Math.cos(a) * (r + 1), y: 7.7, z: Math.sin(a) * (r + 1) })); }
  P.push(box(9, 4, 6, CONC, { x: -r - 3.6, y: 2 }), box(9.3, 0.45, 6.3, SNOW, { x: -r - 3.6, y: 4.2 })); windows(P, 7, 3.04, [2.2], 3, { x0: -r - 3.6, seed: 2 });
  P.push(box(1.3, 2.3, 0.1, '#2a2a34', { y: 1.4, z: r + 0.22 }), box(0.3, 0.3, 0.3, '#ff2010', { y: 7.1 + r + 0.4, z: -1, emit: 1 }));
  return merge(P);
}
// the cable car's top station: a concrete shed on a plinth, its mouth open to the valley (+z), the bull wheel and the
// saddles under its brow, a control room lit, snow on its roof
export function station() {
  const W = 12, Dp = 15, H = 8.5, P = [box(W + 1.2, 1.6, Dp + 1.2, CONC, { y: 0.2 }), box(W, H, 0.6, '#6c6e7e', { y: H / 2 + 1, z: -Dp / 2 })];
  for (const sx of [-1, 1]) P.push(box(0.6, H, Dp, '#7c7e8c', { x: sx * (W / 2 - 0.3), y: H / 2 + 1 }), box(0.9, H + 1.2, 0.9, CONC, { x: sx * (W / 2 - 0.3), y: H / 2 + 0.6, z: Dp / 2 + 0.2 }));
  P.push(box(W + 1.6, 0.5, Dp + 3.6, '#5a5c6a', { y: H + 1.25, z: 1, rx: -0.07 }), box(W + 1.2, 0.5, Dp + 3, SNOW, { y: H + 1.75, z: 0.9, rx: -0.07 }));
  P.push(box(W - 1.4, H - 1.2, 0.2, '#14161e', { y: H / 2 + 1, z: -Dp / 2 + 0.5 }), cyl(2.6, 2.6, 0.3, 16, '#c8482c', { y: H - 0.4, z: 3.2 }), cyl(0.3, 0.3, 2.2, 8, STEEL, { y: H + 0.3, z: 3.2 }));
  for (const sx of [-1, 1]) P.push(box(0.5, 0.6, 6, STEEL, { x: sx * 1.75, y: H - 0.7, z: Dp / 2 + 1.6 }), box(0.9, 0.9, 1.4, '#3a4048', { x: sx * 1.75, y: H - 0.4, z: Dp / 2 + 4.2 }));
  P.push(box(4.4, 2.6, 3, CONC, { x: -W / 2 - 2.2, y: 3.4, z: 2 }), box(4.6, 0.4, 3.2, SNOW, { x: -W / 2 - 2.2, y: 4.9, z: 2 }), box(3.6, 1.2, 0.08, WIN, { x: -W / 2 - 2.2, y: 3.7, z: 3.52, emit: 0.9 }), box(0.08, 1.2, 2.2, WIN, { x: -W / 2 - 4.42, y: 3.7, z: 2, emit: 0.8 }));
  for (let x = -W / 2 + 1; x <= W / 2 - 1; x += 2) P.push(box(0.3, H - 0.6, 0.3, '#5a5c6a', { x, y: H / 2 + 1, z: -Dp / 2 - 0.4 }));
  P.push(box(W - 2.4, 1.3, 0.1, WIN, { y: H - 0.6, z: -Dp / 2 - 0.34, emit: 0.85 }), box(W - 2, 0.2, 0.5, '#5a5c6a', { y: H - 1.4, z: -Dp / 2 - 0.45 }), box(1.6, 2.4, 0.12, '#2a2a34', { x: 2.5, y: 2.2, z: -Dp / 2 - 0.36 }), box(3, 0.2, 1.6, '#c8482c', { x: 2.5, y: 3.6, z: -Dp / 2 - 1 }), box(0.4, 0.25, 0.3, '#ffb060', { x: 2.5, y: 3.4, z: -Dp / 2 - 1.5, emit: 1 }));
  for (const z of [-4, 0, 4]) P.push(box(0.1, 1.6, 2.2, WIN, { x: W / 2 + 0.02, y: 4.6, z, emit: z ? 0.8 : 0.15 }));
  P.push(box(3, 0.25, Dp - 2, STEEL, { x: W / 2 + 1.5, y: 1.2 })); for (let z = -Dp / 2 + 1; z <= Dp / 2 - 1; z += 1.3) P.push(box(0.07, 1.1, 0.07, STEEL, { x: W / 2 + 2.95, y: 1.85, z })); P.push(box(0.08, 0.08, Dp - 2, STEEL, { x: W / 2 + 2.95, y: 2.4 }));
  P.push(box(3.2, 0.2, 5, '#8a6a3c', { y: 1.1, z: Dp / 2 + 1 }), box(W - 2, 0.25, 0.25, '#ffe0a0', { y: H + 0.3, z: Dp / 2 - 0.4, emit: 0.9 }), box(0.3, 0.3, 0.3, '#ff2010', { x: W / 2 - 0.5, y: H + 2.4, z: -Dp / 2 + 0.6, emit: 1 }), cyl(0.05, 0.05, 4, 4, '#a0a4ac', { x: W / 2 - 0.5, y: H + 3.8, z: -Dp / 2 + 0.6 }));
  return merge(P);
}

// ---------------------------------------------------------------- the road's own
// a snow groomer, parked: tracks, a cab of glass, the blade down in front, the tiller behind, work lights
export function groomer() {
  const B = '#d8452a', K = '#18181e', P = [box(2.4, 1.1, 4.4, B, { y: 1.35 }), box(2.2, 1.5, 2.1, '#1c2634', { y: 2.6, z: 0.7 }), box(2.3, 0.14, 2.2, B, { y: 3.4, z: 0.7 }), box(2.24, 0.5, 0.06, WIN, { y: 2.7, z: 1.76, emit: 0.35 })];
  for (const sx of [-1, 1]) { P.push(box(1.15, 0.85, 5.2, K, { x: sx * 1.75, y: 0.5 }), box(1.2, 0.1, 5.3, '#3a3a44', { x: sx * 1.75, y: 0.95 })); for (let z = -2.3; z <= 2.3; z += 0.46) P.push(box(1.22, 0.09, 0.14, '#5a5a66', { x: sx * 1.75, y: 0.06, z })); }
  P.push(box(5.4, 1.1, 0.14, '#b8bcc8', { y: 0.7, z: 3.5, rx: 0.2 }), box(0.3, 0.3, 1.3, STEEL, { x: -1, y: 0.9, z: 2.8 }), box(0.3, 0.3, 1.3, STEEL, { x: 1, y: 0.9, z: 2.8 }), cyl(0.42, 0.42, 5.2, 10, '#3a3a44', { rz: Math.PI / 2, y: 0.5, z: -3.3 }), box(5.3, 0.5, 0.9, B, { y: 1.0, z: -3.3 }));
  P.push(box(0.26, 0.26, 0.16, '#fff0c0', { x: -0.8, y: 3.56, z: 1.7, emit: 1 }), box(0.26, 0.26, 0.16, '#fff0c0', { x: 0.8, y: 3.56, z: 1.7, emit: 1 }), cyl(0.12, 0.12, 0.2, 6, '#ffa020', { y: 3.6, z: 0, emit: 1 }), box(1.8, 0.2, 1.6, SNOW, { y: 2.0, z: -1.4 }));
  return merge(P);
}
// an avalanche barrier (a steel snow bridge): slats across two raking posts braced back into the slope, snow behind it
export function barrier(w = 6.5) {
  const S = '#6a5a52', P = [];
  for (const sx of [-1, 1]) P.push(beam([sx * w * 0.36, 0, 0.5], [sx * w * 0.36, 3, -0.4], 0.2, S), beam([sx * w * 0.36, 1.9, -0.1], [sx * w * 0.36, 0, -2.4], 0.14, S));
  for (let k = 0; k < 6; k++) P.push(box(w, 0.16, 0.08, k % 2 ? '#7a6a60' : S, { y: 0.45 + k * 0.5, z: 0.36 - k * 0.15 }));
  return merge(P);
}
// one bay of an avalanche gallery over the road: w the clear width, L its length (along z). The uphill wall stands on
// -x, columns on +x (open to the valley); the roof falls a little toward the valley with the snow that has slid onto
// it; a lamp under it (lamp: the bay has one). Its foot is at the road's height.
export function galleryBay(w = 12, L = 6, lamp = false) {
  const hw = w / 2, H = 6.4, P = [box(0.7, H + 4, L, CONC, { x: -hw - 0.35, y: H / 2 - 2 }), box(0.6, H + 4, 0.6, CONC, { x: hw + 0.3, y: H / 2 - 2, z: -L / 2 + 0.3 }), box(0.5, 3.4, L, CONC, { x: hw + 0.3, y: -1.4 })]; // (their feet go well into the ground: beside the road it falls away)
  P.push(box(w + 3.4, 0.5, L, '#7c7e8c', { x: 0.5, y: H + 0.25, rz: -0.045 }), box(w + 1.3, 0.75, 0.55, CONC, { y: H - 0.38, z: -L / 2 + 0.3, rz: -0.045 }), box(w + 3.2, 0.7, L, SNOW, { x: 0.3, y: H + 0.85, rz: -0.06 }));
  P.push(box(3.4, 2.2, L, SNOW, { x: -hw - 1.9, y: H + 0.5, rz: 0.5 })); // the slope's snow lying against the uphill edge
  if (lamp) P.push(box(0.5, 0.14, 1.2, '#ffc070', { x: -hw + 0.4, y: H - 0.25, emit: 1 }));
  return merge(P);
}
// the gallery's mouth: a frame of concrete round the opening, proud of the bays
export function galleryPortal(w = 12) {
  const hw = w / 2, H = 6.4;
  return merge([box(1.1, H + 4.6, 0.9, CONC, { x: -hw - 0.55, y: H / 2 - 1.9 }), box(1.1, H + 4.6, 0.9, CONC, { x: hw + 0.55, y: H / 2 - 1.9 }), box(w + 3.4, 1.3, 1.0, CONC, { y: H + 0.55 }), box(w + 3.6, 0.5, 1.2, SNOW, { y: H + 1.45 }), box(w + 2.2, 0.16, 0.5, '#c8a020', { y: H - 0.2, z: 0.3 }), box(w + 2.2, 0.16, 0.5, '#1a1a20', { y: H - 0.38, z: 0.3 })]);
}
// a pole for a line of flags, guyed; a wind sock's mast
export function flagMast(h = 5) { return merge([cyl(0.05, 0.07, h, 6, '#8a6a4a', { y: h / 2 }), box(0.5, 0.3, 0.5, STONE2, { y: 0.15 }), box(0.7, 0.2, 0.6, STONE, { y: 0.42, ry: 0.6 }), box(0.4, 0.2, 0.4, STONE2, { y: 0.6, ry: 1.1 })]); }
// a snow gun? no: an avalanche mast with a gas exploder's drum (the grey cylinders that stand over the couloirs)
export function exploder() { return merge([cyl(0.14, 0.2, 6, 6, '#8a8e98', { y: 3 }), cyl(0.7, 0.7, 2.2, 10, '#c8ccd4', { y: 5.4, z: 0.9, rx: 0.9 }), box(0.9, 0.8, 0.7, '#5a626e', { y: 0.5, x: 0.6 }), box(0.2, 0.2, 0.2, '#ff3020', { y: 6.2, emit: 1 })]); }
