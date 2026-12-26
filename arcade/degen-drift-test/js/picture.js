
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
import { RAYS, PRE, COMBINE } from './post.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
import { SAFE } from './glsafe.js?v=1.4.2-smooth1';
const HASH = 'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const MASK = `uniform sampler2D tex; uniform sampler2D tDepth; uniform vec2 texel; uniform vec2 uSun; uniform float uAsp; varying vec2 vUv;${SAFE}
vec3 t(vec2 o) { vec2 q = vUv + texel * o; return min(ddSafe(texture2D(tex, q).rgb), vec3(1.6)) * step(0.99995, texture2D(tDepth, q).x); }
void main() {
  vec3 c = (t(vec2(-1.0, -1.0)) + t(vec2(1.0, -1.0)) + t(vec2(-1.0, 1.0)) + t(vec2(1.0, 1.0))) * 0.25; vec2 d = (vUv - uSun) * vec2(uAsp, 1.0);
  float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.1, 0.7, l) * exp(-dot(d, d) * 2.6), 1.0);
}`;
const DRAW = `uniform sampler2D tex; uniform vec2 uSun; uniform float uL; varying vec2 vUv;
void main() {
  vec2 st = (uSun - vUv) * uL / 12.0, q = vUv; vec3 a = vec3(0.0); float w = 1.0, s = 0.0;
  for (int i = 0; i < 12; i++) { a += texture2D(tex, q).rgb * w; s += w; w *= 0.92; q += st; }
  gl_FragColor = vec4(a / s, 1.0);
}`;
const DECL = (o) => `varying vec2 vUv;
${o.blur ? `uniform sampler2D tDepth; uniform mat4 uWas; uniform float uBlur; uniform vec4 uBox[2]; uniform vec2 uBoxZ[2]; uniform vec2 uNF; uniform vec2 uEye; uniform float uWide;
float lz(float d) { return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
// is this pixel one of the cars'? (inside its box on the screen, at its depth)
float onCar(vec2 q, float z) { float k = 0.0; for (int i = 0; i < 2; i++) k = max(k, step(uBox[i].x, q.x) * step(q.x, uBox[i].z) * step(uBox[i].y, q.y) * step(q.y, uBox[i].w) * step(uBoxZ[i].x, z) * step(z, uBoxZ[i].y)); return k; }` : ''}
${o.shafts ? 'uniform sampler2D tShaft; uniform vec3 uShaft; uniform float uBeam; uniform vec2 uSun; uniform float time;' : ''}
${o.grade ? 'uniform vec3 uLow; uniform vec3 uTop; uniform float uSat; uniform float uGrain;' : ''}
${HASH}`;
const BLUR = `
  if (uBlur > 0.0) {
    float dp = textureLod(tDepth, vUv, 0.0).x, z = lz(dp); vec4 was = uWas * vec4(vUv * 2.0 - 1.0, dp * 2.0 - 1.0, 1.0);
    vec2 v = was.w > 0.0 ? was.xy / was.w * 0.5 + 0.5 - vUv : vec2(0.0);
    vec2 e = (vUv - uEye) * vec2(uWide, 1.0); float r = length(e) / uWide;
    float k = smoothstep(0.13, 0.5, r) * (1.0 - onCar(vUv, z)); // the road ahead and the cars: sharp
    k *= 1.0 - 0.55 * smoothstep(0.42, 0.2, vUv.y) * (1.0 - smoothstep(0.22, 0.46, abs(vUv.x - 0.5))); // the lines close behind and beside the car
    v *= k * uBlur; float len = length(v * vec2(uWide, 1.0)), cap = 0.1; v *= min(1.0, cap / max(len, 1e-5));
    if (len > 0.0012) {
      float j = ign(gl_FragCoord.xy) - 0.5; vec3 a = c; float n = 1.0;
      for (int i = 0; i < 14; i++) { vec2 q = vUv + v * ((float(i) + 0.5 + j) / 14.0 - 0.35); float w = 1.0 - onCar(q, lz(textureLod(tDepth, q, 0.0).x)); a += min(ddSafe(textureLod(scene, q, 0.0).rgb), vec3(4.0)) * w; n += w; }
      c = a / n;
    }
  }
`;
const SHAFT = `  if (uShaft.r + uShaft.g + uShaft.b > 0.0) {
    vec3 s = texture2D(tShaft, vUv).rgb; vec2 q = vUv - uSun; float a = atan(q.y, q.x), sl = time * 0.05; // a slow drift of brighter and dimmer beams round the light
    s *= 1.0 - uBeam + uBeam * sin(a * 19.0 + sl) * sin(a * 7.0 - sl * 1.7 + 1.3) * smoothstep(0.03, 0.3, length(q)); s = max(s - 0.012, 0.0) * uShaft;
    c += s * (1.0 - 0.5 * min(l, 1.0));
  }
