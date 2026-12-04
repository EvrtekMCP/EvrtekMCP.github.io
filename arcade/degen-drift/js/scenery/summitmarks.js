// DEGEN DRIFT: what stands on the summit once (ruling 54 carried to the high alpine): each course's landmarks, placed
// along its lap where a driver sees them, and the road's own life (snow poles, fences, signs by pictogram, cairns).
// As alpinemarks.js does it: every static piece is stamped into ONE mesh with its light baked (one draw however many
// there are); what moves (the cable car's cabins) is a second, small instanced draw. Nothing stands on the road: every
// piece asks ctx.clear first, and everything is recorded in ctx.placed for the audit. The one thing over the road is
// the avalanche gallery: its wall and columns stand outside the rails, its roof 6.4 m over the lane.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as KIT from './summitkit.js?v=1.2.8';
import * as AK from './alpinekit.js?v=1.2.8';
import * as ART from './alpineart.js?v=1.2.8';
import * as Tree from './alpinetree.js?v=1.2.8';
import * as Rock from './alpinerock.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';
import { crag } from './summitrock.js?v=1.2.8';
import { icicles } from './summitice.js?v=1.2.8';
import { SB } from './summitalp.js?v=1.2.8';

// ---------------------------------------------------------------- stamping pieces into one lit mesh (alpinemarks.js's, with a mirror)
class Stamp {
  constructor(ctx) { this.ctx = ctx; this.pos = []; this.col = []; this.amb = [0, 0, 0]; this.L = [0, 0, 0]; }
  add(geo, x, y, z, ry = 0, s = 1, { aoH = 2, tint = 1, lamp = 0.6, sx = 1 } = {}) {
    const ctx = this.ctx, p = geo.attributes.position, nm = geo.attributes.normal, c = geo.attributes.color, e = geo.attributes.emit, cs = Math.cos(ry), sn = Math.sin(ry), b0 = this.pos.length;
    ctx.lampsAt(x, y + 1.5, z, 0, 0.4, 0, this.L);
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i) * s * sx, ly = p.getY(i) * s, lz = p.getZ(i) * s, nx = nm.getX(i) * sx, ny = nm.getY(i), nz = nm.getZ(i);
      this.pos.push(x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs);
      ctx.ambientN(nx * cs + nz * sn, ny, -nx * sn + nz * cs, this.amb);
      const ao = 0.5 + 0.5 * Math.min(1, Math.max(0, ly / aoH)), em = e ? e.getX(i) : 0;
      for (let q = 0; q < 3; q++) this.col.push(c.array[i * 3 + q] * (((this.amb[q] * 1.3 + 0.06) * ao + this.L[q] * lamp) * (1 - em) * tint + em * 1.7));
    }
    if (sx < 0) for (let k = b0; k < this.pos.length; k += 9) for (let q = 0; q < 3; q++) { let t = this.pos[k + 3 + q]; this.pos[k + 3 + q] = this.pos[k + 6 + q]; this.pos[k + 6 + q] = t; t = this.col[k + 3 + q]; this.col[k + 3 + q] = this.col[k + 6 + q]; this.col[k + 6 + q] = t; } // (a mirrored piece: its triangles turned back to face out)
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
  'frostline-pass': [
    ['hospice', 78, 'up', 17], ['arch', 132, 'down', 7], ['groomer', 262, 'down', 6], ['exploder', 520, 'up', 30], ['exploder', 1600, 'up', 28],
    ['barriers', 690, 'up', 0, { to: 1190 }], ['fences', 650, 0, 0, { to: 1215, n: 9 }], ['cross', 1296, 'up', 38], ['hut', 1392, 'down', 15], ['flags', 1420, 'down', 9, { n: 4 }],
    ['gallery', 1694, 0, 0, { to: 1748 }], ['cairns', 1215, 0, 0, { to: 1470 }],
  ],
  'skyline-ridge': [
    ['hut', 168, 'up', 15], ['fences', 20, 0, 0, { to: 300, n: 6 }], ['cross', 700, 1, 24], ['cairns', 300, 0, 0, { to: 830 }], ['exploder', 1190, 'up', 30],
    ['flags', 1490, 'up', 9, { n: 5 }], ['radome', 1636, 'up', 26], ['weather', 1600, 'up', 12], ['cairns', 1700, 0, 0, { to: 2040 }],
  ],
  'three-knives': [
    ['blade', 126, 0, 46, { h: 78, crest: 0.22 }], ['blade', 702, 0, 44, { h: 64, crest: 0.42 }], ['blade', 1275, 0, 48, { h: 92, crest: 0.3 }], ['hut', 440, 'down', 15], ['barriers', 830, 'up', 0, { to: 1150 }],
    ['station', 962, 'down', 15], ['cross', 1345, 'up', 22], ['flags', 1190, 'down', 8, { n: 4 }], ['fences', 1380, 0, 0, { to: 1760, n: 7 }], ['cairns', 1360, 0, 0, { to: 1764 }],
  ],
  'cloudbreak-crown': [
    ['arch', 66, 'down', 7], ['hospice', 122, 'up', 17], ['groomer', 318, 'down', 6], ['fences', 225, 0, 0, { to: 420, n: 5 }], ['exploder', 620, 'up', 30],
    ['gallery', 742, 0, 0, { to: 802 }], ['barriers', 1000, 'down', 0, { to: 1420 }], ['cairns', 1440, 0, 0, { to: 1830 }], ['cross', 1786, 'up', 34], ['flags', 1846, 'down', 9, { n: 5 }],
    ['observatory', 1884, 'up', 24], ['radome', 1975, 'up', 30], ['weather', 1930, 'up', 12], ['station', 2215, 'down', 15], ['exploder', 2420, 'up', 28], ['hut', 2566, 'down', 15],
    ['fences', 2640, 0, 0, { to: 2940, n: 6 }],
  ],
};
const idx = (T, s) => Math.floor(T.wrapS(s) / T.step) % T.n;
const WARM = [1, 0.72, 0.42];
// the gallery's lamps: one every second bay, under the roof on the uphill wall
const galleryLamps = (T, AL, s0, s1) => { const out = []; for (let s = s0 + 3; s < s1; s += 12) { const i = idx(T, s), up = AL.upL[i] > 0 ? 1 : -1, p = T.point(s, up * (T.half[i] - 0.4)); out.push([p[0], T.y[i] + 5.9, p[2]]); } return out; };

