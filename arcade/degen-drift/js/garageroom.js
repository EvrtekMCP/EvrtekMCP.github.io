// DEGEN DRIFT: the garage room (11-28 (5); Evrtek on test v29: "it's a garage, why are we looking at an open road?" and
// "the pick your ride should not be on a track, the outer two cars are clipping through the metal fencing").
// One closed workshop, built once at load from code (no files): a concrete floor with a little sheen, block walls, a
// roller door, a hex grid of light tubes over the turntables with strip lights beyond it, cyan and pink neon, and the
// shop's clutter along the walls (tool chests, a workbench under a pegboard, tyre stacks, a shelf rack, drums, a
// compressor, a drinks fridge). The garage screen puts the car on the middle turntable; PICK YOUR RIDE puts the three
// starters on three (main.js garageCam / pickCam move the turntables with them). Nothing on the floor stands within the
// cars' turning circles: the props keep to a strip along the walls (obstacles(), checked by tools/test/garageroom.mjs).
// Like the courses, it is lit once: the light (the tubes, the neon, the bench lamp) is baked into vertex colours at load
// and every material is unlit, so it costs no lights at run time. Draws: floor, walls, doors, pegboard, props (ceiling and
// beams too), tubes, glows, the floor's sheen, and two per turntable shown. The sheen is the tubes and neon mirrored in
// the floor, worked out in the vertex shader (each light's image where the eye's ray to it meets the floor), spread
// toward the eye the way a rough floor spreads it, patchy by a grain texture; off on the low tier. The room's materials
// take no fog and keep one program key (a new course's fog never recompiles them).
// The room sits far below every course (ROOM_AT) and the course's world is hidden while it shows, so nothing of a
// course can stand in it; the car's finish reflects the room from its own cube map (main.js, reflect.js bakeRoom).
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';
import { grain } from './textures.js?v=1.2.8';
import { NameSign } from './garagesign.js?v=1.2.8';
import { FloorMirror } from './floormirror.js?v=1.2.8';
import { colour as classColour } from './classbadges.js?v=1.2.8';

export const ROOM_AT = new THREE.Vector3(0, -400, 0);
// half width, the back and front walls, the ceiling (metres, the room's own frame: the middle turntable at 0, 0, 0)
export const ROOM = { xw: 10.5, zb: -5.4, zf: 19, h: 6.0 };
export const DISC = { r: 2.55, h: 0.06 };
// the light the car is tinted by in the room (carmesh.js update), linear
export const ROOM_LIGHT = [1.12, 1.1, 1.18];
export const SHOP_SIGN = ['CAR', 'SHOP']; // 11-30: the name sign's two lines in the car shop
// 11-28 (6), the toggle (Evrtek said yes to the turning turntable, "as a toggle in the code, on by default"): spin on, the
// garage's turntable turns slowly with the car on it (rate: radians a second, a turn in about 42 s) and the camera holds
// still, square to the door; spin off, the car stands still and the camera sways round it as before (11-28 (5)). It
// keeps turning while a part is previewed: the preview is on the bars, not on the car.
export const TURNTABLE = { spin: true, rate: 0.15 };

const lin = (hex) => new THREE.Color(hex);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat = false) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- the light, baked
// tubes and neon as points (a long one as a row of them); down: a ceiling fixture lights downward only; wrap: neon on
// a wall lights the wall beside it too; s: softening (metres squared), so a wall right behind a tube does not blow out
const WHITE = [1.0, 0.99, 1.04], PINKL = [1.0, 0.16, 0.62], CYANL = [0.18, 0.9, 1.0], WARML = [1.0, 0.72, 0.42], LILACL = [0.66, 0.5, 0.95];
// 11-28 (6): the name sign's board on the back wall, right of the door (seen in the garage's camera beside the stat panel
// on a computer and a phone, and on PICK YOUR RIDE): its face's middle, width and height (the room's frame)
export const NAME_BOARD = { x: 3.87, y: 3.32, w: 2.5, h: 1.05 };
function lights() {
  const L = [], { xw, zb } = ROOM;
  // the hex grid over the turntables (x -8.4..8.4, z -3.2..3.2), as a grid of downward panels
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) L.push({ p: [-7.7 + i * 2.2, 5.75, -2.6 + k * 2.6], c: WHITE, k: 0.42, down: 1, s: 0.6 });
  // the strip lights over the front of the room
  for (const x of [-5.5, 0, 5.5]) for (const z of [7.5, 13.5]) L.push({ p: [x, 5.6, z], c: WHITE, k: 1.4, down: 1, s: 0.6 });
  // pink neon along the back wall, cyan round the door, cyan along both side walls
  for (let x = -10; x <= 10.01; x += 1.25) if (Math.abs(x) > 2.7 && !(x > 2.6 && x < 5.6)) L.push({ p: [x, 3.3, zb + 0.1], c: PINKL, k: 0.075, wrap: 0.7, s: 0.12 }); // (11-28 (6): none behind the name sign)
  for (let y = 0.4; y <= 4.2; y += 0.95) for (const x of [-2.36, 2.36]) L.push({ p: [x, y, zb + 0.12], c: CYANL, k: 0.09, wrap: 0.7, s: 0.1 });
  for (let x = -2; x <= 2.01; x += 1) L.push({ p: [x, 4.2, zb + 0.12], c: CYANL, k: 0.09, wrap: 0.7, s: 0.1 });
  for (const sx of [-1, 1]) for (let z = -4.5; z <= 17.5; z += 1.6) L.push({ p: [sx * (xw - 0.1), 3.3, z], c: CYANL, k: 0.07, wrap: 0.7, s: 0.12 });
  // the neon sign over the bench, the bench lamp, the fridge; 11-28 (6): and the name sign (the signs' own colours follow
  // the car's class, so the light they leave on the wall is a neutral lilac; their glows carry the colour)
  L.push({ p: [-5.5, 4.3, zb + 0.25], c: LILACL, k: 0.3, wrap: 0.5, s: 0.3 });
  L.push({ p: [NAME_BOARD.x, NAME_BOARD.y, zb + 0.3], c: LILACL, k: 0.2, wrap: 0.5, s: 0.3 });
  for (const x of [-7, -5.5, -4]) L.push({ p: [x, 2.45, zb + 0.45], c: WARML, k: 0.22, down: 1, s: 0.08 });
  L.push({ p: [-xw + 0.9, 1.0, 9.0], c: CYANL, k: 0.25, s: 0.2 });
  return L;
}
function lightAt(L, x, y, z, nx, ny, nz, out) {
  const amb = 0.075 + 0.035 * ny; // a little bounce from the floor and the ceiling
  let r = amb * 0.92, g = amb * 0.88, b = amb * 1.1;
  for (const l of L) {
    let dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z;
    const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1e-4;
    dx /= d; dy /= d; dz /= d;
    let f = nx * dx + ny * dy + nz * dz;
    if (l.wrap) f = (f + l.wrap) / (1 + l.wrap);
    if (f <= 0) continue;
    if (l.down) { if (dy <= 0) continue; f *= dy; }
    const a = l.k * f * 9 / (d2 + l.s);
    r += l.c[0] * a; g += l.c[1] * a; b += l.c[2] * a;
  }
  out[0] = r; out[1] = g; out[2] = b; return out;
}

