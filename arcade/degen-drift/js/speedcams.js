// DEGEN DRIFT: the speed cameras in the world (11-30, ruling 52; track.js findCameras says where, scoring.js what they pay).
// Each is a gantry over the road with the line it reads painted across the asphalt under it: dark steel in the world's own
// light, a cyan tube along the foot of the beam and a pink one along its top, two camera heads, and a board of lit digits
// with your best speed there (dashes before the first). Posts stand outside the walls, their feet in the ground (on a bridge,
// on the deck's edge behind the parapet); in a tunnel there are none: a short beam hangs from the roof inside the arch. A pass
// fires the heads' flash. All of a course's cameras are five draws: the steel and tubes, the boards (one small canvas), the
// paint, and the two flash sprites only while one fires. Nothing moves unless one fires, nothing is downloaded.
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';
import { colorGeom, mergeGeoms } from './world.js?v=1.2.8';

const CYAN = new THREE.Color('#36f2ff'), PINK = new THREE.Color('#ff3fa4');
const STEEL = new THREE.Color(0.13, 0.12, 0.17), HEAD = new THREE.Color(0.62, 0.5, 0.1);
const BOARD = { w: 5.4, wTunnel: 3.5, px: 420, py: 136 }; // metres, and pixels of its canvas
const FLASH_S = 0.5;