// where a mark's lamps stand, before the land exists (the world bakes them)
export function lamps(ctx) {
  const T = ctx.track, AL = ctx.alp, out = [];
  const at = (s, hand, off) => { const i = idx(T, s), sg = hand === 'up' ? (AL.upL[i] > 0 ? 1 : -1) : hand === 'down' ? (AL.upL[i] > 0 ? -1 : 1) : hand, p = T.point(s, sg * (T.half[i] + 0.6 + off)); return [p[0], T.y[i], p[2]]; };
  for (const [kind, s, hand, off, ex = {}] of MARKS[ctx.course.id] || []) {
    if (kind === 'hut' || kind === 'hospice') { const p = at(s, hand, off - 4); out.push([p[0], p[1] + 3, p[2], WARM, 0.9, 11]); } // (their own forecourt, not the lane: on the lane a lamp whitens the tyre smoke)
    if (kind === 'station' || kind === 'observatory' || kind === 'radome') { const p = at(s, hand, off - 5); out.push([p[0], p[1] + 4, p[2], WARM, 0.9, 16]); }
    if (kind === 'groomer') { const p = at(s, hand, off + 1); out.push([p[0], p[1] + 2.5, p[2], [1, 0.95, 0.8], 0.9, 7]); }
    if (kind === 'arch') { const p = at(s, hand, off + 1); out.push([p[0], p[1] + 5, p[2], WARM, 0.6, 6.5]); }
    if (kind === 'gallery') for (const p of galleryLamps(T, AL, s, ex.to)) out.push([p[0], p[1], p[2], [1, 0.65, 0.3], 1.25, 14]);
  }
  for (const L of out) ctx.lamps.push({ x: L[0], y: L[1], z: L[2], r: L[3][0], g: L[3][1], b: L[3][2], i: L[4], range: L[5] });
}

