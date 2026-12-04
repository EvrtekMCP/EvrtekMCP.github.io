// DEGEN DRIFT: a city dressed (11-30, ruling 54: "facades with depth... varied tower silhouettes, setbacks, roof gear,
// shopfronts with awnings and interiors... street-level life"). Shared by any region that builds with kit.js buildings
// under city.js's fitted facades. Everything here is instanced (one draw a kind), lit at load like the rest of the kit,
// recorded for the audit, and kept out of the cars' reflection cube; nothing stands on the road or hangs in the air
// (what is fixed to a wall or a roof is placed from the building's own box).
//   towers(ctx, mesh, items)      the buildings as plain records (their box, their face's layout as the shader draws it)
//   crowns(ctx, T, o)             upper tiers on the tall ones (setbacks), penthouses on some of the rest
//   roofs(ctx, T, o)              water tanks, plant, stair heads, aerials, sign frames with a neon pictogram
//   ledges(ctx, T, o)             a cornice at each roof, a string course over each shopfront
//   balconies(ctx, T, o), wallUnits(ctx, T, o), bladeSigns(ctx, T, o), awnings(ctx, T, o)
//   street(ctx, o)                parked cars in the lots, planters and telephone boxes on the pavement
//   festoons(ctx, o)              cables of small lights strung across the road between the lamp posts
//   lampCones(ctx, o)             each lamp's light in the air
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import * as P from './props.js?v=1.2.8';

const m4 = new THREE.Matrix4(), pp = new THREE.Vector3(), qq = new THREE.Quaternion(), ss = new THREE.Vector3();
// a face: 0 +x, 1 -x, 2 +z, 3 -z: [its normal x, z, the turn that faces a piece out of it]
const FACE = [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]];
// the windows' layout on a face, exactly as city.js's facadeMaterial draws it (fit): y from the box's foot
export function faceLayout(faceW, H, win, shop) {
  const pier = Math.min(0.9, faceW * 0.08), y0 = shop === 'top' ? 0.5 : shop ? 5.3 : 2.6, nf = Math.max(1, Math.floor((H - 1.3 - y0) / win[1]));
  const nb = Math.max(1, Math.floor((faceW - 2 * pier) / win[0] + 0.5));
  return { pier, y0, nf, fh: win[1], nb, bw: (faceW - 2 * pier) / nb, uA: -faceW / 2 + pier };
}
// a point on a face: u along it from its middle, y up from the box's foot, out from the wall
export function onFace(T, face, u, y, out = 0) { const [fx, fz] = FACE[face]; return fx ? [T.x + fx * (T.w / 2 + out), T.yb + y, T.z + u] : [T.x + u, T.yb + y, T.z + fz * (T.d / 2 + out)]; }
const faceW = (T, face) => (face < 2 ? T.d : T.w);

// the buildings as records: { k, x, z, yb (the box's foot), w, d, H (the box's height), e (metres from the road's wall),
// face (the one toward the road, -1 beyond 45 m), win, col, lit, shop (set by the region for the faces that carry one) }
export function towers(ctx, mesh, items) {
  const out = [], T = ctx.track;
  for (let k = 0; k < mesh.count; k++) {
    mesh.getMatrixAt(k, m4); m4.decompose(pp, qq, ss);
    const it = items[k], e = ss.x < 0.5 ? 1e9 : ctx.edge(pp.x, pp.z); let face = -1; // (a tower taken down for the railway, citytypes.js clearLine: out of reach of everything below)
    if (e < 60) { const nr = ctx.nearRoad(pp.x, pp.z, 3); if (nr) { const dx = T.x[nr.i] - pp.x, dz = T.z[nr.i] - pp.z; face = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 2 : 3); } }
    out.push({ k, x: pp.x, z: pp.z, yb: pp.y, w: ss.x, d: ss.z, H: ss.y, e, face, win: (it[8] && it[8].win) || [2.6, 3.6, 0.64, 0.5], col: it[6], lit: it[7], shop: -1, top: null });
  }
  return out;
}

