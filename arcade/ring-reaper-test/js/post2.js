// RING REAPER 0.7.0: the new look's post pass (gfx.js). post.js stays exactly as 0.6.4 drew it, for the old look.
// The scene renders into a half-float target, so light brighter than white survives to be tone mapped and to bloom.
//  - BLOOM (the high tier): a soft-knee bright pass at half size, then a chain of five halvings and back up (the dual
//    Kawase filter: five taps down, eight up, each level added into the next), so a glow has a tight core and a wide
//    soft skirt. Ten small passes; the largest is a quarter of the screen.
//  - COMBINE: the picture plus its bloom, exposure, the tone curve (gfx.js: ACES on the brightest channel, so the colour
//    code keeps its hues), the galaxy's gentle grade, a vignette, a faint chromatic fringe at the corners and a fine
//    moving grain (the high tier only), GREED's heat, and 0.4.0's lenses, as post.js does them.
// Below the high tier a desktop keeps this path with the bloom, fringe and grain off (no shader recompiles when the
// tier drops mid-run); a phone never comes here (main.js: three's own tone mapping, and a CSS vignette).
import * as THREE from '../vendor/three/three.module.min.js?v=0.7.2';
import { TONE_GLSL } from './gfx.js?v=0.7.2';

const VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const PRE = `uniform sampler2D tex; uniform vec2 texel; uniform vec4 knee; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tex, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(tex, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tex, vUv + texel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(24.0));
  float br = max(c.r, max(c.g, c.b));
  float rq = clamp(br - knee.y, 0.0, knee.z); rq = knee.w * rq * rq;
  gl_FragColor = vec4(c * max(rq, br - knee.x) / max(br, 1e-4), 1.0);
}`;
const DOWN = `uniform sampler2D tex; uniform vec2 hp; varying vec2 vUv;
void main() {
  vec3 s = texture2D(tex, vUv).rgb * 4.0;
  s += texture2D(tex, vUv - hp).rgb + texture2D(tex, vUv + hp).rgb;
  s += texture2D(tex, vUv + vec2(hp.x, -hp.y)).rgb + texture2D(tex, vUv - vec2(hp.x, -hp.y)).rgb;
  gl_FragColor = vec4(s * 0.125, 1.0);
}`;
const UP = `uniform sampler2D tex; uniform vec2 hp; uniform float k; varying vec2 vUv;
void main() {
  vec3 s = texture2D(tex, vUv + vec2(-hp.x * 2.0, 0.0)).rgb + texture2D(tex, vUv + vec2(hp.x * 2.0, 0.0)).rgb;
  s += texture2D(tex, vUv + vec2(0.0, hp.y * 2.0)).rgb + texture2D(tex, vUv + vec2(0.0, -hp.y * 2.0)).rgb;
  s += (texture2D(tex, vUv + vec2(-hp.x, hp.y)).rgb + texture2D(tex, vUv + vec2(hp.x, hp.y)).rgb
      + texture2D(tex, vUv + vec2(hp.x, -hp.y)).rgb + texture2D(tex, vUv + vec2(-hp.x, -hp.y)).rgb) * 2.0;
  gl_FragColor = vec4(s * (k / 12.0), 1.0);
}`;
const COMBINE = `uniform sampler2D scene; uniform sampler2D bloom; uniform float strength; uniform float heat; uniform vec4 lens[4]; uniform float aspect;
uniform float exposure; uniform float ca; uniform float grain; uniform float vig; uniform float time; uniform vec3 lift; uniform vec3 gain; uniform vec2 res;
varying vec2 vUv;
${TONE_GLSL}
float gfxHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main() {
  vec2 uv = vUv;
  for (int i = 0; i < 4; i++) {
    vec4 L = lens[i]; if (L.z <= 0.0) continue;
    vec2 d = (uv - L.xy) * vec2(aspect, 1.0); float r = length(d);
    if (r < L.z && r > 1e-4) { float f = 1.0 - r / L.z; uv -= d / r * L.w * L.z * f * f * vec2(1.0 / aspect, 1.0); }
  }
  vec2 d = vUv - 0.5; float r2 = dot(d, d);
  vec3 c;
  if (ca > 0.0) {
    vec2 off = d * r2 * ca;
    c = vec3(texture2D(scene, uv - off).r, texture2D(scene, uv).g, texture2D(scene, uv + off).b);
  } else c = texture2D(scene, uv).rgb;
  if (strength > 0.0) c += texture2D(bloom, uv).rgb * strength;
  c = gfxTone(c * exposure);
  float v = 1.0 - r2 * (vig + heat * 0.8);
  c *= v * v;
  c += vec3(0.25, 0.02, 0.06) * heat * r2 * 2.0;
  c = clamp(c, 0.0, 1.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  c = lift + c * (gain - lift); // the galaxy's grade, on the encoded picture (a lift in light would turn every black navy)
  if (grain > 0.0) c += (gfxHash(vUv * res + fract(time) * 97.0) - 0.5) * grain;
  gl_FragColor = vec4(c, 1.0);
}`;