// the digits: seven bars each (a b c d e f g), as a lit road sign has them
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g' };
function digit(g, ch, x, y, w, h, on, off) {
  const t = h * 0.14, bar = (x0, y0, x1, y1, lit) => { g.strokeStyle = lit ? on : off; g.lineWidth = t; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const p = t * 0.75, L = x, R = x + w, T = y, M = y + h / 2, B = y + h, s = SEG[ch] || '';
  const seg = { a: [L + p, T, R - p, T], b: [R, T + p, R, M - p], c: [R, M + p, R, B - p], d: [L + p, B, R - p, B], e: [L, M + p, L, B - p], f: [L, T + p, L, M - p], g: [L + p, M, R - p, M] };
  for (const k of Object.keys(seg)) if (!s.includes(k)) bar(...seg[k], false);
  for (const k of Object.keys(seg)) if (s.includes(k)) bar(...seg[k], true);
}
// one board: a camera (what it is), the best speed there in digits, KM/H as two short marks under the last digit would be
// too small to read at speed, so the number stands alone
function face(g, y0, kmh, hot) {
  const W = BOARD.px, H = BOARD.py; g.save(); g.translate(0, y0);
  g.shadowBlur = 0; g.fillStyle = '#07040f'; g.fillRect(0, 0, W, H);
  g.strokeStyle = hot ? '#ffd36a' : '#36f2ff'; g.lineWidth = 5; g.strokeRect(6, 6, W - 12, H - 12);
  // the camera
  const c = hot ? '#ffd36a' : '#ff3fa4'; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 12;
  g.beginPath(); if (g.roundRect) g.roundRect(34, 46, 92, 60, 10); else g.rect(34, 46, 92, 60); g.fill(); g.fillRect(58, 32, 36, 18);
  g.shadowBlur = 0; g.fillStyle = '#07040f'; g.beginPath(); g.arc(80, 76, 21, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(80, 76, 11, 0, 7); g.fill();
  // the speed
  const s = kmh > 0 ? String(Math.round(kmh)).padStart(3, ' ') : '---', on = kmh > 0 ? (hot ? '#fff0b8' : '#bdfbff') : '#5a4a7a', off = '#150d24';
  g.shadowColor = hot ? '#ffd36a' : '#36f2ff'; g.shadowBlur = kmh > 0 ? 10 : 0;
  for (let k = 0; k < 3; k++) if (s[k] !== ' ') digit(g, s[k], 166 + k * 82, 32, 50, 72, on, off);
  g.restore();
}

// the cameras of a course: ctx is the world's (world.js buildWorld), hAt its ground. Returns { group, ... } or null
export function speedCams(ctx) {
  const { track } = ctx, list = track.cameras;
  if (!list.length) return null;
  const group = new THREE.Group(); group.name = 'speedcams';
  const solid = [], boards = [], paint = [], heads = [], feet = [], p = [0, 0, 0];
  const n = list.length, cv = document.createElement('canvas'); cv.width = BOARD.px; cv.height = BOARD.py * n;
  const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  const bests = list.map(() => 0), hots = list.map(() => false);
  const draw = (k) => { face(g2, k * BOARD.py, bests[k], hots[k]); tex.needsUpdate = true; };
  list.forEach((_, k) => draw(k));
  list.forEach((cam, k) => {
    const i = Math.floor(cam.s / track.step) % track.n, psi = track.psi[i], half = track.half[i], c = track.point(cam.s, 0), y = c[1], tunnel = cam.kind === 2, bridge = cam.kind === 3;
    // local: x to the left, y up, z the way the road goes; the faces that matter look back at the car (-z)
    const put = (geo, col, kk = 1) => { geo.rotateY(psi); geo.translate(c[0], y, c[2]); solid.push(colorGeom(geo, col, kk)); };
    const box = (w, h, d, x, yy, z, col, kk) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, yy, z); put(b, col, kk); };
    const tube = (w, x, yy, z, col) => box(w, 0.11, 0.1, x, yy, z, col, 2.4); // a lit tube (colorGeom leaves k over 1.5 unshaded)
    let span, y0, hb = 0.5;
    if (tunnel) {
      // inside the arch (world.js: 3.2 m walls, a roof to 6.5 m): the beam as wide as the arch is at its top edge, on two rods
      const hw = half + 1.17; span = hw * 0.46; y0 = 4.62;
      for (const sd of [1, -1]) box(0.08, 1.2, 0.08, sd * hw * 0.2, y0 + hb + 0.5, 0, STEEL);
    } else {
      span = half + (bridge ? 0.98 : 1.6); y0 = 5.05;
      for (const sd of [1, -1]) {
        let out = span; const at = (o) => track.point(cam.s, sd * o, p);
        if (!bridge) for (let t = 0; t < 4; t++) { at(out); if (ctx.mounts.every((M) => Math.hypot(M.x - p[0], M.z - p[2]) > 0.9)) break; out += 0.35; } // never in a lamp's pole
        at(out); const foot = bridge ? y - 0.15 : Math.min(y, ctx.ground(p[0], p[2], 0.35)) - 0.3, h = y + y0 + hb - foot;
        const pg = new THREE.BoxGeometry(0.34, h, 0.34); pg.rotateY(psi); pg.translate(p[0], foot + h / 2, p[2]); solid.push(colorGeom(pg, STEEL, 1));
        const tg = new THREE.BoxGeometry(0.11, 3.9, 0.1); tg.translate(0, 0, -0.21); tg.rotateY(psi); tg.translate(p[0], y + 3.0, p[2]); solid.push(colorGeom(tg, sd > 0 ? PINK : CYAN, 2.4));
        if (!bridge) ctx.placed.push({ x: p[0], z: p[2], r: 0.25, y0: foot, what: 'camera post' });
        feet.push({ x: p[0], z: p[2], foot, ground: ctx.ground(p[0], p[2], 0), road: y });
        if (out > span) box(out - span, 0.2, 0.2, sd * (span + out) / 2, y0 + hb / 2, 0, STEEL);
      }
    }
    // the beam: two rails, uprights and a spine, so the sky shows through it; the tubes; the board; the heads
    box(span * 2, 0.16, 0.3, 0, y0 + 0.08, 0, STEEL); box(span * 2, 0.16, 0.3, 0, y0 + hb - 0.08, 0, STEEL);
    const steps = Math.max(2, Math.round(span * 2 / 1.5)); for (let q = 0; q <= steps; q++) box(0.1, hb, 0.2, -span + 0.06 + (span * 2 - 0.12) * q / steps, y0 + hb / 2, 0, STEEL);
    tube(span * 2 - 0.1, 0, y0 - 0.02, -0.17, CYAN); tube(span * 2 - 0.1, 0, y0 + hb + 0.02, -0.17, PINK);
    const bw = tunnel ? BOARD.wTunnel : BOARD.w, bh = bw * BOARD.py / BOARD.px, by = tunnel ? y0 + hb / 2 - 0.1 : y0 + hb / 2 + 0.15;
    box(bw + 0.14, bh + 0.14, 0.14, 0, by, -0.2, new THREE.Color(0.05, 0.04, 0.07));
    { const q = new THREE.PlaneGeometry(bw, bh); q.rotateY(Math.PI); q.translate(0, by, -0.285); q.rotateY(psi); q.translate(c[0], y, c[2]); const uv = q.attributes.uv; for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - (k + 1 - uv.getY(v)) / n); boards.push(q); }
    const hx = Math.min(span - 0.6, bw / 2 + 0.85);
    for (const sd of [1, -1]) {
      box(0.56, 0.5, 0.7, sd * hx, y0 - 0.3, 0.02, HEAD); box(0.1, 0.1, 0.1, sd * hx, y0 + 0.02, 0, STEEL);
      box(0.3, 0.3, 0.05, sd * hx, y0 - 0.32, -0.35, new THREE.Color(0.02, 0.02, 0.03)); box(0.14, 0.14, 0.03, sd * hx, y0 - 0.32, -0.385, PINK, 2.4);
      heads.push(new THREE.Vector3(sd * hx, y0 - 0.3, -0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), psi).add(new THREE.Vector3(c[0], y, c[2])));
    }
    // the paint: the line across the whole road, and two thinner ones before it (the last of the run up)
    for (const [back, w, k2] of [[0, 0.62, 1], [7, 0.24, 0.5], [14, 0.16, 0.32]]) {
      const s0 = cam.s - back, col = back ? CYAN : new THREE.Color(1, 1, 1);
      const j = Math.floor(track.wrapS(s0) / track.step) % track.n, hw = track.half[j], cells = 14;
      const pos = [], colr = [];
      for (let q = 0; q < cells; q++) {
        const la = -hw + 2 * hw * q / cells, lb = la + 2 * hw / cells, v = [[s0 - w / 2, la], [s0 - w / 2, lb], [s0 + w / 2, la], [s0 + w / 2, lb]].map(([s, l]) => { track.point(s, l, p); return [p[0], p[1] + 0.05, p[2]]; });
        for (const t of [0, 2, 1, 1, 2, 3]) pos.push(...v[t]);
        const even = q % 2 === 0, cc = back ? col : even ? col : CYAN, kk = k2 * (back ? 1 : even ? 1.05 : 0.95); for (let t = 0; t < 6; t++) colr.push(cc.r * kk, cc.g * kk, cc.b * kk);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); paint.push(g);
    }
  });
  const steel = new THREE.Mesh(mergeGeoms(solid.map((g) => { g.deleteAttribute('uv'); return g; })), new THREE.MeshBasicMaterial({ vertexColors: true })); steel.name = 'camera gantries';
  const signs = new THREE.Mesh(mergeGeoms(boards), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.25, 1.25, 1.25) })); signs.name = 'camera boards';
  const lines = new THREE.Mesh(mergeGeoms(paint), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); lines.name = 'camera lines'; lines.renderOrder = 1;
  // the flash: a soft white burst at each head of the one that fired
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(heads.flatMap((h) => [h.x, h.y, h.z]), 3)); fg.setAttribute('aCam', new THREE.Float32BufferAttribute(heads.map((_, q) => Math.floor(q / 2)), 1));
  const fm = new THREE.ShaderMaterial({
    uniforms: { which: { value: -1 }, k: { value: 0 }, scale: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aCam; uniform float which; uniform float k; uniform float scale; varying float vK; void main() { vK = abs(aCam - which) < 0.5 ? k : 0.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = vK > 0.0 ? min(420.0, scale * 2600.0 * (0.4 + 0.6 * vK) / max(1.0, -mv.z)) : 0.0; }',
    fragmentShader: 'varying float vK; void main() { if (vK <= 0.0) discard; vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.2) + 0.5 * pow(max(0.0, 1.0 - r * 3.0), 2.0); gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * a * vK * 1.4, 1.0); }',
  });
  const burst = new THREE.Points(fg, fm); burst.name = 'camera flash'; burst.frustumCulled = false; burst.visible = false; burst.renderOrder = 4;
  group.add(steel, signs, lines, burst); ctx.root.add(group);
  ctx.disposables.push(tex); ctx.scaled.push(fm); ctx.noReflect.push(burst);
  let t0 = -1, now = 0, amt = 1;
  return {
    group, list, feet,
    // the best speeds on the boards (km/h by camera; nothing yet: dashes)
    setBests(arr) { list.forEach((_, k) => { const v = Math.round((arr && arr[k]) || 0); if (v !== bests[k] || hots[k]) { bests[k] = v; hots[k] = false; draw(k); } }); },
    best(k, kmh) { bests[k] = Math.round(kmh); hots[k] = true; draw(k); }, // a new best: the board turns gold with it
    flash(k, strength = 1) { fm.uniforms.which.value = k; amt = strength; t0 = now; burst.visible = true; }, // (12-01: softer under reduced motion)
    show(on) { group.visible = !!on; },
    update(t) { now = t; if (!burst.visible) return; const f = 1 - (t - t0) / FLASH_S; if (t0 < 0 || f <= 0 || f > 1.01) { burst.visible = false; return; } fm.uniforms.k.value = f * f * amt; },
  };
}
