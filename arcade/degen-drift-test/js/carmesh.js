
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import * as TX from './textures.js?v=1.5.2-t1';
import { BODIES, shapeOf } from './carbodies.js?v=1.5.2-t1';
import { finish, carUniforms } from './carpaint.js?v=1.5.2-t1';
import { Geo, Skin, clamp, facetNormals } from './cargeo.js?v=1.5.2-t1';
import { bodyGeo, glassGeo, liningGeo } from './carbody.js?v=1.5.2-t1';
import { Shop, face, vents, arches, gaps, livery, flankBand, topBand, BLACK, DEEP } from './cardetails.js?v=1.5.2-t1';
import { exhausts, diffuser, splitter, wing, mirrors, scoop, interior } from './carextras.js?v=1.5.2-t1';
import { tyreGeo, rimGeo, caliperGeo, spunGeo } from './carwheels.js?v=1.5.2-t1';
import { santaHat } from './carhat.js?v=1.5.2-t1';
import { UI_FLAGS } from './config.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
import { COSMETICS } from './data/upgrades.js?v=1.5.2-t1';
const GROUND = sweep('grounded'), SPIN = sweep('wheelblur'), SCARS = sweep('scars'), TRUE = sweep('truepaint'), REV = sweep('reverse');
const trueHue = (hex) => COSMETICS[0].options.some((o) => o.value === hex);
const TINT = 0.7;
function makeCar(S) {
const paint = new Geo(), trim = new Geo(), lamp = new Geo(), tail = new Geo(), liv = new Geo(), glowG = new Geo(), glass = new Geo(true);
const body = bodyGeo(S, paint), skin = new Skin(Float32Array.from(paint.p), Float32Array.from(body.N), paint.i);
const W = new Shop(S, { paint, trim, lamp, tail, livery: liv, glowG, glass }, skin, body.N);
W.spend.body = paint.tris;
const B = S.B, halos = [], tailHalos = [];
for (const [x, y] of B.lampHalo || []) for (const s of [1, -1]) halos.push([s * x, y, S.frontAt(s * x, y) + 0.06, 1.1]);
for (const [x, y] of B.tailHalo || []) for (const s of [1, -1]) tailHalos.push([s * x, y, S.rearAt(s * x, y) - 0.03]);
W.set = W.open;
W.count('front', () => { face(W, B.front || [], 'front'); splitter(W); });
if (W.lampAt.some(([c]) => Math.abs(c[0]) > 0.4)) { halos.length = 0; for (const [c, n] of W.lampAt) if (c[1] > 0.45) for (const s of [1, -1]) halos.push([s * (c[0] + n[0] * 0.05), c[1] + n[1] * 0.05, c[2] + n[2] * 0.05, 0.8]); }
W.count('rear', () => face(W, B.rear || [], 'rear'));
W.count('rear', () => diffuser(W));
W.count('vents', () => vents(W));
paint.nFix = [[0, body.N]]; W.set = null;
W.skin = new Skin(Float32Array.from(paint.p), Float32Array.from(body.N), paint.i);
W.count('glass', () => { glass.A = TINT; glassGeo(S, glass, trim, BLACK); });
W.count('rear', () => { W.tips = exhausts(W); wing(W); });
W.count('arches', () => arches(W));
W.count('mirrors, scoop', () => { mirrors(W); scoop(W); });
W.count('cabin', () => { liningGeo(S, trim, body.cab, DEEP * 0.9); const a = trim.i.length; interior(W); W.cabin = [a, trim.i.length]; });
W.count('gaps', () => gaps(W));
W.count('livery', () => livery(W));
glass.nFix = (glass.sideN || []).map(([b, n]) => [b, n.flat()]);
{ const [a, b] = W.cabin, I = trim.i; trim.i = I.slice(0, a).concat(I.slice(b), I.slice(a, b)); }
return { W, body, paint, trim, lamp, tail, livery: liv, glowG, glass, tips: W.tips, halos, tailHalos, spend: W.spend };
}
export class CarMesh {
constructor(look, bodyId = 'kestrel') {
this.group = new THREE.Group();
this.body = new THREE.Group();
this.group.add(this.body);
const PO = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };
this.mats = {
paint: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('paint', look.paint), vertexColors: true }),
glass: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('tint', '#2c323e'), vertexColors: true, transparent: true }),
trim: new THREE.MeshMatcapMaterial(Object.assign({ matcap: TX.matcap('chrome', '#b4b7bf'), vertexColors: true, side: THREE.DoubleSide }, PO)),
rubber: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('rubber', '#111') }),
rim: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('chrome', '#c8ccd8'), vertexColors: true, side: THREE.DoubleSide }),
caliper: new THREE.MeshMatcapMaterial({ matcap: TX.matcap('paint', '#3a3a40') }),
livery: new THREE.MeshMatcapMaterial(Object.assign({ matcap: TX.matcap('paint', '#ffffff'), vertexColors: true, side: THREE.DoubleSide }, PO)),
decal: new THREE.MeshMatcapMaterial(Object.assign({ matcap: TX.matcap('paint', '#f4f1f8'), side: THREE.DoubleSide }, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })),
};
this.mats.paint.userData = { name: 'paint', base: look.paint, metal: 0.4, rough: 0.3 };
this.mats.glass.userData = { name: 'glass', base: '#10131c', metal: 0.1, rough: 0.05 };
this.mats.trim.userData = { name: 'trim', base: '#b4b7bf', metal: 0.6, rough: 0.35 };
this.mats.rubber.userData = { name: 'tyre', base: '#151515', metal: 0, rough: 0.9 };
this.mats.rim.userData = { name: 'rim', base: '#c8ccd8', metal: 0.9, rough: 0.25 };
this.mats.caliper.userData = { name: 'caliper', base: '#3a3a40', metal: 0.2, rough: 0.5 };
this.mats.livery.userData = { name: 'livery', base: '#ffffff', metal: 0.4, rough: 0.3 };
this.tintables = [this.mats.paint, this.mats.glass, this.mats.trim, this.mats.rubber, this.mats.rim, this.mats.caliper, this.mats.decal, this.mats.livery];
this.uCar = carUniforms();
const DS = THREE.DoubleSide;
this.sets = {
old: this.mats,
new: {
paint: finish('paint', this.uCar, { base: look.paint, rough: 0.04, scar: 1, coatAttr: true, vertexColors: true }),
glass: finish('glass', this.uCar, { base: '#2c323e', rough: 0, vertexColors: true, transparent: true }),
trim: finish('trim', this.uCar, Object.assign({ base: '#b4b7bf', rough: 0.08, vertexColors: true, side: DS }, PO)),
rubber: finish('rubber', this.uCar, { base: '#111111', rough: 0.7 }),
rim: finish('rim', this.uCar, { base: '#c8ccd8', rough: 0.06, vertexColors: true, side: DS }),
caliper: finish('paint', this.uCar, { base: '#3a3a40', rough: 0.15 }),
livery: finish('paint', this.uCar, Object.assign({ base: '#ffffff', rough: 0.04, scar: 1, vertexColors: true, side: DS }, PO)),
decal: finish('paint', this.uCar, { base: '#f4f1f8', rough: 0.04, scar: 1, side: DS, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
},
};
if (SPIN) { this.spun = { value: null }; this.arc = [{ value: 0 }, { value: 0 }]; this.arc.forEach((arc, i) => { for (const [n, capK] of [['old', 1], ['new', 0]]) { const s = this.sets[n]; s['spun' + i] = finish('rim', this.uCar, { base: '#c8ccd8', transparent: true, spun: { spun: this.spun, arc, cap: { value: null }, capK: { value: capK } } }); s['spun' + i].userData = {}; } }); }
for (const set of Object.values(this.sets)) for (const [k, m] of Object.entries(set)) m.userData.key = k;
for (const [k, m] of Object.entries(this.sets.new)) m.userData.name = this.mats[k].userData.name || k;
if (SPIN) for (const set of Object.values(this.sets)) for (const i of [0, 1]) set['spun' + i].depthWrite = false;
this.active = 'old';
const LO = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 };
this.headMat = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(3.2, 3.4, 3.8), side: THREE.DoubleSide, vertexColors: true }, LO));
this.tailMat = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(0.5, 0.004, 0.008), side: THREE.DoubleSide, vertexColors: true }, LO));
this.stripeMat = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(1.7, 1.7, 1.7), side: THREE.DoubleSide, vertexColors: true }, PO));
this.headMat.userData = { name: 'lamp', emissive: '#fff4dc' }; this.tailMat.userData = { name: 'tail lamp', emissive: '#ff1830' }; this.stripeMat.userData = { name: 'pinstripe', base: '#ffffff', metal: 0.2, rough: 0.3 };
const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5.1), new THREE.MeshBasicMaterial({ map: TX.shadowBlob(), transparent: true, depthWrite: false, opacity: 0.9 }));
sh.rotation.x = -Math.PI / 2; sh.position.y = 0.035; sh.renderOrder = 1; this.group.add(sh); this.shadow = sh;
this.pool = new THREE.Mesh(new THREE.PlaneGeometry(5, 18), poolMaterial(new THREE.Color(0.2, 0.22, 0.27)));
this.pool.rotation.x = -Math.PI / 2; this.pool.position.set(0, 0.05, 12); this.pool.renderOrder = 2; this.group.add(this.pool);
this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), poolMaterial(new THREE.Color(0, 0, 0)));
this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = 0.04; this.glow.renderOrder = 2; this.group.add(this.glow);
if (REV) { const m = (this.rear = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.2), poolMaterial(new THREE.Color(0, 0, 0)))); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.renderOrder = 2; m.visible = false; this.group.add(m); this.rk = this.bk = 0; }
this.halo = new THREE.Points(new THREE.BufferGeometry(), haloMaterial()); this.halo.frustumCulled = false; this.halo.renderOrder = 6; this.body.add(this.halo);
this.flame = new THREE.Points(new THREE.BufferGeometry(), haloMaterial()); this.flame.frustumCulled = false; this.flame.renderOrder = 6; this.body.add(this.flame);
this.wet = new THREE.Points(this.halo.geometry, wetMaterial()); this.wet.frustumCulled = false; this.wet.renderOrder = 5; this.wet.visible = false; this.body.add(this.wet);
this.bodyId = null; this.look = {}; this.damageKey = ''; this._c = new THREE.Color(); this.flameT = 0; this.lastThr = 0;
this.build(bodyId, look);
}
build(bodyId, look) {
if (this.parts) for (const o of this.parts) { if (o.parent) o.parent.remove(o); o.geometry.dispose(); }
this.parts = [];
const B = BODIES[bodyId] || BODIES.kestrel, S = shapeOf(B);
this.bodyId = BODIES[bodyId] ? bodyId : 'kestrel'; this.B = B; this.S = S;
const add = (g, m, name) => { if (!g || !g.attributes.position.count) return null; const o = new THREE.Mesh(g, m); o.name = name; this.body.add(o); this.parts.push(o); return o; };
const D = makeCar(S); this.skinW = { S, B, skin: D.W.skin }; this.spend = D.spend; this.bodyCount = D.body.N.length / 3; this.stationsZ = D.body.zs; this.rims = D.W.rims; this.dents = null; this.dented = false; this.facet0 = null;
this.tips = D.tips;
const bg = D.paint.geometry(); this.bodyGeo = bg;
this.basePos = Float32Array.from(bg.attributes.position.array); this.baseCol = Float32Array.from(bg.attributes.color.array); this.baseNor = Float32Array.from(bg.attributes.normal.array);
const nv = bg.attributes.position.count, P = this.basePos, fz = S.zF - 0.3, rz = S.zR + 0.3, fw = S.plan(fz), rw = S.plan(rz);
this.dmgCorners = [['fl', fw, fz], ['fr', -fw, fz], ['rl', rw, rz], ['rr', -rw, rz], ['engine', 0, S.zF + 0.1]];
this.dmgW = new Float32Array(nv * 5); this.dmgNoise = new Float32Array(nv); this.carbonW = new Float32Array(nv);
for (let i = 0; i < nv; i++) {
const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
this.dmgCorners.forEach(([, cx, cz], k) => { this.dmgW[i * 5 + k] = Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.35); });
this.dmgNoise[i] = 0.5 + 0.5 * Math.sin(x * 23 + z * 17);
if (z > B.cabin.screen + 0.02 && z < S.zF - 0.03 && y > S.shoulder(z) - 0.03 && Math.abs(x) < S.plan(z) * 0.8) this.carbonW[i] = 0.07 + 0.03 * ((Math.floor(x * 40) + Math.floor(z * 40)) & 1);
}
this.baseCoat = new Float32Array(nv); const coat = new Float32Array(nv * 2);
for (let i = 0; i < nv; i++) { const c = clamp((this.baseCol[i * 3] - 0.1) / 0.15, 0, 1); this.baseCoat[i] = c * c * (3 - 2 * c); coat[i * 2] = this.baseCoat[i]; }
bg.setAttribute('coat', new THREE.BufferAttribute(coat, 2));
this.normalsDirty = false; this.normalsT = 0;
add(bg, this.mats.paint, 'body');
this.trimN = [D.trim.i.length - (D.W.cabin[1] - D.W.cabin[0]), D.trim.i.length]; add(D.trim.geometry(), this.mats.trim, 'trim');
add(D.lamp.geometry(), this.headMat, 'lamps');
add(D.tail.geometry(), this.tailMat, 'tail lamps');
if (D.livery.n) add(D.livery.geometry(), this.mats.livery, 'livery');
if (D.glowG.n) add(D.glowG.geometry(), this.stripeMat, 'pinstripe');
add(D.glass.geometry(), this.mats.glass, 'glass').renderOrder = 0.5;
this.decalMesh = null; this.plateMesh = null;
const hp = [], hc = [], hs = [], ht = B.headTint || [0.9, 0.95, 1.0];
for (const h of D.halos) { hp.push(h[0], h[1], h[2]); hc.push(ht[0], ht[1], ht[2]); hs.push(h[3]); }
this.headMat.color.setRGB(ht[0], ht[1], ht[2]);
this.tailIdx = hp.length / 3;
for (const t of D.tailHalos) { hp.push(t[0], t[1], t[2]); hc.push(1.0, 0.08, 0.12); hs.push(0.8); }
if (REV) this.backLamps(S, hp, hc, hs);
const hg = this.halo.geometry; hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3)); hg.setAttribute('aSize', new THREE.Float32BufferAttribute(hs, 1));
this.haloBase = Float32Array.from(hc); if (SCARS) { this.haloAt = hp; this.haloCol = hc; this.outKey = '0000'; }
const fp = [], fc = [], fs = []; for (const t of this.tips) { fp.push(...t); fc.push(0, 0, 0); fs.push(0.7); }
const fg = this.flame.geometry; fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('aSize', new THREE.Float32BufferAttribute(fs, 1));
if (GROUND) this.ground(B, S); else this.shadow.scale.set(B.W / 1.85, B.L / 4.45, 1);
if (this.hat) { this.body.remove(this.hat); this.hat.traverse((o) => o.geometry && o.geometry.dispose()); this.hat = null; }
if (UI_FLAGS.santaHat) { this.hat = santaHat(S); this.body.add(this.hat); }
this.buildWheels(look.rim || 'spoke');
this.damageKey = '';
this.look = {};
this.setLook(look, true);
}
showCabin(on) { const o = this.parts.find((x) => x.name === 'trim'); if (o) o.geometry.setDrawRange(0, on ? Infinity : this.trimN[0]); }
dispose() {
if (this.worn) this.worn();
const M = new Set([...Object.values(this.sets.old), ...Object.values(this.sets.new), ...this.tintables]);
this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.parent !== this.hat) M.add(o.material); });
for (const m of M) { if (m.matcap) m.matcap.dispose(); if (m.map) m.map.dispose(); m.dispose(); }
for (const x of this.wheelGeos || []) x.dispose();
}
backLamps(S, hp, hc, hs) {
const t = this.parts.find((o) => o.name === 'tail lamps'); this.back = null; this.revIdx = hp.length / 3; this.rear.position.z = S.zR - 0.45; if (!t) return;
const P = t.geometry.attributes.position, I = t.geometry.index, side = [[], []], at = [0, 0, 0, 0]; let lo = 9, hi = 0; for (let i = 0; i < I.count; i++) { const x = Math.abs(P.getX(I.getX(i))); lo = Math.min(lo, x); hi = Math.max(hi, x); }
const w = hi - lo, a = lo > 0.12 ? lo : lo + w * 0.66, b = a + w * (lo > 0.12 ? 0.3 : 0.2);
const cut = (R, e, sg) => { const o = []; for (let k = 0; k < R.length; k++) { const p = R[k], q = R[(k + 1) % R.length], u = (Math.abs(p[0]) - e) * sg, v = (Math.abs(q[0]) - e) * sg; if (u >= 0) o.push(p); if (u * v < 0) o.push(p.map((c, j) => c + (q[j] - c) * u / (u - v))); } return o; };
for (let i = 0; i < I.count; i += 3) { const R = cut(cut([0, 1, 2].map((k) => { const v = I.getX(i + k); return [P.getX(v), P.getY(v), P.getZ(v)]; }), a, 1), b, -1); for (let k = 1; k + 1 < R.length; k++) for (const p of [R[0], R[k], R[k + 1]]) { side[R[0][0] + R[k][0] < 0 ? 1 : 0].push(...p); at[0] += Math.abs(p[0]); at[1] += p[1]; at[2] += p[2]; at[3]++; } }
if (!at[3]) return;
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(side[0].concat(side[1]), 3)); this.backL = side[0].length / 3; this.revMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.5), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 });
const o = (this.back = new THREE.Mesh(g, this.revMat)); o.name = 'reverse lamps'; o.visible = false; this.body.add(o); this.parts.push(o);
for (const s of [1, -1]) { hp.push(s * at[0] / at[3], at[1] / at[3], at[2] / at[3] - 0.03); hc.push(0, 0, 0); hs.push(0.62); }
}
ground(B, S) {
const sh = this.shadow, W = B.W + 1, L = B.L + 1.1, w = B.wheels, at = []; for (const z of [w.f, w.r]) for (const s of [1, -1]) at.push([s * S.track(z) / 2, z - (S.zF + S.zR) / 2]);
sh.geometry.dispose(); sh.geometry = new THREE.PlaneGeometry(W, L); sh.position.z = (S.zF + S.zR) / 2; sh.material.map.dispose(); sh.material.map = TX.groundBlob({ hw: B.W / 2 - 0.02, hl: (S.zF - S.zR) / 2 - 0.03, W, L, tw: w.tw, at }); sh.material.opacity = 1;
this.group.userData.cast = [B.W / 2 - 0.03, (S.zF - S.zR) / 2 - 0.05, S.topAt((B.cabin.roofF + B.cabin.roofR) / 2, 0), S.shoulder(0)];
}
decalGeom(kind) {
if (!kind || kind === 'none') return null;
const S = this.S, C = this.B.cabin, g = new Geo(), W = Object.assign(Object.create(Shop.prototype), this.skinW, { set: [g], all: [g] });
if (kind === 'stripes') {
for (const [za, zb] of [[S.zF - 0.06, C.screen + 0.02], [C.roofF - 0.02, C.roofR + 0.02], [C.deck - 0.02, S.zR + 0.06]]) if (za > zb) topBand(W, g, za, zb, 0.09, 0.19, 0.006, 1, 2);
}
if (kind === 'spear') {
const za = S.zF - 0.45, zb = S.zR + 0.45, mid = (z) => S.shoulder(z) - 0.14, half = (z) => 0.012 + 0.045 * (z - zb) / (za - zb);
flankBand(W, g, za, zb, (z) => mid(z) - half(z), (z) => mid(z) + half(z), 0.006, 1, 2);
}
return g.n ? g.geometry() : null;
}
setPlate(words, col) {
if (this.plateMesh) { const o = this.plateMesh; if (o.parent) o.parent.remove(o); o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); this.parts = this.parts.filter((x) => x !== o); this.tintables = this.tintables.filter((m) => m !== o.material); this.plateMesh = null; }
if (!words) return;
const W = 0.4, H = 0.125, ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, 1)), hit = new THREE.Vector3(), tri = [0, 1, 2].map(() => new THREE.Vector3()), near = [];
for (const o of this.parts) { if (o.name !== 'body' && o.name !== 'trim' && o.name !== 'livery') continue; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
for (let k = 0; k < n; k += 3) { for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(P, I ? I.getX(k + j) : k + j); if (Math.min(tri[0].z, tri[1].z, tri[2].z) > this.S.zR + 0.8) continue; if (Math.min(tri[0].x, tri[1].x, tri[2].x) > W / 2 || Math.max(tri[0].x, tri[1].x, tri[2].x) < -W / 2) continue; near.push(tri.map((v) => v.clone())); } }
const back = (x, y) => { ray.origin.set(x, y, -6); let z = 9; for (const t of near) if (ray.intersectTriangle(t[0], t[1], t[2], false, hit) && hit.z < z) z = hit.z; return z; };
let best = null;
for (let y = 0.4; y <= 0.72; y += 0.02) {
const zs = []; for (const dx of [-0.48, -0.2, 0.2, 0.48]) for (const dy of [-0.45, 0, 0.45]) zs.push(back(dx * W, y + dy * H));
const lo = Math.min(...zs), hi = Math.max(...zs), pipe = this.tips.some((t) => Math.abs(t[0]) < W / 2 + 0.06 && Math.abs(t[1] - y) < H / 2 + 0.07);
const cost = (hi - lo) * 2 + (lo - this.S.zR) + (pipe ? 3 : 0); if (!best || cost < best.cost) best = { cost, y, z: lo };
}
const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d');
c.fillStyle = '#0b0712'; c.fillRect(0, 0, 512, 160); c.strokeStyle = col; c.lineWidth = 10; c.strokeRect(9, 9, 494, 142);
let px = 104; do { c.font = `italic 900 ${px}px "Arial Narrow", "Segoe UI", Arial, sans-serif`; px -= 4; } while (c.measureText(words).width > 452 && px > 30);
c.fillStyle = '#f6f2ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(words, 252, 86);
const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
const m = new THREE.MeshBasicMaterial({ map }); m.userData = { name: 'plate', base: '#0b0712', metal: 0, rough: 0.6 };
const o = (this.plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m)); o.name = 'plate'; o.rotation.y = Math.PI; o.position.set(0, best.y, best.z - 0.008);
this.body.add(o); this.parts.push(o); this.tintables.push(m);
}
buildWheels(style) {
for (const w of this.wheels || []) { this.group.remove(w.pivot); }
if (this.wheelGeos) for (const g of this.wheelGeos) g.dispose();
this.wheels = [];
const B = this.B, W = B.wheels, R = W.R;
const tire = tyreGeo(W), rim = rimGeo(B, style), cal = caliperGeo(B, style), blur = SPIN ? spunGeo(rim) : null;
this.wheelGeos = [tire, rim.geo, cal]; this.rimN = rim.at[3];
if (blur) { this.wheelGeos.push(blur.still, blur.face, blur.map); this.spun.value = blur.map; this.fast = [false, false]; this.angle = this.angle || [0, 0]; }
const O = this.sets.old;
if (O.rim.matcap) O.rim.matcap.dispose();
O.rim.matcap = TX.matcap(style === 'mesh' ? 'gold' : 'chrome', rim.col); O.rim.needsUpdate = true; O.rim.userData.base = rim.col;
this.sets.new.rim.uniforms.base.value.set(rim.col);
if (blur) for (const i of [0, 1]) for (const s of [O, this.sets.new]) { const u = s['spun' + i].uniforms; u.base.value.set(rim.col); u.cap.value = O.rim.matcap; }
for (const [z, s] of [[W.f, 1], [W.f, -1], [W.r, 1], [W.r, -1]]) {
const x = s * this.S.track(z) / 2;
const pivot = new THREE.Group(); pivot.position.set(x, R, z);
const spin = new THREE.Group(); pivot.add(spin);
const tm = new THREE.Mesh(tire, this.mats.rubber), rm = new THREE.Mesh(rim.geo, this.mats.rim), cm = new THREE.Mesh(cal, this.mats.caliper);
tm.name = 'tyre'; rm.name = 'rim'; cm.name = 'caliper';
for (const m of [tm, rm]) { m.scale.x = s; spin.add(m); }
cm.scale.x = s; pivot.add(cm);
this.group.add(pivot);
this.wheels.push({ pivot, spin });
if (blur) { const w = this.wheels[this.wheels.length - 1]; w.rim = rm; w.still = new THREE.Mesh(blur.still, this.mats.rim); w.face = new THREE.Mesh(blur.face, this.mats['spun' + (z === W.f ? 0 : 1)]); w.still.name = 'rim'; w.face.name = 'spokes'; w.face.renderOrder = 0.4; for (const m of [w.still, w.face]) { m.scale.x = s; m.visible = false; spin.add(m); } }
}
}
setLook(look, force = false) {
const prev = this.look || {};
this.look = look;
const O = this.sets.old, N = this.sets.new;
if (force || prev.paint !== look.paint) { if (O.paint.matcap) O.paint.matcap.dispose(); O.paint.matcap = TX.matcap('paint', look.paint, TRUE && trueHue(look.paint)); if (TRUE) N.paint.uniforms.trueK.value = trueHue(look.paint) ? 1 : 0; O.paint.needsUpdate = true; O.paint.userData.base = look.paint; N.paint.uniforms.base.value.set(look.paint); }
if (!force && (prev.rim || 'spoke') !== (look.rim || 'spoke')) this.buildWheels(look.rim || 'spoke');
if (force || prev.plate !== look.plate) this.setPlate(look.plate, look.decalCol || look.glow || '#ffd36a');
if (force || (prev.decalCol || null) !== (look.decalCol || null)) { const c = look.decalCol || '#f4f1f8'; O.decal.matcap.dispose(); O.decal.matcap = TX.matcap('paint', c); O.decal.needsUpdate = true; N.decal.uniforms.base.value.set(c); }
if (force || prev.decal !== look.decal) {
if (this.decalMesh) { this.decalMesh.parent.remove(this.decalMesh); this.decalMesh.geometry.dispose(); this.parts = this.parts.filter((o) => o !== this.decalMesh); this.decalMesh = null; }
const g = this.decalGeom(look.decal); if (g) { this.decalMesh = new THREE.Mesh(g, this.mats.decal); this.decalMesh.name = 'decal'; this.body.add(this.decalMesh); this.parts.push(this.decalMesh); }
}
if (force || prev.brakes !== look.brakes) { const c = ['#3a3a40', '#c4182c', '#d8a02a', '#2a7bff'][look.brakes || 0]; O.caliper.matcap.dispose(); O.caliper.matcap = TX.matcap('paint', c); O.caliper.needsUpdate = true; O.caliper.userData.base = c; N.caliper.uniforms.base.value.set(c); }
const gc = look.glow ? new THREE.Color(look.glow).multiplyScalar(0.9) : new THREE.Color(0, 0, 0);
this.glow.material.uniforms.color.value.copy(gc); this.glow.visible = !!look.glow;
this.rideDrop = 0.025 * (look.ride || 0);
if (force || prev.carbon !== look.carbon) this.damageKey = '';
}
setDamage(d) {
const key = ['engine', 'fl', 'fr', 'rl', 'rr', 'body'].map((k) => (d[k] || 0).toFixed(2)).join(',') + (this.look.carbon ? 'c' : '');
if (key === this.damageKey) return; this.damageKey = key;
const pos = this.bodyGeo.attributes.position, col = this.bodyGeo.attributes.color, Bp = this.basePos, Bc = this.baseCol, W = this.dmgW, N = this.dmgNoise, CB = this.carbonW;
const coat = this.bodyGeo.attributes.coat, C0 = this.baseCoat;
const amt = this.dmgCorners.map(([k]) => Math.max(0, d[k] || 0)), sx = this.dmgCorners.map(([, cx]) => (cx !== 0 ? -Math.sign(cx) * 0.08 : 0)), sz = this.dmgCorners.map(([, , cz]) => -Math.sign(cz) * 0.1);
const body = (d.body || 0) * 0.25, carbon = !!this.look.carbon;
let dented = false;
for (let i = 0, n = pos.count; i < n; i++) {
let dx = 0, dz = 0, dark = body * N[i];
for (let k = 0; k < 5; k++) { if (!amt[k]) continue; const f = W[i * 5 + k] * amt[k]; dx += sx[k] * f; dz += sz[k] * f; dark += f * 0.7; }
if (dx || dz || dark) dented = true;
pos.setXYZ(i, Bp[i * 3] + dx, Bp[i * 3 + 1] - dark * 0.02, Bp[i * 3 + 2] + dz);
const v = 1 - clamp(dark, 0, 0.6);
if (carbon && CB[i]) col.setXYZ(i, CB[i], CB[i], CB[i] * 1.1); else col.setXYZ(i, v * Bc[i * 3], v * 0.97 * Bc[i * 3 + 1], v * 0.95 * Bc[i * 3 + 2]);
coat.setXY(i, C0[i] * (1 - clamp(dark * 1.3, 0, 0.75)), clamp(dark * 0.9, 0, 0.6));
}
pos.needsUpdate = true; col.needsUpdate = true; coat.needsUpdate = true;
this.dentParts(amt, sx, sz); if (SCARS) this.hurt(d, amt, sx, sz);
if (dented) this.normalsDirty = true;
else { this.bodyGeo.attributes.normal.array.set(this.baseNor); this.bodyGeo.attributes.normal.needsUpdate = true; this.normalsDirty = false; }
}
hurt(d, amt, sx, sz) {
const U = this.uCar, K = this.dmgCorners; U.uHurt.value.set(...amt); U.uHurtB.value.set(amt[4], d.body || 0); U.uEnds.value.set(K[0][1], K[0][2], K[2][1], K[2][2]);
const out = (this.out = [0, 1, 2, 3].map((k) => (amt[k] > 0.75 && (amt[k] > amt[k ^ 1] || (amt[k] === amt[k ^ 1] && k % 2 === 0)) ? 1 : 0))), hg = this.halo.geometry, P = hg.attributes.position, C = hg.attributes.color, key = out.join('');
for (let i = 0; i < P.count; i++) {
const [x, y, z] = [0, 1, 2].map((j) => this.haloAt[i * 3 + j]); let dx = 0, dz = 0, f = 0; for (let k = 0; k < 5; k++) { if (!amt[k]) continue; const q = Math.exp(-((x - K[k][1]) ** 2 + (z - K[k][2]) ** 2) / 0.35) * amt[k]; dx += sx[k] * q; dz += sz[k] * q; f += q; }
P.setXYZ(i, x + dx, y - f * 0.014, z + dz); const on = i >= this.tailIdx && Math.abs(x) < 0.02 ? 1 : 1 - out[(i < this.tailIdx ? 0 : 2) + (x > 0 ? 0 : 1)]; for (let j = 0; j < 3; j++) this.haloBase[i * 3 + j] = this.haloCol[i * 3 + j] * on; if (i < this.tailIdx) C.setXYZ(i, this.haloBase[i * 3], this.haloBase[i * 3 + 1], this.haloBase[i * 3 + 2]);
}
P.needsUpdate = C.needsUpdate = true; this.moved = (this.moved || 0) + 1;
if (key === this.outKey) return; this.outKey = key;
for (const [name, k] of [['lamps', 0], ['tail lamps', 2]]) { const o = this.parts.find((p) => p.name === name); if (!o) continue; const A = o.geometry.attributes, c = (o.userData.lit ||= Float32Array.from(A.color.array)); for (let i = 0; i < A.color.count; i++) { const x = A.position.getX(i), v = out[k + (x > 0 ? 0 : 1)] ? 0.05 : 1; for (let j = 0; j < 3; j++) A.color.array[i * 3 + j] = c[i * 3 + j] * v; } A.color.needsUpdate = true; }
}
readyDents() {
if (!this.facet0) this.facet0 = facetNormals(this.basePos, this.bodyGeo.index.array);
if (!this.dents) this.dents = this.parts.filter((o) => /^(trim|lamps|tail lamps|glass|livery|pinstripe)$/.test(o.name)).map((o) => {
const P = o.geometry.attributes.position.array, n = P.length / 3, at = [], w = [];
for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2], q = this.dmgCorners.map(([, cx, cz]) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.35)); if (q.some((v) => v > 0.02)) { at.push(i); w.push(...q); } }
return { o, base: Float32Array.from(P), at: Uint32Array.from(at), w: Float32Array.from(w) };
});
}
dentParts(amt, sx, sz) {
const any = amt.some((a) => a > 0); if (!any && !this.dented) return; this.readyDents();
for (const { o, base, at, w } of this.dents) {
const A = o.geometry.attributes.position, P = A.array;
for (let k = 0; k < at.length; k++) { const i = at[k] * 3; let dx = 0, dz = 0, f = 0; for (let j = 0; j < 5; j++) { if (!amt[j]) continue; const q = w[k * 5 + j] * amt[j]; dx += sx[j] * q; dz += sz[j] * q; f += q; } P[i] = base[i] + dx; P[i + 1] = base[i + 1] - f * 0.014; P[i + 2] = base[i + 2] + dz; }
A.needsUpdate = true;
}
this.dented = any;
}
dentNormals() {
const g = this.bodyGeo, I = g.index.array, P = g.attributes.position.array, A = g.attributes.normal, N = A.array, B = this.baseNor;
if (!this.facet0) this.facet0 = facetNormals(this.basePos, I);
const F = facetNormals(P, I, this.facet1 && this.facet1.length === P.length ? this.facet1 : (this.facet1 = new Float32Array(P.length))), F0 = this.facet0;
for (let k = 0; k < N.length; k += 3) { const x = B[k] + F[k] - F0[k], y = B[k + 1] + F[k + 1] - F0[k + 1], z = B[k + 2] + F[k + 2] - F0[k + 2], l = Math.hypot(x, y, z) || 1; N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; }
A.needsUpdate = true;
}
setReflect(mode, env, size, high = false, wet = false) {
const want = mode === 'off' ? 'old' : 'new';
if (want !== this.active) {
const from = this.sets[this.active], to = this.sets[want];
this.group.traverse((o) => { const m = o.material, k = m && m.userData && m.userData.key; if (k && from[k] === m) o.material = to[k]; });
for (const m of Object.values(to)) m.needsUpdate = true;
this.active = want; this.mats = to;
}
this.uCar.envMap.value = env; this.uCar.envBias.value = Math.log2(256 / (size || 256));
const on = want === 'new' && high;
this.uCar.groundK.value = on ? 1 : 0;
this.wet.visible = on && wet;
const u = this.wet.material.uniforms; u.k.value = 0.55; u.stretch.value = 1; u.size.value = 2.4;
}
fxParts() { return [this.halo, this.flame, this.wet, this.pool, this.glow].concat(REV ? this.rear : []); }
roll(car, dt) {
if (car.wheelRot === this.wasRot) { this.still = Math.min(9, (this.still ?? 9) + 1); } else { this.still = 0; this.wasRot = car.wheelRot; }
const go = this.still < 4 && car.wheelSpin !== undefined, R = this.B.wheels.R, lock = car.handbrake > 0.05, v = go ? [car.u, lock ? 0 : (car.reverse ? -1 : 1) * car.wheelSpin] : [0, 0];
for (let i = 0; i < 2; i++) {
this.angle[i] = go ? (this.angle[i] + v[i] / R * dt) % (Math.PI * 2) : car.wheelSpin === undefined ? car.wheelRot : this.angle[i];
const s = Math.abs(v[i]), fast = (this.fast[i] = s > (this.fast[i] ? 5 : 6)); if (fast) this.arc[i].value = Math.min(0.5, s / R * 0.013 / (Math.PI * 2));
for (let k = i * 2; k < i * 2 + 2; k++) { const w = this.wheels[k]; w.spin.rotation.x = this.angle[i]; w.rim.visible = !fast; w.still.visible = w.face.visible = fast; }
}
}
update(car, light, dt) {
this.normalsT += dt;
if (this.normalsDirty && this.normalsT > 0.25) { this.dentNormals(); this.normalsDirty = false; this.normalsT = 0; }
this.group.position.set(car.x, car.y, car.z);
this.group.rotation.y = car.psi;
const stiff = 1 - 0.25 * (this.look.ride || 0);
const roll = clamp(car.ay * 0.0085 * stiff, -0.07, 0.07), pitch = clamp(-car.ax * 0.006 * stiff, -0.05, 0.05);
this.body.rotation.z += (roll - this.body.rotation.z) * Math.min(1, dt * 8);
this.body.rotation.x += (pitch - this.body.rotation.x) * Math.min(1, dt * 8);
this.body.position.y = -Math.abs(this.body.rotation.z) * 0.4 - (this.rideDrop || 0);
const g = car.track.grade[car.trackI] || 0, tx = car.track.tx[car.trackI], tz = car.track.tz[car.trackI];
this.group.rotation.x = -Math.atan(g) * (Math.sin(car.psi) * tx + Math.cos(car.psi) * tz);
for (let k = 0; k < 4; k++) { const w = this.wheels[k]; if (k < 2) w.pivot.rotation.y = car.delta; w.spin.rotation.x = car.wheelRot; }
if (SPIN) this.roll(car, dt);
const lum = 0.2126 * light[0] + 0.7152 * light[1] + 0.0722 * light[2];
const k = clamp(0.62 + lum * 0.95, 0.62, 1.55);
this._c.setRGB(k, k * 0.985, k * 0.97);
for (const m of this.tintables) m.color.copy(this._c);
const U = this.uCar;
U.tint.value.copy(this._c); U.carPos.value.set(car.x, car.y, car.z); U.carDir.value.set(Math.sin(car.psi), Math.cos(car.psi));
if (this.glow.visible) U.glowCol.value.copy(this.glow.material.uniforms.color.value); else U.glowCol.value.setRGB(0, 0, 0);
if (this.wet.visible) this.wet.material.uniforms.roadY.value = car.y;
const bk = REV && car.reverse ? 1 : 0, br = (car.brake > 0.1 && !bk) || car.handbrake > 0.1 ? 1 : 0;
this.tailMat.color.setRGB(0.5 + br * 1.2, 0.004 + br * 0.035, 0.008 + br * 0.04);
const hc = this.halo.geometry.attributes.color, hb = this.haloBase;
for (let i = this.tailIdx, n = REV ? this.revIdx : hc.count; i < n; i++) hc.setXYZ(i, hb[i * 3] * (0.55 + br * 0.9), hb[i * 3 + 1], hb[i * 3 + 2]);
if (REV) {
this.rk += (br - this.rk) * Math.min(1, dt / (br ? 0.05 : 0.14)); this.bk += (bk - this.bk) * Math.min(1, dt / 0.08); const r = this.rk, w = this.bk, o = this.rear;
for (let i = this.revIdx; i < hc.count; i++) { const v = (SCARS && this.out && this.out[this.haloAt[i * 3] < 0 ? 3 : 2] ? 0 : 1) * w * 0.8; hc.setXYZ(i, v, v, v * 1.08); }
if (this.back) { this.back.visible = bk > 0; if (bk && SCARS && this.out) { const q = this.back.geometry, L = this.backL, n = q.attributes.position.count, l = this.out[2], a = l ? L : 0; q.setDrawRange(a, (this.out[3] ? L : n) - a); } } o.visible = !this.litRoad && r + w > 0.02; if (o.visible) o.material.uniforms.color.value.setRGB(0.3 * r * (1 - w) + 0.3 * w, 0.006 * r + 0.3 * w, 0.011 * r + 0.32 * w);
}
hc.needsUpdate = true;
const lift = this.lastThr > 0.6 && car.throttle < 0.15 && car.rpm > car.T.car.redline * 0.6;
this.lastThr = car.throttle;
if (lift && (this.look.exhaust || 0) >= 2) this.flameT = 0.22;
this.flameT = Math.max(0, this.flameT - dt);
const fc = this.flame.geometry.attributes.color, flick = 0.6 + 0.4 * Math.random();
for (let i = 0; i < fc.count; i++) {
if (car.nosOn) fc.setXYZ(i, 0.4 * flick, 0.55 * flick, 2.2 * flick);
else if (this.flameT > 0) { const a = this.flameT / 0.22 * flick; fc.setXYZ(i, 2.2 * a, 0.9 * a, 0.2 * a); }
else fc.setXYZ(i, 0, 0, 0);
}
fc.needsUpdate = true;
}
}
function poolMaterial(color) {
return new THREE.ShaderMaterial({
uniforms: { color: { value: color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: 'uniform vec3 color; varying vec2 vUv; void main() { vec2 q = (vUv - 0.5) * 2.0; float d = dot(q, q); float a = exp(-d * 3.0) * (1.0 - smoothstep(0.7, 1.0, d)); gl_FragColor = vec4(color * a, 1.0); }',
});
}
export const WET_VP = { value: new THREE.Vector2(1, 1) };
function wetMaterial() {
return new THREE.ShaderMaterial({
uniforms: { roadY: { value: 0 }, k: { value: 0.2 }, stretch: { value: 0 }, size: { value: 1.4 }, vp: WET_VP },
transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
vertexShader: `attribute float aSize; attribute vec3 color; uniform float roadY; uniform float k; uniform float size; uniform float stretch; uniform vec2 vp;
      varying vec3 vC; varying float vWr;
      void main() {
        vec3 L = (modelMatrix * vec4(position, 1.0)).xyz, M = vec3(L.x, 2.0 * roadY - L.y, L.z), C = cameraPosition;
        vec3 P = C + (M - C) * clamp((roadY + 0.04 - C.y) / min(M.y - C.y, -1e-3), 0.0, 1.0);
        vec3 face = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, position.z > 0.0 ? 1.0 : -1.0));
        float vis = smoothstep(0.05, 0.35, dot(face, normalize(C - L)));
        vec4 cp = projectionMatrix * viewMatrix * vec4(P, 1.0), cf = projectionMatrix * viewMatrix * vec4(L.x, roadY + 0.04, L.z, 1.0);
        vec2 b = cp.xy / cp.w, a = cf.xy / max(cf.w, 1e-3);
        float lampPx = aSize * size * 300.0 / max(length(M - C), 0.5);
        float px = mix(lampPx, max(lampPx, length((a - b) * vp * 0.5) * 1.35), stretch);
        gl_Position = vec4(mix(b, (a + b) * 0.5, stretch) * cp.w, cp.z, cp.w);
        gl_PointSize = clamp(px, 2.0, 220.0);
        vWr = clamp(lampPx * 0.28 / max(px, 1.0), 0.03, 1.0);
        vC = color * k * vis;
      }`,
fragmentShader: `uniform float stretch; varying vec3 vC; varying float vWr;
      void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0;
        float soft = exp(-dot(q, q) * 4.0) * (1.0 - smoothstep(0.75, 1.0, length(q)));
        float streak = exp(-q.x * q.x / (vWr * vWr) * 1.5) * exp(-(q.y - 0.45) * (q.y - 0.45) * 2.5) * (1.0 - smoothstep(0.85, 1.0, abs(q.y))); // brightest near the image
        float a = mix(soft, streak, stretch);
        if (a < 0.004) discard; gl_FragColor = vec4(vC * a, 1.0); }`,
});
}
function haloMaterial() {
return new THREE.ShaderMaterial({
transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
vertexShader: 'attribute float aSize; attribute vec3 color; varying vec3 vC; void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * 300.0 / -mv.z, 2.0, 90.0); }',
fragmentShader: 'varying vec3 vC; void main() { vec2 q = gl_PointCoord - 0.5; float d = dot(q, q) * 4.0; float a = (exp(-d * 7.0) + 0.25 * exp(-d * 2.5)) * (1.0 - smoothstep(0.6, 1.0, d)); if (a < 0.004) discard; gl_FragColor = vec4(vC * a, 1.0); }',
});
}

