
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import * as ART from './art.js?v=1.5.2-t1';
import * as G from './garage.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
import { cosmetic } from './data/upgrades.js?v=1.5.2-t1';
import { TURNTABLE, DISC } from './garageroom.js?v=1.5.2-t1';
import { MIRROR_LAYER } from './floormirror.js?v=1.5.2-t1';
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const EYE = 0;
const RING = [0.35, 1.5, 1.85], MEND = [0.5, 2.2, 1.35], LOOK = { paint: 'FRESH PAINT', rims: 'BOLTED ON', smoke: 'SMOKE LOADED', decal: 'LAID DOWN', glow: 'UNDERGLOW ON' };
const short = () => document.documentElement.classList.contains('short');
const CLEAR = 2.85;
const wheel = (M, s, f = 0) => [s * M.S.track(M.B.wheels[f ? 'r' : 'f']) / 2, M.B.wheels.R, M.B.wheels[f ? 'r' : 'f']];
const hood = (M, s) => { const z = mix(M.B.cabin.screen, M.S.zF, 0.62); return [s * 0.12, M.S.shoulder(z), z]; };
const pipe = (M, s) => { const t = (M.tips || []).slice().sort((a, b) => b[0] * s - a[0] * s)[0]; return t ? [t[0], t[1] + 0.06, t[2]] : [0, 0.4, M.S.zR]; };
const SHOTS = {
tires: { at: wheel, az: 1.02, h: 0.12, r: 0.56, s: 0.42, life: 'spin' },
brakes: { at: wheel, az: 1.3, h: 0.06, r: 0.46, s: 0.36, life: 'spin' },
suspension: { at: (M, s) => { const p = wheel(M, s); p[1] += 0.12; return p; }, az: 0.95, h: 0.1, r: 0.66, s: 0.46, life: 'bounce' },
angle: { at: (M, s) => { const p = wheel(M, s); p[0] *= 0.92; p[2] += 0.1; return p; }, az: 0.5, h: 0.12, r: 0.5, s: 0.36, n: 1.2, life: 'steer' },
diff: { at: (M, s) => { const p = wheel(M, s, 1); p[0] *= 0.7; p[2] -= 0.3; return p; }, az: Math.PI - 0.62, h: 0.06, r: 0.46, s: 0.34, n: 1.2, life: 'spin' },
weight: { at: hood, az: 0.46, h: 0.72, r: 0.7, s: 0.46 },
seats: { at: (M, s) => [s * M.S.plan(0) * 0.6, M.S.shoulder(0) + 0.08, -0.2], az: 1.25, h: 0.3, r: 0.36, s: 0.27, n: 1.4 },
engine: { at: hood, az: 0.46, h: 0.72, r: 0.7, s: 0.46, life: 'rev' },
induction: { at: (M, s) => [s * 0.35, 0.46, M.S.zF - 0.1], az: 0.42, h: 0.2, r: 0.42, s: 0.3, n: 1.1, life: 'rev' },
transmission: { at: (M, s) => [s * M.S.plan(0) * 0.6, M.S.shoulder(0) + 0.05, 0.06], az: 1.3, h: 0.42, r: 0.38, s: 0.28, n: 1.4, life: 'rev' },
exhaust: { at: pipe, az: Math.PI - 0.42, h: 0.16, r: 0.34, s: 0.24, n: 1.15, a: 0.62, life: 'puff' },
nos: { at: pipe, az: Math.PI - 0.5, h: 0.2, r: 0.36, s: 0.27, n: 1.05, a: 0.62, life: 'puff' },
};
const SEEN = 'part:';
export function make(g) { return new GarageFx(g); }
class GarageFx {
constructor(g) {
this.g = g; this.on = { buy: sweep('buyfx'), cam: sweep('partcam'), swap: sweep('carswap') };
this.t = 0; this.lv = 1; this.ring = 0; this.up = 9; this.push = 0; this.rate = 1; this.wants = null; this.hold = 0; this.shot = null; this.k = 1; this.pose = null;
this.timers = []; this.gear();
setTimeout(() => Promise.all([this.veil, this.ringM, this.hoop].map((m) => g.renderer.compileAsync(m, g.camera, g.scene).catch(() => {}))).then(() => { this.warm = 8; }), 700);
this.show = null; if (this.on.cam) import('./parts/show.js?v=1.5.2-t1').then((m) => { this.show = new m.PartShow(this); }).catch(() => { });
}
own() { return [this.veil, this.ringM, this.hoop, this.belly]; }
shotName(place) { return SEEN + place; }
seen(shot = this.shot) { return !!shot && shot.startsWith(SEEN); }
spec() { return this.seen() ? this.show.spec(this.shot.slice(SEEN.length)) : SHOTS[this.shot]; }
plain(cat) { return SHOTS[cat] ? (cat === 'weight' && G.nextLevel(this.g.progress, cat) < 3 ? 'seats' : cat) : null; }
partsReady() { const u = this.g.ui; if (u.name === 'garage') this.look(u.garageTab === 'perf' ? u.preview : null, true); }
gear() {
const mk = (geo, name, o, u, order) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial(Object.assign({ uniforms: u, transparent: true, depthWrite: false, fog: false }, o))); m.name = name; m.frustumCulled = false; m.renderOrder = order; m.visible = false; this.g.room.root.add(m); return m; };
this.uV = { k: { value: 1 } }; this.uR = { k: { value: 0 }, c: { value: new THREE.Color(...RING) } }; this.uH = { k: { value: 0 }, c: { value: new THREE.Color(...MEND) } };
this.veil = mk(new THREE.PlaneGeometry(2, 2), 'fx-veil', { depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(mix(vec3(0.86, 0.8, 1.15) * k, vec3(k), k), 1.0); }' }, this.uV, 9000);
const rg = new THREE.RingGeometry(DISC.r - 0.75, DISC.r + 0.5, 72, 1); rg.rotateX(-Math.PI / 2); rg.translate(0, DISC.h + 0.012, 0);
this.ringM = mk(rg, 'fx-ring', { blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: `uniform float k; uniform vec3 c; varying vec2 p; void main() { float d = length(p) - ${(DISC.r * 0.93).toFixed(3)}; gl_FragColor = vec4(c * k * (exp(-d * d / 0.0016) * 1.5 + exp(-abs(d) / 0.13) * 0.4), 1.0); }` }, this.uR, 9001);
const hg = new THREE.TorusGeometry(1, 0.014, 6, 56);
this.hoop = mk(hg, 'fx-hoop', { blending: THREE.AdditiveBlending, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k; uniform vec3 c; void main() { gl_FragColor = vec4(c * k, 1.0); }' }, this.uH, 9002);
this.belly = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
fragmentShader: 'varying vec2 q; void main() { vec2 e = 1.0 - smoothstep(vec2(0.88, 0.92), vec2(1.0), abs(q)); gl_FragColor = vec4(0.004, 0.003, 0.008, e.x * e.y); }' }));
this.belly.name = 'fx-belly'; this.belly.layers.set(MIRROR_LAYER); this.belly.frustumCulled = false; this.belly.renderOrder = 3; this.belly.visible = false;
}
async swap(change) {
const g = this.g; this.down = true; this.up = 9; this.uR.c.value.setRGB(...RING);
try {
await wait(still() ? 90 : 190);
if (g.state !== 'garage') return;
this.home(true); change();
await Promise.race([g.renderer.compileAsync(g.scene, g.camera).catch(() => {}), wait(5000)]);
await wait(50);
} finally { this.down = false; this.up = 0; this.push = still() ? 0 : 1; g.last = performance.now(); g.quality.wait = Math.max(g.quality.wait, 1); }
}
flare(c = RING) { if (!still()) { this.flareT = 0; this.uR.c.value.setRGB(...c); } }
before(cat) {
const el = this.g.ui.el, bars = {}, p = this.g.progress; if (!this.on.buy) return { keep: this.shot };
const nm = cat && el.querySelector(`.part[data-cat="${cat}"] h3`);
for (const b of el.querySelectorAll('.gbars .sbar')) { const w = (q) => { const e = b.querySelector(q); return e ? parseFloat(e.style.width) || 0 : 0; }; bars[b.dataset.k] = w('.sf') + w('.sl'); }
return { name: nm ? nm.textContent : '', bars, credits: p.credits, rating: G.rating(p), cond: G.condition(p), damage: Object.assign({}, G.carState(p).damage), fills: [...el.querySelectorAll('.repair svg [fill]')].map((e) => e.getAttribute('fill')), keep: this.shot };
}
bought(was, what) {
const g = this.g, p = g.progress; if (was.keep && what.cat && (what.cat === was.keep || (what.cat === 'weight' && was.keep === 'seats'))) this.hold = 1.5;
const inPlace = what.kind === 'part' && this.show && this.show.buy(what.cat, () => { if (!this.on.buy) return; this.stamp(was.name, 'FITTED', 'gold'); if (!still()) { this.sparks(what.cat, 0, this.show.spot()); this.flare(); } }); if (!inPlace && this.show) this.show.stop(true);
if (!this.on.buy) return;
if (g.loading) { setTimeout(() => { if (g.state === 'garage') this.bought(was, what); }, 80); return; }
const el = g.ui.el, calm = still(); this.clock();
this.count(el.querySelector('.credits'), was.credits, p.credits, calm);
if (was.credits > p.credits) this.later(() => this.minus(this.g.ui.el.querySelector('.credits'), was.credits - p.credits), 0);
const chip = [...el.querySelectorAll('.chip')].find((c) => c.textContent.startsWith('RATING')); if (what.kind === 'part' && chip) this.count(chip, was.rating, G.rating(p), calm);
if (what.kind === 'part') {
const row = el.querySelector(`.part[data-cat="${what.cat}"], .part[data-was="${what.cat}"]`);
if (row) this.later(() => { row.classList.add('fitted'); const on = row.querySelectorAll('.pips i.on'); if (on.length) on[on.length - 1].classList.add('new'); }, 0);
for (const b of el.querySelectorAll('.gbars .sbar')) {
const f = b.querySelector('.sf'), a = was.bars[b.dataset.k], z = parseFloat(f.style.width), n = Math.round(z - a); if (a === undefined || Math.abs(z - a) < 0.05) continue;
const sd = b.querySelector('.sd'); if (n) { this.later(() => { sd.textContent = (n > 0 ? '+' : '−') + Math.abs(n); sd.classList.add(n > 0 ? 'up' : 'down', 'pop'); }, 0); this.later(() => { sd.textContent = ''; sd.className = 'sd'; }, 1900); }
if (!calm) { f.style.width = a + '%'; this.later(() => { f.classList.add('grow'); f.style.width = z + '%'; }, 0); }
}
if (!inPlace) this.stamp(was.name, 'FITTED', 'gold');
if (!calm && !inPlace) { this.sparks(what.cat); this.flare(); g.stage.ax = 9; this.kick = 0.16; }
} else if (what.kind === 'repair') {
const now = G.condition(p), full = now >= 100; this.stamp(full ? 'GOOD AS NEW' : 'PATCHED UP', now + '%', 'green', full ? null : was.cond);
const b = el.querySelector('.repair b'); if (b) this.count(b, was.cond, now, calm);
if (!calm) { this.mend(was.damage, Object.assign({}, G.carState(p).damage)); [...el.querySelectorAll('.repair svg [fill]')].filter((e) => e.getAttribute('fill') !== 'none').forEach((e, i) => { const to = e.getAttribute('fill'), old = was.fills.filter((x) => x !== 'none')[i]; if (!old || old === to) return; e.setAttribute('fill', old); e.style.transition = 'fill 0.25s'; this.later(() => e.setAttribute('fill', to), 120 + [0, 110, 110, 420, 420, 270][i]); }); }
} else if (what.kind === 'look') {
const C = cosmetic(what.cos), o = C.options.find((x) => x.id === what.opt), hex = /^#/.test(o.value || '') ? new THREE.Color(o.value) : null, lit = (k, c = hex) => { const m = Math.max(c.r, c.g, c.b, 0.05); return [c.r, c.g, c.b].map((v) => (0.1 + v / m) * k); };
const s = el.querySelector(`[data-cos="${what.cos}"]`), row = s && s.closest('.part'); if (row) this.later(() => row.classList.add('fitted'), 0);
this.stamp(o.name, LOOK[what.cos] || 'YOURS', 'gold');
if (!calm) { if (what.cos === 'paint' || what.cos === 'decal') { this.mendT = 0; this.mendAt = -1; this.dents = null; this.uH.c.value.setRGB(...(hex ? lit(1.9) : RING)); } else if (what.cos === 'rims') { this.sparks('tires'); this.sparks('tires', 1); g.stage.ax = 9; this.kick = 0.16; } else if (what.cos === 'smoke' && hex) { this.puffs = { t: 0, n: 0, c: [hex.r, hex.g, hex.b] }; }
this.flare(what.cos === 'glow' && hex ? lit(1.7) : RING); }
} else {
if (!this.down) { this.lv = Math.min(this.lv, calm ? 0.6 : 0.1); this.up = 0; this.push = calm ? 0 : 1; }
this.stamp(what.name, 'ALL YOURS', 'gold');
}
}
later(f, ms) { if (this.late) { this.late.push([f, ms]); return; } this.timers.push(setTimeout(f, ms)); if (this.timers.length > 90) this.timers.splice(0, 30); }
clock() { const L = this.late || []; this.late = L; if (!L.set) { L.set = 1; requestAnimationFrame(() => requestAnimationFrame(() => { if (this.late !== L) return; this.late = null; for (const [f, ms] of L) if (ms) this.later(f, ms); else f(); })); } }
count(e, a, b, calm) {
if (!e || a === b || calm) return; const n = [...e.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.data)); if (!n) return;
const to = n.data, tx = (v) => to.replace(/[\d,]+/, fmt(v)), N = 14; n.data = tx(a);
for (let i = 1; i <= N; i++) this.later(() => { n.data = i === N ? to : tx(mix(a, b, 1 - (1 - i / N) ** 2)); }, i * 34);
}
layer() { if (!this.el) { this.el = document.createElement('div'); this.el.id = 'gfx'; this.el.setAttribute('aria-hidden', 'true'); document.body.appendChild(this.el); } return this.el; }
minus(e, n) {
if (!e || still()) return; const box = (x) => { const r = x && x.getBoundingClientRect(); return r && r.width > 4 ? r : null; }, r = e.getBoundingClientRect(), w = box(e.querySelector('small')), H = e.parentElement, sh = box(H.querySelector('.lvshare')), rk = box(H.querySelector('.rank')), i = document.createElement('i'), T = '−' + fmt(n);
const R = w ? r.right - 3 : (sh && sh.right <= r.left + 2 && (!rk || sh.left - rk.right > 40) ? sh.left : r.left) - 5, W = w ? R - w.left + 3 : Math.max(44, R - (rk ? rk.right + 4 : 0)), em = parseFloat(getComputedStyle(document.documentElement).fontSize);
i.className = 'gone num'; i.textContent = T; i.style.cssText = `right:${innerWidth - R}px;top:${r.top + r.height / 2}px;height:${r.height - 6}px;margin-top:${3 - r.height / 2}px;${w ? `width:${W}px;` : ''}font-size:${Math.max(11, Math.min(em * 1.05, (W - 8) / (T.length * 0.6))).toFixed(1)}px`;
this.layer().appendChild(i); this.later(() => i.remove(), 1150);
}
stamp(text, sub, tone) { this.later(() => this.slam(text, sub, tone), 0); }
slam(text, sub, tone) {
const L = this.layer(), st = this.g.ui.el.querySelector('.gstage'), ft = this.g.ui.el.querySelector('.gfoot'); if (!st) return;
for (const e of L.querySelectorAll('.fstamp')) e.remove();
const low = short(), s = st.getBoundingClientRect(), f = ft ? ft.getBoundingClientRect() : { top: s.bottom }, toast = document.querySelector('.achpop.by-car'), bt = low && ft ? [...ft.querySelectorAll('.btn')].map((x) => x.getBoundingClientRect().top - 4) : [], tt = toast && !low ? toast.getBoundingClientRect().top : 0, foot = Math.min(bt.length ? Math.min(...bt) : f.top, tt > s.top + s.height / 2 ? tt : 1e9);
const T = String(text).toUpperCase(), w = T.split(' '); let lines = [T];
if (T.length > 13 && w.length > 1 && !low) { const cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]); lines = cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0]; }
const d = document.createElement('div'); d.className = 'fstamp ' + tone; d.style.cssText = `left:${s.left + s.width / 2}px;top:${foot}px;--w:${s.width}px`;
d.innerHTML = `<div class="fsb"><div class="fsn">${lines.map((x) => ART.title(x, 'fst', 'chrome', 1.25)).join('')}</div><div class="fss">${ART.title(sub, 'fsu', tone === 'green' ? 'green' : 'gold2', 1.15)}</div></div>`;
L.appendChild(d);
const b = d.firstChild, k = Math.min(1, s.width * 0.94 / Math.max(1, b.offsetWidth)); d.style.setProperty('--k', k.toFixed(3));
for (const ms of [1, 120, 300, 600]) this.later(() => {
const a = document.querySelector('.achpop.by-car'); if (!a || !d.isConnected) return; const q = b.getBoundingClientRect();
if (low) { const y = foot - b.offsetHeight * k - 4, m = a.offsetTop + a.offsetHeight - y; if (m > 0 && a.offsetTop < foot) a.style.marginBottom = m + (parseFloat(a.style.marginBottom) || 0) + 'px'; return; }
const r = a.getBoundingClientRect(); if (r.right > q.left && r.top < q.bottom && r.bottom > q.top) { const x = r.right + 6 - q.left; d.style.setProperty('--k', Math.min(k, k * (s.right - r.right - 8) / q.width).toFixed(3)); d.style.left = Math.min(s.left + s.width / 2 + x, (r.right + 6 + s.right) / 2) + 'px'; }
}, ms);
this.later(() => d.classList.add('out'), 1250); this.later(() => d.remove(), 1500);
}
sparks(cat, f = 0, at = null) {
const g = this.g, S = SHOTS[cat]; if (!S || g.settings.smoke === 'min') return;
const M = g.carMesh, c = g.stage, sn = Math.sin(c.psi), cs = Math.cos(c.psi), side = cs * Math.sin(EYE) - sn * Math.cos(EYE) > 0 ? 1 : -1;
const q = at || (f ? wheel(M, side, 1) : S.at(M, side)), out = at ? q[0] : Math.abs(q[0]) > 0.5 ? q[0] + side * 0.16 : q[0], p = [c.x + cs * out + sn * q[2], c.y + q[1], c.z - sn * out + cs * q[2]], r = Math.random, k = g.near && g.near.on.impact && g.near.streaks;
if (k) for (let i = 0; i < (g.quality.tier ? 34 : 18); i++) { const a = r() * 6.283, v = 1 + r() * 2.6; k.sparks.push({ p: [...p], v: [Math.cos(a) * v + Math.sin(EYE) * 1.5, 0.8 + r() * 2.8, Math.sin(a) * v + Math.cos(EYE) * 1.5], t: 0, life: 0.35 + r() * 0.55, y0: c.y }); }
else if (g.sparks.aP) g.sparks.burst(p, -Math.sin(EYE), -Math.cos(EYE), 3, g.time, r);
}
mend(from, to) { this.uH.c.value.setRGB(...MEND); this.mendT = 0; this.mendAt = -1; this.dents = [from, to]; const M = this.g.carMesh; M.setDamage(from); this.dentKey = M.damageKey; }
look(cat, again = false) {
const g = this.g; if (!this.on.cam) return; this.rowsToo();
if (cat && this.show && g.ui.garageTab === 'perf' && this.show.can(cat)) { if (again) g.stageCar(g.progress.car, g.ui.wear); this.hold = 0; this.show.look(cat); return; } if (this.show) { this.show.stop(!!cat); if (this.show.running()) return; } if (again) return;
const p = g.progress, n = cat ? G.nextLevel(p, cat) : 0; this.wants = cat ? this.plain(cat) : null; if (!cat) return; this.hold = 0;
const k = { brakes: 'brakes', suspension: 'ride', exhaust: 'exhaust', weight: 'carbon' }[cat];
if (k && n) { const lk = G.looksOf(p, p.car); lk[k] = k === 'carbon' ? lk.carbon || n >= 3 : n; g.carMesh.setLook(lk); g.carMesh.setDamage(G.carState(p).damage); }
}
rowsToo() { if (this.show) for (const e of this.g.ui.el.querySelectorAll('.glist .part[data-was]:not([data-act])')) if (this.show.can(e.dataset.was)) { e.dataset.act = 'part'; e.dataset.cat = e.dataset.was; e.classList.add('tappable'); e.setAttribute('role', 'button'); } }
home(now) { this.wants = null; this.hold = 0; if (now) { if (this.show) this.show.end(); this.shot = null; this.k = 1; this.pose = null; const c = this.g.stage; c.delta = c.wheelRot = c.ax = c.ay = 0; } }
turn(dt) {
const c = this.g.stage, R = TURNTABLE.rate;
if (this.on.cam && this.g.ui.name !== 'garage') this.wants = null;
this.hold = Math.max(0, this.hold - dt);
const want = this.wants || (this.hold > 0 ? this.shot : null);
if (want !== this.shot || (want && this.body !== this.g.carMesh.bodyId)) { this.shot = want; this.body = this.g.carMesh.bodyId; this.k = 0; this.t = 0; this.pose = this.last || null; if (want) this.aim(c.psi); if (want || !this.wasSeen) this.stillLife(); this.wasSeen = this.seen(want); }
if (this.k < 1) this.k = still() ? 1 : Math.min(1, this.k + dt / (this.shot ? this.len : 0.75));
this.t += dt; this.safe((S) => S.tick(dt, still()));
if (this.shot) { this.rate = 0; return this.from + this.delta * ease(this.k) + (this.seen() && still() ? 0 : Math.sin(this.t * 0.55) * 0.05) * ease(this.k) - c.psi; }
this.rate = Math.min(1, this.rate + dt * 1.2); this.push = Math.max(0, this.push - dt / 0.9);
return (R * this.rate + 2.2 * this.push * this.push) * dt;
}
stillLife() { const c = this.g.stage; c.delta = c.wheelRot = c.ax = c.ay = 0; }
safe(f) {
const S = this.show; if (!S) return null;
try { return f(S); } catch (e) { if (!S.failed) console.warn('the garage\'s parts: ' + (e && e.message)); S.failed = true; try { S.drop(); } catch (x) { } S.on = false; S.cur = null; this.shot = this.wants = null; this.hold = 0; return null; }
}
aim(psi) { const S = this.spec(), d = [1, -1].map((s) => wrap(EYE - s * S.az - psi)), i = S.side ? (S.side > 0 ? 0 : 1) : Math.abs(d[0]) <= Math.abs(d[1]) ? 0 : 1; this.side = i ? -1 : 1; this.from = psi; this.delta = d[i]; this.len = 0.6 + (S.side ? 0.25 : 0.4) * Math.abs(d[i]) / Math.PI; }
cam(cam, W, H, left, y0, top) {
if (!this.on.cam) return;
const ft = this.shot && document.querySelector('.gfoot'), y1 = ft ? ft.getBoundingClientRect().top - top : H;
const c = this.g.stage, v = cam.view, F = this._f ||= new THREE.Vector3();
let to = { e: cam.position.toArray(), l: [c.x, c.y + 0.55, c.z], fov: cam.fov, dx: v && v.enabled ? v.offsetX : 0, dy: v && v.enabled ? v.offsetY : 0 };
if (this.seen()) to = this.safe((S) => S.frame(this.from + this.delta, EYE, W, H, left, y0, y1)) || to;
else if (this.shot) {
const S = SHOTS[this.shot], R = short() ? S.s : S.r, q = S.at(this.g.carMesh, this.side), psi = this.from + this.delta, sn = Math.sin(psi), cs = Math.cos(psi), ex = Math.sin(EYE), ez = Math.cos(EYE);
const p = [c.x + cs * q[0] + sn * q[2], c.y + q[1], c.z - sn * q[0] + cs * q[2]], along = (p[0] - c.x) * ex + (p[2] - c.z) * ez, room = Math.max(90, y1 - y0);
let d = Math.max(CLEAR - along, S.n || 1.7), tv = Math.max(R / (d * room / H), R * 1.25 / (d * (left / W) * (W / H))), max = Math.tan(20 * Math.PI / 180), min = Math.tan(9 * Math.PI / 180);
if (tv > max) { d *= tv / max; tv = max; } tv = Math.max(tv, min);
to = { e: [p[0] + ex * d, p[1] + S.h * d / 2.2, p[2] + ez * d], l: p, fov: Math.atan(tv) * 360 / Math.PI, dx: Math.round(W / 2 - left / 2), dy: Math.round(H / 2 - (y0 + (y1 - y0) * (S.a || 0.5))) };
}
const a = this.pose, k = ease(this.k), m = a && this.k < 1 ? { e: to.e.map((x, i) => mix(a.e[i], x, k)), l: to.l.map((x, i) => mix(a.l[i], x, k)), fov: mix(a.fov, to.fov, k), dx: mix(a.dx, to.dx, k), dy: mix(a.dy, to.dy, k) } : to;
this.last = m; if (!this.shot && this.k >= 1) return;
cam.position.fromArray(m.e); cam.lookAt(F.fromArray(m.l)); cam.fov = m.fov; cam.setViewOffset(W, H, m.dx, m.dy, W, H); cam.updateMatrixWorld();
}
frame(dt) {
const g = this.g, c = g.stage, M = g.carMesh, inG = g.state === 'garage';
if (!inG) { if (this.busyNow) this.reset(); return; }
this.busyNow = true;
{
if (this.down) { this.lv += (0.025 - this.lv) * Math.min(1, dt * 16); this.ring += (0.55 - this.ring) * Math.min(1, dt * 10); }
else if (this.up < 0.9) { this.up += dt; const t = this.up; this.lv = Math.max(Math.min(this.lv, 0.999), mix(0.025, 1, ease((t - 0.12) / 0.5))); this.ring = t < 0.16 ? mix(0.55, 1.5, t / 0.16) : 1.5 * (1 - ease((t - 0.2) / 0.6)); if (this.up >= 0.9) { this.lv = 1; this.ring = 0; } }
let fl = 0; if (this.flareT < 0.6) { this.flareT += dt; fl = 1.2 * (1 - ease(this.flareT / 0.6)); }
this.uV.k.value = this.lv; this.veil.visible = this.lv < 0.995; this.uR.k.value = Math.max(this.ring, fl); this.ringM.visible = this.uR.k.value > 0.01; M.halo.renderOrder = this.veil.visible ? 9003 : 6;
if (this.mendT < 0.75) {
this.mendT += dt; const t = this.mendT / 0.75, z = mix(M.S.zF + 0.25, M.S.zR - 0.25, ease(t)), H = this.hoop; H.visible = t < 1; this.uH.k.value = Math.sin(Math.min(1, t) * Math.PI) ** 0.5;
H.position.set(Math.sin(c.psi) * z, DISC.h + 0.5, Math.cos(c.psi) * z); H.rotation.y = c.psi; H.scale.set(M.B.W / 2 + 0.3, 1.02, 1);
const n = Math.min(10, Math.floor(t * 10)), D = this.dents;
if (n !== this.mendAt && D) { this.mendAt = n; if (M.damageKey !== this.dentKey) this.dents = null; else { const at = (zz) => ease(((M.S.zF - zz) / (M.S.zF - M.S.zR) * -1 + n / 10) * 3 + 0.4), F = at(1.3), Mi = at(0), R = at(-1.4), w = { engine: F, fl: F, fr: F, body: Mi, rl: R, rr: R }, o = {}; for (const k of Object.keys(D[1])) o[k] = n >= 10 ? D[1][k] : mix(D[0][k] || 0, D[1][k] || 0, w[k] ?? 1); M.setDamage(o); this.dentKey = M.damageKey; } }
}
}
if (this.kick > 0 && (this.kick -= dt) <= 0) c.ax = 0;
if (this.warm > 0 && !this.down && this.on.buy && !this.late) {
const n = --this.warm; if (n === 6) this.veil.visible = true; else if (n === 4) this.ringM.visible = true; else if (n === 2) { this.uH.k.value = 0; this.hoop.visible = true; this.hoop.position.set(c.x, c.y, c.z); } else { if (n < 2 && this.mendT >= 0.75) this.hoop.visible = false; if (n === 0 && g.near && g.near.on.impact && g.near.streaks) g.near.streaks.spark([c.x, c.y + 0.5, c.z], [0, 0, 0], 0.05, { c: [0, 0, 0], y0: c.y }); }
}
const gl = M.parts.find((o) => o.name === 'glass'), seats = (this.shot === 'seats' || this.shot === 'transmission') && this.k > 0.4; if (gl && (this.open || seats) && gl.visible === seats) gl.visible = !seats; this.open = seats;
{ const B = this.belly, on = !!this.shot && this.k > 0 && !(this.show && this.show.open && this.show.open.k.under > 0) || !!B.userData.warm; if (on && B.parent !== M.body) { M.body.add(B); B.position.y = M.S.bot(0) - 0.012; B.position.z = (M.S.zF + M.S.zR) / 2; B.scale.set(M.B.W * 0.96, 1, M.S.zF - M.S.zR - 0.5); } B.visible = on; }
if (this.puffs) {
const P = this.puffs, sn = Math.sin(c.psi), cs = Math.cos(c.psi), r = Math.random; P.t += dt; for (; P.n < P.t * 34 && P.n < 26; P.n++) { const q = wheel(M, P.n % 2 ? 1 : -1, 1), sd = P.n % 2 ? 1 : -1; g.smoke.emit(c.x + cs * q[0] + sn * (q[2] - 0.2), c.y + 0.15, c.z - sn * q[0] + cs * (q[2] - 0.2), -sn * (2.4 + r()) + cs * sd * (1 + r()), 0.2 + r() * 0.4, -cs * (2.4 + r()) - sn * sd * (1 + r()), P.c, 1.4 + r() * 0.8, g.time); } if (P.n >= 26) this.puffs = null;
}
const L = this.shot && !this.seen() && !still() && this.k > 0.6 ? SHOTS[this.shot].life : null, t = this.t;
if (L === 'spin') c.wheelRot = (c.wheelRot || 0) + dt * 2.4;
else if (L === 'steer') c.delta = Math.sin(t * 1.9) * 0.62;
else if (L === 'bounce') { const b = t % 2.2; c.ax = b < 0.9 ? Math.sin(b * 14) * 7 * (1 - b / 0.9) : 0; }
else if (L === 'rev') { const b = t % 2.4; c.ay = b < 0.8 ? Math.sin(t * 46) * 1.5 * Math.sin(b / 0.8 * Math.PI) : 0; }
if (L === 'puff' || L === 'rev') {
const b = t % 2.4, go = b < 0.5; if (go && (this.puff = (this.puff || 0) + dt * 14) >= 1) { this.puff = 0; const sn = Math.sin(c.psi), cs = Math.cos(c.psi), r = Math.random; for (const q of M.tips || []) g.smoke.emit(c.x + cs * q[0] + sn * (q[2] - 0.1), c.y + q[1], c.z - sn * q[0] + cs * (q[2] - 0.1), -sn * (1.6 + r()), 0.25, -cs * (1.6 + r()), [0.5, 0.5, 0.58], 0.5 + r() * 0.3, g.time); }
if (go !== this.popped) { this.popped = go; if (go && L === 'puff') M.flameT = 0.22; }
}
}
leave() { if (this.show) this.show.leave(); }
reset() { this.busyNow = false; this.leave(); this.late = this.puffs = null; this.belly.visible = false; { const o = this.open && this.g.carMesh.parts.find((x) => x.name === 'glass'); if (o) o.visible = true; this.open = false; } this.home(true); this.lv = 1; this.ring = 0; this.up = 9; this.down = false; this.mendT = this.flareT = 9; this.push = 0; this.last = null; this.veil.visible = this.ringM.visible = this.hoop.visible = false; this.g.carMesh.halo.renderOrder = 6; for (const t of this.timers) clearTimeout(t); this.timers = []; if (this.el) this.el.textContent = ''; }
}

