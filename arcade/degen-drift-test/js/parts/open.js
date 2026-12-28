
import { THREE, GREEN } from './kit.js?v=1.5.2-t1';
import { bayOf } from './bayplace.js?v=1.5.2-t1';
const EDGE = [0.62, 0.26, 1.7], SHELL = [0.34, 0.16, 1.0];
const SKIN = /^(body|trim|glass|livery|pinstripe|decal)$/, FAR = 1e3;
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const CUT_V = 'uniform mat4 uAt; varying vec3 vCut;\nvoid main() {\n  vCut = (uAt * vec4(position, 1.0)).xyz;';
const CUT_F = `uniform vec3 uA0, uA1, uB0, uB1, uLine, uEdge, uAx; uniform float uSide, uZ, uTo; varying vec3 vCut;
uniform vec3 uC0, uC1; uniform vec2 uLidY; uniform float uLid; uniform vec4 uLidW;
float cutBox(vec3 p, vec3 a, vec3 b, float r) { vec3 q = abs(p - (a + b) * 0.5) - (b - a) * 0.5 + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
vec3 cutLight() {
  vec3 c = vec3(0.0); float s = dot(vCut, uAx);
  if (s > uTo) discard;
  if (uTo < 900.0) c += uLine * exp((s - uTo) * 34.0);
  if (uZ < 900.0) {
    vec3 p = vec3(vCut.x * uSide, vCut.yz); float d = min(cutBox(p, uA0, uA1, 0.07), cutBox(p, uB0, uB1, 0.05)), n = p.z - uZ;
    if (n > 0.0) { if (d < 0.0) discard; c += uEdge * smoothstep(0.009, 0.004, d); } else if (d < 0.02) c += uLine * exp(n * 34.0);
  }
  if (uLid > -900.0) { // the lid: a box over it whose floor slopes with it (uLidY), gone up to uLid
    vec3 p = vec3(vCut.x, vCut.y - uLidY.x - uLidY.y * vCut.z, vCut.z); float d = cutBox(p, uC0, uC1, 0.08), n = uLid - p.z; bool up = uLidW.w < 0.0 && p.y > 0.1 && p.z < uLidW.y + 0.2; if (up) d = abs(p.x) + uLidW.w; // (up: the wing over an engine at the back)
    bool wing = !up && vCut.z > uLidW.z && ((vCut.z < uLidW.y && vCut.y > uLidW.x) || (vCut.z < uLidW.y + 0.22 && abs(abs(vCut.x) - uLidW.w) < 0.035 && p.y > 0.085)); // (a wing on stands over the lid stays, and its stands)
    if (wing) {} else if (n > 0.0) { if (d < 0.0) discard; c += uEdge * smoothstep(0.009, 0.004, d); } else if (d < 0.02) c += uLine * exp(n * 34.0);
  }
  return c;
}
`;
const inject = (u) => function (s) {
Object.assign(s.uniforms, u);
s.vertexShader = s.vertexShader.replace('void main() {', CUT_V);
s.fragmentShader = s.fragmentShader.replace('void main() {', CUT_F + 'void main() {\n  vec3 cutL = cutLight();').replace('#include <fog_fragment>', 'gl_FragColor.rgb += cutL;\n  #include <fog_fragment>');
};
const V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), eye = () => ({ value: new THREE.Matrix4() });
export class Opener {
constructor(M, side) {
this.M = M; this.side = side; this.k = { cabin: 0, wheel: 0, under: 0 }; this.to = { cabin: 0, wheel: 0, under: 0 }; this.twins = new Map(); this.on = false; this.far = null;
this.k.bonnet = 0; this.to.bonnet = 0; for (const n of ['tread', 'skin']) this.k[n] = this.to[n] = 0;
const line = { value: new THREE.Color(...GREEN).multiplyScalar(3) }, dark = { value: new THREE.Color(0, 0, 0) }, uZ = { value: FAR }, uTo = { value: FAR }, uSide = { value: side }, all = [V(-99, -99, -99), V(99, 99, 99)];
this.u = { uA0: V(0, 0, 0), uA1: V(9, 9, 9), uB0: V(0, 0, 0), uB1: V(9, 9, 9), uLine: line, uEdge: { value: new THREE.Color(...EDGE) }, uAx: V(0, 0, -1), uSide, uZ, uTo };
Object.assign(this.u, { uC0: V(0, 0, 0), uC1: V(0, 0, 0), uLidY: { value: new THREE.Vector2() }, uLid: { value: -FAR }, uLidW: { value: new THREE.Vector4(99, -99, 99, 9) } });
this.uHat = Object.assign({}, this.u, { uA0: all[0], uA1: all[1], uB0: all[0], uB1: all[1], uEdge: dark, uLine: { value: line.value.clone().multiplyScalar(0.35) } });
this.uWheel = Object.assign({}, this.uHat, { uLine: line, uZ: { value: FAR }, uTo: { value: FAR }, uAx: V(0, 1, 0) });
this.uWheel.uLid = { value: -FAR };
this.id = eye(); this.atHat = [0, 1, 2, 3].map(eye); this.atWheel = [0, 1, 2, 3, 4, 5].map(eye); this.lay();
this.layLid();
this.dark = new THREE.ShaderMaterial({ uniforms: Object.assign({ uAt: this.id }, this.u, { uIn: { value: new THREE.Color(0.05, 0.042, 0.08) }, uSide }), side: THREE.BackSide, blending: THREE.CustomBlending, fog: false, vertexShader: 'varying float vL;\n' + CUT_V + ' vL = 0.22 + 0.5 * max(0.0, -normal.x * ' + (side > 0 ? '-0.8' : '0.8') + ' + 0.3) + 0.3 * max(0.0, -normal.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: CUT_F.replace('if (s > uTo) discard;', '').replace('if (uTo < 900.0) c += uLine * exp((s - uTo) * 34.0);', '') + 'uniform vec3 uIn; varying float vL; void main() { vec3 l = cutLight(); float gone = step(uTo, dot(vCut, uAx)); gl_FragColor = vec4(mix(uIn * vL, vec3(0.012, 0.009, 0.022), gone) + l * 0.5, 1.0 - 0.4 * gone); }' });
this.shell = new THREE.ShaderMaterial({ uniforms: { uAt: this.id, uAx: this.u.uAx, uTo, uC: { value: new THREE.Color(...SHELL) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
vertexShader: 'uniform mat4 uAt; varying vec3 vCut; varying vec3 vN; varying vec3 vV; void main() { vCut = (uAt * vec4(position, 1.0)).xyz; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
fragmentShader: 'uniform vec3 uAx, uC; uniform float uTo; varying vec3 vCut; varying vec3 vN; varying vec3 vV; void main() { if (dot(vCut, uAx) < uTo) discard; float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * (0.035 + 0.2 * r * r + 1.1 * pow(r, 5.0)), 1.0); }' });
this.extra = new THREE.Group(); this.extra.name = 'open'; const add = (g, m, n, o) => { const x = new THREE.Mesh(g, m); x.name = n; x.renderOrder = o; this.extra.add(x); return x; };
this.inner = add(M.bodyGeo, this.dark, 'inside', 0.2); this.shells = M.parts.filter((o) => /^(body|trim|glass)$/.test(o.name)).map((o) => add(o.geometry, this.shell, 'shell', 2)); for (const s of this.shells) s.visible = false;
this.geo = M.bodyGeo; M.body.add(this.extra);
}
reach(z) { this.zTo = z; if (!this.k.cabin) this.lay(z); }
lay(z = 9) {
this.z = this.zTo = z;
const { S, B } = this.M, C = B.cabin, d = B.doors || [C.screen - 0.23, C.bpillar - 0.12], u = this.u, belt = S.belt((d[0] + d[1]) / 2), rear = Math.max(Math.min(d[1], z - 0.12), C.glassEnd + 0.12);
u.uA0.value.set(0.3, S.bot(0) + 0.15, Math.max(Math.min(d[1], z - 0.1), B.wheels.r + B.wheels.arch + 0.05)); u.uA1.value.set(9, belt + 0.06, d[0]);
u.uB0.value.set(Math.min(0.24, C.roofW * 0.5), rear < d[1] - 0.05 ? Math.min(belt - 0.035, B.wheels.R + B.wheels.arch + 0.07) : belt - 0.035, rear); u.uB1.value.set(9, 9, C.screen - 0.03);
this.span = [C.screen + 0.2, Math.min(rear, d[1]) - 0.05];
}
layLid() {
const M = this.M, S = M.S, { lid, rear } = bayOf({ id: M.bodyId, S, B: M.B }), [z0, z1] = lid.z, x = lid.half, u = this.u, y0 = S.topAt(z0, x) - 0.035, y1 = S.topAt(z1, x) - 0.035, b = (y1 - y0) / (z1 - z0);
const g = M.B.wing, over = g && g.t !== 'lip' && Math.min(g.z0, g.z1) < Math.max(z0, z1) + 0.1 && Math.max(g.z0, g.z1) > Math.min(z0, z1) - 0.1;
if (over) u.uLidW.value.set(Math.min(g.y0, g.y1) - (g.th || 0.03) - 0.03, Math.max(g.z0, g.z1) + 0.03, Math.min(g.z0, g.z1) - 0.05, rear ? -g.span - 0.05 : g.stands ? g.stands[0] : 9); else u.uLidW.value.set(99, -99, 99, 9);
u.uLidY.value.set(y0 - b * z0, b); u.uC0.value.set(-x, 0, z0); u.uC1.value.set(x, 9, z1); this.lid = [z0 - 0.06, z1 + 0.12];
}
twin(m, u, at) {
let T = this.twins.get(m); if (!T) this.twins.set(m, (T = new Map())); let t = T.get(at); if (t) return t;
const own = m.uniforms; if (own) m.uniforms = {}; t = m.clone(); if (own) { m.uniforms = own; t.uniforms = Object.assign({}, own); }
t.onBeforeCompile = inject(Object.assign({ uAt: at }, u)); t.userData = { cut: m }; T.set(at, t); return t;
}
step(dt, now) {
const k = this.k, r = { cabin: 0.45, wheel: 0.45, under: 0.55, bonnet: 0.5, tread: 0.45, skin: 0.1 };
for (const n of Object.keys(k)) { const to = this.to[n]; if (k[n] !== to) k[n] = now ? to : to > k[n] ? Math.min(to, k[n] + dt / r[n]) : Math.max(to, k[n] - dt / (r[n] * (this.quick ? 0.5 : 1))); }
if (this.z !== this.zTo) { const a = this.z, b = this.zTo; if (!k.cabin || now) this.lay(b); else { const lo = this.M.B.doors ? this.M.B.doors[1] + 0.2 : 0, p = Math.min(a, lo), q = Math.min(b, lo), n = p + Math.sign(q - p) * Math.min(Math.abs(q - p), dt * 1.6); this.lay(n === q ? b : n); this.zTo = b; } }
const M = this.M, c = k.cabin, w = k.wheel, d = k.under, u = this.u, L = M.B.L / 2;
u.uZ.value = c > 0 ? mix(this.span[0], this.span[1], c) : FAR; if (c >= 1) u.uZ.value = -99;
u.uTo.value = d > 0 ? mix(L + 0.2, -L - 0.05, d) : FAR; if (d >= 1) u.uTo.value = -99;
this.uWheel.uTo.value = w > 0 ? mix(M.B.wheels.R * 2 + 0.2, -0.03, ease((w - 0.25) / 0.75)) : FAR;
u.uLid.value = k.bonnet > 0 ? (k.bonnet >= 1 ? FAR : mix(this.lid[0], this.lid[1], k.bonnet)) : -FAR;
const body = c > 0 || d > 0 || k.bonnet > 0, on = body || w > 0; if (!on && !this.on) return; this.on = on;
for (const o of M.parts) if (SKIN.test(o.name)) this.dress(o, body, u, this.id, d < 1);
if (M.hat) { M.hat.updateMatrix(); M.hat.children.forEach((o, i) => { const at = this.atHat[i]; if (body) { o.updateMatrix(); at.value.multiplyMatrices(M.hat.matrix, o.matrix); } this.dress(o, body, this.uHat, at, d < 1 && c < 1); }); }
if (M.plateMesh) M.plateMesh.visible = d === 0;
for (const s of this.shells) s.visible = d > 0; this.dark.depthWrite = d === 0;
const W = M.wheels[this.side > 0 ? 0 : 1]; W.spin.position.x = this.side * 0.24 * ease(w * 1.6);
if (this.wheel && this.wheel !== W) this.wheel.spin.position.x = 0; this.wheel = W; W.spin.updateMatrix(); W.pivot.updateMatrix();
W.spin.children.forEach((o, i) => { const at = this.atWheel[i]; if (w > 0) { o.updateMatrix(); at.value.multiplyMatrices(W.pivot.matrix, W.spin.matrix).multiply(o.matrix); } this.dress(o, w > 0, this.uWheel, at, o.visible); });
W.spin.visible = w < 1;
}
dress(o, on, u, at, seen) {
const m = o.material, own = m.userData.cut || m;
if (on) { const t = this.twin(own, u, at); if (m !== t) o.material = t; if (own.color) t.color.copy(own.color); if (own.matcap !== undefined) t.matcap = own.matcap; if (own.opacity !== t.opacity) t.opacity = own.opacity; } else if (m !== own) o.material = this.M.mats[own.userData.key] || own;
if (!seen) { if (o.visible) { o.visible = false; o.userData.hid = true; } } else if (o.userData.hid) { o.visible = true; o.userData.hid = false; }
}
shut() { for (const n of Object.keys(this.k)) this.k[n] = this.to[n] = 0; this.on = true; this.step(0, true); }
ready() { const M = this.M, G = new THREE.Group(), add = (o, u, at) => G.add(new THREE.Mesh(o.geometry, this.twin(o.material.userData.cut || o.material, u, at))); for (const o of M.parts) if (SKIN.test(o.name)) add(o, this.u, this.id); if (M.hat) M.hat.children.forEach((o, i) => add(o, this.uHat, this.atHat[i])); M.wheels[this.side > 0 ? 0 : 1].spin.children.forEach((o, i) => { if (o.visible) add(o, this.uWheel, this.atWheel[i]); }); return G; }
off() { this.shut(); this.extra.removeFromParent(); }
get mats() { return [this.dark, this.shell, ...[...this.twins.values()].flatMap((T) => [...T.values()])]; }
dispose() { for (const T of this.twins.values()) for (const t of T.values()) t.dispose(); this.twins.clear(); this.dark.dispose(); this.shell.dispose(); }
}

