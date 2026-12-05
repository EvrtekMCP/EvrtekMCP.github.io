// DEGEN DRIFT: the starway, built (12-02, ruling 61, the scenery uplift; starwayplan.js plans it, starwayart.js paints
// it, starwaykit.js models its pieces). Medium tier and up under World detail Full; LOW and Classic are 12-01's.
//   the deck     the road's underside as a real box girder: concrete wings, steel webs and flange, a maintenance catwalk
//                along the keel with its lamps every 12 m, maintenance gantries, and the lift nacelles that hold it up
//                (every ~110 m, never over another level of the road), each throwing its light down into the cloud
//   the storm    the deck of cloud in two layers, far cumulonimbus with anvils, cumulus turrets rising out of the deck,
//                on THUNDERHEAD the cell the road winds round, its anvil overhead and the rain under it; lightning
//   the sky      the galaxy, the aurora, the planet and moons, meteors and the dawn on LAST EXIT
//   what stands  lattice masts rising out of the storm (red and white, guyed, their lights turning over slowly), beacon
//                buoys, each course's landmarks, far skyways overhead with the pods on their rails
// Nothing stands on the road: every free-standing thing asks ctx.clear and is recorded in ctx.placed (hangs: it floats
// by design). What hangs under the deck is not recorded (it is part of the road) and is kept clear of every other level.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { colorGeom } from '../world.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as ART from './starwayart.js?v=1.2.8';
import * as KIT from './starwaykit.js?v=1.2.8';
import { air } from './starwayplan.js?v=1.2.8';
import { RAYS } from '../post.js?v=1.2.8';

const C = (h) => new THREE.Color(h);
const CYAN = C('#4af4ff'), PINK = C('#ff4ab0'), MINT = C('#5affc8'), GOLD = C('#ffd36a'), RED = C('#ff2a2a');
const idx = (T, s) => Math.floor(T.wrapS(s) / T.step) % T.n;

// ---------------------------------------------------------------- stamping pieces into one lit mesh (harbourdocks.js's way)
class Stamp {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.ny = []; this.A = [0, 0, 0]; }
  add(geo, x, y, z, ry = 0, s = 1, { aoH = 2, k = 1, glow = null, glowK = 0 } = {}) {
    const ctx = this.ctx, p = geo.attributes.position, nm = geo.attributes.normal, c = geo.attributes.color.array, e = geo.attributes.emit, cs = Math.cos(ry), sn = Math.sin(ry), A = this.A;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s, ly = p.getY(i) * s, lz = p.getZ(i) * s, nx = nm.getX(i), ny = nm.getY(i), nz = nm.getZ(i), wnx = nx * cs + nz * sn, wnz = -nx * sn + nz * cs;
      this.pos.push(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs); this.ny.push(ny);
      ctx.ambientN(wnx, ny, wnz, A);
      const ao = 0.55 + 0.45 * Math.min(1, Math.max(0, (ly + aoH * 0.5) / aoH)), em = e ? e.getX(i) : 0, gl = glow ? Math.max(0, -ny) * glowK : 0;
      for (let q = 0; q < 3; q++) this.col.push(c[i * 3 + q] * (k * ((A[q] * 1.25 + 0.05) * ao + (glow ? glow[q] * gl : 0)) * (1 - em) + em * 1.8));
    }
  }
  mesh(name, mat) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aNy', new THREE.Float32BufferAttribute(this.ny, 1));
    const m = new THREE.Mesh(g, mat); m.name = name; this.ctx.root.add(m); this.pos = this.col = this.ny = null; return m;
  }
}

// is another level of the road near (x, z) between heights y0 and y1 (r: the thing's reach across)?
function otherLevel(ctx, i, x, z, y0, y1, r) {
  const T = ctx.track, n = T.n;
  for (let j = 0; j < n; j += 3) {
    if (Math.abs(T.ds(i * T.step, j * T.step)) < 70) continue;
    const yj = T.y[j]; if (yj + 2 < y0 || yj - 6 > y1) continue;
    if (Math.hypot(T.x[j] - x, T.z[j] - z) < r + T.half[j] + 1.6) return true;
  }
  return false;
}