// upper tiers: the tall towers step back once or twice toward a crown, some lower ones carry a penthouse. The beacon the
// classic world put on a tall roof rides up to the new top. Returns the buildings mesh ('tower-tops').
export function crowns(ctx, TW, { R, reach = 320 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.e > reach) continue;
    const h = T.H - 0.4, top = T.yb + T.H, r = R();
    let tiers = null;
    if (h > 52 && r < 0.85) tiers = h > 95 && R() < 0.7 ? [[0.74, 0.14 + R() * 0.1], [0.5, 0.08 + R() * 0.07]] : [[0.66 + R() * 0.12, 0.12 + R() * 0.12]];
    else if (h > 20 && h <= 52 && r < 0.32) tiers = [[0.5 + R() * 0.15, Math.min(0.3, 5.5 / h)]];
    if (!tiers) continue;
    let y = top, w = T.w, d = T.d;
    for (const [k, hk] of tiers) {
      w *= k; d *= k; const th = Math.max(4.6, h * hk);
      items.push([T.x, T.z, w, th, d, 0, T.col, Math.min(0.6, T.lit * 1.15), { y, win: T.win, shop: -2 }]); y += th;
    }
    T.top = { y, w, d };
    // the classic beacon, up from the old roof to the new one
    const G = ctx.glows; for (let i = 0; i < G.length; i += 8) if (Math.abs(G[i] - T.x) < 0.01 && Math.abs(G[i + 2] - T.z) < 0.01 && Math.abs(G[i + 1] - (h + 1.5)) < 0.6) G[i + 1] = y - T.yb - 0.4 + 1.5;
  }
  const im = K.buildings(ctx, items, { name: 'tower-tops', fit: true, detail: ctx.tier >= 1 ? 1 : 0 });
  return im;
}

// what stands on the roofs near the road (where a roof line is seen against the sky): tanks, plant, stair heads on the
// lower blocks, an aerial with a beacon on a crown, a neon pictogram on a frame at some roof's edge toward the road
export function roofs(ctx, TW, { R, reach = 130, neon = [], signs = [] } = {}) {
  const tank = [], unit = [], head = [], mast = [], frame = [];
  for (const T of TW) {
    if (T.e > reach) continue;
    const roofY = T.top ? T.top.y : T.yb + T.H, rw = T.top ? T.top.w : T.w, rd = T.top ? T.top.d : T.d, h = T.H - 0.4;
    if (T.top || h > 60) { if (R() < 0.7) { const s = 0.8 + R() * 0.5; mast.push([T.x, T.z, R() * 6.28, s, null, roofY]); ctx.glow(T.x, roofY + 13.7 * s, T.z, [1, 0.08, 0.05], 2.6, 0.5 + R()); } continue; }
    const spots = [[-0.24, -0.22], [0.24, 0.2], [0.22, -0.24], [-0.22, 0.24]].sort(() => R() - 0.5);
    let n = 0;
    if (T.face >= 0 && T.e < 70 && h > 13 && h < 42 && R() < 0.3 && faceW(T, T.face) > 9) { // a sign on the roof's edge, toward the road
      const [fx, fz, ry] = FACE[T.face], x = T.x + fx * (T.w / 2 - 1.0), z = T.z + fz * (T.d / 2 - 1.0), c = neon[Math.floor(R() * neon.length)];
      frame.push([x, z, ry, 1, null, roofY]); signs.push([x + fx * 0.25, roofY + 4.4, z + fz * 0.25, ry, 5.6, 5.6, Math.floor(R() * 8), c]); n = 2;
    }
    for (const [ox, oz] of spots) {
      if (n >= 2 || R() < 0.35) continue; n++;
      const x = T.x + ox * rw, z = T.z + oz * rd, r = R();
      (r < 0.34 ? tank : r < 0.7 ? unit : head).push([x, z, Math.floor(R() * 4) * Math.PI / 2, 0.85 + R() * 0.3, null, roofY]);
    }
  }
  const o = { aoH: 2.2, lamp: 0.2, audit: false };
  D.place(ctx, 'roof-tanks', P.waterTank(), tank, o); D.place(ctx, 'roof-plant', P.roofUnit(), unit, o); D.place(ctx, 'roof-heads', P.bulkhead(), head, o);
  D.place(ctx, 'roof-aerials', P.aerial(), mast, Object.assign({}, o, { aoH: 6 })); D.place(ctx, 'roof-sign-frames', P.signFrame(), frame, Object.assign({}, o, { aoH: 4 }));
  return signs;
}

// a cornice round each roof near the road and a string course over each shopfront: the box stops being a box
export function ledges(ctx, TW, { reach = 90 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.e > reach) continue;
    const c = T.col.clone().multiplyScalar(1.45);
    items.push([T.x, T.z, T.w + 0.6, 0.45, T.d + 0.6, 0, c, T.yb + T.H - 0.3]);
    if (T.shop >= 0) items.push([T.x, T.z, T.w + 0.4, 0.28, T.d + 0.4, 0, c, T.yb + 4.86]);
    if (T.top) items.push([T.x, T.z, T.top.w + 0.5, 0.4, T.top.d + 0.5, 0, c, T.top.y - 0.28]);
  }
  const im = K.boxes(ctx, items, { name: 'city-ledges' });
  if (im) { (ctx.layers.kit ||= []).push(im); ctx.noReflect.push(im); }
  return im;
}

