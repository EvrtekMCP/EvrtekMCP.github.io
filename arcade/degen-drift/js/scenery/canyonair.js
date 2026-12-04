// DEGEN DRIFT: the canyon's distance and air (ruling 54).
//   mesas      the far tablelands: three rings (two on medium), each its own skyline of plateaus, gaps, a second bench
//              and buttes standing off them, cut per pixel (sheer edges at any distance), the column's beds on their
//              cliffs, rubble at their feet, lit on the side away from the sun, a rim of fire along the tops toward it
//   cirrus     bars of high cloud over the horizon, lit from under by the sun that has gone low
//   devils     dust devils: a twisting funnel of dust that wanders, a skirt of debris at its foot
//   tumble     tumbleweeds rolling down the wind beside the road (never on it), hopping
//   build      all of it for a course, with the dust and the chaff on the wind and far ranch lights
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import * as ART from './canyonart.js?v=1.2.8';
import * as AT from './canyonatlas.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import { sparks } from './alpineair.js?v=1.2.8';
import { BIOME } from './canyonland.js?v=1.2.8';
export { sparks };
const { g3, f, fogU } = ART;

// ---------------------------------------------------------------- the far tablelands
export function mesas(ctx, AL) {
  const { cx, cz } = ctx.bbox, sun = ctx.sun, sh = new THREE.Vector2(sun.x, sun.z).normalize(), PAL = ctx.PAL, s = AL.P.seed, hi = ctx.tier >= 2;
  const L = [{ r: 1500, H: 105, base: -30, k: 0.00042, haze: 0.34, seed: s * 0.13 + 0.11 }, { r: 2050, H: 170, base: -20, k: 0.00031, haze: 0.52, seed: s * 0.07 + 0.47 }, { r: 2650, H: 250, base: 0, k: 0.00023, haze: 0.7, seed: s * 0.05 + 0.83 }].filter((l, k) => hi || k !== 1);
  const pos = [], aR = [], aP = [], col = [], idx = [], seg = 96;
  const hazeAway = PAL.fog.clone().lerp(PAL.horizonAway, 0.55), hazeSun = PAL.horizonSun.clone().multiplyScalar(0.8);
  for (const l of [...L].sort((a, b) => b.r - a.r)) {
    const b0 = pos.length / 3;
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), toSun = dx * sh.x + dz * sh.y, hz = hazeAway.clone().lerp(hazeSun, Math.max(0, toSun) ** 2);
      for (const t of [0, 1]) { pos.push(cx + dx * l.r, t ? l.base + l.H * 1.75 : l.base - 260, cz + dz * l.r); aR.push(a * l.r, toSun, l.base, l.H); aP.push(l.k, l.seed, l.haze, 0); col.push(hz.r, hz.g, hz.b); }
    }
    for (let k = 0; k < seg; k++) { const a = b0 + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 4)); g.setAttribute('aP', new THREE.Float32BufferAttribute(aP, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const glow = PAL.horizonSun.clone().multiplyScalar(0.75), amb = PAL.skyAmb.clone().multiplyScalar(0.5), sunC = PAL.sunLight.clone().multiplyScalar(0.9);
  const mat = new THREE.ShaderMaterial({
    uniforms: { grain: { value: ctx.grain }, tStrata: { value: ART.column().tex } }, fog: false, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: `attribute vec3 color; attribute vec4 aR; attribute vec4 aP; varying vec3 vHz; varying vec4 vR; varying vec4 vP; varying float vY;
      void main() { vHz = color; vR = aR; vP = aP; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D grain; uniform sampler2D tStrata; varying vec3 vHz; varying vec4 vR; varying vec4 vP; varying float vY;${SAFE}
      void main() {
        float u = vR.x * vP.x, sd = vP.y, H = vR.w;
        // where the tableland stands (a slow field), its second bench, the gaps cut through it, the buttes off its ends
        float n = texture2D(grain, vec2(u + sd, sd * 0.37)).g, n2 = texture2D(grain, vec2(u * 3.7 + 0.3, sd * 0.71 + 0.2)).g, n3 = texture2D(grain, vec2(u * 19.0, sd + 0.6)).g;
        float m = n + (n2 - 0.5) * 0.12, ew = max(fwidth(m) * 1.5, 0.004);
        float prof = smoothstep(0.34, 0.5, m) * 0.26 + smoothstep(0.5 - ew, 0.5 + ew, m) * 0.5 + smoothstep(0.6 - ew, 0.6 + ew, m) * 0.24 * step(0.5, sd); // rubble, the cliff, the upper bench
        float butte = smoothstep(0.74 - ew * 4.0, 0.74 + ew * 4.0, n2 + (n3 - 0.5) * 0.06) * (1.0 - smoothstep(0.4, 0.5, m)); // a butte where no tableland stands
        prof = max(prof, butte * (0.5 + 0.3 * n)) * (1.0 - 0.7 * pow(max(vR.y, 0.0), 3.0)) + (n3 - 0.5) * 0.012; // lower toward the sun: it stands clear
        float top = vR.z + H * prof, a = clamp((top - vY) / max(fwidth(vY), 0.5) + 0.5, 0.0, 1.0);
        if (a < 0.1) discard;
        float down = top - vY, cliff = 1.0 - smoothstep(H * 0.34, H * 0.46, down); // the wall under the rim, then its rubble
        vec3 st = texture2D(tStrata, vec2(0.5, 0.27 + (0.5 - down / H) * 0.55 + (n - 0.5) * 0.02), 3.0).rgb; // the column's beds, by depth under the rim
        vec3 alb = mix(st * 0.8 + vec3(0.08, 0.04, 0.03), st, cliff) * (0.8 + 0.4 * n3);
        float face = smoothstep(0.35, 0.65, texture2D(grain, vec2(u * 7.0 + down * 0.0006, sd * 0.2 + 0.4)).g); // buttresses: one flank lit, one shaded
        float away = max(0.0, -vR.y), toward = max(0.0, vR.y);
        vec3 light = ${g3(amb)} * (0.6 + 0.4 * face) + ${g3(sunC)} * away * (0.2 + 0.8 * face) * (0.4 + 0.6 * cliff);
        vec3 c = alb * light * 1.9 + ${g3(glow)} * toward * exp(-down * 0.05) * 0.8;
        c = mix(c, vHz, clamp(vP.z * (1.0 + 0.8 * smoothstep(0.0, H, down)), 0.0, 0.96));
        gl_FragColor = vec4(ddSafe(c), a);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'far'; mesh.renderOrder = -1; mesh.frustumCulled = false; mesh.userData.mirror = 1;
  ctx.root.add(mesh); (ctx.layers.sky ||= []).push(mesh);
  return mesh;
}

// ---------------------------------------------------------------- bars of high cloud over the horizon
export function cirrus(ctx, k = 1) {
  const { cx, cz } = ctx.bbox, sun = ctx.sun, PAL = ctx.PAL, g = new THREE.CylinderGeometry(2900, 2900, 1500, 48, 1, true); g.translate(0, 830, 0);
  const lit = PAL.horizonSun.clone().lerp(PAL.sunCore, 0.25), shade = PAL.sky.clone().lerp(PAL.horizonAway, 0.5).multiplyScalar(0.8);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { time: ctx.uTime, grain: { value: ctx.grain } }, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec3 vD;${SAFE}
      void main() {
        vec3 d = normalize(vD); float az = atan(d.x, d.z) / 6.2832, el = d.y, sa = max(dot(normalize(d.xz), normalize(vec2(${f(sun.x)}, ${f(sun.z)}))), 0.0);
        // long bars, torn along their length, two decks at their own heights
        float n1 = texture2D(grain, vec2(az * 4.0 + time * 0.0011, el * 5.5)).g, n2 = texture2D(grain, vec2(az * 12.0 - time * 0.0016, el * 13.0 + 0.4)).g;
        float den = smoothstep(0.5, 0.72, n1 * 0.7 + n2 * 0.3) * smoothstep(0.035, 0.09, el) * (1.0 - smoothstep(0.2, 0.36, el));
        float under = smoothstep(0.42, 0.7, texture2D(grain, vec2(az * 4.0 + time * 0.0011, el * 5.5 + 0.012)).g * 0.7 + n2 * 0.3); // thicker just above: this is an underside
        vec3 c = mix(${g3(shade)}, ${g3(lit)}, clamp(0.15 + 0.85 * pow(sa, 1.5), 0.0, 1.0) * (0.45 + 0.55 * under));
        gl_FragColor = vec4(ddSafe(c), den * ${f(0.62 * k, 3)});
        #include <colorspace_fragment>
      }`,
  }));
  m.position.set(cx, 0, cz); m.name = 'cyn-cirrus'; m.renderOrder = -1.5; m.frustumCulled = false; m.userData.mirror = 1;
  ctx.root.add(m); (ctx.layers.sky ||= []).push(m); ctx.noReflect.push(m);
  return m;
}

