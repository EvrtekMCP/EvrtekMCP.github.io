// DEGEN DRIFT: the mirror under a wet road (11-30, ruling 54: "wet patches reflecting the neon"). Before the picture
// is drawn the world is drawn once more from the eye's mirror image under the road's plane, into a small target the
// road's shader reads wherever it is wet (world.js). What goes into it is the world's own choice per object
// (userData.mirror): 1 the things that glow (towers, signs, lamps, the sky) on every tier that has it, 2 the rest of
// the standing world on high and up, and there the car too (round 2). Never the road, the land or what lies on them.
//   medium: a quarter of the picture's width and height, the lights only (a phone's GPU hardly notices);
//   high:   half; ultra: half of its larger picture. The levels of blur are the target's own mipmaps.
// The clip plane is the road's plane (the projection's near plane laid on it), so nothing under the road shows.
// Below the high tier the screen takes sRGB and a target takes linear light, which is another program for the same
// material; flipping one material between the two every frame costs a program look-up each time (reflect.js found it),
// so there every mirrored material has a twin of its own (the same shader, the very same uniforms).
import * as THREE from '../vendor/three/three.module.min.js?v=1.2.8';

const N = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(), view = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), cw = new THREE.Vector3(), rot = new THREE.Matrix4();
const plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), size = new THREE.Vector2();

export class Planar {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = true;
    this.matrix = new THREE.Matrix4(); this.rt = null; this.twins = new Map(); this.sw = []; this.vis = [];
  }
  target(renderer, w, h) {
    if (this.rt && this.rt.width === w && this.rt.height === h) return this.rt;
    if (this.rt) this.rt.dispose();
    const ext = renderer.extensions, type = ext.has('EXT_color_buffer_half_float') || ext.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    return this.rt;
  }
  twin(m) {
    let t = this.twins.get(m);
    if (!t) { const u = m.uniforms; if (u) m.uniforms = {}; t = m.clone(); if (u) { m.uniforms = u; t.uniforms = u; } t.onBeforeCompile = m.onBeforeCompile; this.twins.set(m, t); }
    return t;
  }
  // root: the world's group; y: the plane's height; level: 1 the lights only, 2 the standing world; scale: the
  // target's share of the picture; twins: the screen takes sRGB (below the high tier)
  render(renderer, scene, camera, root, { y = 0, level = 1, scale = 0.25, twins = false } = {}) {
    renderer.getDrawingBufferSize(size);
    const rt = this.target(renderer, Math.max(8, Math.round(size.x * scale)), Math.max(8, Math.round(size.y * scale))), cam = this.cam;
    // the eye's mirror image (three's Reflector, for a level plane at y)
    P0.set(0, y, 0); camera.updateMatrixWorld();
    cw.setFromMatrixPosition(camera.matrixWorld); view.subVectors(P0, cw).reflect(N).negate().add(P0);
    rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cw);
    tgt.subVectors(P0, look).reflect(N).negate().add(P0);
    cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); cam.lookAt(tgt);
    cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // the near plane laid on the road's (Lengyel's oblique frustum), a hand's width under it
    plane.setFromNormalAndCoplanarPoint(N, P0.set(0, y - 0.03, 0)).applyMatrix4(cam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = cam.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
    clip.multiplyScalar(2 / clip.dot(q));
    pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
    // only what the world marked for the mirror
    const vis = this.vis, sw = this.sw; vis.length = 0; sw.length = 0;
    for (const o of scene.children) if (o !== root && o.visible && !(o.userData.mirror && o.userData.mirror <= level)) { vis.push(o); o.visible = false; } // (round 2: the car is marked 2)
    for (const o of root.children) {
      if (!o.visible) continue;
      if ((o.userData.mirror || 0) === 0 || o.userData.mirror > level) { vis.push(o); o.visible = false; continue; }
      if (twins && o.material && !Array.isArray(o.material)) { sw.push(o, o.material); o.material = this.twin(o.material); }
    }
    const prev = renderer.getRenderTarget(), pf = renderer.getActiveCubeFace(), pm2 = renderer.getActiveMipmapLevel();
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(prev, pf, pm2);
    for (let i = 0; i < sw.length; i += 2) sw[i].material = sw[i + 1];
    for (const o of vis) o.visible = true;
    return rt.texture;
  }
  dispose() { if (this.rt) this.rt.dispose(); for (const t of this.twins.values()) t.dispose(); this.twins.clear(); this.rt = null; }
}
