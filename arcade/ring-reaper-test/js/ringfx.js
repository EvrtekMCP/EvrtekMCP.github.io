// RING REAPER 0.7.0: the rings in the new look (gfx.js). Size, place and catch are the kinds' own and do not change; this
// only draws over them, and draws nothing with the look off.
//  - A SHEATH of energy round the amber hoop: a glow brightest at its edges (fresnel), bands of light running round it,
//    a slow pulse; and, inside the hoop, a faint sheen that ripples inward (the middle stays clear: it is where you fly).
//    Both fade into the haze with distance, as the hoop does.
//  - TAKEN: the sheath flashes white-gold and a shock ring opens out round the ship from where the ring was (it lives
//    on its own, so it outlasts the ring's 0.16 s).
//  - MISSED: the hoop goes dull, the sheath turns cold grey and gutters out, and it sheds a few grey sparks.
//  - Kalakar's band (art/gfx-v2 ring-energy, DIRECTION.md: twice round the ring, scrolling about 0.35 a second, times 1.6),
//    shimmered by her ring-noise running the other way, runs in the sheath once loaded; until then a drawn band does.
import * as THREE from '../vendor/three/three.module.min.js?v=0.8.2';
import { GFX, ART } from './gfx.js?v=0.8.2';
import { FOG_NEAR, FOG_FAR } from './space.js?v=0.8.2';

