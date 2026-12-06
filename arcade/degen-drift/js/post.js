// DRIFTLINE: the post pass, high tier and up. The scene renders to a half-float target; its bright parts (lamps, neon,
// the sun, the tail lights) become a glow laid back over the picture with a soft vignette and a touch of grade. Below
// the high tier the scene draws straight to the screen and the glow points carry the look on their own.
// 11-30 (ruling 54): the glow is a chain now, not one quarter-size blur: the bright parts are taken per pixel (a thin
// neon line glows however thin it is, and a pixel-sized spark is weighed down so it cannot flash the whole glow on and
// off as it crosses pixels), then halved level by level and summed back up, so there is a tight glow and a wide haze
// in one, steady in motion. Contact shade (ambient occlusion) is read from the scene's depth at half size: under the
// car, along the walls' feet, where the kit and the buildings meet the ground; it is held off anything that glows.
// ULTRA (quality.js) adds a level to the chain and samples to the shade; its extra pixels come from the renderer.
// A frame that does not show the world (the garage room, PICK YOUR RIDE) is drawn exactly as before 11-30: the one
// quarter-size blur, no contact shade (LEGACY below), so the room keeps the look it was approved with.
// PRE.fn is the world's own pass before the picture (planar.js: the mirror the wet road reads), run on every tier.
// AUTO's way up to ULTRA starts here: while quality.js asks (QSTATE.probe) the frames that show the world are timed
// on the GPU (EXT_disjoint_timer_query_webgl2, where the browser has it), and if the median leaves room it is told.
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';
import { QSTATE } from './quality.js?v=1.2.8';

