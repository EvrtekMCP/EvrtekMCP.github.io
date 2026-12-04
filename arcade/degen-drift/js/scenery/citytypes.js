// DEGEN DRIFT: a city of different buildings (11-30 round 2; Evrtek on round 1: "A city has more diversity in the
// buildings... Create more awesomeness"). Every tower was the same box with a grid of windows. Here each lot near the
// road gets a building of a TYPE, with its own massing, material, window system and ground floor, chosen by the
// DISTRICT the lap is passing through (the entertainment strip, the financial towers, the old town, the industrial
// edge, the park), with a few one-off landmarks a player can name (the clock tower, the big wheel, the cinema, the
// church, the crane). A type is a few lines: it composes walls with windows (city.js's facades), plain solids, lit
// boxes, columns, roof prisms, spires, neon pictograms and kit pieces into the builder's lists; flush() turns all of
// them, for the whole city, into one instanced draw a kind. Nothing here is a texture or a download.
// Also: the streets behind the walls (lamp posts and pools down the side streets, signals, people in groups, bus
// shelters, stalls, trees), the train on the elevated rail and its station.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { colorGeom, mergeGeoms } from '../world.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';

const C = (h) => new THREE.Color(h), pick = (R, a) => a[Math.floor(R() * a.length)];
// window systems: [bay, floor, the window's share of the bay, of the floor]
export const WIN = { office: [2.6, 3.6, 0.64, 0.5], ribbon: [3.6, 3.6, 0.9, 0.44], glass: [1.9, 3.5, 0.86, 0.78], flat: [3.0, 3.1, 0.46, 0.52], pane: [1.5, 3.4, 0.7, 0.6], loft: [3.2, 4.4, 0.8, 0.7], slit: [3.4, 3.4, 0.5, 0.34], hotel: [2.2, 3.0, 0.5, 0.55], blank: [3, 3, 0.02, 0.02] };
const BRICK = ['#6a3830', '#74483a', '#5a3036', '#7a5040'].map(C), STONE = ['#6a6070', '#5c5868', '#70646a'].map(C), CONC = ['#56545e', '#4c4a56'].map(C), GLASS = ['#1c2c44', '#22263e', '#18303c'].map(C);
const DARK = C('#22202c'), STEEL = C('#3a3a46'), WARM = C('#ffe2b0'), CARC = ['#8a8a92', '#2a2a34', '#7a1a22', '#1a3a6a', '#8a8474'].map(C);
export const NEONS = ['#ff3fa4', '#36f2ff', '#ffd23f', '#7dff6a', '#ff7a3a', '#a64bff'].map(C);
// the districts round the lap, a fifth each, the start straight inside the strip
export const DISTRICTS = ['strip', 'finance', 'oldtown', 'industry', 'park'];
export function districtAt(track, i) { return Math.min(4, Math.floor(((i / track.n + 0.93) % 1) * 5)); }
// each district's street lamps (two colours, alternating) and its haze
export const LAMPS = [['#ffc8e0', '#ffe9a8'], ['#c8f4ff', '#9fd8ff'], ['#ffb060', '#ffc888'], ['#ff9a40', '#ffb060'], ['#d8ffe0', '#bfeaff']].map((p) => p.map(C));
const HAZE = [[1, 0.3, 0.65], [0.3, 0.8, 1], [1, 0.62, 0.3], [1, 0.5, 0.2], [0.35, 0.9, 0.6]];
// what each district builds: once (landmarks and one-offs, on the lots nearest the road that are big enough), then a mix by weight
const PLAN = [
  { once: ['cinema', 'hotel', 'cinema'], mix: [['walkup', 2], ['deco', 2], ['taper', 1], ['hotel', 1], ['loft', 1]] },
  { once: ['civic'], mix: [['taper', 4], ['deco', 3], ['brutal', 2]] },
  { once: ['clock', 'church'], mix: [['walkup', 5], ['loft', 2], ['deco', 1]] },
  { once: ['gas', 'site', 'parking', 'site'], mix: [['loft', 3], ['brutal', 2], ['parking', 1], ['walkup', 1]] },
  { once: ['wheel', 'hotel'], mix: [['park', 4], ['walkup', 1], ['loft', 1]] },
];
const PROPS = { 'fire-escapes': P.fireEscape, 'type-tanks': P.waterTank, 'deck-cars': () => P.parkedCar(0), trees: P.tree, 'light-posts': P.lightPost, signals: P.signal, people: P.person, shelters: P.shelter, stalls: P.stall, awnings: P.awning };

// a place and a size from a lot's own directions: a metres toward the road from its middle, b along the street
const at = (L, a, b) => [L.x + L.fx * a + L.tx * b, L.z + L.fz * a + L.tz * b];
const wd = (L, front, deep) => (L.face < 2 ? [deep, front] : [front, deep]);
function prismGeo() { // a roof: a triangle (base along x, apex up) pulled along z
  const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0, 0.5); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g;
}