// ---------------------------------------------------------------- dust devils
// items: [x, y (the ground), z, height, radius at the foot]
export function devils(ctx, items) {
  if (!items.length) return null;
  const g = new THREE.CylinderGeometry(1, 1, 1, 18, 14, true); g.translate(0, 0.5, 0);
  const aD = new Float32Array(items.length * 4), im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { time: ctx.uTime, grain: { value: ctx.grain } }), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aD; uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC;
      #include <fog_pars_vertex>
      void main() {
        float y = position.y, ph = aD.z, t = time, r = aD.y * (0.4 + 1.9 * pow(max(y, 0.0), 1.6));
        vec3 base = vec3(instanceMatrix[3].x, instanceMatrix[3].y, instanceMatrix[3].z) + vec3(sin(t * 0.07 + ph), 0.0, cos(t * 0.053 + ph * 1.7)) * 7.0; // it wanders
        vec2 snake = vec2(sin(y * 4.2 + t * 1.3 + ph), cos(y * 3.4 + t * 1.1 + ph)) * aD.y * 1.6 * y; // and the column writhes
        vec3 wp = base + vec3(position.x * r + snake.x, y * aD.x, position.z * r + snake.y);
        vUv = vec2(atan(position.x, position.z) / 6.2832 + 0.5, y); vN = normalize(vec3(position.x, 0.0, position.z)); vV = normalize(cameraPosition - wp); vC = instanceColor;
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC;${SAFE}
      #include <fog_pars_fragment>
      void main() {
        float sw = texture2D(grain, vec2(vUv.x * 2.0 + vUv.y * 1.3 - time * 0.32, vUv.y * 0.7 - time * 0.07)).g * 0.65 + texture2D(grain, vec2(vUv.x * 5.0 + vUv.y * 2.1 - time * 0.55, vUv.y * 1.9 - time * 0.13)).g * 0.35;
        float a = smoothstep(0.3, 0.75, sw) * pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * smoothstep(0.0, 0.07, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 0.8) * 0.5; // (never pow() of a negative: one such pixel is a black block after the glow)
        if (a < 0.004) discard;
        gl_FragColor = vec4(ddSafe(vC * (0.75 + 0.5 * sw)), clamp(a, 0.0, 1.0));
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  }), items.length), m4 = new THREE.Matrix4(), c = new THREE.Color(), L = [0, 0, 0];
  items.forEach(([x, y, z, ht, r], k) => { m4.makeTranslation(x, y, z); im.setMatrixAt(k, m4); aD.set([ht, r, k * 2.39 + x * 0.01, 0], k * 4); ctx.light(x, y + ht * 0.4, z, 0, 0.7, 0, L, ctx.sunVis(x, y + ht * 0.5, z) * 0.7 + 0.3); im.setColorAt(k, c.setRGB(L[0] * 1.5 * 0.86, L[1] * 1.5 * 0.62, L[2] * 1.5 * 0.46)); });
  g.setAttribute('aD', new THREE.InstancedBufferAttribute(aD, 4));
  im.name = 'cyn-devils'; im.frustumCulled = false; im.renderOrder = 4;
  return D.add(ctx, im, 'motion');
}