// free: detail.js occupancy; F: the rock's faces; I: the ice's
export function build(ctx, { free, F, I }) {
  const T = ctx.track, AL = ctx.alp, R = ctx.R2, h = ctx.hAt, S = new Stamp(ctx), hi = ctx.tier >= 2, PAL = ctx.PAL, names = [], smoke = [], flagsOut = [], cables = [], movers = [], n = T.n;
  const hand = (s, hd) => { const i = idx(T, s); return hd === 'up' ? (AL.upL[i] > 0 ? 1 : -1) : hd === 'down' ? (AL.upL[i] > 0 ? -1 : 1) : hd; };
  const at = (s, hd, off) => { const i = idx(T, s), sg = hand(s, hd), p = T.point(s, sg * (T.half[i] + 0.6 + off)); return { x: p[0], z: p[2], i, sg, psi: T.psi[i], ry: T.psi[i] + (sg > 0 ? -Math.PI / 2 : Math.PI / 2) }; }; // ry: facing the road
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  const seek = (s, hd, off, r, maxSlope = 3.5, tries = 16) => { for (let t = 0; t < tries; t++) { const q = at(s + (t ? (R() - 0.5) * 30 * Math.ceil(t / 4) : 0), hd, off + (t ? R() * 6 * Math.ceil(t / 5) : 0)); if (ctx.clear(q.x, q.z, r, 1.5) && free(q.x, q.z, r) && flat(q.x, q.z, r) < maxSlope * r / 3 && ctx.edge(q.x, q.z) > r + 1.5) return q; } return null; };
  const put = (geo, q, name, r, o = {}) => { const y = (o.y ?? ctx.ground(q.x, q.z, r)) - (o.sink ?? 0.15); S.add(geo, q.x, y, q.z, o.ry ?? q.ry, o.s || 1, o); free.take(q.x, q.z, r); ctx.placed.push({ x: q.x, z: q.z, r, y0: y, what: name, hangs: o.y !== undefined }); return y; };
  // a point of a piece in the world: (lx, lz) in its own frame, turned ry
  const loc = (q, ry, lx, lz) => [q.x + lx * Math.cos(ry) + lz * Math.sin(ry), q.z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  AL.noBank = new Uint8Array(n);
  const K = {
    hut(s, hd, off) { const q = seek(s, hd, off, 7.5, 3.2, 24); if (!q) return; const y = put(KIT.hut(), q, 'smt-hut', 7.5, { aoH: 3 }), d = loc(q, q.ry, 0.9, 4), c = loc(q, q.ry, 2.8, -1), m = loc(q, q.ry, 6.6, 2.4);
      ctx.glow(d[0], y + 3, d[1], PAL.sodium, 3); ctx.pools.push([q.x + Math.sin(q.ry) * 7, q.z + Math.cos(q.ry) * 7, 18, 14, q.ry, 0.4, WARM]); smoke.push([c[0], y + 10.2, c[1]]);
      flagsOut.push([m[0], y + 7.4, m[1], 0.4, 1.5, 0.95, new THREE.Color('#c8281e')]); names.push('the mountain hut: lit windows, chimney smoke, its flag'); },
    hospice(s, hd, off) { const q = seek(s, hd, off, 12.5, 3, 30); if (!q) return; const y = put(KIT.hospice(), q, 'smt-hospice', 12.5, { aoH: 5 });
      for (const sx of [-1.9, 1.9]) { const d = loc(q, q.ry, sx, 7.4); ctx.glow(d[0], y + 2.9, d[1], PAL.sodium, 2.4); } ctx.pools.push([q.x + Math.sin(q.ry) * 9, q.z + Math.cos(q.ry) * 9, 26, 16, q.ry, 0.4, WARM]); names.push('the pass hospice'); },
    arch(s, hd, off) { const q = seek(s, hd, off, 4.8, 3, 24); if (!q) return; const y = put(KIT.stoneArch(), q, 'smt-arch', 4.8, { ry: q.psi, aoH: 4 }); ctx.glow(q.x, y + 6.3, q.z, WARM, 2.2); ctx.pools.push([q.x, q.z, 9, 9, 0, 0.34, WARM]); names.push('the stone arch'); },
    cross(s, hd, off) { // on a rock of its own
      const q = seek(s, hd, off, 6, 12, 24); if (!q) return; const g = ctx.ground(q.x, q.z, 6), ht = 9 + R() * 3;
      Rock.mass(F, { x: q.x, y: g - 3, z: q.z, rx: 6.2, rz: 5, h: ht + 3, sides: 9, taper: 0.32, seed: s }); crag(F, { x: q.x + 6, y: g - 3, z: q.z - 3, rx: 4, rz: 7, h: ht * 0.75 + 3, crest: 0.3, seed: s + 1, rot: s });
      put(KIT.cross(6), q, 'smt-cross', 5, { y: g + ht - 0.5, sink: 0, aoH: 6, tint: 1.25 }); names.push('the summit cross on its rock');
    },
    radome(s, hd, off) { const q = seek(s, hd, off, 9, 5, 30); if (!q) return; const y = put(KIT.radome(), q, 'smt-radome', 9, { aoH: 8 }); ctx.glow(q.x, y + 9 + 5.2 * 1.82 + 0.4, q.z, [1, 0.08, 0.04], 3.4, 0.5); ctx.pools.push([q.x + Math.sin(q.ry) * 6, q.z + Math.cos(q.ry) * 6, 16, 16, 0, 0.3, WARM]); names.push('the radar dome'); },
    observatory(s, hd, off) { const q = seek(s, hd, off, 14, 4, 34); if (!q) return; const y = put(KIT.observatory(), q, 'smt-observatory', 14, { aoH: 7 });
      for (let k = 0; k < 5; k++) ctx.glow(q.x + Math.sin(q.ry) * (7.6 - k * 1.5), y + 8.5 + k * 1.5, q.z + Math.cos(q.ry) * (7.6 - k * 1.5), [1, 0.8, 0.55], 2.2);
      ctx.glow(q.x - Math.sin(q.ry), y + 15.6, q.z - Math.cos(q.ry), [1, 0.08, 0.04], 2.6, 0.6); ctx.pools.push([q.x + Math.sin(q.ry) * 10, q.z + Math.cos(q.ry) * 10, 20, 14, q.ry, 0.3, WARM]); names.push('the observatory, its slit open and lit'); },
    station(s, hd, off) { // the cable car's top station: its mouth to the valley, the line going down into the cloud
      const q = seek(s, hd, off, 11.5, 4, 34); if (!q) return; const ry = q.ry + Math.PI, y = put(KIT.station(), q, 'smt-station', 11.5, { ry, aoH: 6 }), dx = Math.sin(ry), dz = Math.cos(ry);
      const a = [q.x + dx * 11.6, y + 8.4, q.z + dz * 11.6], L = 330, b = [a[0] + dx * L, AL.air.sea - 14, a[2] + dz * L], sag = 9;
      for (const t of [0.24, 0.52]) { const px = a[0] + (b[0] - a[0]) * t, pz = a[2] + (b[2] - a[2]) * t, cy = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, g = ctx.ground(px, pz, 3.2) - 0.5, H = cy - g - 0.6; if (H < 5 || H > 46 || !ctx.clear(px, pz, 3.2, 2) || !free(px, pz, 3.2)) continue; S.add(AK.pylon(H), px, g, pz, ry + Math.PI / 2, 1, { aoH: 20 }); free.take(px, pz, 3.2); ctx.placed.push({ x: px, z: pz, r: 3.2, y0: g, what: 'smt-pylon' }); ctx.glow(px, g + H + 1.2, pz, [1, 0.1, 0.05], 1.8, 0.7); }
      for (const o2 of [-1.75, 1.75]) { const ox = Math.cos(ry) * o2, oz = -Math.sin(ry) * o2; cables.push([a[0] + ox, a[1], a[2] + oz, b[0] + ox, b[1], b[2] + oz, sag]); }
      movers.push({ a, b, sag, ry, n: 3, speed: 0.016 }); ctx.pools.push([q.x - dx * 9, q.z - dz * 9, 22, 16, ry, 0.34, WARM]); ctx.glow(q.x + dx * 7, y + 8.6, q.z + dz * 7, [1, 0.85, 0.6], 3.2);
      names.push('the cable car\'s top station, its cabins going down into the cloud');
    },
    groomer(s, hd, off) { const q = seek(s, hd, off, 3.6, 2.4, 30); if (!q) return; const ry = q.psi + (R() - 0.5) * 0.7, y = put(KIT.groomer(), q, 'smt-groomer', 3.6, { ry, aoH: 1.5 });
      for (const sx of [-0.8, 0.8]) { const d = loc(q, ry, sx, 1.9); ctx.glow(d[0], y + 3.56, d[1], [1, 0.95, 0.8], 1.8); } ctx.glow(q.x, y + 3.75, q.z, [1, 0.6, 0.1], 1.6, 1.3);
      const f2 = loc(q, ry, 0, 8); ctx.pools.push([f2[0], f2[1], 12, 9, ry, 0.42, [1, 0.95, 0.8]]); names.push('a snow groomer, parked'); },
    exploder(s, hd, off) { const q = seek(s, hd, off, 1.2, 14, 16); if (!q) return; const y = put(KIT.exploder(), q, 'smt-exploder', 1.2, { aoH: 4, sink: 0.4 }); ctx.glow(q.x, y + 6.3, q.z, [1, 0.1, 0.05], 1.4, 0.9); if (!names.includes('avalanche masts over the couloirs')) names.push('avalanche masts over the couloirs'); },
    weather(s, hd, off) { const q = seek(s, hd, off, 1.2, 4, 16); if (!q) return; D.movers(ctx, 'weather-mast', P.weatherMast(), [[q.x, q.z, R() * 6.28, 1, null]], (tt) => [0, tt * 7, 0], { aoH: 3 }); ctx.glow(q.x, ctx.ground(q.x, q.z, 0.5) + 6.1, q.z, [1, 0.1, 0.05], 1.6, 0.9); free.take(q.x, q.z, 1.2); },
    barriers(s, hd, off, ex) { // rows of steel snow bridges across the slope, staggered
      let cnt = 0; const geo = KIT.barrier();
      for (const [e, ph] of [[15, 0], [25, 4.5], [36, 1.5], [49, 6], [63, 3]].slice(0, hi ? 5 : 3)) for (let ss = s + ph; ss < ex.to; ss += 8.6 + (e > 30 ? 3 : 0)) {
        const q = at(ss, hd, e); if (ctx.edge(q.x, q.z) < e * 0.75 || !ctx.clear(q.x, q.z, 3.4, 3) || !free(q.x, q.z, 3.3)) continue; const st = flat(q.x, q.z, 3.4); if (st < 1.2 || st > 9 || R() < 0.12) continue;
        const y = ctx.ground(q.x, q.z, 1.6) - 0.25; S.add(geo, q.x, y, q.z, q.ry + Math.PI * (hd === 'down' ? 0 : 1), 1, { aoH: 3 }); free.take(q.x, q.z, 3.3); ctx.placed.push({ x: q.x, z: q.z, r: 3.3, y0: y, what: 'smt-barrier', skip: true }); cnt++;
      }
      if (cnt) names.push(cnt + ' avalanche barriers in rows across the slope');
    },
    fences(s, hd, off, ex) { const out = []; for (let k = 0; k < ex.n * 6 && out.length < ex.n; k++) { const ss = s + R() * (ex.to - s), q = at(ss, R() < 0.5 ? 1 : -1, 7 + R() * 22); if (!ctx.clear(q.x, q.z, 3.2, 2) || !free(q.x, q.z, 3.3) || flat(q.x, q.z, 3) > 2.6 || ctx.edge(q.x, q.z) < 6) continue; free.take(q.x, q.z, 3.3); out.push([q.x, q.z, q.psi + (R() - 0.5) * 0.5, 1, null]); } D.place(ctx, 'snow-fences', P.snowFence(), out, { aoH: 1.6 }); },
    cairns(s, hd, off, ex) { let c = 0; for (let ss = s + 20; ss < ex.to; ss += 52 + R() * 40) { const q = seek(ss, R() < 0.5 ? 1 : -1, 3.2 + R() * 5, 0.8, 4, 4); if (q) { put(AK.cairn(), q, 'smt-cairn', 0.8, { ry: R() * 6 }); c++; } } if (c && !names.includes('cairns along the way')) names.push('cairns along the way'); },
    flags(s, hd, off, ex) { // lines of small flags from a mast out to stones on the ground, in five colours
      const q = seek(s, hd, off, 1.4, 5, 20); if (!q) return; const y = put(KIT.flagMast(5.2), q, 'smt-flagmast', 1.2, { sink: 0.2 }), cols = ['#2f5fc8', '#e6e6ea', '#c8281e', '#2f9a4a', '#e0b020'].map((c) => new THREE.Color(c));
      for (let k = 0; k < ex.n; k++) { const a = k / ex.n * 6.283 + s, len = 8.5 + R() * 4.5, ex2 = q.x + Math.cos(a) * len, ez = q.z + Math.sin(a) * len; if (ctx.edge(ex2, ez) < 0.8) continue; const ey = h(ex2, ez) + 0.5, sag = 0.5;
        cables.push([q.x, y + 5, q.z, ex2, ey, ez, sag]);
        for (let m = 1, N = Math.floor(len / 0.62); m < N; m++) { const t = m / N; flagsOut.push([q.x + (ex2 - q.x) * t, y + 5 + (ey - y - 5) * t - Math.sin(t * Math.PI) * sag, q.z + (ez - q.z) * t, -a + 0.2, 0.46, 0.36, cols[(m + k) % 5]]); } }
      names.push('lines of flags on the wind');
    },
    blade(s, hd, off, ex) { // a blade of rock beyond a hairpin's tip, along the ridge the road came out on
      const i = idx(T, s), cv = T.curv ? T.curv[i] : 0, g2 = cv > 0 ? -1 : 1, lx = T.tz[i] * g2, lz = -T.tx[i] * g2; // (the outside of the bend)
      let p = T.point(s, g2 * (T.half[i] + off)); if (ctx.edge(p[0], p[2]) < off * 0.7) { p = T.point(s, -g2 * (T.half[i] + off)); if (ctx.edge(p[0], p[2]) < off * 0.7) return; }
      const x = p[0], z = p[2], y = ctx.ground(x, z, 14) - 6, rot = Math.atan2(-T.tx[i], T.tz[i]); // its long axis across the way the road came: seen side on, a fin
      crag(F, { x, y, z, rx: 8, rz: 27, h: ex.h + 6, sides: 15, beds: 14, crest: ex.crest ?? 0.3, rot, seed: s * 0.13, lean: [lx * 9, lz * 9] });
      crag(F, { x: x + lx * 30 + T.tx[i] * 16, y: y - 4, z: z + lz * 30 + T.tz[i] * 16, rx: 6, rz: 17, h: ex.h * 0.5, sides: 13, beds: 8, crest: 0.4, rot: rot + 0.4, seed: s * 0.29 });
      free.take(x, z, 26); ctx.placed.push({ x, z, r: 20, y0: y, what: 'smt-blade', skip: true }); if (!names.includes('the three knives: a blade of rock beyond each hairpin')) names.push('the three knives: a blade of rock beyond each hairpin');
    },
    gallery(s, hd, off, ex) { // an avalanche gallery over the road: bays of 6 m following it, a portal at each end with icicles
      const L = 6, nb = Math.round((ex.to - s) / L);
      for (let v = Math.max(0, idx(T, s) - 4); v <= idx(T, ex.to) + 4; v++) AL.noBank[v % n] = 1;
      for (let b = 0; b < nb; b++) { const sm = s + (b + 0.5) * L, i = idx(T, sm), c = T.point(sm, 0), up = AL.upL[i] > 0 ? 1 : -1, w = 2 * (T.half[i] + 1.3);
        S.add(KIT.galleryBay(w, L + 0.06, b % 2 === 0), c[0], T.y[i], c[2], T.psi[i], 1, { aoH: 1e6, sx: up > 0 ? -1 : 1, tint: 1.1, lamp: 0.9 });
        for (const g2 of [1, -1]) { const f2 = T.point(sm, g2 * (T.half[i] + 1.65)); free.take(f2[0], f2[2], 1.2); ctx.placed.push({ x: f2[0], z: f2[2], r: 0.4, y0: ctx.ground(f2[0], f2[2], 0.4) - 0.1, what: 'smt-gallery' }); } }
      for (const p of galleryLamps(T, AL, s, ex.to)) ctx.glow(p[0], p[1] - 0.2, p[2], [1, 0.65, 0.3], 2.4);
      for (const [se, face] of [[s, Math.PI], [ex.to, 0]]) { const i = idx(T, se), c = T.point(se, 0), w = 2 * (T.half[i] + 1.3), y = T.y[i];
        S.add(KIT.galleryPortal(w), c[0], y, c[2], T.psi[i] + face, 1, { aoH: 1e6, tint: 1.15 });
        const a = T.point(se + (face ? -0.55 : 0.55), w / 2), b2 = T.point(se + (face ? -0.55 : 0.55), -w / 2); icicles(I, [a[0], y + 5.95, a[2]], [b2[0], y + 5.95, b2[2]], hi ? 22 : 12, 1.5, se); }
      names.push('the avalanche gallery over the road, icicles at its mouths (' + nb + ' bays from s ' + s + ')');
    },
  };
  for (const [kind, s, hd, off, ex = {}] of MARKS[ctx.course.id] || []) if (K[kind]) K[kind](s, hd, off, ex);
  // the road's own life: a snow pole every 11 m on both hands (red and white, a reflector's glint on every second),
  // a kilometre stone now and then, signs by pictogram (the bends, ice, the grade, falling rock under the cuts)
  const poles = [], signs = { posts: [], faces: [] };
  for (let s = 6; s < T.length; s += 11) {
    const i = idx(T, s); if (AL.noBank[i]) continue;
    for (const sg of [1, -1]) { const q = at(s, sg, 0.95); if (!ctx.clear(q.x, q.z, 0.1, 0.25) || !free(q.x, q.z, 0.2, 0.1)) continue; const y = h(q.x, q.z) - 0.2; poles.push([q.x, q.z, 0, 1, null, y]); if (Math.round(s / 11) % 2 === 0) ctx.glow(q.x, y + 2.3, q.z, sg > 0 ? [1, 0.25, 0.15] : [1, 0.85, 0.6], 0.7); }
    if (Math.round(s / 11) % 19 === 4) { const c = at(s, 1, 1.7); if (ctx.clear(c.x, c.z, 0.3, 0.2) && free(c.x, c.z, 0.3)) { S.add(AK.kmStone(), c.x, h(c.x, c.z) - 0.05, c.z, c.ry, 1, { aoH: 0.6 }); free.take(c.x, c.z, 0.4); } }
  }
  D.place(ctx, 'snow-poles', P.snowPole(), poles, { audit: false, aoH: 2 });
  for (const zn of T.zones) { if (zn.peak < 1 / 45 || R() < 0.4 || AL.noBank[idx(T, zn.s0 - 42)]) continue; D.roadSign(ctx, zn.s0 - 42, R() < 0.5 ? 1 : -1, zn.hairpin ? 2 : zn.side > 0 ? 0 : 1, signs); }
  for (let s = 60; s < T.length; s += 190 + R() * 90) { const i = idx(T, s + 30); if (AL.noBank[idx(T, s)]) continue; D.roadSign(ctx, s, R() < 0.5 ? 1 : -1, Math.max(AL.cutH[0][i], AL.cutH[1][i]) > 4 ? 4 : R() < 0.5 ? 5 : 6, signs); }
  { let k = signs.posts.length - 1; for (let i = ctx.placed.length - 1; i >= 0 && k >= 0; i--) { const Q = ctx.placed[i]; if (Q.what !== 'road sign') continue; const d = Q.y0 - (ctx.ground(Q.x, Q.z, Q.r) - 0.02); if (d > 0) { Q.y0 -= d; signs.posts[k][5] -= d; signs.faces[k][1] -= d; } k--; } } // (a sign stands on the lowest ground under it)
  D.place(ctx, 'sign-posts', P.signPost(), signs.posts, { audit: false, aoH: 2.4 }); D.signFaces(ctx, signs.faces);
  // what was stamped, the cables, the smoke, the flags, the cabins
  { const m = S.mesh('smt-marks'); if (m) D.add(ctx, m, 'kit', { reflect: true }); }
  if (cables.length) D.cables(ctx, cables, { name: 'smt-cables', width: 0.06, color: '#14161c', seg: 16 });
  if (smoke.length) D.plumes(ctx, smoke, { per: hi ? 10 : 6, height: 12, speed: 0.08, size: [1.2, 6], wind: [2.2, 0, 0.8], tint: [0.8, 0.8, 0.95], alpha: 0.24, name: 'chimney-smoke' });
  if (flagsOut.length) D.flags(ctx, flagsOut, { name: 'smt-flags', gust: 1.5 });
  if (movers.length) {
    const st = new Stamp(ctx); st.add(AK.gondola(), 0, 0, 0, 0, 1, { aoH: -1, lamp: 0 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(st.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(st.col, 3));
    const count = movers.reduce((a, m) => a + m.n, 0), im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), count), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1);
    const pose = (t) => { let k = 0; for (const M of movers) for (let c = 0; c < M.n; c++) { let u = (t * M.speed + c / M.n) % 1, dir = 1; if (c % 2) { u = 1 - u; dir = -1; }
      const side = c % 2 ? -1.75 : 1.75, ox = Math.cos(M.ry) * side, oz = -Math.sin(M.ry) * side;
      p4.set(M.a[0] + (M.b[0] - M.a[0]) * u + ox, M.a[1] + (M.b[1] - M.a[1]) * u - Math.sin(u * Math.PI) * M.sag, M.a[2] + (M.b[2] - M.a[2]) * u + oz); e4.set(0, M.ry + (dir < 0 ? Math.PI : 0), 0); q4.setFromEuler(e4); m4.compose(p4, q4, s4); im.setMatrixAt(k++, m4); } im.instanceMatrix.needsUpdate = true; };
    pose(0); ctx.onFrame.push(pose); im.name = 'smt-gondola'; im.frustumCulled = false; D.add(ctx, im, 'kit', { reflect: false });
  }
  return names;
}

