// DEGEN DRIFT: what stands on the mountain once (ruling 54, the mountain showpiece): each course's landmarks, placed
// along its lap where a driver sees them, and the road's own life (poles, posts, stones, culverts, rockfall fences,
// signs by pictogram). Every static piece is stamped into ONE mesh with its light baked (one draw however many there
// are); what moves (cable cars, a train) is a second, small instanced draw. Nothing stands on the road: every piece
// asks ctx.clear first, and everything is recorded in ctx.placed for the audit.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as KIT from './alpinekit.js?v=1.2.8';
import * as ART from './alpineart.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import * as Air from './alpineair.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
import { BIOME } from './alpine.js?v=1.2.8';

// ---------------------------------------------------------------- stamping pieces into one lit mesh
class Stamp {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.amb = [0, 0, 0]; this.L = [0, 0, 0]; }
  // geo: a kit piece; at (x, y, z), turned ry, scaled s; aoH: how high its foot's shade reaches; tint
  add(geo, x, y, z, ry = 0, s = 1, { aoH = 2, tint = 1, lamp = 0.6, sx = 1 } = {}) {
    const ctx = this.ctx, p = geo.attributes.position, nm = geo.attributes.normal, c = geo.attributes.color, e = geo.attributes.emit, cs = Math.cos(ry), sn = Math.sin(ry);
    ctx.lampsAt(x, y + 1.5, z, 0, 0.4, 0, this.L);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s * sx, ly = p.getY(i) * s, lz = p.getZ(i) * s, nx = nm.getX(i), ny = nm.getY(i), nz = nm.getZ(i);
      this.pos.push(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs);
      ctx.ambientN(nx * cs + nz * sn, ny, -nx * sn + nz * cs, this.amb);
      const ao = 0.5 + 0.5 * Math.min(1, Math.max(0, ly / aoH)), em = e ? e.getX(i) : 0;
      for (let q = 0; q < 3; q++) this.col.push(c.array[i * 3 + q] * (((this.amb[q] * 1.3 + 0.06) * ao + this.L[q] * lamp) * (1 - em) * tint + em * 1.7));
    }
  }
  mesh(name) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = name; return m;
  }
}

// each course's own landmarks: [kind, s (metres round the lap), hand ('up' the uphill hand, 'down', or +1 / -1), off
// (metres out from the wall), extra]
export const MARKS = {
  'widowmaker-gorge': [
    ['cabin', 62, 'down', 13, { v: 0 }], ['deer', 138, 'up', 9], ['deer', 150, 'up', 12], ['culverts', 0, 0, 0],
    ['mast', 610, 'up', 48], ['cablecar', 772, 0, 0, { lo: 84, hi: 96 }], ['lookout', 902, 'up', 34],
    ['pulloff', 1006, 'down', 9], ['natarch', 1150, 'up', 30], ['spires', 0, 0, 0],
    ['village', 1452, 'up', 0, { n: 6, to: 1640, chapel: 1560 }], ['lanterns', 1420, 'down', 2.3, { n: 7, gap: 14 }],
  ],
  'pine-hollow': [
    ['lanterns', 36, 'up', 2.3, { n: 10, gap: 12 }], ['gate', 158, 'up', 5], ['deer', 196, 'down', 10],
    ['sawmill', 300, 'up', 16], ['village', 232, 'down', 0, { n: 3, to: 372 }], ['culverts', 0, 0, 0],
    ['mast', 640, 'up', 40], ['cabin', 800, 'up', 22, { v: 0 }], ['deer', 884, 'down', 8], ['deer', 892, 'down', 11], ['deer', 1232, 'up', 9],
    ['lookout', 1100, 'up', 30], ['pulloff', 1310, 'up', 9],
  ],
  'cedar-switchbacks': [
    ['village', 20, 'up', 0, { n: 7, to: 300, chapel: 150 }], ['lanterns', 250, 'down', 2.3, { n: 6, gap: 13 }], ['deer', 470, 'up', 10],
    ['cablecar', 700, 0, 0, { lo: 70, hi: 250, over: true }], ['cairns', 0, 0, 0], ['lookout', 1195, 'up', 30], ['culverts', 0, 0, 0],
    ['spires', 0, 0, 0], ['trestle', 0, 0, 0], ['mast', 1500, 'up', 44], ['natarch', 1585, 'up', 28], ['cabin', 1720, 'down', 15, { v: 1 }], ['pulloff', 1660, 'up', 9],
  ],
};

