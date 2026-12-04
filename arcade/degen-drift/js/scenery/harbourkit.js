// DEGEN DRIFT: the port's pieces, modelled in code (12-01, ruling 54: the harbour). Each is a geometry in metres standing
// on its base at the origin, its length along z unless said, with its own colours per vertex and an `emit` share for
// what lights itself (a window, a lamp, a screen), exactly as props.js and alpinekit.js make theirs: pure geometry, so
// Node can build them too. harbourdocks.js stands them in the world (stamped into one lit mesh, or moving).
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
// a beam from a to b (metres), t thick (w wide if given)
function beam(a, b, t, hex, emit = 0, w = t) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), g = new THREE.BoxGeometry(w, L, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)));
  return part(g, hex, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, emit });
}
// flat quads with a colour each: [[p0, p1, p2, p3, hex, emit?], ...] (wound so the face looks along cross(p1 - p0, p3 - p0))
function quads(list) {
  const n = list.length, pos = new Float32Array(n * 18), nor = new Float32Array(n * 18), c = new Float32Array(n * 18), e = new Float32Array(n * 6), a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Vector3();
  list.forEach(([p0, p1, p2, p3, hex, em = 0], k) => {
    a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); b.set(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]); nn.crossVectors(a, b).normalize(); col.set(hex);
    [p0, p1, p2, p0, p2, p3].forEach((p, i) => { const o = (k * 6 + i) * 3; pos[o] = p[0]; pos[o + 1] = p[1]; pos[o + 2] = p[2]; nor[o] = nn.x; nor[o + 1] = nn.y; nor[o + 2] = nn.z; c[o] = col.r; c[o + 1] = col.g; c[o + 2] = col.b; e[k * 6 + i] = em; });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('emit', new THREE.BufferAttribute(e, 1));
  return g;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const WIN = '#ffd9a0', STEEL = '#2a2c36', RUB = '#111114', GALV = '#8a8c96';

// ---------------------------------------------------------------- hulls: a ship lofted from stern (z = -L/2) to bow
// L, B (beam), D (deck above the keel), T (draught: the keel sits T under the water, y = 0 is the waterline); bands of
// paint by height (antifouling, the boot stripe, the topsides); patch: a hull under repair (primer in patches)
function hull(L, B, D, T, { top = '#1c2440', boot = '#c8c4be', anti = '#6e1c26', deck = '#3a4640', sheer = 3, patch = 0, seed = 5, bulb = true } = {}) {
  const N = 22, Q = [], R = rng(seed), yk = -T, bs = Math.min(1, (D - T) / 5), ys = [yk, yk + Math.min(2.2, T * 0.5), 0.35 * bs, 0.95 * bs, D - T]; // (a small boat's stripe is a small stripe)
  const st = (i) => {
    const t = i / N, f = t < 0.1 ? 0.78 + 0.22 * (t / 0.1) : t < 0.7 ? 1 : Math.pow(Math.max(0, 1 - Math.pow((t - 0.7) / 0.3, 2)), 0.62), b = B / 2 * f, bw = b * (t > 0.7 ? 1 - 0.42 * (t - 0.7) / 0.3 : t < 0.1 ? 0.8 : 1);
    const yd = D - T + (t > 0.78 ? sheer * Math.pow((t - 0.78) / 0.22, 2) : 0) + (t < 0.06 ? 0 : 0), z = -L / 2 + t * L, pts = [];
    for (let k = 0; k < 5; k++) { const y = k === 4 ? yd : ys[k], u = k === 0 ? 0 : (y - ys[1]) / (yd - ys[1]); pts.push([k === 0 ? bw * 0.72 : bw + (b - bw) * Math.max(0, u) * Math.max(0, u), y, z]); }
    return { pts, z, yd, b };
  };
  const S = []; for (let i = 0; i <= N; i++) S.push(st(i));
  const bandCol = (k) => (k < 2 ? anti : k === 2 ? boot : top);
  for (let i = 0; i < N; i++) for (const sd of [1, -1]) {
    const a = S[i], c = S[i + 1], prim = patch && R() < patch ? ['#a8563a', '#8a8a92', '#b87a44'][Math.floor(R() * 3)] : null;
    for (let k = 0; k < 4; k++) { const p0 = [a.pts[k][0] * sd, a.pts[k][1], a.z], p1 = [c.pts[k][0] * sd, c.pts[k][1], c.z], p2 = [c.pts[k + 1][0] * sd, c.pts[k + 1][1], c.z], p3 = [a.pts[k + 1][0] * sd, a.pts[k + 1][1], a.z]; Q.push(sd > 0 ? [p0, p1, p2, p3, k === 3 && prim ? prim : bandCol(k)] : [p0, p3, p2, p1, k === 3 && prim ? prim : bandCol(k)]); }
    if (sd > 0) { // the bottom and the deck, across
      Q.push([[a.pts[0][0], yk, a.z], [-a.pts[0][0], yk, a.z], [-c.pts[0][0], yk, c.z], [c.pts[0][0], yk, c.z], anti]);
      Q.push([[a.pts[4][0], a.yd, a.z], [c.pts[4][0], c.yd, c.z], [-c.pts[4][0], c.yd, c.z], [-a.pts[4][0], a.yd, a.z], deck]);
    }
  }
  { const a = S[0]; for (let k = 0; k < 4; k++) Q.push([[a.pts[k][0], a.pts[k][1], a.z], [a.pts[k + 1][0], a.pts[k + 1][1], a.z], [-a.pts[k + 1][0], a.pts[k + 1][1], a.z], [-a.pts[k][0], a.pts[k][1], a.z], bandCol(k)]); } // the transom
  const P = [quads(Q)];
  if (bulb) P.push(part(new THREE.SphereGeometry(1, 8, 6).scale(B * 0.07, T * 0.3, B * 0.2), anti, { y: -T * 0.62, z: L / 2 - B * 0.12 }));
  // a bulwark round the bow, the anchor's pocket
  P.push(box(0.5, 1.2, 0.5, '#101014', { x: B * 0.16, y: D - T + sheer * 0.4 - 2.4, z: L / 2 - L * 0.06 }), box(0.5, 1.2, 0.5, '#101014', { x: -B * 0.16, y: D - T + sheer * 0.4 - 2.4, z: L / 2 - L * 0.06 }));
  return { geo: P, deckY: D - T, beamAt: (z) => { const t = (z + L / 2) / L, f = t < 0.1 ? 0.78 + 0.22 * (t / 0.1) : t < 0.7 ? 1 : Math.pow(Math.max(0, 1 - Math.pow((t - 0.7) / 0.3, 2)), 0.62); return B / 2 * f; } };
}
// the house: decks of lit windows, the bridge with its wings, a funnel with a band of colour, a mast, lifeboats
function house(W, Dp, decks, y0, z0, { white = '#d8d4d8', band = '#ff3fa4', seed = 3, wings = 0 } = {}) {
  const P = [], R = rng(seed), H = decks * 2.9;
  P.push(box(W, H, Dp, white, { y: y0 + H / 2, z: z0 }));
  for (let d = 0; d < decks; d++) { const y = y0 + d * 2.9 + 1.7; for (const sd of [1, -1]) { for (let k = 0; k < 7; k++) { if (R() < 0.3) continue; const lit = R() < 0.55; P.push(box(W / 8.5, 0.9, 0.08, lit ? WIN : '#161a24', { x: (k - 3) * W / 7.6, y, z: z0 + sd * (Dp / 2 + 0.03), emit: lit ? 0.85 : 0 })); } for (let k = 0; k < 5; k++) if (R() < 0.7) P.push(box(0.08, 0.9, Dp / 6.6, WIN, { x: sd * (W / 2 + 0.03), y, z: z0 + (k - 2) * Dp / 5.4, emit: 0.85 })); } P.push(box(W + 1.2, 0.14, Dp + 1.2, '#9a98a0', { y: y0 + d * 2.9 + 2.9, z: z0 })); }
  const yb = y0 + H; // the bridge
  P.push(box(W + wings, 2.8, Dp * 0.62, white, { y: yb + 1.4, z: z0 + Dp * 0.12 }), box(W + wings + 0.1, 1.0, 0.1, '#0c2228', { y: yb + 1.75, z: z0 + Dp * 0.43 + 0.02, emit: 0.22 }), box(W + wings + 1, 0.16, Dp * 0.62 + 1, '#9a98a0', { y: yb + 2.85, z: z0 + Dp * 0.12 }));
  for (const sd of [1, -1]) P.push(box(0.1, 1.0, Dp * 0.5, '#0c2228', { x: sd * ((W + wings) / 2 + 0.02), y: yb + 1.75, z: z0 + Dp * 0.12, emit: 0.2 }));
  P.push(box(W * 0.3, 7, Dp * 0.5, white, { y: yb + 6.3, z: z0 - Dp * 0.3 }), box(W * 0.3 + 0.1, 1.6, Dp * 0.5 + 0.1, band, { y: yb + 7.6, z: z0 - Dp * 0.3, emit: 0.35 }), box(W * 0.2, 0.8, Dp * 0.3, '#18181c', { y: yb + 10.1, z: z0 - Dp * 0.3 }));
  P.push(cyl(0.18, 0.3, 9, 6, '#b8b8c0', { y: yb + 7.3, z: z0 + Dp * 0.2 }), box(4.2, 0.2, 0.3, '#b8b8c0', { y: yb + 9.6, z: z0 + Dp * 0.2 }), box(2.4, 0.25, 0.5, '#e8e8f0', { y: yb + 10.6, z: z0 + Dp * 0.2 }));
  for (const sd of [1, -1]) P.push(part(new THREE.CapsuleGeometry(1.1, 5, 3, 8), '#e06a18', { rx: Math.PI / 2, x: sd * (W / 2 + 1.6), y: y0 + H * 0.55, z: z0 }), box(0.3, 3.4, 0.3, GALV, { x: sd * (W / 2 + 0.6), y: y0 + H * 0.55 + 1, z: z0 - 2.6 }), box(0.3, 3.4, 0.3, GALV, { x: sd * (W / 2 + 0.6), y: y0 + H * 0.55 + 1, z: z0 + 2.6 }));
  return P;
}
// a container ship: the hull, hatch covers and lashing frames along the deck, the house aft. Returns the geometry and
// the slots the deck cargo stands in ([x, y, z] of each stack's foot, in the ship's own frame, bow toward +z)
export function ship({ L = 190, B = 30, D = 17, T = 9, top = '#1c2440', band = '#ff3fa4', seed = 7 } = {}) {
  const Hh = hull(L, B, D, T, { top, seed }), P = [...Hh.geo], y = Hh.deckY, zh = -L / 2 + L * 0.2, slots = [];
  P.push(...house(B - 5, 13, 6, y, zh, { band, seed, wings: 5 }));
  for (let z = zh + 15; z < L / 2 - L * 0.13; z += 13.6) {
    const hb = Hh.beamAt(z + 6) - 1.6, rows = Math.max(2, Math.floor(hb * 2 / 2.56));
    P.push(box(rows * 2.56 + 0.6, 1.1, 12.6, '#565e58', { y: y + 0.55, z: z + 6.3 }), box(rows * 2.56 + 1.4, 9, 0.5, '#8a3a20', { y: y + 4.5, z: z + 13.1 }));
    for (let r = 0; r < rows; r++) slots.push([(r - (rows - 1) / 2) * 2.56, y + 1.1, z + 6.3]);
  }
  P.push(cyl(0.2, 0.34, 11, 6, '#c8c8d0', { y: y + 5.5 + 3, z: L / 2 - L * 0.07 }), box(3, 0.2, 0.3, '#c8c8d0', { y: y + 12, z: L / 2 - L * 0.07 }));
  for (const sd of [1, -1]) for (let k = 0; k < 4; k++) P.push(box(0.5, 0.22, 0.08, '#e8e8e8', { x: sd * (B / 2 * 0.5 + k * 0.01), y: 1.6 + k * 0.9, z: L / 2 - L * 0.09 })); // draught ticks
  return { geo: merge(P), slots, deckY: y, L, B, bridge: [0, y + 6 * 2.9 + 1.75, zh + 13 * 0.43], mast: [0, y + 6 * 2.9 + 10.6, zh + 2.6], fore: [0, y + 12.2, L / 2 - L * 0.07] };
}
// a bulk carrier (the salt pier's): hatches along the deck, gear between them, the house aft
export function bulker({ L = 150, B = 24, D = 14, T = 7, top = '#3a1c20', band = '#36f2ff', seed = 11 } = {}) {
  const Hh = hull(L, B, D, T, { top, seed, deck: '#5a3028' }), P = [...Hh.geo], y = Hh.deckY, zh = -L / 2 + L * 0.16;
  P.push(...house(B - 6, 11, 4, y, zh, { band, seed }));
  for (let k = 0; k < 5; k++) { const z = zh + 16 + k * (L * 0.62 / 5); P.push(box(B * 0.62, 1.4, L * 0.09, '#7a3a2c', { y: y + 0.7, z }), box(B * 0.66, 0.2, L * 0.09 + 0.6, '#5a2a22', { y: y + 1.5, z })); if (k < 4) P.push(cyl(0.5, 0.7, 9, 8, '#d8c060', { y: y + 4.5, z: z + L * 0.062 }), beam([0, y + 8.6, z + L * 0.062], [0, y + 5, z + L * 0.062 - 9], 0.5, '#d8c060')); }
  return { geo: merge(P), deckY: y, L, B, bridge: [0, y + 4 * 2.9 + 1.75, zh + 11 * 0.43], mast: [0, y + 4 * 2.9 + 10.6, zh + 2.2], fore: [0, y + 6, L / 2 - 8] };
}
// a hull in dock: bare steel in primer patches, no cargo, a low house, the propeller and rudder in the open, on its blocks
export function dockHull({ L = 118, B = 20, D = 17, T = 8 } = {}) {
  const Hh = hull(L, B, D, T, { top: '#8a3a2c', boot: '#6a4038', anti: '#7a2a22', patch: 0.55, seed: 23, sheer: 2.4, deck: '#4a4240' }), P = [...Hh.geo], y = Hh.deckY, zs = -L / 2;
  P.push(...house(B - 6, 9, 3, y, zs + L * 0.17, { white: '#b8b0a8', band: '#8a8a90', seed: 9 }));
  for (let k = 0; k < 4; k++) { const g = new THREE.BoxGeometry(0.25, 2.6, 1.3); g.rotateY(0.5); g.translate(0, 1.5, 0); g.rotateZ(k * Math.PI / 2); P.push(part(g, '#b08a3a', { y: -T + 2.6, z: zs - 1.2 })); }
  P.push(cyl(0.45, 0.45, 2.6, 8, '#3a3a40', { rx: Math.PI / 2, y: -T + 2.6, z: zs - 0.2 }), box(0.4, 5.4, 3, '#5a2a26', { y: -T + 3.2, z: zs - 3.4 }));
  for (let z = zs + 5; z < L / 2 - 8; z += 6) P.push(box(1.6, 1.4, 1.2, '#3a2c22', { y: -T - 0.7, z })); // keel blocks
  for (let z = zs + 14; z < L / 2 - 22; z += 12) for (const sd of [1, -1]) P.push(box(1.2, 1.4, 1.2, '#3a2c22', { x: sd * B * 0.3, y: -T - 0.7, z }), beam([sd * (B / 2 + 5.2), -T + 5.5, z], [sd * (B / 2 - 0.2), -T + 6.4, z], 0.34, '#6a5238'));
  // staging against the hull: towers of platforms either side, a tarpaulin over one
  for (const [sd, z] of [[1, -L * 0.18], [-1, L * 0.08], [1, L * 0.24]]) { const x = sd * (B / 2 + 1.5), h = D - 1; for (const dz of [-3, 3]) for (const dx of [-0.9, 0.9]) P.push(box(0.14, h, 0.14, GALV, { x: x + dx, y: -T - 1.4 + h / 2, z: z + dz })); for (let q = 2.4; q < h; q += 2.4) P.push(box(2.1, 0.1, 6.3, '#6a5a3c', { x, y: -T - 1.4 + q, z })); if (sd > 0) P.push(box(0.08, h * 0.5, 6.4, '#3a6a8a', { x: x + 1.0, y: -T - 1.4 + h * 0.7, z })); }
  return { geo: merge(P), deckY: y, L, B, T };
}
// a harbour tug: a deep bluff hull, a tall wheelhouse forward, a stubby funnel, tyres along the sides
export function tug() {
  const Hh = hull(26, 9, 5.2, 3, { top: '#16161c', boot: '#e8e2d8', anti: '#6e1c26', sheer: 1.6, bulb: false, deck: '#5a2a24' }), P = [...Hh.geo], y = Hh.deckY;
  P.push(box(5.6, 2.6, 8, '#e8b020', { y: y + 1.3, z: 2 }), box(4.6, 2.5, 4.6, '#f2ece0', { y: y + 3.85, z: 3.4 }), box(4.7, 1.0, 0.1, '#0c2228', { y: y + 4.3, z: 5.72, emit: 0.3 }), box(4.9, 0.14, 4.9, '#9a98a0', { y: y + 5.15, z: 3.4 }));
  for (const sd of [1, -1]) P.push(box(0.1, 1.0, 4.2, '#0c2228', { x: sd * 2.32, y: y + 4.3, z: 3.4, emit: 0.25 }));
  P.push(cyl(0.7, 0.8, 3.4, 8, '#e8b020', { y: y + 4.2, z: -1.2 }), cyl(0.72, 0.72, 0.6, 8, '#16161c', { y: y + 5.7, z: -1.2 }), cyl(0.08, 0.12, 5, 5, '#c8c8d0', { y: y + 7.6, z: 3.4 }), box(1.8, 1.3, 1.6, '#3a3a44', { y: y + 0.65, z: -6.5 }));
  for (const sd of [1, -1]) for (let k = 0; k < 6; k++) P.push(cyl(0.55, 0.55, 0.3, 8, RUB, { rz: Math.PI / 2, x: sd * (Hh.beamAt(-9 + k * 3.6) + 0.12), y: 1.0, z: -9 + k * 3.6 }));
  P.push(cyl(0.7, 0.7, 0.4, 8, RUB, { rx: Math.PI / 2, y: 1.3, z: 13.1 }));
  return { geo: merge(P), top: y + 10.1 };
}
// a fishing boat: v 0 a small inshore boat, 1 a trawler with its gantry and net drum
export function boat(v = 0, hex = '#2a5a8a') {
  const L = v ? 22 : 11, B = v ? 6.6 : 3.8, Hh = hull(L, B, v ? 4 : 2.4, v ? 2.2 : 1.1, { top: hex, boot: '#e8e2d8', sheer: v ? 1.5 : 0.9, bulb: false, deck: '#6a5a44', seed: 3 + v }), P = [...Hh.geo], y = Hh.deckY;
  if (v) {
    P.push(box(4.6, 2.5, 5, '#f2ece0', { y: y + 1.25, z: 3 }), box(4.7, 0.9, 0.1, '#0c2228', { y: y + 1.75, z: 5.52, emit: 0.3 }), box(5, 0.14, 5.4, '#8a8890', { y: y + 2.57, z: 3 }), cyl(0.07, 0.1, 6, 5, '#c8c8d0', { y: y + 5.5, z: 3 }));
    for (const sd of [1, -1]) P.push(beam([sd * 2.6, y, -8.5], [sd * 1.6, y + 6, -7.5], 0.3, '#c8a020'));
    P.push(box(3.6, 0.3, 0.3, '#c8a020', { y: y + 6, z: -7.5 }), cyl(1.0, 1.0, 3, 10, '#2a6a5a', { rz: Math.PI / 2, y: y + 1.2, z: -5.4 }), box(0.5, 0.4, 0.4, '#fff4d8', { y: y + 2.9, z: 0.4, emit: 1 }));
    for (let k = 0; k < 5; k++) P.push(box(0.9, 0.5, 0.6, ['#2a5aa8', '#d8a020', '#b8302a'][k % 3], { x: (k % 2 ? 1 : -1) * 1.9, y: y + 0.25 + (k > 2 ? 0.5 : 0), z: -1.5 - (k % 3) * 0.7 }));
  } else {
    P.push(box(2.2, 1.9, 2.6, '#f2ece0', { y: y + 0.95, z: 1.2 }), box(2.3, 0.7, 0.08, '#0c2228', { y: y + 1.35, z: 2.52, emit: 0.3 }), box(2.5, 0.12, 2.9, '#8a8890', { y: y + 1.95, z: 1.2 }), cyl(0.05, 0.07, 3.6, 5, '#c8c8d0', { y: y + 3.7, z: 1.2 }), box(1.2, 0.5, 1.6, '#d8a020', { y: y + 0.25, z: -2.6 }));
  }
  return { geo: merge(P), top: y + (v ? 8.5 : 5.5), deckY: y };
}

// ---------------------------------------------------------------- cranes
// a rubber-tyred gantry over a block of stacks: the portal stands still (x along the span); the trolley, its cab, the
// spreader and a container run across the span (moving)
export function rtg(span = 25.4, hgt = 21) {
  const Y = '#d8a418', P = [], h = span / 2;
  for (const x of [-h, h]) { for (const z of [-5.2, 5.2]) P.push(box(0.9, hgt, 0.9, Y, { x, y: hgt / 2 + 1.2, z }), box(1.4, 1.5, 3.2, RUB, { x, y: 0.75, z })); P.push(box(0.8, 0.9, 10.4, Y, { x, y: 2.1, z: 0 }), box(0.7, 0.8, 11, Y, { x, y: hgt * 0.62, z: 0 }), beam([x, 2.4, -5.2], [x, hgt * 0.6, 5.2], 0.4, Y)); }
  for (const z of [-4.4, 4.4]) P.push(box(span + 2.6, 2.0, 1.3, Y, { y: hgt + 1.9, z }));
  P.push(box(1.2, 1.4, 10, Y, { x: -h - 0.6, y: hgt + 1.9 }), box(1.2, 1.4, 10, Y, { x: h + 0.6, y: hgt + 1.9 }), box(2.4, 2.6, 3.2, '#e8e4dc', { x: h + 1.4, y: 4.2, z: 0 }), box(0.3, 0.3, 0.3, '#ff9020', { x: h, y: hgt + 3.2, z: 4.4, emit: 1 }));
  for (const x of [-h * 0.5, 0, h * 0.5]) P.push(box(1.6, 0.25, 0.6, '#fff4d8', { x, y: hgt + 0.85, z: -4.4, emit: 1 }), box(1.6, 0.25, 0.6, '#fff4d8', { x, y: hgt + 0.85, z: 4.4, emit: 1 }));
  const T = [box(5.4, 1.6, 8.2, '#c8c4bc', { y: 0.2 }), box(2.2, 2.2, 2.4, '#e8e4dc', { x: 2.2, y: -1.9, z: 2.2 }), box(2.3, 1.0, 0.08, '#ffd89a', { x: 2.2, y: -1.8, z: 3.42, emit: 0.9 }), box(0.24, 9, 0.24, '#20202a', { x: -1, y: -5, z: -2.6 }), box(0.24, 9, 0.24, '#20202a', { x: -1, y: -5, z: 2.6 }), box(2.6, 0.5, 12.3, '#e8b020', { x: -1, y: -9.6 }), box(2.44, 2.6, 12.19, '#2f5a8a', { x: -1, y: -11.2 })];
  return { base: merge(P), moving: merge(T), pivot: [0, hgt + 2.4, 0], reach: [-h + 4.4, h - 5.2] };
}
// a dockside jib crane on a portal (the dry dock's): the portal and the tower stand; the house and the jib slew (moving)
export function jibCrane(hex = '#3a8a7a') {
  const P = [], D = '#1c2230';
  for (const x of [-4, 4]) for (const z of [-4, 4]) P.push(box(0.9, 9, 0.9, hex, { x, y: 4.5, z }), box(1.6, 1.2, 2.2, D, { x, y: 0.6, z }));
  P.push(box(9.6, 1.4, 9.6, hex, { y: 9.6 }), cyl(1.6, 2.0, 8, 10, hex, { y: 14.2 }));
  const T = [box(5.4, 4, 7.4, '#d8d4cc', { y: 2.4, z: -1.2 }), box(3.2, 1.2, 0.1, WIN, { y: 3.0, z: 2.56, emit: 0.9 }), box(4.6, 3, 3, D, { y: 1.9, z: -6 }), beam([0, 4.2, 2], [0, 25, 26], 1.1, hex), beam([0, 12, -3], [0, 25, 26], 0.3, D), beam([0, 4.4, -1.5], [0, 12, -3], 0.8, hex), box(0.26, 13, 0.26, D, { y: 18.4, z: 26 }), box(1.0, 1.0, 0.6, '#c8a020', { y: 11.6, z: 26 }), box(0.9, 0.3, 0.5, '#fff4d8', { y: 22.5, z: 22.4, emit: 1 })];
  return { base: merge(P), moving: merge(T), pivot: [0, 18.2, 0] };
}

// ---------------------------------------------------------------- the yard's machines (they drive: nose toward +z)
// a straddle carrier: a tall frame on eight wheels, the cab up top, a container slung under it
export function straddle() {
  const Y = '#e06a18', P = [];
  for (const x of [-2.1, 2.1]) { P.push(box(0.7, 1.0, 9.6, Y, { x, y: 1.9 }), box(0.6, 0.8, 9.2, Y, { x, y: 12.4 })); for (const z of [-3.6, -1.2, 1.2, 3.6]) P.push(cyl(0.8, 0.8, 0.6, 10, RUB, { rz: Math.PI / 2, x, y: 0.8, z })); for (const z of [-4.2, 4.2]) P.push(box(0.6, 10.6, 0.6, Y, { x, y: 7.2, z })); }
  for (const z of [-4.2, 0, 4.2]) P.push(box(4.8, 0.8, 0.7, Y, { y: 12.8, z }));
  P.push(box(2.0, 2.2, 2.2, '#e8e4dc', { x: 1.6, y: 14.3, z: 3.4 }), box(2.1, 1.0, 0.08, '#ffd89a', { x: 1.6, y: 14.4, z: 4.52, emit: 0.9 }), box(0.3, 0.3, 0.3, '#ff9020', { y: 13.5, z: -4.2, emit: 1 }), box(0.5, 0.3, 0.12, '#fff8e0', { x: -1.6, y: 2.6, z: 4.84, emit: 1 }), box(0.5, 0.3, 0.12, '#fff8e0', { x: 1.6, y: 2.6, z: 4.84, emit: 1 }), box(0.4, 0.25, 0.1, '#ff2a20', { x: -1.6, y: 2.6, z: -4.84, emit: 0.8 }), box(0.4, 0.25, 0.1, '#ff2a20', { x: 1.6, y: 2.6, z: -4.84, emit: 0.8 }));
  P.push(box(2.7, 0.4, 12.4, '#e8b020', { y: 6.6 }), box(2.44, 2.6, 12.19, '#8a3a44', { y: 5.1 }), box(0.2, 5.6, 0.2, '#20202a', { y: 9.6, z: -5 }), box(0.2, 5.6, 0.2, '#20202a', { y: 9.6, z: 5 }));
  return merge(P);
}
// a reach stacker: a heavy truck with a boom, a container held across its nose
export function reachStacker() {
  const Y = '#e8b020', P = [box(3.4, 1.6, 7.6, Y, { y: 1.7 }), box(3.6, 1.8, 2.2, '#2a2a30', { y: 1.9, z: -3.4 }), box(2.0, 2.0, 2.2, '#e8e4dc', { y: 3.6, z: -0.6 }), box(2.1, 0.9, 0.08, '#ffd89a', { y: 3.8, z: 0.52, emit: 0.8 })];
  for (const x of [-1.9, 1.9]) for (const z of [-2.6, 2.4]) P.push(cyl(1.0, 1.0, 0.9, 10, RUB, { rz: Math.PI / 2, x, y: 1.0, z }));
  P.push(beam([0, 3.4, -3.2], [0, 9.4, 5.6], 0.9, Y), box(0.5, 4.4, 0.5, '#20202a', { y: 7.3, z: 5.9 }), box(12.4, 0.5, 2.6, Y, { y: 5.3, z: 6.1 }), box(12.19, 2.6, 2.44, '#2f6a5f', { y: 3.75, z: 6.1 }));
  P.push(box(0.3, 0.3, 0.3, '#ff9020', { y: 4.8, z: -0.6, emit: 1 }), box(0.5, 0.3, 0.12, '#fff8e0', { x: -1.2, y: 2.0, z: 3.84, emit: 1 }), box(0.5, 0.3, 0.12, '#fff8e0', { x: 1.2, y: 2.0, z: 3.84, emit: 1 }));
  return merge(P);
}
// a terminal tractor and its trailer with a box on it (v 1: the trailer alone, parked; 2: a road lorry with a white box)
export function tractor(v = 0, hex = '#2f4f7a') {
  const P = [];
  if (v !== 1) P.push(box(2.5, 1.0, 3.2, v === 2 ? '#b8302a' : '#e8e4dc', { y: 1.2, z: 6.4 }), box(v === 2 ? 2.5 : 1.4, 1.7, 1.8, v === 2 ? '#b8302a' : '#e8e4dc', { x: v === 2 ? 0 : -0.5, y: 2.5, z: 6.9 }), box(v === 2 ? 2.3 : 1.3, 0.8, 0.08, '#ffd89a', { x: v === 2 ? 0 : -0.5, y: 2.8, z: 7.82, emit: 0.7 }), box(0.4, 0.25, 0.1, '#fff8e0', { x: -0.9, y: 1.1, z: 8.02, emit: 1 }), box(0.4, 0.25, 0.1, '#fff8e0', { x: 0.9, y: 1.1, z: 8.02, emit: 1 }));
  for (const x of [-1.15, 1.15]) for (const z of v === 1 ? [-4.6, -3.4] : [-4.6, -3.4, 5.9]) P.push(cyl(0.52, 0.52, 0.4, 10, RUB, { rz: Math.PI / 2, x, y: 0.52, z }));
  P.push(box(2.5, 0.3, 12.6, '#3a3a44', { y: 1.2, z: -0.4 }), box(2.44, v === 2 ? 2.7 : 2.6, 12.19, v === 2 ? '#e8e6e2' : hex, { y: 2.65, z: -0.4 }));
  if (v === 1) P.push(box(0.2, 1.0, 0.2, '#3a3a44', { x: -0.9, y: 0.55, z: 4.4 }), box(0.2, 1.0, 0.2, '#3a3a44', { x: 0.9, y: 0.55, z: 4.4 }));
  P.push(box(0.4, 0.22, 0.1, '#ff2a20', { x: -0.9, y: 1.2, z: -6.72, emit: 0.7 }), box(0.4, 0.22, 0.1, '#ff2a20', { x: 0.9, y: 1.2, z: -6.72, emit: 0.7 }));
  return merge(P);
}

// ---------------------------------------------------------------- the railway
// a wagon: v 0 a flat with two boxes, 1 a tank, 2 a hopper, 3 a covered van, 4 the shunter (cab lit, a headlamp)
export function wagon(v = 0, hex = '#2f4f7a') {
  const P = [box(2.7, 0.35, 13.6, '#26262c', { y: 1.15 })];
  for (const z of [-4.6, 4.6]) { P.push(box(2.3, 0.5, 2.6, '#18181c', { y: 0.75, z })); for (const dz of [-0.9, 0.9]) for (const x of [-0.75, 0.75]) P.push(cyl(0.46, 0.46, 0.14, 10, '#3a3a40', { rz: Math.PI / 2, x, y: 0.46, z: z + dz })); }
  if (v === 0) P.push(box(2.44, 2.6, 6.06, hex, { y: 2.63, z: -3.2 }), box(2.44, 2.6, 6.06, '#8a6a2a', { y: 2.63, z: 3.2 }));
  if (v === 1) P.push(cyl(1.45, 1.45, 12, 14, hex, { rx: Math.PI / 2, y: 2.85 }), cyl(0.5, 0.5, 0.7, 8, '#3a3a40', { y: 4.5 }), box(0.9, 0.08, 11, '#5a5a62', { y: 4.34 }));
  if (v === 2) { const g = new THREE.CylinderGeometry(1.9, 1.1, 2.6, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 4.4); P.push(part(g, hex, { y: 2.65 }), box(2.7, 0.3, 12.6, hex, { y: 4.0 })); }
  if (v === 3) P.push(box(2.7, 2.9, 13, hex, { y: 2.8 }), box(2.8, 0.2, 13.2, '#3a3a44', { y: 4.3 }), box(0.06, 2.4, 3, '#1c1c22', { x: 1.36, y: 2.7 }));
  if (v === 4) P.push(box(2.6, 1.8, 12.4, '#e8a418', { y: 2.2 }), box(2.7, 1.9, 3.6, '#e8a418', { y: 3.95, z: 1.2 }), box(2.72, 0.9, 3.0, '#ffd89a', { y: 4.1, z: 1.2, emit: 0.55 }), box(2.8, 0.16, 3.8, '#3a3a44', { y: 4.98, z: 1.2 }), box(0.5, 0.4, 0.1, '#fff8e0', { y: 2.7, z: 6.22, emit: 1 }), box(0.3, 0.3, 0.3, '#ff9020', { y: 5.2, z: 1.2, emit: 1 }), box(2.62, 0.4, 12.42, '#16161a', { y: 1.5 }));
  return merge(P);
}

// ---------------------------------------------------------------- sheds' and quays' furniture
// a shed's roof, one metre long (the world stretches it along z): two slopes over a span w, the ridge vent, eaves
export function shedRoof(w = 26, rise = 4.2) {
  const s = Math.hypot(w / 2, rise), a = Math.atan2(rise, w / 2), P = [];
  for (const sd of [1, -1]) { const g = new THREE.BoxGeometry(s + 0.8, 0.2, 1); g.rotateZ(sd * -a); P.push(part(g, '#2a2832', { x: sd * w / 4, y: rise / 2 })); }
  P.push(box(1.6, 0.9, 1, '#3a3844', { y: rise + 0.3 }));
  for (const sd of [1, -1]) { const g = new THREE.BoxGeometry(s * 0.34, 0.06, 0.36); g.rotateZ(sd * -a); P.push(part(g, '#8aa4c0', { x: sd * w / 4, y: rise / 2 + 0.14, emit: 0.1 })); } // a skylight, a faint light in it
  return merge(P);
}
// the gable under a roof's end: a triangle w wide
export function gable(w = 26, rise = 4.2, hex = '#3a3040') {
  return quads([[[-w / 2, 0, 0], [w / 2, 0, 0], [0, rise, 0], [0, rise, 0], hex], [[w / 2, 0, 0], [-w / 2, 0, 0], [0, rise, 0], [0, rise, 0], hex]]);
}
// a high floodlight mast: a ring of lamps round its head
export function floodMast(h = 30) {
  const P = [cyl(0.22, 0.5, h, 8, '#3a3a44', { y: h / 2 }), cyl(1.5, 1.5, 0.3, 10, '#2a2a32', { y: h })];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.push(box(0.7, 0.5, 0.3, '#fff6e0', { x: Math.sin(a) * 1.6, y: h - 0.45, z: Math.cos(a) * 1.6, ry: a, emit: 1 })); }
  return merge(P);
}
// a big rubber fender hung on the quay's face (the quay at z = 0, the water toward +z)
export function fender() { return merge([cyl(0.75, 0.75, 2.6, 10, RUB, { y: -1.5, z: 0.75 }), box(0.18, 1.2, 0.18, '#3a3a40', { x: -0.6, y: -0.1, z: 0.4 }), box(0.18, 1.2, 0.18, '#3a3a40', { x: 0.6, y: -0.1, z: 0.4 })]); }
// a ladder down the quay's face and its hoops at the top
export function ladder() { const P = [box(0.07, 3.2, 0.07, '#c8a020', { x: -0.25, y: -1.3, z: 0.12 }), box(0.07, 3.2, 0.07, '#c8a020', { x: 0.25, y: -1.3, z: 0.12 })]; for (let y = -2.6; y < 0.2; y += 0.4) P.push(box(0.5, 0.05, 0.05, '#c8a020', { y, z: 0.12 })); return merge(P); }
// a timber pile and the head of the one behind it
export function pile(h = 6) { return merge([cyl(0.2, 0.24, h, 7, '#2e241c', { y: -h / 2 + 0.5 }), cyl(0.22, 0.22, 0.14, 7, '#4a3a2c', { y: 0.55 })]); }
// the pier's lamp: a cast post, a warm globe
export function pierLamp() { return merge([cyl(0.07, 0.12, 4.4, 6, '#1c2a28', { y: 2.2 }), cyl(0.18, 0.1, 0.3, 6, '#1c2a28', { y: 0.15 }), box(0.9, 0.06, 0.06, '#1c2a28', { y: 4.3 }), part(new THREE.SphereGeometry(0.26, 8, 6), '#ffe0a8', { x: -0.45, y: 4.1, emit: 1 }), part(new THREE.SphereGeometry(0.26, 8, 6), '#ffe0a8', { x: 0.45, y: 4.1, emit: 1 })]); }
// a rail along the pier's edge: a post and its top rail, one bay 2.5 m long (along x)
export function railBay() { return merge([box(0.1, 1.05, 0.1, '#2e241c', { y: 0.52 }), box(2.5, 0.12, 0.09, '#3a2e22', { x: 1.25, y: 1.02 }), box(2.5, 0.08, 0.06, '#3a2e22', { x: 1.25, y: 0.55 })]); }
// a windsock's pole (the sock is cloth: the world waves it)
export function sockPole() { return merge([cyl(0.05, 0.08, 7.5, 6, '#e8e8ec', { y: 3.75 }), cyl(0.3, 0.3, 0.06, 8, '#c8202a', { rz: Math.PI / 2, y: 7.3 })]); }
// a lit buoy (the instance colour paints it)
export function buoy() { return merge([cyl(0.9, 1.1, 1.2, 10, '#e8e8ec', { y: 0.2 }), box(0.14, 2.6, 0.14, '#e8e8ec', { x: 0.5, y: 1.9 }), box(0.14, 2.6, 0.14, '#e8e8ec', { x: -0.5, y: 1.9 }), box(1.1, 0.14, 0.14, '#e8e8ec', { y: 3.1 }), box(0.3, 0.35, 0.3, '#ffffff', { y: 3.4, emit: 1 })]); }
// a concrete tetrapod on the breakwater
export function tetrapod() { const P = []; for (const [x, y, z] of [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]]) { const g = new THREE.CylinderGeometry(0.34, 0.5, 1.5, 6); g.translate(0, 0.75, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize())); P.push(part(g, '#6a6878', { y: 0.7 })); } return merge(P); }
// a lighthouse: a tapered tower in bands, the gallery, the lantern lit
export function lighthouse(h = 30) {
  const P = [cyl(4.6, 5.2, 2.4, 14, '#5a5866', { y: 1.2 })], n = 5;
  for (let k = 0; k < n; k++) { const r0 = 3.6 - k * 0.36, r1 = r0 - 0.36, hh = (h - 2.4) / n; P.push(cyl(r1, r0, hh, 14, k % 2 ? '#c02a3a' : '#ece8e4', { y: 2.4 + hh * (k + 0.5) })); }
  P.push(cyl(3.0, 2.6, 0.4, 14, '#2a2a32', { y: h + 0.2 }), cyl(1.6, 1.6, 2.8, 10, '#fff2c8', { y: h + 1.8, emit: 1 }), part(new THREE.ConeGeometry(2.1, 1.8, 10), '#2a2a32', { y: h + 4.1 }), cyl(0.06, 0.06, 2, 4, '#c8c8d0', { y: h + 6 }));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.push(box(0.1, 1.0, 0.1, '#2a2a32', { x: Math.sin(a) * 2.9, y: h + 0.9, z: Math.cos(a) * 2.9 })); }
  P.push(box(1.0, 2.0, 0.2, '#3a2a22', { y: 3.4, z: 3.55 }), box(0.6, 0.9, 0.2, WIN, { y: h * 0.45, z: 2.75, emit: 0.8 }), box(0.6, 0.9, 0.2, WIN, { y: h * 0.72, z: 2.1, emit: 0.8 }));
  return merge(P);
}

