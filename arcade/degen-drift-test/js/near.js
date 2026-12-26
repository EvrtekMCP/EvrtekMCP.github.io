
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { QSTATE } from './quality.js?v=1.4.2-smooth1';
import { NEAR } from './post.js?v=1.4.2-smooth1';
import { PAL, sunDir } from './look.js?v=1.4.2-smooth1';
import { TUNING } from './config.js?v=1.4.2-smooth1';
import { Smoke } from './fx.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const REV = sweep('reverse');
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export const V3 = () => new THREE.Vector3(), PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const QUAD = [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0];
export const U = { tDepth: { value: null }, uP: { value: new THREE.Vector4(0.15, 3600, 1, 1) }, uPx: { value: new THREE.Vector2(1, 1) } };
export const GAP = `#ifdef AIR
uniform sampler2D tDepth; uniform vec4 uP; uniform vec2 uPx;
float gap(float vz) { return uP.x * uP.y / (uP.y - textureLod(tDepth, gl_FragCoord.xy * uPx, 0.0).x * (uP.y - uP.x)) - vz; }
#else
float gap(float vz) { return 1e3; }
#endif
`;
const SHAPES = `varying vec2 vUv;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.5 + vn(p * 2.1 + 3.7) * 0.27 + vn(p * 4.3 + 9.1) * 0.15 + vn(p * 8.9 + 1.3) * 0.08; }
float hill(vec2 p, float s) {
  p += (vec2(fb(p * 2.2 + s * 7.0), fb(p * 2.2 + s * 7.0 + 31.0)) - 0.5) * 0.2;
  float h = 0.0;
  for (int i = 0; i < 26; i++) {
    float f = float(i), a = f * 2.39996 + h1(vec2(f, s)) * 1.3, r = 0.6 * sqrt((f + 0.4) / 26.0), R = mix(0.36, 0.17, f / 26.0) * (0.8 + 0.5 * h1(vec2(s, f + 9.0)));
    vec2 d = (p - vec2(cos(a), sin(a)) * r) / R; float q = 1.0 - dot(d, d);
    if (q > 0.0) { float t = R * sqrt(q) * 1.1 + (0.7 - r) * 0.55, k = clamp(0.5 + (t - h) / 0.11, 0.0, 1.0); h = mix(h, t, k) + 0.027 * k * (1.0 - k); }
  }
  return h + (fb(p * 4.0 + s) - 0.5) * 0.05 * smoothstep(0.0, 0.2, h);
}
void main() {
  vec2 g = vUv * 2.0, c = floor(g), p = (fract(g) - 0.5) * 2.1; float s = c.x + c.y * 2.0 + 1.0, e = 0.012;
  float h = hill(p, s), hx = hill(p + vec2(e, 0.0), s), hy = hill(p + vec2(0.0, e), s), r = length(p);
  vec3 n = normalize(vec3(h - hx, h - hy, e * 1.5));
  float wide = (hill(p + vec2(0.09, 0.0), s) + hill(p - vec2(0.09, 0.0), s) + hill(p + vec2(0.0, 0.09), s) + hill(p - vec2(0.0, 0.09), s)) * 0.25;
  float thick = smoothstep(0.04, 0.78, h + (fb(p * 3.4 + s * 5.0) - 0.45) * 0.3) * (1.0 - smoothstep(0.6, 0.97, r));
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, thick, clamp(0.5 + (h - wide) * 7.0, 0.0, 1.0));
}`;
function shapes(renderer) {
const rt = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SHAPES, depthTest: false, depthWrite: false })); q.frustumCulled = false;
const was = renderer.getRenderTarget(), s = new THREE.Scene(); s.add(q);
renderer.setRenderTarget(rt); renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(was);
q.geometry.dispose(); q.material.dispose();
return rt.texture;
}
const STRIDE = 24;
class Puffs {
constructor(near, cap) {
this.N = near; this.cap = cap; this.n = 0; this.last = 0; this.maxDensity = 1; this.dens = 1; this.near = 0; this.hold = 0; const st = () => ({ k: 0, n: 0, w: 2, p: [0, 0, 0] }); this.mine = st(); this.his = st();
this.old = new Smoke(180);
this.P = new Float32Array(cap * 32); this.ord = new Uint16Array(cap); this.key = new Float32Array(cap);
const g = this.geo = new THREE.InstancedBufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * STRIDE), STRIDE).setUsage(THREE.DynamicDrawUsage);
['iA', 'iB', 'iC', 'iD', 'iE', 'iF'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
g.instanceCount = 0;
this.u = { tint: { value: new THREE.Color('#e8e4ee') }, uHue: { value: 0.52 }, tPuff: { value: null }, uSun: { value: V3() }, uSunC: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uTail: near.uTail, uTailC: near.uTailC, uUnder: near.uUnder, uUnderC: near.uUnderC, uQ: near.uQ, uQC: near.uQC, uCar: { value: new THREE.Vector4(0, 0, 1, 0) }, uCarR: { value: new THREE.Vector2(1, 1) } };
const mk = (air) => new THREE.ShaderMaterial(Object.assign({
defines: air ? { AIR: 1 } : {}, fog: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), this.u, air ? U : {}),
vertexShader: `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD; attribute vec4 iE; attribute vec4 iF;
        uniform vec3 uTail; uniform vec3 uTailC; uniform vec3 uUnder; uniform vec3 uUnderC; uniform vec4 uQ[2]; uniform vec3 uQC[2];
        varying vec2 vQ; varying vec4 vC; varying vec3 vK; varying vec3 vKC; varying vec3 vG; varying vec3 vR; varying vec3 vRC; varying vec4 vS; varying vec3 vF; varying float vZ;
        #include <fog_pars_vertex>
        void main() {
          vec4 mvPosition = viewMatrix * vec4(iA.xyz, 1.0); vec3 mid = mvPosition.xyz; float size = iA.w;
          // a young puff is drawn out along the way it flies
          vec2 v = (viewMatrix * vec4(iB.xyz, 0.0)).xy; float sp = length(v), st = min(0.9, sp * 0.07) * iE.z; vec2 e1 = sp > 0.01 ? v / sp : vec2(1.0, 0.0), e2 = vec2(-e1.y, e1.x), c = position.xy * 2.0;
          vec2 o = e1 * c.x * (1.0 + st) + e2 * c.y * (1.0 - st * 0.25);
          mvPosition.xy += o * size * 0.5;
          float ca = cos(iB.w), sa = sin(iB.w); vec2 q = e1 * c.x + e2 * c.y; vQ = vec2(q.x * ca + q.y * sa, -q.x * sa + q.y * ca); vS = vec4(ca, sa, iE.x, iE.y);
          gl_Position = projectionMatrix * mvPosition;
          vC = iC; vG = iD.rgb; vK = normalize((viewMatrix * vec4(iF.xyz, 0.0)).xyz); vKC = iD.a * unpackRGB(iF.w);
          vec3 d = uTail - mid; float dl = length(d); vR = d / max(dl, 0.01); vRC = uTailC / (1.0 + dl * dl * 0.35) * (1.0 - smoothstep(5.0, 11.0, dl));
          d = uUnder - mid; vG += uUnderC / (1.0 + dot(d, d) * 0.5);
          for (int k = 0; k < 2; k++) { d = uQ[k].xyz - mid; dl = length(d); vRC += uQC[k] * 0.7 / (1.0 + dl * dl * 0.5) * (1.0 - smoothstep(uQ[k].w * 0.4, uQ[k].w, dl)); }
          vF = vec3((iE.w), size, (cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz) - iE.w) / (0.22 + 0.3 * size)); vZ = -mid.z;
          #include <fog_vertex>
        }`.replace('void main', 'vec3 unpackRGB(float f) { return vec3(mod(f, 64.0), mod(floor(f / 64.0), 64.0), floor(f / 4096.0)) / 63.0; }\n        void main'),
fragmentShader: `uniform sampler2D tPuff; uniform vec3 tint; uniform float uHue; uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uShade; uniform vec4 uCar; uniform vec2 uCarR;
        varying vec2 vQ; varying vec4 vC; varying vec3 vK; varying vec3 vKC; varying vec3 vG; varying vec3 vR; varying vec3 vRC; varying vec4 vS; varying vec3 vF; varying float vZ;
        ${GAP}
        #include <fog_pars_fragment>
        void main() {
          float r = length(vQ); if (r > 1.0) discard;
          float tw = (1.0 - r) * vS.w * 0.8, tc = cos(tw), ts = sin(tw); vec2 q = vec2(vQ.x * tc - vQ.y * ts, vQ.x * ts + vQ.y * tc); // the heart turns further than the rim: a slow swirl
          vec2 cell = vec2(mod(vS.z, 2.0), mod(floor(vS.z * 0.5), 2.0)); // (4 and up: dust, which takes no smoke colour)
          vec4 t = texture2D(tPuff, (cell + q * 0.476 + 0.5) * 0.5);
          float ero = 0.05 + vS.w * 0.55, a = smoothstep(ero, ero + 0.3 + 0.25 * vS.w, t.b) * vC.a; // it wears away from its thin parts
#ifdef AIR
          a *= smoothstep(0.0, 0.25 + vF.y * 0.28, gap(vZ) + 0.12);
#else
          a *= smoothstep(0.0, 0.6, vF.z);
#endif
          // the car stays in sight: a hole in what hangs between it and the lens
          a *= 1.0 - 0.92 * (1.0 - smoothstep(0.4, 1.1, length((gl_FragCoord.xy * uCarR - uCar.xy) / vec2(uCar.z * 1.3 * uCarR.x / uCarR.y, uCar.z * 0.95)))) * smoothstep(-0.6, 1.4, uCar.w - vZ);
          if (a < 0.004) discard;
          vec2 m = t.rg * 2.0 - 1.0; m = vec2(m.x * tc + m.y * ts, -m.x * ts + m.y * tc); m = vec2(m.x * vS.x - m.y * vS.y, m.x * vS.y + m.y * vS.x) * 0.92;
          vec3 n = vec3(m, sqrt(max(0.05, 1.0 - dot(m, m)))); float occ = t.a * t.a * 0.9 + 0.1, thin = 1.0 - t.b;
          float H = smoothstep(0.1, 2.3, vF.z * (0.22 + 0.3 * vF.y)), lit = clamp(0.1 + 0.62 * occ + 0.3 * n.y + 0.22 * (H - 0.4), 0.0, 1.0); // a heap: its creases and its foot in shade, its tops in the light
          vec3 c = mix(vC.rgb * 0.34 + uShade * 0.16, vC.rgb * 1.3 + uShade * 0.14, lit);
          float kd = dot(n, vK); c += vKC * (pow(max(kd * 0.6 + 0.4, 0.0), 1.5) * (0.3 + 1.0 * occ) * (0.7 + 0.5 * H));
          float sd = max(dot(n, uSun) * 0.6 + 0.4, 0.0); c += uSunC * (sd * 0.35 + thin * 1.1 * pow(max(-uSun.z, 0.0), 3.0)) * (0.4 + 0.6 * occ);
          c += vRC * (pow(max(dot(n, vR) * 0.6 + 0.4, 0.0), 1.4) * (0.4 + 0.9 * occ) + thin * 0.2) * 1.5;
          c += vG * (0.6 - 0.4 * n.y) * (0.45 + 0.75 * occ) * (1.25 - 0.7 * H);
          if (vS.z < 3.5) c = mix(vec3(dot(c, vec3(0.4, 0.4, 0.2))), c, uHue) * tint; /* (it takes how bright its place is and a share of its hue: ice blue stays ice blue under a red sky) */ float l = max(c.r, max(c.g, c.b)); c *= 1.0 / (1.0 + max(l - 0.5, 0.0) * 1.1); // the light it holds is capped: it glows, it never goes paper white
          c *= 0.52 + 0.66 * lit; // (after the cap, so a bright place keeps its billows)
          gl_FragColor = vec4(c, a);
          #include <fog_fragment>
#ifdef AIR
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
#else
          #include <colorspace_fragment>
#endif
        }`,
}, air ? PREMUL : { transparent: true, depthWrite: false }));
this.air = near.mesh(g, mk(true), 4); this.scene = near.mesh(g, mk(false), 4);
this.mesh = new THREE.Group(); this.mesh.add(this.scene, this.old.mesh); this.mat = this.scene.material;
}
get low() { return QSTATE.tier === 0; }
get uTime() { return this.old.uTime; }
setTint(hex) { this.u.tint.value.set(hex || '#e8e4ee'); this.u.uHue.value = hex && hex !== '#e8e4ee' ? 0.16 : 0.52; this.old.setTint(hex || '#e8e4ee'); }
emit(x, y, z, vx, vy, vz, light, life, time, dust = null) {
if (this.low) return this.old.emit(x, y, z, vx, vy, vz, light, life, time);
const N = this.N, car = N.g.car, P = this.P, hi = QSTATE.tier >= 2, i = (this.n < this.cap ? this.n++ : this.oldest()) * 32, r = N.rnd, k = this.hold, own = !dust && !N.g.inRoom && (x - car.x) ** 2 + (z - car.z) ** 2 < 9, dark = light[0] + light[1] + light[2] < 0.8 && !dust;
if (own) {
const f = 1 + 3 * clamp(car.slipR - 0.3, 0, 1.2) * r(); vx += car.vx * 0.3 - Math.sin(car.psi) * f; vz += car.vz * 0.3 - Math.cos(car.psi) * f; vy *= 0.7;
}
P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = vx; P[i + 4] = vy; P[i + 5] = vz;
P[i + 6] = 0; P[i + 7] = life * (dust ? 1 : hi ? 1.1 + 0.6 * k + 0.4 * r() : 0.85);
P[i + 8] = r() * 6.28; P[i + 9] = (r() - 0.5) * 0.7; P[i + 10] = Math.floor(r() * 4); P[i + 11] = (0.85 + 0.35 * r()) * (dust ? 0.62 : hi ? 1 + 0.18 * k : 1);
P[i + 12] = dust ? 0.6 : dark ? 0.5 : hi ? 0.86 + 0.1 * k : 0.92; P[i + 25] = dust ? 1 : 0; this.at = i; P[i + 13] = y - 0.25;
const L = N.g.light, lum = (L[0] + L[1] + L[2]) / 3, top = 0.23 + 0.45 * lum / (lum + 0.4), m = Math.max(lum + (Math.max(L[0], L[1], L[2]) - lum) * 1.3, 1e-3), q = dark ? 0.35 : 1;
for (let c = 0; c < 3; c++) P[i + 14 + c] = Math.max(0, lum + (L[c] - lum) * 1.3) / m * top * q * (dust ? dust[c] : 1);
const K = N.lampAt(x, y, z); P[i + 17] = K.k * q; P[i + 18] = K.x; P[i + 19] = K.y; P[i + 20] = K.z; P[i + 21] = K.rgb;
const Z = dust || dark ? null : N.zoneAt(); P[i + 22] = Z ? Z.r * 0.8 : 0; P[i + 23] = Z ? Z.g * 0.8 : 0; P[i + 24] = Z ? Z.b * 0.8 : 0;
}
pour(car, o, dt) {
const g = this.N.g, F = TUNING.fx, k = clamp((Math.abs(Math.sin(car.beta)) - 0.16) / 0.26, 0, 1) * clamp((car.speed - 5) / 6, 0, 1), hi = QSTATE.tier >= 2, set = { full: 1, less: 0.55, min: 0.3 }[g.settings.smoke || 'full'];
o.k += (k - o.k) * Math.min(1, dt * 9); if (this.low || o.k < 0.03) return;
const want = o.k * set * (hi ? 44 + 26 * (o === this.mine ? this.hold : 0) : 22), r = this.N.rnd, own = car.slipR > F.smokeSlip ? F.smokeRate * (car.T.car.smokeMul || 1) * set * (car.slipR - F.smokeSlip) : 0;
o.n = Math.min(4, o.n + Math.max(0, want - own) * dt * 2);
for (; o.n >= 1; o.n--) { car.wheelPos((o.w = 5 - o.w), o.p); const b = 0.5 * r(), q = dt * r(); this.emit(o.p[0] - car.vx * q - Math.sin(car.psi) * b, o.p[1] + 0.22, o.p[2] - car.vz * q - Math.cos(car.psi) * b, car.vx * 0.22 + (r() - 0.5) * 2.2, 0.5 + r(), car.vz * 0.22 + (r() - 0.5) * 2.2, [1, 1, 1], 1.7 + r() * 1.1, g.time); }
}
oldest() { let b = 0, m = -1; for (let i = 0; i < this.n; i++) { const a = this.P[i * 32 + 6] / this.P[i * 32 + 7]; if (a > m) { m = a; b = i; } } return b; }
crowd(cam, time) {
if (this.low) { this.old.maxDensity = this.maxDensity; return this.old.crowd(cam, time); }
let near = 0; const P = this.P; for (let i = 0; i < this.n; i++) { const j = i * 32, dx = P[j] - cam.x, dy = P[j + 1] - cam.y, dz = P[j + 2] - cam.z; if (dx * dx + dy * dy + dz * dz < 49) near++; }
this.near = near; const hi = QSTATE.tier >= 2, d = Math.max(0.45, Math.min(1, 1 - (near - (hi ? 60 : 34)) / 120)) * this.maxDensity; this.dens += (d - this.dens) * 0.1;
return Math.max(0.2, Math.min(1, (hi ? 60 : 24) / Math.max(hi ? 60 : 24, near)));
}
flush(time) {
this.old.flush(time); const dt = this.N.g.state === 'paused' ? 0 : clamp(time - this.last, 0, 0.1); this.last = time;
this.dusty = 0; const P = this.P, N = this.N, W = N.wind, cam = N.g.camera, me = cam.matrixWorldInverse.elements, drag = Math.exp(-1.7 * dt);
for (let i = 0; i < this.n; i++) {
const j = i * 32; P[j + 6] += dt;
if (P[j + 6] >= P[j + 7]) { this.n--; if (i < this.n) { P.copyWithin(j, this.n * 32, this.n * 32 + 32); i--; } continue; }
this.dusty += P[j + 25]; const a = P[j + 6] / P[j + 7], s = P[j + 8] * 3;
P[j + 3] = P[j + 3] * drag + (W.x + Math.sin(P[j + 2] * 0.7 + time * 0.9 + s) * 0.5) * (1 - drag); P[j + 5] = P[j + 5] * drag + (W.z + Math.cos(P[j] * 0.7 + time * 0.8 + s) * 0.5) * (1 - drag); P[j + 4] = P[j + 4] * drag + (P[j + 25] ? 0.12 : 0.75 + 0.3 * Math.sin(s)) * (1 - drag);
P[j] += P[j + 3] * dt; P[j + 1] += P[j + 4] * dt; P[j + 2] += P[j + 5] * dt; P[j + 8] += P[j + 9] * dt * (1.3 - a);
}
const n = this.n, B = this.buf.array, ord = this.ord.subarray(0, n), key = this.key, hi = QSTATE.tier >= 2;
for (let i = 0; i < n; i++) { const j = i * 32; ord[i] = i; key[i] = me[2] * P[j] + me[6] * P[j + 1] + me[10] * P[j + 2] + me[14]; }
ord.sort((a, b) => key[a] - key[b]);
for (let o = 0; o < n; o++) {
const j = ord[o] * 32, k = o * STRIDE, a = P[j + 6] / P[j + 7], z = Math.max(-key[ord[o]], 0.05), t = P[j + 6], size = (0.55 + 1.9 * (1 - Math.exp(-6 * t)) + (hi ? 1.15 : 0.95) * t) * P[j + 11];
const near = clamp(hi ? (z - 1.2) / 3.3 : (z - 2) / 2.6, 0, 1), cover = size / (z * 0.6), back = z - N.carZ;
const al = P[j + 12] * Math.min(1, a / 0.05) * Math.pow(1 - a, 0.8) * near * near * (3 - 2 * near) * Math.min(1, (hi ? 0.75 : 0.6) / Math.max(cover, hi ? 0.75 : 0.6)) * (1 - 0.5 * clamp((back - 2) / 9, 0, 1)) * this.dens;
B[k] = P[j]; B[k + 1] = P[j + 1]; B[k + 2] = P[j + 2]; B[k + 3] = !hi && al < 0.03 ? 0 : size; B[k + 4] = P[j + 3]; B[k + 5] = P[j + 4]; B[k + 6] = P[j + 5]; B[k + 7] = P[j + 8];
B[k + 8] = P[j + 14]; B[k + 9] = P[j + 15]; B[k + 10] = P[j + 16]; B[k + 11] = al; const g = Math.exp(-a * 2.6); B[k + 12] = P[j + 22] * g; B[k + 13] = P[j + 23] * g; B[k + 14] = P[j + 24] * g; B[k + 15] = P[j + 17];
B[k + 16] = P[j + 10] + P[j + 25] * 4; B[k + 17] = P[j + 25] ? 0.42 + 0.58 * a : a; B[k + 18] = Math.exp(-a * (P[j + 25] ? 1.5 : 5)); B[k + 19] = P[j + 13]; B[k + 20] = P[j + 18]; B[k + 21] = P[j + 19]; B[k + 22] = P[j + 20]; B[k + 23] = P[j + 21];
}
this.geo.instanceCount = n; this.buf.clearUpdateRanges(); if (n) { this.buf.addUpdateRange(0, n * STRIDE); this.buf.needsUpdate = true; }
}
}
class Streaks {
constructor(near, cap) {
this.near = near; this.cap = cap; this.n = 0; this.sparks = [];
const g = this.geo = new THREE.InstancedBufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 12), 12).setUsage(THREE.DynamicDrawUsage);
['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = 0;
const mk = (air) => new THREE.ShaderMaterial(Object.assign({
defines: air ? { AIR: 1 } : {}, uniforms: Object.assign({ uPix: near.uPix, time: near.uTime }, air ? U : {}),
vertexShader: `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; uniform float uPix; varying vec2 vQ; varying vec4 vC; varying float vZ; varying float vSeed;
        void main() {
          vec3 a = (viewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (viewMatrix * vec4(iB.xyz, 1.0)).xyz, d = b - a, m = mix(a, b, position.x + 0.5);
          float w = max(iA.w, uPix * 1.6 * -m.z); vec3 s = normalize(cross(d + vec3(0.0, 1e-4, 0.0), m)), f = normalize(vec3(d.xy, 0.0) + vec3(1e-5, 0.0, 0.0));
          if (iB.w > 0.5 && iB.w < 1.5) { f = vec3(1.0, 0.0, 0.0); s = vec3(0.0, 1.0, 0.0); }
          vec3 p = m + s * position.y * w + f * position.x * w * (iB.w < 1.5 ? 1.0 : 0.3);
          vQ = position.xy * 2.0; vC = vec4(iC.rgb * min(1.0, iA.w / w), iB.w); vZ = -m.z; vSeed = iC.w; gl_Position = projectionMatrix * vec4(p, 1.0);
        }`,
fragmentShader: `uniform float time; varying vec2 vQ; varying vec4 vC; varying float vZ; varying float vSeed;
        ${GAP}
        void main() {
          vec3 c; float k = vC.w;
          if (k < 0.5) c = vC.rgb * exp(-vQ.y * vQ.y * 5.0) * (1.0 - vQ.x * vQ.x) * (0.55 + 0.45 * vQ.x);
          else if (k < 1.5) { float r = length(vQ), an = atan(vQ.y, vQ.x) + vSeed; c = vC.rgb * (exp(-r * r * 9.0) + 0.35 * exp(-r * r * 3.0) + 0.5 * pow(max(0.0, cos(an * 2.0) * cos(an * 3.0 + 1.0)), 6.0) * exp(-r * 4.0)) * (1.0 - smoothstep(0.6, 1.0, r)); }
          else { float v = vQ.x * 0.5 + 0.5, wob = sin(v * 9.0 - time * 34.0 + vSeed) * 0.16 * v + sin(v * 17.0 - time * 51.0 + vSeed * 2.0) * 0.08 * v, w = smoothstep(-0.05, 0.22, v) * pow(max(1.0 - v, 0.0), 0.65), d = abs(vQ.y + wob) / max(w, 0.02);
            float body = 1.0 - smoothstep(0.15, 1.0, d); vec3 hot = k < 2.5 ? mix(mix(vec3(0.35, 0.6, 2.2), vec3(1.0, 0.35, 1.0), smoothstep(0.12, 0.34, v)), vec3(2.4, 0.95, 0.2), smoothstep(0.28, 0.6, v)) : mix(vec3(0.7, 1.2, 2.6), vec3(0.45, 0.25, 1.7), smoothstep(0.2, 0.9, v));
            c = vC.rgb * (hot * body + vec3(0.9) * (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - smoothstep(0.25, 0.7, v))); }
          c *= k > 0.5 && k < 1.5 ? smoothstep(-1.3, 0.8, gap(vZ)) : smoothstep(-0.05, 0.12, gap(vZ)); gl_FragColor = vec4(c, 0.0); // (a flash is a ball of light, not a card: the wall it burst on cuts it softly)
        }`,
}, PREMUL));
this.air = near.mesh(g, mk(true), 6); this.scene = near.mesh(g, mk(false), 6);
}
add(a, b, w, kind, r, g, bl, seed = 0) { if (this.n >= this.cap) return; this.buf.array.set([a[0], a[1], a[2], w, b[0], b[1], b[2], kind, r, g, bl, seed], this.n++ * 12); }
spark(p, v, life, o) { if (this.sparks.length < 170) this.sparks.push(Object.assign({ p: [...p], v, t: 0, life, g: 9.8, w: 0.035, l: 0.036 }, o)); }
update(dt) {
const S = this.sparks, car = this.near.g.car;
for (let i = S.length - 1; i >= 0; i--) {
const s = S[i], v = s.v; s.t += dt; if (s.t >= s.life) { S[i] = S[S.length - 1]; S.pop(); continue; }
v[1] -= s.g * dt; const y0 = Math.min(s.y0 ??= car.y, s.p[1]); for (let k = 0; k < 3; k++) s.p[k] += v[k] * dt;
if (s.p[1] < y0 + 0.03 && v[1] < 0) { s.p[1] = y0 + 0.03; v[1] *= -0.42; v[0] *= 0.72; v[2] *= 0.72; }
const q = 1 - s.t / s.life, k = Math.min(1, q * 2.2), l = s.l, c = s.c, a = [s.p[0] - v[0] * l, s.p[1] - v[1] * l, s.p[2] - v[2] * l]; if (c) this.add(a, s.p, s.w, 0, c[0] * k, c[1] * k, c[2] * k); else this.add(a, s.p, s.w, 0, (1.9 + 1.4 * q) * k, (0.4 + 1.9 * q * q) * k, (0.05 + 1.3 * q * q * q) * k);
}
}
send() { this.geo.instanceCount = this.n; this.buf.clearUpdateRanges(); if (this.n) { this.buf.addUpdateRange(0, this.n * 12); this.buf.needsUpdate = true; } this.n = 0; }
}
const poolMat = (uC, uE, uW) => new THREE.ShaderMaterial({
uniforms: { uC, uE, uW }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
vertexShader: 'varying vec2 vP; void main() { vP = vec2((uv.x - 0.5) * 11.0, 1.2 + (1.0 - uv.y) * 23.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: `uniform vec3 uC; uniform vec4 uE; uniform float uW; varying vec2 vP;
    float one(float x) { float f = vP.y, a = x / f, y = -0.65 / f; return exp(-a * a * 2.6) * 0.6 * smoothstep(-1.1, -0.16, y) + exp(-a * a * 13.0) * exp(-pow((y + 0.05) / 0.045, 2.0)) * 1.1; }
    void main() { float k = (one(vP.x - 0.6) + one(vP.x + 0.6)) / (1.0 + vP.y * vP.y * 0.012) * (1.0 - smoothstep(16.0, 24.0, vP.y)) * (1.0 - smoothstep(3.6, 5.5, abs(vP.x))); k *= 1.0 - smoothstep(uW - 0.4, uW + 0.5, abs(uE.x + vP.y * uE.y + vP.x * uE.z - 0.5 * uE.w * vP.y * vP.y)); gl_FragColor = vec4(uC * k, 1.0); }`,
});
const DUST = {
harbour: { c: [0.95, 0.82, 0.76], a: 0.3 }, canyon: { c: [1.75, 1.0, 0.42], a: 0.62, fly: { n: 1.4, up: 3, c: [0.8, 0.42, 0.16], g: 9.8, w: 0.018, l: 0.02, t: 0.5 } }, mountain: { c: [1.0, 0.7, 0.44], a: 0.6, fly: { n: 0.5, up: 3.2 } },
neon: { c: [1.3, 1.5, 1.75], a: 0.26, fly: { n: 2, up: 3, c: [0.5, 0.65, 0.85], g: 9.8, w: 0.02, l: 0.016, t: 0.45 } }, summit: { c: [1.7, 1.7, 1.75], a: 0.75, fly: { n: 0.9, up: 2.4, c: [1.3, 1.5, 1.8], g: 1.6, w: 0.04, t: 0.8 } },
caldera: { c: [1.35, 1.15, 1.1], a: 0.65, fly: { n: 0.35, up: 3, c: [2.8, 0.8, 0.12], g: 0.6, w: 0.045, t: 1 } }, starway: { c: [1.0, 0.78, 1.5], a: 0.5, fly: { n: 0.7, up: 2, c: [1.1, 0.8, 2.2], g: 0.8, w: 0.045, t: 0.8 } },
};
export async function make(g) { const n = new Near(g); if (QSTATE.tier >= 2) await n.high(); return n; }
class Near {
constructor(g) {
this.g = g; this.on = { smoke: sweep('smoke'), roadlight: sweep('roadlight'), trails: sweep('trails'), impact: sweep('impact'), flames: sweep('flames'), dust: sweep('dust') };
let s = 7; this.dice = () => { s = 7; }; this.rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const v2 = () => ({ value: V3() }), C = () => ({ value: new THREE.Color(0, 0, 0) });
this.uTail = v2(); this.uTailC = C(); this.uUnder = v2(); this.uUnderC = C(); this.uQ = { value: [new THREE.Vector4(), new THREE.Vector4()] }; this.uQC = { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] }; this.uPix = { value: 0.001 }; this.uTime = { value: 0 };
this.root = new THREE.Group(); this.root.name = 'near'; this.airScene = new THREE.Scene(); this.airScene.fog = g.scene.fog; this.airScene.matrixWorldAutoUpdate = false;
g.scene.add(this.root);
this.wind = V3(); this.tails = [[0, 0, 0], [0, 0, 0]]; this.heads = [V3(), V3()]; this.lampsNear = []; this.lampX = 1e9; this.lampZ = 0; this.carZ = 6; this.live = false; this.k = 0.5;
this.q = [{ p: V3(), c: new THREE.Color(), k: 0, r: 8 }, { p: V3(), c: new THREE.Color(), k: 0, r: 7 }];
if (this.on.smoke || this.on.dust) { const S = this.puffs = new Puffs(this, this.on.smoke ? 760 : 160); S.u.tPuff.value = shapes(g.renderer); g.renderer.domElement.addEventListener('webglcontextrestored', () => { S.u.tPuff.value = shapes(g.renderer); }); this.airScene.add(S.air); if (this.on.smoke) this.smoke = S; else this.root.add(S.mesh); }
if (this.on.impact || this.on.flames || this.on.dust) { this.streaks = new Streaks(this, 190); this.airScene.add(this.streaks.air); this.root.add(this.streaks.scene); }
if (this.on.impact || this.on.dust) this.hits();
if (this.on.impact) { this.sparks = { mesh: new THREE.Object3D(), uScale: { value: 1 }, flush() {}, burst: (p, nx, nz, speed) => this.burst(p, nx, nz, speed) }; }
if (this.on.roadlight) { this.poolC = C(); this.poolE = { value: new THREE.Vector4(0, 0, 1, 0) }; this.poolW = { value: 1e3 }; this.pool = poolMat(this.poolC, this.poolE, this.poolW); this.pool.customProgramCacheKey = () => 'dd-near'; }
this.pops = []; this.popWait = 0; this.wasThr = 0; this.nosT = 0; this.heat = 0; this.punch = 0; this.punchX = 0; this.punchZ = 0;
this._c = V3(); this._v = V3(); this._t = V3(); this._m = new THREE.Matrix4();
NEAR.on = true; NEAR.fn = (post, scene, camera, stage) => this.pass(post, scene, camera, stage);
}
high() { return (this.asked ||= import('./nearhi.js?v=1.4.2-smooth1').then((m) => { this.hi = new m.Hi(this); this.warm = false; }).catch(() => null)); }
wipe() {
this.dice(); const S = this.puffs; if (S) { S.n = S.last = S.hold = S.dusty = 0; for (const o of [S.mine, S.his]) o.k = o.n = 0; } if (this.B) this.B.length = 0; this.dustN = [0, 0, 0, 0]; this.scr = 0; if (this.streaks) { this.streaks.n = 0; this.streaks.sparks.length = 0; }
if (this.hi && this.hi.trails) { this.hi.trails.H = [[], []]; this.hi.trails.k = 0; } for (const q of this.q) q.k = 0;
this.pops.length = 0; this.popWait = this.nosT = this.heat = this.punch = this.punchX = this.punchZ = 0;
}
mesh(g, m, order) { if (!m.fog) m.customProgramCacheKey = () => 'dd-near'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; return o; }
lampAt(x, y, z) {
const g = this.g, o = (this._k ||= { x: 0, y: 1, z: 0, k: 0, rgb: 0 }); o.k = 0;
if (g.inRoom) return Object.assign(o, { x: 0.3, y: 0.9, z: 0.3, k: 0.35, rgb: 258111 });
if ((x - this.lampX) ** 2 + (z - this.lampZ) ** 2 > 100) { this.lampX = x; this.lampZ = z; this.lampsNear = (g.world.lamps || []).filter((L) => (L.x - x) ** 2 + (L.z - z) ** 2 < (L.range + 12) ** 2); }
for (const L of this.lampsNear) {
const dx = L.x - x, dy = L.y - y, dz = L.z - z, d = Math.hypot(dx, dy, dz), f = 1 - d / (L.range * 1.15); if (f <= 0) continue;
const m = Math.max(L.r, L.g, L.b, 1e-3), k = f * f * Math.min(1.3, L.i * m) * 0.75; if (k <= o.k) continue;
const lo = Math.min(L.r, L.g, L.b) * 0.5, s = 63 / Math.max(m - lo, 1e-3), q = (v) => clamp(Math.round((v - lo) * s), 0, 63);
o.k = k; o.x = dx / d; o.y = dy / d; o.z = dz / d; o.rgb = q(L.r) + 64 * q(L.g) + 4096 * q(L.b);
}
return o;
}
zoneAt() { const S = this.g.score; if (!S || !S.inZone || !this.live) return null; const safe = this.g.settings.palette === 'safe', c = (this._z ||= new THREE.Color()); return c.set(S.sweet ? (safe ? '#ffb000' : '#ff3fa4') : safe ? '#3d8bff' : '#36f2ff'); }
meet() { if (this.world !== this.g.world) this.newWorld(); }
newWorld() {
this.world = this.g.world; this.warm = false; this.lampX = 1e9;
let h = 0; for (const c of String((this.g.course && this.g.course.id) || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = (h % 628) / 100; this.wind.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9);
if (this.puffs) { this.puffs.air.material.dispose(); this.puffs.mat.dispose(); const l = this.g.world.look || {}, k = clamp((l.sunK ?? 1.25) / 1.25, 0.25, 1.2) * (l.sky && l.sky.disc === 0 ? 0.35 : 1), u = this.puffs.u; u.uSunC.value.copy(PAL.sunLight).lerp(PAL.fogSun, 0.5).multiplyScalar(0.75 * k); u.uShade.value.copy(PAL.horizonAway).lerp(PAL.skyAmb, 0.45).multiplyScalar(0.55); }
}
update(dt) {
const g = this.g, car = g.car, M = g.carMesh, cam = g.camera, B = M.body, st = g.state;
this.live = st === 'run' || st === 'countdown' || st === 'results'; this.uTime.value = g.time; if (st === 'paused') dt = 0;
this.meet();
if (this.smoke) { const S = g.score, on = this.live && S && Math.abs(car.beta) > 0.25 && car.speed > 8; this.smoke.hold = clamp(this.smoke.hold + (on ? dt / 2.5 : -dt), 0, 1); if (this.live && dt) { this.smoke.pour(car, this.smoke.mine, dt); const d = g.ui.duel; if (d && d.active && d.rival) this.smoke.pour(d.rival, this.smoke.his, dt); } }
if (this.punch > 0.002) { const t = this.punch * Math.cos((this.punchT += dt) * 16); this.punch *= Math.exp(-dt * 9); if (this.live && st !== 'paused') { cam.position.x += this.punchX * t; cam.position.z += this.punchZ * t; cam.rotateZ(t * this.punchR); } }
cam.updateMatrixWorld(); M.group.updateMatrix(); B.updateMatrix(); this._m.multiplyMatrices(M.group.matrix, B.matrix);
if (this.built !== M.bodyId || this.lampsOf !== M.moved) { this.built = M.bodyId; this.lampsOf = M.moved; const P = M.halo.geometry.attributes.position, end = (a, b) => { let L = [0.6, 0.65, 2], R = [-0.6, 0.65, 2]; for (let i = a, m = 0, q = 0; i < b; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)]; if (p[0] > m) { m = p[0]; L = p; } if (p[0] < q) { q = p[0]; R = p; } } return [L, R]; }; this.hl = end(0, M.tailIdx); this.tl = end(M.tailIdx, P.count); if (M.out) for (let i = 0; i < 4; i++) if (M.out[i]) { const l = i < 2 ? this.hl : this.tl; l[i & 1] = l[1 - (i & 1)]; } }
const at = (p, z = 0) => this._v.set(p[0], p[1], p[2] + z).applyMatrix4(this._m);
for (let l = 0; l < 2; l++) { at(this.tl[l], -0.05).toArray(this.tails[l]); this.heads[l].copy(at(this.hl[l], 0.05)); }
this.carZ = -this._c.set(car.x, car.y + 0.6, car.z).applyMatrix4(cam.matrixWorldInverse).z;
const lum = (g.light[0] + g.light[1] + g.light[2]) / 3; this.k += (1 / (1 + 1.5 * lum) - this.k) * Math.min(1, dt * 3);
this.flamesTick(dt); if (this.on.impact) this.scrape(dt); if (this.on.dust) this.dust(dt); if (this.B) this.hitsTick(dt);
for (const q of this.q) q.k = Math.max(0, q.k - dt * (q === this.q[0] ? 5 : 7));
if (this.hi && this.hi.trails && QSTATE.tier >= 2) this.hi.trails.update(dt, g.time);
if (this.puffs && !this.smoke) this.puffs.flush(g.time);
if (this.streaks) { this.streaks.update(dt); if (this.on.impact) { const f = this.flash; if (f && (f.t += dt) < 0.13) { const k = 1 - f.t / 0.13; this.streaks.add(f.p, f.p, f.s * (0.7 + 0.6 * (1 - k)), 1, 2.6 * k, 1.7 * k, 0.9 * k, f.seed); } } this.streaks.send(); }
}
flamesTick(dt) {
const g = this.g, car = g.car, M = g.carMesh; if (!this.on.flames) return; M.flame.visible = false;
if (g.inRoom || !this.live) { this.pops.length = 0; this.heat = 0; return; }
const ex = M.look.exhaust || 0, red = car.T.car.redline; this.popWait = Math.max(0, this.popWait - dt); this.heat = Math.max(0, this.heat - dt * 1.4);
if (this.wasThr > 0.6 && car.throttle < 0.25 && car.rpm > red * (ex >= 2 ? 0.58 : 0.7) && !this.popWait && dt) { const K = [0.55, 0.75, 1][ex] || 1; this.pops.push({ t: 0, k: K, s: this.rnd() * 9 }); if (ex >= 2) this.pops.push({ t: -0.17, k: 0.65, s: this.rnd() * 9 }); this.popWait = 0.8; }
this.wasThr = dt ? this.wasThr + (car.throttle - this.wasThr) * Math.min(1, dt * 18) : this.wasThr; if (car.throttle > this.wasThr) this.wasThr = car.throttle;
let k = 0, blue = 0, seed = 0; for (const p of this.pops) { p.t += dt; if (p.t < 0) continue; const e = p.t < 0.03 ? p.t / 0.03 : Math.max(0, 1 - (p.t - 0.03) / 0.2); if (e * p.k > k) { k = e * p.k; seed = p.s; } } this.pops = this.pops.filter((p) => p.t < 0.23);
if (car.nosOn) { this.nosT += dt; const n = 0.62 + 0.6 * Math.exp(-this.nosT * 5); if (n > k) { k = n; blue = 1; } } else this.nosT = 0;
if (k <= 0.01) return; this.heat = Math.max(this.heat, k);
const len = 0.35 + 1.15 * k; for (const t of M.tips) { const a = this._v.set(t[0], t[1], t[2] + 0.03).applyMatrix4(this._m).toArray(), b = this._v.set(t[0] * 1.02, t[1] + 0.05 * len, t[2] - len).applyMatrix4(this._m).toArray(); this.streaks.add(a, b, 0.2 + 0.28 * k, blue ? 3 : 2, k * 1.1, k * 1.1, k * 1.1, seed + t[0]); const s = 0.45 + 0.6 * k; this.streaks.add(b.map((v, i) => v * 0.35 + a[i] * 0.65), b.map((v, i) => v * 0.35 + a[i] * 0.65), s, 1, blue ? 0.16 * k : 0.8 * k, blue ? 0.3 * k : 0.33 * k, blue ? 1.2 * k : 0.16 * k, seed); }
const Q = this.q[1], t = M.tips[0]; Q.p.copy(this._v.set(0, t[1] + 0.05, t[2] - 0.45).applyMatrix4(this._m)); Q.k = k; Q.c.setRGB(blue ? 1.0 : 5.0, blue ? 1.9 : 2.0, blue ? 6.0 : 0.5);
}
hits() {
const n = 40, m = (this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n)); m.material.customProgramCacheKey = () => 'dd-near'; m.frustumCulled = false; m.count = 0; m.visible = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); this.B = []; this.root.add(m);
}
burst(p, nx, nz, speed) {
const g = this.g, r = this.rnd, car = g.car, hard = clamp((speed - 1) / 8, 0, 1), n = speed <= 0 ? 7 : Math.round(16 + 34 * hard), at = [p[0] - nx * 0.05, p[1], p[2] - nz * 0.05], tx = -nz, tz = nx, along = car.vx * tx + car.vz * tz;
for (let i = 0; i < n; i++) { const s = along * (0.25 + 0.7 * r()) + (r() - 0.5) * (3 + 5 * hard), o = 0.4 + r() * (1.6 + 4 * hard); this.streaks.spark([at[0] + tx * (r() - 0.5) * 0.4, at[1] + (r() - 0.5) * 0.35, at[2] + tz * (r() - 0.5) * 0.4], [tx * s + nx * o, 0.6 + r() * (2 + 3.2 * hard), tz * s + nz * o], 0.3 + r() * (0.35 + 0.5 * hard)); }
if (speed <= 0) return;
this.flash = { p: at, t: 0, s: 0.9 + 1.5 * hard, seed: r() * 6 }; const Q = this.q[0]; Q.p.set(at[0] + nx * 0.5, at[1] + 0.25, at[2] + nz * 0.5); Q.k = 0.55 + 0.45 * hard; Q.c.setRGB(3.4, 1.9, 0.9);
const e = g.hud.e.flash, X = this._c.set(-nx, 0, -nz).transformDirection(g.camera.matrixWorldInverse).x; if (e) e.dataset.side = X < -0.35 ? 'l' : X > 0.35 ? 'r' : '';
if (this.hi && this.hi.trails) this.hi.trails.cut = 0.25;
if (!still()) { this.punch = 0.06 + 0.24 * hard; this.punchT = 0; this.punchX = nx; this.punchZ = nz; this.punchR = 0.09 * (X < 0 ? -1 : 1); }
{ const c = PAL.concrete, d = [c.r * 2.2, c.g * 2.1, c.b * 2]; for (let i = 0, k = 3 + Math.round(5 * hard); i < k; i++) g.smoke.emit(at[0] + tx * (r() - 0.5), at[1] - 0.2 + r() * 0.4, at[2] + tz * (r() - 0.5), nx * (1 + 2.5 * r()) + tx * along * 0.3, 0.6 + r(), nz * (1 + 2.5 * r()) + tz * along * 0.3, [0.4, 0.38, 0.4], 0.7 + r() * 0.5, g.time, this.smoke ? d : undefined); }
if (speed > 2.5 && QSTATE.tier > 0) {
const L = clamp(0.3 + (g.light[0] + g.light[1] + g.light[2]) / 3, 0.3, 1), paint = new THREE.Color(g.carMesh.look.paint || '#888');
for (let i = 0, k = 3 + Math.round(5 * hard); i < k; i++) { if (this.B.length > 39) this.B.shift(); const q = r(), c = q < 0.45 ? new THREE.Color(0.03, 0.03, 0.04) : q < 0.8 ? paint.clone() : new THREE.Color(0.7, 0.72, 0.78), s = along * (0.4 + 0.5 * r()), o = 1 + 3 * r();
this.B.push({ t: 0, y0: car.y, p: [...at], v: [tx * s + nx * o, 1.5 + 2.8 * r(), tz * s + nz * o], e: [r() * 6, r() * 6, r() * 6], w: [(r() - 0.5) * 26, (r() - 0.5) * 26, (r() - 0.5) * 26], s: [0.05 + 0.13 * r(), 0.012 + 0.02 * r(), 0.03 + 0.07 * r()], c: c.multiplyScalar(L) }); }
}
}
hitsTick(dt) {
const B = this.B, m = this.bits, o = (this._o ||= new THREE.Object3D()); for (let i = B.length - 1; i >= 0; i--) if ((B[i].t += dt) > 3) B.splice(i, 1);
m.visible = B.length > 0; m.count = B.length; if (!B.length) return;
B.forEach((b, i) => {
b.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) { b.p[k] += b.v[k] * dt; b.e[k] += b.w[k] * dt; }
const y0 = b.y0 + 0.02; if (b.p[1] < y0) { b.p[1] = y0; if (Math.abs(b.v[1]) < 0.8) { b.v[0] *= 0.86; b.v[1] = 0; b.v[2] *= 0.86; b.w = [0, b.w[1] * 0.8, 0]; b.e[0] *= 0.7; b.e[2] *= 0.7; } else { b.v[1] *= -0.38; b.v[0] *= 0.7; b.v[2] *= 0.7; for (let k = 0; k < 3; k++) b.w[k] *= 0.6; } }
const f = clamp((3 - b.t) * 3, 0, 1); o.position.set(...b.p); o.rotation.set(...b.e); o.scale.set(b.s[0] * f, b.s[1] * f, b.s[2] * f); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, b.c);
});
m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
}
scrape(dt) {
const g = this.g, car = g.car, t = car.touch; if (!this.live || g.inRoom || !dt || car.noContact > 0.07 || car.speed < 4 || !t.side) { this.scr = 0; return; }
const i = car.trackI, nx = -g.track.tz[i] * t.side, nz = g.track.tx[i] * t.side, r = this.rnd, hard = clamp(car.speed / 28, 0, 1), y = car.y + 0.42; this.scr = (this.scr || 0) + dt * (QSTATE.tier > 1 ? 70 + 110 * hard : QSTATE.tier ? 40 + 50 * hard : 30);
for (; this.scr >= 1; this.scr--) { const s = 0.35 + 0.5 * r(), o = 0.3 + 1.8 * r(), q = dt * r(); this.streaks.spark([t.x - car.vx * q, y + (r() - 0.5) * 0.3, t.z - car.vz * q], [car.vx * s + nx * o, 0.5 + 2.6 * r() * r(), car.vz * s + nz * o], 0.25 + 0.4 * r()); }
const Q = this.q[0]; if (Q.k < 0.42) { Q.p.set(t.x + nx * 0.4, y - 0.1, t.z + nz * 0.4); Q.k = 0.32 + 0.1 * r(); Q.c.setRGB(3.2, 1.6, 0.6); }
}
dust(dt) {
const g = this.g, car = g.car, S = this.puffs, T = g.track; if (!this.live || g.inRoom || !dt || S.low || car.speed < 11) return;
const D = DUST[g.course.region] || DUST.harbour, hi = QSTATE.tier >= 2, r = this.rnd, i = car.trackI, half = T.half[i], lh = T.laneHalf ? T.laneHalf[i] : half, lo = T.laneOff ? T.laneOff[i] : 0, rel = car.psi - T.psi[i], sr = Math.sin(rel), cr = Math.cos(rel), C = car.T.car, b = C.wheelbase * C.frontWeight, p = (this._d ||= [0, 0, 0]), v = clamp((car.speed - 9) / 15, 0, 1), W = (this.dustN ||= [0, 0, 0, 0]);
for (let k = 0; k < 4; k++) {
const x = car.lat + (k < 2 ? C.wheelbase - b : -b) * sr + (k % 2 ? -0.8 : 0.8) * cr, edge = clamp(Math.max((0.95 - half + Math.abs(x)) / 0.4, (Math.abs(x - lo) - lh) / 0.3), 0, 1), slid = k > 1 && D.fly ? clamp((Math.abs(Math.sin(car.beta)) - 0.18) / 0.3, 0, 1) * 0.5 : 0; if (!edge && !slid) { W[k] = 0; continue; }
for (W[k] += dt * Math.max(edge, slid) * v * (hi ? 104 : 20); W[k] >= 1; W[k]--) {
car.wheelPos(k, p); const q = dt * r(), s = Math.sign(x - lo) || 1, ox = T.tz[i] * s, oz = -T.tx[i] * s, at = [p[0] - car.vx * q + (r() - 0.5) * 0.3, p[1] + 0.12, p[2] - car.vz * q + (r() - 0.5) * 0.3], o = edge ? 0.4 + 1.4 * r() : (r() - 0.5) * 3;
if (edge && S.dusty < (hi ? 260 : 60)) { S.emit(at[0], at[1] + 0.1, at[2], car.vx * (0.3 + 0.25 * r()) + ox * o, 0.2 + 0.9 * r() * r(), car.vz * (0.3 + 0.25 * r()) + oz * o, [1, 1, 1], 0.7 + 0.8 * r(), g.time, D.c); S.dusty++; const big = r() < 0.28; S.P[S.at + 7] *= big ? 1.5 : 1; S.P[S.at + 12] = Math.min(0.95, D.a * (big ? 0.8 : 1.15)) * edge; S.P[S.at + 11] *= big ? 1.5 + 0.7 * r() : 0.55 + 0.8 * r(); }
if (!D.fly || r() > D.fly.n * (hi ? 0.3 : 0.5)) continue;
const F = D.fly, u = [car.vx * (0.3 + 0.3 * r()) + ox * o * 1.5 + (r() - 0.5) * 2, F.up * (0.4 + 0.8 * r()), car.vz * (0.3 + 0.3 * r()) + oz * o * 1.5 + (r() - 0.5) * 2];
if (F.c) { const l = 0.6 + 0.8 * r(); this.streaks.spark(at, u, F.t * (0.6 + 0.6 * r()), { c: F.c.map((c) => c * l), g: F.g, w: F.w, l: F.l ?? 0.006 }); }
else { if (this.B.length > 39) this.B.shift(); const L = clamp(0.35 + (g.light[0] + g.light[1] + g.light[2]) / 3, 0.35, 1), n = r() < 0.6; this.B.push({ t: 1.8, y0: car.y, p: at, v: u, e: [r() * 6, r() * 6, r() * 6], w: [(r() - 0.5) * 18, (r() - 0.5) * 18, (r() - 0.5) * 18], s: n ? [0.1, 0.008, 0.012] : [0.05, 0.006, 0.035], c: new THREE.Color(...(n ? [0.1, 0.17, 0.05] : [0.3, 0.14, 0.05])).multiplyScalar(L) }); }
}
}
}
pass(post, scene, camera, stage) {
if (stage > 0 && !this.hi) { this.high(); if (stage > 1) return; }
const g = this.g, r = post.r, hi = stage > 0 && !!this.hi, u = NEAR.u, S = this.puffs, M = g.carMesh, ty = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1);
if (stage < 2) {
this.meet();
if (S) { S.scene.visible = !hi && !S.low; S.old.mesh.visible = S.low; }
if (this.streaks) this.streaks.scene.visible = !hi;
if (this.pool) { this.oldPool ||= M.pool.material; const room = g.inRoom; M.pool.visible = !hi; M.litRoad = hi; M.pool.material = room ? this.oldPool : this.pool; M.pool.scale.set(room ? 1 : 2.2, room ? 1 : 23 / 18, 1); M.pool.position.z = room ? 12 : 14.6; }
u.uNear.value.set(0, 0); u.uHeat.value.w = 0;
const s = r.getDrawingBufferSize(this._s ||= new THREE.Vector2()), w = hi ? Math.max(1, s.x >> 1) : s.x, h = hi ? Math.max(1, s.y >> 1) : s.y; this.uPix.value = 2 * ty / h;
const vw = (p, o) => o.copy(p).applyMatrix4(camera.matrixWorldInverse), car = g.car, live = this.live && !g.inRoom, br = (car.brake > 0.1 && !(REV && car.reverse)) || car.handbrake > 0.1 ? 1 : 0, back = car.reverse && live ? 1 : 0; this.br = (this.br ?? 0) + (br - (this.br ?? 0)) * 0.35;
const mid = this._t.set((this.tails[0][0] + this.tails[1][0]) / 2, (this.tails[0][1] + this.tails[1][1]) / 2, (this.tails[0][2] + this.tails[1][2]) / 2);
vw(mid, this.uTail.value); const tk = live ? 0.4 + 1.6 * this.br : 0; this.uTailC.value.setRGB(1.25 * tk + 0.8 * back, 0.07 * tk + 0.8 * back, 0.16 * tk + 0.8 * back);
vw(this._c.set(car.x, car.y + 0.1, car.z), this.uUnder.value); this.uUnderC.value.copy(M.glow.visible && live ? M.glow.material.uniforms.color.value : this._0 ||= new THREE.Color(0, 0, 0)).multiplyScalar(0.8);
this.q.forEach((q, i) => { const v = vw(q.p, this._c); this.uQ.value[i].set(v.x, v.y, v.z, q.r); this.uQC.value[i].copy(q.c).multiplyScalar(q.k * q.k); });
if (S) { S.u.uSun.value.copy(sunDir()).transformDirection(camera.matrixWorldInverse); const c = vw(this._c.set(car.x - Math.sin(car.psi) * 0.7, car.y + 0.65, car.z - Math.cos(car.psi) * 0.7), this._c), z = Math.max(0.5, -c.z); S.u.uCarR.value.set(1 / w, 1 / h); S.u.uCar.value.set(c.x / (z * ty * camera.aspect) * 0.5 + 0.5, c.y / (z * ty) * 0.5 + 0.5, live ? 1.75 / (z * ty * 2) : 1e-4, z); }
if (this.pool && !hi) { const T = g.track, i = car.trackI, d = T.psi[(i + 8) % T.n] - T.psi[i], a = car.psi - T.psi[i]; this.poolE.value.set(car.lat, Math.sin(a), Math.cos(a), Math.atan2(Math.sin(d), Math.cos(d)) / (8 * T.step)); this.poolW.value = live ? T.half[i] : 1e3; }
if (this.pool) this.poolC.value.setRGB(...(M.B.headTint || [0.9, 0.95, 1])).multiplyScalar(live ? 0.55 * this.k : 0.2);
return;
}
this.hi.air(post, scene, camera, ty);
if (this.on.flames && this.heat > 0.02 && !(this._still ??= still())) { const t = M.tips, c = this._c.set(0, t[0][1] + 0.12, t[0][2] - 0.5).applyMatrix4(this._m).project(camera); if (c.z < 1) u.uHeat.value.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5, 0.75 / (Math.max(1, this.carZ) * ty * 2), this.heat); u.uNearT.value = g.time; }
u.uNearA.value = camera.aspect;
}
}

