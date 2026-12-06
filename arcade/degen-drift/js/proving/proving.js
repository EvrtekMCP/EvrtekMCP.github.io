// DEGEN DRIFT: the PROVING GROUNDS (12-02; Evrtek after playing 1.2.4: "we need a 'proving grounds' more open playground
// area to test out the car. There should be obstacles, stuff to drift around, stuff to drift through or under, but
// mostly just to get a better feel for the game"). Free driving on an open lot (pad.js, padworld.js) in the player's own
// car with its tune and parts: no clock, no rivals, nothing to fail, and nothing paid: no credits, no XP, no damage, no
// runs, bests or achievements counted. The drift HUD runs for the feel of it (a session total, the live angle and the
// peak); the pause has Resume, Reset car, the tutorial's toggle (12-03), Back to garage and Exit.
// How it sits in the game: main.js openProvingGrounds() loads this module behind the loading screen and calls enter(),
// which builds the lot, puts the course's world, road and score aside (kept, not disposed: leaving is quick) and points
// the game at the lot's own. For the time it is open the game object's simulate() and resetCar() and the menu's pause()
// are this module's (own properties over the class's methods, removed on the way out), so main.js's frame loop, input,
// camera, effects, sound and HUD run as in a race while the race's lap, finish and payout are never reached.
// 12-03 (Evrtek: "It should be more of an area to learn to feel the drifts ... This area is supposed to feel like a
// tutorial area so some arrows could guide you to the first and second drift tests. The tutorial mode could be a
// toggle."): seven drift tests in an order (pad.js TESTS), each a drift zone that scores as a course's does (IN THE
// ZONE, SWEET SPOT, the chain and its multiplier) and nothing anywhere else. A test is done once each of its zones has
// been drifted for its share of metres in the band; with the tutorial on (the pause's toggle, kept in the settings, on
// the first time) the arrows lead from the start box to the first test not yet done, and a small marker in the corner
// shows which (its number, a pip for each test, lit when done). Off: free roam, no arrows, no marker.
// 12-03, later (Evrtek: the first play should explain the game's objective and give "a nice little ease-in tutorial
// about how to play"; a new game goes from the car pick straight in, js/onboard.js): with the tutorial on, a chip under
// the test marker shows one lesson as the device in use draws it (keys, the phone's own controls, a pad) and two or three
// words (the lessons: the next paragraph).
// The first play (until the lot has been left once) also opens on the deal (THE DEAL: the game's objective, two short
// lines), wears a SKIP under the pause button, and once the lessons are done says READY (Let's race, or Keep driving);
// any way out of it counts it done and leads where the player was going (the worlds, after a new game's pick).
// 12-03, after the new-player review (review/2026-12-03_new-player-review.md M2, M3, M4, M8; via Dirigent): "teach by
// doing, one idea per gate"; a gate passes only when the player has done it. The chip is now six gates in order (LESSONS
// below), each a control's real name or two or three words: GAS (30 km/h), STEER (both ways), HANDBRAKE + STEER (a slide
// held 1 s), SLIDE IN THE GLOW (1.5 s drifting in a test's band), TOUCH THE PINK (the sweet spot), LINK TWO ZONES (a
// chain carried into the next zone). The gas and the wheel come first on every device, so on a phone the pedal and the
// stick are the first thing taught. The first play's READY comes when all six are done; the deal states the real goal
// (stars open worlds; beating the seven foes wins the game). The tests and their arrows are as before.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.8';
import { TUNING } from '../config.js?v=1.2.8';
import { setLook, setDetail } from '../look.js?v=1.2.8';
import { PRE, RAYS } from '../post.js?v=1.2.8';
import { DriftScore } from '../scoring.js?v=1.2.8';
import * as G from '../garage.js?v=1.2.8';
import * as ART from '../art.js?v=1.2.8';
import { taps } from '../loader.js?v=1.2.8';
import * as K from '../scenery/props.js?v=1.2.8';
import { buildPad } from './padworld.js?v=1.2.8';
import { PadTrack, PadSurface, knockables, gapTo, sdf, TESTS } from './pad.js?v=1.2.8';
import { keyName } from '../input.js?v=1.2.8';
import * as ONB from '../onboard.js?v=1.2.8';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const H = 1 / 120;
// the course the game reads while the lot is open (no stars, no bests: nothing on it is ever rated or kept)
export const COURSE = { id: 'proving', name: 'PROVING GROUNDS', region: 'proving', road: 1, stars: [Infinity, Infinity, Infinity], degenerate: Infinity, proving: true };