export class Builder {
  constructor(ctx) { this.ctx = ctx; this.F = []; this.X = []; this.E = []; this.CY = []; this.PR = []; this.CN = []; this.SG = []; this.props = {}; this.count = {}; }
  wall(x, z, w, h, d, y, col, lit, o) { this.F.push([x, z, w, h, d, 0, col, lit, Object.assign({ y }, o)]); }
  box(x, z, w, h, d, y, col, ry = 0) { this.X.push([x, z, w, h, d, ry, col, y]); }
  lit(x, z, w, h, d, y, col, k = 1.4, ry = 0) { this.E.push([x, y, z, w, h, d, col, k, ry]); }
  prop(name, item) { (this.props[name] ||= []).push(item); }
  // the same from a lot: (a toward the road, b along the street, frontage, depth, height, base y)
  W(L, a, b, fr, dp, h, y, col, lit, o) { const [x, z] = at(L, a, b), [w, d] = wd(L, fr, dp); this.wall(x, z, w, h, d, y, col, lit, o); }
  B(L, a, b, fr, dp, h, y, col) { const [x, z] = at(L, a, b), [w, d] = wd(L, fr, dp); this.box(x, z, w, h, d, y, col); }
  Lt(L, a, b, fr, dp, h, y, col, k) { const [x, z] = at(L, a, b), [w, d] = wd(L, fr, dp); this.lit(x, z, w, h, d, y, col, k); }
  Cy(L, a, b, r, h, y, col) { const [x, z] = at(L, a, b); this.CY.push([x, z, 2 * r, h, 2 * r, 0, col, y]); }
  Cn(L, a, b, r, h, y, col) { const [x, z] = at(L, a, b); this.CN.push([x, z, 2 * r, h, 2 * r, Math.PI / 4, col, y]); }
  // a roof prism: base across `fr` (the frontage) with its ridge running back, or turned (ridge along the street)
  Pr(L, a, b, fr, dp, h, y, col, along = false) { const [x, z] = at(L, a, b), turn = along ? L.face >= 2 : L.face < 2; this.PR.push([x, z, along ? dp : fr, h, along ? fr : dp, turn ? Math.PI / 2 : 0, col, y]); }
  Sg(L, a, b, y, s, glyph, col) { const [x, z] = at(L, a, b); this.SG.push([x, y, z, L.ry, s, s, glyph, col]); }
  flush(tier, hues) {
    const ctx = this.ctx, keep = (o, mirror) => { if (o) { o.userData.mirror = mirror; ctx.noReflect.push(o); } };
    const bl = K.buildings(ctx, this.F, { name: 'city-blocks', fit: true, detail: tier >= 1 ? 1 : 0, hues }); if (bl) bl.userData.mirror = 1;
    keep(K.boxes(ctx, this.X, { name: 'city-solids' }), 2);
    keep(K.boxes(ctx, this.CY, { name: 'city-columns', geo: new THREE.CylinderGeometry(0.5, 0.5, 1, 12) }), 2);
    keep(K.boxes(ctx, this.PR, { name: 'city-roofs', geo: prismGeo() }), 2);
    keep(K.boxes(ctx, this.CN, { name: 'city-spires', geo: new THREE.ConeGeometry(0.5, 1, 4) }), 2);
    if (this.E.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), this.E.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), s = new THREE.Vector3();
      this.E.forEach(([x, y, z, w, h, d, col, k, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); m.compose(v.set(x, y + h / 2, z), q, s.set(w, h, d)); im.setMatrixAt(i, m); im.setColorAt(i, c.copy(col).multiplyScalar(k)); });
      im.name = 'city-lit'; im.userData.mirror = 1; ctx.root.add(im);
    }
    const sg = K.signs(ctx, this.SG, { name: 'city-neon', breathe: true }); if (sg) sg.userData.mirror = 1;
    for (const [name, items] of Object.entries(this.props)) D.place(ctx, name, PROPS[name](), items, { aoH: name === 'people' ? 1.7 : 2.2, lamp: 0.55, audit: false });
  }
}