// ---------------------------------------------------------------- the plan made concrete (once per world)
export function layout(ctx) {
  if (ctx.swLay) return ctx.swLay;
  const S = air(ctx), T = ctx.track, n = T.n, P = S.P, R = D.rng(D.idSeed(ctx.course.id) ^ 0x51a7c0de), out = { nac: [], gan: [], marks: [], R };
  // the lift nacelles: every ~110 m, not where another level runs under it, not by a camera's posts
  for (let s = 36; s < T.length - 30;) {
    const i = idx(T, s), p = T.point(s, 0), cam = T.cameras.some((c) => Math.abs(T.ds(c.s, s)) < 14);
    if (!cam && !otherLevel(ctx, i, p[0], p[2], p[1] - 14, p[1] - 2, 5)) { out.nac.push({ s, i, x: p[0], y: p[1] - 3.25, z: p[2], psi: T.psi[i] }); s += 104 + R() * 14; } else s += 9;
  }
  for (let s = 260; s < T.length - 60;) { const i = idx(T, s), p = T.point(s, 0); if (!otherLevel(ctx, i, p[0], p[2], p[1] - 9, p[1] + 1, 8) && !out.nac.some((q) => Math.abs(T.ds(q.s, s)) < 14)) { out.gan.push({ s, i, x: p[0], y: p[1], z: p[2], psi: T.psi[i] }); s += 380 + R() * 160; } else s += 13; }
  // the course's landmarks: where each one stands (a free place near what the plan asks)
  const B = ctx.bbox;
  for (const m of P.marks) {
    const [kind, s0, hand, off] = m;
    if (kind === 'skyport' || kind === 'station' || kind === 'harvester') {
      const rad = { skyport: 46, station: 30, harvester: 9 }[kind];
      for (let t = 0; t < 40; t++) {
        const s = s0 + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 9, i = idx(T, s), hd = hand || 1, lat = hd * (T.half[i] + 0.6 + off + rad), p = T.point(s, lat);
        if (ctx.clear(p[0], p[2], rad, 4) && !otherLevel(ctx, i, p[0], p[2], p[1] - 40, p[1] + 40, rad)) { out.marks.push({ kind, s, i, x: p[0], y: T.y[i] - (kind === 'harvester' ? 6 : 3), z: p[2], ry: T.psi[i] + (kind === 'skyport' ? Math.PI / 2 * hd : 0), r: rad }); break; }
      }
    } else if (kind === 'gate') {
      const i = idx(T, s0), p = T.point(s0, 0);
      out.marks.push({ kind, s: s0, i, x: p[0], y: p[1] + 5, z: p[2], ry: T.psi[i], r: 30 });
    } else if (kind === 'gravity') {
      // in the angle of the X: where the two dead straights cross, along the bisector, clear of both
      let best = null;
      for (let a = 0; a < n; a += 4) for (let b = a + 300; b < n; b += 4) { const d = Math.hypot(T.x[a] - T.x[b], T.z[a] - T.z[b]); if (d < 6 && Math.abs(T.y[a] - T.y[b]) > 12 && (!best || d < best.d)) best = { a, b, d }; }
      if (best) {
        const cx = (T.x[best.a] + T.x[best.b]) / 2, cz = (T.z[best.a] + T.z[best.b]) / 2, bx = T.tx[best.a] - T.tx[best.b], bz = T.tz[best.a] - T.tz[best.b], bl = Math.hypot(bx, bz) || 1, b2x = T.tx[best.a] + T.tx[best.b], b2z = T.tz[best.a] + T.tz[best.b], b2l = Math.hypot(b2x, b2z) || 1;
        for (const [ux, uz] of [[b2x / b2l, b2z / b2l], [-b2x / b2l, -b2z / b2l], [bx / bl, bz / bl], [-bx / bl, -bz / bl]]) { let placed = false; for (let d = 40; d < 90; d += 4) { const x = cx + ux * d, z = cz + uz * d; if (ctx.clear(x, z, 19, 3)) { out.marks.push({ kind, x, y: Math.min(T.y[best.a], T.y[best.b]), z, ry: 0, r: 19, top: Math.max(T.y[best.a], T.y[best.b]) }); placed = true; break; } } if (placed) break; }
      }
    } else if (kind === 'derelict' || kind === 'works') {
      for (let t = 0; t < 60; t++) { const a = R() * 6.283, d = (kind === 'derelict' ? 300 : 560) + R() * 160, x = B.cx + Math.sin(a) * d, z = B.cz + Math.cos(a) * d; if (ctx.edge(x, z) > (kind === 'derelict' ? 110 : 150)) { out.marks.push({ kind, x, y: B.minY + (kind === 'derelict' ? -18 : 30), z, ry: a + Math.PI / 2, r: 80 }); break; } }
    } else if (kind === 'mast') {
      for (let k = 0, t = 0; k < m[4] && t < 80; t++) { const a = R() * 6.283, d = 420 + R() * 520, x = B.cx + Math.sin(a) * d, z = B.cz + Math.cos(a) * d, H = 190 + R() * 150; if (ctx.edge(x, z) > H * 0.6 + 60 && !out.marks.some((q) => q.kind === 'mast' && Math.hypot(q.x - x, q.z - z) < 300)) { out.marks.push({ kind, x, y: S.top - 40, z, H, ry: R() * 6.28, r: 2 }); k++; } }
    } else if (kind === 'buoys') {
      for (let k = 0, t = 0; k < Math.round(m[1] * (S.med ? 0.6 : 1)) && t < 600; t++) { const s = R() * T.length, i = idx(T, s), sd = R() < 0.5 ? 1 : -1, off2 = T.half[i] + 16 + R() * 70, p = T.point(s, sd * off2), y = p[1] - 12 + R() * 24; if (ctx.edge(p[0], p[2]) < 12 || otherLevel(ctx, i, p[0], p[2], y - 10, y + 10, 6) || out.marks.some((q) => q.kind === 'buoy' && Math.hypot(q.x - p[0], q.z - p[2]) < 40)) continue; out.marks.push({ kind: 'buoy', x: p[0], y, z: p[2], ry: R() * 6.28, r: 3.2, c: k % 3 }); k++; }
    }
  }
  return (ctx.swLay = out);
}

// the gate's light on the road as you pass under it (the only lamps this pass adds to the road's bake)
export function lampsFull(ctx) {
  const L = layout(ctx);
  for (const m of L.marks) if (m.kind === 'gate') { const T = ctx.track; for (const ds of [-3, 3]) { const p = T.point(m.s + ds, 0); ctx.lamps.push({ x: p[0], y: p[1] + 14, z: p[2], r: 1, g: 0.78, b: 0.52, i: 0.7, range: 22 }); } }
}

