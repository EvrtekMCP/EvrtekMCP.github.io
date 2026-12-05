// DEGEN DRIFT: the nearest trees in real geometry (ruling 54, mountain round 2; Dirigent's review: "near trees read as
// cartoon cones with card edges"). On HIGH and ULTRA every spruce, fir, pine, larch and snag within about 35 m of the
// road is built: a trunk with bark, limbs in whorls (some missing, none the same length), needle boughs hung on the
// limbs, dead stubs under the crown. Beyond that the atlas cards stand as before (a tree is one or the other for good:
// nothing pops). One geometry per kind and seed, instanced; one material for bark and needles.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { MIST, rng } from './alpineart.js?v=1.2.8';
import { photoSet } from './phototex.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const f = (n, d = 4) => Number(n).toFixed(d);
// the boughs' picture: four cells of 128 in a 256 canvas: 0 a spruce frond, 1 a pine's needle cloud, 2 a larch frond,
// 3 a fir frond with snow on it. A frond runs left (the limb's root) to right (its tip), needles hanging.
export function boughs(ctx) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), R = rng(909);
  const frond = (X, Y, cols, thin, snow) => {
    g.lineCap = 'round';
    for (let pass = 0; pass < 3; pass++) { g.strokeStyle = cols[pass]; g.lineWidth = thin ? 1.6 : 2.6; g.beginPath();
      for (let k = 0; k < (thin ? 34 : 60); k++) { const u = R(), x = X + 6 + u * 114, w = (1 - u * 0.7) * (thin ? 30 : 38), y = Y + 54 + (R() - 0.5) * 8 + u * 6, a = Math.PI / 2 + (R() - 0.5) * 1.1, l = w * (0.35 + R() * 0.65) * (pass === 2 ? 0.6 : 1); g.moveTo(x, y - (pass === 2 ? 3 : 0)); g.lineTo(x + Math.cos(a) * l * 0.5 + 5, y + Math.sin(a) * l * (pass === 2 ? -0.35 : 1)); }
      g.stroke(); }
    g.strokeStyle = '#3a2c26'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X + 2, Y + 52); g.quadraticCurveTo(X + 60, Y + 50, X + 124, Y + 60); g.stroke();
    if (snow) { g.fillStyle = 'rgba(230,236,250,0.85)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(X + 20 + k * 22, Y + 49 + k, 12, 3, 0.05, 0, 7); g.fill(); } }
  };
  frond(0, 0, ['#12281f', '#1f4634', '#3a6c50'], false, false);
  { const S = [[], [], []]; g.fillStyle = '#16302a'; g.beginPath(); g.ellipse(192, 70, 50, 26, 0, 0, 7); g.fill();
    for (let m = 0; m < 300; m++) { const a = R() * 6.28, d = Math.sqrt(R()) * 54, px = 192 + Math.cos(a) * d, py = 68 + Math.sin(a) * d * 0.5, up = (py - 68) / 27, an = -Math.PI / 2 + (R() - 0.5) * 1.8, nl = 7 + R() * 8; S[up < -0.2 ? 2 : up < 0.4 ? 1 : 0].push(px, py, px + Math.cos(an) * nl, py + Math.sin(an) * nl); }
    ['#1e4034', '#2f5c46', '#4d7e58'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 2.2; g.beginPath(); for (let k = 0; k < S[i].length; k += 4) { g.moveTo(S[i][k], S[i][k + 1]); g.lineTo(S[i][k + 2], S[i][k + 3]); } g.stroke(); }); }
  frond(0, 128, ['#4a4424', '#746a34', '#948a46'], true, false);
  frond(128, 128, ['#0e221e', '#1a3e38', '#30625a'], false, true);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ctx.disposables.push(t);
  return t;
}
const CELL = { spruce: 0, pine: 1, larch: 2, fir: 3 };

