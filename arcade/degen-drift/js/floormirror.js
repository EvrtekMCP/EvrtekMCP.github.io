// DEGEN DRIFT: the car mirrored in the garage room's floor (11-28 (6), Evrtek said yes to the 11-28 (5) idea: "the car
// mirrored in the floor ... high tier only"). The cars standing in the room (the garage's one, PICK YOUR RIDE's three)
// are drawn a second time, flipped about the turntable's top, into a half-size target of their own, with the same camera
// (so a pixel of it is where that pixel of the reflection belongs on the screen). A disc on each turntable shown then
// lays that picture over the steel, softened, faint, fading toward the turntable's edge, under the car (the car hides
// it where it stands in front, as the floor's depth decides). High tier only: below it nothing is drawn or kept.
// The flipped draw sees only the cars (a layer of their own; the room and the course are not drawn again), keeps the
// scene's fog (the cars' shaders are the ones the main draw compiled: no new program), and leaves out what lies on the
// floor with a car (its shadow, pools, underglow) and its additive lamp glows.
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';

export const MIRROR_LAYER = 5;
export const MIRROR = { k: 0.3, r0: 1.6, r1: 2.62, blur: 1.25 }; // strength; where it starts to fade and is gone (m); the soften, in texels

export class FloorMirror {
  constructor(discR) {
    this.rt = null; this.on = false;
    this.u = { map: { value: null }, inv: { value: new THREE.Vector2(1, 1) }, texel: { value: new THREE.Vector2(1, 1) }, k: { value: MIRROR.k }, r0: { value: MIRROR.r0 }, r1: { value: Math.min(MIRROR.r1, discR) }, blur: { value: MIRROR.blur } };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying float vR; void main() { vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 inv; uniform vec2 texel; uniform float k; uniform float r0; uniform float r1; uniform float blur; varying float vR;
        void main() {
          vec2 uv = gl_FragCoord.xy * inv, d = texel * blur;
          vec4 c = texture2D(map, uv) * 0.4 + (texture2D(map, uv + vec2(d.x, d.y)) + texture2D(map, uv + vec2(-d.x, d.y)) + texture2D(map, uv + vec2(d.x, -d.y)) + texture2D(map, uv + vec2(-d.x, -d.y))) * 0.15;
          float f = k * (1.0 - smoothstep(r0, r1, vR));
          if (c.a * f < 0.002) discard;
          gl_FragColor = vec4(c.rgb * f, c.a * f);
          #include <colorspace_fragment>
        }`,
    });
    this.mat.customProgramCacheKey = () => 'dd-room-mirror';
    this.geo = new THREE.CircleGeometry(discR, 48);
    this.overlays = [];
    this._v = new THREE.Vector2(); this._c = new THREE.Color();
  }
  // a disc for a turntable (it rides in the turntable's group, just over its top): y the top's height
  overlay(y) { const m = new THREE.Mesh(this.geo, this.mat); m.rotation.x = -Math.PI / 2; m.position.y = y + 0.003; m.renderOrder = 4; m.name = 'floor-mirror'; m.visible = false; this.overlays.push(m); return m; }
  // the flipped cars, drawn into the target. renderer, scene, camera: the main draw's; cars: the CarMeshes standing in
  // the room; planeY: the turntable's top (world)
  render(renderer, scene, camera, cars, planeY) {
    const r = renderer, s = r.getDrawingBufferSize(this._v), w = Math.max(1, Math.floor(s.x / 2)), h = Math.max(1, Math.floor(s.y / 2));
    if (!this.rt) { const ext = r.extensions; this.rt = new THREE.WebGLRenderTarget(w, h, { type: ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true }); } // (half float keeps a lamp's glow over 1; post.js's rule)
    else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    this.u.map.value = this.rt.texture; this.u.inv.value.set(1 / s.x, 1 / s.y); this.u.texel.value.set(1 / w, 1 / h);
    const off = [], shown = cars.filter((m) => m && m.group.visible);
    for (const m of shown) {
      const g = m.group;
      g.traverse((o) => { if (o.isMesh) o.layers.enable(MIRROR_LAYER); });
      for (const o of [m.shadow, m.pool, m.glow, m.halo, m.flame, m.wet]) if (o) { o.layers.disable(MIRROR_LAYER); }
      g.userData.y = g.position.y; g.position.y = 2 * planeY - g.position.y; g.scale.y = -1; g.updateMatrixWorld(true);
      off.push(g);
    }
    const prev = r.getRenderTarget(), cc = r.getClearColor(this._c), ca = r.getClearAlpha(), mask = camera.layers.mask, auto = scene.matrixWorldAutoUpdate;
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false);
    if (off.length) {
      camera.layers.set(MIRROR_LAYER); scene.matrixWorldAutoUpdate = false;
      const ac = r.autoClear; r.autoClear = false;
      r.render(scene, camera);
      r.autoClear = ac; camera.layers.mask = mask; scene.matrixWorldAutoUpdate = auto;
    }
    r.setClearColor(cc, ca); r.setRenderTarget(prev);
    for (const g of off) { g.position.y = g.userData.y; g.scale.y = 1; g.updateMatrixWorld(true); }
  }
  // the discs shown (high tier, in the room) or not; off, the target is let go (a tier change makes it again when needed)
  show(on) { this.on = on; for (const o of this.overlays) o.visible = false; if (!on && this.rt) { this.rt.dispose(); this.rt = null; } }
  dispose() { if (this.rt) this.rt.dispose(); this.rt = null; this.geo.dispose(); this.mat.dispose(); }
}