// ---------------------------------------------------------------- the deck's underside
function deckUnderside(ctx, S, L) {
  const T = ctx.track, n = T.n, step = S.hi ? 2 : 3, pos = [], nor = [], au = [], ap = [], al = [], ix = [], q = [0, 0, 0], A = [0, 0, 0], Lm = [0, 0, 0];
  const keel = ctx.course.id === 'thunderhead' ? C('#c8d8ff') : C('#ffd2a0'), glowC = MINT;
  // the neon strips along the chines wash the hull under them in their colour (12-02 round 2): [top edge, bottom edge] by part
  const NE = [[0.35, 0.5], [0.45, 0.1], [0.12, 0]], nK = S.P.neon ?? 0.6;
  const nacAt = (x, y, z, out) => { out[0] = out[1] = out[2] = 0; for (const N of L.nac) { const d2 = (N.x - x) ** 2 + (N.y - 4.6 - y) ** 2 + (N.z - z) ** 2; if (d2 < 400) { const k = (1 - d2 / 400) ** 2 * 0.9; out[0] += glowC.r * k; out[1] += glowC.g * k; out[2] += glowC.b * k; } } return out; };
  const strip = (lat0, dy0, lat1, dy1, part, flip) => {
    const l0 = typeof lat0 === 'function' ? lat0(4) : lat0, l1 = typeof lat1 === 'function' ? lat1(4) : lat1, dl = l1 - l0, dd = dy1 - dy0, len = Math.hypot(dl, dd), sg = flip ? -1 : 1, nl = -sg * dd / len, nyy = sg * dl / len, base = pos.length / 3; // (the outward normal across, taken at a half-width of 4 m; the mirrored side turns it over)
    let rows = 0;
    for (let v = 0; v <= n; v += step) {
      const i = v % n, s = v * T.step, lx = T.tz[i], lz = -T.tx[i], h = T.half[i];
      for (const [la, dy, u, e] of [[lat0, dy0, 0, 0], [lat1, dy1, len, 1]]) {
        const lat = typeof la === 'function' ? la(h) : la, yy = typeof dy === 'function' ? dy(h) : dy;
        T.point(s, lat, q); const x = q[0], y = q[1] + yy, z = q[2], wx = lx * nl, wz = lz * nl;
        pos.push(x, y, z); nor.push(wx, nyy, wz); au.push(s, u); ap.push(part);
        ctx.light(x, y, z, wx, nyy, wz, A); nacAt(x, y, z, Lm); const nk = (NE[part] ? NE[part][e] : 0) * nK, nc = flip ? PINK : CYAN; al.push(A[0] + Lm[0] + nc.r * nk, A[1] + Lm[1] + nc.g * nk, A[2] + Lm[2] + nc.b * nk);
      }
      rows++;
    }
    for (let r = 0; r < rows - 1; r++) { const a = base + r * 2, b = a + 2; if (flip) ix.push(a, a + 1, b, a + 1, b + 1, b); else ix.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  const P0 = [ // [lat0(h), dy0, lat1(h), dy1, part]: the left side; the right is its mirror
    [(h) => h + 1.22, 0.02, (h) => h + 1.3, -0.75, 0],
    [(h) => h + 1.3, -0.75, (h) => h * 0.6, -1.2, 1],
    [(h) => h * 0.6, -1.2, (h) => h * 0.36, -3.2, 2],
  ];
  for (const [a0, d0, a1, d1, pt] of P0) { strip(a0, d0, a1, d1, pt, false); strip((h) => -a0(h), d0, (h) => -a1(h), d1, pt, true); }
  strip((h) => h * 0.36, -3.2, (h) => -h * 0.36, -3.2, 3, false); // the flange, looking down
  strip(0.62, -4.35, -0.62, -4.35, 4, false); strip(-0.62, -4.25, 0.62, -4.25, 4, false); // the catwalk's grating, under and over
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 2)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(ap, 1)); g.setAttribute('aL', new THREE.Float32BufferAttribute(al, 3)); g.setIndex(ix);
  const mesh = new THREE.Mesh(g, ART.hullMaterial(ctx, S, { keel })); mesh.name = 'hull'; mesh.frustumCulled = false; ctx.root.add(mesh);
  // the line of light down each chine (12-01's), and the catwalk's lamps every 12 m
  {
    const lines = [], lcol = [], lidx = [], p = [0, 0, 0];
    for (let v = 0; v <= n; v += 2) { const i = v % n, h = T.half[i], rib = (v / 2) % 6 === 0 ? 0.55 : 1; for (const sd of [1, -1]) { T.point(i * T.step, sd * (h + 1.34), p); const c = sd > 0 ? CYAN : PINK, k = rib < 1 ? 2.4 : 1.1; lines.push(p[0], p[1] - 0.82, p[2], p[0], p[1] - 0.66, p[2]); lcol.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k); } }
    const rows = lines.length / 12; for (let v = 0; v < rows - 1; v++) for (const s of [0, 2]) { const a = v * 4 + s, b = a + 4; lidx.push(a, b, a + 1, a + 1, b, b + 1); }
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); gl.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3)); gl.setIndex(lidx);
    ctx.root.add(Object.assign(new THREE.Mesh(gl, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), { name: 'neon-keel' }));
    for (let s = 6; s < T.length; s += 12) { T.point(s, 0, p); ctx.glow(p[0], p[1] - 4.05, p[2], keel, 1.3); }
  }
  // the catwalk's rails and hangers: wires never thinner than a pixel (detail.js cables)
  {
    const sp = [], p = [0, 0, 0], r = [0, 0, 0], stp = S.hi ? 6 : 9;
    for (let s = 0; s < T.length; s += stp) for (const sd of [1, -1]) { T.point(s, sd * 0.6, p); T.point(s + stp, sd * 0.6, r); sp.push([p[0], p[1] - 3.35, p[2], r[0], r[1] - 3.35, r[2], 0]); if (S.hi) sp.push([p[0], p[1] - 3.2, p[2], p[0], p[1] - 4.3, p[2], 0]); }
    D.cables(ctx, sp, { name: 'sw-catwalk', width: 0.06, color: '#16161e', seg: 1 });
  }
  // the nacelles and the gantries (one lit mesh with the deck's kit)
  const st = new Stamp(ctx), nac = KIT.nacelle('#5affc8'), gl3 = [glowC.r, glowC.g, glowC.b];
  for (const N of L.nac) { st.add(nac, N.x, N.y, N.z, N.psi, 1, { aoH: 6, glow: gl3, glowK: 0.35 }); ctx.glow(N.x, N.y - 4.95, N.z, glowC, 3.2); }
  for (const G of L.gan) { const gg = KIT.gantry(ctx.track.half[G.i]); st.add(gg, G.x, G.y, G.z, G.psi, 1, { aoH: 4 }); }
  st.mesh('sw-under', ART.kitMaterial(ctx));
}

// ---------------------------------------------------------------- the rings (12-01's, unchanged)
function rings(ctx) {
  const { track } = ctx, n = track.n, p = [0, 0, 0];
  const crowded = (i, reach, high) => { for (let j = 0; j < n; j += 3) { if (Math.abs(track.ds(i * track.step, j * track.step)) < 60) continue; if (Math.abs(track.y[j] - track.y[i]) < high && Math.hypot(track.x[j] - track.x[i], track.z[j] - track.z[i]) < reach + track.half[j]) return true; } return false; };
  const items = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), one = new THREE.Vector3();
  const gates = (layout(ctx).marks || []).filter((m) => m.kind === 'gate');
  for (let s = 44; s < track.length - 20;) {
    const i = Math.floor(s / track.step) % n, rad = track.half[i] + 5.2;
    const cam = track.cameras.some((c) => Math.abs(track.ds(c.s, s)) < 9) || gates.some((g) => Math.abs(track.ds(g.s, s)) < 16);
    if (!cam && Math.abs(track.ds(0, s)) > 14 && !crowded(i, rad + 2.5, 16)) { dir.set(track.tx[i], track.grade[i], track.tz[i]).normalize(); q.setFromUnitVectors(up, dir); const z = !!track.zoneAt(s); items.push([s, i, rad, q.clone(), z ? MINT : s % 3 < 1 ? CYAN : PINK]); s += z ? 96 : 46; } else s += 12;
  }
  if (!items.length) return;
  const g = new THREE.TorusGeometry(1, 0.03, 6, 46), g2 = new THREE.TorusGeometry(1.06, 0.075, 5, 40, Math.PI * 1.5);
  const a = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), items.length), b = new THREE.InstancedMesh(colorGeom(g2, new THREE.Color(0.12, 0.12, 0.2), 1), new THREE.MeshBasicMaterial({ vertexColors: true }), items.length);
  items.forEach(([s, i, rad, qq, c], k) => { track.point(s, track.laneOff[i], p); m4.compose(new THREE.Vector3(p[0], p[1] + 1.4, p[2]), qq, one.set(rad, rad, rad)); a.setMatrixAt(k, m4); b.setMatrixAt(k, m4); a.setColorAt(k, new THREE.Color(c.r * 2.3, c.g * 2.3, c.b * 2.3)); for (let w = 0; w < 6; w++) { const an = w * 1.047 + 0.3; const lx = track.tz[i], lz = -track.tx[i]; ctx.glow(p[0] + lx * Math.cos(an) * rad, p[1] + 1.4 + Math.sin(an) * rad, p[2] + lz * Math.cos(an) * rad, c, 2.6); } });
  a.name = 'neon-rings'; b.name = 'ring-frames'; a.frustumCulled = b.frustumCulled = false; ctx.root.add(a, b); ctx.ringMeshes = [a, b];
  const base = items.map((_, k) => { const m = new THREE.Matrix4(); b.getMatrixAt(k, m); return m; }), rot = new THREE.Matrix4(), tmp = new THREE.Matrix4();
  ctx.onFrame.push((t) => { for (let k = 0; k < base.length; k++) { rot.makeRotationZ(t * (k % 2 ? 0.35 : -0.35) + k); b.setMatrixAt(k, tmp.multiplyMatrices(base[k], rot)); } b.instanceMatrix.needsUpdate = true; });
}

