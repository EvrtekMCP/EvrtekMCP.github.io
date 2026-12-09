// RING REAPER 0.7.0: the new look's sky layers (gfx.js), over the painted sky backdrop.js has always drawn. Two shells
// inside it, each turning at its own rate as the ship flies, so the sky has depth:
//  - THE NEBULA: domain-warped noise in the look's own gas colours, laced with bright filaments and knots, gathered on
//    the look's band. Each galaxy has its style (gfx.js GRADE: the Reach's classic wisps, the Deep's soft billows, the
//    Unmade's long drawn threads). It is drawn ONCE per look into a texture on the GPU (backdrop.js prepare, on the
//    loading screen), so a frame only reads a texture. The two looks cross-fade with the sky.
//  - THE FAR STARS: sharp points with a slow twinkle and a range of star colours, dimmed and tinted by the look
//    (starGlow, starTint), drifting a touch faster than the nebula.
//  - KALAKAR'S SKIES (art/gfx-v2, DIRECTION.md "structure from the picture, colour from the look"): once her galaxy's
//    mask and starfield have loaded, each look's whole sky is composed from them instead, in the look's own colours:
//    rgb = sky[0] + gas * 0.75 * (R sky[1] + G sky[2] + B sky[3]) + stars * starTint * starGlow, the mask shifted for
//    the look's band, mirrored about straight ahead (u = 0.75) on every other level. That picture replaces the painted
//    sky outright (backdrop.js), and the nebula shell stands down for it; the far stars stay, for the parallax.
// The low tier keeps only the far stars, fewer of them, and the painted sky.
import * as THREE from '../vendor/three/three.module.min.js?v=0.8.1';
import { rng } from './util.js?v=0.8.1';
import { gradeOf, ART } from './gfx.js?v=0.8.1';

