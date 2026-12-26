
import * as THREE from '../../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { SAFE } from '../glsafe.js?v=1.4.2-smooth1';
import * as D from './detail.js?v=1.4.2-smooth1';
const W = {
harbour: { wind: [2.6, 0.1, 1.4], specks: [110, 0.026, [[0.7, 0.62, 0.8], [1, 0.7, 0.5]], 0.8, 5, 0], flow: [[0.62, 0.52, 0.72], 0.34, 2.2], gulls: 15 },
canyon: { wind: [6.5, 0.1, 2.4], specks: [150, 0.026, [[1, 0.66, 0.42], [1, 0.8, 0.6]], 0.8, 3.6, 0], flow: [[0.85, 0.5, 0.32], 0.5, 9], gulls: 0, weed: 1 },
mountain: { wind: [1.2, 0, 0.7], specks: [72, 0.058, [[0.75, 1, 0.3], [1, 0.9, 0.35]], 2.0, 3.2, 1], flow: [[0.42, 0.5, 0.7], 0.24, 1.4], gulls: 0, flakes: [60, 0.13, [[0.62, 0.4, 0.14], [0.5, 0.22, 0.1], [0.36, 0.4, 0.16]]] },
neon: { wind: [0.8, 0.05, 0.5], specks: [80, 0.024, [[1, 0.35, 0.75], [0.35, 0.95, 1], [1, 0.9, 1]], 0.9, 5, 0], gulls: 0 },
rain: { wind: [1.4, -11, 0.8], specks: [640, 0.013, [[0.62, 0.7, 1], [0.85, 0.62, 1]], 1.05, 10, 0], gulls: 0 },
summit: { wind: [8, -0.2, 2.8], specks: [360, 0.032, [[0.9, 0.93, 1], [1, 0.88, 0.88]], 1.4, 6, 0], flow: [[0.72, 0.76, 0.98], 0.4, 11], gulls: 0 },
caldera: { wind: [1.8, 1.7, 1.1], specks: [120, 0.034, [[1, 0.3, 0.05], [1, 0.44, 0.09], [1, 0.18, 0.03]], 3.4, 8, 2], gulls: 0, flakes: [60, 0.07, [[0.16, 0.13, 0.14], [0.26, 0.2, 0.2]]] },
starway: { wind: [1.6, 0.4, 0.9], specks: [44, 0.02, [[0.6, 0.85, 1], [1, 0.7, 0.95]], 0.7, 9, 0], orbs: [64, 1.05, [[0.2, 1, 0.9], [1, 0.3, 0.75], [1, 0.72, 0.36]], 1.75], gulls: 0 },
};
const still = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const RAIN = new Set(['midnight-interchange', 'chrome-district']);
const vec = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(', ')})`;
export function flow(id) {
const A = W[id], F = A && A.flow; if (!F) return ''; const L = Math.hypot(A.wind[0], A.wind[2]), x = (A.wind[0] / L).toFixed(4), z = (A.wind[2] / L).toFixed(4), s = (F[2] * (still.matches ? 0.12 : 1)).toFixed(2);
return `          // 12-22 (air): ${id === 'canyon' ? 'sand' : id === 'summit' ? 'powder' : 'mist'} running over the road on the wind
          { vec2 q = vec2(vWorld.x * ${x} + vWorld.z * ${z} - time * ${s}, vWorld.z * ${x} - vWorld.x * ${z}); q.y += sin(q.x * 0.11 + time * 0.5) * 0.5;
            float n = texture2D(grain, q * vec2(0.011, 0.062)).g * 0.55 + texture2D(grain, q * vec2(0.037, 0.21) + 0.4).g * 0.45, g = texture2D(grain, q * 0.0042 + 0.2).g;
            float fl = smoothstep(0.5, 0.74, n) * smoothstep(0.38, 0.62, g) * uRoad * (vKerb * vUv.x > 0.0 ? 1.0 - 0.8 * smoothstep(vHalf - 1.3, vHalf - 1.0, ax) : 1.0); vec3 li = vLight / (1.0 + max(vLight.r, vLight.g) * 0.6);
            col = mix(col, ${vec(F[0])} * (li * 0.75 + 0.03), fl * ${F[1].toFixed(2)}); }
