
import * as P from './index.js?v=1.5.2-t1';
import { THREE, Part, Shown, GREEN, FINISH } from './kit.js?v=1.5.2-t1';
import { Opener } from './open.js?v=1.5.2-t1';
import { build } from './maker.js?v=1.5.2-t1';
import * as G from '../garage.js?v=1.5.2-t1';
import * as TX from '../textures.js?v=1.5.2-t1';
import { carById, bodyOf } from '../data/cars.js?v=1.5.2-t1';
import { DISC } from '../garageroom.js?v=1.5.2-t1';
export const SIDE = -1;
const L = P.PLACES, ALL = Object.keys(L), KINDS = ['cabin', 'wheel', 'under', 'bonnet'], CLEAR = 2.85, LAMPS = 3.45, RAD = Math.PI / 180;
export const TIME = { beat: 0.7, draw: 0.5, least: 0.35, fill: 0.6, held: 1.6, own: 0.5, close: 0.5 };
const DARK = () => ({ colorWrite: true, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.ConstantAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blendAlpha: 0.16 });
const SPEND = 1.8, VERTS = 20000, PLAIN = 0.25, PATIENCE = 1.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const at = (place) => ALL.filter((p) => L[p].open === place), CABIN = at('cabin'), UNDER = at('under'), KEEP = [...CABIN, 'brakes'];
const asPart = (d) => ({ name: d.name, tris: d.tris, hull: d.hull, some: d.some, view: d.view, box: () => d.box, g: Object.fromEntries(d.g.map(([f, a]) => [f, { n: a.position.length / 3, geometry() {
FINISH[f] ||= a.look; const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) o.setAttribute(k, new THREE.BufferAttribute(a[k], 3)); o.setAttribute('q', new THREE.BufferAttribute(a.q, 2)); o.setIndex(new THREE.BufferAttribute(a.index, 1)); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(...a.ball), a.ball[3]);
if (a.position2) o.userData.ends = [a.position.slice(), a.normal.slice(), a.position2, a.normal2]; return o; } }])) });
class Piece {
constructor(key, place, lv, jobs) { Object.assign(this, { key, place, lv, jobs, s: [], ready: false, bad: false, dead: false, dimmed: 1, k: -1 }); }
each(f) { for (const x of this.s) f(x); }
set(fill, draw = 1, k = 1) { this.each((x) => { if (!x.far) this.one(x, fill, draw, k); }); }
one(x, fill, draw = 1, k = 1) { x.set(fill, draw, k); x.group.visible = x.solid.visible || x.wire.visible; }
off() { this.each((x) => { if (!x.far) x.group.visible = false; }); }
dim(k) { if (k === this.dimmed) return; this.dimmed = k; this.each((x) => { for (const m of x.mats) if (m.uniforms && m.uniforms.base && m.userData.base) m.uniforms.base.value.set(m.userData.base).multiplyScalar(k); }); }
swing(k) { if (k === this.k) return; this.k = k; this.each((x) => { for (const o of x.solid.children) { const e = o.geometry.userData.ends; if (!e) continue; const a = o.geometry.attributes; for (const [t, p, q] of [[a.position, e[0], e[2]], [a.normal, e[1], e[3]]]) { const v = t.array; for (let i = 0; i < v.length; i++) v[i] = p[i] + (q[i] - p[i]) * k; t.needsUpdate = true; } } }); }
dispose() { this.dead = true; this.each((x) => x.dispose()); this.s = []; }
}
class Maker {
constructor() { this.n = 0; this.wait = new Map(); this.idle = []; try { this.w = new Worker(new URL('./maker.js?v=1.5.2-t1', import.meta.url), { type: 'module' }); this.w.onmessage = (e) => { this.up = true; const { n, r, err } = e.data, f = this.wait.get(n); this.wait.delete(n); if (f) f.done(r, err); }; this.w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); this.lost(); }; this.late = setTimeout(() => { if (!this.up) this.lost(); }, 8000); } catch (e) { this.lost(); } }
lost() { clearTimeout(this.late); if (this.w) this.w.terminate(); this.w = null; this.idle.push(...this.wait.values()); this.wait.clear(); }
ask(j, done) { const n = ++this.n, o = { n, j, done }; if (!this.w) { this.idle.push(o); return; } this.wait.set(n, o); this.w.postMessage({ n, j }); }
turn() { const o = this.idle.shift(); if (!o) return false; let r, err; try { r = build(o.j); } catch (e) { err = String(e && e.stack || e); } o.done(r, err); return true; }
close() { clearTimeout(this.late); if (this.w) this.w.terminate(); this.w = null; this.wait.clear(); this.idle = []; }
}
export class PartShow {
constructor(F) { this.F = F; this.g = F.g; this.M = null; this.view = null; this.clear(); this.token = 0; }
clear() { this.pieces = new Map(); this.at = {}; this.cur = this.bon = this.first = null; this.on = false; this.steps = []; this.near = { seats: 1, bare: 1 }; this.steer = 0; this.steered = false; this.key0 = ''; this.warm = null; this.caps = new Map(); this.out = 0; }
carId() { return this.g.progress.car; }
fitted() { const p = this.g.progress, id = this.carId(); return G.ownsCar(p, id) ? G.carState(p, id).levels : {}; }
level(place) { return P.best(place, this.fitted()[L[place].cat] || 0); }
get ready() { return this.on && !this.todo(); }
get busy() { return !!this.M && !this.ready; }
row(cat) { const p = this.g.progress, n = G.nextLevel(p, cat), have = G.carState(p).levels[cat] || 0, place = P.placeOf(cat, n || have); return place && { cat, place, from: P.best(place, have), to: n || have, own: !n }; }
can(cat) {
const p = this.g.progress; if (!this.on || this.cat0 !== p.car || this.g.ui.name !== 'garage' || this.M !== this.g.carMesh || this.M.bodyGeo !== this.geo) return false;
const r = this.row(cat); return !!r && !this.needs(r).some((k) => { const q = this.pieces.get(k); return q && q.bad; });
}
key(place, lv, H = this.fitted()) { return `${place}:${lv}` + P.reads(place).map((c) => '|' + c + (H[c] || 0)).join(''); }
round(place, H = this.fitted()) { const k = L[place].open; return k === 'bonnet' ? `with:${place}` + ['engine', 'induction', 'suspension'].map((c) => '|' + (H[c] || 0)).join('') : L[place].with ? 'with:' + k : null; }
needs(r, H) {
const D = L[r.place], have = (x) => this.key(x, this.level(x), H), o = [];
if (D.open !== 'skin' || r.from === r.to) o.push(this.key(r.place, r.from, H)); o.push(this.key(r.place, r.to, H)); const w = this.round(r.place, H); if (w) o.push(w);
if (D.open === 'under') for (const x of UNDER) if (x !== r.place) o.push(have(x));
if (D.open === 'wheel') { for (const x of ['coilovers', 'brakes']) if (L[x] && x !== r.place) o.push(have(x)); if (r.place !== 'angle' && L.angle) o.push('upright:' + this.level('angle') + (D.hub ? '|' + this.level('brakes') : '')); }
return [...new Set(o)];
}
worn(H) { const o = ['with:cabin', ...KEEP.map((x) => this.key(x, this.level(x), H))]; for (const x of ['coilovers', 'exhaust', 'tires']) if (L[x] && this.level(x)) o.push(this.key(x, this.level(x), H)); return o; }
plan() {
const H = this.fitted(), T = carById(this.cat0).levels, want = this.worn(H); this.base = want.slice(); if (this.pieces.size) this.base = this.base.filter((k) => this.on || true);
const seen = [...this.g.ui.el.querySelectorAll('.glist .part')].map((e) => e.dataset.cat || e.dataset.was).filter(Boolean), cats = [...new Set([...seen, ...ALL.map((p) => L[p].cat)])].filter((c) => T[c]);
this.rows = cats.map((c) => this.row(c)).filter(Boolean); if (this.first) this.rows.sort((a, b) => (b.cat === this.first) - (a.cat === this.first)); for (const r of this.rows) want.push(...this.needs(r, H));
this.want = new Set(want); for (const k of this.want) if (!this.pieces.has(k)) this.pieces.set(k, this.piece(k, H)); this.order = [...this.want];
}
piece(key, H) {
const [name, a] = key.split('|')[0].split(':'), M = this.M, have = Object.assign({}, H), ask = (o) => Object.assign({ body: M.bodyId, car: this.cat0, have, side: SIDE, lv: 0 }, o), body = () => M.body, car = () => M.group;
if (name === 'with') { const bon = !!L[a], place = bon ? a : ALL.find((p) => L[p].open === a && L[p].with); return new Piece(key, null, 0, [{ ask: ask({ what: 'with', place, show: bon ? place : '*' }), home: a === 'wheel' ? car : body }]); }
if (name === 'upright') return new Piece(key, null, +a, [{ ask: ask({ place: 'angle', show: 'brakes', lv: +a, more: [key.includes('|') ? {} : { turn: 0, brakes: false }] }), home: car }]);
const D = L[name], lv = +a, o = (x) => ask(Object.assign({ place: name, show: name, lv }, x)); let jobs;
if (name === 'tires') jobs = [[1, 0, 0], [-1, 1, 0], ...(lv ? [[1, 2, 1], [-1, 3, 1]] : [])].map(([side, w, rear]) => ({ ask: o({ side, more: [!!rear] }), home: () => this.wheelHome(w, 'rubber'), w, near: w === 1, far: w !== 1 }));
else if (name === 'angle') jobs = [{ ask: o({ swing: [D.lock[Math.max(0, lv - 1)], D.lock[lv]] }), home: car, near: true }];
else if (name === 'coilovers') jobs = [{ ask: o({}), home: car, near: true }, ...(lv ? [{ ask: o({ side: -SIDE }), home: car, far: true }] : [])];
else if (D.both) jobs = [-SIDE, SIDE].map((s) => ({ ask: o({ side: s }), home: () => this.wheelHome(s > 0 ? 0 : 1, 'corner'), w: s > 0 ? 0 : 1, near: s === SIDE, far: s !== SIDE }));
else if (D.each) jobs = [-SIDE, SIDE].map((s) => ({ ask: o({ side: s }), home: body, near: s === SIDE }));
else if (name === 'bare' && lv > 1) jobs = ['far', 'near'].map((h) => ({ ask: o({ more: [h] }), home: body, near: h === 'near' }));
else jobs = [{ ask: o({}), home: D.open === 'wheel' ? car : body }];
return new Piece(key, name, lv, jobs);
}
wheelHome(i, name) { const w = this.M.wheels[i].pivot; let e = w.children.find((x) => x.name === name); if (!e) { e = new THREE.Group(); e.name = name; e.position.copy(w.position).negate(); w.add(e); } return e; }
todo() { return !!(this.steps.length || !this.order || this.order.some((k) => { const q = this.pieces.get(k); return q && !q.ready && !q.bad; })); }
isUp(k) { const q = this.pieces.get(k); return !!q && q.ready; }
rowUp(r) { return this.needs(r).every((k) => this.isUp(k)); }
compile(o) { const g = this.g, R = g.renderer, was = R.getRenderTarget(); R.setRenderTarget(g.quality.bloom && g.post.rt ? g.post.rt : null); const p = R.compileAsync(o, g.camera, g.scene).catch(() => {}); R.setRenderTarget(was); return p; }
begin0() {
const g = this.g, M = (this.M = g.carMesh); this.geo = M.bodyGeo; this.set = M.active; this.cat0 = this.carId(); this.rides = this.F.shot; this.token++; M.worn = () => this.drop();
if (!this.maker) this.maker = new Maker(); const old = M.active === 'old', kept = (cap, base) => { const k = cap + base; return this.caps.get(k) || (this.caps.set(k, Object.assign(this.cap(cap, base), { userData: { kept: true } })), this.caps.get(k)); }; this.old = old && kept;
this.key0 = this.levelsKey(); this.plan();
const all = [], shade = (o) => () => { all.push(this.compile(o)); };
this.steps = [() => { this.open = new Opener(M, SIDE); this.open.extra.visible = false; this.twins = this.open.ready(); this.steps.splice(0, 0, ...this.twins.children.map(shade)); }];
this.steps.push(() => { this.burst = this.makeBurst(); M.group.add(this.burst); shade(this.burst)(); }, () => shade(this.open.extra)(), ...['steel', 'red', 'plastic'].map((f) => () => { const q = new Part('seed'), S = q.of(f); S.v(0, -9, 0); S.v(0.01, -9, 0); S.v(0, -9, 0.01); S.i.push(0, 1, 2); const s = new Shown(q, M.uCar, this.old); (this.seeds ||= []).push(s); shade(s.solid)(); if (f === 'steel') this.steps.unshift(shade(s.wire)); if (f === 'red' && ALL.some((k) => L[k].open === 'skin')) { Object.assign(s.mats[0], DARK()); this.steps.unshift(shade(s.wire)); } }));
for (const o of this.F.own()) this.steps.push(shade(o)); this.steps.push(() => Promise.all(all), () => this.meet(), () => { this.open.extra.visible = true; });
for (const n of KINDS) this.steps.push(() => { const o = this.open; for (const k of KINDS) o.k[k] = o.to[k] = k === n ? 1e-6 : 0; o.step(0, true); });
this.steps.push(() => { const o = this.open; for (const k of KINDS) o.k[k] = o.to[k] = 0; o.step(0, true); this.burst.visible = true; this.F.belly.userData.warm = true; }, () => { this.F.belly.userData.warm = false; this.burst.visible = false; });
}
meet() { const t0 = performance.now(), list = this.met ||= this.g.renderer.info.programs.slice(); while (list.length && performance.now() - t0 < 1.2) { const p = list.pop(); if (p.program && p.isReady()) { p.getUniforms(); p.getAttributes(); } } if (list.length) this.steps.unshift(() => this.meet()); else this.met = null; }
cap(cap, base) { const bit = this.bits && this.bits.get(cap + base); if (!bit) return TX.matcap(cap, base); const t = new THREE.Texture(bit); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
work(calm) {
const R = this.g.renderer, fr = R.info.render.frame, drawn = fr !== this.fr, t0 = performance.now(), left = () => performance.now() - t0 < SPEND; if (drawn) this.fr = fr;
if (this.held) return this.ask();
if (drawn && this.steps.length) { const p = this.steps.shift()(), t = this.token; if (p && p.then) { this.held = true; p.then(() => { if (t === this.token) this.held = false; }); } }
if (!calm) return; this.ask();
if (drawn && this.warm && left()) this.show1();
if (this.warm || !left()) return; const lit = !this.steps.length;
const list = this.order.map((k) => this.pieces.get(k)).filter((q) => q && !q.ready && !q.bad);
for (const q of list) if (lit && q.made && !q.fresh.length && q.linked) { this.warm = { q, i: 0, j: 0 }; this.show1(); return; }
for (const q of list) if (q.fresh && q.fresh.length) { this.takeIn(q, q.fresh.shift()); if (!left()) return; }
}
ask() { if (!this.maker.w && this.maker.idle.length) { if (this.g.renderer.info.render.frame !== this.fr2) { this.fr2 = this.fr; this.maker.turn(); } return; }
for (const k of this.order) { if (this.out >= 2) return; const q = this.pieces.get(k); if (!q || q.asked || q.ready || q.bad) continue; q.asked = true; this.out++; q.fresh = []; q.link = []; let n = q.jobs.length; const t = this.token;
for (const j of q.jobs) this.maker.ask(Object.assign({ caps: !!this.old && !!this.maker.w }, j.ask), (r, err) => { if (r && r.caps) for (const [k, bmp] of r.caps) (this.bits ||= new Map()).set(k, bmp); if (t !== this.token) return; if (err) { if (!q.bad) console.warn(`the garage's parts: ${q.key}: ${err}`); q.bad = true; } else q.fresh.push([j, r]); if (--n === 0) { this.out--; q.made = true; } }); } }
takeIn(q, [j, r]) {
const s = new Shown(asPart(r), this.M.uCar, this.old && (this.maker.w || this.bits) ? this.old : !!this.old); s.group.visible = false; for (const o of s.solid.children) o.renderOrder = 0.3;
if (q.place && L[q.place].open === 'skin') Object.assign(s.mats[0], DARK());
s.near = !!j.near; s.far = !!j.far; s.w = j.w; s.home = j.home; j.home().add(s.group); q.s.push(s); q.link.push(this.compile(s.group)); s.group.visible = false;
if (q.s.length === q.jobs.length) { q.s.sort((a, b) => q.jobs.findIndex((x) => x.home === a.home) - q.jobs.findIndex((x) => x.home === b.home)); Promise.all(q.link).then(() => { q.linked = true; }); }
}
show1() {
const W = this.warm, q = W.q; if (q.dead) { this.warm = null; return; }
for (const s of q.s) { s.group.visible = false; }
if (W.i >= q.s.length) { for (const s of q.s) { for (const o of [...s.solid.children, ...s.wire.children]) o.visible = true; s.set(1); s.group.visible = false; } this.warm = null; q.ready = true; return; }
const s = q.s[W.i], n = s.solid.children.length; s.u.uFill.value = s.um.uDraw.value = -1e3; s.solid.visible = s.wire.visible = s.group.visible = true; let v = 0, j = W.j;
s.solid.children.forEach((o) => { o.visible = false; }); s.wire.children.forEach((o) => { o.visible = false; });
for (; j < n && (v === 0 || v < VERTS); j++) { s.solid.children[j].visible = s.wire.children[j * 2].visible = s.wire.children[j * 2 + 1].visible = true; v += s.solid.children[j].geometry.attributes.position.count; }
if (j >= n) { W.i++; W.j = 0; } else W.j = j;
}
levelsKey() { const H = this.fitted(); return Object.keys(H).map((k) => k + H[k]).join(); }
dress() {
const g = this.g; if (this.base.some((k) => /^(with:cabin|brakes)/.test(k) && this.pieces.get(k).bad)) { this.failed = true; this.drop(); return; }
this.on = true; this.onWheels(); this.rims(true); this.M.showCabin(false); this.sync(); this.arrange(0, true); g.quality.wait = Math.max(g.quality.wait, 1); this.F.partsReady();
}
sync() { for (const p of ALL) { if (this.cur && this.cur.place === p && this.cur.ph !== 'wait') continue; const q = this.pieces.get(this.key(p, this.level(p))); if (q && q.ready) this.at[p] = q; } }
tidy() {
const keep = new Set(Object.values(this.at)), c = this.cur; if (c) for (const q of [c.a, c.b, c.round]) keep.add(q); if (this.bon) keep.add(this.bon); if (this.warm) keep.add(this.warm.q);
for (const [k, q] of this.pieces) if (!this.want.has(k) && !keep.has(q) && (q.ready || q.bad || !q.asked || (q.made && !q.fresh.length && q.linked))) { this.pieces.delete(k); q.dispose(); return; }
}
drop() {
this.token++; const M = this.M; this.held = false; if (!M) return; M.worn = null; this.unSteer(); this.tyres(true);
const q = [...this.pieces.values()], o = this.open, u = this.burst, seeds = this.seeds || [], caps = [...this.caps.values()], on = this.on; this.clear(); this.open = this.burst = this.seeds = this.order = this.twins = null;
for (const x of q) x.each((s) => s.group.removeFromParent()); if (o) o.off(); if (u) u.removeFromParent();
const free = () => { for (const x of q) x.dispose(); for (const s of seeds) s.dispose(); for (const t of caps) t.dispose(); if (o) o.dispose(); if (u) { u.geometry.dispose(); u.material.dispose(); } };
const all = [...q.flatMap((x) => x.s.flatMap((s) => s.mats)), ...seeds.flatMap((s) => s.mats), ...(o ? o.mats : []), ...(u ? [u.material] : [])], t0 = performance.now(), of = (m) => [...(this.g.renderer.properties.get(m).programs || new Map()).values()];
const ask = () => { if (performance.now() - t0 < 20000 && all.some((m) => of(m).some((p) => !p.isReady()))) setTimeout(ask, 60); else free(); }; ask();
if (on) this.rims(false); if (M.bodyGeo === this.geo) M.showCabin(true); this.M = this.geo = null;
}
leave() { this.drop(); if (this.maker) this.maker.close(); this.maker = this.bits = null; }
rims(on) {
const M = this.M; if (!on) { for (const x of this.front || []) { x.rim.geometry = x.geo; x.cal.visible = true; x.own.dispose(); } this.front = null; return; }
this.front = M.wheels.slice(0, 2).map((w) => { const rim = w.rim || w.spin.children.find((o) => o.name === 'rim'), cal = w.pivot.children.find((o) => o.name === 'caliper'), geo = rim.geometry, own = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) own.setAttribute(k, a); own.setIndex(geo.index); own.setDrawRange(0, M.rimN); rim.geometry = own; cal.visible = false; return { w, rim, cal, geo, own }; });
}
tyres(all) { const M = this.M, on = [1, 1, 1, 1]; if (!M) return; if (!all) for (const q of this.pieces.values()) if (q.place === 'tires') q.each((x) => { if (x.group.visible && q.ready) on[x.w] = 0; }); M.wheels.forEach((w, i) => { const t = w.spin.children[0]; if (t && t.name === 'tyre' && t.visible !== !!on[i]) t.visible = !!on[i]; }); }
lostWheels() { for (const x of this.front) x.own.dispose(); this.front = null; this.onWheels(); this.rims(true); }
onWheels() { for (const q of this.pieces.values()) q.each((s) => { if (s.w !== undefined) s.home().add(s.group); }); this.twins = this.open.ready(); }
arrange(dt, still) {
const k = this.open.k, c = this.cur && this.cur.ph !== 'wait' ? this.cur : null, wheel = k.wheel > 0 || (c && c.kind === 'wheel' && c.ph !== 'go'), cab = 1 - k.under, turned = !!(c && (c.place === 'angle' || L[c.place].hub) && c.ph !== 'go' && (c.ph !== 'shut' || k.wheel > 0.2)); this.turned = turned; const hub = 'upright:' + this.level('angle') + (turned ? '|' + this.level('brakes') : '');
for (const q of this.pieces.values()) {
if (!q.ready || (this.warm && this.warm.q === q)) continue; let on = 0;
if (!q.place) { const n = q.key; on = n === 'with:cabin' ? cab : n === 'with:wheel' ? wheel : n === 'with:under' ? k.under > 0 : n.startsWith('upright') ? wheel && !(turned && c.place === 'angle') && n === hub : q === this.bon && k.bonnet > 0; }
else {
const D = L[q.place], here = this.at[q.place] === q; for (const x of q.s) if (x.far) { const v = here && this.on && (q.place === 'brakes' || q.lv > 0); if (v !== x.group.visible) q.one(x, v ? 1 : 0, 0); if (!v) x.group.visible = false; }
if (c && (q === c.a || q === c.b)) { q.dim(1); continue; }
on = here ? (D.open === 'cabin' ? cab : q.place === 'brakes' ? !turned : q.place === 'coilovers' ? wheel || q.lv > 0 : q.place === 'tires' ? q.lv > 0 : q.place === 'exhaust' ? q.lv > 0 || k.under > 0 : D.open === 'under' ? k.under > 0 : D.open === 'bonnet' ? k.bonnet > 0 && this.bonAt === q.place : 0) : 0;
if (D.open === 'under') q.dim(k.under > 0 ? 0.8 : 1);
}
if (on) q.set(+on, 1, 0); else q.off();
}
this.stepAside(dt, still);
const o = this.open.uWheel.uTo.value, W = this.M.wheels[SIDE > 0 ? 0 : 1], q = this.at.tires; if (q) q.each((x) => { if (!x.near) return; const h = x.group.parent; if (h) h.position.x = W.spin.position.x - W.pivot.position.x; if (k.wheel > 0 && x.group.visible) { x.u.uFill.value = o; x.u.uTip.value.setRGB(...GREEN).multiplyScalar(3); x.group.visible = k.wheel < 1; } });
this.tyres();
}
stepAside(dt, still) {
const c = this.cur; for (const [p, by] of [['seats', 'clear'], ['bare', 'cage']]) {
const q = this.at[p], s = q && q.s.find((x) => x.near), N = this.near; if (!s || (c && c.place === p && c.ph !== 'wait')) { N[p] = 1; continue; }
const to = c && c.kind === 'cabin' && L[c.place][by] && this.open.to.cabin ? 0 : 1; N[p] = still ? to : clamp(N[p] + Math.sign(to - N[p]) * dt / 0.4, 0, 1);
if (this.open.k.under > 0 || N[p] === 1) continue; const f = ease(N[p]); s.set(f, 1, 0); s.group.visible = f > 0;
}
}
steerTo(to, dt, now) {
if (!to && !this.steer && !this.steered) return; const v = to - this.steer; this.steer = now || Math.abs(v) < 0.002 ? to : this.steer + clamp(v * 8, -2.6, 2.6) * dt; this.steered = this.steer !== 0; this.g.stage.delta = SIDE * this.steer;
}
unSteer() { if (this.steered) this.g.stage.delta = 0; this.steer = 0; this.steered = false; }
look(cat) {
const r = this.row(cat), c = this.cur; this.halt = false; if (!r) return;
if (c && c.ph !== 'shut' && (c.buy ? c.cat === cat : c.place === r.place && c.to === r.to)) { if (c.buy) c.stay = true; return; }
this.begin(Object.assign(r, { stay: r.own }));
}
stop(hard = false) { const c = this.cur; if (c && c.buy && !hard && this.g.ui.name === 'garage' && this.g.ui.garageTab === 'perf') { c.stay = false; return; } this.halt = true; }
running() { return !!this.cur && !this.halt; }
buy(cat, done) {
const p = this.g.progress; if (!this.on || this.cat0 !== p.car || this.g.ui.name !== 'garage') return false; const lv = G.carState(p).levels[cat] || 0, place = P.placeOf(cat, lv), c = this.cur; if (!place) return false; this.halt = false;
if (c && c.place === place && c.to === lv && !c.own && !c.buy && c.ph !== 'shut') { c.buy = true; c.done = done; if (c.ph !== 'wait') this.F.wants = this.F.shotName(place); } else this.begin({ cat, place, from: P.best(place, lv - 1), to: lv, buy: true, done });
return true;
}
begin(c) {
if (this.cur) this.settle(); const O = this.open, kind = L[c.place].open; O.quick = true; for (const k of Object.keys(O.to)) if (k !== kind) O.to[k] = 0;
this.cur = Object.assign(c, { kind, ph: 'wait', t: 0 }); this.F.hold = 0; this.start(c);
}
start(c) {
const H = this.fitted(), get = (k) => { const q = this.pieces.get(k); return q && q.ready ? q : null; }, had = this.at[c.place]; if (c.buy && !c.own && c.from !== c.to && had && had.lv === c.from) c.a = had; else c.a = get(this.key(c.place, c.from, H));
c.b = c.from === c.to ? c.a : get(this.key(c.place, c.to, H)) || [...this.pieces.values()].find((q) => q.ready && q.place === c.place && q.lv === c.to); const w = this.round(c.place, H); c.round = w ? get(w) || (c.kind === 'bonnet' ? this.nearest(c.place) : null) : null;
const rest = this.needs(c, H).filter((k) => !k.startsWith(c.place + ':') && !k.startsWith('with:' + c.place)); if (!c.b || (!c.a && c.kind !== 'skin') || (w && !c.round) || rest.some((k) => !this.isUp(k) && !this.stands(k))) { if (this.first !== c.cat) { this.first = c.cat; this.plan(); } return false; }
const D = P.rowOf(c.place, { id: this.M.bodyId, S: this.M.S, B: this.M.B }); this.view = { place: c.place, D, box: this.box(c.a === c.b ? [c.b] : [c.a, c.b], c.place) }; const u = D.tight ? [c.a === c.b ? null : c.a, c.b].flatMap((q) => (q ? q.s.filter((s) => !s.far).flatMap((s) => s.part.hull || []) : [])) : []; if (u.length) this.view.hull = u.flat();
if (c.kind === 'cabin') this.open.reach(D.each ? 9 : this.view.box[2]); if (c.kind === 'bonnet' || c.kind === 'cabin') this.view.D = this.past(D, c.b); if (c.kind === 'bonnet') { this.bon = c.round; this.bonAt = c.place; }
c.ph = 'go'; c.t = 0; this.F.wants = this.F.shotName(c.place); if (c.b.s.some((s) => s.solid.children.some((o) => o.geometry.userData.ends))) c.b.swing(c.own ? 1 : 0); if (c.a && c.a !== c.b) c.a.swing(1); return true;
}
stands(k) { const [p] = k.split(':'); return !!this.at[p]; }
nearest(place) { return [...this.pieces.values()].find((q) => q.ready && q.key.startsWith('with:' + place + '|')) || null; }
settle() {
const c = this.cur; this.cur = null; if (c.done && c.ph !== 'held') c.done = null; if (c.ph === 'wait') return;
for (const q of [c.a, c.b]) if (q) q.off(); if (c.b && c.b.lv === this.level(c.place)) this.at[c.place] = c.b; else if (c.a && c.a.lv === this.level(c.place)) this.at[c.place] = c.a; this.burst.visible = false;
}
end() { if (this.cur) this.settle(); this.halt = false; if (this.open && this.on) { this.open.shut(); this.steerTo(0, 0, true); this.arrange(0, true); } }
tick(dt, still) {
const g = this.g, M = g.carMesh, id = this.carId(); this.now = still;
if (M.bodyId !== bodyOf(id) || g.room.where === 'shop') { if (this.M) this.drop(); return; }
if (this.M && (this.M !== M || M.bodyGeo !== this.geo || M.active !== this.set || this.cat0 !== id)) this.drop();
if (this.failed) return;
if (!this.M) { if (this.F.down) return; try { this.begin0(); } catch (e) { console.warn('the garage\'s parts: ' + e.message); this.failed = true; this.drop(); } return; }
const c0 = this.cur, moving = c0 && !['wait', 'mesh', 'held', 'stay', 'old'].includes(c0.ph);
{ const k = this.levelsKey(); if (k !== this.key0) { this.key0 = k; this.first = c0 ? c0.cat : null; this.plan(); if (this.on && !c0) this.sync(); } }
if (this.todo()) this.work(!moving);
if (!this.on) { if (!this.steps.length && !this.held && this.base.every((k) => { const q = this.pieces.get(k); return q.ready || q.bad; })) this.dress(); return; }
this.sync(); this.tidy();
if (this.front && this.front.some((x, i) => x.w !== M.wheels[i])) this.lostWheels();
if (g.ui.name !== 'garage') this.stop(true);
const O = this.open, c = this.cur, F = this.F;
if (this.halt) { this.halt = false; if (c && c.ph === 'wait') { this.settle(); this.home(); } else if (c && c.ph !== 'shut') { c.ph = 'shut'; c.t = 0; c.back = !this.bought(c); if (!c.back) { if (c.a && c.a !== c.b) c.a.off(); c.b.set(1); c.b.swing(1); this.at[c.place] = c.b; } O.quick = !!F.wants && !F.seen(F.wants); this.home(); } }
if (this.cur) this.play(this.cur, dt, still); if (!this.cur || (this.cur.kind !== 'tread' && !L[this.cur.place].lock && !L[this.cur.place].hub)) this.steerTo(0, dt, still);
O.step(dt, still); if (this.on) this.arrange(dt, still);
if (!still) for (const q of this.pieces.values()) q.each((x) => { if (x.wire.visible && x.group.visible) x.tick(dt); });
if (this.set === 'old') for (const q of this.pieces.values()) q.each((x) => { for (const m of x.mats) if (m.color) m.color.copy(M._c).multiplyScalar(q.dimmed); });
}
home() { const F = this.F; if (F.wants && (F.seen(F.wants) || F.wants === this.plain)) { F.wants = null; F.hold = 0; } this.plain = null; }
bought(c) { return this.level(c.place) === c.to; }
play(c, dt, still) {
const O = this.open, F = this.F, g = this.g; c.t += dt;
if (c.ph === 'wait') {
if (!this.start(c)) { if (c.t > PLAIN && !F.seen() && !this.plain && !c.buy) { this.plain = F.plain(c.cat); F.wants = this.plain; } if (c.buy && c.t > PATIENCE) { const d = c.done; c.done = null; if (d) d(); this.settle(); this.home(); } return; }
this.plain = null;
}
const D = L[c.place], a = c.a, b = c.b, same = a === b || !a, go = (ph) => { c.ph = ph; c.t = 0; }, lock = D.lock, turn = lock ? (n) => lock[n] * RAD : null;
if (still) {
if (c.ph === 'go') { O.to[c.kind] = 1; if (!same) a.off(); b.set(c.own ? 1 : 0); b.swing(1); go(c.own ? 'stay' : 'mesh'); }
if (c.ph === 'mesh' && c.buy) { b.set(1); this.at[c.place] = b; if (c.done) c.done(); c.done = null; go('held'); }
}
if (c.ph === 'go') { if (a) a.set(1); if (!same) b.off(); if (c.kind === 'tread' && F.k > 0.35) O.to.tread = 1; if (F.k > 0.84) { O.quick = false; O.to[c.kind] = 1; go('open'); } }
else if (c.ph === 'open') { const k = O.k[c.kind]; if (c.buy || c.own ? k > 0.55 : k >= 1) go(c.buy || c.own || !a ? 'draw' : 'old'); }
else if (c.ph === 'old') { if (c.t >= TIME.beat || c.buy) go('draw'); }
else if (c.ph === 'draw') {
const t = c.t / TIME.draw; if (!same) { const f = 1 - ease(t / 0.62); if (f > 0) a.set(f, 1, 0); else a.off(); } b.set(0, ease((t - (same ? 0 : 0.22)) / 0.78));
if (t >= 1) { if (!same) a.off(); b.set(0); go('mesh'); }
} else if (c.ph === 'mesh') { if (c.buy ? c.t >= TIME.least : c.own && c.t >= TIME.own) go('fill'); }
else if (c.ph === 'fill') { const t = c.t / TIME.fill; b.set(clamp(ease(t), 0.001, 0.999)); if (!c.own) b.swing(ease(t)); if (t >= 1) { b.set(1); b.swing(1); this.at[c.place] = b; this.flash(b, c.place); if (c.done) c.done(); c.done = null; go('held'); } }
if (c.ph === 'held' && c.t >= TIME.held) { if (!c.stay) { go('shut'); this.home(); } else if (c.buy) { const r = this.row(c.cat); if (r && (r.place !== c.place || r.to !== c.to)) { this.begin(Object.assign(r, { stay: r.own })); return; } } }
if (c.ph === 'shut') {
const skin = c.kind === 'skin' && !c.back;
if (c.back && !same) { const t = still ? 1 : c.t / 0.3; b.set(0, 1 - ease(t), 1); if (t >= 1) b.off(); a.set(still ? 1 : ease((c.t - 0.05) / 0.3)); }
else if (c.back) { if (a) b.set(1); else { const t = still ? 1 : c.t / 0.3; b.set(0, 1 - ease(t), 1); if (t >= 1) b.off(); } }
else if (skin) { const t = still ? 1 : c.t / TIME.close; b.set(1 - ease(t), 1, 0); if (t >= 1) b.off(); }
if (c.t > (skin ? TIME.close : c.back && !same ? 0.12 : 0) || still) O.to[c.kind] = 0;
if (O.k[c.kind] === 0 && O.to[c.kind] === 0 && (c.t > 0.36 || !c.back || still)) { this.settle(); O.step(0, true); }
}
const n = this.cur; if (n && c.kind === 'tread') this.steerTo(O.to.tread ? D.turn * RAD : 0, dt, still);
else if (n && D.hub) this.steerTo(c.ph === 'go' && F.k < 0.25 ? 0 : L.angle.lock[this.level('angle')] * RAD, dt, still);
else if (n && lock) { const from = turn(c.own ? c.to : c.from), to = turn(c.to), t = ease(c.t / TIME.fill); if (c.ph === 'fill' && !c.own) this.steerTo(mix(from, to, t), dt, true); else this.steerTo(c.ph === 'go' && F.k < 0.25 ? 0 : c.ph === 'held' || c.ph === 'stay' || (c.ph === 'shut' && !c.back) || (still && !c.own) ? to : from, dt, still); }
const B = this.burst; if (B.visible) { B.material.uniforms.t.value += dt / 0.42; if (B.material.uniforms.t.value >= 1) B.visible = false; }
void g;
}
makeBurst() {
const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 1 }, r: { value: 0.5 }, c: { value: new THREE.Color(...GREEN) } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
vertexShader: 'uniform float t, r; varying vec2 p; void main() { p = position.xy * 2.0; vec4 m = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); m.xy += p * r * (0.7 + 0.8 * t); gl_Position = projectionMatrix * m; }',
fragmentShader: 'uniform float t; uniform vec3 c; varying vec2 p; void main() { float d = length(p), k = (1.0 - t) * (1.0 - t), g = d - 0.25 - 0.6 * t; gl_FragColor = vec4((mix(c, vec3(1.0), 0.45) * exp(-d * d * 7.0) * 1.1 * k + c * exp(-g * g * 420.0) * 1.3 * k) * (1.0 - smoothstep(0.85, 1.0, d)), 1.0); }' });
const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.name = 'part-burst'; o.renderOrder = 9; o.visible = false; return o;
}
flash(b, place) { const x = this.box([b], place), B = this.burst; B.position.set((x[0] + x[3]) / 2, (x[1] + x[4]) / 2, (x[2] + x[5]) / 2); B.material.uniforms.r.value = 0.5 * Math.hypot(x[3] - x[0], x[4] - x[1], x[5] - x[2]); B.material.uniforms.t.value = 0; B.visible = true; }
past(D, q) {
{ const v = q.s.map((s) => s.part.view).find(Boolean); if (v) D = Object.assign({}, D, { az: v[0], el: v[1] }); }
const u = this.open.u, S = this.M.S, pts = q.s.flatMap((s) => (s.far ? [] : s.part.some || [])), lid = D.open === 'bonnet', A0 = u.uA0.value, A1 = u.uA1.value, B0 = u.uB0.value, B1 = u.uB1.value, [a, b] = u.uLidY.value.toArray(), xl = u.uC1.value.x - 0.03, z0 = u.uC0.value.z + 0.03, z1 = u.uC1.value.z - 0.03; if (!pts.length) return D;
const opens = lid ? (p, d) => { const t = (a + b * p[2] - p[1]) / (d[1] - b * d[2]), z = p[2] + d[2] * t; return t <= 0 || (Math.abs(p[0] + d[0] * t) < xl && z > z0 && z < z1); }
: (p, d) => { const t = (S.plan(p[2]) * 0.92 - p[0] * SIDE) / Math.max(0.05, d[0] * SIDE), y = p[1] + d[1] * t, z = p[2] + d[2] * t; return (y > A0.y + 0.02 && y < A1.y && z > A0.z + 0.03 && z < A1.z - 0.03) || (y >= A1.y && z > B0.z + 0.03 && z < B1.z - 0.05); };
const see = (az, el) => { const d = [SIDE * Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], r = [Math.cos(az), 0, -SIDE * Math.sin(az)]; let n = 0, m = 0, x0 = 9, x1 = -9; for (const p of pts) { const x = p[0] * r[0] + p[2] * r[2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); if (p[3] * d[0] + p[4] * d[1] + p[5] * d[2] <= 0) continue; m++; if (opens(p, d)) n++; } return { az, el, seen: n / Math.max(1, m), wide: x1 - x0 }; };
const own = see(D.az, D.el), all = []; for (let k = 0; k < (lid ? 9 : 4); k++) for (const da of lid ? [0, -0.15, 0.15, -0.3, 0.3, -0.45, 0.45] : [0, -0.15, 0.15, -0.3, 0.3, -0.45, 0.45, -0.6, 0.6]) all.push(Object.assign(see(D.az + da, D.el + k * (lid ? 0.06 : 0.1)), { cost: k * (lid ? 0.013 : 0.03) + Math.abs(da) * (lid ? 0.3 : 0.2) }));
const w = lid ? 1 : Math.max(...all.map((v) => v.wide)), fit = (v) => v.seen + (lid ? 0 : 0.6 * v.wide / w) - (v.cost || 0); if (!lid && own.seen > 0.6 && own.wide > 0.82 * w) return Object.assign({}, D, { seen: own.seen, fill: D.make === L.bottles.make ? D.fill * Math.min(1.25, Math.max(1, 0.72 / own.wide)) : D.fill });
const r = all.reduce((x, y) => (fit(y) > fit(x) ? y : x)); return Object.assign({}, D, { az: r.az, el: r.el, seen: r.seen, fill: r.az !== D.az && !lid ? D.fill * 1.2 : D.fill });
}
box(list, place) { const o = [9, 9, 9, -9, -9, -9]; for (const q of list) if (q) for (const s of q.s) { if (s.far || (place === 'seats' && !s.near && q.s.length > 1)) continue; const b = (s.bx ||= s.part.box()); for (let k = 0; k < 3; k++) { o[k] = Math.min(o[k], b[k]); o[k + 3] = Math.max(o[k + 3], b[k + 3]); } } return P.framed(place, o); }
spec(place) { if (this.view && this.view.place === place) return { az: this.view.D.az, side: SIDE }; return { az: P.rowOf(place, { id: this.M.bodyId, S: this.M.S, B: this.M.B }).az, side: SIDE }; }
frame(psi, eye, W, H, left, y0, y1) {
const st = this.g.stage, M = this.g.carMesh, { D, box, hull } = this.view, sn = Math.sin(psi), cs = Math.cos(psi), drop = D.open === 'wheel' || D.open === 'tread' ? 0 : M.body.position.y, floor = st.y - DISC.h;
if (hull) y1 -= (y1 - y0) * 0.08;
const all = this.eased(hull ? [...box, ...hull] : box), b = all.slice(0, 6), at = (x, y, z) => [st.x + cs * x + sn * z, st.y + y + drop, st.z - sn * x + cs * z], room = Math.max(90, y1 - y0), P = [];
if (hull) for (let i = 6; i < all.length; i += 3) P.push(at(all[i], all[i + 1], all[i + 2])); else for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) P.push(at(x, y, z));
const lo = Math.tan(4.5 * Math.PI / 180), hi = Math.tan(21 * Math.PI / 180), ex = Math.sin(eye), ez = Math.cos(eye);
const from = (el) => {
const p = at((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), ce = Math.cos(el), se = Math.sin(el), dir = [ex * ce, se, ez * ce], rt = [ez, 0, -ex], up = [-ex * se, ce, -ez * se], cn = P.map((q) => [rt, up, dir].map((a) => a[0] * (q[0] - p[0]) + a[1] * (q[1] - p[1]) + a[2] * (q[2] - p[2])));
if (hull) for (const [k, a] of [[0, rt], [1, up]]) { let n = 9, m = -9; for (const c of cn) { n = Math.min(n, c[k]); m = Math.max(m, c[k]); } const v = (n + m) / 2; for (const c of cn) c[k] -= v; for (let i = 0; i < 3; i++) p[i] += a[i] * v; }
const need = (d) => Math.max(...cn.map(([x, y, z]) => Math.max(Math.abs(y) / (d - z) / (D.fill * room / H), Math.abs(x) / (d - z) / (D.fill * 1.1 * left / H)))), along = (p[0] - st.x) * ex + (p[2] - st.z) * ez;
let d = Math.max(Math.min((CLEAR - along) / ce, D.open === 'bonnet' ? (2.3 + floor - p[1]) / se : 1e3), 1.7), tv = need(d); for (let i = 0; i < 12 && tv > hi; i++) { d *= Math.max(1.02, tv / hi); tv = need(d); } return { p, dir, d, tv: clamp(tv, lo, hi) };
};
let v = from(D.el); for (let i = 0; i < 3 && v.p[1] + v.dir[1] * v.d > floor + LAMPS; i++) v = from(Math.asin(clamp((floor + LAMPS - 0.02 - v.p[1]) / v.d, 0.05, 0.99)));
const e = v.p.map((x, k) => x + v.dir[k] * v.d); e[1] = Math.max(e[1], floor + 0.16);
return { e, l: v.p, fov: Math.atan(v.tv) * 360 / Math.PI, dx: Math.round(W / 2 - left / 2), dy: Math.round(H / 2 - (y0 + y1) / 2) };
}
eased(box) { const V = this.view; if (this.F.k < 1 || this.boxOf !== V.place || !this.boxAt || this.boxAt.length !== box.length || this.now) { this.boxAt = box.slice(); this.boxOf = V.place; } else for (let k = 0; k < box.length; k++) this.boxAt[k] += (box[k] - this.boxAt[k]) * 0.12; return this.boxAt; }
spot() { const b = this.view.box; return [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]; }
}