// ---------------------------------------------------------------- the storm
function storm(ctx, S) {
  const P = S.P, B = ctx.bbox, T = ctx.track, R = D.rng(D.idSeed(ctx.course.id) ^ 0x2f17), spots = [], sky = skyPlan(ctx, S);
  // far cumulonimbus (and where their flashes sit)
  const tw = [];
  P.towers.forEach(([az, d, H, W, anv], k) => { const x = B.cx + Math.sin(az) * d, z = B.cz + Math.cos(az) * d; tw.push([x, z, H, W, anv, R()]); spots.push([x, S.top - 40 + H * (0.35 + R() * 0.3), z, W * 0.9, 1.2]); void k; });
  // the deck itself: flashes under it round the course
  for (let k = 0; k < 6; k++) { const a = R() * 6.283, d = 250 + R() * 1100; spots.push([B.cx + Math.sin(a) * d, S.top - 30, B.cz + Math.cos(a) * d, 160 + R() * 120, 0.6]); }
  // THUNDERHEAD: the cell the road winds round, its anvil overhead, rain under the anvil
  const pf = [];
  if (P.cell) {
    const c = P.cell; let sx = 0, sz = 0, cnt = 0; for (let s = c.s[0]; s < c.s[1]; s += 5) { const i = idx(T, s); sx += T.x[i]; sz += T.z[i]; cnt++; }
    const cx = sx / cnt, cz = sz / cnt; let free = 1e9; for (let i = 0; i < T.n; i += 2) free = Math.min(free, Math.hypot(T.x[i] - cx, T.z[i] - cz) - T.half[i] - 0.6);
    const rad = Math.min(c.r, free - 8);
    if (rad > 8) {
      // the column itself, one body turning with its billows rising, up from the deck into the anvil overhead (it spreads
      // into it at the top: the cell's updraft feeding the anvil; nowhere near the road there)
      const y1 = c.anvil ? S.top + c.anvil.y + 4 : B.minY + c.top;
      ART.pillar(ctx, S, { x: cx, z: cz, r: rad * 0.6, y0: S.top - 12, y1 }); spots.push([cx, B.minY + c.top * 0.5, cz, rad * 1.6, 2.5]);
      ctx.swCell = { x: cx, z: cz, r: rad };
    }
    if (c.anvil) {
      const a = c.anvil, ax = B.cx + Math.sin(a.az) * a.dist * 0.55, az = B.cz + Math.cos(a.az) * a.dist * 0.55, ay = S.top + a.y;
      ART.anvil(ctx, S, { x: ax, z: az, y: ay, r: a.r }); spots.push([ax, ay - 40, az, 420, 1.5]);
      const rn = [];
      for (let k = 0; k < (S.med ? 5 : 9); k++) { const t = 0.25 + R() * 0.6, x = B.cx + Math.sin(a.az + (R() - 0.5) * 0.8) * a.dist * t, z = B.cz + Math.cos(a.az + (R() - 0.5) * 0.8) * a.dist * t; if (ctx.edge(x, z) < 160) continue; rn.push([x, z, 90 + R() * 140, ay - 20, S.top - 10, R()]); }
      ART.rain(ctx, S, rn);
    }
  }
  // cumulus congestus rising out of the deck round the course: broad at the foot, a cauliflower crown, a few hundred metres
  // across (a real one is as wide as it is tall, or wider); fewer on MEDIUM
  for (let k = 0, t = 0; k < Math.round(P.turrets * (S.med ? 0.6 : 1)) && t < 200; t++) {
    const a = R() * 6.283, d = 320 + R() * 900, x = B.cx + Math.sin(a) * d, z = B.cz + Math.cos(a) * d, rad = 48 + R() * 64, top = S.top + rad * (1.1 + R() * 1.5) * (P.air.calm > 0.8 ? 0.6 : 1);
    if (ctx.edge(x, z) < rad * 2.6 + 120) continue; // (12-02 round 2: further off the road; close to, lobes on cards read as cauliflower)
    if (sky.some((w) => w.rows.some((q) => Math.hypot(q[0] - x, q[2] - z) < rad * 1.6 + 20 && top > q[1] - 40))) continue; // (and never up through a skyway)
    ART.turret(R, x, z, S.top - rad * 0.4, top, rad, pf, { lean: [(R() - 0.5) * 0.12, (R() - 0.5) * 0.12], foot: S.top - 4 }); spots.push([x, (S.top + top) / 2, z, rad * 1.4, 0.7]); k++;
  }
  // the deck's own lumps (cumulus humilis): low domes half sunk in it, so its far edge is a line of cloud, not a sea's
  for (let k = 0, t = 0; k < (S.med ? 22 : 44) && t < 400; t++) {
    const a = R() * 6.283, d = 380 + R() * 2200, x = B.cx + Math.sin(a) * d, z = B.cz + Math.cos(a) * d, rad = (36 + R() * 60) * (1 + d / 2600);
    if (ctx.edge(x, z) < rad * 1.4 + 40) continue;
    ART.turret(R, x, z, S.top - rad * 0.55, S.top + rad * (0.3 + R() * 0.45), rad, pf, { crown: 0, foot: S.top - 4 }); k++;
  }
  ART.lightning(ctx, S, spots);
  ART.deck(ctx, S);
  ART.towers(ctx, S, tw);
  if (pf.length) ART.puffs(ctx, S, pf);
}

