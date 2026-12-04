// DEGEN DRIFT: the starway's pieces, modelled in code (12-02, ruling 61). Each is a geometry in metres at the origin
// with its own colours per vertex and an `emit` share for what lights itself, exactly as harbourkit.js and
// alpinekit.js make theirs (pure geometry). starwaymarks.js stamps them into lit meshes. No words or marks on anything.
//   nacelle    a lift nacelle hung under the deck on two struts: a ribbed body, radiator fins, the emitter ring under it
//   buoy       a beacon buoy: a hexagonal float with a rail, a small lattice tower, its lantern, a panel, a lift ring
//   skyport    the station the on-ramp leaves from: a slab on a hull, a control tower, a hangar, a pad, a docked shuttle
//   station    the weather station: radar domes on drums, a lab block, instrument booms, a dish
//   harvester  a lightning harvester: a float carrying a tall rod with coils, guyed
//   generator  the gravity generator's core (its rings turn: generatorRing)
//   gate       the last gate: a ring over the road with its clamps, pods and lit inner face
//   gantry     a maintenance gantry hung round the deck's underside (built along the road by starwaymarks.js)
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { merge } from './props.js?v=1.2.8';

const col = new THREE.Color();
export function part(g, hex, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, emit = 0 } = {}) {
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  const n = g.index ? g.toNonIndexed() : g, cnt = n.attributes.position.count; col.set(hex);
  const c = new Float32Array(cnt * 3), e = new Float32Array(cnt).fill(emit);
  for (let i = 0; i < cnt; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
  n.setAttribute('color', new THREE.BufferAttribute(c, 3)); n.setAttribute('emit', new THREE.BufferAttribute(e, 1));
  if (n.attributes.uv) n.deleteAttribute('uv');
  return n;
}
export const box = (w, h, d, hex, o = {}) => part(new THREE.BoxGeometry(w, h, d), hex, o);
export const cyl = (rt, rb, h, seg, hex, o = {}) => part(new THREE.CylinderGeometry(rt, rb, h, seg), hex, o);
export function beam(a, b, t, hex, emit = 0, w = t) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), g = new THREE.BoxGeometry(w, L, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)));
  return part(g, hex, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, emit });
}
const ring = (R, r, hex, o = {}, seg = 32, arc = Math.PI * 2) => part(new THREE.TorusGeometry(R, r, 6, seg, arc), hex, o);
const STEEL = '#3a3e52', DARK = '#1c1e2a', HULL = '#2e3246', WHITE = '#c8ccd8', WIN = '#ffd9a8', SAFETY = '#d8a020', GLASS = '#1a3440';

// ---------------------------------------------------------------- the lift nacelle (top at y = 0, along z)
export function nacelle(glow = '#5affd0') {
  const P = [], L = 9, R = 1.35, y = -3.4;
  P.push(part(new THREE.CapsuleGeometry(R, L - 2 * R, 4, 12), HULL, { rx: Math.PI / 2, y }));
  for (const z of [-2.6, 0, 2.6]) P.push(part(new THREE.CylinderGeometry(R + 0.07, R + 0.07, 0.2, 14, 1, true), '#4a4e66', { rx: Math.PI / 2, y, z })); // bands (sleeves: three tori were 40% of its vertices)
  for (const sd of [1, -1]) {
    P.push(beam([sd * 1.4, 0, -2.2], [sd * 0.7, y + R * 0.7, -2.2], 0.32, STEEL), beam([sd * 1.4, 0, 2.2], [sd * 0.7, y + R * 0.7, 2.2], 0.32, STEEL)); // struts to the flange
    for (let k = 0; k < 5; k++) P.push(box(0.6, 0.08, 1.0, '#545a72', { x: sd * (R + 0.25), y: y - 0.55 + k * 0.28, z: -0.6 + (k % 2) * 0.2 })); // radiator fins
  }
  P.push(box(3.0, 0.3, 0.5, STEEL, { y: -0.15, z: -2.2 }), box(3.0, 0.3, 0.5, STEEL, { y: -0.15, z: 2.2 })); // the clamp plates
  P.push(cyl(1.05, 1.15, 0.5, 18, DARK, { y: y - R + 0.05 }), ring(0.95, 0.13, glow, { rx: Math.PI / 2, y: y - R - 0.22, emit: 1 }, 18), cyl(0.6, 0.6, 0.06, 14, glow, { y: y - R - 0.24, emit: 0.7 }));
  for (const z of [-L / 2 + 0.4, L / 2 - 0.4]) P.push(cyl(0.1, 0.1, 0.12, 6, '#ff4040', { y, z, rx: Math.PI / 2, emit: 0.8 })); // nav lights fore and aft
  return merge(P);
}