// ---------------------------------------------------------------- a bag of parts, baked and merged
class Parts {
  constructor() { this.list = []; this.foot = []; }
  // geo: any three geometry (made non-indexed); color: the albedo (linear), or with emit the colour as it glows
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    this.list.push({ g, color, emit: !!o.emit, ao: o.ao !== false, clutter: !!this.clutter });
    return g;
  }
  // a box from corner to corner; foot: it stands on the floor (an obstacle and a contact shadow)
  box(x0, y0, z0, x1, y1, z1, color, o = {}) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (o.foot) this.foot.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
    return this.add(g, color, o);
  }
  cyl(x, y0, z, r, h, color, o = {}) {
    const g = new THREE.CylinderGeometry(o.r1 ?? r, r, h, o.segs || 16, 1, !!o.open);
    if (o.lay === 'x') { g.rotateZ(Math.PI / 2); g.translate(x, y0 + r, z); } else if (o.lay === 'z') { g.rotateX(Math.PI / 2); g.translate(x, y0 + r, z); } else g.translate(x, y0 + h / 2, z);
    if (o.foot) this.foot.push(o.lay === 'x' ? [x - h / 2, z - r, x + h / 2, z + r] : o.lay === 'z' ? [x - r, z - h / 2, x + r, z + h / 2] : [x - r, z - r, x + r, z + r]);
    return this.add(g, color, o);
  }
  // a tyre lying flat (a short fat ring)
  tyre(x, y0, z, r = 0.33, w = 0.24, color = lin('#17161b'), o = {}) {
    const g = new THREE.TorusGeometry(r - w * 0.42, w * 0.5, 6, 16); g.rotateX(Math.PI / 2); g.scale(1, 0.92, 1); g.translate(x, y0 + w * 0.46, z);
    if (o.foot) this.foot.push([x - r, z - r, x + r, z + r]);
    return this.add(g, color, o);
  }
  // a tube of light from a to b (a thin box), glowing
  tube(a, b, color, w = 0.05, tag = null) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
    const g = new THREE.BoxGeometry(w, w, len);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...a), new THREE.Vector3(...b), Math.abs(dy) > 0.9 * len ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
    g.applyMatrix4(m); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const r = this.add(g, color, { emit: true }); if (tag) this.list[this.list.length - 1].tag = tag; return r;
  }
  // every vertex: its albedo times the light where it is, darkened near the floor (ao); keep uv if every part has it
  build(L, aoFn) {
    const n = this.list.reduce((s, p) => s + p.g.attributes.position.count, 0), uv = this.list.every((p) => p.g.attributes.uv);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uvs = uv ? new Float32Array(n * 2) : null, lt = [0, 0, 0];
    let o = 0;
    for (const p of this.list) {
      const P = p.g.attributes.position, N = p.g.attributes.normal, U = p.g.attributes.uv;
      p.start = o; p.count = P.count; // (11-28 (6): where a part's vertices went, so a sign can be recoloured in place)
      // a small part (a tyre, a handle, a drawer's line) is lit once per facing at its middle, not at every vertex
      if (!p.g.boundingSphere) p.g.computeBoundingSphere();
      const bs = p.g.boundingSphere, small = !p.emit && bs.radius < 0.45, memo = small ? new Map() : null;
      for (let i = 0; i < P.count; i++, o++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z;
        if (uvs) { uvs[o * 2] = U.getX(i); uvs[o * 2 + 1] = U.getY(i); }
        if (p.emit) { col[o * 3] = p.color.r; col[o * 3 + 1] = p.color.g; col[o * 3 + 2] = p.color.b; continue; }
        if (small) {
          const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), key = Math.round(nx * 4) * 100 + Math.round(ny * 4) * 10 + Math.round(nz * 4);
          let m = memo.get(key); if (!m) { m = lightAt(L, bs.center.x, bs.center.y, bs.center.z, nx, ny, nz, [0, 0, 0]); memo.set(key, m); }
          lt[0] = m[0]; lt[1] = m[1]; lt[2] = m[2];
        } else lightAt(L, x, y, z, N.getX(i), N.getY(i), N.getZ(i), lt);
        const ao = p.ao ? aoFn(x, y, z, N.getY(i)) : 1;
        col[o * 3] = p.color.r * lt[0] * ao; col[o * 3 + 1] = p.color.g * lt[1] * ao; col[o * 3 + 2] = p.color.b * lt[2] * ao;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.computeBoundingSphere();
    for (const p of this.list) p.g.dispose();
    return g;
  }
}