// ---------------------------------------------------------------- the lattice masts: faces painted in the shader
function latticeMaterial(ctx) {
  const amb = [0, 0, 0]; ctx.ambientN(0.3, 0.2, 0.3, amb);
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), fog: true, alphaToCoverage: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aF; varying vec4 vF;
      #include <fog_pars_vertex>
      void main() { vF = aF; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec4 vF;
      #include <fog_pars_fragment>
      float cov(float d, float hw, float p) { return clamp((min(d + 0.5 * p, hw) - max(d - 0.5 * p, -hw)) / p, 0.0, 1.0); }
      void main() {
        // aF: x across the face (m), y up it (m), z the face's width there, w the height of one paint band
        float u = vF.x, y = vF.y, w = vF.z, p = max(fwidth(u), fwidth(y)) * 1.2 + 1e-4, pan = 7.0, t = fract(y / pan);
        float legs = max(cov(u, 0.45, p), cov(u - w, 0.45, p)), hor = cov(min(t, 1.0 - t) * pan, 0.14, p);
        float k = pan / sqrt(pan * pan + w * w), d1 = (u - w * t) * k, d2 = (u - w * (1.0 - t)) * k;
        float a = max(max(legs, hor), max(cov(d1, 0.12, p), cov(d2, 0.12, p)));
        a = mix(a, 0.5, smoothstep(0.14, 0.4, p)); // (far off, its members under a pixel: an even see-through haze of steel, not a crawl of slivers)
        if (a < 0.1) discard;
        float by = y / vF.w * 0.5, fb = max(fwidth(by), 1e-4); // the paint bands filtered over the pixel (a square wave's integral)
        float band = clamp(((floor(by + fb * 0.5) * 0.5 + max(fract(by + fb * 0.5) - 0.5, 0.0)) - (floor(by - fb * 0.5) * 0.5 + max(fract(by - fb * 0.5) - 0.5, 0.0))) / fb, 0.0, 1.0);
        vec3 c = mix(vec3(0.62, 0.62, 0.68), vec3(0.62, 0.12, 0.1), band) * vec3(${amb.map((v) => (v * 1.2 + 0.05).toFixed(3)).join(', ')});
        gl_FragColor = vec4(c, a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function masts(ctx, S, list) {
  if (!list.length) return;
  const pos = [], af = [], ix = [], spans = [];
  for (const M of list) {
    const H = M.H, w0 = 9, w1 = 2.4, bandH = H / 7;
    const corner = (y, k) => { const w = w0 + (w1 - w0) * (y / H), r = w / Math.sqrt(3), a = M.ry + k * 2.094; return [M.x + Math.cos(a) * r, M.y + y, M.z + Math.sin(a) * r, w]; };
    for (let k = 0; k < 3; k++) {
      const base = pos.length / 3, segs = 12;
      for (let j = 0; j <= segs; j++) { const y = H * j / segs, a = corner(y, k), b = corner(y, (k + 1) % 3); pos.push(a[0], a[1], a[2], b[0], b[1], b[2]); af.push(0, y, a[3], bandH, a[3], y, a[3], bandH); }
      for (let j = 0; j < segs; j++) { const a = base + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    // aviation lights at four levels, turning over slowly together; the guys down into the storm
    for (let lv = 1; lv <= 4; lv++) { const y = H * lv / 4; for (let k = 0; k < 3; k++) { const a = corner(y, k); ctx.glow(a[0], a[1] + 0.6, a[2], RED, lv === 4 ? 4.2 : 3.0, 0.5); } }
    for (const lv of [0.35, 0.65, 0.95]) for (let k = 0; k < 3; k++) { const a = corner(H * lv, k), an = M.ry + k * 2.094, rr = H * 0.55; spans.push([a[0], a[1], a[2], M.x + Math.cos(an) * rr, S.top - 20, M.z + Math.sin(an) * rr, H * 0.004]); }
    ctx.placed.push({ x: M.x, z: M.z, r: 6, y0: M.y, what: 'sw-mast', hangs: true });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(af, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, latticeMaterial(ctx)); m.name = 'sw-masts'; m.frustumCulled = false; ctx.root.add(m);
  D.cables(ctx, spans, { name: 'sw-guys', width: 0.05, color: '#14141c', seg: 6 });
}

// ---------------------------------------------------------------- far skyways: other roads hung over the course
// 12-02 round 2. Round 1's were a bug: their cross-section was laid along the road instead of across it, so each was a
// ribbon with no width, and seen near level from the racing line it read as a black wire across the sky. Now each is a
// real section (a 25 m deck on a box 6.6 m deep, the neon band down each fascia, the soffit lit warm by a lamp every 42 m),
// raised until no part of it within 1.5 km is seen at under 6 degrees from the racing line (so it is always seen from
// below, its lit underside and its bands, never edge on), and stacked: each one 38 m over the one before. Its traffic is
// the transit pods running on the rail under it (seen from below, as what drives on the deck is not). Far off they turn
// into the sky's own colour (kitMaterial's air), and (round 2b) fade out: from half a kilometre off, and over the last
// quarter of the arc at each end, so it fades in and out of the air (round 2's ends turned away outward to 2.4 km, and
// seen from the course those ran down to the horizon: diagonal lines through the clouds). Lamps and pods fade with it.
export function skyPlan(ctx, S) {
  if (ctx.swSky) return ctx.swSky;
  const B = ctx.bbox, T = ctx.track, list = S.P.skyways || [], out = [], TAN = Math.tan(6 * Math.PI / 180), DEPTH = 6.6;
  let rMax = 0; for (let i = 0; i < T.n; i += 4) rMax = Math.max(rMax, Math.hypot(T.x[i] - B.cx, T.z[i] - B.cz));
  const eye = []; for (let i = 0; i < T.n; i += Math.max(1, Math.round(10 / T.step))) eye.push([T.x[i], T.y[i] + 4, T.z[i]]);
  list.forEach(([rad, hgt, az0, span], li) => {
    const r = Math.max(rad, rMax + 220 + li * 60), N = Math.round(r * span / 14), rows = [];
    // its arc over the course, fading out over the last quarter at each end (m: 0 solid, 1 gone)
    for (let k = 0; k <= N; k++) {
      const a = az0 + span * k / N, rr = r * (1 + 0.06 * Math.sin(a * 3 + li)), da = 1e-3, a2 = a + span * da / N, r2 = r * (1 + 0.06 * Math.sin(a2 * 3 + li));
      const x0 = Math.sin(a) * rr, z0 = Math.cos(a) * rr, tx = Math.sin(a2) * r2 - x0, tz = Math.cos(a2) * r2 - z0, tl = Math.hypot(tx, tz) || 1;
      const u = Math.min(1, Math.min(k, N - k) / (N * 0.25)), m = 1 - u * u * (3 - 2 * u);
      rows.push([B.cx + x0, Math.sin(a * 1.1 + li * 1.7) * 5, B.cz + z0, tz / tl, -tx / tl, m]); // (a gentle grade: a road, not a ribbon) // ([x, its rise and fall, z, the direction across it, its fade])
    }
    let y0 = B.minY + hgt;
    for (const [ex, ey, ez] of eye) for (let k = 0; k < rows.length; k += 2) { const q = rows[k], d = Math.hypot(q[0] - ex, q[2] - ez); if (d < 1500) y0 = Math.max(y0, ey + d * TAN + DEPTH - q[1]); }
    y0 += li * 38;
    if (y0 - B.maxY > 460) return; // (too high to read as a road: left out)
    out.push({ li, r, y0, rows: rows.map(([x, w, z, lx, lz, m]) => [x, y0 + w, z, lx, lz, m]) });
  });
  return (ctx.swSky = out);
}
function skyways(ctx, S) {
  const R = D.rng(D.idSeed(ctx.course.id) ^ 0x5ca1), lines = [], plan = skyPlan(ctx, S);
  const pos = [], col = [], ny = [], ml = [], ix = [], amb = [0, 0, 0], sp = [], sc = [], ss = [], sm = [], six = [];
  const push = (x, y, z, c, e, nyv) => { pos.push(x, y, z); ctx.ambientN(0, nyv, 0, amb); col.push(c.r * (amb[0] * 1.2 + 0.04) * (1 - e) + c.r * e * 1.8, c.g * (amb[1] * 1.2 + 0.04) * (1 - e) + c.g * e * 1.8, c.b * (amb[2] * 1.2 + 0.04) * (1 - e) + c.b * e * 1.8); ny.push(nyv); };
  // the section, across from the inner side to the outer: parapet, fascia, the box's chamfer, the soffit (open at the top:
  // nothing ever sees the deck from above)
  const PROF = [[-12.1, 1.05, '#3a3c56', 0, 1], [-12.4, 0.85, '#2c2e44', 0, 0], [-12.4, -2.2, '#1f2132', 0, 0], [-9.6, -6.0, '#3a3036', 0.16, -0.7], [-4.4, -6.6, '#8a7060', 0.34, -1], [4.4, -6.6, '#8a7060', 0.34, -1], [9.6, -6.0, '#3a3036', 0.16, -0.7], [12.4, -2.2, '#1f2132', 0, 0], [12.4, 0.85, '#2c2e44', 0, 0], [12.1, 1.05, '#3a3c56', 0, 1]].map(([l, dy, h, e, n]) => [l, dy, C(h), e, n]);
  const WARM = C('#ffcf96'), lampEvery = S.med ? 6 : 3;
  for (const { rows } of plan) {
    const base = pos.length / 3, W = PROF.length;
    for (const [x, y, z, lx, lz, m] of rows) for (const [l, dy, c, e, n] of PROF) { push(x + lx * l, y + dy, z + lz * l, c, e, n); ml.push(m); }
    for (let k = 0; k < rows.length - 1; k++) { const a = base + k * W, b = a + W; for (let j = 0; j < W - 1; j++) ix.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); }
    // the neon band down each fascia (a lit band no thinner than a pixel and a half, as world.js stripMaterial draws one)
    for (const [sd, c] of [[-1, CYAN], [1, PINK]]) {
      const b0 = sp.length / 3;
      for (const [x, y, z, lx, lz, m] of rows) { const l = sd * 12.46; sp.push(x + lx * l, y - 0.25, z + lz * l, x + lx * l, y + 0.55, z + lz * l); sc.push(c.r * 2.2, c.g * 2.2, c.b * 2.2, c.r * 2.2, c.g * 2.2, c.b * 2.2); ss.push(0, 1); sm.push(m, m); }
      for (let k = 0; k < rows.length - 1; k++) { const a = b0 + k * 2, b = a + 2; six.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    // the lamps under the soffit, the lift's glow every 112 m, and the pods on the rail under it both ways
    const dim = (c, m) => [c.r * (1 - m) * (1 - m), c.g * (1 - m) * (1 - m), c.b * (1 - m) * (1 - m)]; // (lamps fade with the ends)
    for (let k = 1; k < rows.length - 1; k++) { const [x, y, z, , , m] = rows[k]; if (m > 0.85) continue; if (k % lampEvery === 0) ctx.glow(x, y - 6.75, z, dim(WARM, m), 2.6); if (k % 8 === 4) ctx.glow(x, y - 8.3, z, dim(MINT, m), 3.6); }
    for (let k = 0; k + 5 < rows.length; k += 5) { const a = rows[k], b = rows[k + 5]; for (const sd of [-1, 1]) { if (R() < 0.35 || Math.max(a[5], b[5]) > 0.5) continue; const v = 24 + R() * 12, l = sd * 2.6, A = [a[0] + a[3] * l, a[1] - 7.5, a[2] + a[4] * l], Bp = [b[0] + b[3] * l, b[1] - 7.5, b[2] + b[4] * l]; if (sd > 0) lines.push([...A, ...Bp, v, [1, 0.9, 0.72], 2.6, R()]); else lines.push([...Bp, ...A, v, [0.55, 0.85, 1], 2.6, R()]); } }
  }
  if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aNy', new THREE.Float32BufferAttribute(ny, 1)); g.setAttribute('aMelt', new THREE.Float32BufferAttribute(ml, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, ART.kitMaterial(ctx, { air: true })); m.material.side = THREE.DoubleSide; m.renderOrder = -0.35; m.name = 'sw-skyways'; m.frustumCulled = false; ctx.root.add(m); }
  if (sp.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(ss, 1)); g.setAttribute('aMelt', new THREE.Float32BufferAttribute(sm, 1)); g.setIndex(six); const m = new THREE.Mesh(g, ART.bandMaterial(ctx, 0.8)); m.renderOrder = -0.34; m.name = 'sw-skyway-neon'; m.frustumCulled = false; ctx.root.add(m); } // (both transparent now: drawn after the sky, the aurora and the planet, before the rain and the lights)
  return lines;
}

// ---------------------------------------------------------------- the landmarks
function landmarks(ctx, S, L) {
  const st = new Stamp(ctx), T = ctx.track, B = ctx.bbox, R = L.R, nac = KIT.nacelle('#5affc8'), out = { movers: [], beams: [] };
  const lift = (list, x, y, z, ry, s = 1.6) => { const cs = Math.cos(ry), sn = Math.sin(ry); for (const [px, pz] of list) { const wx = x + px * cs + pz * sn, wz = z - px * sn + pz * cs; st.add(nac, wx, y, wz, ry, s, { aoH: 6, glow: [MINT.r, MINT.g, MINT.b], glowK: 0.3 }); ctx.glow(wx, y - 4.95 * s, wz, MINT, 4.2); out.beams.push([wx, y - 4.95 * s, wz, 11, 30, [MINT.r * 0.5, MINT.g * 0.5, MINT.b * 0.5]]); } };
  for (const m of L.marks) {
    if (m.kind === 'skyport') {
      st.add(KIT.skyport(), m.x, m.y, m.z, m.ry, 1, { aoH: 10 }); lift(KIT.SKYPORT_LIFT, m.x, m.y - 13, m.z, m.ry, 1.7);
      ctx.placed.push({ x: m.x, z: m.z, r: m.r, y0: m.y, what: 'sw-skyport', hangs: true });
      const cs = Math.cos(m.ry), sn = Math.sin(m.ry), at = (px, pz) => [m.x + px * cs + pz * sn, m.z - px * sn + pz * cs];
      for (const [px, pz, c, sz, bl] of [[-24, -8, GOLD, 3.2, 0], [-24, -8, RED, 2.2, 0.5], [30, 10, RED, 2.6, 0.5], [-6, 9, MINT, 4.6, 0], [28, -2, C('#ffcf96'), 4.6, 0], [-68, 0, C('#ff8a4a'), 3.2, 0]]) { const [x, z] = at(px, pz); ctx.glow(x, m.y + (px === -24 ? (bl ? 33 : 20.5) : px === 30 ? 20.5 : 1.5), z, c, sz, bl); }
    } else if (m.kind === 'station') {
      st.add(KIT.station(), m.x, m.y, m.z, m.ry, 1, { aoH: 8 }); lift(KIT.STATION_LIFT, m.x, m.y - 11, m.z, m.ry, 1.5);
      ctx.placed.push({ x: m.x, z: m.z, r: m.r, y0: m.y, what: 'sw-station', hangs: true });
    } else if (m.kind === 'harvester') {
      st.add(KIT.harvester(), m.x, m.y, m.z, m.ry, 1, { aoH: 12 }); lift([[0, 0]], m.x, m.y - 7.5, m.z, m.ry, 1.3);
      for (let k = 0; k < 3; k++) ctx.glow(m.x, m.y + 10 + k * 9, m.z, C('#7affe8'), 5.4 - k * 0.6, 0);
      ctx.glow(m.x, m.y + 46.2, m.z, RED, 3, 0.5);
      ctx.placed.push({ x: m.x, z: m.z, r: m.r, y0: m.y, what: 'sw-harvester', hangs: true });
    } else if (m.kind === 'gate') {
      const R0 = 26; st.add(KIT.gate(R0), m.x, m.y, m.z, m.ry, 1, { aoH: 12, k: 1.15 });
      const lx = T.tz[m.i], lz = -T.tx[m.i];
      for (let k = 0; k < 16; k += 2) { const a = k / 16 * Math.PI * 2, x = m.x + lx * Math.cos(a) * (R0 - 2.9), z = m.z + lz * Math.cos(a) * (R0 - 2.9), y = m.y + Math.sin(a) * (R0 - 2.9); if (y > T.y[m.i] + 3) ctx.glow(x, y, z, C('#ffd9a8'), 3.6); }
      ctx.glow(m.x, m.y + R0 + 12.2, m.z, RED, 3.2, 0.5);
      for (const a of [Math.PI / 4, Math.PI * 3 / 4]) { const x = m.x + lx * Math.cos(a) * (R0 + 4.6), z = m.z + lz * Math.cos(a) * (R0 + 4.6); lift([[0, 0]], x, m.y + Math.sin(a) * (R0 + 4.6) - 3.4, z, m.ry, 1.2); }
    } else if (m.kind === 'gravity') {
      const H = (m.top - S.top) + 70, base = S.top - 30;
      st.add(KIT.generator(H + 30), m.x, base, m.z, 0, 1, { aoH: 30 });
      ctx.glow(m.x, base + H + 30 + 7.4, m.z, MINT, 4.6); ctx.glow(m.x, base + H + 30 + 22.2, m.z, RED, 3.2, 0.5);
      ctx.placed.push({ x: m.x, z: m.z, r: 9, y0: base, what: 'sw-generator', hangs: true });
      const rg = KIT.generatorRing(15); for (let k = 0; k < 3; k++) { const y = T.y[0] * 0 + m.top - 6 + (k - 1) * 22; out.movers.push({ geo: rg, x: m.x, y, z: m.z, k }); }
    } else if (m.kind === 'derelict') {
      out.derelict = m;
    } else if (m.kind === 'works') {
      st.add(KIT.works(), m.x, m.y, m.z, m.ry, 1, { aoH: 6 }); out.works = m;
      for (const [px, pz] of [[-10, -7], [10, 7], [24, -7]]) { const cs = Math.cos(m.ry), sn = Math.sin(m.ry); ctx.glow(m.x + px * cs + pz * sn, m.y + 7.8, m.z - px * sn + pz * cs, C('#ffe8b0'), 4.4); }
    } else if (m.kind === 'buoy') {
      const lampC = [GOLD, CYAN, PINK][m.c], gc = [MINT, CYAN, PINK][m.c];
      st.add(KIT.buoy('#' + lampC.getHexString(), '#' + gc.getHexString()), m.x, m.y, m.z, m.ry, 1, { aoH: 3, glow: [gc.r, gc.g, gc.b], glowK: 0.25 });
      ctx.glow(m.x, m.y + 5.75, m.z, lampC, 3.6, 0.4 + (m.c * 0.13)); ctx.glow(m.x, m.y - 3.3, m.z, gc, 3.4);
      out.beams.push([m.x, m.y - 3.4, m.z, 4.2, 15, [gc.r * 0.42, gc.g * 0.42, gc.b * 0.42]]);
      ctx.placed.push({ x: m.x, z: m.z, r: m.r, y0: m.y, what: 'sw-buoy', hangs: true });
    }
  }
  st.mesh('sw-kit', ART.kitMaterial(ctx));
  masts(ctx, S, L.marks.filter((m) => m.kind === 'mast'));
  return out;
}

// a length of skyway left to drift: the deck's own section, broken at both ends, tilted, its nacelles dark; and the
// half-built deck the works stand on. Both made as the road's underside is (the same profile), straight.
function looseDeck(ctx, S, m, { len = 120, tilt = 0.12, roll = 0.08, broken = true, name = 'sw-derelict' } = {}) {
  const pos = [], ix = [], col = [], ny = [], amb = [0, 0, 0], h = 4.1, cs = Math.cos(m.ry), sn = Math.sin(m.ry);
  const PROF = [[-(h + 1.22), 0.9, '#3a3c50'], [-(h + 1.22), 0.02, '#2a2c3c'], [-(h + 1.3), -0.75, '#262838'], [-h * 0.6, -1.2, '#3a3a46'], [-h * 0.36, -3.2, '#262838'], [h * 0.36, -3.2, '#262838'], [h * 0.6, -1.2, '#3a3a46'], [h + 1.3, -0.75, '#262838'], [h + 1.22, 0.02, '#2a2c3c'], [h + 1.22, 0.9, '#3a3c50'], [-(h + 1.22), 0.9, '#2e3040']];
  const N = Math.round(len / 4), W = PROF.length, R = D.rng(7);
  for (let k = 0; k <= N; k++) {
    const t = k / N - 0.5, along = t * len, jag = broken && (k === 0 || k === N) ? 1 : 0;
    for (const [l, dy, hex] of PROF) {
      const e = jag ? (R() - 0.5) * 3.2 : 0, lx = l, ly = dy + along * tilt + l * roll, lz = along + e;
      const x = m.x + lx * cs + lz * sn, z = m.z - lx * sn + lz * cs; pos.push(x, m.y + ly, z);
      const c = C(hex), nyv = dy < -0.5 ? -1 : dy > 0.5 ? 1 : 0; ctx.ambientN(0, nyv, 0, amb); col.push(c.r * (amb[0] * 1.2 + 0.04), c.g * (amb[1] * 1.2 + 0.04), c.b * (amb[2] * 1.2 + 0.04)); ny.push(nyv);
    }
  }
  for (let k = 0; k < N; k++) { const a = k * W, b = a + W; for (let j = 0; j < W - 1; j++) ix.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); }
  for (const e of [0, N]) { const a = e * W; for (let j = 1; j < W - 2; j++) ix.push(a, a + j, a + j + 1); } // its broken ends closed
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aNy', new THREE.Float32BufferAttribute(ny, 1)); g.setIndex(ix);
  const mesh = new THREE.Mesh(g, ART.kitMaterial(ctx)); mesh.material.side = THREE.DoubleSide; mesh.name = name; mesh.frustumCulled = false; ctx.root.add(mesh);
  ctx.placed.push({ x: m.x, z: m.z, r: 10, y0: m.y, what: name, hangs: true });
  return mesh;
}

// ---------------------------------------------------------------- dress (world.js): what stands
export function dress(ctx) {
  const S = air(ctx), L = layout(ctx);
  ctx.root.userData.swLay = L; // (where everything stands: tools/test/starway.mjs looks at each)
  const land = ctx.root.getObjectByName('terrain'), skirt = ctx.root.getObjectByName('skirt'); if (land) land.visible = false; if (skirt) skirt.visible = false;
  deckUnderside(ctx, S, L);
  rings(ctx);
  storm(ctx, S);
  ART.skyLayer(ctx, S); ART.aurora(ctx, S); ART.planet(ctx, S); ART.moons(ctx, S);
  ctx.root.userData.swCell = ctx.swCell || null;
  ctx.swOut = landmarks(ctx, S, L);
  ctx.swTraffic = skyways(ctx, S);
  const der = ctx.swOut.derelict; if (der) ctx.swOut.derelictMesh = looseDeck(ctx, S, der);
  const wk = ctx.swOut.works; if (wk) looseDeck(ctx, S, { x: wk.x - Math.cos(wk.ry) * 60, y: wk.y, z: wk.z + Math.sin(wk.ry) * 60, ry: wk.ry + Math.PI / 2 }, { len: 120, tilt: 0, roll: 0, broken: false, name: 'sw-newdeck' });
  // the low sun's shafts through the towers on the dawn and the dusk (high and up, the post pass's)
  if (S.hi && (S.P.sky.sunrise || 0) > 0.3) { RAYS.on = 1; RAYS.owner = ctx.root; RAYS.dir.copy(ctx.sun).normalize(); RAYS.col.copy(ctx.PAL.horizonSun); RAYS.k = 0.3; ctx.disposables.push({ dispose() { if (RAYS.owner === ctx.root) { RAYS.on = 0; RAYS.owner = null; } } }); }
}

// ---------------------------------------------------------------- dressFull: what moves, the air
export function dressFull(ctx) {
  const S = air(ctx), L = layout(ctx), O = ctx.swOut || { movers: [], beams: [] }, T = ctx.track, p = [0, 0, 0];
  D.drift(ctx, { kind: 'dust', count: S.med ? 70 : 170, box: [64, 12, 64], lo: -2, size: 0.075, wind: [2.2, 0.35, 1.1], tint: [0.7, 1.1, 1.3], colors: [[1, 1, 1], [1, 0.6, 1.1], [0.6, 1.2, 1]], name: 'motes' });
  if (S.P.cell) D.drift(ctx, { kind: 'rain', count: S.med ? 140 : 320, box: [50, 16, 50], lo: -3, size: 0.5, wind: [3, -14, 1.5], tint: [0.32, 0.36, 0.5], colors: [[1, 1, 1]], name: 'sw-rain-near' });
  // the nacelles' and the floats' light thrown down into the cloud
  // (12-02 round 2: wider, shorter and fainter, from the emitter's own ring: long narrow ones read as shards of glass)
  const beams = O.beams.slice(); for (const N of L.nac) beams.push([N.x, N.y - 4.95, N.z, 7.5, 22, [MINT.r * 0.42, MINT.g * 0.42, MINT.b * 0.42]]);
  D.cones(ctx, beams, { name: 'lift', k: 0.22 });
  // the gravity generator's rings turn, each on its own tilted axis
  if (O.movers.length) {
    const ms = O.movers.map((mv) => { const m = new THREE.Mesh(mv.geo, ART.kitMaterial(ctx)); if (!mv.geo.attributes.aNy) { const nn = mv.geo.attributes.normal, a = new Float32Array(nn.count); for (let i = 0; i < nn.count; i++) a[i] = nn.getY(i); const c = mv.geo.attributes.color.array, e = mv.geo.attributes.emit, amb = [0, 0, 0], lit = new Float32Array(c.length); for (let i = 0; i < nn.count; i++) { ctx.ambientN(nn.getX(i), nn.getY(i), nn.getZ(i), amb); const em = e.getX(i); for (let q = 0; q < 3; q++) lit[i * 3 + q] = c[i * 3 + q] * ((amb[q] * 1.25 + 0.05) * (1 - em) + em * 1.8); } mv.geo = mv.geo.clone(); mv.geo.setAttribute('aNy', new THREE.BufferAttribute(a, 1)); mv.geo.setAttribute('color', new THREE.BufferAttribute(lit, 3)); m.geometry = mv.geo; } m.position.set(mv.x, mv.y, mv.z); m.name = 'sw-gen-ring'; ctx.root.add(m); return [m, mv.k]; });
    ctx.onFrame.push((t) => { for (const [m, k] of ms) m.rotation.set(Math.PI / 2 + Math.sin(t * 0.21 + k) * 0.35, t * (0.3 + k * 0.12) * (k % 2 ? -1 : 1), Math.cos(t * 0.17 + k * 2) * 0.35); });
  }
  // the derelict drifts: it turns a little about its middle and bobs
  if (O.derelictMesh) { const m = O.derelictMesh, g = m.geometry, c = new THREE.Vector3(O.derelict.x, O.derelict.y, O.derelict.z); g.translate(-c.x, -c.y, -c.z); m.position.copy(c); ctx.onFrame.push((t) => { m.rotation.set(Math.sin(t * 0.05) * 0.03, Math.sin(t * 0.031) * 0.05, Math.sin(t * 0.043 + 1) * 0.04); m.position.y = c.y + Math.sin(t * 0.12) * 1.5; }); }
  // the far traffic
  if (ctx.swTraffic && ctx.swTraffic.length) D.traffic(ctx, ctx.swTraffic, { name: 'sw-traffic' });
  void T; void p;
}