export const PRE = { fn: null };
// 12-01 (ruling 54, the mountain): light shafts. A world that wants them sets RAYS (dir: where its low sun stands, col,
// k: how strong; owner: itself, so only it switches them off). Sky pixels are marched toward the sun's place on the
// screen at half size and added to the glow: trees and ridges cut the shafts. Nothing is drawn while on is 0.
export const RAYS = { on: 0, dir: new THREE.Vector3(0, 0, 1), col: new THREE.Color(1, 0.6, 0.5), k: 0.5, owner: null };
const SHAFTS = `uniform sampler2D tex; uniform sampler2D tDepth; uniform vec2 uSun; uniform vec3 uCol; uniform float uK; varying vec2 vUv;
void main() {
  vec2 d = uSun - vUv; float dist = length(d); vec2 st = d / 16.0 * min(1.0, 0.55 / max(dist, 1e-3));
  vec2 q = vUv + st * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 acc = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 16; i++) { q += st; acc += min(texture2D(tex, q).rgb, vec3(2.0)) * step(0.99995, texture2D(tDepth, q).x) * w; w *= 0.93; }
  gl_FragColor = vec4(acc * (1.0 / 16.0) * uCol * uK * (1.0 - smoothstep(0.15, 1.25, dist)), 1.0);
}`;
const _sv = new THREE.Vector3(), _fw = new THREE.Vector3();
// ULTRA costs HIGH times its share of pixels over HIGH's (QSTATE.ultraX, up to 4; measured less: the passes that do
// not grow with the picture soften it), so AUTO goes up only if HIGH's measured ms times that still fits in this many
// ms of GPU (a 60 Hz frame is 16.7)
const ULTRA_ROOM = 9.5;
// the glow chain's strength (the legacy pass keeps its 0.7 of one level)
const STRENGTH = 0.2;

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// the pass as it was before 11-30 (the garage room's): bright parts at quarter size, blurred across and down
const LEGACY = {
  bright: `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tex, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(tex, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * smoothstep(0.85, 1.8, l), 1.0);
}`,
  blur: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tex, vUv).rgb * 0.227;
  c += (texture2D(tex, vUv + dir * 1.385).rgb + texture2D(tex, vUv - dir * 1.385).rgb) * 0.316;
  c += (texture2D(tex, vUv + dir * 3.231).rgb + texture2D(tex, vUv - dir * 3.231).rgb) * 0.070;
  gl_FragColor = vec4(c, 1.0);
}`,
};
// the bright parts at half size: four taps (each the mean of four pixels), each cut at the glow's threshold and
// weighed by 1 / (1 + its brightness), so one very bright pixel cannot own the result
const BRIGHT = `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
vec4 pre(vec2 o) { vec3 c = texture2D(tex, vUv + texel * o).rgb; float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.85, 1.8, l); return vec4(c, 1.0) / (1.0 + max(c.r, max(c.g, c.b))); }
void main() { vec4 s = pre(vec2(-1.0, -1.0)) + pre(vec2(1.0, -1.0)) + pre(vec2(-1.0, 1.0)) + pre(vec2(1.0, 1.0)); gl_FragColor = vec4(s.rgb / s.a, 1.0); }`;
// half the size again: thirteen taps, no pixel left out and none counted twice
const DOWN = `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
vec3 t(float x, float y) { return texture2D(tex, vUv + texel * vec2(x, y)).rgb; }
void main() {
  vec3 c = t(0.0, 0.0) * 0.125 + (t(-2.0, -2.0) + t(2.0, -2.0) + t(-2.0, 2.0) + t(2.0, 2.0)) * 0.03125 + (t(0.0, -2.0) + t(-2.0, 0.0) + t(2.0, 0.0) + t(0.0, 2.0)) * 0.0625 + (t(-1.0, -1.0) + t(1.0, -1.0) + t(-1.0, 1.0) + t(1.0, 1.0)) * 0.125;
  gl_FragColor = vec4(c, 1.0);
}`;
// back up a level: a 3x3 tent, added onto the level above
const UP = `uniform sampler2D tex; uniform vec2 texel; uniform float k; varying vec2 vUv;
vec3 t(float x, float y) { return texture2D(tex, vUv + texel * vec2(x, y)).rgb; }
void main() {
  vec3 c = t(0.0, 0.0) * 4.0 + (t(-1.0, 0.0) + t(1.0, 0.0) + t(0.0, -1.0) + t(0.0, 1.0)) * 2.0 + t(-1.0, -1.0) + t(1.0, -1.0) + t(-1.0, 1.0) + t(1.0, 1.0);
  gl_FragColor = vec4(c * (k / 16.0), 1.0);
}`;
// contact shade from the depth: for each pixel, how much nearby surface stands over its own (r: the shade, g: its depth)
const AO = (n) => `uniform sampler2D tDepth; uniform vec4 uP; uniform vec2 texel; uniform vec2 uA; varying vec2 vUv;
float lz(vec2 uv) { return uP.x * uP.y / (uP.y - textureLod(tDepth, uv, 0.0).x * (uP.y - uP.x)); }
vec3 vp(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uP.zw * z, z); }
void main() {
  float z = lz(vUv);
  if (z > 150.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
  vec3 p = vp(vUv, z); vec2 ex = vec2(texel.x, 0.0), ey = vec2(0.0, texel.y);
  float zl = lz(vUv - ex), zr = lz(vUv + ex), zd = lz(vUv - ey), zu = lz(vUv + ey);
  vec3 dx = abs(zr - z) < abs(z - zl) ? vp(vUv + ex, zr) - p : p - vp(vUv - ex, zl);
  vec3 dy = abs(zu - z) < abs(z - zd) ? vp(vUv + ey, zu) - p : p - vp(vUv - ey, zd);
  vec3 nrm = normalize(cross(dy, dx));
  vec2 ruv = clamp(uA.x * 0.5 / (z * uP.zw), texel * 3.0, vec2(0.09));
  float ang = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0, r2 = uA.x * uA.x;
  for (int i = 0; i < ${n}; i++) {
    float fi = (float(i) + 0.5) / ${n}.0, a = ang + fi * 15.08;
    vec2 q = vUv + vec2(cos(a), sin(a)) * fi * ruv;
    vec3 s = vp(q, lz(q)) - p; float d2 = dot(s, s);
    occ += max(dot(nrm, s) - 0.02 - 0.004 * z, 0.0) / (d2 + 0.01) * (1.0 - smoothstep(r2, r2 * 4.0, d2));
  }
  float ao = clamp(1.0 - uA.y * occ * uA.x * (2.0 / ${n}.0), 0.0, 1.0);
  gl_FragColor = vec4(mix(ao, 1.0, smoothstep(80.0, 150.0, z)), z / 200.0, 0.0, 1.0);
}`;
// its grain blurred away along one axis, never across a step in depth
const AOBLUR = `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
void main() {
  vec2 c = textureLod(tex, vUv, 0.0).rg; float sum = c.r * 0.2, w = 0.2, tol = 0.02 * c.g + 0.0015;
  for (int i = 1; i <= 3; i++) { float wi = i == 1 ? 0.17 : i == 2 ? 0.12 : 0.07;
    vec2 a = textureLod(tex, vUv + dir * float(i), 0.0).rg, b = textureLod(tex, vUv - dir * float(i), 0.0).rg;
    float wa = wi * step(abs(a.g - c.g), tol), wb = wi * step(abs(b.g - c.g), tol); sum += a.r * wa + b.r * wb; w += wa + wb; }
  gl_FragColor = vec4(sum / w, c.g, 0.0, 1.0);
}`;
const COMBINE = `uniform sampler2D scene; uniform sampler2D bloom; uniform sampler2D tAO; uniform float strength; uniform float flash; uniform float aoK; varying vec2 vUv;
void main() {
  vec3 c = texture2D(scene, vUv).rgb;
  float l = max(c.r, max(c.g, c.b));
  c *= mix(1.0, texture2D(tAO, vUv).r, aoK * (1.0 - smoothstep(0.55, 1.3, l)));
  c += texture2D(bloom, vUv).rgb * strength;
  vec2 d = vUv - 0.5;
  c *= 1.0 - dot(d, d) * 0.75;
  c += vec3(1.0, 0.1, 0.15) * flash * dot(d, d) * 2.5;
  c = c / (1.0 + max(c - 1.0, 0.0) * 0.6); // soft shoulder for the hot spots
  c = clamp(c, 0.0, 1.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const mk = (fs, u, add = false) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false },
      add ? { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : {}));
    const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
    this.mBright = mk(BRIGHT, { tex: T(), texel: V2() });
    this.mDown = mk(DOWN, { tex: T(), texel: V2() });
    this.mUp = mk(UP, { tex: T(), texel: V2(), k: { value: 1 } }, true);
    this.mAO = [10, 16].map((n) => mk(AO(n), { tDepth: T(), uP: { value: new THREE.Vector4() }, texel: V2(), uA: { value: new THREE.Vector2(1.1, 1.0) } }));
    this.mAOBlur = mk(AOBLUR, { tex: T(), dir: V2() });
    this.mRays = mk(SHAFTS, { tex: T(), tDepth: T(), uSun: V2(), uCol: { value: new THREE.Color() }, uK: { value: 0 } }, true);
    this.mBrightL = mk(LEGACY.bright, { tex: T(), texel: V2() }); this.mBlurL = mk(LEGACY.blur, { tex: T(), dir: V2() });
    this.mCombine = mk(COMBINE, { scene: T(), bloom: T(), tAO: T(), strength: { value: 0.2 }, flash: { value: 0 }, aoK: { value: 0.85 } });
    const ext = renderer.extensions;
    this.type = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = null; this.levels = 5; this.ao = true;
    this.tq = null; this.pend = []; this.gpu = []; this.fails = 0;
    try { const gl = renderer.getContext(); this.tq = gl.getExtension && gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch (e) { this.tq = null; }
  }
  setSize() {
    const s = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(1, s.x), h = Math.max(1, s.y), o = { type: this.type, depthBuffer: false };
    const lv = (i) => [Math.max(1, Math.floor(w / (2 << i))), Math.max(1, Math.floor(h / (2 << i)))], hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
    if (!this.rt) {
      this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, samples: 4, depthTexture: new THREE.DepthTexture(w, h) });
      this.mips = []; for (let i = 0; i < this.levels; i++) this.mips.push(new THREE.WebGLRenderTarget(...lv(i), o));
      this.aoA = new THREE.WebGLRenderTarget(hw, hh, o); this.aoB = new THREE.WebGLRenderTarget(hw, hh, o);
      this.qa = new THREE.WebGLRenderTarget(...lv(1), o); this.qb = new THREE.WebGLRenderTarget(...lv(1), o); // the legacy pass's quarter-size pair
    } else { this.rt.setSize(w, h); this.mips.forEach((m, i) => m.setSize(...lv(i))); this.aoA.setSize(hw, hh); this.aoB.setSize(hw, hh); this.qa.setSize(...lv(1)); this.qb.setSize(...lv(1)); }
    this.w = w; this.h = h;
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera, on, flash = 0) {
    const r = this.r;
    const world = PRE.fn ? PRE.fn(r, scene, camera) : false;
    if (!on) { r.setRenderTarget(null); r.render(scene, camera); return; }
    if (!this.rt) this.setSize();
    const q = world ? this.probeBegin() : null, ultra = QSTATE.ultra;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    const C = this.mCombine.uniforms;
    if (!world) { // not the world (the garage room): the pass as it was
      const B = this.mBrightL.uniforms, L = this.mBlurL.uniforms;
      const ss = Math.max(1, r.getPixelRatio() / Math.min(window.devicePixelRatio || 1, 2)); // round 2: the picture is drawn finer now; the glow keeps its size on the screen
      B.tex.value = this.rt.texture; B.texel.value.set(ss / this.w, ss / this.h); this.pass(this.mBrightL, this.qa);
      L.tex.value = this.qa.texture; L.dir.value.set(ss / this.qa.width, 0); this.pass(this.mBlurL, this.qb);
      L.tex.value = this.qb.texture; L.dir.value.set(0, ss / this.qa.height); this.pass(this.mBlurL, this.qa);
      C.scene.value = this.rt.texture; C.bloom.value = this.qa.texture; C.tAO.value = this.rt.texture; C.aoK.value = 0; C.strength.value = 0.7; C.flash.value = flash;
      this.pass(this.mCombine, null);
      return;
    }
    // contact shade
    C.strength.value = STRENGTH;
    if (this.ao && camera.isPerspectiveCamera) {
      const m = this.mAO[ultra ? 1 : 0], u = m.uniforms, ty = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1);
      u.tDepth.value = this.rt.depthTexture; u.uP.value.set(camera.near, camera.far, ty * camera.aspect, ty); u.texel.value.set(1 / this.w, 1 / this.h);
      this.pass(m, this.aoA);
      const b = this.mAOBlur.uniforms;
      b.tex.value = this.aoA.texture; b.dir.value.set(1 / this.aoA.width, 0); this.pass(this.mAOBlur, this.aoB);
      b.tex.value = this.aoB.texture; b.dir.value.set(0, 1 / this.aoA.height); this.pass(this.mAOBlur, this.aoA);
      C.tAO.value = this.aoA.texture; C.aoK.value = 0.85;
    } else { C.tAO.value = this.rt.texture; C.aoK.value = 0; }
    // the glow: bright parts at half size, down the chain, and summed back up
    const n = ultra ? this.levels : this.levels - 1, M = this.mips;
    this.mBright.uniforms.tex.value = this.rt.texture; this.mBright.uniforms.texel.value.set(1 / this.w, 1 / this.h);
    this.pass(this.mBright, M[0]);
    for (let i = 1; i < n; i++) { this.mDown.uniforms.tex.value = M[i - 1].texture; this.mDown.uniforms.texel.value.set(1 / M[i - 1].width, 1 / M[i - 1].height); this.pass(this.mDown, M[i]); }
    const ac = r.autoClear; r.autoClear = false;
    for (let i = n - 2; i >= 0; i--) { this.mUp.uniforms.tex.value = M[i + 1].texture; this.mUp.uniforms.texel.value.set(1 / M[i + 1].width, 1 / M[i + 1].height); this.pass(this.mUp, M[i]); }
    if (RAYS.on && camera.isPerspectiveCamera) { // 12-01: the shafts, where the sun's place is before the lens
      camera.getWorldDirection(_fw); const facing = _fw.dot(RAYS.dir);
      if (facing > 0.05) { _sv.copy(camera.position).addScaledVector(RAYS.dir, 1000).project(camera); const u = this.mRays.uniforms;
        u.tex.value = this.rt.texture; u.tDepth.value = this.rt.depthTexture; u.uSun.value.set(_sv.x * 0.5 + 0.5, _sv.y * 0.5 + 0.5); u.uCol.value.copy(RAYS.col); u.uK.value = RAYS.k * Math.min(1, (facing - 0.05) * 3) / STRENGTH;
        this.pass(this.mRays, M[0]); }
    }
    r.autoClear = ac;
    C.scene.value = this.rt.texture; C.bloom.value = M[0].texture; C.flash.value = flash;
    this.pass(this.mCombine, null);
    if (q) this.probeEnd(q);
  }
  // AUTO's question (quality.js): is there room on this GPU for ULTRA? Only one timer query can run at a time, so a
  // test's own (main.js gpuTimer) keeps this one off.
  probeBegin() {
    if (!QSTATE.probe || !this.tq) return null;
    const gl = this.r.getContext();
    if (gl.getQuery(this.tq.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return null;
    const q = gl.createQuery(); gl.beginQuery(this.tq.TIME_ELAPSED_EXT, q); return q;
  }
  probeEnd(q) {
    const gl = this.r.getContext(), E = this.tq; gl.endQuery(E.TIME_ELAPSED_EXT); this.pend.push(q);
    for (let i = this.pend.length - 1; i >= 0; i--) {
      const x = this.pend[i]; if (!gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE)) continue;
      if (!gl.getParameter(E.GPU_DISJOINT_EXT)) this.gpu.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(x); this.pend.splice(i, 1);
    }
    if (this.gpu.length < 150) return;
    const s = this.gpu.slice(30).sort((a, b) => a - b), med = s[s.length >> 1]; this.gpu.length = 0; this.lastProbe = med;
    if (med * Math.max(1.5, QSTATE.ultraX) <= ULTRA_ROOM) { if (QSTATE.promote) QSTATE.promote(med); }
    else if (++this.fails >= 4 && QSTATE.giveUp) QSTATE.giveUp(); // no room: stop asking (and stop timing)
  }
}