// one tree, 1 high (the instance scales it): position, normal, uv, aPart (0 bark: uv = round the stem, metres up;
// 1 needles: uv in the boughs' picture)
export function treeGeo(kind, seed = 1) {
  const R = rng(seed * 7919 + kind.length * 131), pos = [], nrm = [], uv = [], part = [];
  const tri = (a, b, c, ua, ub, uc, p) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; for (const [q, t] of [[a, ua], [b, ub], [c, uc]]) { pos.push(q[0], q[1], q[2]); nrm.push(p ? 0.2 * nx : nx, p ? 0.9 : ny, p ? 0.2 * nz : nz); uv.push(t[0], t[1]); part.push(p); } };
  // a tapered stem from a to b with n sides (bark)
  const stem = (a, b, r0, r1, n, vlen) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), ax = Math.abs(d[1]) > 0.9 * L ? [1, 0, 0] : [0, 1, 0]; let px = d[1] * ax[2] - d[2] * ax[1], py = d[2] * ax[0] - d[0] * ax[2], pz = d[0] * ax[1] - d[1] * ax[0]; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl; const qx = (d[1] * pz - d[2] * py) / L, qy = (d[2] * px - d[0] * pz) / L, qz = (d[0] * py - d[1] * px) / L;
    const ring = (c, r) => { const o = []; for (let k = 0; k <= n; k++) { const t = k / n * 6.2832, cs = Math.cos(t) * r, sn = Math.sin(t) * r; o.push([c[0] + px * cs + qx * sn, c[1] + py * cs + qy * sn, c[2] + pz * cs + qz * sn]); } return o; };
    const A = ring(a, r0), B = ring(b, r1); for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n; tri(A[k], B[k], A[k + 1], [u0, 0], [u0, vlen], [u1, 0], 0); tri(A[k + 1], B[k], B[k + 1], [u1, 0], [u0, vlen], [u1, vlen], 0); } };
  // a bough: a picture hung along a limb from a toward b, w wide, rolled a little; two of them crossed
  const bough = (a, b, w, cell, roll) => { const cu = (cell % 2) * 0.5, cv = 0.5 - Math.floor(cell / 2) * 0.5, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1; let sx = -d[2] / L, sz = d[0] / L; const sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl;
    for (const rr of [roll + 0.5, roll - 0.6, roll + 1.57]) { const ox = sx * Math.sin(rr), oy = Math.cos(rr), oz = sz * Math.sin(rr), h = w * (Math.abs(oy) > 0.3 ? 0.5 : 0.42), up = cell === 1 ? 0.5 : 0.22, p0 = [a[0] - ox * h * (2 - 2 * up), a[1] - oy * h * (2 - 2 * up), a[2] - oz * h * (2 - 2 * up)], p1 = [a[0] + ox * h * 2 * up, a[1] + oy * h * 2 * up, a[2] + oz * h * 2 * up], p2 = [b[0] + ox * h * 2 * up, b[1] + oy * h * 2 * up, b[2] + oz * h * 2 * up], p3 = [b[0] - ox * h * (2 - 2 * up), b[1] - oy * h * (2 - 2 * up), b[2] - oz * h * (2 - 2 * up)];
      tri(p0, p3, p1, [cu + 0.01, cv + 0.01], [cu + 0.49, cv + 0.01], [cu + 0.01, cv + 0.49], 1); tri(p1, p3, p2, [cu + 0.01, cv + 0.49], [cu + 0.49, cv + 0.01], [cu + 0.49, cv + 0.49], 1); } };
  const P = { spruce: [0.02, 0.1, 17, 0.25, -0.34], fir: [0.021, 0.07, 16, 0.17, -0.42], larch: [0.017, 0.16, 12, 0.23, -0.2], pine: [0.019, 0.5, 0, 0.2, 0.3], snag: [0.022, 0.25, 0, 0.14, 0.1] }[kind];
  const [r0, base, whorls, reach, droop] = P, top = kind === 'snag' ? 0.86 : 1, bend = (R() - 0.5) * 0.03, axis = (y) => [Math.sin(y * 2.6) * bend, y, Math.cos(y * 1.9) * bend * 0.7];
  for (let k = 0; k < 8; k++) { const y0 = k / 8 * top, y1 = (k + 1) / 8 * top; stem(axis(y0), axis(y1), r0 * (1 - y0 * 0.9) + 0.002, r0 * (1 - y1 * 0.9) + (k === 7 && kind !== 'snag' ? 0 : 0.002), 7, y1 - y0); }
  const limb = (y, az, len, el, cell, dead) => { const a = axis(y), b = [a[0] + Math.sin(az) * Math.cos(el) * len, y + Math.sin(el) * len, a[2] + Math.cos(az) * Math.cos(el) * len]; stem(a, b, r0 * (dead ? 0.16 : 0.24) * (1 - y * 0.6) + 0.0012, 0.0008, 3, len);
    if (!dead) { const m = [a[0] + (b[0] - a[0]) * 0.18, a[1] + (b[1] - a[1]) * 0.18, a[2] + (b[2] - a[2]) * 0.18], e2 = [b[0] + (b[0] - a[0]) * 0.12, b[1] + (b[1] - a[1]) * 0.12 - len * 0.05, b[2] + (b[2] - a[2]) * 0.12]; bough(m, e2, len * (kind === 'pine' ? 1.0 : 0.62), cell, (R() - 0.5) * 0.7); if (kind === 'pine') { const m2 = [a[0] + (b[0] - a[0]) * 0.55, b[1] + len * 0.12, a[2] + (b[2] - a[2]) * 0.55], e3 = [b[0] + (b[2] - a[2]) * 0.5, b[1] + len * 0.2, b[2] - (b[0] - a[0]) * 0.5]; bough(m2, e3, len * 0.9, cell, (R() - 0.5) * 1.2); } } };
  // dead stubs under the crown
  for (let k = 0; k < 6; k++) limb(base * (0.25 + 0.7 * R()) + 0.02, R() * 6.28, reach * (0.18 + R() * 0.3), -0.1 - R() * 0.4, 0, true);
  if (whorls) for (let w = 0; w < whorls; w++) { const t = w / (whorls - 1), y = base + (0.985 - base) * t + (R() - 0.5) * 0.012, n = kind === 'larch' ? 3 + (w % 2) : 5, a0 = R() * 6.28, side = R() < 0.16 ? R() * 6.28 : null; // (a side missing now and then)
    for (let k = 0; k < n; k++) { const az = a0 + k / n * 6.28 + (R() - 0.5) * 0.5; if (side !== null && Math.cos(az - side) > 0.3) continue; if (R() < 0.08) continue; limb(y, az, (reach * Math.pow(1 - t, 0.85) + 0.02) * (0.7 + R() * 0.55), droop * (1 - t * 0.8) + (R() - 0.5) * 0.2 + t * 0.5, CELL[kind]); } }
  else if (kind === 'pine') { for (let k = 0; k < 11; k++) { const t = k / 10, y = base + (0.94 - base) * t; limb(y, k * 2.4 + R(), reach * (0.55 + 0.6 * Math.sin(t * 2.7 + 0.3)) * (0.75 + R() * 0.5), droop + (R() - 0.5) * 0.3, 1); } for (let k = 0; k < 4; k++) limb(0.93 + R() * 0.05, k * 1.6 + R(), reach * 0.5, 0.7 + R() * 0.4, 1); }
  else for (let k = 0; k < 8; k++) limb(base + (0.8 - base) * R(), R() * 6.28, reach * (0.3 + R() * 0.8), (R() - 0.3) * 0.7, 0, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

// bark and needles in one material. instanceColor: the baked light where the tree stands (times its tint).
export function treeMaterial(ctx, tex, A) {
  const sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), warm = ctx.PAL.horizonSun.clone().multiplyScalar(0.5), bark = photoSet('pine_bark', { tier: ctx.tier }), uPhoto = bark.on;
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { map: { value: tex }, grain: { value: ctx.grain }, time: ctx.uTime, tBark: { value: bark.diff }, tBarkN: { value: bark.nor }, uPhoto }), fog: true, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: `attribute float aPart; uniform float time; varying vec2 vUv; varying vec3 vCol; varying vec3 vW; varying vec3 vN; varying vec2 vP;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); float ht = length(instanceMatrix[1].xyz), ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61;
        float gust = 0.55 + 0.45 * sin(time * 0.31 + wp.x * 0.021 + wp.z * 0.017), sw = (sin(time * 1.15 + ph) * 0.6 + sin(time * 2.9 + ph * 1.7) * 0.22 + 0.3) * gust * ht * 0.012 * position.y * position.y;
        wp.x += sw * 0.86; wp.z += sw * 0.5; wp.y += aPart * sin(time * 2.3 + ph + position.x * 40.0 + position.z * 31.0) * 0.012 * ht * 0.2;
        vUv = uv * (aPart > 0.5 ? vec2(1.0) : vec2(1.0, ht)); vCol = instanceColor; vW = wp.xyz; vN = normalize(mat3(instanceMatrix) * normal); vP = vec2(aPart, position.y);
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D grain; uniform sampler2D tBark; uniform sampler2D tBarkN; uniform float uPhoto; uniform float time; varying vec2 vUv; varying vec3 vCol; varying vec3 vW; varying vec3 vN; varying vec2 vP;${SAFE}
      #include <fog_pars_fragment>
      ${MIST(A, true)}
      const vec2 SH = vec2(${f(sh.x)}, ${f(sh.y)});
      void main() {
        vec3 V = normalize(vW - cameraPosition), col; float a = 1.0;
        if (vP.x > 0.5) {
          vec4 t = texture2D(map, vUv);
          a = clamp((t.a - 0.5) / max(fwidth(t.a) * 1.4, 0.06) + 0.5, 0.0, 1.0); if (a < 0.12) discard;
          // needles: darker low in the crown, and lit through from behind when the low sun stands beyond them
          col = t.rgb * vCol * (0.5 + 0.6 * smoothstep(0.1, 0.95, vP.y)) + ${g3(warm)} * pow(max(dot(V.xz, SH), 0.0), 3.0) * dot(t.rgb, vec3(0.6)) * 0.5;
        } else {
          // bark: plates and furrows running up the stem; the upper stem of a pine goes orange; its round lit from the sun's side
          vec2 q = vec2(vUv.x * 5.0, vUv.y * 0.42); float n = texture2D(grain, q).g, fur = texture2D(grain, vec2(vUv.x * 9.0, vUv.y * 0.11) + 0.3).g;
          vec3 bk = mix(vec3(0.05, 0.035, 0.03), vec3(0.2, 0.15, 0.12), smoothstep(0.3, 0.7, n)) * (0.55 + 0.9 * smoothstep(0.35, 0.6, fur));
          if (uPhoto > 0.5) { vec2 pq = vec2(vUv.x * 2.0, vUv.y * 0.25); bk = texture2D(tBark, pq).rgb * 0.55 * (0.75 + 0.5 * (texture2D(tBarkN, pq).x * SH.x + 0.5)); }
          float side = dot(normalize(vN).xz, SH);
          col = bk * vCol * (0.5 + 0.6 * max(side, 0.0) + 0.14 * max(-side, 0.0)) * (0.6 + 0.4 * smoothstep(0.0, 0.08, vP.y));
        }
        col = mix(col, ALP_MIST, alpMist(vW, length(vW - cameraPosition)));
        gl_FragColor = vec4(ddSafe(col), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
// items: [x, y, z, rotY, height, tint [r, g, b]]
export function plant(ctx, kind, seed, items, mat) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(treeGeo(kind, seed), mat, items.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  items.forEach(([x, y, z, ry, ht, tint], k) => { e.set(0, ry, 0); q.setFromEuler(e); m4.compose(p.set(x, y, z), q, s.set(ht, ht, ht)); im.setMatrixAt(k, m4); im.setColorAt(k, c.setRGB(tint[0], tint[1], tint[2])); });
  im.name = 'alp-tree3d-' + kind + seed; im.frustumCulled = false; ctx.root.add(im); ctx.noReflect.push(im); // (the cars' reflection cube keeps the cards: a face of it need not draw a forest of limbs)
  return im;
}