// ---------------------------------------------------------------- the types (k: the builder, L: the lot)
const TYPES = {
  // a brick walk-up: flats over a shop, a fire escape down its street face, a cornice, a water tank
  walkup(k, L) {
    const R = L.R, h = 15.9 + Math.floor(R() * 3) * 3.1, fr = Math.min(L.fw, 18) * 0.92, dp = Math.min(L.fd, 16) * 0.9, col = pick(R, BRICK), a = (L.fd - dp) / 2 - 0.5, f0 = a + dp / 2;
    k.W(L, a, 0, fr, dp, h + 0.4, L.g - 0.4, col, 0.58, { win: WIN.flat, mat: 1, shop: L.face, accent: pick(R, NEONS) });
    k.B(L, a, 0, fr + 0.6, dp + 0.6, 0.5, L.g + h - 0.2, col.clone().multiplyScalar(1.5));
    const u = fr * (R() < 0.5 ? 0.25 : -0.25), [x, z] = at(L, f0, u); for (let yy = L.g + 8; yy < L.g + h - 1; yy += 3.1) k.prop('fire-escapes', [x, z, L.ry, 1, null, yy]);
    const [tx, tz] = at(L, a - dp * 0.2, fr * 0.2); k.prop('type-tanks', [tx, tz, 0, 0.9, null, L.g + h]);
    L.front = [f0, fr];
  },
  // an art-deco tower: four setbacks, a lit lantern, a spire
  deco(k, L) {
    const R = L.R, H = 62 + R() * 46, col = pick(R, STONE), fr0 = Math.min(L.fw, L.fd) * 0.9, acc = pick(R, NEONS); let s = 1, y = L.g - 0.4;
    [0.52, 0.24, 0.14, 0.1].forEach((p, t) => { const h = H * p + (t ? 0 : 0.4), fr = fr0 * s; k.W(L, 0, 0, fr, fr, h, y, col, 0.52, { win: WIN.pane, mat: 2, shop: t ? -2 : L.face, accent: acc }); y += h; k.B(L, 0, 0, fr + 0.7, fr + 0.7, 0.55, y - 0.35, col.clone().multiplyScalar(1.5)); s *= 0.74; });
    const fr = fr0 * s; k.Lt(L, 0, 0, fr, fr, 3.2, y, WARM, 1.25); k.Cn(L, 0, 0, fr * 0.62, 12, y + 3.2, col); k.ctx.glow(L.x, y + 16, L.z, [1, 0.1, 0.06], 2.8);
    L.front = [fr0 / 2, fr0];
  },
  // a tapering glass tower: six stages, a lit crown, a mast
  taper(k, L) {
    const R = L.R, H = 76 + R() * 70, n = 6, col = pick(R, GLASS), fr0 = Math.min(L.fw, L.fd) * 0.88, acc = pick(R, NEONS); let y = L.g - 0.4;
    for (let t = 0; t < n; t++) { const fr = fr0 * (1 - 0.075 * t), h = H / n + (t ? 0 : 0.4); k.W(L, 0, 0, fr, fr, h, y, col, 0.5 + 0.12 * R(), { win: WIN.glass, mat: 3, shop: t ? -2 : L.face, accent: acc }); y += h; }
    const fr = fr0 * (1 - 0.075 * n); k.Lt(L, 0, 0, fr + 0.3, fr + 0.3, 0.7, y, acc, 1.5); k.B(L, 0, 0, 0.5, 0.5, 14, y, STEEL); k.ctx.glow(L.x, y + 14.5, L.z, [1, 0.1, 0.06], 2.8);
    L.front = [fr0 / 2, fr0];
  },
  // a brutalist slab: stained concrete, slit windows, the upper floors out over a narrower foot, a blind stair core
  brutal(k, L) {
    const R = L.R, H = 28 + R() * 18, col = pick(R, CONC), fr = L.fw * 0.9, dp = L.fd * 0.8;
    k.W(L, 0, 0, fr * 0.72, dp * 0.72, 9.4, L.g - 0.4, col.clone().multiplyScalar(0.8), 0.3, { win: WIN.slit, mat: 4 });
    k.W(L, 0, 0, fr, dp, H - 9, L.g + 9, col, 0.45, { win: WIN.slit, mat: 4, shop: -2 });
    k.W(L, -dp * 0.36, fr * 0.5 - 2.2, 4.4, 4.4, H + 4.4, L.g - 0.4, col.clone().multiplyScalar(0.9), 0, { win: WIN.blank, mat: 7 });
    for (const b of [-0.4, 0.4]) k.Cy(L, dp * 0.42, fr * b, 0.7, 9.2, L.g - 0.2, col);
  },
  // a parking structure: open decks behind parapets, strip lights under each, columns, a ramp drum, cars on the decks
  parking(k, L) {
    const R = L.R, n = 5 + Math.floor(R() * 2), fr = L.fw * 0.9, dp = L.fd * 0.86, col = pick(R, CONC), para = col.clone().multiplyScalar(1.3);
    for (let f = 0; f <= n; f++) {
      const y = L.g + f * 3; k.B(L, 0, 0, fr, dp, 0.35, y - 0.35, col);
      for (const [a, b, w2, d2] of [[dp / 2 - 0.1, 0, fr, 0.2], [-dp / 2 + 0.1, 0, fr, 0.2], [0, fr / 2 - 0.1, 0.2, dp], [0, -fr / 2 + 0.1, 0.2, dp]]) k.B(L, a, b, w2, d2, 1.05, y, para);
      if (f) k.Lt(L, dp / 2 - 1.4, 0, fr * 0.86, 0.3, 0.1, y - 0.48, C('#cfe8ff'), 0.9);
    }
    for (const a of [-0.44, 0, 0.44]) for (const b of [-0.45, -0.15, 0.15, 0.45]) k.Cy(L, dp * a, fr * b, 0.32, n * 3, L.g - 0.2, col);
    k.Cy(L, -dp * 0.24, fr * 0.5 - 3.4, 3.2, n * 3 + 1.4, L.g - 0.2, col.clone().multiplyScalar(0.85));
    for (let c = 0; c < 6; c++) { const [x, z] = at(L, dp / 2 - 2.8, (R() - 0.5) * fr * 0.8); k.prop('deck-cars', [x, z, L.ry, 1, pick(R, CARC), L.g + (1 + Math.floor(R() * n)) * 3]); }
  },
  // a hotel: a slab of small lit windows on a podium, a canopy lit from under, pictograms down its corner and on its roof
  hotel(k, L) {
    const R = L.R, H = 46 + R() * 26, col = pick(R, STONE), fr = L.fw * 0.9, dp = L.fd * 0.86, acc = pick(R, [NEONS[0], NEONS[2], NEONS[5]]), f0 = dp / 2;
    k.W(L, 0, 0, fr, dp, 7.6, L.g - 0.4, col.clone().multiplyScalar(0.9), 0.5, { win: WIN.office, mat: 2, shop: L.face, accent: acc });
    k.W(L, -dp * 0.2, 0, fr * 0.86, dp * 0.5, H - 7.2, L.g + 7.2, col, 0.7, { win: WIN.hotel, mat: 2, shop: -2 });
    k.B(L, f0 + 1.3, 0, fr * 0.42, 3, 0.4, L.g + 4.5, DARK); k.Lt(L, f0 + 1.3, 0, fr * 0.38, 2.6, 0.1, L.g + 4.38, WARM, 1.5);
    k.ctx.pools.push([...at(L, f0 + 2, 0), 12, 9, 0, 0.6, [1, 0.85, 0.6]]);
    for (let g = 0; g < 5; g++) k.Sg(L, dp * 0.05 + 0.3, fr * 0.43 - 1.4, L.g + 13 + g * 2.6, 2.3, Math.floor(R() * 8), acc);
    k.Sg(L, dp * 0.05 + 0.3, 0, L.g + H - 4, 6, Math.floor(R() * 8), acc);
    L.front = [f0, fr];
  },
  // a cinema: a blind box, a marquee with rows of lights, three big pictograms over it, lit poster cases by the doors
  cinema(k, L) {
    const R = L.R, col = pick(R, CONC), fr = L.fw * 0.94, dp = L.fd * 0.85, f0 = dp / 2;
    k.W(L, 0, 0, fr, dp, 13.4, L.g - 0.4, col, 0, { win: WIN.blank, mat: 7, shop: L.face, accent: NEONS[2] });
    k.B(L, f0 + 1.3, 0, fr * 0.8, 2.6, 1.7, L.g + 4.4, DARK); k.Lt(L, f0 + 1.3, 0, fr * 0.74, 2.3, 0.08, L.g + 4.3, WARM, 1.6);
    for (let r = 0; r < 3; r++) k.Lt(L, f0 + 2.62, 0, fr * 0.78, 0.06, 0.22, L.g + 4.65 + r * 0.5, NEONS[r === 1 ? 0 : 2], 1.5);
    k.ctx.pools.push([...at(L, f0 + 2.5, 0), fr, 10, L.ry, 0.8, [1, 0.8, 0.55]]);
    [0, 4, 7].forEach((gl, n) => k.Sg(L, f0 + 0.3, (n - 1) * fr * 0.27, L.g + 9.7, 4.6, gl, NEONS[n]));
    for (const b of [-0.46, 0.46]) k.Lt(L, f0 + 0.1, fr * b, 2.0, 0.14, 3.0, L.g + 0.9, pick(R, NEONS), 0.9);
    L.front = [f0, fr];
  },
  // a civic hall: stone, tall windows, six columns under a pediment, steps, lit from below
  civic(k, L) {
    const R = L.R, col = pick(R, STONE), lite = col.clone().multiplyScalar(1.5), fr = L.fw * 0.9, dp = L.fd * 0.6, a = -L.fd * 0.15, f0 = a + dp / 2;
    k.W(L, a, 0, fr, dp, 15.4, L.g - 0.4, col, 0.32, { win: [3.2, 6.5, 0.4, 0.62], mat: 5 });
    for (let c = 0; c < 6; c++) { k.Cy(L, f0 + 2.6, (c - 2.5) * fr * 0.15, 0.6, 10.2, L.g + 1.2, lite); if (c % 2 === 0) { const [x, z] = at(L, f0 + 3.6, (c - 2.5) * fr * 0.15); k.ctx.glow(x, L.g + 1.8, z, [1, 0.8, 0.5], 1.6); } }
    k.B(L, f0 + 1.7, 0, fr * 0.86, 3.6, 1.3, L.g + 11.4, lite); k.Pr(L, f0 + 1.7, 0, fr * 0.86, 3.6, 3.2, L.g + 12.7, lite);
    for (let s = 0; s < 3; s++) k.B(L, f0 + 2.3 + s * 0.5, 0, fr * 0.9, 3.4 + s, 0.4, L.g + 0.8 - s * 0.4, col.clone().multiplyScalar(1.15));
    k.ctx.pools.push([...at(L, f0 + 4, 0), fr, 10, L.ry, 0.7, [1, 0.8, 0.5]]);
  },
  // a church among the towers: a brick nave under a steep roof, tall lit windows, a tower and spire, a rose window
  church(k, L) {
    const R = L.R, col = pick(R, BRICK), fr = Math.min(L.fw * 0.5, 11), dp = L.fd * 0.9, f0 = dp / 2;
    k.W(L, 0, 0, fr, dp, 13.4, L.g - 0.4, col, 0.95, { win: [3.4, 11.5, 0.34, 0.66], mat: 5 });
    k.Pr(L, 0, 0, fr + 0.6, dp + 0.4, 6, L.g + 13, DARK);
    k.W(L, f0 - 2.6, fr * 0.5 + 2.4, 5, 5, 27.4, L.g - 0.4, col, 0.25, { win: [2.5, 6.5, 0.3, 0.5], mat: 5 }); k.Cn(L, f0 - 2.6, fr * 0.5 + 2.4, 3.9, 12, L.g + 27, DARK);
    k.Lt(L, f0 + 0.08, 0, 3.4, 0.12, 3.4, L.g + 7.4, NEONS[0].clone().lerp(WARM, 0.45), 1.2); const [x, z] = at(L, f0 + 0.5, 0); k.ctx.glow(x, L.g + 9.1, z, [1, 0.55, 0.6], 3.2);
  },
  // a building going up: bare decks on columns, a hoarding round the lot, a tower crane over it, a work light
  site(k, L) {
    const R = L.R, n = 6 + Math.floor(R() * 4), fr = L.fw * 0.8, dp = L.fd * 0.8, col = CONC[0], H = n * 3.3, yel = C('#c8a020');
    for (let f = 1; f <= n; f++) k.B(L, 0, 0, fr, dp, 0.3, L.g + f * 3.3 - 0.3, col);
    for (const a of [-0.46, 0, 0.46]) for (const b of [-0.46, 0, 0.46]) k.Cy(L, dp * a, fr * b, 0.28, H + 3.6, L.g - 0.2, col);
    for (const [a, b, w2, d2] of [[L.fd / 2 - 0.3, 0, L.fw, 0.15], [0, L.fw / 2 - 0.3, 0.15, L.fd], [0, -L.fw / 2 + 0.3, 0.15, L.fd]]) k.B(L, a, b, w2, d2, 2.3, L.g - 0.2, C('#b05a1c'));
    const top = L.g + H + 17; k.B(L, -dp * 0.3, fr * 0.56, 1.3, 1.3, H + 17.2, L.g - 0.2, yel);
    k.B(L, -dp * 0.3, fr * 0.56 - 11, 34, 0.9, 0.9, top, yel); k.B(L, -dp * 0.3, fr * 0.56 + 4, 3, 2.2, 2, top - 2.2, C('#8a8a92'));
    for (const b of [0, -28]) { const [x, z] = at(L, -dp * 0.3, fr * 0.56 + b); k.ctx.glow(x, top + 1.6, z, [1, 0.1, 0.06], 2.6); }
    k.Lt(L, dp * 0.4, 0, 1.6, 0.3, 0.9, L.g + H - 2.6, C('#fff4e0'), 1.5); k.ctx.pools.push([...at(L, dp * 0.4 + 5, 0), 16, 12, 0, 0.6, [1, 0.95, 0.85]]);
  },
  // a filling station: a canopy lit from under on four columns, pumps, a kiosk, a totem of coloured panels (no words)
  gas(k, L) {
    const fr = Math.min(L.fw * 0.8, 17), acc = NEONS[3], f0 = L.fd * 0.1;
    for (const a of [-3, 3]) for (const b of [-0.36, 0.36]) k.Cy(L, f0 + a, fr * b, 0.3, 5.4, L.g - 0.2, STEEL);
    k.B(L, f0, 0, fr, 9, 0.7, L.g + 5.2, C('#6a6e7a')); k.Lt(L, f0, 0, fr * 0.94, 8.4, 0.08, L.g + 5.1, C('#e6f4ff'), 1.25); k.Lt(L, f0 + 4.52, 0, fr, 0.06, 0.3, L.g + 5.4, acc, 1.5);
    k.ctx.pools.push([...at(L, f0, 0), fr * 1.3, 15, L.ry, 0.9, [0.8, 0.95, 1]]);
    for (const b of [-0.28, 0, 0.28]) { k.B(L, f0, fr * b, 0.6, 1.1, 1.5, L.g - 0.1, C('#8a2020')); k.Lt(L, f0 + 0.57, fr * b, 0.4, 0.04, 0.35, L.g + 0.95, C('#bfe8ff'), 1.0); }
    k.W(L, -L.fd * 0.3, 0, fr * 0.7, L.fd * 0.28, 5.6, L.g - 0.4, CONC[1], 0.5, { win: WIN.office, mat: 2, shop: L.face, accent: acc });
    const [px, pz] = at(L, L.fd * 0.42, L.fw * 0.42); k.box(px, pz, 0.5, 7.2, 0.5, L.g - 0.2, DARK);
    [C('#ff4040'), acc, C('#ffffff')].forEach((c, n) => k.lit(px, pz, L.face < 2 ? 0.3 : 1.9, 1.0, L.face < 2 ? 1.9 : 0.3, L.g + 3.6 + n * 1.12, c, 0.9));
  },
  // a warehouse turned lofts: low brick, big windows, a sawtooth roof, a loading canopy
  loft(k, L) {
    const R = L.R, col = pick(R, BRICK), fr = L.fw * 0.94, dp = L.fd * 0.88, h = 11 + R() * 4;
    k.W(L, 0, 0, fr, dp, h + 0.4, L.g - 0.4, col, 0.48, { win: WIN.loft, mat: 6 });
    for (let n = 0; n < 3; n++) k.Pr(L, 0, (n - 1) * fr / 3, fr / 3 - 0.1, dp, 2.6, L.g + h, DARK);
    k.B(L, dp / 2 + 1.1, -fr * 0.2, fr * 0.4, 2.2, 0.25, L.g + 4.2, STEEL); k.Cy(L, -dp * 0.2, fr * 0.3, 0.7, 3.2, L.g + h + 0.8, STEEL);
  },
  // the clock tower: a brick shaft on a shop block, a lit dial and two hands on each side, a pyramid roof
  clock(k, L) {
    const col = BRICK[1], fr = Math.min(L.fw, L.fd) * 0.8, T = 7.5, H = 56;
    k.W(L, 0, 0, fr, fr, 9.4, L.g - 0.4, col, 0.5, { win: WIN.flat, mat: 1, shop: L.face, accent: NEONS[2] });
    k.W(L, 0, 0, T, T, H - 9, L.g + 9, col, 0.3, { win: [3.75, 6.0, 0.28, 0.5], mat: 1, shop: -2 });
    k.B(L, 0, 0, T + 1.2, T + 1.2, 0.8, L.g + H - 13, col.clone().multiplyScalar(1.5));
    for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = L.x + fx * (T / 2 + 0.1), cz = L.z + fz * (T / 2 + 0.1), yy = L.g + H - 9.6;
      k.lit(cx, cz, fx ? 0.16 : 5.2, 5.2, fx ? 5.2 : 0.16, yy, WARM, 1.15);
      k.box(cx + fx * 0.14, cz + fz * 0.14, fx ? 0.1 : 0.34, 2.3, fx ? 0.34 : 0.1, yy + 2.6, DARK);
      k.box(cx + fx * 0.14 + (fx ? 0 : 0.75), cz + fz * 0.14 + (fz ? 0 : 0.75), fx ? 0.1 : 1.6, 0.34, fx ? 1.6 : 0.1, yy + 2.45, DARK);
    }
    k.Cn(L, 0, 0, T * 0.78, 9, L.g + H, DARK); k.ctx.glow(L.x, L.g + H + 9.6, L.z, [1, 0.1, 0.06], 2.8);
    L.front = [fr / 2, fr];
  },
  // the big wheel: a ring of lit cabins turning slowly on two pylons, facing the road
  wheel(k, L) {
    const ctx = k.ctx, R0 = 12.5, yA = L.g + 16.5, col = C('#3a3648'), paint = (g, c, m = 1) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r * m; a[i * 3 + 1] = c.g * m; a[i * 3 + 2] = c.b * m; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
    const frame = [colorGeom(new THREE.TorusGeometry(R0, 0.35, 5, 36), col, 1), colorGeom(new THREE.TorusGeometry(R0 * 0.55, 0.2, 4, 28), col, 1)].map((g) => { g.deleteAttribute('uv'); return g; }), lights = [];
    for (let s = 0; s < 12; s++) { const g = new THREE.BoxGeometry(0.22, R0, 0.22); g.translate(0, R0 / 2, 0); g.rotateZ(s * Math.PI / 6); g.deleteAttribute('uv'); frame.push(colorGeom(g, col, 1)); }
    for (let s = 0; s < 16; s++) { const a = s / 16 * Math.PI * 2, g = new THREE.BoxGeometry(1.7, 1.5, 1.3); g.translate(Math.cos(a) * R0, Math.sin(a) * R0, 0); lights.push(paint(g, NEONS[s % 6], 1.2)); }
    for (let s = 0; s < 48; s++) { const a = s / 48 * Math.PI * 2, g = new THREE.BoxGeometry(0.3, 0.3, 0.5); g.translate(Math.cos(a) * (R0 - 0.9), Math.sin(a) * (R0 - 0.9), 0); lights.push(paint(g, WARM, 1.3)); }
    const grp = new THREE.Group(), spin = new THREE.Group(); grp.position.set(L.x, yA, L.z); grp.rotation.y = L.ry; grp.add(spin); grp.name = 'big-wheel'; grp.userData.mirror = 1;
    spin.add(new THREE.Mesh(mergeGeoms(frame), new THREE.MeshBasicMaterial({ vertexColors: true })), new THREE.Mesh(mergeGeoms(lights), new THREE.MeshBasicMaterial({ vertexColors: true })));
    ctx.root.add(grp); ctx.onFrame.push((t) => { spin.rotation.z = t * 0.045; });
    for (const b of [-1.5, 1.5]) { const [x, z] = at(L, b, 0); k.box(x, z, 0.9, yA - L.g + 0.6, 0.9, L.g - 0.2, col); }
    k.B(L, 0, 0, 4, 4, 0.8, L.g - 0.2, col); k.ctx.pools.push([L.x, L.z, 30, 30, 0, 0.5, [1, 0.6, 0.8]]);
    ctx.placed.push({ x: L.x, z: L.z, r: 2, y0: L.g - 0.2, what: 'big wheel' });
  },
  // a park: trees, two lamp posts, a soft green light on the grass
  park(k, L) {
    const R = L.R, ctx = k.ctx;
    for (let n = 0; n < 8; n++) { const x = L.x + (R() - 0.5) * L.w * 0.9, z = L.z + (R() - 0.5) * L.d * 0.9; k.prop('trees', [x, z, R() * 6.28, 0.9 + R() * 0.7, null, ctx.hAt(x, z) - 0.1]); }
    for (const s of [-1, 1]) { const [x, z] = at(L, L.fd * 0.3 * s, L.fw * 0.25 * s), y = ctx.hAt(x, z); k.prop('light-posts', [x, z, 0, 0.75, null, y - 0.05]); ctx.glow(x, y + 4.9, z, [0.85, 1, 0.9], 2.2); ctx.pools.push([x, z, 13, 13, 0, 0.5, [0.55, 1, 0.7]]); }
    ctx.pools.push([L.x, L.z, L.w * 1.3, L.d * 1.3, 0, 0.22, [0.3, 0.9, 0.5]]);
  },
};

