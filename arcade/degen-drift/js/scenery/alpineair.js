// DEGEN DRIFT: the mountain's distance, water and air (ruling 54, the mountain showpiece).
//   ranges     four far ranges, each its own character (forested foothills, a jagged main range with a horn, a
//              glaciated massif, pale teeth at the edge of sight), their skylines cut per pixel, snowfields and
//              couloirs, lit faces and faces in shade, alpenglow on the side away from the sun, haze between them
//   river      the gorge's river: a channel that winds between its bars, green pools and white water over the rocks
//   falls      water coming over a headwall: streaks that speed up as they fall, spray at the foot
//   mist       sheets of mist lying in the gorge and the valleys, drifting
//   storm      a far storm's flicker behind the ranges
//   fireflies  small lights that drift and blink at the forest's edge; embers over a fire
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { vnoise } from '../world.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import { COL, rng } from './alpineart.js?v=1.2.8';

const g3 = (c) => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
const f = (n, d = 4) => Number(n).toFixed(d);
const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const ridge = (x, y) => 1 - Math.abs(2 * vnoise(x, y) - 1);
const add = (ctx, o, layer) => { ctx.root.add(o); (ctx.layers[layer] ||= []).push(o); ctx.noReflect.push(o); return o; };

// ---------------------------------------------------------------- the far ranges
// R: [{ r, base, top (metres over the base at the highest), jag (0 rounded .. 1 teeth), snow (the snow line, metres),
//       forest (the tree line), haze (0..1), seed, open (lower toward the sun by this share), horn: [azimuth, height] }]
export function ranges(ctx, R, { lite = false } = {}) {
  const { cx, cz } = ctx.bbox, sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), PAL = ctx.PAL;
  const pos = [], aR = [], aP = [], col = [], idx = [];
  const hazeAway = PAL.fog.clone().lerp(PAL.horizonAway, 0.5), hazeSun = PAL.horizonSun.clone().multiplyScalar(0.75);
  for (const L of [...R].sort((a, b) => b.r - a.r)) {
    const seg = L.seg || 720, b0 = pos.length / 3, hs = new Float32Array(seg + 1);
    for (let k = 0; k <= seg; k++) {
      const kk = k % seg, a = kk / seg * Math.PI * 2, u = kk * (L.wave || 1);
      const r1 = ridge(u * 0.011 + L.seed, L.seed), r2 = ridge(u * 0.037 + L.seed * 2, 1.7), r3 = ridge(u * 0.11, L.seed * 3);
      let hh = (L.jag > 0.5 ? Math.pow(r1, 1.7) * 0.62 + r2 * 0.26 + r3 * 0.12 : (vnoise(u * 0.012 + L.seed, 3) * 0.6 + vnoise(u * 0.045, L.seed) * 0.3 + r3 * 0.1));
      if (L.flat) hh = Math.min(hh, L.flat + (hh - L.flat) * 0.25); // a plateau: the tops planed off (ice)
      const toSun = Math.sin(a) * sh.x + Math.cos(a) * sh.y; hh *= 1 - (L.open || 0) * Math.max(0, toSun) ** 3;
      hh = 0.14 + 0.86 * hh;
      if (L.horn) { let d = a - L.horn[0]; d = Math.atan2(Math.sin(d), Math.cos(d)); hh += L.horn[1] * Math.exp(-d * d / (2 * 0.028 * 0.028)) * (0.7 + 0.3 * r3) + L.horn[1] * 0.35 * Math.exp(-d * d / (2 * 0.1 * 0.1)); }
      hs[k] = L.base + hh * L.top;
    }
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), x = cx + dx * L.r, z = cz + dz * L.r, u = a * L.r;
      const slope = (hs[Math.min(seg, k + 1)] - hs[Math.max(0, k - 1)]) / (2 * Math.PI * 2 * L.r / seg), toSun = dx * sh.x + dz * sh.y, hz = hazeAway.clone().lerp(hazeSun, Math.max(0, toSun) ** 2);
      for (const t of [0, 1]) { pos.push(x, t ? hs[k] + 90 : L.base - 320, z); aR.push(u, hs[k], Math.max(-1, Math.min(1, slope * 1.5)), toSun); aP.push(L.snow, L.forest, L.haze, L.seed); col.push(hz.r, hz.g, hz.b); }
    }
    for (let k = 0; k < seg; k++) { const a = b0 + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4)); g.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const glow = PAL.horizonSun.clone().multiplyScalar(0.62), amb = PAL.skyAmb.clone().multiplyScalar(0.34), moon = new THREE.Color('#aebcff').multiplyScalar(0.3);
  const mat = new THREE.ShaderMaterial({
    uniforms: { grain: { value: ctx.grain } }, fog: false, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: `attribute vec3 color; attribute vec4 aR; attribute vec4 aP; varying vec3 vHz; varying vec4 vR; varying vec4 vP; varying float vY;
      void main() { vHz = color; vR = aR; vP = aP; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D grain; varying vec3 vHz; varying vec4 vR; varying vec4 vP; varying float vY;${SAFE}
      void main() {
        float u = vR.x, sd = vP.w;
        // the skyline, cut finer than the mesh: crags and notches on top of the range's own line
        float fine = (texture2D(grain, vec2(u * 0.0031 + sd, 0.77)).g - 0.5) * 74.0${lite ? '' : ' + (texture2D(grain, vec2(u * 0.013, 0.31 + sd)).g - 0.5) * 20.0'};
        float top = vR.y + fine, a = clamp((top - vY) / max(fwidth(vY), 0.5) + 0.5, 0.0, 1.0);
        if (a < 0.1) discard;
        float down = top - vY; // metres below the skyline
        float n = texture2D(grain, vec2(u * 0.00043, vY * 0.0013) + sd).g${lite ? ', n2 = n;' : ', n2 = texture2D(grain, vec2(u * 0.0019, vY * 0.0043) + 0.3).g;'}
        // spurs run down from the crest: one flank of each takes the light, the other lies in shade
        // (they lean away from the peak they come down from, and wander)
        float spur = ${lite ? 'n' : 'texture2D(grain, vec2(u * 0.00115 + n * 0.06 + down * 0.00075 * vR.z, 0.37 + sd * 0.1 + down * 0.0004)).g'};
        float face = smoothstep(0.42, 0.58, n2 * 0.62 + spur * 0.38 + vR.z * 0.12 + (n - 0.5) * 0.3);
        float snowK = smoothstep(-70.0, 110.0, vY - vP.x + (n - 0.5) * 300.0 + (face - 0.5) * 90.0);
        // couloirs: gullies holding snow well below the line
${lite ? '//' : ''}        snowK = max(snowK, smoothstep(0.64, 0.69, texture2D(grain, vec2(u * 0.0047 + down * 0.0011 * vR.z + n2 * 0.02, 0.11 + sd)).g) * smoothstep(-260.0, -30.0, vY - vP.x + (n2 - 0.5) * 160.0) * (1.0 - smoothstep(0.0, 60.0, vY - vP.x)) * 0.45 * smoothstep(0.45, 0.6, n2));
        float forestK = 1.0 - smoothstep(-50.0, 70.0, vY - vP.y + (n2 - 0.5) * 120.0);
        vec3 alb = mix(mix(${g3(COL.rockD)}, ${g3(COL.rockL)}, n2 * 0.8 + 0.1), ${g3(COL.forest)} * (0.6 + 0.8 * n2), forestK);
        alb = mix(alb, ${g3(COL.snow)}, snowK);
        // the light: the sky everywhere, the last sun on the flanks that face it (the ranges away from the sun), the
        // moon on the lit flanks, and a warm rim along the crest of the ranges the sun stands behind
        float away = max(0.0, -vR.w), toward = max(0.0, vR.w);
        vec3 light = ${g3(amb)} * (0.55 + 0.45 * face) + ${g3(glow)} * away * (0.18 + 0.82 * face) + ${g3(moon)} * (0.3 + 0.7 * face);
        vec3 c = alb * light * 2.1 + ${g3(glow)} * toward * exp(-down * 0.035) * 0.7;
        float hz = clamp(vP.z * (1.0 + 0.9 * smoothstep(60.0, 620.0, down)), 0.0, 0.97);
        c = mix(c, vHz, hz);
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.name = 'far'; m.renderOrder = -1; m.frustumCulled = false; m.userData.mirror = 1;
  ctx.root.add(m); (ctx.layers.sky ||= []).push(m);
  return m;
}
export { add, f, fogU, g3, rng };

// ---------------------------------------------------------------- water that runs
// One material for the river and the falls. uv: x across (-1..1), y metres along the flow. aQ: how wild the water is
// (0 a pool, 1 white water; the falls 2). color: the light where it runs.
function waterMat(ctx, A, fall = false) {
  const PAL = ctx.PAL, deep = new THREE.Color('#0d2a2c'), sky = PAL.skyAmb.clone().multiplyScalar(0.5);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { grain: { value: ctx.grain }, time: ctx.uTime }), fog: true, transparent: true, depthWrite: !fall, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute float aQ; varying vec2 vUv; varying vec3 vL; varying vec3 vW; varying float vQ;
      #include <fog_pars_vertex>
      void main() { vUv = uv; vL = color; vQ = aQ; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D grain; uniform float time; varying vec2 vUv; varying vec3 vL; varying vec3 vW; varying float vQ;${SAFE}
      #include <fog_pars_fragment>
      void main() {
        float ax = abs(vUv.x);
${fall ? `        // falling water: streaks that speed up on the way down, torn at the edges, thick in the middle
        float sp = time * (1.1 + 0.05 * vUv.y);
        float s1 = texture2D(grain, vec2(vUv.x * 0.9 + 0.2, vUv.y * 0.035 - sp * 0.22)).g, s2 = texture2D(grain, vec2(vUv.x * 2.3, vUv.y * 0.09 - sp * 0.47)).g;
        float body = smoothstep(0.25, 0.75, s1 * 0.6 + s2 * 0.4 + (1.0 - ax) * 0.45 - 0.2);
        float a = body * (1.0 - smoothstep(0.7, 1.0, ax)) * smoothstep(0.0, 1.5, vUv.y);
        vec3 c = (vL * 2.6 + 0.02) * (0.75 + 0.5 * s2);
        if (a < 0.01) discard;` : `        float flow = time * (0.5 + 2.4 * vQ);
        float w1 = texture2D(grain, vec2(vUv.x * 0.5, vUv.y * 0.036 - flow * 0.05)).g, w2 = texture2D(grain, vec2(vUv.x * 1.3 + 0.3, vUv.y * 0.085 - flow * 0.1)).g;
        vec3 V = normalize(vW - cameraPosition); float fres = pow(clamp(1.0 + V.y, 0.0, 1.0), 3.0);
        // a pool: deep green, the sky in it at a grazing look, slow ripples; white water where it runs over the rocks
        vec3 c = mix(${g3(deep)} * (0.6 + 0.8 * w1), ${g3(sky)} * (0.8 + 0.5 * w2), 0.12 + 0.7 * fres) * (vL * 3.0 + 0.05);
        float foam = smoothstep(0.72 - 0.26 * vQ, 0.92 - 0.24 * vQ, w1 * 0.55 + w2 * 0.45 + 0.1 * ax) * (0.06 + 0.94 * min(vQ, 1.0));
        foam = max(foam, smoothstep(0.86, 0.98, ax + (w2 - 0.5) * 0.3) * 0.55); // a line of froth along the banks
        c = mix(c, (vL * 2.8 + 0.02) * (0.8 + 0.4 * w2), foam);
        float a = 1.0 - smoothstep(0.93, 1.0, ax);`}
        gl_FragColor = vec4(ddSafe(c), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// a ribbon along a path of [x, y, z, half width, wildness]
function ribbon(ctx, path, mat, name, lift = 0) {
  const pos = [], uv = [], col = [], aQ = [], idx = [], L = [0, 0, 0]; let d = 0;
  for (let k = 0; k < path.length; k++) {
    const p = path[k], a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)]; let tx = b[0] - a[0], tz = b[2] - a[2]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    if (k) d += Math.hypot(p[0] - path[k - 1][0], p[1] - path[k - 1][1], p[2] - path[k - 1][2]);
    ctx.light(p[0], p[1] + 1, p[2], 0, 1, 0, L, ctx.sunVis(p[0], p[1] + 1, p[2]) * 0.6 + 0.4);
    for (const s of [-1, 1]) { pos.push(p[0] + tz * s * p[3], p[1] + lift, p[2] - tx * s * p[3]); uv.push(s, d); col.push(L[0], L[1], L[2]); aQ.push(p[4]); }
    if (k) { const q = (k - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(aQ, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = false; m.renderOrder = 1;
  return add(ctx, m, 'water');
}
// the gorge's river and the falls at its head. G: the gorge (world.js) with up (which arm climbs) and head (where the
// headwall stands, metres from the bridge). Returns { foot: [x, y, z] (where the falls land), lip, path }
export function gorgeWater(ctx, G, A, { steps = 0 } = {}) {
  const h = ctx.hAt, at = (a, m) => [G.mx + G.ux * a * G.up + G.tx * m, 0, G.mz + G.uz * a * G.up + G.tz * m];
  const path = [], a1 = G.head - 3;
  for (let a = a1; a > -250; a -= 5) {
    const m = Math.sin(a * 0.027 + G.mx) * 7 + Math.sin(a * 0.071) * 3, p = at(a, m), y = h(p[0], p[2]);
    if (path.length && y > path[path.length - 1][1] + 2.5) break; // the floor climbs out: the river has gone to ground
    const wild = Math.max(a > a1 - 22 ? 1 : 0, 0.15 + 0.75 * Math.max(0, Math.sin(a * 0.05 + 1.3))) * (a > -40 ? 1 : 0.3);
    path.push([p[0], Math.min(y + 0.35, path.length ? path[path.length - 1][1] : 1e9), p[2], 6.5 + 2.2 * Math.sin(a * 0.04), wild]);
  }
  const river = ribbon(ctx, path, waterMat(ctx, A), 'alp-river');
  // the falls: over the lip and down, pushed out from the wall, in one drop or in steps
  const lipP = at(G.head + 11, 0), lipY = h(lipP[0], lipP[2]) + 0.3, foot = path[0], fp = [], drop = lipY - foot[1], N = 14;
  for (let a = G.head + 76; a > G.head + 12; a -= 6) { const p = at(a, Math.sin(a * 0.11) * 2.5); fp.push([p[0], h(p[0], p[2]) + 0.25, p[2], 2.2 + (G.head + 76 - a) * 0.02, 2]); }
  for (let k = 0; k <= N; k++) {
    const t = k / N, a = G.head + 11 - 13.5 * Math.pow(t, steps ? 1 : 0.6), p = at(a, 0);
    const y = steps ? lipY - drop * (Math.floor(t * (steps + 1) - 1e-6) + Math.pow((t * (steps + 1)) % 1, 2.2)) / (steps + 1) : lipY - drop * t * t;
    fp.push([p[0], k === N ? foot[1] : y, p[2], 3.4 + 2.6 * t, 2]);
  }
  ribbon(ctx, fp, waterMat(ctx, A, true), 'alp-falls', 0.2);
  return { foot, lip: [lipP[0], lipY, lipP[2]], path, river, drop };
}

// a torrent: white water down a path of [x, y, z, half width] from its top to its foot
export function torrent(ctx, A, path) { return ribbon(ctx, path, waterMat(ctx, A), 'alp-torrent', 0.05); } // (the river's water: pools and white water by how wild each stretch is)

// ---------------------------------------------------------------- a far storm: its flicker behind the ranges
export function storm(ctx, az, { r = 2500, y = 260, w = 900, hgt = 420 } = {}) {
  const { cx, cz } = ctx.bbox, g = new THREE.PlaneGeometry(w, hgt);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { time: ctx.uTime, grain: { value: ctx.grain } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec2 vUv;${SAFE}
      float hs(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
      void main() {
        // a strike now and then (most windows of seven seconds have none): a flash, an echo of it, gone
        float t = time / 7.0, c = floor(t), ph = fract(t) * 7.0, on = step(0.52, hs(c)), at = hs(c + 7.3) * 4.0;
        float fl = on * (exp(-max(ph - at, 0.0) * 9.0) * step(at, ph) + 0.7 * exp(-max(ph - at - 0.22, 0.0) * 14.0) * step(at + 0.22, ph));
        vec2 q = vUv - vec2(0.3 + 0.4 * hs(c + 2.1), 0.42); float cl = texture2D(grain, vUv * vec2(0.9, 0.5) + c * 0.13).g;
        float a = exp(-dot(q, q) * vec2(7.0, 9.0).x) * (0.35 + 0.9 * cl) * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y)) * smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
        gl_FragColor = vec4(ddSafe(vec3(0.62, 0.58, 1.0) * a * fl * 0.42), 1.0);
      }`,
  }));
  m.position.set(cx + Math.sin(az) * r, y, cz + Math.cos(az) * r); m.lookAt(cx, y, cz); m.name = 'alp-storm'; m.renderOrder = -0.5; m.frustumCulled = false;
  return add(ctx, m, 'sky');
}

