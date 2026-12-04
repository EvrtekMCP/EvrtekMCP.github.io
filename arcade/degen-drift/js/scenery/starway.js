// DRIFTLINE region 7, Starway (12-01, ruling 55; a first solid version, the art pass follows): a highway hung in the sky over a
// storm. The deck is a dark hull lit along its keel, the walls wear a tube of light a side, rings stand round the road, the
// aurora hangs overhead with a great moon under it, needles and pads float off the road, and a long way down the storm
// rolls over itself with lightning inside. No ground: the terrain says it floats (world.js leaves the land, the piers and the
// rivers out), and the road may pass over itself.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { colorGeom, mergeGeoms, stripMaterial } from '../world.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import * as K from './kit.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
// the starway's art pass (12-02, ruling 61): medium and up under Full; below, 12-01's starway as it was. Loaded on demand (12-02
// round 2): a first visit does not download it; prepare() fetches it before a build that needs it, LOW and Classic never do
let PL = null, SM = null;
export async function prepare(course, o = {}) { if (!SM && o.detail !== 'classic' && o.tier >= 1) [PL, SM] = await Promise.all([import('./starwayplan.js?v=1.2.8'), import('./starwaymarks.js?v=1.2.8')]); }
const art = (ctx) => !!SM && PL.on(ctx);

const C = (h) => new THREE.Color(h);
const CYAN = C('#4af4ff'), PINK = C('#ff4ab0'), MINT = C('#5affc8'), GOLD = C('#ffd36a');

export function look(course, o = {}) {
  const base = {
    pal: {
      zenith: '#02030e', sky: '#0b0b34', horizonAway: '#231a66', horizonSun: '#2fbf9c', sunCore: '#e8fff8',
      fog: '#131044', fogSun: '#1f5a78', skyAmb: '#6a74c8', groundAmb: '#4a3a8a', sunLight: '#86ffe0',
      asphalt: '#2c2e48', line: '#e6f6ff', concrete: '#4c4e74', rail: '#9adfff',
      grass: '#131330', rock: '#20204a', sand: '#1a1a3a', seaDeep: '#0a0828', sodium: '#8af6ff', led: '#ff7ad1',
    },
    sun: [0.32, 0.12, -0.94], sunK: 0.45, ambK: 0.95,
    sky: { disc: 0, bands: false, clouds: 0.06, stars: 2.4, moon: null }, // (its planet is in dress())
    fogDensity: 0.0014,
    road: { runoff: ['#7a2ad0', '#0c0a24'], kerb: ['#ff3fa4', '#36f2ff'], glare: 0.14, sunSheen: 0.22, sheen: 0.09 },
    skyFull: { scale: 0.1, cover: [0.58, 0.82], k: 0.4, hi: 0.6, drift: [0.003, 0.001], shadow: '#0c0a2e', lit: '#8aa0ff' },
  };
  return PL && course && o.detail !== 'classic' && o.tier >= 1 ? PL.lookFor(base, course) : base;
}
export function lampsFull(ctx) { if (art(ctx)) SM.lampsFull(ctx); }

// the road lights itself: a lamp low on each wall in turn every 26 m, cyan on the left, pink on the right
export function lamps(ctx) {
  const { track } = ctx, q = [0, 0, 0];
  for (let s = 8, k = 0; s < track.length; s += 26, k++) {
    const i = Math.floor(s / track.step) % track.n, side = k % 2 ? 1 : -1, c = side > 0 ? CYAN : PINK;
    track.point(s, side * (track.half[i] - 0.3), q);
    ctx.lamps.push({ x: q[0], y: q[1] + 2.6, z: q[2], r: c.r, g: c.g, b: c.b, i: 0.85, range: 18 });
  }
}

export function terrain(ctx) {
  const low = ctx.bbox.minY - 260;
  return { floats: true, margin: 200, blend: 1, height() { return low; }, albedo() { return [0.01, 0.01, 0.02]; } };
}

export function wall(ctx, kind, side) { return { prof: 'barrier', color: [0.2, 0.2, 0.34], k: 1.1, strip: side > 0 ? CYAN : PINK }; }