// ---------------------------------------------------------------- a beacon buoy (deck at y = 0)
export function buoy(lamp = '#ffd36a', glow = '#4af4ff') {
  const P = [];
  P.push(cyl(3, 2.7, 0.8, 6, '#2c3046', { y: -0.4 }), cyl(2.7, 0.9, 2.4, 6, '#20222e', { y: -2.0 }), cyl(3.05, 3.05, 0.12, 6, SAFETY, { y: 0.02 }));
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6, b = (k + 1) / 6 * Math.PI * 2 + Math.PI / 6; P.push(box(0.08, 1.0, 0.08, '#8a8ea0', { x: Math.cos(a) * 2.75, y: 0.5, z: Math.sin(a) * 2.75 }), beam([Math.cos(a) * 2.75, 1.0, Math.sin(a) * 2.75], [Math.cos(b) * 2.75, 1.0, Math.sin(b) * 2.75], 0.07, '#8a8ea0')); }
  // a small tower of four legs, braced, its lantern on top
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) P.push(beam([x * 1.4, 0, z * 1.4], [x * 0.5, 5.2, z * 0.5], 0.14, '#b8bcc8'));
  for (const yy of [1.6, 3.4]) { const w = 0.5 + (1 - yy / 5.2) * 0.9; P.push(box(w * 2, 0.08, 0.08, '#b8bcc8', { y: yy, z: w }), box(w * 2, 0.08, 0.08, '#b8bcc8', { y: yy, z: -w }), box(0.08, 0.08, w * 2, '#b8bcc8', { y: yy, x: w }), box(0.08, 0.08, w * 2, '#b8bcc8', { y: yy, x: -w })); }
  P.push(cyl(0.55, 0.55, 0.15, 10, DARK, { y: 5.25 }), cyl(0.38, 0.38, 0.8, 10, lamp, { y: 5.75, emit: 1 }), cyl(0.5, 0.5, 0.12, 10, DARK, { y: 6.2 }));
  P.push(box(1.6, 0.06, 1.0, '#1a2440', { x: 1.6, y: 1.2, z: -1.0, rz: 0.5 }), box(0.06, 1.1, 0.06, '#8a8ea0', { x: 1.6, y: 0.55, z: -1.0 }));
  P.push(ring(1.0, 0.16, glow, { rx: Math.PI / 2, y: -3.25, emit: 1 }, 20), cyl(0.7, 0.7, 0.05, 12, glow, { y: -3.27, emit: 0.6 }));
  return merge(P);
}