// ---------------------------------------------------------------- fireflies and embers: small lights that drift and blink
// items: [x, y, z, [r, g, b], size (metres), kind 0 a firefly (wanders, blinks) 1 an ember (rises from its place, dies)]
export function sparks(ctx, items, name = 'alp-fireflies') {
  if (!items.length) return null;
  const n = items.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), aK = new Float32Array(n * 3), R = rng(313);
  items.forEach((t, k) => { pos.set([t[0], t[1], t[2]], k * 3); col.set(t[3], k * 3); aK.set([t[4], t[5], R() * 100], k * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aK', new THREE.BufferAttribute(aK, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { time: ctx.uTime, scale: { value: 1 } }), fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 color; attribute vec3 aK; uniform float time; uniform float scale; varying vec3 vC;
      #include <fog_pars_vertex>
      void main() {
        float s = aK.z, t = time; vec3 p = position; float lit;
        if (aK.y < 0.5) { p += vec3(sin(t * 0.31 + s) * 1.6 + sin(t * 0.83 + s * 2.0) * 0.5, sin(t * 0.47 + s * 3.0) * 0.6, cos(t * 0.27 + s * 1.3) * 1.6); lit = pow(max(0.0, sin(t * (0.9 + fract(s) * 0.8) + s * 7.0)), 6.0); }
        else { float age = fract(t * (0.22 + fract(s) * 0.2) + s); p += vec3(sin(age * 9.0 + s) * 0.5 * age, age * (2.5 + fract(s * 3.0) * 3.0), cos(age * 7.0 + s) * 0.5 * age); lit = (1.0 - age) * (1.0 - age); }
        vC = color * lit;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        float ps = aK.x * 300.0 * scale / max(-mvPosition.z, 0.1), pk = max(ps, 1.2) / 2.5; vC *= min(1.0, pk * pk); gl_PointSize = clamp(ps, 2.5, 26.0 * scale);
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC;${SAFE}
      #include <fog_pars_fragment>
      void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0, a = exp(-d * 5.0) * (1.0 - smoothstep(0.6, 1.0, d)); if (a < 0.004) discard;
        #ifdef USE_FOG
        a *= 1.0 - (1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth)) * 0.8;
        #endif
        gl_FragColor = vec4(ddSafe(vC * a), 1.0); }`,
  });
  const pts = new THREE.Points(g, mat); pts.name = name; pts.frustumCulled = false; pts.renderOrder = 4; ctx.scaled.push(mat);
  return add(ctx, pts, 'motion');
}
