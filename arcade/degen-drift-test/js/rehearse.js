
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import * as G from './garage.js?v=1.5.2-t1';
import { samples } from './ach/live.js?v=1.5.2-t1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => { const t = setTimeout(r, document.hidden ? 50 : 1500); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
const STOP = new Error('stopped'), make = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
const MOMENTS = [
[0.012, 0.005, 1, { sweet: false, speedF: 0 }, 180], [0.04, 0.015, 0.5, { inZone: false }, 140], [0.12, 0.045, 0.3, { sweet: false, speedF: 0.7, mult: 5 }, 128],
[0.5, 0.2, 0.1, { inZone: false, linkOpen: true, linkT: 0.6 }, 120], [0.92, 0.6, 0.02, { speedF: 1, mult: 8 }, 0], [0.985, 1, 0.005, { speedF: 1.7, mult: 10 }, 0],
];
const TUG = [['0', 'level', 0, '0', '0'], ['2', 'up', 12, '240', '80'], ['0', 'down', 38, '1,240', '980'], ['1', 'up', 104, '12,400', '9,310'], ['3', 'level', 7, '12,480', '12,410'], ['0', 'down', 22, '14,020', '15,900']];
export class Rehearsal {
constructor(g) { this.g = g; this.at = new THREE.Vector3(); this.did = new Set(); this.n = 0; }
whole(f, roots = null) {
const g = this.g, was = [], out = new Set(roots ? [] : [g.room && g.room.root, ...(g.pickMeshes || []).map((m) => m.group)]);
const set = (o, k, v) => { if (o[k] !== v) { was.push(o, k, o[k]); o[k] = v; } };
const walk = (o) => {
if (out.has(o)) return;
set(o, 'visible', true);
const q = o.geometry;
if (q) {
set(o, 'frustumCulled', false);
if (o.isInstancedMesh && !o.count && o.instanceMatrix.count) set(o, 'count', 1);
if (q.isInstancedBufferGeometry && !q.instanceCount) set(q, 'instanceCount', 1);
if (!q.drawRange.count) set(q.drawRange, 'count', 3);
}
for (const c of o.children) walk(c);
};
for (const o of roots || [g.scene, g.near && g.near.airScene]) if (o) walk(o);
try { f(); } finally { for (let i = was.length - 3; i >= 0; i -= 3) was[i][was[i + 1]] = was[i + 2]; }
}
draw() {
const g = this.g, P = g.post, high = g.quality.bloom, C = g.world.cams; g.carMesh.readyDents();
if (high && P.pic) P.pic.feed(g, 0);
if (C) C.rehearse(true);
this.whole(() => { if (g.near) g.near.warm = false; P.render(g.scene, g.camera, high, 0); });
if (C) C.rehearse(false);
if (high) P.spare();
}
room() {
const g = this.g, P = g.post, high = g.quality.bloom, m = g.room.mirror;
g.roomLight(); g.roomSigns(); if (high && P.pic) P.pic.feed(g, 0);
this.whole(() => { if (m.on) m.render(g.renderer, g.scene, g.camera, g.roomCars(), g.room.at(0, 0, 0).y + 0.1); P.render(g.scene, g.camera, high, 0); }, [g.room.root, g.carMesh.group]);
}
reflect() {
const g = this.g, R = g.reflect, n = R.facesPerFrame; this.at.set(g.car.x, g.car.y + 1.1, g.car.z); if (!n || (R.primed && this.at.distanceToSquared(R.at) < 200) || R.bakedFor !== g.world || g.inRoom || g.gone) return;
const o = g.reflectOpts(false);
this.whole(() => R.update(g.scene, this.at, o, n));
R.primed = false; R.update(g.scene, this.at, o, n);
}
async settled(max = 4000) {
const gl = this.g.renderer.getContext(); if (gl.isContextLost()) return;
const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); if (!s) return; gl.flush();
do { await sleep(6); if (gl.isContextLost()) return; } while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t0 < max);
gl.deleteSync(s);
}
stop() { this.n++; }
async hud(duel = false) {
if (this.did.has(duel)) return; this.did.add(duel); const n = this.n; let all = false, seen = true;
const frame = async () => { await nextFrame(); if (document.hidden) seen = false; if (this.n !== n) throw STOP; };
const g = this.g, H = g.hud, box = make('rehearse'), pads = document.getElementById('touch'); box.setAttribute('aria-hidden', 'true'); box.inert = true;
const pops = duel ? null : samples();
try {
const copy = H.root.cloneNode(true), at = (id) => copy.querySelector('#' + id), S = Object.create(H); copy.classList.remove('off', 'held', 'duel'); copy.classList.toggle('pads', g.input.touch);
Object.assign(S, { root: copy, extras: [], last: {}, condKey: '', mute: false, car: null, shotAt: -1e9, band() {}, e: Object.fromEntries(Object.entries(H.e).map(([k, el]) => [k, el && at(el.id)])) });
const place = (s) => { S.e.co = make('cos'); if (s) S.e.co.style.transform = `translate(4vw, 9vh) scale(${s})`; copy.append(S.e.co); };
const car = { speed: 34, gear: 3, rpm: 0.95 * g.car.T.car.redline, beta: 0.6, nosCharge: 0.7, nosOn: true, T: g.car.T }, run = { cam: { best: 142, ref: 120 }, progress: 0.42, time: 63.2 };
const drift = { total: 12340, acc: 5210, mult: 4, drifting: true, inZone: true, sweet: true, holdFrac: 0.6, speedF: 1.3, linkOpen: false, linkT: 0 };
box.append(copy);
if (pads && g.input.touch) { const c = pads.cloneNode(true); c.hidden = false; for (const x of c.querySelectorAll('.tc-btn, .tc-gas')) x.classList.add('down'); for (const x of c.querySelectorAll('.tc-ring')) x.classList.add('on'); for (const x of c.querySelectorAll('.tc-gauge')) x.classList.add('full'); box.append(c); }
S.condition(G.carState(g.progress).damage, G.condition(g.progress)); S.update(car, drift, run, true, 1);
document.body.append(box); await frame();
const say = async (...L) => { for (const f of L) { place(); f(); } await frame(); };
const pair = async (s, ...L) => { place(s); for (const f of L) f(); await frame(); };
if (duel) await this.foe(S, copy, at, say, frame);
else {
const W = g.words; if (W && W.el) for (const n of [3, 2, 1, 0]) { const w = Object.create(W); w.el = W.el.cloneNode(false); copy.append(w.el); w.say(n); } else S.msg('3');
if (W && W.ww) { place(); S.e.co.append(W.ww.cloneNode(true)); }
await frame();
for (const x of copy.querySelectorAll('.hst')) { x.classList.add('lit', 'pop'); for (const y of x.querySelectorAll('.f')) y.style.clipPath = 'inset(0 0% 0 0)'; } for (const x of copy.querySelectorAll('.hstars')) x.classList.add('three');
const bank = (value) => () => S.say({ type: 'bank', value }), link = () => S.say({ type: 'link', mult: 3 });
await say(link, () => S.say({ type: 'bank', value: 900, first: true }), bank(24000), bank(90000));
await pair(0.7, link, bank(24000)); await pair(0.7, link, bank(90000)); for (const s of [0.86, 0.6]) { await pair(s, bank(90000)); for (const x of S.e.co.children) x.classList.add('bare', 'lo'); }
S.update(car, Object.assign({}, drift, { inZone: false, linkOpen: true, linkT: 0.6 }), run, true, 1);
await say(() => S.say({ type: 'switch', points: 50 }), () => S.swing({ mult: 2, style: 90, row: 5 }), () => S.say({ type: 'spin', turns: 1, points: 10000 }), () => S.say({ type: 'spin', turns: 3, points: 30000 }));
await say(() => S.say({ type: 'brush', points: 2400 }), () => S.say({ type: 'scrape' }), () => S.say({ type: 'hit', lost: 13140 }), () => S.say({ type: 'selfie', points: 9000 }));
S.camera({ kmh: 142, points: 1720, base: 1420, extra: 300, slide: true, best: true }); S.gap = 6; S.frameCar({ x: innerWidth * 0.4, y: innerHeight * 0.5, w: innerWidth * 0.2, h: innerHeight * 0.2 }); S.e.flash.classList.add('hit');
S.pop('Back on the road', 'info'); for (const x of copy.querySelectorAll('.unstk')) x.hidden = false;
await frame();
box.append(...await Promise.race([pops, sleep(1200).then(() => [])])); if (g.fin && g.fin.words) box.append(g.fin.words({ word: 'FINISH', num: '12,340', best: true }));
await frame();
}
for (const [i, [f, lap, nos, d, best]] of MOMENTS.entries()) {
if (duel) { const [beat, dir, gap, you, riv] = TUG[i]; at('h-duel').dataset.beat = beat; at('d-gapbox').dataset.dir = dir; at('h-duel').classList.toggle('slips', i !== 2); at('d-gap').textContent = gap; at('d-you').textContent = you; at('d-riv').textContent = riv; }
S.update(Object.assign({}, car, { nosCharge: nos }), Object.assign({}, drift, d), { cam: best ? { best, ref: 120 } : null, progress: lap, time: 95 * lap }, true, 1);
for (const a of box.getAnimations({ subtree: true })) { const t = a.effect.getComputedTiming(), d = isFinite(t.endTime) ? t.endTime : t.delay + t.duration; if (d > 0) a.currentTime = d * f; }
await frame();
}
for (let i = 0; i < 3; i++) await frame();
all = seen;
} catch (e) { if (e !== STOP) { all = true; console.warn('rehearse: ' + (e && e.message)); } } finally { box.remove(); if (!all) this.did.delete(duel); }
}
async foe(S, copy, at, say, frame) {
const D = this.g.ui.duel; await Promise.race([D.readyFace(), sleep(1200)]); const X = Object.create(D), F = D.pictures(); copy.classList.add('duel'); at('h-duel').classList.add('slips');
await Promise.race([Promise.all(F.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => null); })), sleep(1200)]);
Object.assign(X, { g: { hud: S }, back: at('d-back'), face: F[0] }); at('d-crew').src = F[1]; at('d-leg').textContent = 'LEG 1 OF 2 · CHASE RUN'; at('d-tagname').textContent = D.cfg().who;
at('h-duel').hidden = at('h-chase').hidden = false; Object.assign(at('h-duel').dataset, { lead: '-1', pull: '-1', beat: '3', idle: '0' }); at('d-fill').style.cssText = 'left:30%;width:20%'; at('d-knot').style.left = '30%'; at('d-tag').style.cssText = 'opacity:1;transform:translate(60vw,40vh)';
{ const c = make(''), b = at('d-crew').cloneNode(); b.removeAttribute('id'); c.style.cssText = 'position:absolute;left:0;top:100%;width:16px;height:16px;overflow:hidden'; c.append(b); at('h-duel').append(c); }
await frame();
at('h-duel').dataset.lead = '1'; at('h-duel').dataset.flip = '1'; at('h-duel').classList.add('flip'); at('h-chase').classList.add('riv');
if (X.calls) await say(() => X.call('gotby', D.cfg().who, 'GOT BY', 'pink', 'red'), () => X.call('by', 'PASSED!', null, 'gold'), () => X.call('hit', 'CONTACT', '−2,000', 'red'));
if (X.back) { X.back.querySelector('img').src = F[0]; X.back.style.cssText = 'opacity:1;transform:translate(40px,40px)'; }
await frame();
}
}