// ---------------------------------------------------------------- what grows: at the tree line only
// Dwarf firs under snow, young larch and juniper, heather and sedge between them: under the course's tree line and in
// its tree-line stretches, thinning to nothing as the road climbs. Cards from the mountain's atlas (one draw for the
// trees, one for the undergrowth); on the high tier the firs and larches by the road are built (alpinetree.js).
export function treeline(ctx, { free }) {
  const AL = ctx.alp, T = ctx.track, A = AL.air, hi = ctx.tier >= 2, R = ctx.R2, h = ctx.hAt, L = [0, 0, 0];
  if (A.treeTop < ctx.bbox.minY) return 0; // (a course wholly above the trees pays nothing for them)
  const atlas = ART.atlas(ctx, hi ? 2048 : 1024), mat = ART.foliageMaterial(ctx, atlas.tex, A, { mistRead: false, size: hi ? 2048 : 1024 }), trees = [], under = [], solid = {};
  const light = (x, y, z, ht, k = 1.6) => { ctx.light(x, y + ht * 0.5, z, 0, 0.6, 0, L, ctx.sunVis(x, y + ht * 0.6, z) * 0.6 + 0.4); const v = k * (0.85 + R() * 0.3); return [L[0] * v, L[1] * v, L[2] * v]; };
  const steep = (x, z) => Math.abs(h(x + 4, z) - h(x - 4, z)) + Math.abs(h(x, z + 4) - h(x, z - 4));
  for (let s = 0; s < T.length; s += hi ? 1.6 : 2.8) {
    const i = idx(T, s); if (AL.biome[i] !== SB.treeline && AL.biome[i] !== SB.pass) continue;
    for (const sg of [1, -1]) for (const [e0, e1] of [[3, 10], [10, 24], [24, 46], [46, 80], [80, 130]]) {
      const e = e0 + R() * (e1 - e0), p = T.point(s + (R() - 0.5) * 3, sg * (T.half[i] + 0.6 + e)), x = p[0], z = p[2], te = ctx.edge(x, z); if (te < e * 0.7 || te < 2.6) continue;
      const y0 = h(x, z), thin = 1 - Math.min(1, Math.max(0, (y0 - (A.treeTop - 14)) / 16)); if (R() > thin * (AL.biome[i] === SB.pass ? 0.3 : 0.62) || steep(x, z) > 7) continue;
      const r0 = R(), kind = r0 < 0.5 ? 'fir' : r0 < 0.72 ? 'sapling' : r0 < 0.86 ? 'young' : 'juniper', ht = kind === 'fir' ? 3.5 + R() * R() * 7 : kind === 'juniper' ? 2 + R() * 2.5 : 1.8 + R() * 3.4, r = Math.max(0.25, ht * 0.05);
      if (te < ht * 0.2 + 1.4 || !ctx.clear(x, z, r, 0.9) || !free(x, z, r + 0.5)) continue;
      const y = ctx.ground(x, z, r) - 0.2, tn = light(x, y, z, ht); free.take(x, z, r);
      ctx.placed.push({ x, z, r, y0: y, what: 'smt-' + kind, skip: te > 90 });
      if (hi && te < 34 && (kind === 'fir' || kind === 'sapling') && ht > 2.6) { (solid[(kind === 'fir' ? 'fir' : 'larch') + (R() < 0.5 ? 1 : 2)] ||= []).push([x, y, z, R() * 6.28, ht, tn]); continue; }
      trees.push([x, y, z, R() * 3.14, ht * (kind === 'juniper' ? 1 : 0.5) * (0.9 + R() * 0.2), ht, kind, tn, ht * 0.014]);
    }
    for (const sg of [1, -1]) { if (R() < 0.5) continue; const e = 2.2 + R() * R() * 14, p = T.point(s, sg * (T.half[i] + 0.6 + e)), x = p[0], z = p[2]; if (ctx.edge(x, z) < 1.6 || !free(x, z, 0.3, 0.1) || steep(x, z) > 6 || h(x, z) > A.treeTop) continue; const kind = R() < 0.5 ? 'heather' : R() < 0.6 ? 'sedge' : 'grass', ht = 0.4 + R() * 0.5, y = h(x, z); under.push([x, y - 0.05, z, R() * 3.14, ht * 1.2, ht, kind, light(x, y, z, ht, 1.4), ht * 0.05]); }
  }
  let built = 0; { const keys = Object.keys(solid); if (keys.length) { const tm = Tree.treeMaterial(ctx, Tree.boughs(ctx), A); for (const k of keys) { Tree.plant(ctx, k.slice(0, -1), Number(k.slice(-1)), solid[k], tm); built += solid[k].length; } } }
  const low = mat.clone(); low.uniforms = mat.uniforms; low.defines = { UNDER: 1 };
  for (const [items, nn, name, m] of [[trees, 3, 'smt-trees', mat], [under, 2, 'smt-under', low]]) { const im = ART.cards(ctx, m, items, { n: nn, name }); if (im) ctx.root.add(im); }
  return trees.length + built;
}