// ---------------------------------------------------------------- the districts built
// lots: [{ x, z, w, d, h, col, lit }] (the region's, those near the road). Returns { lots (each with its type) }.
export function build(ctx, lots, { R, hues = [0.08, 0.24], rail = null } = {}) {
  const T = ctx.track, k = new Builder(ctx), L = lots.map((o) => {
    const nr = ctx.nearRoad(o.x, o.z, 3), i = nr.i, dx = T.x[i] - o.x, dz = T.z[i] - o.z, face = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 2 : 3);
    const fx = face === 0 ? 1 : face === 1 ? -1 : 0, fz = face === 2 ? 1 : face === 3 ? -1 : 0;
    return Object.assign({}, o, { i, face, fx, fz, tx: -fz, tz: fx, fw: face < 2 ? o.d : o.w, fd: face < 2 ? o.w : o.d, ry: [Math.PI / 2, -Math.PI / 2, 0, Math.PI][face], g: ctx.ground(o.x, o.z, Math.hypot(o.w, o.d) / 2), e: ctx.edge(o.x, o.z), R, district: districtAt(T, i), type: null, line: onLine(o.x, o.z, o.w, o.d, rail), nearLine: onLine(o.x, o.z, o.w, o.d, rail, 20) });
  });
  for (let d = 0; d < 5; d++) {
    const mine = L.filter((l) => l.district === d).sort((a, b) => a.e - b.e), plan = PLAN[d], total = plan.mix.reduce((s, m) => s + m[1], 0);
    for (const t of plan.once) { const l = mine.find((q) => !q.type && !q.line && !(t === 'wheel' && q.nearLine) && q.e < 46 && Math.min(q.w, q.d) >= (t === 'wheel' || t === 'gas' ? 18 : 15)); if (l) l.type = t; } // (nothing one-off under the line; the wheel well away from it)
    for (const l of mine) { if (l.type) continue; if (l.line) { l.type = 'park'; continue; } let r = R() * total; for (const [t, w] of plan.mix) { r -= w; if (r <= 0) { l.type = t; break; } } l.type ||= plan.mix[0][0]; }
  }
  // the wheel wants air: the lots beside it are park
  for (const w of L.filter((l) => l.type === 'wheel')) for (const l of L) if (l !== w && Math.hypot(l.x - w.x, l.z - w.z) < 42 && !PLAN.some((p) => p.once.includes(l.type) && l.type !== 'hotel')) l.type = 'park';
  for (const l of L) { TYPES[l.type](k, l); k.count[l.type] = (k.count[l.type] || 0) + 1; }
  return { k, lots: L };
}