// balconies on the blocks of flats (the faces with the small windows), the lower floors, near the road
export function balconies(ctx, TW, { R, reach = 55, floors = 7, isFlat = (T) => T.win[0] === 3.0 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.e > reach || !isFlat(T)) continue;
    const faces = T.face >= 0 ? [T.face, (T.face + 2) % 4] : [Math.floor(R() * 4)];
    for (const face of faces) {
      const L = faceLayout(faceW(T, face), T.H, T.win, T.shop === face), tint = T.col.clone().multiplyScalar(3.2);
      for (let f = 0; f < Math.min(L.nf, floors); f++) for (let b = 0; b < L.nb; b++) {
        if (R() < 0.3) continue;
        const p = onFace(T, face, L.uA + (b + 0.5) * L.bw, L.y0 + f * L.fh + 0.02, -0.02);
        items.push([p[0], p[2], FACE[face][2], Math.min(1, (L.bw - 0.3) / 2.3), tint, p[1]]);
      }
    }
  }
  return D.place(ctx, 'balconies', P.balcony(), items, { aoH: 0.9, lamp: 0.5, audit: false });
}

// air conditioners under some windows of the lower floors
export function wallUnits(ctx, TW, { R, reach = 60, share = 0.1, floors = 6 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.e > reach || T.win[3] > 0.7) continue; // not on a glass wall
    for (let face = 0; face < 4; face++) {
      const L = faceLayout(faceW(T, face), T.H, T.win, T.shop === face);
      for (let f = 0; f < Math.min(L.nf, floors); f++) for (let b = 0; b < L.nb; b++) {
        if (R() > share) continue;
        const p = onFace(T, face, L.uA + (b + 0.5) * L.bw + (R() - 0.5) * 0.3, L.y0 + f * L.fh + 0.1, 0);
        items.push([p[0], p[2], FACE[face][2], 1, null, p[1]]);
      }
    }
  }
  return D.place(ctx, 'wall-units', P.acUnit(), items, { aoH: 0.5, lamp: 0.6, audit: false });
}

// blade signs off the shop buildings' street faces: a dark box with lit caps, three neon pictograms down each side
export function bladeSigns(ctx, TW, { R, neon = [], signs = [], share = 0.6 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.shop < 0 || R() > share) continue;
    const face = T.shop, fw = faceW(T, face), [fx, fz, ry] = FACE[face], c = neon[Math.floor(R() * neon.length)];
    const u = (R() < 0.5 ? -1 : 1) * (fw / 2 - 0.9), y = 7.6 + R() * Math.max(0, Math.min(8, T.H - 12)), p = onFace(T, face, u, y, 0);
    items.push([p[0], p[2], ry, 1, c.clone().lerp(new THREE.Color(1, 1, 1), 0.3), p[1]]);
    // the pictograms: on both sides of the box, which stands out from the wall along the face's normal
    const cx = p[0] + fx * 0.95, cz = p[2] + fz * 0.95;
    for (const sd of [-1, 1]) for (let g = -1; g <= 1; g++) signs.push([cx + (fx ? 0 : sd * 0.2), p[1] + g * 0.96, cz + (fz ? 0 : sd * 0.2), ry + Math.PI / 2, 0.86, 0.86, Math.floor(R() * 8), c]);
    ctx.pools.push([cx, cz, 5, 5, 0, 0.3, [c.r, c.g, c.b]]);
  }
  D.place(ctx, 'blade-signs', P.bladeSign(), items, { aoH: 9, lamp: 0.1, audit: false });
  return signs;
}

// an awning over most shopfronts, as wide as the shop, in the shop's own colour
export function awnings(ctx, TW, { R, share = 0.62 } = {}) {
  const items = [];
  for (const T of TW) {
    if (T.shop < 0 || R() > share) continue;
    const face = T.shop, fw = faceW(T, face), L = faceLayout(fw, T.H, T.win, true), p = onFace(T, face, 0, 3.9, 0);
    items.push([p[0], p[2], FACE[face][2], 1, T.accent.clone().lerp(new THREE.Color(1, 1, 1), 0.25).multiplyScalar(0.7), p[1], fw - 2 * L.pier - 0.5]);
  }
  return D.place(ctx, 'awnings', P.awning(), items, { aoH: 0.3, lamp: 0.7, audit: false });
}