`;
}
export function air(ctx) {
const id = ctx.course.scenery || ctx.course.region, A = W[id === 'neon' && RAIN.has(ctx.course.id) ? 'rain' : id]; if (!A) return null;
const hi = ctx.tier >= 2, R = D.rng(D.idSeed(ctx.course.id || 'c') ^ 0x51ed27), B = [], K = [], C = [];
const put = (kind, size, c, a) => { B.push(R(), R(), R(), R()); K.push(kind, size, R()); C.push(c[0], c[1], c[2], a); };
const [sn, ss, sc, sg] = A.specks; for (let k = 0; k < Math.round(sn * (hi ? 1 : 0.5)); k++) put(0, ss * (hi ? 1 : 1.5) * (0.6 + R() * 0.8), sc[Math.floor(R() * sc.length)], sg * (hi ? 1 : 1.25));
if (A.orbs) for (let k = 0; k < Math.round(A.orbs[0] * (hi ? 1 : 0.42)); k++) put(1, A.orbs[1] * (0.5 + R() * 0.9), A.orbs[2][Math.floor(R() * A.orbs[2].length)], A.orbs[3]);
for (let k = 0; k < A.gulls; k++) put(2, 1.15 + R() * 0.35, [0.86, 0.8, 0.86], 1);
if (A.flakes) for (let k = 0; k < Math.round(A.flakes[0] * (hi ? 1 : 0.4)); k++) put(3, A.flakes[1] * (0.7 + R() * 0.6), A.flakes[2][Math.floor(R() * A.flakes[2].length)], 0.95);
const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 3)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4)); g.instanceCount = K.length / 3;
const uVel = { value: new THREE.Vector3() }, uFwd = { value: new THREE.Vector3(0, 0, 1) }, uOut = { value: 1 }, uCalm = { value: 0 }, roofed = id !== 'caldera' && ctx.tunnels.length > 0;
const mat = new THREE.ShaderMaterial({
uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { time: ctx.uTime, floorY: ctx.uFloor, uPx: ctx.uPx, uVel, uFwd, uOut, uCalm }), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
vertexShader: `attribute vec4 aB; attribute vec3 aK; attribute vec4 aC; uniform float time; uniform float floorY; uniform float uPx; uniform vec3 uVel; uniform vec3 uFwd; uniform float uOut; uniform float uCalm; varying vec2 vQ; varying vec4 vC; varying vec3 vK;
      #include <fog_pars_vertex>
      const vec3 WIND = ${vec(A.wind)};
      void main() {
        float ph = aB.w * 6.2832, kind = aK.x; vec3 box = kind < 0.5 ? vec3(42.0, ${A.specks[4].toFixed(1)}, 42.0) : kind < 1.5 ? vec3(64.0, 11.0, 64.0) : kind < 2.5 ? vec3(230.0, 16.0, 230.0) : vec3(34.0, 3.4, 34.0);
        vec3 w = kind > 1.5 && kind < 2.5 ? vec3(sin(ph), 0.0, cos(ph)) * 2.5 : WIND * (0.75 + aB.w * 0.5);
        vec3 p = aB.xyz * box + w * time * (1.0 - 0.75 * uCalm); if (kind < 1.5 || kind > 2.5) p += vec3(sin(time * 0.9 + ph) * 0.7, sin(time * 1.3 + ph * 1.7) * 0.3, cos(time * 0.8 + ph) * 0.7) * ${A.wind[1] < -5 ? '0.0' : '1.0'};
        if (kind > 1.5 && kind < 2.5) p += vec3(sin(time * 0.22 + ph) * 22.0, sin(time * 0.31 + ph) * 3.0, cos(time * 0.22 + ph) * 22.0);
        vec3 c0 = vec3(cameraPosition.x + uFwd.x * box.x * 0.32 - box.x * 0.5, floorY + (kind < 0.5 ? 0.05 : kind < 1.5 ? 1.4 : kind < 2.5 ? 15.0 : 0.1), cameraPosition.z + uFwd.z * box.z * 0.32 - box.z * 0.5);
        p = c0 + mod(p - c0, box);
        vec3 rel = (p - c0) / box; float fade = smoothstep(0.0, 0.14, rel.x) * (1.0 - smoothstep(0.86, 1.0, rel.x)) * smoothstep(0.0, 0.14, rel.z) * (1.0 - smoothstep(0.86, 1.0, rel.z)); if (kind < 1.5 || kind > 2.5) fade *= smoothstep(0.0, 0.05, rel.y) * (1.0 - smoothstep(0.8, 1.0, rel.y));
        if (kind < 1.5 || kind > 2.5) fade *= 1.0 - uCalm * ${A === W.rain ? '1.0' : 'step(0.33, fract(aB.x * 7.31))'};
        vK = aK; vC = aC; vQ = position.xy * 2.0; vec4 mvPosition = viewMatrix * vec4(p, 1.0); float z = -mvPosition.z;
        if (z < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        if (kind < 0.5) {
          // a streak: from where it is to where it was 1/45 s ago, seen from the moving lens; never thinner than a pixel or so
          vec3 rv = (viewMatrix * vec4(WIND - uVel, 0.0)).xyz * 0.022; vec3 a = mvPosition.xyz, b = a - rv; if (b.z > -0.9) b = mix(a, b, clamp((a.z + 0.9) / min(a.z - b.z, -1e-4), 0.0, 1.0));
          vec2 sa = a.xy / -a.z, sb = b.xy / -b.z, dr = sb - sa; float L = length(dr); dr = L > 1e-5 ? dr / L : vec2(0.0, 1.0); float t = position.y + 0.5, wz = aK.y, need = uPx * 1.3 * z, wd = max(wz, need);
          vec3 q = mix(a, b, t); q.xy += dr * (t - 0.5) * wd * 2.0 + vec2(-dr.y, dr.x) * position.x * wd * 2.0; mvPosition.xyz = q;
          fade *= min(1.0, wz / need) * smoothstep(1.6, 4.5, z) / (1.0 + ${A.wind[1] < -5 ? '0.1' : '0.45'} * L * z / wd); 
          ${A.specks[5] === 1 ? 'fade *= 0.25 + 0.75 * pow(0.5 + 0.5 * sin(time * (0.8 + aB.w) + ph * 3.0), 3.0);' : A.specks[5] === 2 ? 'fade *= 0.55 + 0.45 * sin(time * (3.0 + aB.w * 4.0) + ph * 3.0);' : ''}
          vK.z = L * z / wd;
        } else if (kind < 1.5) { // a light: round, stretched a little along its own path when you pass it fast
          vec3 rv = (viewMatrix * vec4(WIND - uVel, 0.0)).xyz * 0.012; vec2 dr = -rv.xy + mvPosition.xy / mvPosition.z * rv.z; float L = min(length(dr), aK.y * 2.0); dr = L > 1e-4 ? normalize(dr) : vec2(0.0, 1.0);
          mvPosition.xy += dr * position.y * (aK.y + L) + vec2(-dr.y, dr.x) * position.x * aK.y; fade *= smoothstep(2.5, 7.0, z) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * (0.5 + aB.w * 0.7) + ph * 3.0), 2.0)) / (1.0 + 0.5 * L / aK.y);
        } else if (kind < 2.5) { float fl = sin(time * (4.2 + aB.w) + ph) * smoothstep(-0.2, 0.4, sin(time * 0.6 + ph)); vK.z = fl; mvPosition.xy += position.xy * aK.y; }
        else { float r = time * (2.0 + aB.w * 4.0) + ph; vec2 q = vec2(position.x, position.y * (0.25 + 0.75 * abs(sin(r * 0.8)))) * aK.y; mvPosition.xy += vec2(q.x * cos(r) - q.y * sin(r), q.x * sin(r) + q.y * cos(r)); fade *= smoothstep(2.0, 5.0, z); }
        vC.a *= fade * uOut; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
