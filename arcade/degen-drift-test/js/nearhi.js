
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { NEAR } from './post.js?v=1.4.2-smooth1';
import { U, GAP, V3, PREMUL, clamp } from './near.js?v=1.4.2-smooth1';
const TN = 40;
class Trails {
constructor(near) {
this.near = near; this.H = [[], []]; this.k = 0;
const g = this.geo = new THREE.BufferGeometry(), idx = [];
this.pos = new THREE.BufferAttribute(new Float32Array(TN * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage); this.tan = new THREE.BufferAttribute(new Float32Array(TN * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage); this.a = new THREE.BufferAttribute(new Float32Array(TN * 4 * 2), 2).setUsage(THREE.DynamicDrawUsage);
for (let l = 0; l < 2; l++) for (let i = 0; i < TN - 1; i++) { const q = (l * TN + i) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
g.setAttribute('position', this.pos); g.setAttribute('aTan', this.tan); g.setAttribute('aK', this.a); g.setIndex(idx);
this.uC = { value: new THREE.Color() };
const m = new THREE.ShaderMaterial(Object.assign({
defines: { AIR: 1 }, side: THREE.DoubleSide, uniforms: Object.assign({ uC: this.uC, uPix: near.uPix }, U),
vertexShader: `attribute vec3 aTan; attribute vec2 aK; uniform float uPix; varying float vU; varying float vK; varying float vZ;
        void main() { vec3 p = (viewMatrix * vec4(position, 1.0)).xyz, d = (viewMatrix * vec4(aTan, 0.0)).xyz; float w = max(0.015 + 0.12 * aK.x, uPix * 2.0 * -p.z); vec3 s = normalize(cross(d + vec3(0.0, 0.0, 1e-4), p));
          p += s * aK.y * w; vU = aK.y; vK = aK.x * smoothstep(1.2, 4.0, -p.z); vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.0); }`,
fragmentShader: `uniform vec3 uC; varying float vU; varying float vK; varying float vZ;
        ${GAP}
        void main() { float u = vU * vU; float k = vK * sqrt(max(vK, 0.0)); vec3 c = uC * (exp(-u * 4.0) * 0.38 * k) + mix(uC, vec3(1.6, 0.4, 0.3), 0.3) * exp(-u * 26.0) * vK * vK * vK * 0.5; gl_FragColor = vec4(c * (1.0 - u) * smoothstep(0.0, 0.2, gap(vZ)), 0.0); }`,
}, PREMUL));
this.air = near.mesh(g, m, 5);
}
update(dt, time) {
const N = this.near, g = N.g, car = g.car, ang = Math.abs(car.beta) * 57.3, on = N.live && car.speed > 11 && ang > 16 && !N.g.inRoom, S = g.score;
this.cut = Math.max(0, (this.cut || 0) - dt); const want = on && !this.cut ? clamp((ang - 14) / 22, 0, 1) * clamp((car.speed - 9) / 9, 0, 1) * (0.6 + 0.11 * Math.min(10, (S && S.mult) || 1)) : 0;
this.k += (want - this.k) * Math.min(1, dt * (want > this.k ? 5 : 11)); if (want === 0 && this.k < 0.02) { this.k = 0; }
const show = this.k > 0; this.air.visible = show;
for (let l = 0; l < 2; l++) { const H = this.H[l]; if (!show) { H.length = 0; continue; } const p = N.tails[l]; if (H.length && (H[0][0] - p[0]) ** 2 + (H[0][2] - p[2]) ** 2 > 9) H.length = 0; if (!H.length || time - H[0][3] > 1 / 70) H.unshift([p[0], p[1], p[2], time]); else { H[0][0] = p[0]; H[0][1] = p[1]; H[0][2] = p[2]; } if (H.length > TN) H.length = TN; }
if (!show) return;
const span = 0.36 + 0.03 * Math.min(6, (S && S.mult) || 1); this.uC.value.setRGB(2.1, 0.05, 0.13).multiplyScalar(this.k);
for (let l = 0; l < 2; l++) { const H = this.H[l]; for (let i = 0; i < TN; i++) {
const h = H[Math.min(i, H.length - 1)], b = H[Math.min(i + 1, H.length - 1)], c = H[Math.max(0, Math.min(i, H.length - 1) - 1)], k = i < H.length ? Math.max(0, 1 - (time - h[3]) / span) : 0;
const e = 1 - k, wx = Math.cos(h[3] * 14 + l * 2) * 0.07 * e, wy = Math.sin(h[3] * 21 + l) * 0.05 * e;
for (let s = 0; s < 2; s++) { const q = (l * TN + i) * 2 + s; this.pos.setXYZ(q, h[0] + wx, h[1] + wy, h[2] + wx); this.tan.setXYZ(q, c[0] - b[0], c[1] - b[1], c[2] - b[2]); this.a.setXY(q, k * Math.min(1, (i + 0.4) / 2), s ? 1 : -1); }
} }
this.pos.needsUpdate = this.tan.needsUpdate = this.a.needsUpdate = true;
}
}
const LIGHT = `uniform sampler2D tDepth; uniform vec4 uP; uniform vec2 texel; varying vec2 vUv;
uniform vec3 uH0; uniform vec3 uH1; uniform vec3 uF; uniform vec3 uR; uniform vec3 uU; uniform vec3 uHC; uniform vec3 uBeam; uniform vec3 uTail; uniform vec3 uTailC; uniform vec4 uQ[2]; uniform vec3 uQC[2];
float lz(vec2 uv) { return uP.x * uP.y / (uP.y - textureLod(tDepth, uv, 0.0).x * (uP.y - uP.x)); }
vec3 vp(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uP.zw * z, z); }
float lamp(vec3 d) {
  float f = dot(d, uF); if (f < 0.1) return 0.0;
  float x = dot(d, uR) / f, y = dot(d, uU) / f, cut = 0.012 + 0.2 * clamp(x - 0.03, 0.0, 0.22);
  float v = smoothstep(cut + 0.02 + 0.03 / (1.0 + f), cut - 0.02, y), spread = exp(-x * x * 2.6), hot = exp(-x * x * 13.0) * exp(-pow((y - cut + 0.055) / 0.06, 2.0));
  return v * (spread * 0.6 * smoothstep(-1.1, -0.16, y) + hot * 1.25) + 0.025 * exp(-x * x * 6.0 - y * y * 9.0);
}
float reach(float d) { return 1.0 / (1.0 + d * d * 0.012) * (1.0 - smoothstep(38.0, 62.0, d)); }
void main() {
  float z = lz(vUv); vec3 eye = vp(vUv, 1.0); float beam = 0.0;
  if (uBeam.x > 0.0) { // the haze lit from inside: between the lens and what is behind it
    float a = uBeam.y, b = min(uBeam.z, z), st = (b - a) / 8.0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (st > 0.0) for (int i = 0; i < 8; i++) { vec3 p = eye * (a + st * (float(i) + j)); vec3 d0 = p - uH0, d1 = p - uH1; beam += (lamp(d0) / (1.0 + dot(d0, d0) * 0.05) + lamp(d1) / (1.0 + dot(d1, d1) * 0.05)) * st; }
    beam *= uBeam.x;
  }
  if (z > 400.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, beam); return; }
  vec3 p = eye * z; vec2 ex = vec2(texel.x, 0.0), ey = vec2(0.0, texel.y);
  float zl = lz(vUv - ex), zr = lz(vUv + ex), zd = lz(vUv - ey), zu = lz(vUv + ey);
  vec3 dx = abs(zr - z) < abs(z - zl) ? vp(vUv + ex, zr) - p : p - vp(vUv - ex, zl), dy = abs(zu - z) < abs(z - zd) ? vp(vUv + ey, zu) - p : p - vp(vUv - ey, zd), n = normalize(cross(dy, dx)), c = vec3(0.0);
  for (int i = 0; i < 2; i++) { vec3 d = p - (i == 0 ? uH0 : uH1); float l = length(d); c += uHC * lamp(d) * reach(l) * (0.42 + 0.58 * max(dot(n, -d / l), 0.0)); }
  { vec3 d = p - uTail; float l = length(d), back = dot(d / l, -uF); c += uTailC * smoothstep(-0.35, 0.75, back) / (1.0 + l * l * 0.45) * (1.0 - smoothstep(4.0, 10.0, l)) * (0.35 + 0.65 * max(dot(n, -d / l), 0.0)); }
  for (int k = 0; k < 2; k++) { vec3 d = p - uQ[k].xyz; float l = length(d); c += uQC[k] / (1.0 + l * l * 0.7) * (1.0 - smoothstep(uQ[k].w * 0.4, uQ[k].w, l)) * (0.3 + 0.7 * max(dot(n, -d / l), 0.0)); }
  gl_FragColor = vec4(max(c, 0.0), beam);
}`;
export class Hi {
air(post, scene, camera, ty) {
const N = this.N, r = post.r, u = NEAR.u, S = N.puffs;
const w = Math.max(1, post.w >> 1), h = Math.max(1, post.h >> 1);
if (!N.rt) { const o = { type: post.type, depthBuffer: false }; N.rt = new THREE.WebGLRenderTarget(w, h, o); } else if (N.rt.width !== w || N.rt.height !== h) N.rt.setSize(w, h);
U.tDepth.value = post.rt.depthTexture; U.uP.value.set(camera.near, camera.far, ty * camera.aspect, ty); U.uPx.value.set(1 / w, 1 / h);
if (this.light) this.light(post, scene, camera, N.q[0].k + N.q[1].k > 0.01);
const T = this.trails, air = (S && S.n) || (N.streaks && N.streaks.geo.instanceCount) || (T && T.k > 0) || !N.warm;
if (air) {
const c = (N._cc ||= new THREE.Color()), a = r.getClearAlpha(); r.getClearColor(c); if (!N.warm && T) T.air.visible = true;
r.setRenderTarget(N.rt); r.setClearColor(0x000000, 0); r.clear(); const ac = r.autoClear; r.autoClear = false; r.render(N.airScene, camera); r.autoClear = ac; r.setClearColor(c, a);
u.tNear.value = N.rt.texture; u.uNear.value.x = 1; N.warm = true;
}
}
constructor(near) {
this.N = near; if (near.on.trails) { this.trails = new Trails(near); near.airScene.add(this.trails.air); }
if (!(near.on.roadlight || near.on.impact || near.on.flames)) return;
const v2 = () => ({ value: V3() }), C = () => ({ value: new THREE.Color(0, 0, 0) });
this.L = { tDepth: U.tDepth, uP: U.uP, texel: { value: new THREE.Vector2() }, uH0: v2(), uH1: v2(), uF: v2(), uR: v2(), uU: v2(), uHC: C(), uBeam: v2(), uTail: v2(), uTailC: C(), uQ: { value: [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)] }, uQC: { value: [new THREE.Color(), new THREE.Color()] } };
this.mat = new THREE.ShaderMaterial({ uniforms: this.L, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: LIGHT, depthTest: false, depthWrite: false });
this.light = this.draw; this.d = V3();
}
draw(post, scene, camera, flash) {
const N = this.N, L = this.L, u = NEAR.u, B = N.g.carMesh.B, w = Math.max(1, post.w >> 1), h = Math.max(1, post.h >> 1), live = N.live && N.on.roadlight ? 1 : 0; if (!live && !flash && N.warm) return;
if (!this.rt) this.rt = new THREE.WebGLRenderTarget(w, h, { type: post.type, depthBuffer: false }); else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
const lh = (v, o) => { o.set(v.x, v.y, -v.z); return o; }, e = camera.matrixWorldInverse, dir = (x, y, z, o) => lh(this.d.set(x, y, z).transformDirection(N._m).transformDirection(e), o);
N.heads.forEach((p, i) => lh(this.d.copy(p).applyMatrix4(e), L['uH' + i].value)); dir(0, 0, 1, L.uF.value); dir(-1, 0, 0, L.uR.value); dir(0, 1, 0, L.uU.value);
const t = B.headTint || [0.9, 0.95, 1], k = N.k * live; L.uHC.value.setRGB(t[0], t[1], t[2]).multiplyScalar(5.6 * k); lh(N.uTail.value, L.uTail.value); L.uTailC.value.copy(N.uTailC.value).multiplyScalar((N.g.course.region === 'neon' ? 2.6 : 2.4) * k);
for (let i = 0; i < 2; i++) { const v = N.uQ.value[i]; L.uQ.value[i].set(v.x, v.y, -v.z, v.w); L.uQC.value[i].copy(N.uQC.value[i]); }
L.uBeam.value.set(clamp(scene.fog.density / 0.0048, 0.2, 1.5) * k * 0.05, Math.max(0.3, N.carZ - 5), N.carZ + 24); L.texel.value.set(1 / post.w, 1 / post.h);
post.pass(this.mat, this.rt); u.tLight.value = this.rt.texture; u.uNear.value.y = 1; u.uBeamC.value.setRGB(t[0], t[1], t[2]);
}
}