// ---------------------------------------------------------------- the skyport (its deck at y = 0, long along x)
export function skyport() {
  const P = [], LX = 40, LZ = 22;
  const slab = new THREE.CylinderGeometry(1, 1, 1, 8); slab.rotateY(Math.PI / 8); slab.scale(LX, 2.6, LZ); P.push(part(slab, '#30344a', { y: -1.3 }));
  const keel = new THREE.CylinderGeometry(1, 0.42, 1, 8); keel.rotateY(Math.PI / 8); keel.scale(LX * 0.94, 11, LZ * 0.9); P.push(part(keel, '#22242f', { y: -8.1 }));
  P.push(part((() => { const g = new THREE.CylinderGeometry(1, 1, 1, 8); g.rotateY(Math.PI / 8); g.scale(LX + 0.3, 0.3, LZ + 0.3); return g; })(), SAFETY, { y: -0.12 }));
  // the deck's edge lights
  for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; P.push(box(0.35, 0.18, 0.35, k % 2 ? '#8affd8' : '#ffd36a', { x: Math.cos(a) * (LX - 0.8), y: 0.1, z: Math.sin(a) * (LZ - 0.8), emit: 1 })); }
  // the control tower and its glazed cab
  P.push(cyl(3.2, 3.6, 18, 12, '#3a3e54', { x: -24, y: 9, z: -8 }), cyl(5.4, 4.2, 1.2, 12, '#3a3e54', { x: -24, y: 18.6, z: -8 }), cyl(5.0, 5.4, 3.6, 12, GLASS, { x: -24, y: 21, z: -8, emit: 0.25 }), cyl(5.2, 5.2, 0.6, 12, WIN, { x: -24, y: 20.0, z: -8, emit: 0.9 }), cyl(5.8, 5.0, 0.8, 12, '#2a2c3a', { x: -24, y: 23.2, z: -8 }), cyl(0.15, 0.25, 9, 6, '#b8bcc8', { x: -24, y: 28, z: -8 }), cyl(0.2, 0.2, 0.3, 6, '#ff3030', { x: -24, y: 32.6, z: -8, emit: 1 }));
  for (let k = 0; k < 5; k++) P.push(box(1.6, 0.9, 0.08, WIN, { x: -24 + (k - 2) * 1.0, y: 3 + k * 3, z: -4.75, emit: 0.7 }));
  // the hangar: a vault on walls, its door open on a lit bay
  P.push(box(28, 8, 18, '#363a50', { x: 14, y: 4, z: -2 }));
  const vault = new THREE.CylinderGeometry(9, 9, 28, 16, 1, false, 0, Math.PI); vault.rotateZ(Math.PI / 2); vault.rotateY(Math.PI / 2); vault.scale(1, 0.45, 1); P.push(part(vault, '#40465e', { x: 14, y: 8, z: -2, ry: Math.PI / 2 }));
  P.push(box(0.2, 6.6, 15, '#ffcf96', { x: 28.05, y: 3.4, z: -2, emit: 0.85 }), box(0.3, 0.5, 16, SAFETY, { x: 28.1, y: 7.1, z: -2 }));
  for (let k = 0; k < 6; k++) P.push(box(2.2, 0.8, 0.1, WIN, { x: 4 + k * 4, y: 6.2, z: 7.05, emit: 0.6 }));
  // the pad: a ring of lights, chevrons toward it
  P.push(cyl(8.5, 8.5, 0.06, 32, '#3c4056', { x: -6, y: 0.04, z: 9 }), ring(7.6, 0.08, '#e8e8f0', { rx: Math.PI / 2, x: -6, y: 0.1, z: 9, emit: 0.5 }, 40));
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P.push(box(0.3, 0.2, 0.3, '#8affd8', { x: -6 + Math.cos(a) * 8.2, y: 0.15, z: 9 + Math.sin(a) * 8.2, emit: 1 })); }
  for (let k = 0; k < 3; k++) P.push(box(0.4, 0.05, 2.4, '#e8e8f0', { x: -18 + k * 1.6, y: 0.08, z: 9, ry: 0.6, emit: 0.3 }), box(0.4, 0.05, 2.4, '#e8e8f0', { x: -18 + k * 1.6, y: 0.08, z: 10.6, ry: -0.6, emit: 0.3 }));
  // the docking arm reaching off the far end, a shuttle on it
  P.push(beam([-38, 0.8, 0], [-52, 1.6, 0], 1.2, STEEL, 0, 2.2), box(2.6, 3.2, 2.6, '#3a3e54', { x: -53, y: 1.6, z: 0 }));
  P.push(part(new THREE.CapsuleGeometry(1.7, 9, 4, 10), WHITE, { rz: Math.PI / 2, x: -61, y: 1.8, z: 0 }), box(3.0, 0.25, 9.5, '#b8bcc8', { x: -62, y: 1.2, z: 0 }), box(1.2, 0.6, 0.06, GLASS, { x: -55.4, y: 2.6, z: 1.6, emit: 0.4 }), cyl(0.9, 1.2, 1.2, 10, DARK, { x: -67.6, y: 1.8, z: 0, rz: Math.PI / 2 }), cyl(0.7, 0.7, 0.1, 10, '#ff8a4a', { x: -68.25, y: 1.8, z: 0, rz: Math.PI / 2, emit: 0.8 }));
  // masts and a dish
  P.push(cyl(0.12, 0.2, 12, 6, '#b8bcc8', { x: 30, y: 14, z: 10 }), cyl(0.2, 0.2, 0.3, 6, '#ff3030', { x: 30, y: 20.1, z: 10, emit: 1 }));
  const dish = new THREE.SphereGeometry(3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 3); P.push(part(dish, WHITE, { rx: -2.3, x: 22, y: 12, z: 6 }), box(0.4, 4, 0.4, STEEL, { x: 22, y: 10, z: 6 }));
  return merge(P);
}
// the lift nacelles under the skyport: where they hang (x, z) on its 40 x 22 slab
export const SKYPORT_LIFT = [[-26, -10], [-26, 10], [0, -14], [0, 14], [26, -10], [26, 10]];