// where a mark's lamps stand, before the land exists (the world bakes them): [x, y, z, [r, g, b], strength, range]
export function lamps(ctx) {
  const T = ctx.track, AL = ctx.alp, out = [], warm = [1, 0.72, 0.42];
  const at = (s, hand, off) => { const i = Math.floor(T.wrapS(s) / T.step) % T.n, sg = hand === 'up' ? (AL.upL[i] > 0 ? 1 : -1) : hand === 'down' ? (AL.upL[i] > 0 ? -1 : 1) : hand, p = T.point(s, sg * (T.half[i] + 0.6 + off)); return [p[0], T.y[i], p[2]]; };
  for (const [kind, s, hand, off, ex = {}] of MARKS[ctx.course.id] || []) {
    if (kind === 'cabin' || kind === 'sawmill') { const p = at(s, hand, off - 5); out.push([p[0], p[1] + 3, p[2], warm, 1.1, 16]); }
    if (kind === 'pulloff') { const p = at(s, hand, off + 2); out.push([p[0], p[1] + 1, p[2], [1, 0.55, 0.2], 1.3, 13]); }
    if (kind === 'lanterns') for (let k = 0; k < ex.n; k++) { const p = at(s + k * ex.gap, hand, off); out.push([p[0], p[1] + 1.6, p[2], warm, 0.7, 7]); }
    if (kind === 'village') for (let k = 0; k < ex.n; k++) { const p = at(s + (ex.to - s) * (k + 0.5) / ex.n, hand, 7); out.push([p[0], p[1] + 3, p[2], warm, 1.0, 15]); }
  }
  for (const L of out) ctx.lamps.push({ x: L[0], y: L[1], z: L[2], r: L[3][0], g: L[3][1], b: L[3][2], i: L[4], range: L[5] });
}