const QUAD_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const NEB_FS = `precision highp float;
uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform float band; uniform float gas; uniform float seed;
uniform float warp; uniform float ridge; uniform float stretch; uniform float scale; uniform float bright; uniform float knots;
varying vec2 vUv;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int oct) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
void main() {
  float phi = vUv.x * 6.2831853, th = (1.0 - vUv.y) * 3.1415927;
  vec3 d = vec3(-cos(phi) * sin(th), cos(th), sin(phi) * sin(th));
  float by = cos(3.1415927 * band);
  float bm = exp(-pow((d.y - by) / 0.46, 2.0));
  vec3 p = d * scale; p.y *= stretch; p += seed;
  vec3 q = vec3(fbm(p, 4), fbm(p + vec3(5.2, 1.3, 2.8), 4), fbm(p + vec3(1.7, 9.2, 3.1), 4));
  float n = fbm(p + warp * (q - 0.5) * 2.0, 5);
  float rr = 1.0 - abs(2.0 * fbm(p * 2.2 + q * 1.5, 5) - 1.0); rr = rr * rr * rr * rr;
  float dens = smoothstep(0.38, 0.78, n) * bm;
  vec3 col = mix(c1, c2, smoothstep(0.35, 0.65, q.x));
  col = mix(col, c3, smoothstep(0.45, 0.75, q.y) * 0.6);
  vec3 o = col * dens * 0.55;
  o += mix(c3, vec3(1.0), 0.35) * rr * smoothstep(0.3, 0.7, n) * bm * ridge * 0.5;
  float kn = fbm(p * 5.0 + 3.0, 4); kn = pow(max(kn - 0.45, 0.0) * 3.0, 4.0);
  o += mix(c1, vec3(1.0), 0.5) * kn * dens * knots * 0.6;
  gl_FragColor = vec4(o * gas * bright, 1.0);
}`;
// Kalakar's recipe, in her (sRGB) values; written linear, because the target stores sRGB and encodes on the way in
const SKY_FS = `precision highp float;
uniform sampler2D mask; uniform sampler2D stars; uniform vec3 b0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
uniform float k; uniform float band; uniform float mirror; uniform vec3 tint; uniform float glow;
varying vec2 vUv;
void main() {
  float u = mirror > 0.5 ? 1.5 - vUv.x : vUv.x;
  vec3 m = texture2D(mask, vec2(u, vUv.y + band - 0.5)).rgb;
  float s = texture2D(stars, vec2(u, vUv.y)).r;
  vec3 c = clamp(b0 + k * (m.r * c1 + m.g * c2 + m.b * c3) + s * tint * glow, 0.0, 1.0);
  gl_FragColor = vec4(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), 1.0);
}`;
const SHELL_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHELL_FS = `uniform sampler2D a; uniform sampler2D b; uniform float k; uniform float op; varying vec2 vUv;
void main() { vec3 c = mix(texture2D(a, vUv).rgb, texture2D(b, vUv).rgb, k) * op; gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const STAR_VS = `attribute float aSize; attribute vec3 aCol; attribute float aPh;
uniform float uTime; uniform float uPx; uniform float uK; uniform vec3 uTint; varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.72 + 0.28 * sin(uTime * (0.8 + aPh * 2.4) + aPh * 61.0);
  vC = aCol * uTint * (tw * uK);
  gl_PointSize = aSize * uPx;
  gl_Position = projectionMatrix * mv;
}`;
const STAR_FS = `varying vec3 vC;
void main() {
  vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
  float a = pow(max(0.0, 1.0 - r), 2.4) + max(0.0, 1.0 - abs(q.x) * 14.0) * max(0.0, 1.0 - r) * 0.35 + max(0.0, 1.0 - abs(q.y) * 14.0) * max(0.0, 1.0 - r) * 0.35;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vC * a, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
const tmpC = new THREE.Color();
// 'rgba(255,79,216,A)' -> a linear Color
function cssColor(s) {
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(s || '');
  return m ? new THREE.Color().setRGB(+m[1] / 255, +m[2] / 255, +m[3] / 255, THREE.SRGBColorSpace) : new THREE.Color(s || '#000');
}
export function gasOf(L) { return cssColor(L.sky && L.sky[1]); }
// '#0a0418' or 'rgba(255,79,216,A)' -> its sRGB values, 0..1, as written (Kalakar's recipe works in them)
function srgbOf(s, v = new THREE.Vector3()) {
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(s || '');
  if (m) return v.set(+m[1] / 255, +m[2] / 255, +m[3] / 255);
  const h = /^#([0-9a-f]{6})$/i.exec(s || ''); if (!h) return v.set(0, 0, 0);
  const n = parseInt(h[1], 16); return v.set((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
}

export class Sky2 {
  constructor(scene, tier) {
    this.scene = scene; this.tier = tier; this.tex = {}; this.on = false;
    const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false };
    if (tier > 0) {
      this.shellMat = new THREE.ShaderMaterial(Object.assign({ vertexShader: SHELL_VS, fragmentShader: SHELL_FS, side: THREE.BackSide, toneMapped: true,
        uniforms: { a: { value: black }, b: { value: black }, k: { value: 0 }, op: { value: 1 } } }, add));
      this.shell = new THREE.Mesh(new THREE.SphereGeometry(880, 48, 24), this.shellMat);
      this.shell.renderOrder = -8; this.shell.frustumCulled = false; this.shell.visible = false; scene.add(this.shell);
      this.genMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: NEB_FS, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, band: { value: 0.5 }, gas: { value: 1 }, seed: { value: 0 },
          warp: { value: 1 }, ridge: { value: 0.5 }, stretch: { value: 1 }, scale: { value: 1.6 }, bright: { value: 1 }, knots: { value: 0.5 } } });
      this.skyMat = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: SKY_FS, depthTest: false, depthWrite: false, toneMapped: false,
        uniforms: { mask: { value: black }, stars: { value: black }, b0: { value: new THREE.Vector3() }, c1: { value: new THREE.Vector3() }, c2: { value: new THREE.Vector3() }, c3: { value: new THREE.Vector3() },
          k: { value: 0.5 }, band: { value: 0.5 }, mirror: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, glow: { value: 1 } } });
      this.genScene = new THREE.Scene(); this.genQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.genMat); this.genQuad.frustumCulled = false; this.genScene.add(this.genQuad);
      this.genCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    // the far stars
    const n = [700, 1500, 2400][tier], R = rng(808);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
    const temps = [[0.7, 0.8, 1.0], [0.85, 0.9, 1.0], [1, 1, 1], [1, 0.93, 0.82], [1, 0.82, 0.66]];
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * 860; pos[i * 3 + 1] = u * 860; pos[i * 3 + 2] = Math.sin(a) * s * 860;
      const b = Math.pow(R(), 2.6), t = temps[Math.floor(R() * temps.length)];
      col[i * 3] = t[0] * (0.25 + 0.75 * b); col[i * 3 + 1] = t[1] * (0.25 + 0.75 * b); col[i * 3 + 2] = t[2] * (0.25 + 0.75 * b);
      size[i] = 1.6 + 4.2 * b * b + (b > 0.9 ? 3 : 0); ph[i] = R();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    this.starMat = new THREE.ShaderMaterial(Object.assign({ vertexShader: STAR_VS, fragmentShader: STAR_FS,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uK: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } } }, add));
    this.stars = new THREE.Points(g, this.starMat); this.stars.renderOrder = -7; this.stars.frustumCulled = false; this.stars.visible = false;
    scene.add(this.stars);
    this.starK = 1;
  }
  // draw a look's sky once (key: level:look): Kalakar's, composed, when her galaxy's set is here (full: it is the whole
  // sky); else the nebula layer. variant: the level's number (odd levels mirror her picture)
  make(key, L, g, renderer, variant = 0) {
    if (!this.genMat || this.tex[key]) return;
    const art = !!(ART.mask[g] && ART.stars[g]);
    if (art) {
      const S = this.skyMat.uniforms;
      S.mask.value = ART.mask[g]; S.stars.value = ART.stars[g];
      srgbOf(L.sky[0], S.b0.value); srgbOf(L.sky[1], S.c1.value); srgbOf(L.sky[2], S.c2.value); srgbOf(L.sky[3], S.c3.value);
      S.k.value = (L.gas ?? 1) * 0.75; S.band.value = L.band ?? 0.5; S.mirror.value = variant % 2;
      if (L.starTint !== undefined) srgbOf('#' + L.starTint.toString(16).padStart(6, '0'), S.tint.value); else S.tint.value.set(1, 1, 1);
      S.glow.value = L.starGlow ?? 1;
      this.genQuad.material = this.skyMat;
    } else {
      const G = gradeOf(g).neb, U = this.genMat.uniforms;
      U.c1.value.copy(cssColor(L.sky[1])); U.c2.value.copy(cssColor(L.sky[2])); U.c3.value.copy(cssColor(L.sky[3]));
      U.band.value = L.band ?? 0.5; U.gas.value = L.gas ?? 0.7; U.seed.value = ((L.seed ?? key.length * 37) % 97) * 1.37;
      U.warp.value = G.warp; U.ridge.value = G.ridge; U.stretch.value = G.stretch; U.scale.value = G.scale; U.bright.value = G.bright; U.knots.value = G.knots;
      this.genQuad.material = this.genMat;
    }
    const w = this.tier >= 2 ? 2048 : 1024, rt = new THREE.WebGLRenderTarget(w, w / 2, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.colorSpace = THREE.SRGBColorSpace; // stored sRGB: no banding in the dark gas
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(rt); renderer.render(this.genScene, this.genCam); renderer.setRenderTarget(was);
    rt.full = art;
    this.tex[key] = rt;
  }
  // Kalakar's composed sky for a look, if it has one (backdrop.js puts it on the sky sphere)
  skyOf(key) { const R = this.tex[key]; return R && R.full ? R.texture : null; }
  // free every look but this level's (and any texture still on show, the sky sphere's too, passed in)
  keep(prefix, also = []) {
    const live = new Set([this.shellMat && this.shellMat.uniforms.a.value, this.shellMat && this.shellMat.uniforms.b.value, ...also]);
    for (const k of Object.keys(this.tex)) if (!k.startsWith(prefix) && !live.has(this.tex[k].texture)) { this.tex[k].dispose(); delete this.tex[k]; }
  }
  // forget every drawn sky (Kalakar's arrived: they are drawn again from hers)
  reset() { for (const k of Object.keys(this.tex)) this.tex[k].dispose(); this.tex = {}; }
  setOn(on) { this.on = on; if (this.shell) this.shell.visible = on; this.stars.visible = on; }
  // a new look: at once (a cut), or faded in over the sky's own 2.5 s
  setLook(key, L, instant) {
    this.L = L;
    if (!this.shellMat) return;
    const R = this.tex[key], t = R && !R.full ? R.texture : black, U = this.shellMat.uniforms;
    if (instant) { U.a.value = t; U.b.value = t; U.k.value = 0; this.fading = false; }
    else { U.b.value = t; U.k.value = 0; this.fading = true; }
  }
  update(dt, dist, cam, fade, time, px) {
    if (!this.on) return;
    if (this.shell) {
      this.shell.position.copy(cam.position);
      this.shell.rotation.y = dist * 0.000024 + 0.35;
      const U = this.shellMat.uniforms;
      if (this.fading) { U.k.value = fade; if (fade >= 1) { U.a.value = U.b.value; U.k.value = 0; this.fading = false; } }
      this.shell.visible = U.a.value !== black || U.b.value !== black; // (nothing to add under Kalakar's skies)
    }
    this.stars.position.copy(cam.position);
    this.stars.rotation.y = dist * 0.000034; this.stars.rotation.x = 0.2;
    const L = this.L, want = L ? (L.starGlow ?? 1) : 1;
    this.starK += (want - this.starK) * (1 - Math.exp(-dt * 1.5));
    const S = this.starMat.uniforms;
    S.uTime.value = time; S.uPx.value = px; S.uK.value = this.starK;
    if (L && L.starTint !== undefined) S.uTint.value.lerp(tmpC.setHex(L.starTint), 1 - Math.exp(-dt * 1.5)); else S.uTint.value.lerp(tmpC.setRGB(1, 1, 1), 1 - Math.exp(-dt * 1.5));
  }
}