fragmentShader: `uniform float time; varying vec2 vQ; varying vec4 vC; varying vec3 vK;${SAFE}
      #include <fog_pars_fragment>
      void main() {
        float a = 0.0, cover = 1.0; vec3 c = vC.rgb;
        if (vK.x < 0.5) { float ex = 1.0 + vK.z * 0.5; a = exp(-vQ.x * vQ.x * 4.0) * (1.0 - smoothstep(1.0 - 1.0 / ex, 1.0, abs(vQ.y))); cover = 0.0; }
        else if (vK.x < 1.5) { float r = dot(vQ, vQ); a = (exp(-r * 6.0) * 0.4 + exp(-r * 70.0) * 0.9) * (1.0 - smoothstep(0.7, 1.0, r)); c = mix(c, vec3(1.0), exp(-r * 70.0) * 0.35); cover = 0.0; }
        else if (vK.x > 1.5 && vK.x < 2.5) { // a gull: two wings bent at the wrist, a body, dark tips
          float x = abs(vQ.x), w = vK.z * (x * 0.75 - x * x * 0.55) + 0.32 * x * (1.0 - x) - 0.06, th = 0.085 * (1.0 - x) + 0.018, e = fwidth(vQ.y) + 0.01; a = 1.0 - smoothstep(th, th + e, abs(vQ.y - w)); a = max(a, 1.0 - smoothstep(0.09, 0.09 + e, length(vQ * vec2(1.0, 1.1) - vec2(0.0, -0.03)))); a *= step(x, 0.97); c *= mix(1.0, 0.25, smoothstep(0.72, 0.85, x)); }
        else if (vK.x > 2.5) { float x = abs(vQ.x), w = 0.5 * (1.0 - x * x), e = fwidth(vQ.y) + 0.02; a = (1.0 - smoothstep(w - e, w + e, abs(vQ.y))) * step(x, 0.98); c *= 0.75 + 0.5 * step(0.0, vQ.y); } // (pointed both ends, a fold down the middle)
        a = ddSafe(a * vC.a); if (a < 0.004) discard;
        #ifdef USE_FOG
        float ff = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); c = mix(c, cover > 0.5 ? fogColor : vec3(0.0), ff);
        #endif
        gl_FragColor = vec4(linearToOutputTexel(vec4(c, 1.0)).rgb * a, a * cover); // (medium draws straight to the screen: the colour is turned, then laid thin)
      }`,
});
const m = new THREE.Mesh(g, mat); m.name = 'air'; m.frustumCulled = false; m.renderOrder = 4;
const last = new THREE.Vector3(), v = new THREE.Vector3(), f = new THREE.Vector3(); let t0 = -1;
const roll = A.weed ? weedOf(ctx, R, hi) : null;
(ctx.pre ||= []).push((r, s, cam) => {
const t = ctx.uTime.value, dt = t - t0; if (dt > 0) { v.subVectors(cam.position, last).divideScalar(dt); if (t0 < 0 || dt > 0.25 || v.lengthSq() > 8100) v.set(0, 0, 0); uCalm.value = still.matches ? 1 : 0; if (still.matches) uVel.value.fromArray(A.wind); else uVel.value.lerp(v, Math.min(1, dt * 9)); last.copy(cam.position); t0 = t; if (roofed) { const nr = ctx.nearRoad(cam.position.x, cam.position.z), k = nr && ctx.track.kind[nr.i] === 2 ? 0 : 1; uOut.value += (k - uOut.value) * Math.min(1, dt * 5); } }
cam.getWorldDirection(f); f.y = 0; uFwd.value.copy(f.normalize()); if (roll && dt > 0 && dt < 0.25) roll(t, dt, cam, v, f);
});
return D.add(ctx, m, 'motion');
}
function weedOf(ctx, R, hi) {
const RAD = 0.56, P = [], T = [], K = [], I = [], V3 = (...a) => new THREE.Vector3(...a), rv = () => { const z = R() * 2 - 1, a = R() * 6.2832, q = Math.sqrt(1 - z * z); return V3(q * Math.cos(a), z, q * Math.sin(a)); };
const twig = (p, d, len, w, n, bend, deep) => {
const b0 = P.length / 3, ax = rv(), step = len / n, q = p.clone(), e = d.clone();
for (let k = 0; k <= n; k++) { const r = Math.min(1, q.length() / RAD), sh = 0.1 + 0.9 * r * r * (0.65 + 0.35 * R()), ww = w * (1 - 0.75 * k / n); for (const sd of [-1, 1]) { P.push(q.x, q.y, q.z); T.push(e.x, e.y, e.z); K.push(sd, ww, sh); }
if (k < n) { const a = b0 + k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); if (deep && k > 0) for (let j = 0; j < (deep > 1 ? 2 : 1); j++) twig(q, e.clone().addScaledVector(rv(), 0.95).normalize(), len * (0.36 + 0.3 * R()), w * 0.62, deep > 1 ? 3 : 2, bend * 1.4, deep - 1); }
e.applyAxisAngle(ax, bend * step / RAD).normalize(); if (q.length() > RAD * 0.86) e.addScaledVector(q, -0.55 / RAD * step / RAD * 3).normalize(); q.addScaledVector(e, step); }
};
for (let k = 0; k < (hi ? 42 : 22); k++) { const d = rv(); twig(d.clone().multiplyScalar(RAD * 0.12), d.addScaledVector(rv(), 0.7).normalize(), RAD * (0.85 + 1.05 * R()), 0.014 + 0.011 * R(), 5, 1.1 + R(), 2); }
{ const S = new THREE.IcosahedronGeometry(RAD * 0.5, 2), a = S.attributes.position, b0 = P.length / 3; for (let k = 0; k < a.count; k++) { const p = V3().fromBufferAttribute(a, k), m = 0.82 + 0.2 * Math.sin(p.x * 17 + 1) * Math.sin(p.y * 15) + 0.16 * Math.sin(p.z * 19 + p.x * 9); P.push(p.x * m, p.y * m, p.z * m); T.push(0, 0, 0); K.push(0, 0, 0); I.push(b0 + k); } S.dispose(); }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
const Q = new THREE.Vector4(0, -1e3, 0, 0), uAx = { value: V3(1, 0, 0) }, sun = ctx.sun.clone().normalize();
const bush = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { uWeed: { value: Q }, uAx, uPx: ctx.uPx, uSun: { value: sun } }), fog: true, side: THREE.DoubleSide,
vertexShader: `attribute vec3 aT; attribute vec3 aK; uniform vec4 uWeed; uniform vec3 uAx; uniform vec3 uSun; uniform float uPx; varying vec3 vC;
      #include <fog_pars_vertex>
      vec3 rot(vec3 p) { float c = cos(uWeed.w), s = sin(uWeed.w); return p * c + cross(uAx, p) * s + uAx * dot(uAx, p) * (1.0 - c); }
      void main() { vec3 q = rot(position), n = normalize(q + vec3(0.0, 1e-4, 0.0)); vec4 mvPosition = viewMatrix * vec4(uWeed.xyz + q, 1.0); vec3 t = (viewMatrix * vec4(rot(aT), 0.0)).xyz, o = cross(t, normalize(mvPosition.xyz)); float ol = length(o);
        if (ol > 1e-3) mvPosition.xyz += o / ol * aK.x * max(aK.y, uPx * 0.75 * -mvPosition.z);
        float up = 0.5 + 0.5 * n.y, lit = pow(max(dot(n, uSun), 0.0), 1.5); vC = mix(vec3(0.024, 0.01, 0.009), vec3(0.42, 0.205, 0.075), aK.z) * (0.2 + 0.72 * up * up) + vec3(0.62, 0.25, 0.08) * lit * aK.z * 0.65;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
fragmentShader: `varying vec3 vC;
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(vC, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }` })); bush.name = 'weed'; bush.frustumCulled = false; bush.visible = false; D.add(ctx, bush, 'motion');
const uD = { value: 0 }, shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uD }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
vertexShader: 'varying vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: 'uniform float uD; varying vec2 vQ; void main() { float r = length(vQ); gl_FragColor = vec4(0.02, 0.008, 0.02, uD * (1.0 - smoothstep(0.12, 1.0, r))); }' })); shade.name = 'weed-shade'; shade.frustumCulled = false; shade.visible = false; shade.renderOrder = 1; D.add(ctx, shade, 'motion');
const tr = ctx.track, wp = [0, 0, 0], n = V3(); let weed = null, due = 5; const gone = (t) => { weed = null; Q.y = -1e3; due = t + 11 + R() * 14; };
const step = (t, dt, cam, v, f) => {
const sp = Math.hypot(v.x, v.z); if (still.matches) { if (weed) gone(t); return; }
if (!weed) { if (t < due || sp < 9) return; const nr = ctx.nearRoad(cam.position.x, cam.position.z), s = nr && nr.i * tr.step + 26 + sp * 2.1, i = nr && Math.floor(tr.wrapS(s) / tr.step) % tr.n; if (!nr || tr.kind[i] > 0) { due = t + 1; return; }
const h = tr.half[i] + 0.3; weed = { s, h, P: 2 * h / Math.max(1, Math.round(h / 2.2)), side: R() < 0.5 ? 1 : -1, x: 0, vx: null }; weed.x = -h - weed.P * 0.74; uAx.value.set(-tr.tx[i], 0, -tr.tz[i]).multiplyScalar(weed.side).normalize(); }
if (!weed.vx) { weed.x += dt * 5.4; const a = Math.abs(weed.x), u = a > weed.h ? (a - weed.h) / weed.P : ((weed.x + weed.h) / weed.P + 0.5) % 1 - 0.5; tr.point(weed.s, weed.x * weed.side, wp); Q.set(wp[0], wp[1] + 0.52 + 1.48 * (1 - 4 * u * u), wp[2], Q.w + dt * 9);
if (weed.x > weed.h + weed.P * 0.74) { gone(t); return; }
if (Math.hypot(cam.position.x + f.x * 6.4 - Q.x, cam.position.z + f.z * 6.4 - Q.z) < 1.9 && Math.abs(cam.position.y - 1.2 - Q.y) < 1.8) { weed.vx = v.x * 1.2; weed.vz = v.z * 1.2; weed.vy = 5 + sp * 0.13; weed.t = 0; uAx.value.set(v.z, 0, -v.x).normalize(); }
} else { weed.t += dt; weed.vy -= 9.8 * dt; Q.x += weed.vx * dt; Q.y += weed.vy * dt; Q.z += weed.vz * dt; Q.w += dt * 16; const nr = ctx.nearRoad(Q.x, Q.z); if (nr && nr.d < tr.half[nr.i] && weed.vy < 0) { const y = tr.heightAt(nr.i, 0) + 0.52; if (Q.y < y) { Q.y = y; weed.vy *= -0.5; weed.vx *= 0.8; weed.vz *= 0.8; } } if (weed.t > 4) gone(t); }
};
return (t, dt, cam, v, f) => {
step(t, dt, cam, v, f); bush.visible = !!weed; const nr = weed && ctx.nearRoad(Q.x, Q.z); shade.visible = !!nr && nr.d < tr.half[nr.i] - 0.1; if (!shade.visible) return;
const i = nr.i, y = tr.heightAt(i, 0), up = Math.max(0, Q.y - y - 0.5), z = 1.5 + up * 0.45; n.set(-tr.tx[i] * tr.grade[i], 1, -tr.tz[i] * tr.grade[i]).normalize(); shade.position.set(Q.x, y + 0.045, Q.z); shade.quaternion.setFromUnitVectors(shade.up, n); shade.scale.set(z, 1, z); uD.value = 0.94 / (1 + up * 0.55);
};
}