// the HUD's few changes (a class on it, removed on the way out): the lap's bar, percentage and clock and the car's
// condition give way to the lot's name, the slide angle as a number and the session's peak; the total reads SESSION
const CSS = `
.hud.proving .hud-tl .lapbar, .hud.proving .hud-tl .lap, .hud.proving .hud-tl .cond { display: none; }
.pgtag { display: grid; gap: 0.15rem; font-weight: 800; color: rgba(233,224,255,0.92); text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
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
// the lessons (the review's gates), in order, and what each is drawn with (as the device in use has them); each passes
// only once it has been done (Proving.gates below)
const LESSONS = [
  { id: 'gas', label: 'GAS', icons: ['gas'] },                                  // 30 km/h
  { id: 'steer', label: 'STEER', icons: ['left', 'right'] },                     // the wheel turned both ways, rolling
  { id: 'slide', label: 'HANDBRAKE + STEER', icons: ['hand', '+', 'steer'] },    // a slide of SLIDE_DEG or more held 1 s
  { id: 'glow', label: 'SLIDE IN THE GLOW', icons: ['glow'] },                   // 1.5 s drifting in a test's band, all told
  { id: 'pink', label: 'TOUCH THE PINK', icons: ['pink'] },                      // the sweet spot (amber with the safe colours)
  { id: 'link', label: 'LINK TWO ZONES', icons: ['link'] },                      // a chain carried into the next zone
];
const SLIDE_DEG = 15, SLIDE_S = 1, GLOW_S = 1.5;
const SV = (body, vb = '0 0 40 40') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const GLYPH = {
  // a phone's own controls (js/input.js draws them so): the stick's ring and knob, tilt, the gas pad, the slider, the handbrake
  stick: (dir = 0) => SV(`<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.7"/><circle cx="${20 + dir * 6}" cy="20" r="6.5" fill="currentColor"/>${dir ? `<path d="M${20 + dir * 15} 14 L${20 + dir * 19} 20 L${20 + dir * 15} 26" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : '<path d="M3 20h4M33 20h4" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/>'}`),
  tilt: (dir = 0) => SV(`<g transform="rotate(${dir ? dir * -22 : -14} 20 20)"><rect x="6" y="13" width="28" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.6"/></g>${dir ? '' : '<g transform="rotate(14 20 20)" opacity="0.45"><rect x="6" y="13" width="28" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></g>'}`),
  pedal: () => SV('<rect x="9" y="4" width="22" height="34" rx="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14 12h12M14 18h12M14 24h12M14 30h12" stroke="currentColor" stroke-width="2"/>'),
  slider: () => SV('<rect x="14" y="3" width="12" height="34" rx="5" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="11" y="9" width="18" height="7" rx="3" fill="currentColor"/>'),
  lever: () => SV('<path d="M10 32 L28 10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="9" r="5" fill="currentColor"/><path d="M6 33h14" stroke="currentColor" stroke-width="3"/>'),
  // a pad's: the left stick, the right trigger, the A button
  padStick: (dir = 0) => SV(`<circle cx="20" cy="20" r="15" fill="rgba(8,4,18,0.75)" stroke="currentColor" stroke-width="2.4"/><circle cx="${20 + dir * 5}" cy="20" r="7.5" fill="none" stroke="currentColor" stroke-width="2.4"/><text x="${20 + dir * 5}" y="23.5" text-anchor="middle" font-size="9" font-weight="900" fill="currentColor">L</text>${dir ? `<path d="M${20 + dir * 14} 13 L${20 + dir * 19} 20 L${20 + dir * 14} 27" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`),
  trigger: () => SV('<path d="M8 30 V16 Q8 7 20 7 Q32 7 32 16 V30 Z" fill="rgba(8,4,18,0.75)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><text x="20" y="25" text-anchor="middle" font-size="11" font-weight="900" fill="currentColor">RT</text>'),
  btnA: () => SV('<circle cx="20" cy="20" r="14" fill="rgba(8,4,18,0.75)" stroke="#3ddc84" stroke-width="2.6"/><text x="20" y="25" text-anchor="middle" font-size="14" font-weight="900" fill="#3ddc84">A</text>'),
  // a zone's band (the glow), its sweet line (the pink), two bands and a car carried from one to the next (the link); in the
  // zone colours in use (cyan and pink, or blue and amber)
  glow: (a) => SV(`<path d="M3 32 Q20 2 37 32" fill="none" stroke="${a}" stroke-width="11" opacity="0.38" stroke-linecap="round"/><g transform="translate(20 15) rotate(-20)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>`),
  pink: (a, p) => SV(`<path d="M3 32 Q20 2 37 32" fill="none" stroke="${a}" stroke-width="11" opacity="0.3" stroke-linecap="round"/><path d="M3 32 Q20 2 37 32" fill="none" stroke="${p}" stroke-width="3"/><g transform="translate(20 17) rotate(-20)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>`),
  link: (a) => SV(`<path d="M2 30 Q9 12 16 26" fill="none" stroke="${a}" stroke-width="7" opacity="0.45" stroke-linecap="round"/><path d="M24 26 Q31 12 38 30" fill="none" stroke="${a}" stroke-width="7" opacity="0.45" stroke-linecap="round"/><path d="M12 33 Q20 38 28 33" fill="none" stroke="#ffd25a" stroke-width="2.4" stroke-dasharray="2.5 2.5"/><path d="M25 30 L28.5 33 L24.5 35.5" fill="none" stroke="#ffd25a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`),
};
// the deal's two pictures: a zone's band with its sweet line and a car sliding through; a star, on to the crown
const DEAL_ZONE = SV('<path d="M4 34 Q20 6 36 30" fill="none" stroke="#36f2ff" stroke-width="9" opacity="0.3"/><path d="M4 34 Q20 6 36 30" fill="none" stroke="#ff3fa4" stroke-width="2.4"/><g transform="translate(19 17) rotate(-12)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>');
const DEAL_WIN = SV('<path d="M10 9 L12.6 15.2 L19.2 15.6 L14.1 19.8 L15.8 26.3 L10 22.7 L4.2 26.3 L5.9 19.8 L0.8 15.6 L7.4 15.2 Z" fill="#ffd25a" stroke="#7a4a00" stroke-width="1.2"/><path d="M19.5 19 h4 M22 16.5 l2.5 2.5 l-2.5 2.5" stroke="#e9e0ff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 27 L27 15 L31 20 L34 13 L37 20 L39.5 15 L39.5 27 Z" fill="#ff3fa4" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>');