// a flat grid, lit per vertex (the floor, the walls, the ceiling): o origin, u and v the two edge vectors, nu x nv
// cells; uvScale: metres per texture repeat (u along u, v along v), or vTo: v runs 0..1 over the edge (the wall's height)
function grid(Lt, o, u, v, nu, nv, nrm, albedo, uvU, uvV, aoFn) {
  const nvx = (nu + 1) * (nv + 1), pos = new Float32Array(nvx * 3), col = new Float32Array(nvx * 3), uvs = new Float32Array(nvx * 2), idx = [], lt = [0, 0, 0];
  const lu = Math.hypot(...u), lv = Math.hypot(...v);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = i / nu, b = j / nv, k = j * (nu + 1) + i;
    const x = o[0] + u[0] * a + v[0] * b, y = o[1] + u[1] * a + v[1] * b, z = o[2] + u[2] * a + v[2] * b;
    pos.set([x, y, z], k * 3);
    lightAt(Lt, x, y, z, nrm[0], nrm[1], nrm[2], lt);
    const ao = aoFn ? aoFn(x, y, z, nrm[1]) : 1;
    col.set([albedo.r * lt[0] * ao, albedo.g * lt[1] * ao, albedo.b * lt[2] * ao], k * 3);
    uvs.set([uvU ? a * lu / uvU : a, uvV ? b * lv / uvV : b], k * 2);
    if (i < nu && j < nv) { const q = k + nu + 1; idx.push(k, k + 1, q, k + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(idx);
  // the winding faces nrm
  const t = new THREE.Vector3().fromArray(u).cross(new THREE.Vector3().fromArray(v));
  if (t.dot(new THREE.Vector3().fromArray(nrm)) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const s = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = s; } }
  return g;
}
function mergeIdx(list) {
  const out = new THREE.BufferGeometry(), nv = list.reduce((a, g) => a + g.attributes.position.count, 0), ni = list.reduce((a, g) => a + g.index.count, 0);
  const P = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of list) { P.set(g.attributes.position.array, vo * 3); C.set(g.attributes.color.array, vo * 3); U.set(g.attributes.uv.array, vo * 2); const s = g.index.array; for (let k = 0; k < s.length; k++) I[io + k] = s[k] + vo; vo += g.attributes.position.count; io += s.length; g.dispose(); }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1));
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------- the textures (drawn once)
function floorTex() {
  const S = 512, [c, g] = canvas(S, S), R = rng(41);
  g.fillStyle = '#75717e'; g.fillRect(0, 0, S, S);
  const blot = (x, y, r, col) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } };
  for (let i = 0; i < 70; i++) blot(R() * S, R() * S, 25 + R() * 80, R() < 0.5 ? 'rgba(255,250,255,0.06)' : 'rgba(30,22,40,0.08)');
  // trowel sweeps
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 40 + R() * 90, a = R() * 6; g.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(20,14,30,0.04)'; g.lineWidth = 6 + R() * 14; g.beginPath(); g.arc(x, y, r, a, a + 0.8 + R()); g.stroke(); }
  // oil spots and tyre scuffs
  for (let i = 0; i < 5; i++) blot(R() * S, R() * S, 8 + R() * 22, 'rgba(18,12,24,0.28)');
  for (let i = 0; i < 4; i++) { const y = R() * S, x = R() * S; g.strokeStyle = 'rgba(16,12,22,0.12)'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 60, y + 20, x + 120, y - 30, x + 190, y + 10); g.stroke(); }
  // grain
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const q = R(), n = (q - 0.5) * 22 + (q > 0.988 ? 22 : 0) - (q < 0.008 ? 26 : 0); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  // the saw-cut joints at the tile's edges (a 4 m grid) and a hairline crack
  g.fillStyle = 'rgba(20,16,28,0.75)'; g.fillRect(0, 0, S, 3); g.fillRect(0, 0, 3, S);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 3, S, 1); g.fillRect(3, 0, 1, S);
  g.strokeStyle = 'rgba(25,18,32,0.45)'; g.lineWidth = 1.2; g.beginPath(); let x = 300, y = 3; g.moveTo(x, y); while (y < 200) { x += (R() - 0.5) * 18; y += 8 + R() * 10; g.lineTo(x, y); } g.stroke();
  return tex(c, true);
}
// 4 m of wall, floor to ceiling: painted block, a darker band to 1.2 m with a pink pin line on it
function wallTex() {
  const W = 512, H = 768, [c, g] = canvas(W, H), R = rng(77), ppm = H / ROOM.h, bw = 0.4 * W / 4, bh = 0.2 * ppm;
  for (let row = 0; row * bh < H; row++) {
    const y = H - (row + 1) * bh, off = row % 2 ? bw / 2 : 0, low = (row + 0.5) * bh < 1.2 * ppm;
    for (let x = -off; x < W; x += bw) {
      const v = (R() - 0.5) * 10, base = low ? [44, 38, 56] : [72, 64, 88];
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v + 2})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      if (R() < 0.22) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x + 1 + R() * bw * 0.5, y + 1, bw * 0.4, bh - 2); }
    }
    g.fillStyle = low ? 'rgba(18,14,24,0.9)' : 'rgba(30,26,40,0.9)'; g.fillRect(0, y, W, 1.6);
  }
  for (let x = 0; x < W; x += bw) for (let row = 0; row * bh < H; row++) { const off = row % 2 ? bw / 2 : 0; g.fillStyle = 'rgba(24,20,32,0.85)'; g.fillRect(x - off + bw - 1, H - (row + 1) * bh, 1.6, bh); }
  // the pin line at 1.2 m and grime at the foot
  const py = H - 1.2 * ppm; g.fillStyle = '#ff4fae'; g.fillRect(0, py - 3, W, 5); g.fillStyle = 'rgba(255,180,230,0.6)'; g.fillRect(0, py - 2, W, 1);
  const gr = g.createLinearGradient(0, H, 0, H - 0.6 * ppm); gr.addColorStop(0, 'rgba(10,8,14,0.55)'); gr.addColorStop(1, 'rgba(10,8,14,0)'); g.fillStyle = gr; g.fillRect(0, H - 0.6 * ppm, W, 0.6 * ppm);
  for (let i = 0; i < 8; i++) { const x = R() * W, y = R() * H * 0.7; const s = g.createLinearGradient(0, y, 0, y + 90); s.addColorStop(0, 'rgba(12,10,18,0.12)'); s.addColorStop(1, 'rgba(12,10,18,0)'); g.fillStyle = s; g.fillRect(x, y, 6 + R() * 10, 90); }
  return tex(c, true);
}
// a roller door, 4.4 m wide and 4.2 high: steel slats, a bottom rail with a handle
function doorTex() {
  const S = 512, [c, g] = canvas(S, S), R = rng(5), sl = S / 42;
  for (let i = 0; i < 42; i++) {
    const y = i * sl, gr = g.createLinearGradient(0, y, 0, y + sl);
    gr.addColorStop(0, '#9aa0b2'); gr.addColorStop(0.45, '#7d8396'); gr.addColorStop(0.8, '#5d6274'); gr.addColorStop(1, '#2c2f3a');
    g.fillStyle = gr; g.fillRect(0, y, S, sl);
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + R() * 0.04})`; g.fillRect(R() * S, 0, 1 + R() * 2, S); }
  g.fillStyle = '#3a3d4a'; g.fillRect(0, S - 22, S, 22); g.fillStyle = '#1d1f27'; g.fillRect(0, S - 6, S, 6);
  g.fillStyle = '#c8ccd8'; g.fillRect(S / 2 - 34, S - 18, 68, 6); g.fillStyle = '#22242c'; g.fillRect(S / 2 - 6, S - 40, 12, 16);
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(20,18,26,0.25)'; g.lineWidth = 2; const x = R() * S, y = S * (0.6 + R() * 0.35); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + R() * 40, y + (R() - 0.5) * 8); g.stroke(); }
  return tex(c);
}
// the pegboard over the bench: holes, and the tools hanging on it (spanners, drivers, a hammer, pliers, sockets)
function pegTex() {
  const W = 512, H = 192, [c, g] = canvas(W, H), R = rng(9);
  g.fillStyle = '#3d3650'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#231f2e'; for (let y = 8; y < H; y += 12) for (let x = 8; x < W; x += 12) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
  const steel = (a) => `rgba(${200 + a},${204 + a},${214 + a},1)`;
  // spanners, small to big
  for (let i = 0; i < 9; i++) {
    const x = 24 + i * 16, len = 50 + i * 7, w = 5 + i * 0.35;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 2, 20 + 2, w, len);
    g.fillStyle = steel(-i * 3); g.fillRect(x, 20, w, len);
    g.beginPath(); g.arc(x + w / 2, 20, w * 0.95, 0, 7); g.fill(); g.beginPath(); g.arc(x + w / 2, 20 + len, w * 0.85, 0, 7); g.fill();
    g.fillStyle = '#3d3650'; g.fillRect(x + w / 2 - 1.5, 20 - w, 3, w * 0.9);
  }
  // drivers: pink and cyan handles
  for (let i = 0; i < 7; i++) {
    const x = 190 + i * 15, h = 26 + (i % 3) * 6;
    g.fillStyle = steel(0); g.fillRect(x + 2.5, 22 + h, 2.5, 40 + (i % 2) * 10);
    g.fillStyle = i % 2 ? '#ff3fa4' : '#36d8ee'; g.beginPath(); g.roundRect(x, 22, 8, h, 3); g.fill();
  }
  // a hammer and pliers
  g.fillStyle = '#c7a26a'; g.fillRect(320, 40, 7, 92); g.fillStyle = steel(-20); g.fillRect(304, 30, 40, 14);
  g.fillStyle = '#ff3fa4'; g.save(); g.translate(380, 40); g.rotate(0.12); g.fillRect(0, 30, 6, 60); g.restore(); g.save(); g.translate(392, 40); g.rotate(-0.12); g.fillRect(0, 30, 6, 60); g.restore();
  g.fillStyle = steel(-10); g.beginPath(); g.arc(388, 64, 9, 0, 7); g.fill();
  // a socket rail
  g.fillStyle = '#2a2633'; g.fillRect(420, 120, 80, 10);
  for (let i = 0; i < 8; i++) { g.fillStyle = steel(-i * 4); g.fillRect(424 + i * 9.5, 102 - i * 1.2, 7, 18 + i * 1.2); }
  // a coil of air hose
  g.strokeStyle = '#2bd0e8'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(460, 52, 26 - k * 2, 30 - k * 2, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(R() * W, R() * H, 20, 2); }
  return tex(c);
}
// a turntable's top: dark steel plates, brushed rings, seams, a cyan ring near the edge; the corner is the side's glow
function discTex() {
  const S = 256, [c, g] = canvas(S, S), m = S / 2, R = rng(3);
  g.fillStyle = '#4fe6ff'; g.fillRect(0, 0, S, S); // (the corners: the side band reads them)
  g.fillStyle = '#2d2b36'; g.beginPath(); g.arc(m, m, m - 1, 0, 7); g.fill();
  for (let r = 6; r < m - 14; r += 3) { g.strokeStyle = `rgba(255,255,255,${0.015 + R() * 0.03})`; g.lineWidth = 1; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(10,8,16,0.8)'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(m + Math.cos(a) * 22, m + Math.sin(a) * 22); g.lineTo(m + Math.cos(a) * (m - 14), m + Math.sin(a) * (m - 14)); g.stroke(); }
  g.fillStyle = '#1e1c26'; g.beginPath(); g.arc(m, m, 20, 0, 7); g.fill();
  g.strokeStyle = '#59e9ff'; g.lineWidth = 4; g.beginPath(); g.arc(m, m, m - 9, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(89,233,255,0.35)'; g.lineWidth = 9; g.beginPath(); g.arc(m, m, m - 9, 0, 7); g.stroke();
  g.strokeStyle = '#141219'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, m - 2, 0, 7); g.stroke();
  return tex(c);
}
// the glows: left half a soft line (across: a falloff from the middle), right half a soft round blob
function glowTex() {
  const [c, g] = canvas(128, 64), d = g.createImageData(128, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
    let a;
    if (x < 64) { const q = (y + 0.5) / 32 - 1; a = Math.exp(-q * q * 4.5) * (1 - sstep(0.85, 1, Math.abs(q))); }
    else { const qx = (x - 64 + 0.5) / 32 - 1, qy = (y + 0.5) / 32 - 1, r2 = qx * qx + qy * qy; a = Math.exp(-r2 * 3.2) * (1 - sstep(0.7, 1, Math.sqrt(r2))); }
    const i = (y * 128 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.round(a * 255); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; return t;
}

// ---------------------------------------------------------------- the floor's sheen
// Each light segment (a to b) is drawn on the floor where its mirror image shows: the eye's ray to the image (the
// segment mirrored under the floor) meets the floor there. A rough floor spreads the image toward and away from the eye
// (spread), so a line across the view smears into a streak toward the viewer; a grain texture makes it patchy; it is
// brighter at a grazing look (a rough Fresnel). Additive, over the floor, under everything standing on it.
const SHEEN = 0.34;
function sheenMaterial(mask) {
  const m = new THREE.ShaderMaterial({
    uniforms: { floorY: { value: 0 }, mask: { value: mask }, k: { value: SHEEN }, spread: { value: 0.75 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, // (a quad's winding follows the eye)
    vertexShader: `attribute vec3 aB; attribute vec3 aC; attribute vec3 color; uniform float floorY; uniform float spread;
      varying vec3 vCol; varying vec2 vQ; varying vec2 vXZ; varying float vLen; varying float vEnd;
      vec3 mir(vec3 L) { vec3 C = cameraPosition, M = vec3(L.x, 2.0 * floorY - L.y, L.z); float t = (floorY + 0.003 - C.y) / min(M.y - C.y, -1e-3); return C + (M - C) * clamp(t, 0.0, 1.0); }
      void main() {
        vec3 pa = mir((modelMatrix * vec4(position, 1.0)).xyz), pb = mir((modelMatrix * vec4(aB, 1.0)).xyz);
        vec2 d = pb.xz - pa.xz; float len = length(d); d = len > 1e-4 ? d / len : vec2(1.0, 0.0);
        vec2 n = vec2(-d.y, d.x);
        vec3 P = mix(pa, pb, aC.x);
        vec2 e = P.xz - cameraPosition.xz; float de = length(e); e = de > 1e-4 ? e / de : n;
        float far = clamp(distance(P, cameraPosition) / 12.0, 0.4, 2.0);
        float wn = aC.z + spread * far * abs(dot(e, n)), wd = aC.z + spread * far * abs(dot(e, d));
        P.xz += n * aC.y * wn + d * (aC.x * 2.0 - 1.0) * wd;
        vQ = vec2(aC.x * (len + 2.0 * wd) - wd, aC.y); vLen = len; vEnd = wd; vXZ = P.xz;
        float cosT = clamp((cameraPosition.y - floorY) / max(distance(P, cameraPosition), 1e-3), 0.0, 1.0);
        vCol = color * mix(0.25, 1.0, pow(1.0 - cosT, 2.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
      }`,
    fragmentShader: `uniform sampler2D mask; uniform float k; varying vec3 vCol; varying vec2 vQ; varying vec2 vXZ; varying float vLen; varying float vEnd;
      void main() {
        float across = exp(-vQ.y * vQ.y * 3.2) * (1.0 - smoothstep(0.8, 1.0, abs(vQ.y)));
        float along = smoothstep(-vEnd, 0.0, vQ.x) * (1.0 - smoothstep(vLen, vLen + vEnd, vQ.x));
        float m = 0.35 + 0.9 * texture2D(mask, vXZ * 0.11).g;
        vec3 c = vCol * across * along * m * k;
        if (max(c.r, max(c.g, c.b)) < 0.002) discard;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
function sheenGeo(segs) {
  const n = segs.length, A = new Float32Array(n * 12), B = new Float32Array(n * 12), Cc = new Float32Array(n * 12), col = new Float32Array(n * 12), idx = new Uint32Array(n * 6);
  segs.forEach(([a, b, c, w], s) => {
    [[0, -1], [0, 1], [1, -1], [1, 1]].forEach(([u, v], k) => { const o = (s * 4 + k) * 3; A.set(a, o); B.set(b, o); Cc.set([u, v, w], o); col.set(c, o); });
    idx.set([s * 4, s * 4 + 2, s * 4 + 1, s * 4 + 1, s * 4 + 2, s * 4 + 3], s * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('aB', new THREE.BufferAttribute(B, 3)); g.setAttribute('aC', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 6), 40);
  return g;
}

// ---------------------------------------------------------------- the room
const SOFT = { z: [-1.9, 1.7], w: 0.55, edge: 0.4, k: 0.3 }; // the softbox's strips: their middles, half width, the edge's softness, the light
const PINK = new THREE.Color(1.6, 0.2, 0.8), CYAN = new THREE.Color(0.28, 1.45, 1.75), TUBE = new THREE.Color(1.75, 1.78, 1.9), WARM = new THREE.Color(1.6, 1.12, 0.62);
const TUBE_SHEEN = TUBE.clone().multiplyScalar(0.4); // the white tubes in the floor: many side by side, so each one dimmer
// 11-28 (6): a class's neon (its badge's colour, classbadges.js) as bright as the room's own neon tubes
const CLASS_HEX = { tuner: classColour('tuner'), muscle: classColour('muscle'), euro: classColour('euro'), shop: '#5dffb0' };
const GREEN = new THREE.Color(0.25, 1.5, 0.7), WARMW = new THREE.Color(0.95, 0.88, 0.68);
// 11-30: the two places this room stands for (setPlace): the neon by its tag, each material's color over its baked light,
// the light on the car, the floor's sheen, whether the workshop's clutter stands along the walls
const PLACES = {
  garage: { neon: { strip: PINK, door: CYAN, side: CYAN }, floor: [1, 1, 1], wall: [1, 1, 1], props: [1, 1, 1], door: [1, 1, 1], light: ROOM_LIGHT, sheen: 1, clutter: true },
  shop: { neon: { strip: GREEN, door: WARMW, side: GREEN }, floor: [1.5, 1.43, 1.3], wall: [1.95, 1.8, 1.5], props: [1.7, 1.6, 1.4], door: [1.6, 1.05, 0.78], light: [1.16, 1.14, 1.16], sheen: 1, clutter: false },
};
export const neonOf = (hex) => { const c = new THREE.Color(hex); return new THREE.Color(c.r * 1.55 + 0.08, c.g * 1.55 + 0.08, c.b * 1.55 + 0.08); };
export class GarageRoom {
  constructor(tier = 1) {
    this.root = new THREE.Group(); this.root.name = 'garage-room'; this.root.position.copy(ROOM_AT); this.root.visible = false;
    this.textures = []; this.mats = [];
    const L = lights(), { xw, zb, zf, h } = ROOM;
    const T = (t) => { this.textures.push(t); return t; };
    const mat = (o, key) => { const m = new THREE.MeshBasicMaterial(Object.assign({ fog: false }, o)); m.customProgramCacheKey = () => 'dd-room-' + key; this.mats.push(m); return m; };
    const add = (geo, m, name, order = 0) => { const o = new THREE.Mesh(geo, m); o.name = name; o.renderOrder = order; o.matrixAutoUpdate = false; o.updateMatrix(); this.root.add(o); return o; };
    const P = new Parts(), segs = []; // segs: what the floor mirrors ([a, b, colour, half width])
    const seg = (a, b, c, w = 0.05, tag = null) => segs.push([a, b, [c.r, c.g, c.b], w, tag]);

    // ---- the props along the walls (all inside a 1.4 m strip: nothing near the turntables)
    P.clutter = true; // (11-30: what the car shop does without)
    const chest = lin('#d4237a'), chestDk = lin('#5a1036'), steel = lin('#9aa0ae'), dark = lin('#26232e'), wood = lin('#8a6a4e'), card = lin('#a7835a'), drum = lin('#1f8fb0'), red = lin('#c8202c');
    const toolChest = (x0, x1, z0, tall) => {
      const z1 = z0 + 0.62, top = tall ? 1.55 : 1.0;
      P.box(x0, 0.12, z0, x1, top, z1, chest, { foot: true });
      for (let y = 0.3; y < top - 0.08; y += tall ? 0.17 : 0.2) { P.box(x0 + 0.04, y, z1, x1 - 0.04, y + 0.012, z1 + 0.012, chestDk, { ao: false }); P.box(x0 + 0.18, y + 0.06, z1, x1 - 0.18, y + 0.085, z1 + 0.03, steel); }
      for (const x of [x0 + 0.08, x1 - 0.08]) P.cyl(x, 0, z0 + 0.12, 0.06, 0.12, dark, { segs: 8 }), P.cyl(x, 0, z1 - 0.12, 0.06, 0.12, dark, { segs: 8 });
      if (tall) P.box(x0 + 0.03, top, z0 + 0.03, x1 - 0.03, top + 0.38, z1 - 0.05, chest);
    };
    const tyres = (x, z, n) => { for (let i = 0; i < n; i++) P.tyre(x + (i % 2 ? 0.02 : -0.02), i * 0.235, z, 0.33, 0.24, lin('#19171e'), { foot: i === 0 }); };
    // back wall, left to right: tyres, a tall chest, the bench under the pegboard, (the door), drums, the shelf rack, tyres
    tyres(-9.7, zb + 0.4, 5);
    toolChest(-9.05, -7.95, zb + 0.08, true);
    { // the workbench: a steel frame, a wooden top, a shelf, a vice; the bench lamp's bar under the sign
      const x0 = -7.6, x1 = -3.4, z0 = zb + 0.05, z1 = zb + 0.8;
      P.box(x0, 0.9, z0, x1, 0.97, z1, wood, { foot: true });
      for (const x of [x0 + 0.06, x1 - 0.06]) for (const z of [z0 + 0.06, z1 - 0.06]) P.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.9, z + 0.04, dark);
      P.box(x0 + 0.05, 0.22, z0 + 0.05, x1 - 0.05, 0.26, z1 - 0.05, dark);
      for (let i = 0; i < 5; i++) P.box(x0 + 0.3 + i * 0.75, 0.26, z0 + 0.15, x0 + 0.85 + i * 0.75, 0.5 + (i % 2) * 0.12, z0 + 0.6, i % 2 ? card : lin('#4a4f5c'));
      P.box(x1 - 0.5, 0.97, z1 - 0.3, x1 - 0.2, 1.12, z1 - 0.02, steel); P.box(x1 - 0.42, 1.12, z1 - 0.26, x1 - 0.28, 1.2, z1 + 0.06, dark);
      P.box(x0 + 0.5, 0.97, z0 + 0.2, x0 + 0.9, 1.14, z0 + 0.5, lin('#2f9fc0')); P.box(x0 + 1.3, 0.97, z0 + 0.3, x0 + 1.45, 1.27, z0 + 0.45, red);
      P.box(x0 + 0.1, 2.42, z0, x1 - 0.1, 2.5, z0 + 0.3, dark);
      P.tube([x0 + 0.2, 2.4, z0 + 0.26], [x1 - 0.2, 2.4, z0 + 0.26], WARM, 0.035);
    }
    // the door's frame and its guide rails; the door itself is its own mesh below
    P.clutter = false;
    P.box(-2.5, 0, zb, -2.2, 4.45, zb + 0.16, dark, { foot: true }); P.box(2.2, 0, zb, 2.5, 4.45, zb + 0.16, dark, { foot: true }); P.box(-2.5, 4.2, zb, 2.5, 4.6, zb + 0.22, dark);
    P.clutter = true;
    P.cyl(2.98, 0, zb + 0.42, 0.29, 0.88, drum, { foot: true, segs: 14 }); P.cyl(3.62, 0, zb + 0.4, 0.29, 0.88, lin('#2a2a33'), { foot: true, segs: 14 });
    for (const [x, c] of [[2.98, drum], [3.62, lin('#2a2a33')]]) for (const y of [0.25, 0.62]) P.cyl(x, y, zb + 0.41, 0.3, 0.035, c);
    { // the shelf rack: four uprights, four shelves, rims, boxes and cans on them
      const x0 = 4.2, x1 = 8.0, z0 = zb + 0.05, z1 = zb + 0.7;
      for (const x of [x0, x1 - 0.06]) for (const z of [z0, z1 - 0.06]) P.box(x, 0, z, x + 0.06, 2.7, z + 0.06, lin('#3c6fd8'));
      P.foot.push([x0, z0, x1, z1]);
      [0.1, 0.8, 1.5, 2.2].forEach((y, s) => {
        P.box(x0, y, z0, x1, y + 0.05, z1, lin('#e8a020'));
        if (s === 0) for (let i = 0; i < 4; i++) P.tyre(x0 + 0.5 + i * 0.9, y + 0.05, (z0 + z1) / 2, 0.31, 0.22, lin('#19171e'));
        if (s === 1) for (let i = 0; i < 5; i++) P.cyl(x0 + 0.42 + i * 0.72, y + 0.05, (z0 + z1) / 2, 0.29, 0.2, i % 2 ? lin('#c9cdd8') : lin('#e8c36a'), { lay: 'z', segs: 14 });
        if (s >= 2) for (let i = 0; i < 6; i++) { const w = 0.35 + ((i * 7 + s) % 3) * 0.12, hh = 0.28 + ((i * 5 + s) % 3) * 0.1; P.box(x0 + 0.15 + i * 0.6, y + 0.05, z0 + 0.1, x0 + 0.15 + i * 0.6 + w, y + 0.05 + hh, z1 - 0.1, (i + s) % 3 ? card : lin('#d9405a')); }
      });
    }
    tyres(8.75, zb + 0.4, 6); tyres(9.75, zb + 0.4, 4);
    // left wall (x = -xw), back to front: a tall locker, the extinguisher, the compressor, tyres, the fridge
    const lx = -xw;
    P.box(lx, 0, -4.4, lx + 0.65, 2.1, -3.2, lin('#3a3f52'), { foot: true });
    for (const z of [-4.05, -3.55]) P.box(lx + 0.65, 1.2, z - 0.02, lx + 0.67, 1.45, z + 0.02, steel);
    P.cyl(lx + 0.14, 0.45, -2.6, 0.08, 0.5, red, { segs: 10 }); P.box(lx, 0.95, -2.65, lx + 0.06, 1.0, -2.55, dark);
    P.cyl(lx + 0.55, 0.1, -1.2, 0.3, 1.1, red, { lay: 'z', foot: true, segs: 14 }); P.box(lx + 0.3, 0.7, -1.4, lx + 0.8, 0.95, -0.95, dark);
    tyres(lx + 0.45, 1.2, 4); tyres(lx + 0.45, 1.95, 3);
    P.box(lx, 0, 8.4, lx + 0.75, 1.9, 9.6, lin('#2c2f3a'), { foot: true }); P.box(lx + 0.75, 0.12, 8.5, lx + 0.77, 1.8, 9.5, lin('#9ff3ff'), { emit: true });
    toolChest(lx + 0.05, lx + 1.15, 4.2, false);
    // right wall (x = xw): a rack of tyres, an engine on its stand, a second chest, an oil drum
    const rx = xw;
    for (let i = 0; i < 3; i++) tyres(rx - 0.45, -3.6 + i * 0.75, 3 + (i % 2));
    { const x = rx - 0.7, z = 0.6; P.box(x - 0.35, 0, z - 0.4, x + 0.35, 0.08, z + 0.4, dark, { foot: true }); P.box(x - 0.06, 0.08, z - 0.06, x + 0.06, 0.6, z + 0.06, dark); P.box(x - 0.32, 0.6, z - 0.38, x + 0.32, 1.05, z + 0.38, lin('#5c6070')); for (let i = 0; i < 4; i++) P.cyl(x, 1.05, z - 0.27 + i * 0.18, 0.07, 0.14, steel, { segs: 8 }); P.box(x - 0.36, 0.75, z - 0.42, x + 0.36, 0.86, z - 0.38, lin('#ff3fa4')); }
    toolChest(rx - 1.15, rx - 0.05, 3.0, true);
    P.cyl(rx - 0.4, 0, 6.2, 0.29, 0.88, lin('#d23a3a'), { foot: true, segs: 14 });

    // ---- the ceiling, its beams and every light tube
    P.clutter = false;
    { const g = new THREE.PlaneGeometry(2 * xw, zf - zb, 21, 24); g.rotateX(Math.PI / 2); g.translate(0, h, (zb + zf) / 2); P.add(g, lin('#3a3546'), { ao: false }); }
    for (let z = zb + 2.4; z < zf; z += 4.8) P.box(-xw, h - 0.45, z - 0.12, xw, h, z + 0.12, lin('#3a3546'), { ao: false });
    // the hex grid: pointy-top hexagons, edge a, over x -8.4..8.4, z -3.2..3.2, in a frame
    {
      const a = 0.62, hx = Math.sqrt(3) * a, y = h - 0.62, edges = new Map();
      for (let r = -4; r <= 4; r++) for (let q = -7; q <= 7; q++) {
        const cx = q * hx + (r & 1 ? hx / 2 : 0), cz = r * 1.5 * a - 0.1;
        if (Math.abs(cx) > 8.4 - hx / 2 || Math.abs(cz + 0.1) > 3.2 - a * 0.5) continue;
        for (let k = 0; k < 6; k++) {
          const a0 = Math.PI / 6 + k * Math.PI / 3, a1 = a0 + Math.PI / 3;
          const p0 = [cx + a * Math.cos(a0), y, cz + a * Math.sin(a0)], p1 = [cx + a * Math.cos(a1), y, cz + a * Math.sin(a1)];
          const key = [Math.round((p0[0] + p1[0]) * 20), Math.round((p0[2] + p1[2]) * 20)].join();
          if (!edges.has(key)) edges.set(key, [p0, p1]);
        }
      }
      for (const [p0, p1] of edges.values()) { P.tube(p0, p1, TUBE, 0.055); seg(p0, p1, TUBE_SHEEN, 0.05); }
      const fx = 8.75, fz0 = -3.75, fz1 = 3.55, c = [[-fx, fz0], [fx, fz0], [fx, fz1], [-fx, fz1]];
      for (let k = 0; k < 4; k++) { const p0 = [c[k][0], y, c[k][1]], p1 = [c[(k + 1) % 4][0], y, c[(k + 1) % 4][1]]; P.tube(p0, p1, TUBE, 0.07); seg(p0, p1, TUBE_SHEEN, 0.06); }
      for (const x of [-6, 0, 6]) P.box(x - 0.02, y, -0.02, x + 0.02, h, 0.02, dark, { ao: false });
    }
    for (const x of [-5.5, 0, 5.5]) for (const [z0, z1] of [[6, 9], [12, 15]]) { const p0 = [x, h - 0.3, z0], p1 = [x, h - 0.3, z1]; P.box(x - 0.14, h - 0.32, z0 - 0.05, x + 0.14, h - 0.22, z1 + 0.05, dark, { ao: false }); P.tube([x - 0.06, h - 0.34, z0], [x - 0.06, h - 0.34, z1], TUBE, 0.06); P.tube([x + 0.06, h - 0.34, z0], [x + 0.06, h - 0.34, z1], TUBE, 0.06); seg(p0, p1, TUBE_SHEEN, 0.1); }
    // the neon: pink along the back wall either side of the door, cyan round the door and along the side walls
    const neon = (a, b, c, k = 1, tag = null) => { P.tube(a, b, c, 0.045, tag); seg(a, b, k === 1 ? c : c.clone().multiplyScalar(k), 0.04, tag); };
    neon([-10.3, 3.3, zb + 0.09], [-2.75, 3.3, zb + 0.09], PINK, 1, 'strip'); neon([5.5, 3.3, zb + 0.09], [10.3, 3.3, zb + 0.09], PINK, 1, 'strip'); // (11-28 (6): the right one stops at the name sign)
    neon([-2.36, 0.05, zb + 0.2], [-2.36, 4.33, zb + 0.2], CYAN, 1, 'door'); neon([2.36, 0.05, zb + 0.2], [2.36, 4.33, zb + 0.2], CYAN, 1, 'door'); neon([-2.36, 4.33, zb + 0.24], [2.36, 4.33, zb + 0.24], CYAN, 1, 'door');
    for (const sx of [-1, 1]) neon([sx * (xw - 0.08), 3.3, zb + 0.3], [sx * (xw - 0.08), 3.3, zf - 0.3], CYAN, 1, 'side');
    // the sign over the bench, no words: a wheel (cyan, five spokes) on a pink swoosh
    {
      const cx = -5.5, cy = 4.35, z = zb + 0.12, r = 0.55, ring = [];
      for (let k = 0; k <= 28; k++) { const a = k / 28 * Math.PI * 2; ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); }
      for (let k = 0; k < 28; k++) neon(ring[k], ring[k + 1], CYAN, 0.45, 'wheel');
      for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 5; neon([cx + Math.cos(a) * 0.12, cy + Math.sin(a) * 0.12, z], [cx + Math.cos(a) * (r - 0.06), cy + Math.sin(a) * (r - 0.06), z], CYAN, 0.45, 'wheel'); }
      const sw = []; for (let k = 0; k <= 16; k++) { const t = k / 16, x = cx - 1.5 + t * 3.0; sw.push([x, cy - 0.78 + Math.sin(t * Math.PI) * 0.2 - t * 0.1, z]); }
      for (let k = 0; k < 16; k++) neon(sw[k], sw[k + 1], PINK, 0.45, 'swoosh');
      P.box(cx - 1.7, cy - 1.0, zb, cx + 1.7, cy + 0.7, zb + 0.03, lin('#14111c'), { ao: false });
    }
    // 11-28 (6): the name sign's board, right of the door (its tubes, glow and colour: garagesign.js, setSigns below)
    { const B = NAME_BOARD; P.box(B.x - B.w / 2, B.y - B.h / 2, zb, B.x + B.w / 2, B.y + B.h / 2, zb + 0.03, lin('#14111c'), { ao: false }); }

    // ---- bake and build the meshes
    const foot = P.foot;
    const nearWall = (x, z) => Math.min(x + xw, xw - x, z - zb, zf - z);
    const aoFloor = (x, y, z) => {
      let k = 1 - 0.42 * Math.exp(-(nearWall(x, z) ** 2) / 0.45);
      for (const [x0, z0, x1, z1] of foot) { const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1); k *= 1 - 0.5 * Math.exp(-(dx * dx + dz * dz) / 0.09); }
      return k;
    };
    const aoProp = (x, y, z, ny) => (0.55 + 0.45 * sstep(0, 0.45, y)) * (ny < -0.5 && y < 0.3 ? 0.6 : 1);
    const aoWall = (x, y, z) => (0.6 + 0.4 * sstep(0, 0.9, y)) * (0.75 + 0.25 * sstep(0, 0.6, Math.min(h - y, 1)));
    this.foot = foot;

    const floorG = grid(L, [-xw, 0, zf], [2 * xw, 0, 0], [0, 0, zb - zf], 56, 62, [0, 1, 0], lin('#d4d2dc'), 4, 4, aoFloor);
    this.floorTex = T(floorTex());
    this.floorMat = mat({ map: this.floorTex, vertexColors: true }, 'floor'); add(floorG, this.floorMat, 'room-floor');
    const wallA = lin('#ffffff'), walls = [
      grid(L, [-xw, 0, zb], [2 * xw, 0, 0], [0, h, 0], 42, 24, [0, 0, 1], wallA, 4, 0, aoWall),
      grid(L, [xw, 0, zf], [-2 * xw, 0, 0], [0, h, 0], 42, 18, [0, 0, -1], wallA, 4, 0, aoWall),
      grid(L, [-xw, 0, zf], [0, 0, zb - zf], [0, h, 0], 48, 24, [1, 0, 0], wallA, 4, 0, aoWall),
      grid(L, [xw, 0, zb], [0, 0, zf - zb], [0, h, 0], 48, 24, [-1, 0, 0], wallA, 4, 0, aoWall),
    ];
    this.wallTex = T(wallTex());
    this.wallMat = mat({ map: this.wallTex, vertexColors: true }, 'walls'); add(mergeIdx(walls), this.wallMat, 'room-walls');
    // the doors: the one behind the turntables, and one on the front wall (only the reflections see it)
    const doors = [grid(L, [-2.2, 0, zb + 0.04], [4.4, 0, 0], [0, 4.2, 0], 8, 10, [0, 0, 1], lin('#d8dae2'), 0, 0, aoWall), grid(L, [3.2, 0, zf - 0.04], [-6.4, 0, 0], [0, 4.6, 0], 8, 10, [0, 0, -1], lin('#d8dae2'), 0, 0, aoWall)];
    this.doorTex = T(doorTex());
    this.doorMat = mat({ map: this.doorTex, vertexColors: true }, 'doors'); add(mergeIdx(doors), this.doorMat, 'room-doors');
    // 11-28 (9): the door as the cars reflect it (forBake): its own average colour, no slats (they read as ridges on a hood)
    { const src = this.doorTex.image, c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d');
      const d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data; let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < d.length; i += 64) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
      g.fillStyle = `rgb(${R / n | 0},${G / n | 0},${B / n | 0})`; g.fillRect(0, 0, 4, 4); this.doorFlat = T(tex(c)); }
    this.pegTex = T(pegTex());
    this.pegMesh = add(grid(L, [-7.4, 1.12, zb + 0.03], [4.0, 0, 0], [0, 1.5, 0], 8, 4, [0, 0, 1], lin('#ffffff'), 0, 0, null), mat({ map: this.pegTex, vertexColors: true }, 'peg'), 'room-pegboard');
    // the props are lit and drawn in one go; the tubes glow (no light baked)
    const lit = new Parts(), glow = new Parts();
    for (const p of P.list.slice().sort((a, b) => a.clutter - b.clutter)) (p.emit ? glow : lit).list.push(p); // (the clutter last, so a draw range leaves it out)
    this.propsMat = mat({ vertexColors: true }, 'props'); this.propsMesh = add(lit.build(L, aoProp), this.propsMat, 'room-props');
    this.tubeMat = mat({ vertexColors: true }, 'tubes'); this.glowMesh = add(glow.build(L, () => 1), this.tubeMat, 'room-tubes');
    const bare = (G) => G.list.reduce((n, p) => n + (p.clutter ? 0 : p.count), 0); this.bareN = [bare(lit), bare(glow)];
    this.logoParts = glow.list.filter((p) => p.tag).map((p) => ({ tag: p.tag, start: p.start, count: p.count }));
    // soft glows on the walls along the neon and behind the sign (the low and medium tiers have no bloom)
    this.glowTex = T(glowTex());
    const halo = [], hq = (a, b, up, w, c, blob) => { // a quad from a to b, w tall along up, the line (or blob) glow, colour c
      const g = new THREE.BufferGeometry(), p = [], uv = [], col = [];
      const corners = [[a, -1], [b, -1], [b, 1], [a, 1]];
      for (const [q, s] of corners) { p.push(q[0] + up[0] * s * w, q[1] + up[1] * s * w, q[2] + up[2] * s * w); }
      if (blob) uv.push(0.5, 0, 1, 0, 1, 1, 0.5, 1); else uv.push(0.02, 0, 0.48, 0, 0.48, 1, 0.02, 1);
      for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      halo.push(g);
    };
    const sc = (c, k) => c.clone().multiplyScalar(k);
    hq([-10.3, 3.3, zb + 0.06], [-2.75, 3.3, zb + 0.06], [0, 1, 0], 0.26, sc(PINK, 0.11)); hq([5.5, 3.3, zb + 0.06], [10.3, 3.3, zb + 0.06], [0, 1, 0], 0.26, sc(PINK, 0.11));
    hq([-2.36, 4.45, zb + 0.18], [2.36, 4.45, zb + 0.18], [0, 1, 0], 0.24, sc(CYAN, 0.16));
    for (const x of [-2.36, 2.36]) hq([x, 0, zb + 0.18], [x, 4.45, zb + 0.18], [1, 0, 0], 0.24, sc(CYAN, 0.14));
    for (const sx of [-1, 1]) hq([sx * (xw - 0.05), 3.3, zb + 0.3], [sx * (xw - 0.05), 3.3, zf - 0.3], [0, 1, 0], 0.26, sc(CYAN, 0.1));
    this.logoHalo = halo.length; hq([-7.4, 4.15, zb + 0.15], [-3.6, 4.15, zb + 0.15], [0, 1, 0], 1.2, sc(PINK, 0.16), true);
    const haloG = new THREE.BufferGeometry(); { const n = halo.reduce((s, g) => s + 4, 0), P3 = new Float32Array(n * 3), U2 = new Float32Array(n * 2), C3 = new Float32Array(n * 3), I = []; halo.forEach((g, i) => { P3.set(g.attributes.position.array, i * 12); U2.set(g.attributes.uv.array, i * 8); C3.set(g.attributes.color.array, i * 12); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.dispose(); }); haloG.setAttribute('position', new THREE.BufferAttribute(P3, 3)); haloG.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); haloG.setAttribute('color', new THREE.BufferAttribute(C3, 3)); haloG.setIndex(I); haloG.computeBoundingSphere(); }
    this.haloMat = mat({ map: this.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, 'halo');
    this.haloMesh = add(haloG, this.haloMat, 'room-glows', 3);
    // the sheen: every tube and neon, mirrored in the floor
    this.maskTex = T(grain(128, 23));
    this.sheenMat = sheenMaterial(this.maskTex); this.sheenMat.customProgramCacheKey = () => 'dd-room-sheen'; this.mats.push(this.sheenMat);
    this.staticSegs = segs;
    this.sheen = add(sheenGeo(segs), this.sheenMat, 'room-sheen', 2);
    this.sheenMat.uniforms.floorY.value = ROOM_AT.y;
    this.sheen.frustumCulled = false;

    // 11-28 (9) (Dirigent): the softbox: what the cars reflect in the hex grid's place (forBake; never on the screen). The
    // glass and the clear coat mirror sharply, so the grid's honeycomb read as cracked glass and crumpled panels however
    // smooth the car; long strips with soft edges run over it as a studio's lights do. It hides the grid from below.
    {
      const x1 = 9.4, z0 = -4.4, z1 = 4.2, g = new THREE.PlaneGeometry(2 * x1, z1 - z0, 48, 96); g.rotateX(Math.PI / 2); g.translate(0, h - 0.8, (z0 + z1) / 2);
      const p = g.attributes.position, col = new Float32Array(p.count * 3), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(p.getX(i)), z = p.getZ(i); let k = 0;
        for (const c of SOFT.z) k += 1 - sm(SOFT.w - SOFT.edge, SOFT.w + SOFT.edge, Math.abs(z - c));
        k *= SOFT.k * (1 - sm(7.2, 8.8, x));
        col[i * 3] = 0.028 + k * 0.95; col[i * 3 + 1] = 0.025 + k * 0.97; col[i * 3 + 2] = 0.036 + k * 1.05;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      this.softMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); this.softMat.customProgramCacheKey = () => 'dd-room-soft';
      this.soft = new THREE.Mesh(g, this.softMat); this.soft.name = 'room-softbox'; this.soft.visible = false; this.root.add(this.soft);
    }

    // ---- the turntables: three (the garage uses the middle one), each a disc and a glow on the floor round it
    this.discTex = T(discTex());
    const discMat = mat({ map: this.discTex, color: new THREE.Color(1.15, 1.15, 1.2) }, 'disc');
    const dg = new THREE.CylinderGeometry(DISC.r, DISC.r + 0.04, DISC.h, 64, 1, false);
    { const uv = dg.attributes.uv, P3 = dg.attributes.position, N = dg.attributes.normal; for (let i = 0; i < uv.count; i++) { if (Math.abs(N.getY(i)) > 0.5) uv.setXY(i, 0.5 + P3.getX(i) / (2 * DISC.r) * 0.995, 0.5 - P3.getZ(i) / (2 * DISC.r) * 0.995); else uv.setXY(i, 0.01, 0.01); } }
    dg.translate(0, DISC.h / 2, 0);
    const rg = new THREE.RingGeometry(DISC.r + 0.02, DISC.r + 0.75, 64, 1); rg.rotateX(-Math.PI / 2);
    { const uv = rg.attributes.uv, P3 = rg.attributes.position; for (let i = 0; i < uv.count; i++) { const r = Math.hypot(P3.getX(i), P3.getZ(i)), t = (r - DISC.r - 0.02) / 0.73; uv.setXY(i, 0.25, 0.5 + t * 0.48); } }
    rg.translate(0, 0.006, 0);
    const ringMat = this.haloMat;
    this.mirror = new FloorMirror(DISC.r); // 11-28 (6): the car mirrored in the turntable's steel, high tier (floormirror.js)
    this.discs = [0, 1, 2].map((i) => {
      const grp = new THREE.Group(); grp.name = 'turntable-' + i;
      const d = new THREE.Mesh(dg, discMat); const r = new THREE.Mesh(rg, ringMat); r.renderOrder = 3;
      r.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(rg.attributes.position.count).fill(0).flatMap(() => [CYAN.r * 0.17, CYAN.g * 0.17, CYAN.b * 0.17]), 3));
      grp.add(d, r, this.mirror.overlay(DISC.h)); this.root.add(grp); grp.visible = false; return grp;
    });

    // ---- 11-28 (6): the name sign (garagesign.js), on its board right of the door; THE GARAGE until a name is given
    { const B = NAME_BOARD; this.nameSign = new NameSign(new THREE.Vector3(B.x, B.y, zb + 0.03), B.w, B.h); }
    this.root.add(this.nameSign.group);
    this.nameSign.tubeMat.userData.tube = true; this.mats.push(this.nameSign.tubeMat, this.nameSign.glowMat);
    this.signs = { lines: null, cls: undefined };
    this.where = 'garage'; this.light = ROOM_LIGHT;
    this.setSigns(['THE', 'GARAGE'], null);
    this.setTier(tier);
  }
  // 11-28 (6): the two signs. lines: the name sign's two lines (playername.js signLines); cls: the class of the car on the
  // stage ('tuner', 'muscle' or 'euro', the colour of its badge: classbadges.js), or null for the house colours (PICK YOUR
  // RIDE, three classes at once: the wheel cyan and its swoosh pink as they were drawn, the name pink). Both signs glow in
  // the class colour together; nothing else in the room changes colour.
  setSigns(lines, cls) {
    const S = this.signs, newText = this.nameSign.setText(lines);
    if (newText) { this.buildSheen(); S.cls = undefined; }
    if (cls === S.cls) return;
    S.cls = cls; S.lines = lines.slice();
    const c = cls ? neonOf(CLASS_HEX[cls] || CLASS_HEX.tuner) : null;
    const wheel = c || CYAN, swoosh = c ? c.clone().multiplyScalar(0.85) : PINK, name = c || PINK;
    S.colours = { wheel: '#' + wheel.getHexString(), swoosh: '#' + swoosh.getHexString(), name: '#' + name.getHexString() };
    // the wheel sign's tubes, its strokes in the floor and its glow on the wall, recoloured where they lie in the room's meshes
    const G = this.glowMesh.geometry.attributes.color;
    for (const p of this.logoParts) { const k = p.tag === 'wheel' ? wheel : p.tag === 'swoosh' ? swoosh : null; if (k) for (let i = p.start; i < p.start + p.count; i++) G.setXYZ(i, k.r, k.g, k.b); }
    G.needsUpdate = true;
    const H = this.haloMesh.geometry.attributes.color, hc = (c ? name.clone() : PINK.clone()).multiplyScalar(0.16);
    for (let i = this.logoHalo * 4; i < this.logoHalo * 4 + 4; i++) H.setXYZ(i, hc.r, hc.g, hc.b);
    H.needsUpdate = true;
    this.nameSign.setColour(name);
    this.colourSheen(wheel, swoosh, name);
  }
  // 11-30 (ruling 53): the car shop is this room with its own lights: brighter, the neon strips and the sign its own color, a
  // clean floor (no workshop clutter along the walls) with more sheen. Nothing is built or drawn for it: the materials'
  // colors, the strips recolored where they lie, a draw range. The reflections keep the garage's (forBake)
  setPlace(place) {
    if (place === this.where) return;
    this.where = place;
    const D = PLACES[place], G = this.glowMesh.geometry.attributes.color, H = this.haloMesh.geometry.attributes.color;
    this.light = D.light;
    for (const [m, c] of [[this.floorMat, D.floor], [this.wallMat, D.wall], [this.propsMat, D.props], [this.doorMat, D.door]]) m.color.setRGB(c[0], c[1], c[2]);
    for (const p of this.logoParts) { const k = D.neon[p.tag]; if (k) for (let i = p.start; i < p.start + p.count; i++) G.setXYZ(i, k.r, k.g, k.b); }
    G.needsUpdate = true;
    ['strip', 'strip', 'door', 'door', 'door', 'side', 'side'].forEach((t, q) => { const k = D.neon[t], f = [0.11, 0.11, 0.16, 0.14, 0.14, 0.1, 0.1][q]; for (let i = q * 4; i < q * 4 + 4; i++) H.setXYZ(i, k.r * f, k.g * f, k.b * f); });
    H.needsUpdate = true;
    this.propsMesh.geometry.setDrawRange(0, D.clutter ? Infinity : this.bareN[0]); this.glowMesh.geometry.setDrawRange(0, D.clutter ? Infinity : this.bareN[1]);
    this.pegMesh.visible = D.clutter;
    this.sheenMat.uniforms.k.value = SHEEN * D.sheen;
    this.signs.cls = undefined; // (the signs and the floor's strips are recolored with the next setSigns)
  }
  // the floor's sheen: the room's strokes and the name sign's, one mesh (rebuilt when the name changes)
  buildSheen() {
    const segs = this.staticSegs.concat(this.nameSign.segsWorld.map(([a, b, w]) => [a, b, [1, 1, 1], w, 'name']));
    this.sheen.geometry.dispose(); this.sheen.geometry = sheenGeo(segs); this.sheenSegs = segs;
  }
  colourSheen(wheel, swoosh, name) {
    const C = this.sheen.geometry.attributes.color, by = Object.assign({ wheel, swoosh, name }, PLACES[this.where].neon);
    // (the name's strokes lie close together, so each is dimmer in the floor than the wheel sign's, as the white tubes are)
    this.sheenSegs.forEach((sg, i) => { const k = by[sg[4]]; if (!k) return; const f = sg[4] === 'name' ? 0.2 : sg[4] === 'wheel' || sg[4] === 'swoosh' ? 0.45 : 1; for (let j = 0; j < 4; j++) C.setXYZ(i * 4 + j, k.r * f, k.g * f, k.b * f); });
    C.needsUpdate = true;
  }
  // the room as the car's finish sees it (reflect.js bakeRoom): darker than the screen's, its tubes darker still. The
  // finishes lift a reflection's small bright lights (carpaint.js hot(), made for a dusk sky), and at full strength the
  // hex grid read as cracks in the glass and the black WARLORD as chrome. on: true going in, false coming out
  forBake(on) {
    if (on) { this.wasPlace = this.where; this.setPlace('garage'); } // 11-30: one map for both places, the garage's
    if (on) this.saved = this.mats.map((m) => (m.color ? m.color.clone() : null));
    this.mats.forEach((m, i) => { if (!m.color) return; if (on) m.color.multiplyScalar(m === this.tubeMat || m.userData.tube ? 0.08 : 0.6); else m.color.copy(this.saved[i]); });
    this.sheenMat.uniforms.k.value = on ? SHEEN * 0.5 : SHEEN;
    this.soft.visible = on; this.doorMat.map = on ? this.doorFlat : this.doorTex;
    if (!on) this.setPlace(this.wasPlace);
  }
  // low tier: no sheen (one draw and its overdraw fewer); 11-28 (6): the floor mirror on the high tier only
  setTier(t) { this.sheen.visible = t >= 1; this.mirror.show(t >= 2); }
  // turntable i: its place in the room's frame, its turn; show: false hides it
  place(i, x, z, rot = 0, show = true) { const d = this.discs[i]; d.visible = show; if (show) { d.position.set(x, 0, z); d.rotation.y = rot; } }
  // world position of a point in the room's frame
  at(x, y, z, out = new THREE.Vector3()) { return out.set(ROOM_AT.x + x, ROOM_AT.y + y, ROOM_AT.z + z); }
  // what stands on the floor (x0, z0, x1, z1 in the room's frame) and the walls, for the clearance check
  obstacles() { return this.foot.map((b) => b.slice()); }
  inside(p, m = 0.3) { const x = p.x - ROOM_AT.x, y = p.y - ROOM_AT.y, z = p.z - ROOM_AT.z, R = ROOM; return x > -R.xw + m && x < R.xw - m && z > R.zb + m && z < R.zf - m && y > m && y < R.h - m; }
  dispose() {
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.softMat.dispose(); for (const m of this.mats) m.dispose(); for (const t of this.textures) t.dispose();
    this.nameSign.dispose(); this.mirror.dispose();
  }
}