const LEVELS = 5;
export class Post2 {
  constructor(renderer) {
    this.renderer = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    const mk = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false }, extra));
    this.mPre = mk(PRE, { tex: { value: null }, texel: { value: new THREE.Vector2() }, knee: { value: new THREE.Vector4() } });
    this.mDown = mk(DOWN, { tex: { value: null }, hp: { value: new THREE.Vector2() } });
    this.mUp = mk(UP, { tex: { value: null }, hp: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    this.mCombine = mk(COMBINE, {
      scene: { value: null }, bloom: { value: null }, strength: { value: 0.55 }, heat: { value: 0 }, lens: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, aspect: { value: 1 },
      exposure: { value: 0.92 }, ca: { value: 0.0 }, grain: { value: 0 }, vig: { value: 0.95 }, time: { value: 0 },
      lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, res: { value: new THREE.Vector2(1, 1) },
    });
    this.threshold = 1.0; this.softKnee = 0.5;
    const caps = renderer.capabilities, ext = renderer.extensions;
    // half float wherever it can be drawn into (every desktop WebGL2); else 8-bit, which still tone maps and blooms
    this.type = caps.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float')) ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = null; this.mips = [];
  }
  setSize(renderer) {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, s.x), h = Math.max(1, s.y);
    if (!this.rt) {
      this.rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
      for (let i = 0; i < LEVELS; i++) this.mips.push(new THREE.WebGLRenderTarget(1, 1, { type: this.type, depthBuffer: false }));
    } else this.rt.setSize(w, h);
    let mw = w, mh = h;
    for (const m of this.mips) { mw = Math.max(1, Math.floor(mw / 2)); mh = Math.max(1, Math.floor(mh / 2)); m.setSize(mw, mh); }
    this.w = w; this.h = h;
    const U = this.mCombine.uniforms; U.aspect.value = w / h; U.res.value.set(w, h);
  }
  lens(list) { const U = this.mCombine.uniforms.lens.value; for (let i = 0; i < 4; i++) { const q = list[i]; if (q) U[i].set(q[0], q[1], q[2], q[3]); else U[i].set(0, 0, 0, 0); } }
  grade(G) { const U = this.mCombine.uniforms; U.lift.value.set(...G.lift); U.gain.value.set(...G.gain); }
  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.scene, this.cam); }
  // tier: 2 the whole pass; below it, the tone curve and the vignette only
  render(scene, camera, tier, heat, time) {
    const r = this.renderer, U = this.mCombine.uniforms, full = tier >= 2;
    if (!this.rt) this.setSize(r);
    r.setRenderTarget(this.rt); r.render(scene, camera);
    if (full) {
      const t = this.threshold, k = t * this.softKnee + 1e-5;
      this.mPre.uniforms.tex.value = this.rt.texture; this.mPre.uniforms.texel.value.set(1 / this.w, 1 / this.h); this.mPre.uniforms.knee.value.set(t, t - k, 2 * k, 0.25 / k);
      this.pass(this.mPre, this.mips[0]);
      for (let i = 1; i < LEVELS; i++) {
        const src = this.mips[i - 1]; this.mDown.uniforms.tex.value = src.texture; this.mDown.uniforms.hp.value.set(0.5 / src.width, 0.5 / src.height);
        this.pass(this.mDown, this.mips[i]);
      }
      // back up: each level adds its upsampled smaller neighbour (the target keeps what it holds: additive blending)
      for (let i = LEVELS - 1; i > 0; i--) {
        const src = this.mips[i]; this.mUp.uniforms.tex.value = src.texture; this.mUp.uniforms.hp.value.set(0.5 / src.width, 0.5 / src.height); this.mUp.uniforms.k.value = 0.7;
        this.quad.material = this.mUp; r.setRenderTarget(this.mips[i - 1]); r.autoClear = false; r.render(this.scene, this.cam); r.autoClear = true;
      }
      U.bloom.value = this.mips[0].texture; U.strength.value = 0.5; U.ca.value = 0.006; U.grain.value = 0.016;
    } else { U.strength.value = 0; U.ca.value = 0; U.grain.value = 0; }
    U.scene.value = this.rt.texture; U.heat.value = heat; U.time.value = time;
    this.pass(this.mCombine, null);
  }
}
