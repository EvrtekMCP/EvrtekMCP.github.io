
import * as THREE from '../vendor/three/three.module.min.js?v=1.4.2-smooth1';
export function sweetStrip(m) {
const at = m.uniforms.sweetAt = { value: new THREE.Vector4(-9, 0, 0, 0) }, put = (k, a, b) => { m[k] = m[k].replace(a, b); };
put('vertexShader', 'uniform float state[32];', 'uniform float state[32]; uniform vec4 sweetAt; varying float vH;');
put('vertexShader', 'vS = state[int(aZ + 0.5)];', 'vS = state[int(aZ + 0.5)]; vH = abs(aZ - sweetAt.x) < 0.5 ? sweetAt.y : -1.0;');
put('fragmentShader', 'uniform float time;', 'uniform float time; uniform vec4 sweetAt; varying float vH;');
put('fragmentShader', '- time * 1.4', '- time * 1.4 - (vH > -0.5 ? sweetAt.w : 0.0)');
put('fragmentShader', 'vec3 c = zoneCol', `float gl = max(vH, 0.0), ds = vM - sweetAt.z, near = gl * (sweetAt.z < 0.0 ? 0.45 : exp(-ds * ds / (ds > 0.0 ? 170.0 : 40.0)));
          lit = mix(lit, 1.0, gl);
          vec3 c = zoneCol`);
put('fragmentShader', 'sweetCol * (sw * 0.16 + swRim * 0.9 + chev * 0.55)', 'sweetCol * (sw * (0.16 + 0.12 * gl + 0.62 * near) + swRim * (0.9 + 0.35 * gl + 0.6 * near) + chev * (0.55 + 0.25 * gl + 0.7 * near))');
return at.value;
}
export function sweetLight(at, sc, tr, car, dt, on) {
const z = on && sc.zoneNear, lit = z && sc.inZone && sc.drifting && sc.sweet;
if (lit && z.id !== at.x) { at.x = z.id; at.y = 0; at.w = 0; }
const want = lit ? 0.55 + 0.45 * Math.min(1, (sc.mult - 1) / 7) : 0;
at.y = want > at.y ? Math.min(want, at.y + dt / 0.15) : Math.max(want, at.y - dt / 0.3);
if (at.y > 0) { at.w = (at.w + dt * 2.2 * at.y) % 1; if (z && z.id === at.x) at.z = !at.pad ? Math.max(0, tr.ds(z.s0, car.s)) : -1; }
}

