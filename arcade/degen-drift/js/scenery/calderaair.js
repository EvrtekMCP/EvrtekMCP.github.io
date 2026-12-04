// DEGEN DRIFT: the caldera's fire, water and air (ruling 61). What moves and what glows over the island:
//   the great cone   out over the water where the fire's light comes from: gullied flanks, rivers of lava down them
//                    to the sea, its upper slopes lit from its own mouth, a fountain of lava over the summit, the ash
//                    column above (lit orange from below, dark above), lightning in it now and then
//   lava sheets      the river in each gorge under a bridge (following the gorge's floor to where it pours into the
//                    sea), the crater's lake with its fountains, the tubes' skylights glowing through their roofs
//   steam            off the roadside vents, the hornitos, the fumaroles, the plant; LAZE where lava meets the sea
//   the sea's edge   surf along every shore near the road, white on the black sand
//   the rest         blue sulphur flames, embers on the wind, the fire laid across the water
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { vnoise } from '../world.js?v=1.2.8';
import { SAFE } from '../glsafe.js?v=1.2.8';
import * as ART from './calderaart.js?v=1.2.8';
import * as D from './detail.js?v=1.2.8';
import { sparks } from './alpineair.js?v=1.2.8';

const fogU = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const f = (n, d = 4) => Number(n).toFixed(d);

export function build(ctx, { free }) {
  const AL = ctx.cal, hi = ctx.tier >= 2, sea = AL.sea, st = {};
  void free;
  const cone = greatCone(ctx, { hi }); st.cone = cone ? 1 : 0;
  st.rivers = lavaRivers(ctx, { hi });
  st.lake = craterLake(ctx, { hi });
  st.skylights = skylights(ctx, { hi });
  st.surf = surf(ctx, { hi });
  // steam: the roadside vents (every other one), the hornitos, the plant, the sulphur ground; laze where lava meets the sea
  const vents = (ctx.ventSpots || []).filter((_, k) => k % (hi ? 2 : 3) === 0).map((v) => [v[0], v[1], v[2]]);
  if (vents.length) D.plumes(ctx, vents, { per: hi ? 7 : 5, height: 8, speed: 0.1, size: [0.7, 4.2], wind: [1.4, 0, 0.8], tint: [0.62, 0.5, 0.48], alpha: 0.2, name: 'steam' });
  const small = [], big = [];
  for (const [x, y, z, k] of AL.steam) (k > 1.2 ? big : small).push([x, y, z]);
  for (const [x, z, r] of AL.sulSpots || []) for (let k = 0; k < (hi ? 6 : 3); k++) { const a = k * 2.4 + x, d = r * (0.2 + 0.5 * ((k * 0.37) % 1)), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; small.push([px, ctx.hAt(px, pz) + 0.3, pz]); }
  if (small.length) D.plumes(ctx, small, { per: hi ? 8 : 5, height: 10, speed: 0.09, size: [0.8, 5], wind: [1.2, 0, 0.6], tint: [0.74, 0.68, 0.6], alpha: 0.22, name: 'cal-steam' });
  if (big.length) D.plumes(ctx, big, { per: hi ? 12 : 7, height: 46, speed: 0.04, size: [6, 26], wind: [1.6, 0, 0.6], tint: [0.8, 0.76, 0.74], alpha: 0.26, name: 'cal-steam-big' });
  if (AL.laze && AL.laze.length) D.plumes(ctx, AL.laze.map((p) => [p[0], p[1], p[2], [1.5, 0.66, 0.44]]), { per: hi ? 26 : 14, height: 70, speed: 0.035, size: [8, 44], wind: [1.2, 0, 0.5], tint: [0.9, 0.8, 0.78], alpha: 0.34, name: 'cal-laze' });
  // blue fire: burning sulphur, where the sulphur men work and in the fields
  const blue = []; for (const p of AL.blue || []) for (let k = 0; k < 7; k++) blue.push([p[0] + (k % 3 - 1) * 0.3, p[1], p[2] + (k % 2) * 0.3, [0.28, 0.5, 1.6], 0.22, 1]);
  for (const [x, z, r] of AL.sulSpots || []) for (let k = 0; k < (hi ? 24 : 12); k++) { const a = k * 2.39 + z, d = r * 0.55 * Math.sqrt((k * 0.618) % 1), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (ctx.edge(px, pz) > 2) blue.push([px, ctx.hAt(px, pz) + 0.15, pz, [0.24, 0.46, 1.5], 0.2, 1]); }
  if (blue.length) { sparks(ctx, blue, 'cal-blue-fire'); for (const [x, z, r] of AL.sulSpots || []) ctx.glow(x, ctx.hAt(x, z) + 1, z, [0.3, 0.45, 1], Math.min(6, r * 0.25), -0.9); st.blue = blue.length; }
  // embers on the wind; the fire laid across the water toward the cone
  D.drift(ctx, { kind: 'dust', count: hi ? 260 : 120, box: [56, 10, 56], lo: -0.4, size: 0.085, wind: [1.6, 1.5, 0.9], tint: [1.6, 0.6, 0.18], colors: [[1, 1, 1], [1, 0.7, 0.4], [1.2, 0.5, 0.3]], name: 'embers' });
  if (cone) { const strk = [], R = D.rng(7); for (let k = 0; k < 11; k++) strk.push([cone.x - cone.dx * (440 + R() * 260) + (R() - 0.5) * 240, sea, cone.z - cone.dz * (440 + R() * 260) + (R() - 0.5) * 240, [1.1, 0.36, 0.1], 170, 6]); D.streaks(ctx, strk); }
  // (round 2) the moon's road on the sea, where a course has the moon up (CINDER COAST): three long columns of its light
  // laid out toward it, each turned to the camera as the water's streaks are
  { const MO = AL.P.look && AL.P.look.sky && AL.P.look.sky.moon; if (MO) { const ml = Math.hypot(MO[0], MO[2]) || 1, mx = MO[0] / ml, mz = MO[2] / ml, items = []; for (let k = 0; k < 3; k++) items.push([ctx.bbox.cx + mx * 1500 - mz * (k - 1) * 220, sea, ctx.bbox.cz + mz * 1500 + mx * (k - 1) * 220, [0.42, 0.46, 0.6], 1250, 34]); D.streaks(ctx, items, { name: 'cal-moon-road' }); st.moon = 1; } }
  for (const v of ctx.ventSpots || []) ctx.pools.push([v[0], v[2], 9, 9, 0, 0.5, [1, 0.42, 0.12]]);
  return st;
}