// free: detail.js occupancy; rockMat, F: the rock's material and face list (alpinerock.js)
export function build(ctx, { free, F }) {
  const T = ctx.track, AL = ctx.alp, R = ctx.R2, h = ctx.hAt, S = new Stamp(ctx), hi = ctx.tier >= 2, PAL = ctx.PAL, names = [], cards = [], smoke = [], sparks = [], cones = [], movers = [];
  const idx = (s) => Math.floor(T.wrapS(s) / T.step) % T.n;
  const hand = (s, hd) => { const i = idx(s); return hd === 'up' ? (AL.upL[i] > 0 ? 1 : -1) : hd === 'down' ? (AL.upL[i] > 0 ? -1 : 1) : hd; };
  const at = (s, hd, off) => { const i = idx(s), sg = hand(s, hd), p = T.point(s, sg * (T.half[i] + 0.6 + off)); return { x: p[0], z: p[2], i, sg, psi: T.psi[i], ry: T.psi[i] + (sg > 0 ? -Math.PI / 2 : Math.PI / 2) }; }; // ry: facing the road
  // a spot is good when it is clear of the road, level enough and unoccupied; a mark tries a few places before it gives up
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  const seek = (s, hd, off, r, maxSlope = 3.5, tries = 14) => { for (let t = 0; t < tries; t++) { const q = at(s + (t ? (R() - 0.5) * 30 * Math.ceil(t / 4) : 0), hd, off + (t ? R() * 6 * Math.ceil(t / 5) : 0)); if (ctx.clear(q.x, q.z, r, 1.5) && free(q.x, q.z, r) && flat(q.x, q.z, r) < maxSlope * r / 3 && ctx.edge(q.x, q.z) > r + 1.5) return q; } return null; };
  const put = (geo, q, name, r, o = {}) => { const y = (o.y ?? ctx.ground(q.x, q.z, r)) - (o.sink ?? 0.15); S.add(geo, q.x, y, q.z, o.ry ?? q.ry, o.s || 1, o); free.take(q.x, q.z, r); ctx.placed.push({ x: q.x, z: q.z, r, y0: y, what: name, hangs: o.y !== undefined }); return y; };
  const warm = [1, 0.72, 0.42];
  const K = {
    cabin(s, hd, off, ex) { const q = seek(s, hd, off, 5.5); if (!q) return; const y = put(KIT.chalet(ex.v || 0), q, 'alp-cabin', 5.5, { aoH: 3 }); ctx.glow(q.x + Math.sin(q.ry) * 3, y + 2.9, q.z + Math.cos(q.ry) * 3, PAL.sodium, 3); ctx.pools.push([q.x + Math.sin(q.ry) * 5, q.z + Math.cos(q.ry) * 5, 14, 14, 0, 0.36, warm]); smoke.push([q.x, y + 6.4, q.z]); names.push('a cabin with lit windows and chimney smoke'); },
    sawmill(s, hd, off) { const q = seek(s, hd, off, 11, 2.6, 24); if (!q) return; const y = put(KIT.sawmill(), q, 'alp-sawmill', 11, { aoH: 4 }); ctx.glow(q.x, y + 5.2, q.z, PAL.sodium, 4); ctx.pools.push([q.x, q.z, 24, 20, q.ry, 0.4, warm]); smoke.push([q.x - Math.cos(q.ry) * 6 - Math.sin(q.ry) * 4.6, y + 11, q.z + Math.sin(q.ry) * 6 - Math.cos(q.ry) * 4.6]); const lg = seek(s + 18, hd, off - 6, 2.4, 2); if (lg) put(P.logs(), lg, 'alp-logs', 2.4, { ry: lg.psi }); names.push('the old sawmill'); },
    lookout(s, hd, off) { // on a crag of its own
      const q = seek(s, hd, off, 5, 9, 20); if (!q) return; const g = ctx.ground(q.x, q.z, 5), ht = 9;
      Rock.mass(F, { x: q.x, y: g - 3, z: q.z, rx: 6.5, rz: 5.4, h: ht + 3, sides: 9, taper: 0.28, seed: s }); Rock.mass(F, { x: q.x + 5, y: g - 3, z: q.z - 3, rx: 3.4, rz: 3, h: ht * 0.6 + 3, sides: 7, taper: 0.4, seed: s + 1 });
      put(KIT.lookout(13), q, 'alp-lookout', 5, { y: g + ht - 0.6, sink: 0, aoH: 13 }); ctx.glow(q.x, g + ht + 14.4, q.z, PAL.sodium, 4.5); ctx.glow(q.x, g + ht + 17.4, q.z, [1, 0.1, 0.05], 2.4, 0.6); names.push('the fire lookout on its crag');
    },
    mast(s, hd, off) { const q = seek(s, hd, off, 3, 7, 20); if (!q) return; const y = put(KIT.mast(34), q, 'alp-mast', 3, { aoH: 30, sink: 0.4 }); ctx.glow(q.x, y + 34.4, q.z, [1, 0.08, 0.04], 3.4, 0.5); ctx.glow(q.x, y + 20, q.z, [1, 0.08, 0.04], 1.6); names.push('the cell mast with its red beacon'); },
    gate(s, hd, off) { const q = seek(s, hd, off, 3.4, 3); if (!q) return; put(KIT.gate(), q, 'alp-gate', 3.4, { aoH: 4 }); const b = at(s + 2, hd, off + 9); if (ctx.clear(b.x, b.z, 1.4, 1) && free(b.x, b.z, 1.4)) { const y = put(KIT.shrine(), b, 'alp-shrine', 1.4); ctx.glow(b.x, y + 1.4, b.z, PAL.sodium, 1.6); } names.push('the shrine gate and its lantern row'); },
    lanterns(s, hd, off, ex) { let n = 0; for (let k = 0; k < ex.n; k++) { const q = at(s + k * ex.gap, hd, off); if (T.kind[q.i] >= 2 || !ctx.clear(q.x, q.z, 0.45, 0.5) || !free(q.x, q.z, 0.5)) continue; const y = put(KIT.lantern(), q, 'alp-lantern', 0.45, { sink: 0.05 }); ctx.glow(q.x, y + 1.57, q.z, [1, 0.72, 0.4], 1.5); ctx.pools.push([q.x, q.z, 6, 6, 0, 0.3, warm]); n++; } if (n) names.push('a row of stone lanterns'); },
    deer(s, hd, off) { const q = seek(s, hd, off, 0.8, 5, 6); if (!q) return; const y = ctx.ground(q.x, q.z, 0.6) - 0.03; const flip = R() < 0.5 ? 0 : Math.PI, cry = q.psi - Math.PI / 2 + flip, L = ctx.light(q.x, y + 1, q.z, 0, 0.6, 0); cards.push([q.x, y, q.z, cry, 2.3, 2.3, 'deer', [L[0] * 1.9, L[1] * 1.9, L[2] * 1.9], 0]); ctx.glow(q.x + Math.cos(cry) * 0.8, y + 1.62, q.z - Math.sin(cry) * 0.8, [0.75, 0.95, 0.6], 0.3); free.take(q.x, q.z, 1); ctx.placed.push({ x: q.x, z: q.z, r: 0.6, y0: y, what: 'alp-deer' }); if (!names.includes('deer at the treeline')) names.push('deer at the treeline'); },
    pulloff(s, hd, off) { // a gravel pull-off: two vans, a tent, a fire with its sparks, a table
      const q = seek(s, hd, off, 7.5, 2.4, 30); if (!q) return; const fx = Math.sin(q.ry), fz = Math.cos(q.ry), rx = Math.cos(q.ry), rz = -Math.sin(q.ry), g = ctx.ground(q.x, q.z, 7);
      const sub = (dr, df, r) => ({ x: q.x + rx * dr - fx * df, z: q.z + rz * dr - fz * df, ry: q.ry, psi: q.psi, i: q.i });
      put(KIT.van(Math.floor(R() * 3)), sub(-4.2, -1.5, 2.6), 'alp-van', 2.6, { ry: q.psi + 0.25, aoH: 1.4 }); put(KIT.van(Math.floor(R() * 3)), sub(4.4, -0.8, 2.6), 'alp-van', 2.6, { ry: q.psi - 0.4, aoH: 1.4 });
      put(KIT.tent(), sub(-1.2, 4.2, 1.8), 'alp-tent', 1.8, { ry: q.ry + 0.5 }); put(KIT.picnic(), sub(2.6, 3.6, 1.2), 'alp-table', 1.2);
      const f = sub(0.4, 1.2, 1); put(KIT.campfire(), f, 'alp-fire', 1, { sink: 0.03 });
      ctx.glow(f.x, g + 0.7, f.z, [1, 0.5, 0.15], 3.4, -1.2); ctx.pools.push([f.x, f.z, 13, 13, 0, 0.6, [1, 0.55, 0.22]]);
      for (let k = 0; k < 26; k++) sparks.push([f.x, g + 0.5, f.z, [1, 0.55, 0.15], 0.07, 1]); smoke.push([f.x, g + 0.9, f.z]);
      names.push('the scenic pull-off: camper vans, a tent, a campfire');
    },
    village(s, hd, off, ex) { // chalets along the road's edge, a chapel among them, woodsheds, rail fences
      let n = 0;
      for (let k = 0; k < ex.n; k++) { const ss = s + (ex.to - s) * (k + 0.5) / ex.n + (R() - 0.5) * 8, v = k % 3 === 2 ? 2 : k % 2, r = v === 1 ? 6.5 : 5, q = seek(ss, k % 2 ? hd : hand(ss, hd) * -1, 9 + R() * 8, r, 3, 10); if (!q) continue;
        const y = put(KIT.chalet(v), q, 'alp-chalet', r, { aoH: 3 }); for (const d of [0.45, 0.8]) free.take(q.x + Math.sin(q.ry) * r * 2 * d, q.z + Math.cos(q.ry) * r * 2 * d, r * 0.8); if (v !== 2) { ctx.glow(q.x + Math.sin(q.ry) * (v ? 3.8 : 2.8), y + 2.8, q.z + Math.cos(q.ry) * (v ? 3.8 : 2.8), PAL.sodium, 2.6); ctx.pools.push([q.x + Math.sin(q.ry) * 5, q.z + Math.cos(q.ry) * 5, 14, 12, 0, 0.34, warm]); if (R() < 0.7) smoke.push([q.x, y + (v ? 9 : 6.4), q.z]); } n++; }
      if (ex.chapel) { const q = seek(ex.chapel, hd, 20, 8, 3, 24); if (q) { const y = put(KIT.chapel(), q, 'alp-chapel', 8, { aoH: 5 }); for (const d of [8, 14]) free.take(q.x + Math.sin(q.ry) * d, q.z + Math.cos(q.ry) * d, 6); ctx.glow(q.x, y + 9, q.z + 0.01, PAL.sodium, 3.2); ctx.pools.push([q.x, q.z, 22, 22, 0, 0.3, warm]); names.push('the village chapel'); } }
      for (let ss = s; ss < ex.to; ss += 3.05) { const q = at(ss, hand(ss, hd) * -1, 2.6); if (T.kind[q.i] < 2 && AL.cutH[q.sg > 0 ? 0 : 1][q.i] < 0.5 && ctx.clear(q.x, q.z, 0.3, 0.4) && free(q.x, q.z, 0.2, 0)) S.add(KIT.railFence(3.05), q.x, h(q.x, q.z) - 0.1, q.z, q.psi + Math.PI / 2, 1, { aoH: 1 }); }
      if (n) names.push('the village edge: ' + n + ' chalets with lit windows');
    },
    culverts() { let n = 0; for (let s = 20; s < T.length; s += 58 + R() * 30) { const i = idx(s); for (const [q, sg] of [[0, 1], [1, -1]]) if (AL.cutH[q][i] > 3) { const c = at(s, sg, 2.9); if (ctx.clear(c.x, c.z, 1, 0.3)) { S.add(KIT.culvert(), c.x, h(c.x, c.z) - 0.2, c.z, c.ry, 1, { aoH: 1 }); n++; } } } },
    cairns() { for (let s = 640; s < 1200; s += 46 + R() * 30) { const q = seek(s, R() < 0.5 ? 1 : -1, 3 + R() * 5, 0.8, 4, 4); if (q) put(KIT.cairn(), q, 'alp-cairn', 0.8, { ry: R() * 6 }); } names.push('cairns up the alp'); },
    natarch(s, hd, off) { const q = seek(s, hd, off, 9, 12, 24); if (!q) return; const g = ctx.ground(q.x, q.z, 9) - 1.5; Rock.arch(F, { x: q.x, y: g, z: q.z, rot: q.psi + 0.3, span: 6.5, rise: 12, thick: 4, deep: 4.6, seed: s }); free.take(q.x, q.z, 10); ctx.placed.push({ x: q.x, z: q.z, r: 9, y0: g, what: 'alp-arch', skip: true }); names.push('the natural arch'); },
    spires() { // rock spires standing in the gorge, either hand of the bridge
      for (const G of ctx.gorges) for (const [a, m, ht, r] of [[34, 14, 30, 4.6], [58, -12, 24, 3.8], [-30, -13, 26, 4.2], [86, 9, 19, 3.4], [-62, 12, 21, 3.6]]) { const x = G.mx + G.ux * a * G.up + G.tx * m, z = G.mz + G.uz * a * G.up + G.tz * m, g = h(x, z); if (g > G.base - 12) continue; Rock.mass(F, { x, y: g - 2, z, rx: r, rz: r * 0.8, h: ht + 2, sides: 8, beds: 9, taper: 0.62, lean: [(R() - 0.5) * 3, (R() - 0.5) * 3], seed: a + G.mx, jag: 0.5 }); }
      names.push('rock spires in the gorge');
    },
    cablecar(s, hd, off, ex) { // a cable car's line over the road: pylons either hand, cabins riding it
      const i = idx(s), lx = T.tz[i], lz = -T.tx[i], up = AL.upL[i] > 0 ? 1 : -1, ends = [];
      for (const d of [-ex.lo, ex.hi]) { let ok = null; for (let t = 0; t < 10 && !ok; t++) { const dd = d + Math.sign(d) * t * 7, x = T.x[i] + lx * up * dd, z = T.z[i] + lz * up * dd; if (ctx.clear(x, z, 3.2, 2) && free(x, z, 3.2)) ok = { x, z, ry: Math.atan2(lx, lz) + Math.PI / 2, psi: 0 }; } if (!ok) return; ends.push(ok); }
      // the line must clear the road by a lorry's height and more wherever it crosses: the pylons grow until it does
      const gy = ends.map((q) => ctx.ground(q.x, q.z, 3.2) - 0.5), sag = 3.5; let H = 22, a, b;
      for (let pass = 0; pass < 2; pass++) {
        a = [ends[0].x, gy[0] + H + 0.5, ends[0].z]; b = [ends[1].x, gy[1] + H + 0.5, ends[1].z]; let low = 1e9;
        for (let t = 0; t <= 1; t += 0.02) { const px = a[0] + (b[0] - a[0]) * t, pz = a[2] + (b[2] - a[2]) * t, py = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, nr = ctx.nearRoad(px, pz, 2); if (nr && nr.d < T.half[nr.i] + 4) low = Math.min(low, py - 4.2 - T.y[nr.i]); }
        if (low >= 8) break; H += 8 - low;
      }
      ends.forEach((q, k) => { put(KIT.pylon(H), q, 'alp-pylon', 3.2, { aoH: 20, y: gy[k], sink: 0 }); ctx.placed[ctx.placed.length - 1].hangs = false; ctx.glow(q.x, gy[k] + H + 1.2, q.z, [1, 0.1, 0.05], 1.8, 0.7); });
      for (let t = 0.03; t < 1; t += 0.03) free.take(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, 5.5); // nothing tall grows under the line
      for (const off2 of [-1.75, 1.75]) { const ox = Math.cos(ends[0].ry) * off2, oz = -Math.sin(ends[0].ry) * off2; AL.cables.push([a[0] + ox, a[1], a[2] + oz, b[0] + ox, b[1], b[2] + oz, sag]); }
      movers.push({ kind: 'gondola', a, b, sag, ry: ends[0].ry, n: 2, speed: 0.022 }); names.push('the cable car crossing overhead');
    },
    trestle() { // a railway trestle across the gorge's lower arm, and a train on it
      for (const G of ctx.gorges) { const a = -150, y = G.base - 9, L = 26, n = 5; let ok = true; const pts = [];
        for (let k = 0; k < n; k++) { const m = (k - (n - 1) / 2) * L, x = G.mx + G.ux * G.up * a + G.tx * m, z = G.mz + G.uz * G.up * a + G.tz * m; pts.push([x, z]); if (ctx.edge(x, z) < 16) ok = false; }
        if (!ok) continue; const ry = Math.atan2(G.tz, G.tx) * -1;
        for (const [x, z] of pts) { S.add(KIT.bay(L, 5, 0, 5), x, y, z, ry, 1, { aoH: 1e6, tint: 1.7 }); }
        const e0 = [pts[0][0] + G.tx * 4, y + 0.2, pts[0][1] + G.tz * 4], e1 = [pts[n - 1][0] - G.tx * 4, y + 0.2, pts[n - 1][1] - G.tz * 4];
        movers.push({ kind: 'train', a: e0, b: e1, sag: 0, ry: Math.atan2(e1[0] - e0[0], e1[2] - e0[2]), n: 1, speed: 0.012, bounce: true }); names.push('the railway trestle and its train');
      }
    },
  };
  AL.cables = [];
  // the face carved over the mouth of the first tunnel (the mouth the lap comes to), its eyes lit
  if (AL.P.face) for (const TU of ctx.tunnels.slice(0, 1)) { const i = ((TU.a - 3) % T.n + T.n) % T.n, tx = T.tx[i], tz = T.tz[i], w = 2 * T.half[i] + 5.4, x = T.x[i] - tx * 1.3, z = T.z[i] - tz * 1.3, y = T.y[i] + 6.9;
    S.add(KIT.face(w), x, y, z, T.psi[i] + Math.PI, 1, { aoH: 1e6, tint: 1.6 }); for (const sx of [-1, 1]) ctx.glow(x + tz * sx * w * 0.24 - tx * 0.6, y + 3.6, z - tx * sx * w * 0.24 - tz * 0.6, [1, 0.6, 0.3], 1.7, -0.9);
    names.push('the face carved over the tunnel\'s mouth'); }
  // a torrent down the mountain's face where a straight looks straight at it (the falls seen head-on from the road).
  // Round 3: it runs in a bed of rock (boulders either side, a lip of rock at each drop), narrow and white where it
  // falls, wide and green where it pools, spray at the drops.
  AL.extraRocks = [];
  { let best = null;
    for (let s = 0; s < T.length; s += 20) { const i = idx(s); if (T.kind[i] >= 2 || Math.abs(T.curv ? T.curv[i] : 0) > 0.004) continue; const dx = T.tx[i], dz = T.tz[i], pts = []; let ok = true;
      for (let L = 300; L >= 46; L -= 4) { const x = T.x[i] + dx * (L + 40), z = T.z[i] + dz * (L + 40); if (ctx.edge(x, z) < 11) { ok = L < 90; break; } pts.push([x + Math.sin(L * 0.07) * 3.5 + Math.sin(L * 0.23) * 1.2, 0, z + Math.cos(L * 0.05) * 3.5, 1]); }
      if (!ok || pts.length < 30) continue; for (const q of pts) q[1] = h(q[0], q[2]); const rise = pts[0][1] - pts[pts.length - 1][1], near = pts[pts.length - 1][1] - T.y[i];
      if (rise > 34 && near > -4 && (!best || rise > best.rise)) best = { rise, pts, s }; }
    if (best) { const P2 = best.pts, drops = []; let lo = 1e9;
      for (let k = 0; k < P2.length; k++) { const q = P2[k]; lo = Math.min(lo, q[1]); q[1] = lo + 0.1; }
      for (let k = 0; k < P2.length; k++) { const q = P2[k], fall = k ? P2[k - 1][1] - q[1] : 0, steep = Math.min(1, fall / 2.2); q[3] = 2.3 - 1.5 * steep + 0.5 * Math.sin(k * 0.9); q[4] = 0.25 + 0.75 * steep; if (fall > 1.6) drops.push(k);
        for (const sd of [-1, 1]) if (R() < 0.8) { const a2 = P2[Math.max(0, k - 1)], tx2 = q[0] - a2[0], tz2 = q[2] - a2[2], l = Math.hypot(tx2, tz2) || 1, off2 = q[3] + 0.5 + R() * 1.4; AL.extraRocks.push([q[0] + tz2 / l * sd * off2, q[2] - tx2 / l * sd * off2, 0.6 + R() * R() * 1.8, 0.6 + R() * 0.5, 0.9]); }
        if (k % 3 === 0) free.take(q[0], q[2], 4.5); }
      Air.torrent(ctx, AL.air, P2);
      const spray = []; for (const k of drops.filter((d, n) => n % 2 === 0).slice(0, 7)) { const q = P2[k], up = P2[Math.max(0, k - 1)]; Rock.mass(F, { x: up[0], y: q[1] - 1.5, z: up[2], rx: 3.2 + R() * 1.5, rz: 2.6 + R(), h: up[1] - q[1] + 1.6, sides: 7, beds: 3, taper: 0.25, seed: k * 3.7 + 1, jag: 0.5 }); spray.push([q[0], q[1] + 0.6, q[2]]); }
      const e = P2[P2.length - 1]; spray.push([e[0], e[1] + 0.8, e[2]]);
      D.plumes(ctx, spray, { per: hi ? 8 : 4, height: 7, speed: 0.12, size: [1.5, 7], wind: [0.6, 0, 0.3], tint: [0.8, 0.84, 1], alpha: 0.2, name: 'torrent-spray' });
      names.push('the torrent down the mountain\'s face, head-on from the road at s ' + Math.round(best.s)); } }
  for (const [kind, s, hd, off, ex = {}] of MARKS[ctx.course.id] || []) if (K[kind]) K[kind](s, hd, off, ex);
  // the road's own life: delineator posts on the open hand, a kilometre stone every 200 m, snow poles on the alp,
  // rockfall fence posts over the cuts, pictogram signs
  const posts = [], poles = [], signs = { posts: [], faces: [] };
  for (let s = 6; s < T.length; s += 12) {
    const i = idx(s); if (T.kind[i] >= 2) continue; const b = AL.biome[i];
    for (const [q, sg] of [[0, 1], [1, -1]]) {
      const cut = AL.cutH[q][i], c = at(s, sg, 1.35); if (!ctx.clear(c.x, c.z, 0.2, 0.2)) continue;
      if (b === BIOME.alp && Math.round(s / 12) % 2 === 0) poles.push([c.x, c.z, 0, 1, null]);
      else if (cut < 0.5 && sg * AL.upL[i] < 0 && (b === BIOME.cliff || b === BIOME.gorge)) posts.push([c.x, c.z, c.ry, 1, null]);
      if (cut > 6 && Math.round(s / 12) % 3 === 0) { const f = at(s, sg, 6.2 + cut * 0.2), yb = h(f.x, f.z); S.add(KIT.fencePost(), f.x, Math.max(yb, T.y[i] + cut * 0.9) - 0.3, f.z, f.ry + Math.PI / 2, 1, { aoH: 3 }); }
    }
    if (Math.round(s / 12) % 17 === 3) { const c = at(s, 1, 1.5); if (ctx.clear(c.x, c.z, 0.3, 0.2) && free(c.x, c.z, 0.3)) S.add(KIT.kmStone(), c.x, h(c.x, c.z) - 0.05, c.z, c.ry, 1, { aoH: 0.6 }); }
  }
  D.place(ctx, 'alp-delineators', KIT.delineator(), posts, { audit: false, aoH: 1 }); D.place(ctx, 'snow-poles', P.snowPole(), poles, { audit: false, aoH: 2 });
  for (const zn of T.zones) { if (zn.peak < 1 / 45 || R() < 0.35) continue; D.roadSign(ctx, zn.s0 - 42, R() < 0.5 ? 1 : -1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs); }
  for (let s = 40; s < T.length; s += 170 + R() * 80) { const i = idx(s), b = AL.biome[i], cut = Math.max(AL.cutH[0][idx(s + 30)], AL.cutH[1][idx(s + 30)]); D.roadSign(ctx, s, R() < 0.5 ? 1 : -1, cut > 4 ? 4 : b === BIOME.forest || b === BIOME.hollow ? 3 : b === BIOME.alp ? 6 : 7, signs); }
  for (const B of ctx.bridges) D.roadSign(ctx, B.a * T.step - 44, 1, 5, signs);
  { let k = signs.posts.length - 1; for (let i = ctx.placed.length - 1; i >= 0 && k >= 0; i--) { const Q = ctx.placed[i]; if (Q.what !== 'road sign') continue; const d = Q.y0 - (ctx.ground(Q.x, Q.z, Q.r) - 0.02); if (d > 0) { Q.y0 -= d; signs.posts[k][5] -= d; signs.faces[k][1] -= d; } k--; } }
  D.place(ctx, 'sign-posts', P.signPost(), signs.posts, { audit: false, aoH: 2.4 }); D.signFaces(ctx, signs.faces);
  // what was stamped, the deer, the cables, the smoke, the sparks
  { const m = S.mesh('alp-marks'); if (m) D.add(ctx, m, 'kit', { reflect: true }); }
  if (cards.length) { const im = ART.cards(ctx, AL.foliage, cards, { n: 1, name: 'alp-deer' }); if (im) ctx.root.add(im); }
  if (AL.cables.length) D.cables(ctx, AL.cables, { name: 'alp-cables', width: 0.06, color: '#14161c', seg: 16 });
  if (smoke.length) D.plumes(ctx, smoke, { per: hi ? 10 : 6, height: 11, speed: 0.07, size: [1.2, 5.5], wind: [0.9, 0, 0.3], tint: [0.75, 0.78, 0.9], alpha: 0.22, name: 'chimney-smoke' });
  if (sparks.length) AL.sparks.push(...sparks);
  // what moves: cabins along their cable, the train along its trestle (one instanced draw each kind)
  for (const kind of ['gondola', 'train']) {
    const list = movers.filter((m) => m.kind === kind); if (!list.length) continue;
    const geo = kind === 'gondola' ? KIT.gondola() : KIT.train(), st = new Stamp(ctx); st.add(geo, 0, 0, 0, 0, 1, { aoH: kind === 'gondola' ? -1 : 1.5, lamp: 0 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(st.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(st.col, 3));
    const count = list.reduce((a, m) => a + m.n, 0), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), count), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1);
    const pose = (t) => { let k = 0; for (const M of list) for (let c = 0; c < M.n; c++) { let u = (t * M.speed + c / M.n) % 1, dir = 1; if (M.bounce) { const w = (t * M.speed) % 2; u = w < 1 ? w : 2 - w; dir = w < 1 ? 1 : -1; } else if (c % 2) { u = 1 - u; dir = -1; }
      const side = M.bounce ? 0 : (c % 2 ? -1.75 : 1.75), ox = Math.cos(M.ry) * side, oz = -Math.sin(M.ry) * side;
      p4.set(M.a[0] + (M.b[0] - M.a[0]) * u + ox, M.a[1] + (M.b[1] - M.a[1]) * u - Math.sin(u * Math.PI) * M.sag, M.a[2] + (M.b[2] - M.a[2]) * u + oz); e4.set(0, M.ry + (dir < 0 ? Math.PI : 0), 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); im.setMatrixAt(k++, m4); } im.instanceMatrix.needsUpdate = true; };
    pose(0); ctx.onFrame.push(pose); im.name = 'alp-' + kind; im.frustumCulled = false; D.add(ctx, im, 'kit', { reflect: false });
  }
  return names;
}