// ---------------------------------------------------------------- the weather station (deck at y = 0)
export function station() {
  const P = [];
  const slab = new THREE.CylinderGeometry(1, 1, 1, 6); slab.scale(26, 2.4, 16); P.push(part(slab, '#30344a', { y: -1.2 }));
  const keel = new THREE.CylinderGeometry(1, 0.35, 1, 6); keel.scale(25, 9, 15); P.push(part(keel, '#22242f', { y: -6.9 }));
  P.push(part((() => { const g = new THREE.CylinderGeometry(1, 1, 1, 6); g.scale(26.3, 0.3, 16.3); return g; })(), SAFETY, { y: -0.1 }));
  for (const [x, z, r] of [[-12, -4, 5.2], [2, 7, 4.2], [14, -6, 3.6]]) { P.push(cyl(r * 0.8, r * 0.85, r * 0.9, 16, '#3a3e54', { x, y: r * 0.45, z }), part(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), '#dcdfe8', { x, y: r * 0.9 + r * 0.25, z })); }
  P.push(box(14, 5, 7, '#3a3e54', { x: 4, y: 2.5, z: -5 }), box(14.2, 0.5, 7.2, '#2a2c3a', { x: 4, y: 5.2, z: -5 }));
  for (let k = 0; k < 6; k++) P.push(box(1.6, 1.0, 0.08, WIN, { x: -1 + k * 2.1, y: 3, z: -1.45, emit: 0.75 }));
  for (const [x, z, h] of [[-20, 6, 16], [20, 4, 13]]) { P.push(cyl(0.12, 0.18, h, 6, '#b8bcc8', { x, y: h / 2, z }), box(2.4, 0.1, 0.1, '#b8bcc8', { x, y: h - 0.6, z }), cyl(0.2, 0.2, 0.3, 6, '#ff3030', { x, y: h + 0.2, z, emit: 1 })); for (const sd of [1, -1]) P.push(part(new THREE.SphereGeometry(0.22, 6, 4), '#dcdfe8', { x: x + sd * 1.2, y: h - 0.4, z })); }
  for (const sd of [1, -1]) P.push(beam([sd * 24, 1, 0], [sd * 34, 2.5, 0], 0.35, STEEL), box(0.8, 0.8, 0.8, '#dcdfe8', { x: sd * 34.4, y: 2.5, z: 0 }));
  const dish = new THREE.SphereGeometry(3.4, 14, 6, 0, Math.PI * 2, 0, Math.PI / 3); P.push(part(dish, WHITE, { rx: -2.0, x: -4, y: 9.5, z: 8 }), box(0.5, 6, 0.5, STEEL, { x: -4, y: 6, z: 8 }));
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; P.push(box(0.3, 0.16, 0.3, k % 3 ? '#ffd36a' : '#ff3030', { x: Math.cos(a) * 25.2, y: 0.1, z: Math.sin(a) * 15.4, emit: 1 })); }
  return merge(P);
}
export const STATION_LIFT = [[-16, 0], [0, -9], [0, 9], [16, 0]];

// ---------------------------------------------------------------- the lightning harvester (float's deck at y = 0)
export function harvester() {
  const P = [], H = 38;
  P.push(cyl(7, 6.4, 1.6, 8, '#30344a', { y: -0.8 }), cyl(6.4, 2.0, 6, 8, '#22242f', { y: -4.6 }), cyl(7.1, 7.1, 0.12, 8, SAFETY, { y: 0.02 }));
  P.push(cyl(2.2, 2.6, 3, 10, '#3a3e54', { y: 1.5 }), cyl(0.5, 0.9, H, 8, '#8a90a8', { y: H / 2 + 3 }), cyl(0.12, 0.35, 5, 6, '#c8ccd8', { y: H + 5.5 }));
  for (let k = 0; k < 3; k++) P.push(ring(1.9 - k * 0.35, 0.28, '#2a2e40', { rx: Math.PI / 2, y: 10 + k * 9 }, 24), ring(1.9 - k * 0.35 + 0.02, 0.1, '#7affe8', { rx: Math.PI / 2, y: 10 + k * 9, emit: 0.9 }, 24));
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; P.push(beam([Math.cos(a) * 6.2, 0.3, Math.sin(a) * 6.2], [Math.cos(a) * 0.6, 18, Math.sin(a) * 0.6], 0.2, '#b8bcc8')); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P.push(box(0.3, 0.16, 0.3, '#ffd36a', { x: Math.cos(a) * 6.8, y: 0.1, z: Math.sin(a) * 6.8, emit: 1 })); }
  P.push(cyl(0.25, 0.25, 0.4, 6, '#ff3030', { y: H + 8.2, emit: 1 }));
  return merge(P);
}