export function dress(ctx) {
  if (art(ctx)) return SM.dress(ctx);
  const { R, track, bbox: B } = ctx, n = track.n, p = [0, 0, 0];
  const land = ctx.root.getObjectByName('terrain'), skirt = ctx.root.getObjectByName('skirt'); if (land) land.visible = false; if (skirt) skirt.visible = false;
  const storm = (ctx.stormY = B.minY - 92);
  // ---- the hull under the road: a keel, dark, ribbed, a line of light down each chine
  {
    const pos = [], colr = [], idx = [], lines = [], lcol = [], lidx = [], PR = (h) => [[-(h + 1.22), 0.02], [-(h + 1.3), -0.75], [-(h * 0.62), -2.5], [0, -3.1], [h * 0.62, -2.5], [h + 1.3, -0.75], [h + 1.22, 0.02]], Q = 7;
    for (let v = 0; v <= n; v += 2) {
      const i = v % n, h = track.half[i], rib = (v / 2) % 6 === 0 ? 0.55 : 1, L = [0, 0, 0];
      ctx.lampsAt(track.x[i], track.y[i] - 1, track.z[i], 0, 1, 0, L);
      for (const [lat, dy] of PR(h)) { track.point(i * track.step, lat, p); pos.push(p[0], p[1] + dy, p[2]); const under = dy < -2 ? 0.55 : dy < -0.5 ? 0.85 : 1; colr.push((0.05 + L[0] * 0.05) * under * rib, (0.05 + L[1] * 0.05) * under * rib, (0.11 + L[2] * 0.06) * under * rib); }
      for (const sd of [1, -1]) { track.point(i * track.step, sd * (h + 1.34), p); const c = sd > 0 ? CYAN : PINK, k = rib < 1 ? 2.4 : 1.1; lines.push(p[0], p[1] - 0.82, p[2], p[0], p[1] - 0.66, p[2]); lcol.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k); }
    }
    const rows = pos.length / 3 / Q; for (let v = 0; v < rows - 1; v++) for (let q = 0; q < Q - 1; q++) { const a = v * Q + q, b = a + Q; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    for (let v = 0; v < rows - 1; v++) for (const s of [0, 2]) { const a = v * 4 + s, b = a + 4; lidx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx);
    ctx.root.add(Object.assign(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), { name: 'hull' }));
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); gl.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3)); gl.setIndex(lidx);
    ctx.root.add(Object.assign(new THREE.Mesh(gl, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), { name: 'neon-keel' }));
  }
  // is there another level of the road within reach of a ring (or a pad) here?
  const crowded = (i, reach, high) => { for (let j = 0; j < n; j += 3) { if (Math.abs(track.ds(i * track.step, j * track.step)) < 60) continue; if (Math.abs(track.y[j] - track.y[i]) < high && Math.hypot(track.x[j] - track.x[i], track.z[j] - track.z[i]) < reach + track.half[j]) return true; } return false; };
  // ---- the rings: a gate of light round the deck, closer together down the straights
  {
    const items = [], thin = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), one = new THREE.Vector3();
    const inZone = (s) => !!track.zoneAt(s);
    for (let s = 44; s < track.length - 20;) {
      const i = Math.floor(s / track.step) % n, rad = track.half[i] + 5.2;
      const cam = track.cameras.some((c) => Math.abs(track.ds(c.s, s)) < 9);
      if (!cam && Math.abs(track.ds(0, s)) > 14 && !crowded(i, rad + 2.5, 16)) { dir.set(track.tx[i], track.grade[i], track.tz[i]).normalize(); q.setFromUnitVectors(up, dir); items.push([s, i, rad, q.clone(), inZone(s) ? MINT : s % 3 < 1 ? CYAN : PINK]); s += inZone(s) ? 96 : 46; } else s += 12;
    }
    if (items.length) {
      const g = new THREE.TorusGeometry(1, 0.03, 6, 46), g2 = new THREE.TorusGeometry(1.06, 0.075, 5, 40, Math.PI * 1.5);
      const a = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), items.length), b = new THREE.InstancedMesh(colorGeom(g2, new THREE.Color(0.12, 0.12, 0.2), 1), new THREE.MeshBasicMaterial({ vertexColors: true }), items.length);
      items.forEach(([s, i, rad, qq, c], k) => { track.point(s, track.laneOff[i], p); m4.compose(new THREE.Vector3(p[0], p[1] + 1.4, p[2]), qq, one.set(rad, rad, rad)); a.setMatrixAt(k, m4); b.setMatrixAt(k, m4); a.setColorAt(k, new THREE.Color(c.r * 2.3, c.g * 2.3, c.b * 2.3)); for (let w = 0; w < 6; w++) { const an = w * 1.047 + 0.3; const lx = track.tz[i], lz = -track.tx[i]; ctx.glow(p[0] + lx * Math.cos(an) * rad, p[1] + 1.4 + Math.sin(an) * rad, p[2] + lz * Math.cos(an) * rad, c, 2.6); } });
      a.name = 'neon-rings'; b.name = 'ring-frames'; a.frustumCulled = b.frustumCulled = false; ctx.root.add(a, b); ctx.ringMeshes = [a, b];
      // the frames turn slowly round their rings
      const base = items.map((_, k) => { const m = new THREE.Matrix4(); b.getMatrixAt(k, m); return m; }), rot = new THREE.Matrix4(), tmp = new THREE.Matrix4();
      ctx.onFrame.push((t) => { for (let k = 0; k < base.length; k++) { rot.makeRotationZ(t * (k % 2 ? 0.35 : -0.35) + k); b.setMatrixAt(k, tmp.multiplyMatrices(base[k], rot)); } b.instanceMatrix.needsUpdate = true; });
    }
    void thin;
  }
  // ---- floating off the road: hexagonal pads with a beacon, and needles standing up out of the storm
  {
    const pads = [], needles = [];
    for (let k = 0; k < Math.round(60 * ctx.dense); k++) {
      const s = R() * track.length, i = Math.floor(s / track.step) % n, side = R() < 0.5 ? 1 : -1, off = track.half[i] + 14 + R() * 60; track.point(s, side * off, p);
      if (ctx.edge(p[0], p[2]) < 9) continue;
      const y = p[1] - 14 + R() * 26, sc = 1.2 + R() * 3.2; pads.push([p[0], y, p[2], R() * 6.28, sc, new THREE.Color(0.5 + R() * 0.4, 0.5 + R() * 0.3, 0.9)]);
      const c = [CYAN, PINK, MINT, GOLD][k % 4]; ctx.glow(p[0], y + 1.5 * sc, p[2], c, 3.4, 0.4 + R()); ctx.glow(p[0], y - 1.1 * sc, p[2], c, 5);
    }
    const hex = new THREE.CylinderGeometry(1.6, 1.2, 0.5, 6), keel = new THREE.ConeGeometry(1.0, 1.8, 6); keel.rotateX(Math.PI); keel.translate(0, -1.1, 0); const mast = new THREE.CylinderGeometry(0.04, 0.08, 1.4, 4); mast.translate(0, 0.9, 0);
    K.many(ctx, mergeGeoms([hex, keel, mast].map((g) => colorGeom(g.toNonIndexed(), new THREE.Color(0.16, 0.16, 0.3), 1))), pads, { name: 'pads', r: 1.6, hangs: true });
    for (let k = 0; k < 26; k++) { const a = k * 2.399, d = 260 + (k % 7) * 110, x = B.cx + Math.cos(a) * (d + (B.maxX - B.minX) * 0.3), z = B.cz + Math.sin(a) * (d + (B.maxZ - B.minZ) * 0.3); if (ctx.edge(x, z) < 70) continue; const h = 110 + (k * 37) % 190; needles.push([x, storm - 40, z, a, 1, new THREE.Color(1, 1, 1).multiplyScalar(0.8 + (k % 3) * 0.3), h]); for (let w = 1; w <= 4; w++) ctx.glow(x, storm - 40 + h * w / 4, z, w === 4 ? [1, 0.15, 0.2] : k % 2 ? CYAN : PINK, 5, w === 4 ? 0.5 : 0); }
    const ng = new THREE.CylinderGeometry(0.6, 5, 1, 5); ng.translate(0, 0.5, 0); const im = new THREE.InstancedMesh(colorGeom(ng.toNonIndexed(), new THREE.Color(0.1, 0.1, 0.24), 1), new THREE.MeshBasicMaterial({ vertexColors: true }), Math.max(1, needles.length)), m4 = new THREE.Matrix4(); im.count = needles.length;
    needles.forEach((t, k) => { m4.makeScale(1 + (k % 3) * 0.5, t[6], 1 + (k % 3) * 0.5); m4.setPosition(t[0], t[1], t[2]); im.setMatrixAt(k, m4); }); im.name = 'needles'; ctx.root.add(im);
  }
  // ---- the storm a long way down: billows rolling over each other, lit from inside now and then
  {
    const g = new THREE.PlaneGeometry(9000, 9000, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: ctx.uTime, grain: { value: ctx.grain } }), fog: true,
      vertexShader: `varying vec3 vW;
        #include <fog_pars_vertex>
        void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform float time; uniform sampler2D grain; varying vec3 vW;${SAFE}
        #include <fog_pars_fragment>
        float bolt(vec2 cell, float t) { float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), ph = fract(t * (0.07 + h * 0.09) + h * 7.0); return step(0.6, h) * smoothstep(0.0, 0.004, ph) * (1.0 - smoothstep(0.004, 0.05, ph)) * 0.8; } // (12-02 round 2: was * (0.6 + 0.4 * sin(t * 60)), a 9.5 Hz flicker inside each flash)
        void main() {
          vec2 p = vW.xz * 0.0011, f = vec2(time * 0.0016, time * 0.0009);
          float a = texture2D(grain, p + f).g, b = texture2D(grain, p * 2.9 - f * 1.7 + a * 0.05).g, c = texture2D(grain, p * 7.1 + f * 2.6).g;
          float d = a * 0.55 + b * 0.3 + c * 0.15, lit = clamp((d - texture2D(grain, p + f + vec2(0.012, -0.009)).g * 0.55 - b * 0.3 - c * 0.15) * 7.0 + 0.35, 0.0, 1.0);
          vec3 col = mix(vec3(0.012, 0.008, 0.045), vec3(0.13, 0.10, 0.34), smoothstep(0.3, 0.72, d)) * (0.35 + 1.25 * lit);
          vec2 cell = floor(vW.xz / 620.0), q = fract(vW.xz / 620.0) - 0.5; float gl = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(i), float(j)); vec2 r = q - o; gl += bolt(cell + o, time) * exp(-dot(r, r) * 5.0); }
          col += vec3(0.7, 0.75, 1.0) * gl * smoothstep(0.3, 0.7, d) * 1.5;
          gl_FragColor = vec4(ddSafe(col), 1.0);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(g, m); mesh.position.set(B.cx, storm, B.cz); mesh.name = 'water'; mesh.frustumCulled = false; ctx.root.add(mesh);
  }
  // ---- the aurora: three curtains hung round the sky, rays running up them
  {
    const pos = [], uv = [], ed = [], idx = [], curtain = (r, y0, h, a0, a1, seed) => { const N = 90, b = pos.length / 3; for (let k = 0; k <= N; k++) { const t = k / N, a = a0 + (a1 - a0) * t, rr = r + Math.sin(t * 9 + seed) * 150 + Math.sin(t * 23 + seed * 2) * 50, x = B.cx + Math.sin(a) * rr, z = B.cz + Math.cos(a) * rr, y = y0 + Math.sin(t * 5 + seed) * 60; pos.push(x, y, z, x, y + h, z); uv.push(t * 7 + seed, 0, t * 7 + seed, 1); const f = Math.min(1, t / 0.14, (1 - t) / 0.14); ed.push(f, f); } for (let k = 0; k < N; k++) { const q = b + k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } };
    curtain(1700, B.maxY + 150, 620, 2.1, 4.6, 1.3); curtain(2100, B.maxY + 230, 760, 4.4, 7.4, 4.1); curtain(1900, B.maxY + 190, 560, 0.6, 2.4, 7.7);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aEnd', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: { time: ctx.uTime, grain: { value: ctx.grain } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute float aEnd; varying float vE; varying vec2 vU; void main() { vU = uv; vE = aEnd; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float time; uniform sampler2D grain; varying vec2 vU; varying float vE;${SAFE}
        void main() {
          float r = texture2D(grain, vec2(vU.x * 0.16 + time * 0.006, 0.3 + time * 0.002)).g, r2 = texture2D(grain, vec2(vU.x * 0.6 - time * 0.014, 0.7)).g, s = smoothstep(0.3, 0.72, r) * (0.55 + 0.9 * smoothstep(0.35, 0.7, r2));
          float y = vU.y, foot = smoothstep(0.0, 0.1, y), a = foot * pow(1.0 - y, 1.6) * s * smoothstep(0.0, 1.0, vE);
          vec3 c = mix(vec3(0.16, 1.0, 0.62), vec3(0.2, 0.75, 1.0), smoothstep(0.05, 0.45, y)); c = mix(c, vec3(0.75, 0.25, 1.0), smoothstep(0.35, 0.9, y));
          gl_FragColor = vec4(ddSafe(c * a * 0.85), 1.0);
        }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'sky-aurora'; mesh.renderOrder = -1; mesh.frustumCulled = false; ctx.root.add(mesh);
  }
  // ---- the planet: a great ringed one low in the sky, lit from the side, banded
  {
    const dir = new THREE.Vector3(-0.66, 0.27, 0.7).normalize(), g = new THREE.PlaneGeometry(1500, 1500), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU;${SAFE}
        void main() {
          float R = 0.46, d = length(vU); vec3 col = vec3(0.0); float a = 0.0;
          vec2 q = vec2(vU.x * 0.94 + vU.y * 0.34, -vU.x * 0.34 + vU.y * 0.94); // the ring's tilt
          float fw = fwidth(d) * 1.2;
          float body = 1.0 - smoothstep(R - fw, R + fw, d);
          if (body > 0.0) {
            vec3 n = vec3(vU / R, sqrt(max(0.0, 1.0 - d * d / (R * R))));
            float lat = -n.x * 0.34 + n.y * 0.94, band = 0.5 + 0.5 * sin(lat * 17.0 + sin(lat * 41.0) * 0.8), lit = smoothstep(-0.25, 0.85, dot(n, normalize(vec3(0.72, 0.34, 0.5))));
            col = mix(vec3(0.42, 0.2, 0.62), vec3(0.95, 0.66, 0.82), band) * (0.07 + 1.0 * lit) + vec3(0.3, 0.9, 0.8) * pow(1.0 - n.z, 3.0) * 0.5;
            a = body;
          }
          float rr = length(vec2(q.x, q.y * 4.6)), ring = smoothstep(0.58, 0.62, rr) * (1.0 - smoothstep(0.93, 0.97, rr)) * (0.45 + 0.55 * step(0.1, fract(rr * 9.0)) * (0.6 + 0.4 * sin(rr * 90.0)));
          float front = step(q.y, 0.0), show = ring * (front + (1.0 - front) * (1.0 - body));
          col = mix(col, vec3(0.85, 0.8, 1.0), show * 0.85); a = max(a, show * 0.8);
          a += exp(-max(0.0, d - R) * 9.0) * 0.16 * (1.0 - body) * (1.0 - smoothstep(0.75, 1.0, d)); col += vec3(0.5, 0.45, 0.9) * (1.0 - body) * (1.0 - show) * 0.6;
          gl_FragColor = vec4(ddSafe(col), clamp(a, 0.0, 1.0));
          #include <colorspace_fragment>
        }` });
    const mesh = new THREE.Mesh(g, m); mesh.position.set(B.cx, B.maxY, B.cz).addScaledVector(dir, 2350); mesh.lookAt(B.cx, B.maxY + 40, B.cz); mesh.name = 'sky-planet'; mesh.renderOrder = -1.5; mesh.frustumCulled = false; ctx.root.add(mesh);
  }
  void stripMaterial;
}