// ---------------------------------------------------------------- tumbleweeds rolling
// items: [x0, y0, z0, dirX, dirZ, length (metres), y1 (the ground at its end), radius, speed (m/s)]; tex: the plant atlas
export function tumble(ctx, items, tex) {
  if (!items.length) return null;
  const g = new THREE.PlaneGeometry(2, 2), n = items.length, aA = new Float32Array(n * 4), aB = new Float32Array(n * 4), aC = new Float32Array(n * 3), c = AT.CELL.tumble, L = [0, 0, 0];
  items.forEach(([x, y, z, dx, dz, len, y1, r, sp], k) => { aA.set([x, y, z, r], k * 4); aB.set([dx, dz, len, sp], k * 4); ctx.light(x, y + 1, z, 0, 0.8, 0, L); aC.set([y1, k * 0.37, Math.min(2, (L[0] + L[1] + L[2]) * 0.6)], k * 3); });
  const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('uv', g.attributes.uv);
  ig.setAttribute('aA', new THREE.InstancedBufferAttribute(aA, 4)); ig.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 4)); ig.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 3)); ig.instanceCount = n;
  const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({
    uniforms: Object.assign(fogU(), { time: ctx.uTime, map: { value: tex } }), fog: true, alphaToCoverage: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aA; attribute vec4 aB; attribute vec3 aC; uniform float time; varying vec2 vUv; varying float vL;
      #include <fog_pars_vertex>
      void main() {
        float t = fract(time * aB.w / aB.z + aC.y), d = t * aB.z, r = aA.w * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.95, 1.0, t)); // (it comes out of the brush and is lost in it again)
        vec3 c = vec3(aA.x + aB.x * d, mix(aA.y, aC.x, t) + r * 0.9 + abs(sin(d * 0.31 + aC.y * 9.0)) * aA.w * 1.3, aA.z + aB.y * d);
        float an = -d / max(aA.w, 0.1), cs = cos(an), sn = sin(an); vec2 q = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs) * r; // rolling
        vec4 mvPosition = viewMatrix * vec4(c, 1.0); mvPosition.xy += q; gl_Position = projectionMatrix * mvPosition;
        vUv = vec2(${f((c[0] + 2) / 1024)}, ${f(1 - (c[1] + c[3] - 1) / 1024)}) + uv * vec2(${f((c[2] - 4) / 1024)}, ${f((c[3] - 2) / 1024)}); vL = aC.z;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vL;${SAFE}
      #include <fog_pars_fragment>
      void main() { vec4 t = texture2D(map, vUv); float a = clamp((t.a * 1.3 - 0.5) / max(fwidth(t.a) * 1.6, 0.1) + 0.5, 0.0, 1.0); if (a < 0.1) discard;
        gl_FragColor = vec4(ddSafe(t.rgb * vL * 1.5), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  m.name = 'cyn-tumble'; m.frustumCulled = false;
  return D.add(ctx, m, 'motion');
}

// ---------------------------------------------------------------- all of a course's air
const AIR = { 'red-mesa': { devils: 3, tumble: 9, dust: 100 }, 'dust-devil': { devils: 9, tumble: 12, dust: 190 }, 'scorpion-gulch': { devils: 2, tumble: 8, dust: 90 }, 'snakebite-spine': { devils: 2, tumble: 10, dust: 70 } };
export function build(ctx, { free }) {
  const AL = ctx.alp, T = ctx.track, R = ctx.R2, h = ctx.hAt, hi = ctx.tier >= 2, A = AIR[ctx.course.id] || AIR['red-mesa'], lite = hi ? 1 : 0.55;
  const flat = (x, z, r) => Math.abs(h(x + r, z) - h(x - r, z)) + Math.abs(h(x, z + r) - h(x, z - r));
  if (hi) cirrus(ctx, 1); // (the high tier and up: a sheet over the whole sky is fill a phone is short of)
  // dust devils out on the flats (and on DUST DEVIL close by the road too), each with a skirt of debris
  const dv = [], foot = [];
  for (let t = 0; t < 900 && dv.length < Math.round(A.devils * lite); t++) {
    const s = R() * T.length, i = AL.idx(s), b = AL.biome[i]; if (b === BIOME.slot || b === BIOME.cut || b === BIOME.town) continue;
    const near = A.devils > 5 && dv.length % 2 === 0, p = T.point(s, (R() < 0.5 ? 1 : -1) * (T.half[i] + 0.6 + (near ? 22 + R() * 40 : 70 + R() * 170))), x = p[0], z = p[2];
    if (ctx.edge(x, z) < 20 || flat(x, z, 9) > 3 || !free(x, z, 9)) continue;
    const r = 1.1 + R() * 1.4, y = h(x, z); dv.push([x, y, z, 24 + R() * 30, r]); foot.push([x, y + 0.4, z]); free.take(x, z, 9);
  }
  devils(ctx, dv);
  D.plumes(ctx, foot, { per: hi ? 14 : 8, height: 5, speed: 0.22, size: [2, 7], wind: [0.4, 0, 0.2], tint: [1, 0.78, 0.6], alpha: 0.24, name: 'devil-skirts' });
  // tumbleweeds: each rolls its own line down the wind where the ground is open and the road is not
  const tw = [], wd = [0.94, 0.34];
  for (let t = 0; t < 1500 && tw.length < Math.round(A.tumble * lite); t++) {
    const s = R() * T.length, i = AL.idx(s), p = T.point(s, (R() < 0.5 ? 1 : -1) * (T.half[i] + 0.6 + 5 + R() * 34)), len = 36 + R() * 44; let ok = true;
    const y0 = h(p[0], p[2]), y1 = h(p[0] + wd[0] * len, p[2] + wd[1] * len);
    for (let d = 0; d <= len && ok; d += 4) { const x = p[0] + wd[0] * d, z = p[2] + wd[1] * d; if (ctx.edge(x, z) < 2.6 || Math.abs(h(x, z) - (y0 + (y1 - y0) * d / len)) > 0.55 || !free(x, z, 0.6, 0.2)) ok = false; }
    if (ok) tw.push([p[0], y0, p[2], wd[0], wd[1], len, y1, 0.35 + R() * 0.3, 4 + R() * 4]);
  }
  if (AL.atlas) tumble(ctx, tw, AL.atlas.tex);
  // dust and chaff on the wind round the car
  D.drift(ctx, { kind: 'dust', count: Math.round(A.dust * lite), box: [60, 4, 60], lo: -0.3, size: 0.07, wind: [4.5, 0.3, 1.5], tint: [0.9, 0.55, 0.38], colors: [[1, 0.85, 0.7], [1, 0.7, 0.5]] });
  D.drift(ctx, { kind: 'leaf', count: hi ? 34 : 16, box: [70, 1.6, 70], lo: -0.25, size: 0.16, wind: [5, 0.1, 1.8], tint: [0.7, 0.45, 0.32], colors: [[0.7, 0.55, 0.35], [0.55, 0.42, 0.3]], name: 'drift-brush' });
  // far ranches: a few warm lights out on the floor
  for (let k = 0; k < 90 * ctx.dense; k++) { const a = R() * 6.28, r = 700 + R() * 600; ctx.glow(ctx.bbox.cx + Math.sin(a) * r, ctx.memAt(ctx.bbox.cx, ctx.bbox.cz) + 2 + R() * 6, ctx.bbox.cz + Math.cos(a) * r, [1, 0.72, 0.4], 5 + R() * 4); }
  AL.where.push(...dv.slice(0, 3).map((d) => ['cyn-devil', Math.round(d[0]), Math.round(d[2])]), ...tw.slice(0, 2).map((t) => ['cyn-tumbleweed', Math.round(t[0] + t[3] * t[5] * 0.5), Math.round(t[2] + t[4] * t[5] * 0.5)])); // (for the tests' lens)
  return { devils: dv.length, tumble: tw.length };
}