// ---------------------------------------------------------------- the gravity generator's core (base at y = 0)
export function generator(H) {
  const P = [];
  P.push(cyl(5.5, 7.5, H, 16, '#2c3044'));
  for (let y = 8; y < H - 4; y += 9) P.push(cyl(6.1 + (1 - y / H) * 1.8, 6.1 + (1 - y / H) * 1.8, 0.7, 16, '#3c4258', { y: y - H / 2 }), cyl(5.9 + (1 - y / H) * 1.8, 5.9 + (1 - y / H) * 1.8, 0.18, 16, '#8affd8', { y: y - H / 2 + 0.6, emit: 0.7 }));
  P.push(cyl(3.5, 5.5, 6, 16, '#3c4258', { y: H / 2 + 3 }), cyl(1.8, 1.8, 3.2, 12, '#8affd8', { y: H / 2 + 7.4, emit: 0.9 }), cyl(0.2, 0.3, 14, 6, '#b8bcc8', { y: H / 2 + 15 }), cyl(0.25, 0.25, 0.4, 6, '#ff3030', { y: H / 2 + 22.2, emit: 1 }));
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.4; P.push(box(1.4, H * 0.8, 1.4, '#363a50', { x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2, y: -H * 0.08 })); }
  for (let k = 0; k < 10; k++) P.push(box(1.4, 0.9, 0.1, WIN, { x: Math.cos(k * 1.3) * 5.7, y: -H / 2 + 20 + k * (H - 40) / 10, z: Math.sin(k * 1.3) * 5.7, ry: -k * 1.3 + Math.PI / 2, emit: 0.7 }));
  const g = merge(P); g.translate(0, H / 2, 0); return g;
}
export function generatorRing(R) { return merge([ring(R, 1.1, '#3a3e54', {}, 64), ring(R - 1.05, 0.22, '#8affd8', { emit: 1 }, 64), ...[0, 1, 2, 3, 4, 5].map((k) => box(2.6, 2.6, 3.4, '#2a2c3a', { x: Math.cos(k / 6 * Math.PI * 2) * R, y: Math.sin(k / 6 * Math.PI * 2) * R, rz: k / 6 * Math.PI * 2 }))]); }

// ---------------------------------------------------------------- the last gate: a ring standing over the road (its plane is x-y, the road along z)
export function gate(R) {
  const P = [], segs = 16;
  P.push(ring(R, 2.1, '#2c3044', {}, 72), ring(R - 2.0, 0.35, '#ffc070', { emit: 1 }, 72), ring(R + 2.0, 0.25, '#4af4ff', { emit: 0.8 }, 72));
  for (let k = 0; k < segs; k++) { const a = k / segs * Math.PI * 2; P.push(box(3.4, 5.6, 6.2, '#363a50', { x: Math.cos(a) * R, y: Math.sin(a) * R, rz: a })); if (k % 2 === 0) P.push(box(0.6, 0.6, 6.3, '#ffd9a8', { x: Math.cos(a) * (R - 2.9), y: Math.sin(a) * (R - 2.9), rz: a, emit: 0.9 })); }
  for (const a of [Math.PI / 4, Math.PI * 3 / 4]) { // two pods on its shoulders
    P.push(part(new THREE.CapsuleGeometry(3.2, 8, 4, 12), '#3a3e54', { rx: Math.PI / 2, x: Math.cos(a) * (R + 4.6), y: Math.sin(a) * (R + 4.6) }));
    for (let k = 0; k < 4; k++) P.push(box(0.1, 0.9, 1.4, WIN, { x: Math.cos(a) * (R + 4.6) + (Math.cos(a) > 0 ? 3.2 : -3.2), y: Math.sin(a) * (R + 4.6), z: -3 + k * 2, emit: 0.8 }));
  }
  P.push(cyl(0.2, 0.3, 10, 6, '#b8bcc8', { y: R + 7 }), cyl(0.25, 0.25, 0.4, 6, '#ff3030', { y: R + 12.2, emit: 1 }));
  return merge(P);
}