export function far() { return []; }
export function water() { return { kind: 'none' }; } // (the storm is in dress(), with its own lightning)
export const shadowOpts = { reach: 0 };

// ================================================================ Full detail
export function dressFull(ctx) {
  if (art(ctx)) return SM.dressFull(ctx);
  const { track } = ctx, lite = ctx.lite, p = [0, 0, 0];
  // motes of light on the wind, and the lift under the deck: a soft cone down from the keel now and then
  D.drift(ctx, { kind: 'dust', count: lite ? 70 : 190, box: [64, 12, 64], lo: -2, size: 0.075, wind: [2.2, 0.35, 1.1], tint: [0.7, 1.1, 1.3], colors: [[1, 1, 1], [1, 0.6, 1.1], [0.6, 1.2, 1]], name: 'motes' });
  const cones = [];
  for (let s = 20, k = 0; s < track.length; s += lite ? 90 : 48, k++) { const i = Math.floor(s / track.step) % track.n; track.point(s, 0, p); const c = k % 3 === 0 ? MINT : k % 3 === 1 ? CYAN : PINK; cones.push([p[0], p[1] - 3, p[2], 5.5, 26, [c.r, c.g, c.b]]); ctx.glow(p[0], p[1] - 3.2, p[2], c, 5); void i; }
  D.cones(ctx, cones, { name: 'lift', k: 0.3 });
}