// the street: cars parked in rows in the lots behind the pavement (never on it, never near the road's wall), planters
// and telephone boxes on the pavement
export function street(ctx, { R, free, cars = 12, planters = 22, boxes = 6, tints = [] } = {}) {
  const T = ctx.track, car = [[], [], []], plant = [], box = [];
  const lot = (x, z, r) => { const e = ctx.edge(x, z); return e > 6.6 + r && e < 15 && ctx.clear(x, z, r, 6) && free(x, z, r, 0.5) && Math.abs(ctx.hAt(x, z) - ctx.hAt(x + 1.5, z + 1.5)) < 0.12; };
  for (let k = 0; k < cars; k++) {
    const sp = D.besideRoad(ctx, (x, z) => lot(x, z, 2.4), { reach: [8.5, 12.5], tries: 250 }); if (!sp) continue;
    const i = sp[4], off = Math.hypot(sp[0] - T.x[i], sp[1] - T.z[i]), n = 2 + Math.floor(R() * 3);
    for (let j = 0; j < n; j++) {
      const q = T.point(sp[2] + j * 5.6, sp[3] * off); if (!lot(q[0], q[2], 2.3) || R() < 0.15) continue;
      const ii = Math.floor(T.wrapS(sp[2] + j * 5.6) / T.step) % T.n;
      free.take(q[0], q[2], 2.4); car[Math.floor(R() * 3)].push([q[0], q[2], T.psi[ii] + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.06, 1, tints[Math.floor(R() * tints.length)]]);
    }
  }
  const walk = (x, z, r) => { const e = ctx.edge(x, z); return e > 0.9 + r && e < 5.2 && ctx.clear(x, z, r, 0.6) && free(x, z, r); };
  for (let k = 0; k < planters; k++) { const sp = D.besideRoad(ctx, (x, z) => walk(x, z, 0.95), { reach: [1.9, 4.4], tries: 200 }); if (!sp) continue; free.take(sp[0], sp[1], 0.95); plant.push([sp[0], sp[1], T.psi[sp[4]] + Math.PI / 2, 1, null]); }
  for (let k = 0; k < boxes; k++) { const sp = D.besideRoad(ctx, (x, z) => walk(x, z, 0.75), { reach: [2.2, 4.4], tries: 200 }); if (!sp) continue; free.take(sp[0], sp[1], 0.75); box.push([sp[0], sp[1], T.psi[sp[4]] + (sp[3] > 0 ? -Math.PI / 2 : Math.PI / 2), 1, null]); ctx.pools.push([sp[0], sp[1], 4, 4, 0, 0.4, [0.6, 0.85, 1]]); }
  car.forEach((list, v) => D.place(ctx, 'parked-cars-' + v, P.parkedCar(v), list, { aoH: 0.9, lamp: 0.45 }));
  D.place(ctx, 'planters', P.planter(), plant, { aoH: 0.6, lamp: 0.7 }); D.place(ctx, 'phone-boxes', P.phoneBox(), box, { aoH: 2.3, lamp: 0.3 });
}

// cables of small lights across the road, from a lamp post to the one facing it (every `every`-th pair), well over the cars
export function festoons(ctx, { every = 3, colors = [], sag = 0.9, n = 9, avoid = [] } = {}) {
  const M = ctx.mounts.filter((m) => (m.style || 'arm') === 'arm'), spans = [];
  for (let k = 0; k + 1 < M.length; k += 2 * every) {
    const a = M[k], b = M[k + 1]; if (Math.hypot(a.x - b.x, a.z - b.z) > 22 || avoid.some((q) => Math.hypot(q.x - a.x, q.z - a.z) < 40)) continue; // (round 2: none near a speed camera's gantry)
    const ya = a.y + 7.75, yb = b.y + 7.75; spans.push([a.x, ya, a.z, b.x, yb, b.z, sag]);
    for (let j = 1; j < n; j++) { const t = j / n, c = colors[(j + k) % colors.length]; ctx.glow(a.x + (b.x - a.x) * t, ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag - 0.14, a.z + (b.z - a.z) * t, c, 0.95); }
  }
  return D.cables(ctx, spans, { name: 'festoon-cables' });
}

// every lamp's light in the air: a cone from its head to the road
export function lampCones(ctx, { k = 0.15, radius = 3.9 } = {}) {
  const items = [];
  for (const m of ctx.mounts) {
    if ((m.style || 'arm') !== 'arm') continue;
    const L = Math.hypot(m.ax, m.az) || 1, x = m.x + m.ax / L * 2.3, z = m.z + m.az / L * 2.3, c = m.color;
    items.push([x, m.y + 7.62, z, radius, 7.6, [c.r, c.g, c.b]]);
  }
  return D.cones(ctx, items, { k });
}