`;
const GRADE = `  { float y = dot(c, vec3(0.2126, 0.7152, 0.0722)), lo = 1.0 - smoothstep(0.0, 0.5, y), hi = smoothstep(0.45, 0.95, y);
    c = max(mix(vec3(y), c, 1.0 + uSat * (1.0 - hi)), 0.0);
    c += uLow * lo * (0.35 + 0.65 * smoothstep(0.0, 0.12, y)); c *= mix(vec3(1.0), uTop, hi);
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.22 * smoothstep(0.3, 0.6, y)); // a little more snap in the bright half only
    vec2 g = gl_FragCoord.xy + uGrain; float n = ign(g) + ign(g.yx + 71.3) - 1.0; c += n * (0.0052 + 0.006 * lo); }
`;
function FINAL(o) {
let s = COMBINE; const at = (a, b) => { if (!s.includes(a)) throw new Error('picture.js: the combine has changed: ' + a); s = s.replace(a, () => b); };
at('varying vec2 vUv;', DECL(o));
if (o.blur) at('vec3 c = texture2D(scene, vUv).rgb;', 'vec3 c = texture2D(scene, vUv).rgb;' + BLUR);
if (o.shafts) at('  c += texture2D(bloom', SHAFT + '  c += texture2D(bloom');
if (o.grade) at('  gl_FragColor = vec4(c, 1.0);', GRADE + '  gl_FragColor = vec4(c, 1.0);');
return s;
}
const GRADES = {
harbour: [[0.012, -0.012, 0.034], [1.03, 1.0, 0.955], 0.1], canyon: [[0.018, -0.016, 0.036], [1.03, 1.005, 0.94], 0.08],
mountain: [[-0.016, 0.004, 0.022], [1.03, 1.0, 0.97], 0.14], neon: [[0.0, -0.014, 0.042], [1.02, 0.99, 1.02], 0.12],
summit: [[-0.012, -0.002, 0.034], [1.035, 1.0, 0.97], 0.12], caldera: [[-0.006, -0.004, 0.045], [1.04, 1.0, 0.93], 0.06],
starway: [[-0.016, 0.006, 0.034], [0.98, 1.015, 1.02], 0.12],
};
const BEAMS = { harbour: [1, 0.26], canyon: [1.35, 0.4], mountain: [1.5, 0.42], summit: [1.55, 0.46], caldera: [1.2, 0.36], starway: [1.5, 0.42], neon: [1.2, 0.36] };
const still = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const _p = new THREE.Vector3(), _f = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Matrix4(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Picture {
constructor(post) {
this.post = post; this.o = { blur: sweep('speedblur'), shafts: sweep('sunshafts'), grade: sweep('grade') };
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() }), mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: post.quad.material && post.mCombine.vertexShader, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
this.mMask = mk(MASK, { tex: T(), tDepth: T(), texel: V2(), uSun: V2(), uAsp: { value: 1 } }); this.mDraw = mk(DRAW, { tex: T(), uSun: V2(), uL: { value: 0.1 } });
const C = post.mCombine.uniforms;
this.m = mk(FINAL(this.o), Object.assign({}, C, {
tDepth: T(), uWas: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uBox: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uBoxZ: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uNF: { value: new THREE.Vector2() }, uEye: V2(), uWide: { value: 1 },
tShaft: T(), uShaft: { value: new THREE.Vector3() }, uBeam: { value: 0.26 }, uSun: V2(), time: { value: 0 }, uLow: { value: new THREE.Vector3() }, uTop: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 0 }, uGrain: { value: 0 } })); this.m.defines = Object.assign({}, post.mCombine.defines);
this.k = 0; this.a = null; this.b = null; this.n = 0;
}
feed(g, dt) {
const run = g.state === 'run' || g.state === 'paused' || g.state === 'results', car = g.car, kmh = car.speed * 3.6;
const want = this.o.blur && run && !still.matches ? clamp((kmh - 88) / 85, 0, 1) ** 0.8 * 0.95 + (car.nosOn ? 0.35 : 0) * clamp((kmh - 60) / 60, 0, 1) + 0.18 * clamp(Math.abs(car.beta) / 0.6, 0, 1) * clamp((kmh - 60) / 40, 0, 1) : 0;
this.k += (Math.min(1.15, want) - this.k) * Math.min(1, dt * 5); if (this.k < 0.004) this.k = 0;
this.vel = this.k > 0 ? _v.set(car.vx, 0, car.vz) : null;
const foe = g.ui && g.ui.duel && g.ui.duel.mesh; this.cars = [g.carMesh.group, foe && foe.group.visible ? foe.group : null];
this.time = g.time; this.region = g.course.region; const G = GRADES[g.course.region] || GRADES.harbour; this.grade = g.inRoom ? null : G;
}
box(cam, i, grp) {
const B = this.m.uniforms.uBox.value[i], Z = this.m.uniforms.uBoxZ.value[i]; B.set(2, 2, 2, 2); if (!grp || !grp.visible) return;
let x0 = 9, y0 = 9, x1 = -9, y1 = -9, z0 = 1e9, z1 = -1e9;
for (let c = 0; c < 8; c++) { _p.set(c & 1 ? 1.08 : -1.08, c & 2 ? 1.95 : -0.02, c & 4 ? 2.45 : -2.45).applyMatrix4(grp.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const z = -_p.z; if (z < 0.3) return; z0 = Math.min(z0, z); z1 = Math.max(z1, z); _p.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); }
B.set(x0 * 0.5 + 0.5, y0 * 0.5 + 0.5, x1 * 0.5 + 0.5, y1 * 0.5 + 0.5); Z.set(z0, z1);
}
light(cam) {
cam.getWorldDirection(_f); let best = null, bk = 0;
for (const L of [RAYS.on ? RAYS : null, ...(PRE.lights || [])]) { if (!L) continue; const k = (0.3 + 0.3 * L.k) * clamp((_f.dot(L.dir) - 0.12) * 2.2, 0, 1); if (k > bk) { bk = k; best = L; } }
return best ? { L: best, k: bk } : null;
}
size() {
const P = this.post, w = Math.max(1, P.w >> 2), h = Math.max(1, P.h >> 2);
if (!this.a) { const o = { type: P.type, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, o); } else if (this.a.width !== w || this.a.height !== h) { this.a.setSize(w, h); this.b.setSize(w, h); }
}
spare() { const P = this.post, M = this.mMask.uniforms, D = this.mDraw.uniforms; this.size(); M.tex.value = P.rt.texture; M.tDepth.value = P.rt.depthTexture; P.pass(this.mMask, this.a); D.tex.value = this.a.texture; P.pass(this.mDraw, this.b); }
finish(cam) {
const P = this.post, U = this.m.uniforms, r = P.r, asp = P.w / P.h;
U.uWide.value = asp; U.uBlur.value = 0;
if (this.o.blur && this.vel && this.k > 0 && cam.isPerspectiveCamera) {
U.uBlur.value = this.k; U.tDepth.value = P.rt.depthTexture; U.uNF.value.set(cam.near, cam.far);
_p.copy(cam.position).addScaledVector(this.vel, -1 / 40); _e.copy(cam.matrixWorld).setPosition(_p).invert();
U.uWas.value.copy(cam.projectionMatrix).multiply(_e).multiply(_m.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert());
_p.copy(this.vel).normalize().multiplyScalar(400).add(cam.position).project(cam); U.uEye.value.set(clamp(_p.x * 0.5 + 0.5, 0.36, 0.64), clamp(_p.y * 0.5 + 0.5, 0.4, 0.62));
for (let i = 0; i < 2; i++) this.box(cam, i, this.cars[i]);
}
U.uShaft.value.set(0, 0, 0);
const S = this.o.shafts && cam.isPerspectiveCamera ? this.light(cam) : null;
if (S) {
this.size();
_p.copy(cam.position).addScaledVector(S.L.dir, 1000).project(cam); const sx = _p.x * 0.5 + 0.5, sy = _p.y * 0.5 + 0.5;
const M = this.mMask.uniforms, D = this.mDraw.uniforms;
M.tex.value = P.rt.texture; M.tDepth.value = P.rt.depthTexture; M.texel.value.set(1 / P.w, 1 / P.h); M.uSun.value.set(sx, sy); M.uAsp.value = asp; P.pass(this.mMask, this.a);
D.uSun.value.set(sx, sy); D.tex.value = this.a.texture; D.uL.value = 0.075; P.pass(this.mDraw, this.b);
D.tex.value = this.b.texture; D.uL.value = 0.9; P.pass(this.mDraw, this.a);
U.tShaft.value = this.a.texture; U.uSun.value.set(sx, sy); const B = BEAMS[this.region] || BEAMS.harbour; U.uShaft.value.set(S.L.col.r, S.L.col.g, S.L.col.b).multiplyScalar(S.k * B[0]); U.uBeam.value = B[1]; U.time.value = still.matches ? 0 : this.time || 0;
}
if (this.o.grade && this.grade) { const G = this.grade, Y = G[0][0] * 0.2126 + G[0][1] * 0.7152 + G[0][2] * 0.0722; U.uLow.value.set(G[0][0] - Y, G[0][1] - Y, G[0][2] - Y); U.uTop.value.fromArray(G[1]); U.uSat.value = G[2]; this.n = (this.n + 1) % 64; U.uGrain.value = still.matches ? 0 : this.n * 5.588238; }
P.pass(this.m, null); void r;
}
}