// ---------------------------------------------------------------- the streets behind the walls
// Lamp posts with pools of light at the corners between the lots (the side streets are no longer black), a signal where
// one meets the road, people standing in twos and threes on the pavement, bus shelters, stalls, trees in the old town
// and by the park, neon pictograms over the shops, coloured haze hanging in the side streets (high and up).
export function streets(ctx, k, L, { R, free, people = 40, shelters = 5, stalls = 8, trees = 26, haze = true, avoid = [] } = {}) {
  const T = ctx.track, seen = new Set(), hz = [], lines = [];
  const walk = (x, z, r) => { const e = ctx.edge(x, z); return e > 0.9 + r && e < 5.4 && ctx.clear(x, z, r, 0.6) && free(x, z, r) && !avoid.some((a) => (a.x - x) ** 2 + (a.z - z) ** 2 < 100); };
  for (const l of L) for (const [sx, sz] of [[15, 15], [-15, 15]]) {
    const x = l.x + sx, z = l.z + sz, key = Math.round(x / 10) + ':' + Math.round(z / 10); if (seen.has(key)) continue; seen.add(key);
    const e = ctx.edge(x, z); if (e < 7 || e > 95 || !ctx.clear(x, z, 1, 4) || !free(x, z, 0.8)) continue;
    const y = ctx.hAt(x, z), c = LAMPS[l.district][0]; free.take(x, z, 0.8);
    k.prop('light-posts', [x, z, 0, 1, null, y - 0.05]); ctx.glow(x, y + 6.5, z, c, 2.6); ctx.pools.push([x, z, 19, 19, 0, 0.6, [c.r, c.g, c.b]]);
    if (haze && e < 70) hz.push([x, y + 9, z, 30 + R() * 16, HAZE[l.district], 0.075]);
    for (const [ux, uz] of [[1, 0], [0, 1]]) { const a = [x - ux * 45, z - uz * 45], b = [x + ux * 45, z + uz * 45]; let ok = true; for (let s = 0; s <= 6 && ok; s++) ok = ctx.edge(a[0] + (b[0] - a[0]) * s / 6, a[1] + (b[1] - a[1]) * s / 6) > 5; if (ok) lines.push([a[0], y + 0.7, a[1], b[0], y + 0.7, b[1]]); }
    if (e < 16) { const nr = ctx.nearRoad(x, z, 3), dx = T.x[nr.i] - x, dz = T.z[nr.i] - z; k.prop('signals', [x + 1.4, z + 1.4, Math.atan2(dx, dz), 1, null, ctx.hAt(x + 1.4, z + 1.4) - 0.05]); }
  }
  // neon pictograms over the shopfronts of the typed buildings, and their light on the pavement
  for (const l of L) if (l.front) { const [f0, fr] = l.front, n = fr > 13 ? 3 : 2, c = pick(R, NEONS); for (let g = 0; g < n; g++) k.Sg(l, f0 + 0.3, (g - (n - 1) / 2) * 2.3, l.g + 5.9, 1.9, Math.floor(R() * 8), c); ctx.pools.push([...at(l, f0 + 3.5, 0), fr * 1.1, 9, l.ry, 0.65, [c.r, c.g, c.b]]); if (R() < 0.6) { const [ax, az] = at(l, f0, 0); k.prop('awnings', [ax, az, l.ry, 1, c.clone().lerp(C('#ffffff'), 0.25).multiplyScalar(0.7), l.g + 3.5, fr - 1.6]); } if (haze) hz.push([...((p) => [p[0], l.g + 6, p[1]])(at(l, f0 + 4, 0)), 20, [c.r, c.g, c.b], 0.06]); }
  const coat = ['#3a3a4a', '#5a2a3a', '#2a4a5a', '#6a5a3a', '#7a7a86', '#4a2a5a'].map(C);
  for (let n = 0; n < people; n++) { const sp = D.besideRoad(ctx, (x, z) => walk(x, z, 1.0), { reach: [1.6, 5], tries: 120 }); if (!sp) continue; free.take(sp[0], sp[1], 1.0); for (let q = 0, m = 2 + Math.floor(R() * 3); q < m; q++) { const x = sp[0] + (R() - 0.5) * 1.3, z = sp[1] + (R() - 0.5) * 1.3; k.prop('people', [x, z, R() * 6.28, 0.92 + R() * 0.16, pick(R, coat), ctx.hAt(x, z) - 0.02]); } }
  for (let n = 0; n < shelters; n++) { const sp = D.besideRoad(ctx, (x, z) => walk(x, z, 2.1), { reach: [2.4, 4.6], tries: 160 }); if (!sp) continue; free.take(sp[0], sp[1], 2.1); const c = pick(R, NEONS); k.prop('shelters', [sp[0], sp[1], T.psi[sp[4]] + (sp[3] > 0 ? -Math.PI / 2 : Math.PI / 2), 1, c.clone().lerp(C('#ffffff'), 0.5), ctx.ground(sp[0], sp[1], 2) - 0.03]); ctx.pools.push([sp[0], sp[1], 7, 7, 0, 0.5, [c.r, c.g, c.b]]); }
  for (let n = 0; n < stalls; n++) { const sp = D.besideRoad(ctx, (x, z) => walk(x, z, 1.7), { reach: [2.6, 4.8], tries: 160 }); if (!sp) continue; free.take(sp[0], sp[1], 1.7); const c = pick(R, NEONS); k.prop('stalls', [sp[0], sp[1], T.psi[sp[4]] + (sp[3] > 0 ? -Math.PI / 2 : Math.PI / 2), 1, c.clone().lerp(C('#ffffff'), 0.4), ctx.ground(sp[0], sp[1], 1.6) - 0.03]); ctx.pools.push([sp[0], sp[1], 6, 6, 0, 0.55, [1, 0.85, 0.6]]); }
  for (let n = 0; n < trees; n++) { const sp = D.besideRoad(ctx, (x, z, s, side, i) => { const d = districtAt(T, i); return (d === 2 || d === 4) && walk(x, z, 1.3); }, { reach: [2.8, 5], tries: 200 }); if (!sp) continue; free.take(sp[0], sp[1], 1.3); k.prop('trees', [sp[0], sp[1], R() * 6.28, 0.8 + R() * 0.4, null, ctx.hAt(sp[0], sp[1]) - 0.1]); }
  return { haze: hz, lines };
}