// ---------------------------------------------------------------- the great cone
function greatCone(ctx, { hi }) {
  const AL = ctx.cal, sea = AL.sea, s = new THREE.Vector2(ctx.sun.x, ctx.sun.z).normalize(), D0 = 1080, R0 = 660, H = 450, RIM = 70;
  const cx = ctx.bbox.cx + s.x * D0, cz = ctx.bbox.cz + s.y * D0, base = sea - 12, NS = hi ? 128 : 80, NR = hi ? 32 : 22;
  const pos = [], aU = [], idx = [];
  const ring = (rad, y, u, jag) => { for (let k = 0; k <= NS; k++) { const t = k / NS, a = t * Math.PI * 2, gul = 1 + 0.045 * Math.sin(a * 41 + vnoise(t * 9, u * 3) * 6) * (1 - u * 0.5) + 0.12 * (vnoise(Math.cos(a) * 1.6 + 4, Math.sin(a) * 1.6) - 0.5) * (1 - u) + jag * (vnoise(t * 30, 7) - 0.5); pos.push(cx + Math.cos(a) * rad * gul, y, cz + Math.sin(a) * rad * gul); aU.push(t, u); } };
  for (let r = 0; r <= NR; r++) { const u = r / NR, rad = RIM + (R0 - RIM) * Math.pow(1 - u, 1.55); ring(rad, base + H * u + (r === NR ? 0 : 0), u, r === NR ? 0.08 : 0); }
  ring(RIM * 0.82, base + H - 18, 1.02, 0.06); ring(RIM * 0.4, base + H - 44, 1.04, 0);
  const W = NS + 1; for (let r = 0; r < NR + 2; r++) for (let k = 0; k < NS; k++) { const a = r * W + k, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 2)); g.setIndex(idx); g.computeVertexNormals();
  const uFlash = { value: 0 }, fog = ctx.PAL.fog.clone().lerp(ctx.PAL.fogSun, 0.55).multiplyScalar(0.7);
  const mat = new THREE.ShaderMaterial({ uniforms: { time: ctx.uTime, grain: { value: ctx.grain }, uFlash }, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aU; varying vec2 vU; varying vec3 vN; varying vec3 vW; void main() { vU = aU; vN = normal; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; uniform float uFlash; uniform sampler2D grain; varying vec2 vU; varying vec3 vN; varying vec3 vW;${SAFE}
      void main() {
        float u = clamp(vU.y, 0.0, 1.0), crater = step(1.01, vU.y), a = vU.x;
        float w = texture2D(grain, vec2(a * 2.0, u * 0.35) + 0.2, 2.0).g;
        float n = texture2D(grain, vec2(a * 5.0 + (w - 0.5) * 0.22, u * 0.13 + time * 0.0012), 1.6).g, n2 = texture2D(grain, vec2(a * 12.0 + (w - 0.5) * 0.3, u * 0.24 + time * 0.002), 1.6).g;
        // the rivers of lava: threads down the gullies, wider and redder toward the foot where they reach the sea
        float t1 = 1.0 - smoothstep(0.0, 0.014 + 0.026 * (1.0 - u), abs(n - 0.5)), t2 = (1.0 - smoothstep(0.0, 0.011, abs(n2 - 0.5))) * smoothstep(0.35, 0.9, u) * 0.8;
        float rock = texture2D(grain, vW.xz * 0.02 + vW.y * 0.01).r, side = 0.5 + 0.5 * normalize(vN).y;
        // the gullies' ridges and its ash: dark, the upper cone red-brown with cinders
        vec3 c = vec3(0.022, 0.012, 0.015) * (0.6 + 0.9 * rock) + vec3(0.11, 0.026, 0.014) * pow(u, 2.2) * (0.4 + 0.8 * rock) + vec3(0.022, 0.007, 0.005) * side;
        vec3 hot = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.55, 0.14), u);
        c += hot * max(t1, t2) * (0.35 + 0.75 * u) * (0.85 + 0.15 * sin(time * 0.8 + w * 30.0)) + vec3(0.36, 0.05, 0.01) * (1.0 - smoothstep(0.0, 0.1, abs(n - 0.5))) * (0.3 + 0.5 * u);
        // its upper slopes lit from its mouth (flickering with the fountain), and by the lightning
        c += vec3(0.9, 0.22, 0.04) * pow(u, 6.0) * (0.55 + 0.2 * sin(time * 2.3) * sin(time * 1.7 + 1.0)) * (0.6 + 0.6 * rock);
        c += vec3(0.5, 0.55, 0.8) * uFlash * pow(u, 2.0) * 0.12 * side;
        // the crater's throat: white hot
        c = mix(c, vec3(1.8, 0.7, 0.2) * (0.8 + 0.4 * w), crater);
        // the foot lost in the haze over the water, the sea glowing where the rivers enter it
        c = mix(c, ${ART.g3(fog)}, 0.6 * (1.0 - u) * (1.0 - u));
        c += vec3(0.8, 0.22, 0.05) * t1 * (1.0 - smoothstep(0.0, 0.06, u)) * 1.2;
        gl_FragColor = vec4(ddSafe(c), 1.0);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.name = 'cal-cone'; m.renderOrder = -1; m.frustumCulled = false; ctx.root.add(m); ctx.noReflect.push(m);
  const top = base + H, C = { x: cx, z: cz, top, dx: s.x, dz: s.y, uFlash };
  for (let k = 0; k < 6; k++) ctx.glow(cx + (k - 2.5) * 22, top + 10 + (k % 3) * 24, cz, k % 2 ? [1, 0.6, 0.2] : [1, 0.36, 0.08], 150);
  for (let k = 0; k < 5; k++) { const a = k * 1.3 + 0.4; ctx.glow(cx + Math.cos(a) * R0 * 0.93, sea + 3, cz + Math.sin(a) * R0 * 0.93, [1, 0.3, 0.06], 70, -0.6); }
  fountain(ctx, cx, top - 10, cz, { n: hi ? 900 : 380, h: 190, spread: 70, size: 7, name: 'cal-cone-fountain', fog: false });
  eruptionColumn(ctx, cx, top, cz, uFlash, { hi });
  lightning(ctx, cx, top, cz, uFlash, { often: ctx.course.id === 'obsidian-steps' ? 2.2 : 1 });
  ctx.conePlume = [cx, top, cz];
  return C;
}

// a fountain of lava: blobs thrown up and falling back, white-yellow going to red as they cool (additive points)
export function fountain(ctx, x, y, z, { n = 300, h = 20, spread = 6, size = 0.6, period = 2.6, name = 'cal-fountain', fog = true } = {}) {
  const pos = new Float32Array(n * 3), aV = new Float32Array(n * 4), R = D.rng(Math.floor(x * 7 + z * 13) >>> 0);
  for (let k = 0; k < n; k++) { pos.set([x + (R() - 0.5) * spread * 0.2, y, z + (R() - 0.5) * spread * 0.2], k * 3); const a = R() * 6.28, sp = R() * spread / period; aV.set([Math.cos(a) * sp, Math.sqrt(2 * 9.8 * h) * (0.55 + R() * 0.45), Math.sin(a) * sp, R()], k * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aV', new THREE.BufferAttribute(aV, 4));
  const mat = new THREE.ShaderMaterial({ uniforms: Object.assign(fogU(), { time: ctx.uTime, scale: { value: 1 } }), fog, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aV; uniform float time; uniform float scale; varying float vA;
      #include <fog_pars_vertex>
      void main() {
        float fl = 2.0 * aV.y / 9.8, T = fl * (1.05 + 0.3 * fract(aV.w * 7.3)), t = fract(time / T + aV.w) * T; // (its flight, then a pause before it is thrown again)
        vec3 p = position + vec3(aV.x * t, aV.y * t - 4.9 * t * t, aV.z * t); vA = (1.0 - clamp(t / fl, 0.0, 1.0)) * step(t, fl);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(${f(size, 3)} * 320.0 * scale / max(-mvPosition.z, 0.05), 0.0, 48.0 * scale) * step(0.01, vA);
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vA;${SAFE}
      #include <fog_pars_fragment>
      void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; float a = (1.0 - smoothstep(0.2, 1.0, d)) * vA; if (a < 0.01) discard;
        #ifdef USE_FOG
        float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #else
        float fogF = 0.0;
        #endif
        vec3 c = mix(vec3(1.4, 0.18, 0.02), vec3(2.2, 1.2, 0.4), vA * vA) * a * (1.0 - fogF);
        gl_FragColor = vec4(ddSafe(c.r), ddSafe(c.g), ddSafe(c.b), 1.0);
      }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = name; pts.renderOrder = 5; ctx.scaled.push(mat);
  return D.add(ctx, pts, 'motion');
}

// the ash column over the cone: puffs rising and spreading, lit orange underneath and from inside by the lightning
function eruptionColumn(ctx, x, y, z, uFlash, { hi }) {
  const n = hi ? 150 : 70, pos = new Float32Array(n * 3), aK = new Float32Array(n * 4), R = D.rng(4242), lit = ctx.PAL.fogSun.clone(), dark = ctx.PAL.fog.clone().multiplyScalar(0.55);
  for (let k = 0; k < n; k++) { pos.set([x, y, z], k * 3); aK.set([R(), R(), R(), R()], k * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.BufferAttribute(aK, 4));
  const mat = new THREE.ShaderMaterial({ uniforms: { time: ctx.uTime, scale: { value: 1 }, uFlash, grain: { value: ctx.grain } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aK; uniform float time; uniform float scale; varying float vAge; varying float vA; varying float vS;
      void main() {
        float age = fract(time * 0.012 * (0.8 + aK.y * 0.4) + aK.x);
        vec3 p = position + vec3((aK.y - 0.5) * 60.0 + age * age * 520.0 * (0.6 + aK.z * 0.8), age * 760.0 * (1.0 - 0.35 * age), (aK.z - 0.5) * 60.0 + age * age * 200.0 * (aK.w - 0.3));
        vAge = age; vA = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.7, 1.0, age)); vS = aK.w * 6.28;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp((70.0 + age * 420.0) * 300.0 * scale / max(-mvPosition.z, 0.05), 0.0, 260.0 * scale);
      }`,
    fragmentShader: `uniform float uFlash; uniform float time; uniform sampler2D grain; varying float vAge; varying float vA; varying float vS;${SAFE}
      void main() {
        vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0, n = texture2D(grain, gl_PointCoord * 0.35 + vec2(vS, vAge * 0.3)).g;
        float a = exp(-d * 2.6) * (1.0 - smoothstep(0.55, 1.0, d)) * (0.55 + 0.6 * n) * vA * 0.55; if (a < 0.004) discard;
        float under = (1.0 - smoothstep(0.0, 0.45, vAge)) * (0.6 + 0.4 * (q.y + 0.5));
        vec3 c = mix(${ART.g3(dark)}, ${ART.g3(lit)} * 1.3, under) * (0.7 + 0.5 * n) + vec3(0.6, 0.62, 0.9) * uFlash * 0.5 * (1.0 - vAge * 0.5);
        gl_FragColor = vec4(ddSafe(c.r), ddSafe(c.g), ddSafe(c.b), ddSafe(a));
      }` });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.name = 'cal-ash-column'; pts.renderOrder = 3; ctx.scaled.push(mat);
  return D.add(ctx, pts, 'motion');
}

// lightning in the ash: three bolts in the column, each lit for a moment now and then (a flicker of two or three
// strokes), the column and the cone's top lit with it. often: how often (1: about once in twelve seconds)
function lightning(ctx, x, y, z, uFlash, { often = 1 } = {}) {
  const R = D.rng(919), pos = [], aB = [], idx = [], toC = new THREE.Vector2(ctx.bbox.cx - x, ctx.bbox.cz - z).normalize(), side = [-toC.y, toC.x];
  for (let b = 0; b < 3; b++) {
    let px = (R() - 0.5) * 160, py = 260 + R() * 260, pz = 0; const pts = [[px, py]];
    for (let k = 0; k < 14; k++) { px += (R() - 0.5) * 60; py -= 18 + R() * 26; pts.push([px, py]); if (py < 60) break; }
    for (let k = 0; k < pts.length - 1; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], w = 2.6 * (1 - k / pts.length) + 1, o = pos.length / 3;
      for (const [qx, qy] of [[ax - w, ay], [ax + w, ay], [bx + w, by], [bx - w, by]]) { pos.push(x + side[0] * qx + toC.x * (b - 1) * 30, y + qy, z + side[1] * qx + toC.y * (b - 1) * 30); aB.push(b); }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    void pz;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(aB, 1)); g.setIndex(idx);
  const uOn = { value: new THREE.Vector3() };
  const mat = new THREE.ShaderMaterial({ uniforms: { uOn }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float aB; uniform vec3 uOn; varying float vI; void main() { vI = aB < 0.5 ? uOn.x : aB < 1.5 ? uOn.y : uOn.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * step(0.01, vI) + vec3(0.0, 1e5, 0.0) * (1.0 - step(0.01, vI)), 1.0); }',
    fragmentShader: 'varying float vI; void main() { gl_FragColor = vec4(vec3(1.4, 1.5, 2.2) * vI, 1.0); }' });
  const m = new THREE.Mesh(g, mat); m.name = 'cal-lightning'; m.frustumCulled = false; m.renderOrder = 6; ctx.root.add(m); ctx.noReflect.push(m);
  // the strokes: a bolt's moment comes round on its own clock (deterministic in time: the same at the same moment)
  const hash = (n) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
  ctx.onFrame.push(() => {
    const t = ctx.uTime.value, slot = Math.floor(t * 0.25 * often), ph = t * 0.25 * often - slot; let fl = 0; const on = [0, 0, 0];
    if (hash(slot) < 0.34) { const b = Math.floor(hash(slot + 7) * 3), at = 0.2 + hash(slot + 3) * 0.6, dt = (ph - at) / (0.25 * often); if (dt > 0 && dt < 0.22) { const k = dt < 0.05 ? 1 : dt < 0.09 ? 0.2 : dt < 0.13 ? 0.9 : dt < 0.22 ? 0.5 * (1 - (dt - 0.13) / 0.09) : 0; on[b] = k; fl = k; } }
    uOn.value.set(on[0], on[1], on[2]); uFlash.value = fl;
    // (round 2) the land takes the bolt as one soft swell of cold light, never the strokes themselves (no strobing):
    // up over 80 ms, then away over about a second, at most a fifth more light; the same at the same moment
    if (ctx.cal && ctx.cal.uLand) { let e = 0; for (const sl of [slot - 1, slot]) if (hash(sl) < 0.34) { const at = 0.2 + hash(sl + 3) * 0.6, dt = (ph + slot - sl - at) / (0.25 * often); e = Math.max(e, dt < 0 ? 0 : dt < 0.08 ? dt / 0.08 : Math.exp(-(dt - 0.08) / 0.4)); } ctx.cal.uLand.value = e; }
  });
  return m;
}

// ---------------------------------------------------------------- lava sheets
// the river in each gorge: along the gorge's floor out from under the bridge, to where it pours into the sea
function lavaRivers(ctx, { hi }) {
  const AL = ctx.cal, sea = AL.sea, h = ctx.hAt; let n = 0;
  for (const o of [...ctx.root.children]) if (o.name === 'river' || o.name === 'lava') { ctx.root.remove(o); if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); }
  for (const G of ctx.gorges || []) {
    const w = Math.max(5, Math.min(G.half * 0.42, Math.max(10, G.half - 14) * 0.7)), deep = G.base - G.depth * 0.4, pts = [];
    for (const dir of [1, -1]) { let last = null; for (let d = dir > 0 ? 0 : 4; d < 520; d += 4) { const x = G.mx + G.ux * d * dir, z = G.mz + G.uz * d * dir, y = h(x, z); if (y > deep || (last !== null && y > last + 0.6)) break; if (y < sea + 0.25) { (AL.laze ||= []).push([x, sea + 1, z]); ctx.glow(x, sea + 2, z, [1, 0.42, 0.1], 26, -0.5); pts.push([d * dir, sea + 0.3, x, z]); break; } pts.push([d * dir, y + 0.9, x, z]); last = y; } }
    pts.sort((a, b) => a[0] - b[0]); if (pts.length < 3) continue;
    const pos = [], idx = []; for (const [, y, x, z] of pts) { pos.push(x - G.tx * w, y, z - G.tz * w, x + G.tx * w, y, z + G.tz * w); }
    for (let k = 0; k < pts.length - 1; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, ART.lavaMaterial(ctx, { hi, scale: 0.08, flow: [G.ux * 0.5, G.uz * 0.5], heat: 1.1 })); m.name = 'lava'; ctx.root.add(m); n++;
    for (let k = 0; k < pts.length; k += 5) ctx.glow(pts[k][2], pts[k][1] + 2, pts[k][3], [1, 0.36, 0.08], 14, -0.4);
  }
  return n;
}
// the lake in the crater: its plates of crust, fountains spattering up off it, its light
function craterLake(ctx, { hi }) {
  const Lk = ctx.cal.lake; if (!Lk) return 0;
  const g = new THREE.CircleGeometry(Lk.r - 18, 64); g.rotateX(-Math.PI / 2); g.translate(Lk.x, Lk.y, Lk.z);
  const m = new THREE.Mesh(g, ART.lavaMaterial(ctx, { hi, scale: 0.032, flow: [0.25, 0.1], heat: 1.15 })); m.name = 'lava'; ctx.root.add(m);
  const R = D.rng(77);
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5, d = (Lk.r - 40) * (0.3 + R() * 0.5), x = Lk.x + Math.cos(a) * d, z = Lk.z + Math.sin(a) * d; fountain(ctx, x, Lk.y, z, { n: hi ? 220 : 110, h: 10 + R() * 14, spread: 7, size: 0.9, period: 2.2, name: 'cal-lake-fountain-' + k }); ctx.glow(x, Lk.y + 4, z, [1, 0.55, 0.15], 16, -0.3); }
  for (let k = 0; k < 12; k++) { const a = k * 0.52, d = (Lk.r - 40) * (0.2 + (k % 4) * 0.22); ctx.glow(Lk.x + Math.cos(a) * d, Lk.y + 3, Lk.z + Math.sin(a) * d, [1, 0.32, 0.06], 14, -0.2); }
  D.plumes(ctx, [[Lk.x, Lk.y + 4, Lk.z, [1.3, 0.55, 0.36]], [Lk.x + 20, Lk.y + 4, Lk.z - 14, [1.2, 0.5, 0.34]]], { per: hi ? 18 : 10, height: 120, speed: 0.025, size: [16, 60], wind: [1.0, 0, 0.4], tint: [0.7, 0.6, 0.58], alpha: 0.3, name: 'cal-lake-fume' });
  return 1;
}
// a tube's skylights: holes in its roof, the river of lava glowing below, steam out of them
function skylights(ctx, { hi }) {
  const S = ctx.moundSpots || []; if (!S.length) return 0; const out = [], steam = [];
  for (let k = 3, j = 0; k < S.length; k += 7, j++) { if (j % (hi ? 2 : 3)) continue; const [x, y, z] = S[k]; out.push([x, y, z]); }
  if (!out.length) return 0;
  const parts = []; for (const [x, y, z] of out) { const g = new THREE.CircleGeometry(1.6, 12); g.rotateX(-Math.PI / 2); g.translate(x, y + 0.5, z); parts.push(g); steam.push([x, y + 0.8, z]); ctx.glow(x, y + 2.2, z, [1, 0.4, 0.1], 7, -0.5); }
  const geo = parts.length > 1 ? mergeFlat(parts) : parts[0];
  const m = new THREE.Mesh(geo, ART.lavaMaterial(ctx, { hi: false, scale: 0.5, flow: [0.3, 0.1], heat: 1.4 })); m.name = 'cal-skylights'; ctx.root.add(m);
  D.plumes(ctx, steam, { per: hi ? 9 : 6, height: 14, speed: 0.07, size: [1.2, 7], wind: [1.2, 0, 0.5], tint: [1.2, 0.62, 0.42], alpha: 0.26, name: 'cal-skylight-steam' });
  return out.length;
}
const mergeFlat = (parts) => { const g = new THREE.BufferGeometry(), pos = [], idx = []; let o = 0; for (const p of parts) { const P = p.attributes.position; for (let i = 0; i < P.count; i++) pos.push(P.getX(i), P.getY(i), P.getZ(i)); const I = p.index; for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o); o += P.count; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; };

// ---------------------------------------------------------------- the surf
// Along every shore near the road: the waterline found on the land's own grid (where it crosses the sea's level), a
// band of foam laid out from it over the water, waves rolling in and breaking white (lit by the fire, not by a moon)
function surf(ctx, { hi }) {
  const AL = ctx.cal, sea = AL.sea, { x0, z0, ext } = ctx.terrainBox, N = hi ? 220 : 150, c = ext / N, h = ctx.hAt, pos = [], aF = [], idx = [];
  const H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = h(x0 + i * c, z0 + j * c) - sea;
  const cross = (a, b, pa, pb) => { const t = a / (a - b); return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; };
  const W = 7;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = [H[j * (N + 1) + i], H[j * (N + 1) + i + 1], H[(j + 1) * (N + 1) + i + 1], H[(j + 1) * (N + 1) + i]], P = [[x0 + i * c, z0 + j * c], [x0 + (i + 1) * c, z0 + j * c], [x0 + (i + 1) * c, z0 + (j + 1) * c], [x0 + i * c, z0 + (j + 1) * c]];
    const hits = []; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if ((a > 0) !== (b > 0)) hits.push(cross(a, b, P[k], P[(k + 1) % 4])); }
    if (hits.length !== 2) continue;
    const [A, B] = hits, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, e = ctx.edge(mx, mz); if (e > (hi ? 520 : 380) || e < 3) continue;
    // seaward: down the land's slope
    let gx = h(mx + 2, mz) - h(mx - 2, mz), gz = h(mx, mz + 2) - h(mx, mz - 2); const gl = Math.hypot(gx, gz) || 1; gx /= -gl; gz /= -gl;
    const o = pos.length / 3; for (const [px, pz, ff] of [[A[0] - gx * 0.6, A[1] - gz * 0.6, 0], [B[0] - gx * 0.6, B[1] - gz * 0.6, 0], [B[0] + gx * W, B[1] + gz * W, 1], [A[0] + gx * W, A[1] + gz * W, 1]]) { pos.push(px, sea + 0.06, pz); aF.push(ff, px * 0.07 + pz * 0.05); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  if (!pos.length) return 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(aF, 2)); g.setIndex(idx);
  const lit = ctx.PAL.horizonSun.clone().lerp(new THREE.Color(1, 1, 1), 0.55).multiplyScalar(0.5);
  const mat = new THREE.ShaderMaterial({ uniforms: Object.assign(fogU(), { time: ctx.uTime, grain: { value: ctx.grain } }), fog: true, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aF; varying vec2 vF; varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vF = aF; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform sampler2D grain; varying vec2 vF; varying vec3 vW;${SAFE}
      #include <fog_pars_fragment>
      void main() {
        float out_ = vF.x, n = texture2D(grain, vW.xz * 0.09 + vec2(time * 0.01, 0.0)).g, n2 = texture2D(grain, vW.xz * 0.31 - vec2(0.0, time * 0.02)).g;
        // a wave every few seconds: a band of white rolling in from the outer edge to the shore, breaking up as it goes
        float ph = fract(time * 0.12 + vF.y * 0.05 + n * 0.3), band = 1.0 - smoothstep(0.0, 0.14, abs(out_ - (1.0 - ph)));
        float shore = (1.0 - smoothstep(0.0, 0.35, out_)) * (0.55 + 0.45 * sin(time * 0.75 + vF.y * 3.0));
        float foam = max(band * (0.4 + 0.8 * n2) * (1.0 - ph * 0.4), shore * smoothstep(0.35, 0.7, n2 + 0.2));
        float a = foam * (1.0 - smoothstep(0.75, 1.0, out_)) * 0.75; if (a < 0.01) discard;
        vec3 c = ${ART.g3(lit)} * (0.7 + 0.5 * n);
        gl_FragColor = vec4(ddSafe(c.r), ddSafe(c.g), ddSafe(c.b), ddSafe(a));
        #include <fog_fragment>
      }` });
  const m = new THREE.Mesh(g, mat); m.name = 'cal-surf'; m.renderOrder = 2; D.add(ctx, m, 'motion');
  return pos.length / 12;
}