// ---------------------------------------------------------------- the fish market
// a stall: a counter of ice with the catch on it, crates under, a striped awning on posts, bulbs along its edge
export function fishStall(v = 0) {
  const [A, B2] = [['#c8303a', '#ece6e0'], ['#2a6a9a', '#ece6e0'], ['#d8a020', '#3a3a44'], ['#2a8a6a', '#ece6e0']][v % 4], P = [];
  P.push(box(3.4, 0.9, 1.3, '#3a4650', { y: 0.45 }), box(3.3, 0.16, 1.2, '#dfeefc', { y: 0.98, emit: 0.12 }));
  for (let k = 0; k < 7; k++) P.push(box(0.36, 0.1, 0.8, ['#8aa0b0', '#c06a5a', '#a8b4c0', '#d08a4a'][(k + v) % 4], { x: -1.35 + k * 0.45, y: 1.09, z: (k % 2) * 0.1 - 0.05, ry: 0.3 }));
  for (const x of [-1.9, 1.9]) for (const z of [-1.2, 1.3]) P.push(box(0.08, 2.7, 0.08, '#22222c', { x, y: 1.35, z }));
  for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(0.667, 0.06, 2.9); g.rotateX(0.16); P.push(part(g, k % 2 ? A : B2, { x: -1.667 + k * 0.667, y: 2.75, z: 0.05 })); }
  P.push(box(4.0, 0.3, 0.05, A, { y: 2.42, z: 1.5 }));
  for (let k = 0; k < 5; k++) P.push(part(new THREE.SphereGeometry(0.09, 6, 4), '#fff0c0', { x: -1.6 + k * 0.8, y: 2.2, z: 1.46, emit: 1 }));
  for (let k = 0; k < 4; k++) P.push(box(0.8, 0.3, 0.55, ['#2a5aa8', '#d8a020', '#2a8a5a', '#b8302a'][(k + v) % 4], { x: -2.3 + (k % 2) * 0.05, y: 0.15 + k * 0.3, z: -0.2 }));
  P.push(box(0.5, 0.5, 0.4, '#b8c0c8', { x: 1.1, y: 1.3, z: -0.3 }));
  return merge(P);
}
// fish crates stacked on a pallet (n high), and a pile of nets and floats
export function crates(n = 4) { const P = [box(1.2, 0.14, 1.0, '#8a6a44', { y: 0.07 })], C = ['#2a5aa8', '#d8a020', '#2a8a5a', '#b8302a', '#e8e6e0']; for (let k = 0; k < n; k++) for (const x of [-0.3, 0.3]) P.push(box(0.56, 0.3, 0.9, C[(k * 2 + (x > 0 ? 1 : 0)) % 5], { x, y: 0.29 + k * 0.31 })); return merge(P); }
export function nets() { const P = [part(new THREE.SphereGeometry(1, 8, 5).scale(1.5, 0.6, 1.1), '#2a5a52', { y: 0.45 }), part(new THREE.SphereGeometry(1, 7, 5).scale(0.9, 0.5, 0.8), '#3a6a4a', { x: 0.7, y: 0.75, z: 0.3 })]; for (let k = 0; k < 6; k++) P.push(part(new THREE.SphereGeometry(0.16, 6, 4), k % 2 ? '#e06a18' : '#e8e0d0', { x: -1.1 + k * 0.42, y: 0.95 - Math.abs(k - 2.5) * 0.12, z: 0.5 - (k % 3) * 0.4 })); return merge(P); }
// crab pots, stacked
export function pots() { const P = []; for (let k = 0; k < 7; k++) { const row = k < 4 ? 0 : 1; P.push(cyl(0.42, 0.42, 0.36, 8, '#2e3a36', { x: (row ? k - 5 : k - 1.5) * 0.9, y: 0.2 + row * 0.38 }), cyl(0.44, 0.44, 0.05, 8, '#d8a020', { x: (row ? k - 5 : k - 1.5) * 0.9, y: 0.38 + row * 0.38 })); } return merge(P); }
// the market hall, one bay 6 m long (the world stretches it along z): columns, a pitched roof with a lit lantern along
// its ridge, lamps hung under it, open sides
export function hallBay(w = 18) {
  const P = [], rise = 3.4, s = Math.hypot(w / 2, rise), a = Math.atan2(rise, w / 2);
  for (const x of [-w / 2, w / 2]) P.push(box(0.4, 6, 0.4, '#2a4a48', { x, y: 3, z: 0 }));
  for (const sd of [1, -1]) { const g = new THREE.BoxGeometry(s + 1.4, 0.18, 6); g.rotateZ(sd * -a); P.push(part(g, '#2a3a44', { x: sd * (w / 4 + 0.3), y: 6 + rise / 2 })); }
  P.push(box(w, 0.3, 0.3, '#2a4a48', { y: 6, z: 0 }), box(2.4, 1.2, 6, '#ffe6b0', { y: 6 + rise + 0.5, emit: 0.55 }), box(3.0, 0.14, 6.2, '#2a3a44', { y: 6 + rise + 1.2 }));
  for (const x of [-w / 4, w / 4]) P.push(box(0.05, 1.3, 0.05, '#18181c', { x, y: 5.6, z: 3 }), part(new THREE.ConeGeometry(0.4, 0.3, 8), '#2a2a32', { x, y: 4.95, z: 3 }), part(new THREE.SphereGeometry(0.16, 6, 4), '#fff0c0', { x, y: 4.78, z: 3, emit: 1 }));
  return merge(P);
}