// ---------------------------------------------------------------- the elevated rail: the line kept clear, a train on it
// rail: { cx, cz, ux, uz, ang, L } (the region's line, 14 m up).
// The line is one straight deck across a city whose towers were placed without regard to it: on MIDNIGHT INTERCHANGE
// it ran through 26 of them, 500 m of its 987 inside buildings, since 0.2.0 (a dark deck into dark boxes; nobody saw).
// A lit train on it would drive through every one. So, from the medium tier: onLine() says whether a footprint stands
// in the line's way (its half-diagonal and 3.7 m: the deck's 2.6 m at a box's corner, so it errs toward clearing), clearLine() takes down the
// plain towers that do (drawn to nothing, their beacons sunk), and build() makes the lots under it parks.
export function onLine(x, z, w, d, rail, pad = 3.7) {
  if (!rail) return false;
  const r = Math.hypot(w, d) / 2, dx = x - rail.cx, dz = z - rail.cz;
  return Math.abs(dx * rail.uz - dz * rail.ux) < r + pad && Math.abs(dx * rail.ux + dz * rail.uz) < rail.L / 2 + r;
}
export function clearLine(ctx, rail, mesh) {
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), G = ctx.glows; let n = 0;
  for (let k = 0; k < mesh.count; k++) {
    mesh.getMatrixAt(k, m); m.decompose(p, q, s); if (s.x < 0.5 || p.y + s.y < 12.5 || !onLine(p.x, p.z, s.x, s.z, rail)) continue;
    mesh.setMatrixAt(k, m.compose(p, q, s.set(0, 0, 0))); n++;
    for (let i = 0; i < G.length; i += 8) if (Math.abs(G[i] - p.x) < 0.01 && Math.abs(G[i + 2] - p.z) < 0.01 && G[i + 1] > 30) G[i + 1] = -1000; // its roof beacon
  }
  mesh.instanceMatrix.needsUpdate = true;
  return n;
}
export function railway(ctx, rail, { speed = 21 } = {}) {
  const { cx, cz, ux, uz, ang, L } = rail;
  // the train: five cars, their windows lit; it runs the line end to end and comes round again
  const parts = [], body = C('#2a2e3c'), lit = C('#ffe9b8'), paint = (g, c, m) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r * m; a[i * 3 + 1] = c.g * m; a[i * 3 + 2] = c.b * m; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; };
  for (let c = 0; c < 5; c++) { const z0 = (c - 2) * 17, b = new THREE.BoxGeometry(2.9, 3, 16); b.translate(0, 1.7, z0); parts.push(paint(b, body, 1)); for (const s of [-1.47, 1.47]) { const w = new THREE.BoxGeometry(0.06, 0.9, 14.4); w.translate(s, 2.2, z0); parts.push(paint(w, lit, 1.25)); } }
  { const h = new THREE.BoxGeometry(2.2, 0.5, 0.1); h.translate(0, 1.2, 42.6); parts.push(paint(h, C('#ffffff'), 1.6)); const t = new THREE.BoxGeometry(2.2, 0.4, 0.1); t.translate(0, 1.2, -42.6); parts.push(paint(t, C('#ff3030'), 1.3)); }
  const train = new THREE.Mesh(mergeGeoms(parts), new THREE.MeshBasicMaterial({ vertexColors: true })); train.name = 'train'; train.rotation.y = ang; train.userData.mirror = 1; train.frustumCulled = false; ctx.root.add(train);
  const span = L + 240; ctx.onFrame.push((t) => { const s = ((t * speed + 300) % span) - span / 2; train.position.set(cx + ux * s, 14.85, cz + uz * s); });
  return train;
}
