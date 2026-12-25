
import * as THREE from '../../vendor/three/three.module.min.js?v=1.3.3-sweep1';
import { TUNING } from '../config.js?v=1.3.3-sweep1';
import { setLook, setDetail } from '../look.js?v=1.3.3-sweep1';
import { PRE, RAYS } from '../post.js?v=1.3.3-sweep1';
import { DriftScore } from '../scoring.js?v=1.3.3-sweep1';
import * as G from '../garage.js?v=1.3.3-sweep1';
import * as ART from '../art.js?v=1.3.3-sweep1';
import { taps } from '../loader.js?v=1.3.3-sweep1';
import * as K from '../scenery/props.js?v=1.3.3-sweep1';
import { buildPad } from './padworld.js?v=1.3.3-sweep1';
import { PadTrack, PadSurface, knockables, gapTo, sdf, TESTS } from './pad.js?v=1.3.3-sweep1';
import { keyName } from '../input.js?v=1.3.3-sweep1';
import * as ONB from '../onboard.js?v=1.3.3-sweep1';
import { sweep } from '../sweep.js?v=1.3.3-sweep1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const H = 1 / 120;
export const COURSE = { id: 'proving', name: 'PROVING GROUNDS', region: 'proving', road: 1, stars: [Infinity, Infinity, Infinity], degenerate: Infinity, proving: true };
const CSS = `
.hud.proving .hud-bottom { display: none; } /* 12-06 (2): the lap's row and the condition (the speedo is top left now; the tag hangs under it) */
.pgtag { text-align: left; margin-top: 0.35rem; display: grid; gap: 0.15rem; font-weight: 800; color: rgba(233,224,255,0.92); text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
.pgtag .k { font-size: 0.56rem; letter-spacing: 0.3em; color: #36f2ff; }
.pgtag .a { font-size: 1.35rem; line-height: 1; }
.pgtag .p { font-size: 0.62rem; letter-spacing: 0.18em; opacity: 0.75; }
.pause.pgpause .phead { padding: 0 0.4rem; }
.pause.pgpause .btn.pgfocus { outline: 2px solid #36f2ff; outline-offset: 2px; }
.pgtest { display: flex; align-items: center; gap: 0.4rem; margin-top: 0.25rem; }
.pgtest[hidden] { display: none; }
.pgtest .n { width: 1.55rem; height: 1.55rem; border-radius: 50%; display: grid; place-items: center; font-size: 0.9rem; font-weight: 900; color: #1a1020; background: #ffd25a; box-shadow: 0 0 10px rgba(255,210,90,0.55); }
.pgtest .n.all { background: #36f2ff; box-shadow: 0 0 10px rgba(54,242,255,0.55); }
.pgtest .pips { display: flex; gap: 0.18rem; }
.pgtest .pips i { width: 0.42rem; height: 0.42rem; border-radius: 50%; background: rgba(233,224,255,0.22); }
.pgtest .pips i.done { background: #36f2ff; }
.pgtest .pips i.now { background: #ffd25a; }
.pglesson { justify-self: start; margin-top: 0.45rem; display: flex; align-items: center; gap: 0.6rem; padding: 0.35rem 0.8rem 0.35rem 0.55rem;
  border-radius: 0.8rem; background: rgba(12,6,28,0.8); border: 1px solid rgba(255,210,90,0.6); box-shadow: 0 0 14px rgba(255,210,90,0.22); white-space: nowrap; animation: pgl-in 0.35s ease-out both; }
.pglesson[hidden] { display: none; }
.pglesson .ic { display: flex; align-items: center; gap: 0.3rem; color: #e9e0ff; }
.pglesson .ic svg { width: 1.9rem; height: 1.9rem; }
.pglesson .ic b { font-weight: 900; opacity: 0.6; }
.pglesson kbd { display: inline-block; min-width: 1.7rem; padding: 0.2rem 0.45rem; border-radius: 0.4rem; font: 900 0.78rem var(--font); letter-spacing: 0.08em; text-align: center; color: #fff;
  background: rgba(8,4,18,0.75); border: 1px solid rgba(160,120,255,0.6); box-shadow: 0 2px 0 rgba(160,120,255,0.38); }
.pglesson .lb { font-weight: 900; font-size: 0.86rem; letter-spacing: 0.18em; color: #ffd25a; text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
@keyframes pgl-in { from { opacity: 0; transform: translateX(-0.6rem); } to { opacity: 1; transform: none; } }
.pgskipw { pointer-events: auto; }
.pgskipw .btn { padding: 0.3rem 0.75rem; font-size: 0.72rem; letter-spacing: 0.16em; }
.pause.pgcard { text-align: center; }
.pgdeal { display: grid; gap: 0.7rem; margin: 0.4rem auto 1rem; max-width: 27rem; text-align: left; }
.pgdeal .pgl { display: flex; align-items: center; gap: 0.75rem; font-weight: 800; line-height: 1.3; color: #e9e0ff; }
.pgdeal .pgl svg { width: 2.4rem; height: 2.4rem; flex: none; }
.pgcard .pgtest { justify-content: center; margin: 0.2rem 0 1rem; }
.pgcard .pgtest .pips i { width: 0.7rem; height: 0.7rem; }
@media (prefers-reduced-motion: reduce) { .pglesson { animation: none; } }`;
const LESSONS = [
{ id: 'gas', label: 'GAS', icons: ['gas'] },
{ id: 'steer', label: 'STEER', icons: ['left', 'right'] },
{ id: 'slide', label: 'HANDBRAKE + STEER', icons: ['hand', '+', 'steer'] },
{ id: 'glow', label: 'SLIDE IN THE GLOW', icons: ['glow'] },
{ id: 'pink', label: 'TOUCH THE PINK', icons: ['pink'] },
{ id: 'link', label: 'LINK TWO ZONES', icons: ['link'] },
];
const SLIDE_DEG = 15, SLIDE_S = 1, GLOW_S = 1.5;
const SV = (body, vb = '0 0 40 40') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const GLYPH = {
stick: (dir = 0) => SV(`<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.7"/><circle cx="${20 + dir * 6}" cy="20" r="6.5" fill="currentColor"/>${dir ? `<path d="M${20 + dir * 15} 14 L${20 + dir * 19} 20 L${20 + dir * 15} 26" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : '<path d="M3 20h4M33 20h4" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/>'}`),
tilt: (dir = 0) => SV(`<g transform="rotate(${dir ? dir * -22 : -14} 20 20)"><rect x="6" y="13" width="28" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.6"/></g>${dir ? '' : '<g transform="rotate(14 20 20)" opacity="0.45"><rect x="6" y="13" width="28" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></g>'}`),
pedal: () => SV('<rect x="9" y="4" width="22" height="34" rx="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14 12h12M14 18h12M14 24h12M14 30h12" stroke="currentColor" stroke-width="2"/>'),
slider: () => SV('<rect x="14" y="3" width="12" height="34" rx="5" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="11" y="9" width="18" height="7" rx="3" fill="currentColor"/>'),
lever: () => SV('<path d="M10 32 L28 10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="9" r="5" fill="currentColor"/><path d="M6 33h14" stroke="currentColor" stroke-width="3"/>'),
padStick: (dir = 0) => SV(`<circle cx="20" cy="20" r="15" fill="rgba(8,4,18,0.75)" stroke="currentColor" stroke-width="2.4"/><circle cx="${20 + dir * 5}" cy="20" r="7.5" fill="none" stroke="currentColor" stroke-width="2.4"/><text x="${20 + dir * 5}" y="23.5" text-anchor="middle" font-size="9" font-weight="900" fill="currentColor">L</text>${dir ? `<path d="M${20 + dir * 14} 13 L${20 + dir * 19} 20 L${20 + dir * 14} 27" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`),
trigger: () => SV('<path d="M8 30 V16 Q8 7 20 7 Q32 7 32 16 V30 Z" fill="rgba(8,4,18,0.75)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><text x="20" y="25" text-anchor="middle" font-size="11" font-weight="900" fill="currentColor">RT</text>'),
btnA: () => SV('<circle cx="20" cy="20" r="14" fill="rgba(8,4,18,0.75)" stroke="#3ddc84" stroke-width="2.6"/><text x="20" y="25" text-anchor="middle" font-size="14" font-weight="900" fill="#3ddc84">A</text>'),
glow: (a) => SV(`<path d="M3 32 Q20 2 37 32" fill="none" stroke="${a}" stroke-width="11" opacity="0.38" stroke-linecap="round"/><g transform="translate(20 15) rotate(-20)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>`),
pink: (a, p) => SV(`<path d="M3 32 Q20 2 37 32" fill="none" stroke="${a}" stroke-width="11" opacity="0.3" stroke-linecap="round"/><path d="M3 32 Q20 2 37 32" fill="none" stroke="${p}" stroke-width="3"/><g transform="translate(20 17) rotate(-20)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>`),
link: (a) => SV(`<path d="M2 30 Q9 12 16 26" fill="none" stroke="${a}" stroke-width="7" opacity="0.45" stroke-linecap="round"/><path d="M24 26 Q31 12 38 30" fill="none" stroke="${a}" stroke-width="7" opacity="0.45" stroke-linecap="round"/><path d="M12 33 Q20 38 28 33" fill="none" stroke="#ffd25a" stroke-width="2.4" stroke-dasharray="2.5 2.5"/><path d="M25 30 L28.5 33 L24.5 35.5" fill="none" stroke="#ffd25a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`),
};
const { DEAL_ZONE, DEAL_WIN, DEAL_LINES } = ONB;
export async function enter(g, step) {
const saved = {
world: g.world, track: g.track, course: g.course, score: g.score, surface: g.surface,
fog: { color: g.scene.fog.color.clone(), density: g.scene.fog.density }, pre: PRE.fn,
rays: { on: RAYS.on, owner: RAYS.owner, dir: RAYS.dir.clone(), col: RAYS.col.clone(), k: RAYS.k },
};
let world;
try { world = await buildPad(g.quality.tier, (f) => step(0.06 + f * 0.62)); } catch (e) { setLook(saved.world.look); setDetail(saved.world.detail !== 'classic'); throw e; }
await step(0.7);
g.scene.remove(saved.world.root); g.scene.add(world.root);
const track = new PadTrack(COURSE); track.car = g.car; world.car = g.car;
g.world = world; g.track = track; g.course = COURSE; g.car.track = track;
g.score = new DriftScore(track); g.score.straights = false;
g.surface = new PadSurface();
g.scene.fog.color.copy(world.fog.color); g.scene.fog.density = world.fog.density;
PRE.fn = world.pre; RAYS.on = 0; RAYS.owner = null;
g.sound.setRegion('summit');
world.setPixelRatio(g.renderer.getPixelRatio());
g.skids.clear();
for (const o of g.scene.children) if (o !== world.root && o !== g.room.root) o.traverse((x) => { for (const m of [].concat(x.material || [])) m.needsUpdate = true; });
const pg = new Proving(g, saved, world, track);
await step(0.8);
return pg;
}
class Proving {
constructor(g, saved, world, track) {
this.g = g; this.saved = saved; this.world = world; this.track = track;
this.kn = new Knockables(g, world);
this.peak = 0; this.angle = 0; this.knocked = 0; this.impacts = 0;
g.pg = this;
g.simulate = (dt, inp) => this.simulate(dt, inp);
g.resetCar = () => this.resetCar();
g.ui.pause = () => this.pauseMenu();
if (!document.getElementById('pg-style')) { const s = document.createElement('style'); s.id = 'pg-style'; s.textContent = CSS; document.head.appendChild(s); }
const tl = g.hud.root.querySelector('.hud-tl');
this.tag = document.createElement('div'); this.tag.className = 'pgtag';
this.tag.innerHTML = '<div class="k">PROVING GROUNDS</div><div class="a num" id="pg-ang">0°</div><div class="p num" id="pg-peak">PEAK 0°</div>'
+ `<div class="pgtest" id="pg-test"><span class="n num">1</span><span class="pips">${TESTS.map(() => '<i></i>').join('')}</span></div>`;
this.zm = new Float32Array(32); this.done = TESTS.map(() => false); this.testAt = 0;
this.first = false; this.back = 'title'; this.card = null; this.cardDue = null; this.finished = false; this.dev = g.input.pad ? 'pad' : g.input.touch ? 'touch' : 'keys'; this.lessonKey = '';
this.gate = 0; this.gk = { steer: 0, slideT: 0, glowT: 0, linked: false };
this.lesson = document.createElement('div'); this.lesson.className = 'pglesson'; this.lesson.hidden = true; this.tag.appendChild(this.lesson);
if (tl) tl.appendChild(this.tag);
this.label = g.hud.root.querySelector('.total-label');
this.showTests();
}
get tutorial() { return this.g.settings.pgTutorial !== false; }
setTutorial(on) { const g = this.g; g.settings.pgTutorial = !!on; g.saveSettings(); this.showTests(); }
tests(dt) {
const g = this.g, sc = g.score, car = g.car;
if (!(sc.inZone && sc.drifting && sc.zoneNear)) return;
this.zm[sc.zoneNear.id] += car.speed * dt;
this.check();
}
check() {
const g = this.g;
let changed = false;
TESTS.forEach((T, k) => { if (!this.done[k] && T.zones.every((z) => this.zm[z] >= T.need)) { this.done[k] = true; changed = true; if (this.tutorial) { g.hud.pop(`${T.n} ✓`, 'bank'); g.sound.ui('bank'); } } });
if (changed) this.showTests();
}
gates(dt, inp) {
const g = this.g, car = g.car, sc = g.score, k = this.gate, K = this.gk, kmh = car.speed * 3.6;
if (k >= LESSONS.length) return;
const id = LESSONS[k].id;
let ok = false;
if (id === 'gas') ok = kmh >= 30;
else if (id === 'steer') { if (kmh > 15) K.steer |= (inp.steer <= -0.5 ? 1 : 0) | (inp.steer >= 0.5 ? 2 : 0); ok = K.steer === 3; }
else if (id === 'slide') { K.slideT = Math.abs(car.beta) * 57.3 >= SLIDE_DEG && car.u > 0 && kmh >= 20 ? K.slideT + dt : 0; ok = K.slideT >= SLIDE_S; }
else if (id === 'glow') { if (sc.inZone && sc.drifting) K.glowT += dt; ok = K.glowT >= GLOW_S; }
else if (id === 'pink') ok = !!(sc.inZone && sc.drifting && sc.sweet);
else if (id === 'link') ok = K.linked;
if (!ok) return;
this.gate++; K.linked = false;
if (this.tutorial) { g.hud.pop(`✓ ${this.lessonLabel(LESSONS[k])}`, 'bank'); g.sound.ui('bank'); }
if (this.gate >= LESSONS.length && this.first && !this.finished) { this.finished = true; this.cardDue = 'finish'; }
}
lessonLabel(L) { return L.id === 'pink' && this.g.settings.palette === 'safe' ? 'TOUCH THE AMBER' : L.label; }
showTests() {
const on = this.tutorial, at = this.done.indexOf(false), all = at < 0;
this.testAt = all ? TESTS.length : at;
this.world.guide(on && !all ? at : -1);
const el = this.tag && this.tag.querySelector('#pg-test'); if (!el) return;
el.hidden = !on;
const n = el.querySelector('.n'); n.textContent = all ? '✓' : String(TESTS[at].n); n.classList.toggle('all', all);
el.querySelectorAll('.pips i').forEach((p, k) => { p.className = this.done[k] ? 'done' : k === at ? 'now' : ''; });
}
lessonChip() {
const g = this.g, inp = g.input, car = g.car;
if (inp.keys && inp.keys.size) this.dev = 'keys';
else if (inp.pad && (Math.abs(inp.pad.axes[0] || 0) > 0.3 || inp.pad.buttons.some((b) => b && (b.pressed || b.value > 0.3)))) this.dev = 'pad';
else if (inp.touch && inp.t && (inp.t.steerOn || inp.t.gas || inp.t.hand || (inp.t.sliderV || 0) > 0.05)) this.dev = 'touch';
const k = !this.tutorial || this.gate >= LESSONS.length ? -1 : this.gate;
const s = g.settings, key = k + ':' + this.dev + ':' + (s.steer || '') + (s.throttle || '') + (s.palette || '') + (sweep('practice') ? ':' + this.gk.steer : '');
if (key === this.lessonKey) return;
this.lessonKey = key;
if (k < 0) { this.lesson.hidden = true; return; }
const L = LESSONS[k];
this.lesson.innerHTML = `<span class="ic">${L.icons.map((i) => this.glyphOf(L, i)).join('')}</span><span class="lb">${this.lessonLabel(L)}</span>${sweep('practice') ? '<span class="pgfill"></span>' : ''}`; this.fillAt = -1;
this.lesson.dataset.lesson = L.id; this.lesson.dataset.dev = this.dev; this.lesson.hidden = false;
}
glyphOf(L, i) {
const way = L.id === 'steer' && sweep('practice') ? { left: 2, right: 1 }[i] : 0; if (!way) return this.glyph(i);
const ok = !!(this.gk.steer & way); return `<span class="gd ${ok ? 'done' : ''}" data-way="${i}">${this.glyph(i)}${ok ? '<svg class="gtick" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.4" fill="#0d2a1c"/><path d="M4.2 8.4l2.7 2.7 5-5.8" fill="none" stroke="#5dffb0" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span>`;
}
point() {
const id = this.tutorial && this.gate < LESSONS.length ? LESSONS[this.gate].id : '', K = this.gk, kmh = this.g.car.speed * 3.6;
let want = '', f = 0;
if (id === 'gas') { want = 'gas'; f = kmh / 30; }
else if (id === 'steer') { want = (K.steer & 2 ? '' : 'left ') + (K.steer & 1 ? '' : 'right ') + (kmh < 15 ? 'gas' : ''); f = K.steer === 1 || K.steer === 2 ? 0.5 : 0; }
else if (id === 'slide') { want = 'hand left right'; f = K.slideT / SLIDE_S; }
else if (id === 'glow') f = K.glowT / GLOW_S;
if (want !== this.want) { this.want = want; const t = document.getElementById('touch'); if (t) t.dataset.want = want.trim(); }
const q = Math.round(Math.max(0, Math.min(1, f)) * 40); if (q !== this.fillAt) { this.fillAt = q; const e = this.lesson.querySelector('.pgfill'); if (e) e.style.transform = `scaleX(${q / 40})`; }
}
glyph(i) {
if (i === '+' || i === '⇄') return `<b>${i}</b>`;
const g = this.g, d = this.dev, s = g.settings, kb = (a) => `<kbd>${keyName(g.input.keysFor(a)[0])}</kbd>`;
if (i === 'glow' || i === 'pink' || i === 'link') { const safe = s.palette === 'safe', a = safe ? '#3d8bff' : '#36f2ff', p = safe ? '#ffb000' : '#ff3fa4'; return GLYPH[i](a, p); }
if (d === 'pad') return i === 'gas' ? GLYPH.trigger() : i === 'hand' ? GLYPH.btnA() : GLYPH.padStick(i === 'left' ? -1 : i === 'right' ? 1 : 0);
if (d === 'touch') {
if (i === 'gas') return s.throttle === 'slider' ? GLYPH.slider() : GLYPH.pedal();
if (i === 'hand') return GLYPH.lever();
const dir = i === 'left' ? -1 : i === 'right' ? 1 : 0; return s.steer === 'tilt' ? GLYPH.tilt(dir) : GLYPH.stick(dir);
}
return i === 'gas' ? kb('up') : i === 'hand' ? kb('hand') : i === 'left' ? kb('left') : i === 'right' ? kb('right') : kb('left') + kb('right');
}
start(opts = {}) {
const g = this.g;
this.first = !!opts.first || ONB.firstPlay(g); this.back = ['worlds', 'race', 'newgo'].includes(opts.back) ? opts.back : 'title';
g.ui.clear(); g.leavePick(); g.setRoom(false); g.stageCar(g.progress.car);
g.retune(); this.place();
g.state = 'run'; g.quality.hold(2);
g.run = { time: 0, progress: 0, lapS: 0, hits: [], wrong: 0, started: performance.now(), odd: null, top: 0 };
g.car.nosCharge = 1; g.acc = 0;
g.cam.snap(g.car);
g.hud.show(true); g.hud.root.classList.add('proving'); if (this.label) { this.labelWas = this.label.textContent; this.label.textContent = 'SESSION'; }
g.showTouch(true); g.input.showNos(g.car.T.car.nos);
g.hud.condition(G.carState(g.progress).damage, G.condition(g.progress));
if (g.settings.steer === 'tilt') g.input.centreTilt();
g.sound.setEngine(G.soundHints(g.progress), g.car.T.car.redline, g.car.T.car.gears);
g.sound.setView('chase'); g.sound.music('race'); g.sound.setPaused(false); g.sound.wake('race');
if (!this.first) { g.hud.msg('FREE DRIVE'); return; }
const tr = g.hud.root.querySelector('.hud-tr');
if (tr) { this.skip = document.createElement('div'); this.skip.className = 'pgskipw'; this.skip.innerHTML = '<button class="btn small" data-pg="skip" data-tpass>Skip</button>'; tr.appendChild(this.skip); taps(this.skip, () => { g.sound.ui('click'); this.act('skip'); }, '[data-pg]'); }
if (opts.deal === false) return;
this.card = 'intro'; g.pause();
}
place() { const g = this.g; g.car.reset(0, 0); g.car.events.length = 0; g.score.reset(); g.acc = 0; }
simulate(dt, inp) {
const g = this.g, car = g.car, sc = g.score;
g.acc = (g.acc || 0) + dt;
let steps = 0;
while (g.acc >= H && steps < 12) {
g.acc -= H; steps++;
car.step(H, inp); if (car.speed > (g.run.top || 0)) g.run.top = car.speed;
for (const e of car.events) this.carEvent(e);
car.events.length = 0;
this.kn.collide(car, H);
sc.update(H, car);
this.tests(H);
for (const e of sc.events) this.scoreEvent(e);
this.gates(H, inp);
sc.events.length = 0;
if (car.T.car.nos && sc.inZone && sc.drifting) car.nosCharge = Math.min(1, car.nosCharge + TUNING.nos.fillPerSec * H * (sc.sweet ? TUNING.nos.sweetBonus : 1));
}
if (g.acc > H) g.acc = 0;
g.run.time += dt;
this.kn.update(dt, g.time);
if (g.nosWas !== car.nosOn) { g.nosWas = car.nosOn; g.sound.nos(car.nosOn); }
if (this.cardDue && g.state === 'run') { this.card = this.cardDue; this.cardDue = null; g.pause(); }
this.lessonChip(); if (sweep('practice')) this.point();
const a = Math.round(Math.abs(car.beta) * 57.3 * (car.speed > 2 ? 1 : 0)); this.angle = a; if (sc.drifting && a > this.peak) this.peak = a;
if (a !== this.shownA) { this.shownA = a; const e = document.getElementById('pg-ang'); if (e) e.textContent = a + '°'; }
if (this.peak !== this.shownP) { this.shownP = this.peak; const e = document.getElementById('pg-peak'); if (e) e.textContent = 'PEAK ' + this.peak + '°'; }
}
carEvent(e) {
const g = this.g, car = g.car, tr = this.track;
if (e.type === 'shift') { g.sound.shift(e.up, e.cut, e.gear); return; }
if (e.type === 'impact') {
this.impacts++;
if (e.graze) { g.grazeFx(e); return; }
const lx = tr.tz[car.trackI] * e.side, lz = -tr.tx[car.trackI] * e.side;
g.sparks.burst([car.x + lx * 1.0, car.y + 0.5, car.z + lz * 1.0], -lx, -lz, e.speed, g.time, g.rnd);
g.cam.hit(clamp(e.speed / 10, 0.15, 1));
g.sound.impact(e.speed > 6 ? 'hard' : 'scrape', clamp(e.speed / 12, 0, 1));
}
if (e.type === 'wall') {
const lost = g.score.chainValue;
g.score.wipe('wall'); g.score.events.length = 0;
g.hud.say({ type: 'hit', lost });
if (lost > 0) g.sound.ui('wipe');
g.hud.flash(); g.flashT = 1;
}
if (e.type === 'graze') { g.grazeFx(e); if (!(g.time - g.grazeT < 1.2)) { g.hud.say({ type: 'scrape' }); g.grazeT = g.time; } }
if (e.type === 'kiss') g.grazeFx(e);
}
scoreEvent(e) {
const g = this.g;
if (e.type === 'link') { g.hud.say(e); g.sound.ui('link'); this.gk.linked = true; }
if (e.type === 'bank' && e.value > 0) { g.hud.say(e); g.sound.ui('bank'); }
if (e.type === 'start') g.sound.ui('zone');
if (e.type === 'hold' && e.add > 0) g.sound.ui('sweet');
if (e.type === 'switch') { g.hud.say(e); g.sound.ui('link'); }
if (e.type === 'brush' && e.points > 0) { g.hud.say(e); g.sound.ui('sweet'); }
if (e.type === 'spin') { g.hud.say(e); g.sound.ui('bank'); }
if (e.type === 'kiss' && (e.points > 0 || !(g.time - g.grazeT < 1.2))) { g.hud.say(e); g.grazeT = g.time; }
}
resetCar() {
const g = this.g;
if (g.score.acc > 0) g.hud.pop('Reset: chain lost', 'wipe');
g.score.wipe('reset'); g.score.events.length = 0;
const total = g.score.total; this.place(); g.score.total = total;
g.skids.lift(); g.cam.snap(g.car); this.kn.home();
}
pauseMenu() {
const g = this.g, ui = g.ui;
ui.clear(); ui.name = 'pause'; ui.el.classList.add('dim');
if (this.card) { this.cardPanel(this.card); this.card = null; return; }
ui.el.innerHTML = `<div class="pause panel pgpause"><div class="phead">${ART.title('PROVING GROUNDS')}</div>
      <div class="pbtns"><button class="btn primary" data-act="resume" data-back>Resume</button>
      <button class="btn" data-pg="reset">Reset car</button>
      <button class="btn" data-pg="tut">${this.tutLabel()}</button>
      <button class="btn" data-pg="garage">Back to garage</button>
      <button class="btn" data-pg="exit">Exit</button></div></div>`;
const panel = ui.el.querySelector('.pgpause');
taps(panel, (b) => { g.sound.ui('click'); this.act(b.dataset.pg); }, '[data-pg]');
this.padNav(panel);
}
cardPanel(which) {
const g = this.g, ui = g.ui;
ui.el.innerHTML = which === 'intro'
? `<div class="pause panel pgpause pgcard" data-card="intro"><div class="phead">${ART.title('THE DEAL')}</div>
        <div class="pgdeal"><div class="pgl">${DEAL_ZONE}<span>${DEAL_LINES[0]}</span></div><div class="pgl">${DEAL_WIN}<span>${DEAL_LINES[1]}</span></div></div>
        <div class="pbtns"><button class="btn primary" data-pg="go" data-back>Let's go</button><button class="btn" data-pg="skip">Skip</button></div></div>`
: `<div class="pause panel pgpause pgcard" data-card="finish"><div class="phead">${ART.title('READY')}</div>
        <div class="pgtest"><span class="pips">${LESSONS.map((_, k) => `<i class="${k < this.gate ? 'done' : ''}"></i>`).join('')}</span></div>
        <div class="pbtns"><button class="btn primary" data-pg="race">Let's race</button><button class="btn" data-pg="more" data-back>Keep driving</button></div></div>`;
const panel = ui.el.querySelector('.pgpause');
taps(panel, (b) => { g.sound.ui('click'); this.act(b.dataset.pg); }, '[data-pg]');
this.padNav(panel);
}
tutLabel() { return this.tutorial ? 'Tutorial: On' : 'Tutorial: Off'; }
act(a) {
const g = this.g;
if (a === 'reset') { this.resetCar(); g.resume(); }
if (a === 'tut') { this.setTutorial(!this.tutorial); const b = g.ui.el.querySelector('[data-pg="tut"]'); if (b) b.textContent = this.tutLabel(); }
if (a === 'garage' || a === 'exit') this.exit(a === 'garage' ? 'garage' : this.back);
if (a === 'go' || a === 'more') g.resume();
if (a === 'skip') this.exit(this.back);
if (a === 'race') this.exit(this.back === 'race' || this.back === 'newgo' ? 'race' : 'worlds');
}
padNav(panel) {
const g = this.g, btns = [...panel.querySelectorAll('.btn')];
let at = 0, prev = { a: true, up: true, dn: true };
const show = () => btns.forEach((b, k) => b.classList.toggle('pgfocus', k === at && !!g.input.pad));
const tick = () => {
if (!panel.isConnected) return;
if (g.nav) { for (const b of btns) b.classList.remove('pgfocus'); return; }
const p = g.input.pad;
if (p) {
const b = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)), y = p.axes[1] || 0;
const now = { a: b(0), up: b(12) || y < -0.6, dn: b(13) || y > 0.6 };
if (now.up && !prev.up) at = (at + btns.length - 1) % btns.length;
if (now.dn && !prev.dn) at = (at + 1) % btns.length;
if (now.a && !prev.a) { const el = btns[at]; if (el.dataset.pg) { g.sound.ui('click'); this.act(el.dataset.pg); } else g.ui.tap(el); }
prev = now;
}
show();
requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
}
async exit(to) {
const g = this.g;
if (g.loading) return;
ONB.done(g);
await g.busy('Leaving the proving grounds', async (step) => { this.restore(); await step(0.5); });
if (to === 'garage') { g.enterGarage(); g.ui.garage(); g.sound.music('menu'); }
else if (to === 'race') ONB.firstRace(g);
else { g.toTitle(); if (to === 'worlds' && g.ui.name === 'title') g.ui.worlds(); if (to === 'newgo' && g.ui.name === 'title') ONB.choose(g.ui); }
}
restore() {
const g = this.g, s = this.saved;
delete g.simulate; delete g.resetCar; delete g.ui.pause;
g.pg = null; { const t = document.getElementById('touch'); if (t) delete t.dataset.want; }
g.scene.remove(this.world.root); this.kn.dispose(); this.world.dispose();
setLook(s.world.look); setDetail(s.world.detail !== 'classic');
g.world = s.world; s.world.root.visible = true; g.scene.add(s.world.root);
g.track = s.track; g.course = s.course; g.car.track = s.track; g.score = new DriftScore(s.track); g.surface = s.surface;
g.scene.fog.color.copy(s.fog.color); g.scene.fog.density = s.fog.density;
PRE.fn = s.pre; RAYS.on = s.rays.on; RAYS.owner = s.rays.owner; RAYS.k = s.rays.k; RAYS.dir.copy(s.rays.dir); RAYS.col.copy(s.rays.col);
g.sound.setRegion(s.course.region); g.sound.nos(false); g.nosWas = false;
g.world.setPixelRatio(g.renderer.getPixelRatio());
g.skids.clear();
for (const o of g.scene.children) if (o !== g.world.root && o !== g.room.root) o.traverse((x) => { for (const m of [].concat(x.material || [])) m.needsUpdate = true; });
g.hud.root.classList.remove('proving'); if (this.label) this.label.textContent = this.labelWas || 'BANKED'; this.tag.remove(); this.lesson.remove(); if (this.skip) this.skip.remove();
g.applyPalette(); g.applyReflect();
g.parkAtStart(); g.cam.snap(g.car);
g.state = 'title';
}
stats() { return { time: this.g.run.time, angle: this.angle, peak: this.peak, total: this.g.score.total, knocked: this.kn.knocked, moving: this.kn.moving, impacts: this.impacts, hit: this.track.hit, tutorial: this.tutorial, testAt: this.testAt, done: this.done.slice(), guide: this.world.guideAt, first: this.first, back: this.back, finished: this.finished, lesson: this.lesson.hidden ? null : this.lesson.dataset.lesson, gate: this.gate, dev: this.dev, zm: Array.from(this.zm.slice(0, TESTS.length + 1), (v) => Math.round(v)) }; }
}
const KIND = { cone: { r: 0.2, lie: 0.17, e: 0.35, drag: 0.004, hop: 0.12 }, drum: { r: 0.3, lie: 0.29, e: 0.25, drag: 0.03, hop: 0.05 } };
const DRUM_COL = ['#c8202a', '#2a5ab8', '#e8b020', '#d8d8dc'];
class Knockables {
constructor(g, world) {
this.g = g; this.knocked = 0; this.moving = 0; this.sndT = -1;
this.items = knockables().map((k, i) => ({ kind: k.kind, K: KIND[k.kind], hx: k.x, hz: k.z, x: k.x, z: k.z, y: 0, vx: 0, vz: 0, vy: 0, yaw: (i * 2.399) % (Math.PI * 2), yr: 0, tilt: 0, ax: 1, az: 0, down: false, still: 0, live: false, idx: 0 }));
const make = (kind, geo) => {
const list = this.items.filter((o) => o.kind === kind);
list.forEach((o, k) => { o.idx = k; });
const m = world.place(kind === 'cone' ? 'cones' : 'drums', geo, list.map((o, k) => [o.x, o.z, o.yaw, 1, kind === 'drum' ? new THREE.Color(DRUM_COL[k % 4]) : null, 0]));
m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
for (const o of list) o.mesh = m;
return m;
};
this.cones = make('cone', K.cone()); this.drums = make('drum', K.drum());
this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); this.axis = new THREE.Vector3();
}
collide(car) {
const C = car.T.car, hl = C.halfLength, hw = C.halfWidth;
for (const o of this.items) {
if (Math.abs(o.x - car.x) > 3.4 || Math.abs(o.z - car.z) > 3.4) continue;
const c = gapTo(car.x, car.z, car.psi, hl, hw, o.x, o.z, o.K.r);
if (c.gap >= 0) continue;
const nx = c.x, nz = c.z, ox = o.x - car.x - nx * o.K.r, oz = o.z - car.z - nz * o.K.r;
const pvx = car.vx + car.r * oz, pvz = car.vz - car.r * ox, vn = (pvx - o.vx) * nx + (pvz - o.vz) * nz;
o.x -= nx * c.gap; o.z -= nz * c.gap;
if (vn <= 0.05) continue;
const tx = -nz, tz = nx, vt = pvx * tx + pvz * tz;
o.vx += nx * vn * (1 + o.K.e) + tx * vt * 0.25; o.vz += nz * vn * (1 + o.K.e) + tz * vt * 0.25;
o.vy = Math.max(o.vy, Math.min(4, vn * o.K.hop * (o.down ? 0.3 : 1))); o.yr += (Math.random() - 0.5) * vn * 1.2;
if (!o.down && vn > 1.2) { o.down = true; o.ax = nz; o.az = -nx; this.knocked++; }
o.live = true; o.still = 0;
const k = o.K.drag * Math.min(1, vn / 8); car.vx -= nx * vn * k; car.vz -= nz * vn * k;
if (this.g.time - this.sndT > 0.08) { this.sndT = this.g.time; this.g.sound.impact(o.kind === 'drum' ? 'scrape' : 'graze', clamp(vn / (o.kind === 'drum' ? 14 : 30), 0.04, o.kind === 'drum' ? 0.5 : 0.16)); }
}
}
update(dt) {
const g = this.g, car = g.car, N = this.n2 || (this.n2 = { x: 0, z: 0 }); let moving = 0, dirty = false;
for (const o of this.items) {
if (o.live) {
moving++;
o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.vy -= 9.81 * dt; o.yaw += o.yr * dt;
if (o.y <= 0) { o.y = 0; o.vy = o.vy < -1.2 ? -o.vy * 0.3 : 0; }
const v = Math.hypot(o.vx, o.vz), f = (o.y > 0 ? 0.5 : o.down ? 5.5 : 7) * dt;
if (v <= f) { o.vx = 0; o.vz = 0; } else { o.vx -= o.vx / v * f; o.vz -= o.vz / v * f; }
o.yr *= Math.max(0, 1 - dt * 2.5);
if (o.down && o.tilt < Math.PI / 2) o.tilt = Math.min(Math.PI / 2, o.tilt + dt * 7);
const d = sdf(o.x, o.z, N); if (d < o.K.r) { o.x -= N.x * (o.K.r - d); o.z -= N.z * (o.K.r - d); const vn = o.vx * N.x + o.vz * N.z; if (vn > 0) { o.vx -= N.x * vn * 1.4; o.vz -= N.z * vn * 1.4; } }
if (v < 0.03 && o.y === 0 && o.vy === 0 && Math.abs(o.yr) < 0.05 && (!o.down || o.tilt >= Math.PI / 2)) o.live = false;
this.draw(o); dirty = true;
} else if (o.down || Math.hypot(o.x - o.hx, o.z - o.hz) > 0.3) {
o.still += dt;
if (o.still > 6 && Math.hypot(car.x - o.hx, car.z - o.hz) > 30 && Math.hypot(car.x - o.x, car.z - o.z) > 30) { this.up(o); this.draw(o); dirty = true; }
}
}
this.moving = moving;
if (dirty) { this.cones.instanceMatrix.needsUpdate = true; this.drums.instanceMatrix.needsUpdate = true; }
}
up(o) { Object.assign(o, { x: o.hx, z: o.hz, y: 0, vx: 0, vz: 0, vy: 0, yr: 0, tilt: 0, down: false, still: 0, live: false }); }
home() { for (const o of this.items) { this.up(o); this.draw(o); } this.cones.instanceMatrix.needsUpdate = true; this.drums.instanceMatrix.needsUpdate = true; }
draw(o) {
this.q.setFromAxisAngle(this.axis.set(0, 1, 0), o.yaw);
if (o.tilt > 0) { this.q2.setFromAxisAngle(this.axis.set(o.ax, 0, o.az), o.tilt); this.q.premultiply(this.q2); }
this.m4.compose(this.v.set(o.x, o.y + Math.sin(o.tilt) * o.K.lie, o.z), this.q, this.s);
o.mesh.setMatrixAt(o.idx, this.m4);
}
dispose() { }
}