const SHEATH_VS = `varying vec3 vN; varying vec3 vV; varying float vA; varying vec2 vUv;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vA = atan(position.y, position.x); vUv = uv; gl_Position = projectionMatrix * mv; }`;
const SHEATH_FS = `uniform vec3 col; uniform float time; uniform float op; uniform float pass; uniform float seed; uniform sampler2D map; uniform float useMap; uniform sampler2D noise; uniform float useNoise;
varying vec3 vN; varying vec3 vV; varying float vA; varying vec2 vUv;
void main() {
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float halo = pow(f, 2.0);
  float band = useMap > 0.5
    ? texture2D(map, vec2(vUv.x * 2.0 - time * 0.35 + seed, vUv.y)).r * 1.6 * (useNoise > 0.5 ? 0.7 + 0.6 * texture2D(noise, vec2(vUv.x * 3.0 + time * 0.22, vUv.y * 0.5 - time * 0.1)).r : 1.0)
    : (0.5 + 0.5 * sin(vA * 7.0 - time * 6.0 + seed)) * (0.55 + 0.45 * sin(vA * 3.0 + time * 2.3 + seed * 2.0));
  float pulse = 0.86 + 0.14 * sin(time * 5.0 + seed);
  vec3 c = col * halo * (0.4 + 0.75 * band) * pulse;
  c = mix(c, vec3(1.0, 0.93, 0.75) * (halo * 2.4 + 0.25), pass);
  gl_FragColor = vec4(c * op, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const SHEEN_VS = `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHEEN_FS = `uniform vec3 col; uniform float time; uniform float op; uniform float pass; varying vec2 vP;
void main() {
  float r = length(vP);
  float a = smoothstep(0.75, 1.5, r); a *= a;
  float rip = 0.65 + 0.35 * sin(r * 11.0 + time * 9.0);
  vec3 c = mix(col * a * rip * 0.16, vec3(1.0, 0.95, 0.8) * a * 0.35, pass);
  gl_FragColor = vec4(c * op, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

let sheathGeo, sheenGeo, sheathMat, sheenMat, burstGeo, scene0 = null;
const bursts = [];
const GOLD = new THREE.Color(0xffc23a), COLD = new THREE.Color(0x5c6078), DULL = 0x7a6440;
const fogK = (z) => { const d = -z; return d <= FOG_NEAR ? 1 : d >= FOG_FAR ? 0 : 1 - (d - FOG_NEAR) / (FOG_FAR - FOG_NEAR); };

export const RingFX = {
  // once per kind's init (it is idempotent): the shared shapes and the shock rings' pool
  init(api) {
    if (sheathGeo) return;
    scene0 = api.scene;
    sheathGeo = new THREE.TorusGeometry(1.6, 0.36, 10, 56);
    sheenGeo = new THREE.RingGeometry(0.7, 1.5, 48, 1);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    sheathMat = new THREE.ShaderMaterial(Object.assign({ vertexShader: SHEATH_VS, fragmentShader: SHEATH_FS,
      uniforms: { col: { value: GOLD.clone() }, time: { value: 0 }, op: { value: 1 }, pass: { value: 0 }, seed: { value: 0 }, map: { value: null }, useMap: { value: 0 }, noise: { value: null }, useNoise: { value: 0 } } }, add));
    sheenMat = new THREE.ShaderMaterial(Object.assign({ vertexShader: SHEEN_VS, fragmentShader: SHEEN_FS, side: THREE.DoubleSide,
      uniforms: { col: { value: GOLD.clone() }, time: { value: 0 }, op: { value: 1 }, pass: { value: 0 } } }, add));
    burstGeo = new THREE.TorusGeometry(1.6, 0.045, 6, 64);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.material.userData.gfxGlow = 1.6; m.visible = false; m.frustumCulled = false; scene0.add(m);
      bursts.push({ m, t: 1, life: 0.3, s: 1 });
    }
  },
  // add the sheath and the sheen to a ring's group; base is the hoop's own material (it goes dull on a miss)
  attach(group, base, size = 1) {
    const sheath = new THREE.Mesh(sheathGeo, sheathMat.clone()), sheen = new THREE.Mesh(sheenGeo, sheenMat.clone());
    sheath.scale.setScalar(size); sheen.scale.setScalar(size);
    sheath.material.uniforms.seed.value = Math.random() * 6.28;
    sheath.visible = sheen.visible = false; sheath.renderOrder = 1; sheen.renderOrder = 1;
    group.add(sheath, sheen);
    group.userData.fx = { sheath, sheen, base, size };
    return group.userData.fx;
  },
  // every frame, after the kind has set its own look. dur: the kind's take animation (s)
  look(e, dt, dur = 0.16) {
    const fx = e.obj && e.obj.userData.fx; if (!fx) return;
    const on = GFX.on;
    fx.sheath.visible = fx.sheen.visible = on;
    if (!on) return;
    const t = (e.t || 0), S = fx.sheath.material.uniforms, H = fx.sheen.material.uniforms;
    const pass = e.anim > 0 ? Math.min(1, e.anim / dur) : 0, behind = e.z > 0 ? Math.max(0, 1 - e.z / 4) : 1;
    let op = fogK(e.z) * behind;
    if (e.miss > 0) {
      e.miss += dt; const k = Math.min(1, e.miss / 0.3);
      S.col.value.copy(GOLD).lerp(COLD, Math.min(1, k * 2.5));
      op *= (1 - k) * (0.6 + 0.4 * Math.random());
      H.op.value = 0;
      if (fx.base) fx.base.color.setHex(DULL);
    } else {
      S.col.value.copy(GOLD);
      H.op.value = op * (1 - pass);
    }
    S.time.value = t; H.time.value = t;
    S.pass.value = pass; H.pass.value = pass;
    S.op.value = op * (pass > 0 ? 1 - pass * pass : 1) * (1 + pass * 1.5);
    S.map.value = ART.ring; S.useMap.value = ART.ring ? 1 : 0; S.noise.value = ART.ringNoise; S.useNoise.value = ART.ringNoise ? 1 : 0;
  },
  // the ring was taken: a shock ring runs out from it
  pass(e, size = 1) {
    if (!GFX.on || !scene0) return;
    const b = bursts.find((q) => q.t >= q.life) || bursts[0];
    b.t = 0; b.s = size; b.m.position.set(e.x, e.y, e.z); b.m.rotation.z = Math.random() * 6.28; b.m.visible = true;
  },
  // the ring was missed: it gutters (look() does the colours) and sheds grey sparks
  miss(e, api) {
    e.miss = 0.001;
    if (!GFX.on) return;
    api.game.burst(e.x, e.y, Math.min(0, e.z), 10, { speed: 6, life: 0.35, s0: 0.5, r: 0.55, g: 0.58, b: 0.75, a: 0.6, carry: 1, flatZ: 0.3, spr: 1 });
  },
  // shown for the loading screen's shader compile (main.js), then hidden again
  warm() { if (!bursts.length) return () => {}; const m = bursts[0].m, was = m.visible; m.visible = true; return () => { m.visible = was; }; },
  // every frame (main.js): the shock rings stream back with the track and fade
  update(dt, v) {
    for (const b of bursts) {
      if (b.t >= b.life) { b.m.visible = false; continue; }
      b.t += dt; const k = Math.min(1, b.t / b.life), e = 1 - (1 - k) * (1 - k);
      // it stays on the ship's plane (where the ring was taken) and opens round the ship as it fades
      b.m.position.z += v * dt * 0.08;
      b.m.scale.setScalar(b.s * (1.05 + 0.45 * e));
      b.m.material.opacity = (1 - k) * (1 - k) * 0.4;
      b.m.visible = GFX.on && b.m.position.z < 8;
    }
  },
};