export async function enter(g, step) {
  const saved = {
    world: g.world, track: g.track, course: g.course, score: g.score, surface: g.surface,
    fog: { color: g.scene.fog.color.clone(), density: g.scene.fog.density }, pre: PRE.fn,
    rays: { on: RAYS.on, owner: RAYS.owner, dir: RAYS.dir.clone(), col: RAYS.col.clone(), k: RAYS.k },
  };
  let world;
  try { world = await buildPad(g.quality.tier, (f) => step(0.06 + f * 0.62)); } catch (e) { setLook(saved.world.look); setDetail(saved.world.detail !== 'classic'); throw e; } // (nothing else was touched yet)
  await step(0.7);
  // the lot in, the course's world put aside as it is
  g.scene.remove(saved.world.root); g.scene.add(world.root);
  const track = new PadTrack(COURSE); track.car = g.car; world.car = g.car;
  g.world = world; g.track = track; g.course = COURSE; g.car.track = track;
  g.score = new DriftScore(track); g.score.straights = false; // (no speed cameras, no paid switchbacks on straights)
  g.surface = new PadSurface();
  g.scene.fog.color.copy(world.fog.color); g.scene.fog.density = world.fog.density;
  PRE.fn = world.pre; RAYS.on = 0; RAYS.owner = null;
  g.sound.setRegion('summit'); // the sound's open air
  world.setPixelRatio(g.renderer.getPixelRatio());
  g.skids.clear();
  // what outlives the lot (the car, the smoke, the skids, a ghost) recompiles with its fog (look.js bumps the epoch)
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
    // the game's own hooks, for as long as the lot is open (see the head of this file)
    g.simulate = (dt, inp) => this.simulate(dt, inp);
    g.resetCar = () => this.resetCar();
    g.ui.pause = () => this.pauseMenu();
    if (!document.getElementById('pg-style')) { const s = document.createElement('style'); s.id = 'pg-style'; s.textContent = CSS; document.head.appendChild(s); }
    const tl = g.hud.root.querySelector('.hud-tl');
    this.tag = document.createElement('div'); this.tag.className = 'pgtag';
    this.tag.innerHTML = '<div class="k">PROVING GROUNDS</div><div class="a num" id="pg-ang">0°</div><div class="p num" id="pg-peak">PEAK 0°</div>'
      + `<div class="pgtest" id="pg-test"><span class="n num">1</span><span class="pips">${TESTS.map(() => '<i></i>').join('')}</span></div>`;
    // 12-03 the tests: the metres drifted in each zone's band, which tests are done, the tutorial's guide
    this.zm = new Float32Array(32); this.done = TESTS.map(() => false); this.testAt = 0;
    this.first = false; this.back = 'title'; this.card = null; this.cardDue = null; this.finished = false; this.dev = g.input.pad ? 'pad' : g.input.touch ? 'touch' : 'keys'; this.lessonKey = '';
    this.gate = 0; this.gk = { steer: 0, slideT: 0, glowT: 0, linked: false }; // (12-03 the lessons: the one in hand, and what it has seen)
    this.lesson = document.createElement('div'); this.lesson.className = 'pglesson'; this.lesson.hidden = true; this.tag.appendChild(this.lesson); // (under the test marker, clear of the score)
    if (tl) tl.appendChild(this.tag);
    this.label = g.hud.root.querySelector('.total-label');
    this.showTests();
  }
  // ---------------------------------------------------------------- the tests and the tutorial
  get tutorial() { return this.g.settings.pgTutorial !== false; } // (on the first time: never set)
  setTutorial(on) { const g = this.g; g.settings.pgTutorial = !!on; g.saveSettings(); this.showTests(); }
  // the drift that counts toward a test: scored in a zone's band (the score's own inZone and drifting), by the metre
  tests(dt) {
    const g = this.g, sc = g.score, car = g.car;
    if (!(sc.inZone && sc.drifting && sc.zoneNear)) return;
    this.zm[sc.zoneNear.id] += car.speed * dt;
    this.check();
  }
  // which tests are done (each zone of it drifted for its share)
  check() {
    const g = this.g;
    let changed = false;
    TESTS.forEach((T, k) => { if (!this.done[k] && T.zones.every((z) => this.zm[z] >= T.need)) { this.done[k] = true; changed = true; if (this.tutorial) { g.hud.pop(`${T.n} ✓`, 'bank'); g.sound.ui('bank'); } } });
    if (changed) this.showTests();
  }
  // 12-03 the lessons: the one in hand passes only when it is done (the step's input, the car, the score), then the next;
  // the first play's READY once all six are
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
  // the guide's arrows into the first test not done, and the marker (its number and a pip a test); none with it off
  showTests() {
    const on = this.tutorial, at = this.done.indexOf(false), all = at < 0;
    this.testAt = all ? TESTS.length : at;
    this.world.guide(on && !all ? at : -1);
    const el = this.tag && this.tag.querySelector('#pg-test'); if (!el) return;
    el.hidden = !on;
    const n = el.querySelector('.n'); n.textContent = all ? '✓' : String(TESTS[at].n); n.classList.toggle('all', all);
    el.querySelectorAll('.pips i').forEach((p, k) => { p.className = this.done[k] ? 'done' : k === at ? 'now' : ''; });
  }
  // the control the next test is about (tutorial on), drawn for the device last used: keys held, a pad's stick or
  // buttons moved, or a phone's controls touched
  lessonChip() {
    const g = this.g, inp = g.input, car = g.car;
    if (inp.keys && inp.keys.size) this.dev = 'keys';
    else if (inp.pad && (Math.abs(inp.pad.axes[0] || 0) > 0.3 || inp.pad.buttons.some((b) => b && (b.pressed || b.value > 0.3)))) this.dev = 'pad';
    else if (inp.touch && inp.t && (inp.t.steerOn || inp.t.gas || inp.t.hand || (inp.t.sliderV || 0) > 0.05)) this.dev = 'touch';
    const k = !this.tutorial || this.gate >= LESSONS.length ? -1 : this.gate;
    const s = g.settings, key = k + ':' + this.dev + ':' + (s.steer || '') + (s.throttle || '') + (s.palette || '');
    if (key === this.lessonKey) return;
    this.lessonKey = key;
    if (k < 0) { this.lesson.hidden = true; return; }
    const L = LESSONS[k];
    this.lesson.innerHTML = `<span class="ic">${L.icons.map((i) => this.glyph(i)).join('')}</span><span class="lb">${this.lessonLabel(L)}</span>`;
    this.lesson.dataset.lesson = L.id; this.lesson.dataset.dev = this.dev; this.lesson.hidden = false;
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
  // ---------------------------------------------------------------- driving
  start(opts = {}) {
    const g = this.g;
    this.first = !!opts.first || ONB.firstPlay(g); this.back = ['worlds', 'race'].includes(opts.back) ? opts.back : 'title'; // (12-03; 'race': a new career's first race, ruling 66)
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
    // 12-03 the first play: SKIP under the pause button the whole time, and the deal before the car moves
    const tr = g.hud.root.querySelector('.hud-tr');
    if (tr) { this.skip = document.createElement('div'); this.skip.className = 'pgskipw'; this.skip.innerHTML = '<button class="btn small" data-pg="skip" data-tpass>Skip</button>'; tr.appendChild(this.skip); taps(this.skip, () => { g.sound.ui('click'); this.act('skip'); }, '[data-pg]'); }
    this.card = 'intro'; g.pause();
  }
  // the car to the start box, stopped
  place() { const g = this.g; g.car.reset(0, 0); g.car.events.length = 0; g.score.reset(); g.acc = 0; }
  // main.js's fixed 120 Hz step, without the lap: the car, its knocks, the knockables, the score (no payout anywhere)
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
    this.lessonChip();
    // the HUD's own numbers
    const a = Math.round(Math.abs(car.beta) * 57.3 * (car.speed > 2 ? 1 : 0)); this.angle = a; if (sc.drifting && a > this.peak) this.peak = a;
    if (a !== this.shownA) { this.shownA = a; const e = document.getElementById('pg-ang'); if (e) e.textContent = a + '°'; }
    if (this.peak !== this.shownP) { this.shownP = this.peak; const e = document.getElementById('pg-peak'); if (e) e.textContent = 'PEAK ' + this.peak + '°'; }
  }
  // a knock: the sparks, the camera's kick and the sound as in a race, and never any damage here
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
      g.hud.pop(lost > 0 ? `WALL HIT −${lost.toLocaleString('en-US')}` : 'WALL HIT', 'wipe'); // 12-03: the same three words as a race's (js/main.js)
      if (lost > 0) g.sound.ui('wipe');
      g.hud.flash(); g.flashT = 1;
    }
    if (e.type === 'graze') { g.grazeFx(e); if (!(g.time - g.grazeT < 1.2)) { g.hud.pop('WALL BRUSH', 'graze'); g.grazeT = g.time; } }
    if (e.type === 'kiss') g.grazeFx(e);
  }
  // the score's moments as in a race (no achievements counted, no cameras here)
  scoreEvent(e) {
    const g = this.g;
    if (e.type === 'link') { g.hud.pop(`Linked ×${e.mult}`, 'link'); g.sound.ui('link'); this.gk.linked = true; }
    if (e.type === 'bank' && e.value > 0) { g.hud.pop(`Banked +${e.value.toLocaleString('en-US')}`, 'bank'); g.sound.ui('bank'); }
    if (e.type === 'start') g.sound.ui('zone');
    if (e.type === 'hold' && e.add > 0) g.sound.ui('sweet');
    if (e.type === 'switch') { g.hud.pop(`Switchback ×${e.mult}`, 'link switch'); g.sound.ui('link'); }
    if (e.type === 'kiss' && (e.points > 0 || !(g.time - g.grazeT < 1.2))) { g.hud.pop(e.points > 0 ? `WALL KISS +${e.points.toLocaleString('en-US')}` : 'WALL KISS', 'kiss'); g.grazeT = g.time; }
  }
  // R, a pad's Y, or Reset car in the pause: back to the start box, the chain lost, the cones and drums back up
  resetCar() {
    const g = this.g;
    if (g.score.acc > 0) g.hud.pop('Reset: chain lost', 'wipe');
    g.score.wipe('reset'); g.score.events.length = 0;
    const total = g.score.total; this.place(); g.score.total = total; // (the session's total stays)
    g.skids.lift(); g.cam.snap(g.car); this.kn.home();
  }
  // ---------------------------------------------------------------- the pause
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
  // 12-03 the first play's cards, as a pause (Esc, Start or B carries on, as from the pause): the deal, and READY
  cardPanel(which) {
    const g = this.g, ui = g.ui;
    ui.el.innerHTML = which === 'intro'
      ? `<div class="pause panel pgpause pgcard" data-card="intro"><div class="phead">${ART.title('THE DEAL')}</div>
        <div class="pgdeal"><div class="pgl">${DEAL_ZONE}<span>Drift in the glow. Points earn stars.</span></div><div class="pgl">${DEAL_WIN}<span>Stars open worlds. Beat all seven foes to win.</span></div></div>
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
    if (a === 'race') this.exit(this.back === 'race' ? 'race' : 'worlds');
  }
  // a pad on the pause: up and down (the d-pad or the stick) move between the buttons, A presses one; B and Start are
  // the game's own (they resume, main.js frame). The keyboard's Tab and Enter work as on any page.
  padNav(panel) {
    const g = this.g, btns = [...panel.querySelectorAll('.btn')];
    let at = 0, prev = { a: true, up: true, dn: true };
    const show = () => btns.forEach((b, k) => b.classList.toggle('pgfocus', k === at && !!g.input.pad));
    const tick = () => {
      if (!panel.isConnected) return;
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
  // ---------------------------------------------------------------- the way out
  async exit(to) {
    const g = this.g;
    if (g.loading) return;
    ONB.done(g); // 12-03: the first play counts done however it is left (js/onboard.js)
    await g.busy('Leaving the proving grounds', async (step) => { this.restore(); await step(0.5); });
    if (to === 'garage') { g.enterGarage(); g.ui.garage(); g.sound.music('menu'); }
    else if (to === 'race') ONB.firstRace(g); // 12-03 (ruling 66): a new career's first play leads straight into its first race
    else { g.toTitle(); if (to === 'worlds' && g.ui.name === 'title') g.ui.worlds(); }
  }
  // everything enter() changed, back as it was; the lot is disposed
  restore() {
    const g = this.g, s = this.saved;
    delete g.simulate; delete g.resetCar; delete g.ui.pause;
    g.pg = null;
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
  // the tests' read-out: nothing here may pay (tools/test/proving.mjs)
  stats() { return { time: this.g.run.time, angle: this.angle, peak: this.peak, total: this.g.score.total, knocked: this.kn.knocked, moving: this.kn.moving, impacts: this.impacts, hit: this.track.hit, tutorial: this.tutorial, testAt: this.testAt, done: this.done.slice(), guide: this.world.guideAt, first: this.first, back: this.back, finished: this.finished, lesson: this.lesson.hidden ? null : this.lesson.dataset.lesson, gate: this.gate, dev: this.dev, zm: Array.from(this.zm.slice(0, TESTS.length + 1), (v) => Math.round(v)) }; }
}

// ---------------------------------------------------------------- the cones and drums
// knocked by the car's box (pad.js gapTo): thrown off along the contact's normal at the speed the car's corner closes
// on them (plus a little of its sideways speed and a hop), they slide, tumble over and settle; they cost the car almost
// nothing (a cone a few grams of speed, a drum a little more). A displaced one stands back up at home once it has
// lain still a while with the car well away, and every one does at a reset.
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
  // every 1/120 s: the car's box against every one near it
  collide(car) {
    const C = car.T.car, hl = C.halfLength, hw = C.halfWidth;
    for (const o of this.items) {
      if (Math.abs(o.x - car.x) > 3.4 || Math.abs(o.z - car.z) > 3.4) continue;
      const c = gapTo(car.x, car.z, car.psi, hl, hw, o.x, o.z, o.K.r);
      if (c.gap >= 0) continue;
      const nx = c.x, nz = c.z, ox = o.x - car.x - nx * o.K.r, oz = o.z - car.z - nz * o.K.r; // the touching point, from the car's middle
      const pvx = car.vx + car.r * oz, pvz = car.vz - car.r * ox, vn = (pvx - o.vx) * nx + (pvz - o.vz) * nz;
      o.x -= nx * c.gap; o.z -= nz * c.gap; // out of the box
      if (vn <= 0.05) continue;
      const tx = -nz, tz = nx, vt = pvx * tx + pvz * tz;
      o.vx += nx * vn * (1 + o.K.e) + tx * vt * 0.25; o.vz += nz * vn * (1 + o.K.e) + tz * vt * 0.25;
      o.vy = Math.max(o.vy, Math.min(4, vn * o.K.hop * (o.down ? 0.3 : 1))); o.yr += (Math.random() - 0.5) * vn * 1.2;
      if (!o.down && vn > 1.2) { o.down = true; o.ax = nz; o.az = -nx; this.knocked++; } // (tipped away from the car)
      o.live = true; o.still = 0;
      // the car gives up a little of its speed into it
      const k = o.K.drag * Math.min(1, vn / 8); car.vx -= nx * vn * k; car.vz -= nz * vn * k;
      if (this.g.time - this.sndT > 0.08) { this.sndT = this.g.time; this.g.sound.impact(o.kind === 'drum' ? 'scrape' : 'graze', clamp(vn / (o.kind === 'drum' ? 14 : 30), 0.04, o.kind === 'drum' ? 0.5 : 0.16)); }
    }
  }
  // every frame: the ones moving slide, hop, tumble and come to rest; the ones lying still long enough go home
  update(dt) {
    const g = this.g, car = g.car, N = this.n2 || (this.n2 = { x: 0, z: 0 }); let moving = 0, dirty = false;
    for (const o of this.items) {
      if (o.live) {
        moving++;
        o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.vy -= 9.81 * dt; o.yaw += o.yr * dt;
        if (o.y <= 0) { o.y = 0; o.vy = o.vy < -1.2 ? -o.vy * 0.3 : 0; }
        const v = Math.hypot(o.vx, o.vz), f = (o.y > 0 ? 0.5 : o.down ? 5.5 : 7) * dt; // sliding on its side, or on its base
        if (v <= f) { o.vx = 0; o.vz = 0; } else { o.vx -= o.vx / v * f; o.vz -= o.vz / v * f; }
        o.yr *= Math.max(0, 1 - dt * 2.5);
        if (o.down && o.tilt < Math.PI / 2) o.tilt = Math.min(Math.PI / 2, o.tilt + dt * 7);
        // off the lot's wall and every solid
        // off every solid and the lot's wall (sdf: the nearest of them), bounced back off it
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
    // turned about its own axis, then tipped about a level axis through its base (lifted as it goes over, so it lies on its side)
    this.q.setFromAxisAngle(this.axis.set(0, 1, 0), o.yaw);
    if (o.tilt > 0) { this.q2.setFromAxisAngle(this.axis.set(o.ax, 0, o.az), o.tilt); this.q.premultiply(this.q2); }
    this.m4.compose(this.v.set(o.x, o.y + Math.sin(o.tilt) * o.K.lie, o.z), this.q, this.s);
    o.mesh.setMatrixAt(o.idx, this.m4);
  }
  dispose() { /* the meshes are the world's (world.place): they go with it */ }
}