// ---------------------------------------------------------------- the salt works, the far industry
// a heap of salt (white, faceted), a silo, a covered conveyor one metre long rising `rise` per metre (stretched along z)
export function saltHeap(r = 16, h = 11) { const g = new THREE.ConeGeometry(r, h, 9, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.12 * Math.sin(p.getX(i) * 1.7 + p.getZ(i) * 2.3); p.setXYZ(i, p.getX(i) * k, y > h * 0.4 ? y * 0.92 : y, p.getZ(i) * k); } g.computeVertexNormals(); return merge([part(g, '#e4e6f0', { y: h / 2 })]); }
export function silo(r = 5, h = 22) { const P = [cyl(r, r, h, 14, '#b8bcc8', { y: h / 2 + 2 }), part(new THREE.ConeGeometry(r + 0.2, 3, 14), '#8a8e9a', { y: h + 3.5 }), part(new THREE.ConeGeometry(r, 3.4, 14), '#8a8e9a', { y: 0.9, rx: Math.PI })]; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; P.push(box(0.4, 3, 0.4, '#3a3a44', { x: Math.sin(a) * r * 0.86, y: 1.5, z: Math.cos(a) * r * 0.86 })); } for (let y = 6; y < h; y += 5.5) P.push(cyl(r + 0.06, r + 0.06, 0.25, 14, '#7a7e8a', { y })); return merge(P); }
export function conveyor() { return merge([box(2.2, 1.6, 1, '#5a6a78', { y: 0 }), box(2.5, 0.2, 1, '#3a4450', { y: 0.9 }), box(0.3, 0.3, 1, '#2a2a32', { x: -1.2, y: -0.9 }), box(0.3, 0.3, 1, '#2a2a32', { x: 1.2, y: -0.9 })]); }
export function trestle(h = 10) { return merge([box(0.5, h, 0.5, '#3a4450', { x: -1.6, y: h / 2 }), box(0.5, h, 0.5, '#3a4450', { x: 1.6, y: h / 2 }), box(3.7, 0.5, 0.5, '#3a4450', { y: h - 0.25 }), beam([-1.6, 0.5, 0], [1.6, h * 0.8, 0], 0.3, '#3a4450')]); }
// an oil tank with its stair and rail; a chimney in bands with a platform; a sphere tank on legs
export function tank(r = 12, h = 14, hex = '#8a8c9a') { const P = [cyl(r, r, h, 20, hex, { y: h / 2 }), part(new THREE.ConeGeometry(r, 1.6, 20), '#6a6c7a', { y: h + 0.8 }), cyl(r + 0.1, r + 0.1, 0.5, 20, '#5a5c6a', { y: h - 0.3 })]; for (let k = 0; k < 9; k++) { const a = k * 0.22; P.push(box(1.2, 0.34, 2.4, '#3a3a44', { x: Math.sin(a) * (r + 0.6), y: 1 + k * (h - 1.5) / 9, z: Math.cos(a) * (r + 0.6), ry: a })); } return merge(P); }
export function chimney(h = 60) { const P = [], n = 6; for (let k = 0; k < n; k++) { const r0 = 3.2 - k * 0.3; P.push(cyl(r0 - 0.3, r0, h / n, 10, k >= n - 2 ? (k % 2 ? '#c02a3a' : '#ece8e4') : '#6a6672', { y: h / n * (k + 0.5) })); } P.push(cyl(2.4, 2.4, 0.3, 10, '#2a2a32', { y: h * 0.82 })); return merge(P); }
export function sphereTank(r = 8) { const P = [part(new THREE.SphereGeometry(r, 14, 10), '#c8ccd8', { y: r + 3 })]; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; P.push(cyl(0.3, 0.3, r + 3, 6, '#5a5c6a', { x: Math.sin(a) * r * 0.82, y: (r + 3) / 2, z: Math.cos(a) * r * 0.82 })); } return merge(P); }
// the dry dock's gate: a steel caisson across the mouth, w wide, h deep (its top at y = 0)
export function caisson(w = 40, h = 10) { const P = [box(w, h, 3.2, '#3a2a2c', { y: -h / 2 }), box(w + 0.4, 0.3, 4.2, '#5a5a62', { y: 0.1 })]; for (let x = -w / 2 + 2; x < w / 2; x += 4) P.push(box(0.3, h, 3.4, '#4a3234', { x, y: -h / 2 })); for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 3) P.push(box(0.08, 1.0, 0.08, '#c8a020', { x, y: 0.7, z: 1.9 }), box(0.08, 1.0, 0.08, '#c8a020', { x, y: 0.7, z: -1.9 })); P.push(box(w, 0.08, 0.08, '#c8a020', { y: 1.2, z: 1.9 }), box(w, 0.08, 0.08, '#c8a020', { y: 1.2, z: -1.9 })); return merge(P); }
// a gull, wings out (the world flaps and flies it): 1.3 m across
export function gull() { return quads([[[0, 0, 0.22], [-0.65, 0.04, 0.02], [-0.6, 0.04, -0.14], [0, 0, -0.2], '#e8e8ee'], [[0, 0, -0.2], [-0.6, 0.04, -0.14], [-0.65, 0.04, 0.02], [0, 0, 0.22], '#c8c8d2'], [[0, 0, 0.22], [0, 0, -0.2], [0.6, 0.04, -0.14], [0.65, 0.04, 0.02], '#e8e8ee'], [[0, 0, -0.2], [0, 0, 0.22], [0.65, 0.04, 0.02], [0.6, 0.04, -0.14], '#c8c8d2']]); }
// a covered conveyor's run from the origin, rising `rise` over `len` metres along z (the belt's hood, its walkway)
export function run(len, rise) { return merge([beam([0, 0, 0], [0, rise, len], 1.7, '#5a6a78', 0, 2.3), beam([1.5, -0.6, 0], [1.5, rise - 0.6, len], 0.24, '#2a2a32', 0, 0.9), beam([0, 0.95, 0], [0, rise + 0.95, len], 0.14, '#3a4450', 0, 2.6)]); }