// ---------------------------------------------------------------- the skyway's works: a launching gantry over a half-built deck (deck end at x = 0, deck along -x)
export function works() {
  const P = [], Y = 9;
  for (const z of [-7, 7]) { P.push(box(46, 1.6, 1.4, SAFETY, { x: 6, y: Y, z })); for (let k = -16; k <= 28; k += 6) P.push(beam([k, Y - 0.8, z], [k + 3, Y + 4, z], 0.35, SAFETY), beam([k + 3, Y + 4, z], [k + 6, Y - 0.8, z], 0.35, SAFETY)); P.push(box(46, 0.5, 0.5, SAFETY, { x: 6, y: Y + 4, z })); }
  for (const x of [-14, 26]) P.push(box(1.2, Y + 1, 1.2, SAFETY, { x, y: (Y + 1) / 2 - 1, z: -7 }), box(1.2, Y + 1, 1.2, SAFETY, { x, y: (Y + 1) / 2 - 1, z: 7 }), box(1.4, 1.0, 15.4, SAFETY, { x, y: Y + 0.2 }));
  P.push(box(5, 3, 6, '#3a3e54', { x: 18, y: Y + 2.4 }), box(1.2, 0.8, 0.08, WIN, { x: 18, y: Y + 2.6, z: 3.05, emit: 0.7 }));
  P.push(box(10, 1.2, 10, '#5a5e70', { x: 20, y: Y - 2.6 })); // a segment on its way out
  for (let k = 0; k < 9; k++) P.push(box(0.12, 0.12, 1.8 + (k % 3) * 0.6, '#8a6a4a', { x: 1.0 + (k % 3) * 0.3, y: -0.6 - (k % 4) * 0.5, z: -4 + k * 1.0, rx: 0, ry: Math.PI / 2 })); // rebar left standing out of the deck's end
  for (const [x, z] of [[-10, -7], [10, 7], [24, -7]]) P.push(box(0.6, 0.4, 0.6, '#ffe8b0', { x, y: Y - 1.2, z, emit: 1 }));
  return merge(P);
}

// ---------------------------------------------------------------- a maintenance gantry: a cradle round the deck's underside (y = 0 the road's level, across x, 3 m along z)
export function gantry(h) {
  const P = [], E = h + 1.42, B = -4.6; // (its hangers against the fascia)
  for (const z of [-1.4, 1.4]) {
    P.push(box(0.3, 0.3, 0.3, SAFETY, { x: E, y: -0.6, z }), box(0.3, 0.3, 0.3, SAFETY, { x: -E, y: -0.6, z }));
    P.push(beam([E, -0.6, z], [E, B, z], 0.22, SAFETY), beam([-E, -0.6, z], [-E, B, z], 0.22, SAFETY), beam([E, B, z], [-E, B, z], 0.22, SAFETY));
    P.push(beam([E, B, z], [E - 2.2, -0.9, z], 0.15, SAFETY), beam([-E, B, z], [-E + 2.2, -0.9, z], 0.15, SAFETY));
  }
  P.push(box(2 * E, 0.1, 2.8, '#2a2c34', { y: B - 0.15 }), box(2 * E, 0.6, 0.06, SAFETY, { y: B + 0.5, z: 1.4 }), box(2 * E, 0.6, 0.06, SAFETY, { y: B + 0.5, z: -1.4 }));
  P.push(box(1.8, 1.4, 1.6, '#3a3e54', { x: E - 1.4, y: B + 0.7 }), box(0.5, 0.25, 0.4, '#fff0c8', { x: -E + 0.6, y: B + 0.3, emit: 1 }), box(0.5, 0.25, 0.4, '#fff0c8', { x: E - 0.6, y: -1.0, z: 1.2, emit: 1 }));
  return merge(P);
}
