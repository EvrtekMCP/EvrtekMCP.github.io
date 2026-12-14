// DEGEN DRIFT: the duel in the game (day 4). Puts the rival on the road (a second Car with its own tune, a second
// CarMesh in its colours, its tyre smoke), steps it at the game's 120 Hz beside you, keeps the leg (duel.js Leg), draws
// the duel's HUD panel and a tag over the rival, and runs the legs: leg 1 you lead, a leg screen, leg 2 you chase,
// a sudden-death third if the two end close, then the duel's result and its pay. Rides on the HUD's frames
// (hud.attach) like the tips and the ghost; main.js only hands it the lap's end (finish() asks lapDone() first).
// Nothing here changes how either car drives.
// Day 5: the rival is heard (voice.js: its own engine and tyres, placed by distance, pan and Doppler), leaves skid
// marks like yours (the same ring, wheels 4-7), and grips as the surface under it says, as your car does.
// 12-01 (ruling 63): scored by distance (duel.js), so a duel's road shows no drift zones and scores none (world.showZones,
// DriftScore.zones; a run on the same course has them as ever), and the panel is a tug of war: both totals pulling a knot
// toward whoever leads on points, the gap on the road in metres with its arrow, a heartbeat as it gets close, colours that
// follow who is winning, a bar filling toward clear-away. Numbers and icons, no sentences.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.3.2-garage1';
import { TUNING } from '../config.js?v=1.3.2-garage1';
import { Car } from '../car.js?v=1.3.2-garage1';
import { CarMesh } from '../carmesh.js?v=1.3.2-garage1';
import { Surface } from '../carsurface.js?v=1.3.2-garage1';
import { carById, bodyOf } from '../data/cars.js?v=1.3.2-garage1';
import { foeById } from '../data/foes.js?v=1.3.2-garage1';
import * as G from '../garage.js?v=1.3.2-garage1';
import * as S from './slips.js?v=1.3.2-garage1';
import { countDuel, emit, tally, most } from '../career.js?v=1.3.2-garage1';
import { DUELS, RULES, Leg, verdict, suddenDeath, playerLeads, duelPay, carTune, carProgress, duelCfg } from './duel.js?v=1.3.2-garage1';
import { Rival } from './rival.js?v=1.3.2-garage1';
import { RivalVoice } from './voice.js?v=1.3.2-garage1';
import { view } from '../fit.js?v=1.3.2-garage1';
import { stamped } from '../levelui.js?v=1.3.2-garage1';
import { slotKey } from '../slots.js?v=1.3.2-garage1';
import { STORE } from '../store.js?v=1.3.2-garage1';

const H = 1 / 120;
// 11-28 (ruling 43): each save slot keeps its own duel record (js/slots.js); with no slot, none
export const record = () => { try { const k = slotKey('duels'); return (k && JSON.parse(STORE.getItem(k) || '{}')) || {}; } catch (e) { return {}; } };
const keep = (r) => { try { const k = slotKey('duels'); if (k) STORE.setItem(k, JSON.stringify(r)); } catch (e) { /* not kept */ } };
const fmt = (n) => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('en-US');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ARR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5 14.5 13H1.5z"/></svg>';

export class Duel {
  constructor(game, ui) {
    this.g = game; this.ui = ui; this.active = false; this.leg = null; this.legs = []; this.mesh = null; this.light = [1, 1, 1];
    this.p = [0, 0, 0]; this.v = new THREE.Vector3(); this.sm = [0, 0]; this.voice = null; this.surf = null; this.rSurf = 'asphalt'; this.lastXZ = null;
    // the duel's HUD panel and the tag over the rival, inside the HUD (hidden unless a duel is on)
    const hud = document.getElementById('hud');
    // 12-01 (ruling 63): the tug of war: your total, the bar and its knot, the rival's total; under it the gap on the road; under
    // that the bar toward clear-away
    hud.insertAdjacentHTML('beforeend', `<div class="duelhud" id="h-duel" data-lead="0"><div class="dleg"><img class="rtag-art" id="d-crew" alt="" width="28" height="28"><span id="d-leg"></span></div>
      <div class="dtug" id="d-tug"><b class="num dyou" id="d-you">0</b><div class="dbal"><i class="dfill" id="d-fill"></i><b class="dmid"></b><i class="dknot" id="d-knot"></i></div><b class="num driv" id="d-riv">0</b></div>
      <div class="dgap" id="d-gapbox"><span class="darr" id="d-arr">${ARR}</span><span class="num" id="d-gap">0</span><small>M</small></div>
      <div class="dout" id="d-out"><i id="d-outfill"></i></div></div><div class="chase" id="h-chase" hidden><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="cr0"/><circle cx="60" cy="60" r="50" class="cr1" id="c-ring"/></svg><b class="num" id="c-num">5</b></div><div class="rtag" id="d-tag"><b id="d-tagname"></b><i></i></div>`);
    this.e = Object.fromEntries(['h-duel', 'd-crew', 'd-leg', 'd-tug', 'd-you', 'd-riv', 'd-fill', 'd-knot', 'd-gapbox', 'd-arr', 'd-gap', 'd-out', 'd-outfill', 'd-tag', 'd-tagname', 'h-chase', 'c-ring', 'c-num'].map((id) => [id, document.getElementById(id)]));
    this.m = {}; // what the panel shows now (only what changes is written)
    game.hud.attach(this);
  }
  // 12-06 (3) (ruling 76): the foe as it drives against this save (js/duel/match.js: its pace from the save's skill read, and the band),
  // read once a duel, at its first leg, and kept for its legs
  cfg() { const id = this.g.course.id; if (this.active && this.dc && this.dcId === id) return this.dc; const x = duelCfg(id, this.g.progress); if (this.active) { this.dc = x; this.dcId = id; } return x; }
  // ---------------------------------------------------------------- the flow
  start() {
    const c = this.g.course; if (!c.duel || !DUELS[c.id]) return false;
    // 12-01 (ruling 55): for slips the stake is on the table, and saved, here, before the lights (slipsui.js lights)
    const foe = DUELS[c.id].foe; this.slips = this.ui.slips ? this.ui.slips.lights(foe) : null;
    if (!this.slips && !S.beaten(this.g.progress, foe)) return false; // (a foe not beaten yet races for slips or not at all)
    if (this.slips && this.g.carMesh.bodyId !== bodyOf(this.g.progress.car)) this.g.refreshCar();
    this.dc = null; this.active = true; this.legs = []; this.legNo = 1; this.seed = (Math.random() * 1e9) | 0;
    this.g.duel = this;
    this.startLeg();
    return true;
  }
  startLeg() {
    const g = this.g, c = g.course, cfg = this.cfg(), lead = playerLeads(this.legNo, this.legs);
    this.coasting = false;
    g.startRun();
    g.straights(false); // 11-30: no cameras and no paid switchbacks in a duel (its own meter scores it, as before)
    this.zones(false); // 12-01 (ruling 63): and no drift zones
    this.prepare();
    if (!this.surf || this.surf.track !== g.track) this.surf = new Surface(g.track);
    this.mesh.group.visible = true;
    // the legs before this one: the duel's balance coming in, and both totals (sudden death stands alone)
    const prior = this.legNo === 3 ? [] : this.legs;
    this.prior = { you: prior.reduce((a, l) => a + l.you - l.pen, 0), riv: prior.reduce((a, l) => a + l.rival, 0), score: prior.reduce((a, l) => a + l.score, 0) };
    this.leg = new Leg(g.track, c, g.car, this.rival, new Rival(g.track, cfg, this.seed + this.legNo * 7919), lead, this.legNo === 3, this.prior.score);
    this.m = {}; this.scale = RULES.pts * 15 * g.track.length / 22; // the knot at three quarters of the way out: a 15 m lead held a whole leg
    const sl = this.leg.slots(c);
    g.car.reset(sl.player[0], sl.player[1]); this.rival.reset(sl.rival[0], sl.rival[1]);
    g.cam.snap(g.car);
    // main.js ends the run one lap from where the car started: line that up with the duel's finish
    g.run.lapS = g.car.s; g.run.progress = -(c.duel.grid[0][0] - sl.player[0]) / g.track.length;
    this.acc = 0; this.lastT = 0; this.lastXZ = null;
    this.hearRival();
    g.hud.root.classList.add('duel');
    this.e['h-duel'].hidden = false;
    this.e['h-duel'].classList.toggle('slips', !!this.slips);
    this.e['d-leg'].textContent = (this.slips ? 'SLIPS · ' : '') + (this.legNo === 3 ? `ONE MORE TIME · ${lead ? 'YOU LEAD' : 'YOU CHASE'}` : `LEG ${this.legNo} OF 2 · ${lead ? 'YOU LEAD' : 'YOU CHASE'}`);
    this.e['d-tagname'].textContent = cfg.who;
    const crew = stamped('art/rivals/tag-' + cfg.foe + '.svg'); if (this.e['d-crew'].getAttribute('src') !== crew) this.e['d-crew'].src = crew; // 11-27 (4): the rival's crew tag (Kalakar)
    g.hud.msg(this.legNo === 3 ? 'ONE MORE TIME' : lead ? `LEG ${this.legNo}: LEAD` : `LEG ${this.legNo}: CHASE`);
  }
  // the rival: its car (one of the six, with its own share of parts) and its mesh in its colours, made once per course
  // and rival. Building a car's body takes a moment on a phone, so the first duel on a course does it under the
  // loading screen (11-16; since 11-18 (2) the race's tip screen, main.js launch); later legs and rematches find it ready.
  needsPrep() { const g = this.g, cfg = this.cfg(); return !!cfg && (!this.rival || this.rival.track !== g.track || this.rivalId !== cfg.rival); }
  prepare() {
    if (!this.needsPrep()) return;
    const g = this.g, cfg = this.cfg();
    this.rival = new Car(g.track, carTune(cfg.rival, cfg.parts)); this.rivalId = cfg.rival;
    if (this.mesh) { g.scene.remove(this.mesh.group); }
    this.mesh = new CarMesh(G.looksOf(g.progress, cfg.rival), bodyOf(cfg.rival)); // 12-01: the foe's own car as you would win it (its shop looks, whatever yours wears if you have won it: below)
    if (G.ownsCar(g.progress, cfg.rival)) this.mesh.setLook(G.looksOf({ cars: {}, garage: [], car: '' }, cfg.rival));
    g.scene.add(this.mesh.group);
    if (g.applyReflect) g.applyReflect(); // 11-26: the rival's paint under the course's reflection, as yours (main.js)
  }
  // the rival's voice: made the first time the sound module is there (it loads after the first tap), voiced from its
  // car and parts the way yours is, switched on for the leg
  hearRival() {
    const cfg = this.cfg();
    if (!this.voice) this.voice = RivalVoice.make(this.g.sound, (this.seed % 9973) + 101);
    if (!this.voice || !this.rival) return;
    const hints = G.soundHints(carProgress(cfg.rival, cfg.parts));
    this.voice.setCar(hints.preset, hints, this.rival.T.car.redline);
    this.voice.setOn(true);
  }
  silence() { if (this.voice) this.voice.setOn(false); }
  // main.js finish(): the lap is done. In a duel the duel takes it from here.
  lapDone() {
    if (!this.active || !this.leg) return false;
    this.leg.playerFinished();
    this.endLeg();
    return true;
  }
  endLeg() {
    const g = this.g, L = this.leg.result();
    this.legs.push(L);
    g.score.bank('finish');
    g.state = 'results'; g.hud.show(false); g.showTouch(false); g.hud.root.classList.remove('duel');
    this.e['d-tag'].style.opacity = 0;
    this.coast();
    if (L.outright || this.legNo === 3 || (this.legNo === 2 && !suddenDeath(this.legs))) this.finish();
    else { g.sound.music('results'); this.ui.duelLeg(L, this); }
  }
  next() { this.legNo++; this.startLeg(); }
  restartLeg() { if (this.active && !this.slips) this.startLeg(); } // (never with a stake on the table)
  cancel() { this.slips = null; this.active = false; this.leg = null; this.g.duel = null; this.g.hud.root.classList.remove('duel'); this.hideRival(); this.zones(true); }
  // 12-01 (ruling 63): a duel's road has no drift zones (drawn or scored); a run's has (and a world rebuilt mid-duel: frame())
  zones(on) { const g = this.g; if (g.score) g.score.zones = !!on; if (g.world && g.world.showZones) g.world.showZones(on); this.zonesWorld = on ? null : g.world; }
  hideRival() { if (this.mesh) this.mesh.group.visible = false; this.coasting = false; this.silence(); }
  finish() {
    this.g.fresh();
    const g = this.g, c = g.course, cfg = this.cfg(), p = g.progress;
    const v = verdict(this.legs), rec = record(), mine = (rec[c.id] ||= { won: 0, lost: 0 });
    const firstWin = v.won && !mine.won;
    const pay = duelPay(G.payout, p, c, v, firstWin);
    // 11-27 (4): a duel pays XP too (garage.js runXp: won or lost, the range, the first win on the course)
    const open0 = G.openIds(p), L0 = G.levelOf(p), S0 = G.starsOf(p), xp0 = p.xp || 0, xp = G.runXp(p, null, c, { won: v.won, firstWin });
    if (v.won) mine.won++; else mine.lost++;
    p.credits += pay.total; p.earned += pay.total; p.runs++; xp.apply();
    // 12-01 (ruling 55): the stake, the pay and the XP in one write; the duel record (its own key) after it
    const car0 = carById(p.car), floor = foeById(cfg.foe).floor, worth = G.carValue(p, p.car), mine0 = G.rating(p, p.car, false), theirs = G.rating({ cars: {}, garage: [], car: cfg.rival }, cfg.rival, false); // 12-01: the car you raced, before it can go (the achievements)
    const drove = p.car, slips = this.slips ? (v.won ? S.settleWin(p) : S.settleLoss(p, 'race')) : null, value = slips && (slips.value ?? null);
    most(p, 'duelClear', Math.max(0, ...this.legs.map((l) => l.best || 0))); // 12-01 (ruling 63): the most road you ever put between you and a foe (SEE YOU LATER)
    countDuel(p, { won: v.won, chased: !!v.chased, outright: !!v.outright, decider: this.legs.length > 2, foe: cfg.foe, slips: !!slips, type: car0.type, contacts: this.legs.reduce((a, l) => a + (l.contacts || 0), 0), near: worth >= floor && worth <= floor * 1.15, under: mine0 < theirs });
    const L1 = G.levelOf(p); if (L1 > L0) tally(p, 'levelUps', L1 - L0);
    G.saveProgress(p); keep(rec);
    emit('duel', { p, course: c.id, foe: cfg.foe, won: v.won, slips: !!slips, outright: !!v.outright, chased: !!v.chased, decider: this.legs.length > 2, car: drove, legs: this.legs });
    if (slips) { emit('slips', { p, foe: cfg.foe, course: c.id, how: v.won ? 'won' : 'lost', car: slips.car, value }); if (slips.car) emit('car', { p, how: v.won ? 'won' : 'lost', id: slips.car }); if (slips.champ) emit('won', Object.assign({ p }, p.champ)); }
    if (L1 > L0) emit('level', { p, from: L0, to: L1 });
    const X = { from: xp0, total: xp.total, base: xp.base, steps: xp.steps, L0, L1, opened: G.openedBetween(p, L0, S0, L1, G.starsOf(p), open0) };
    if (X.opened.length) emit('opened', { p, list: X.opened });
    this.active = false; this.leg = null; g.duel = null; this.slips = null; this.zones(true);
    g.sound.music('results');
    const show = () => this.ui.duelResult({ verdict: v, legs: this.legs, pay, xp: X, cfg, car: carById(cfg.rival), record: mine, firstWin, slips });
    if (!slips || (v.won && !slips.car)) { show(); return; }
    this.ui.clear(); this.ui.name = 'slips-out';
    if (!v.won) g.refreshCar(); // (under the moment: your car is the next one now)
    this.ui.slips.outro(v.won ? 'won' : 'lost', slips, () => { if (slips.champ) this.ui.slips.ending(show); else show(); });
  }
  // after a leg the rival rolls to a stop rather than freezing (the game only steps it during a run); its engine winds
  // down with it, and goes quiet when you leave the screen
  coast() {
    this.coasting = true; let last = performance.now();
    const tick = (now) => {
      if (!this.coasting) return; // a new leg took over
      if (this.g.state !== 'results') { this.coasting = false; this.silence(); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (let k = 0; k < Math.round(dt / H); k++) { this.rival.step(H, { steer: 0, throttle: 0, brake: 0.35, handbrake: 0 }); this.rival.events.length = 0; }
      this.g.world.lightAt(this.rival.trackI, this.light); this.mesh.update(this.rival, this.light, dt);
      if (this.voice) this.voice.frame(this.rival, this.g.camera, 'asphalt');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // ---------------------------------------------------------------- every frame of a run (the HUD calls it)
  frame(car, sc, run) {
    if (!this.active || !this.leg) return;
    const g = this.g, leg = this.leg, r = this.rival;
    const dt = Math.max(0, run.time - this.lastT); this.lastT = run.time;
    if (this.voice && g.sound && g.sound.ctx && this.voice.ctx !== g.sound.ctx) this.voice = null; // 11-19 (2): the sound was rebuilt on a new context (js/sound.js): a new voice on it
    if (!this.voice && g.sound && g.sound.mod) this.hearRival(); // the sound module arrived mid-leg
    if (this.zonesWorld !== g.world || g.score.zones) this.zones(false); // (a world rebuilt from the pause's settings comes with its zones)
    // the surface under the rival's wheels: its grip (aprons and shoulders) and what its tyres sound like
    this.rSurf = this.surf.under(r); r.surfGrip = this.surf.grip;
    if (g.state === 'run') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= H && n < 12) { this.acc -= H; n++; leg.step(H); this.smoke(H); }
      for (const ev of leg.events.splice(0)) this.event(ev);
      if (leg.done && g.state === 'run') { this.endLeg(); return; }
    } else leg.step(0, false);
    this.skids(g.state === 'run');
    g.world.lightAt(r.trackI, this.light);
    this.mesh.update(r, this.light, Math.max(dt, 1 / 120));
    if (this.voice) this.voice.frame(r, g.camera, this.rSurf);
    this.panel();
  }
  event(ev) {
    const g = this.g;
    if (ev.type === 'rshift') { if (this.voice) this.voice.shift(ev.cut); return; }
    if (ev.type === 'rub') { g.sound.impact('scrape', clamp(ev.speed / 10, 0.1, 0.45)); return; }
    if (ev.type === 'contact' && ev.fault === 'player') { g.hud.pop('Contact: −' + fmt(ev.pts), 'wipe'); g.hud.flash(); g.sound.impact('hard', Math.min(1, ev.speed / 8)); this.kick('d-you'); }
    else if (ev.type === 'contact') g.sound.impact('scrape', Math.min(1, ev.speed / 10));
    else if ((ev.type === 'chase' || ev.type === 'rchase') && ev.how === 'tick') { const e = this.e['c-num']; if (ev.n > 0) { e.textContent = ev.n; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); g.sound.ui(ev.type === 'rchase' ? 'count' : ev.n > 1 ? 'link' : 'sweet', ev.type === 'rchase' ? Math.min(3, ev.n) : 6 - ev.n); } }
    else if (ev.type === 'chase' || ev.type === 'rchase') { g.sound.ui('wipe'); if (ev.how === 'off' && ev.t > 0.2) this.snapBack(ev.type, ev.t); }
    // 12-01 (ruling 63): the turning points. On the road: by (link), got by (lost). On points: the knot crossing the middle
    // (bank yours, lost theirs; not twice inside a second with the road's). Clear-away in reach: a chime for you
    else if (ev.type === 'pass') { g.hud.pop('Passed!', 'link'); g.sound.ui('link'); this.lostT = 0; }
    else if (ev.type === 'passed') { g.hud.pop(this.cfg().who + ' got by', 'info'); this.lost(); }
    else if (ev.type === 'lead') { g.sound.ui('bank'); this.kick('d-tug'); }
    else if (ev.type === 'lost') { this.lost(); this.kick('d-tug'); }
    else if (ev.type === 'clear' && ev.how === 'on' && ev.side > 0) g.sound.ui('sweet');
    else if (ev.type === 'counting') this.kick('d-tug');
    else if (ev.type === 'rivalFinished') g.hud.pop(this.cfg().who + ' is home', 'info');
  }
  // 12-06 (ruling 74): the count broken (consecutive: back to nothing). The ring, at what it had filled, drains in a blink in
  // red and the number shakes, then it goes; a new count takes over at once if it starts again
  snapBack(type, t) {
    const e = this.e, C = TUNING.chase, ring = e['c-ring'], box = e['h-chase'];
    box.hidden = false; box.classList.toggle('riv', type === 'rchase'); box.classList.remove('wait', 'drain');
    ring.style.transition = 'none'; ring.style.strokeDashoffset = (314.2 * (1 - Math.min(1, t / C.seconds))).toFixed(1);
    void box.offsetWidth; box.classList.add('drain'); ring.style.transition = ''; ring.style.strokeDashoffset = '314.2';
    this.snapUntil = performance.now() + 560;
  }
  lost() { const now = performance.now(); if (now - (this.lostT || 0) > 1000) { this.g.sound.ui('wipe'); this.lostT = now; } }
  kick(id) { const el = this.e[id]; el.classList.remove('kick'); void el.offsetWidth; el.classList.add('kick'); }
  // the rival's tyre smoke, the same rule as yours (main.js effects), through the same smoke
  smoke(dt) {
    const g = this.g, r = this.rival, F = TUNING.fx; if (!g.smoke || r.speed < 3 || r.slipR <= F.smokeSlip) return;
    const L = [Math.min(1.2, 0.35 + this.light[0] * 0.8), Math.min(1.2, 0.32 + this.light[1] * 0.75), Math.min(1.2, 0.4 + this.light[2] * 0.75)];
    for (const k of [2, 3]) {
      const i = k - 2; this.sm[i] += F.smokeRate * (r.T.car.smokeMul || 1) * (r.slipR - F.smokeSlip) * dt * (g.quality.tier === 0 ? 0.4 : 0.8);
      while (this.sm[i] >= 1) { this.sm[i] -= 1; r.wheelPos(k, this.p); const q = g.rnd; g.smoke.emit(this.p[0] + (q() - 0.5) * 0.3, this.p[1] + 0.25, this.p[2] + (q() - 0.5) * 0.3, r.vx * 0.22 + (q() - 0.5) * 2.5, 0.4 + q(), r.vz * 0.22 + (q() - 0.5) * 2.5, L, 1.6 + q() * 1.2, g.time); }
    }
  }
  // the rival's skid marks: your rule (main.js effects), into the same ring as wheels 4-7. A jump (a reset onto the
  // road, a new leg) lifts them first, so no mark is drawn across the jump.
  skids(on) {
    const g = this.g, r = this.rival, F = TUNING.fx; if (!g.skids) return;
    const jump = this.lastXZ && (r.x - this.lastXZ[0]) ** 2 + (r.z - this.lastXZ[1]) ** 2 > 36; this.lastXZ = [r.x, r.z];
    const lx = Math.cos(r.psi), lz = -Math.sin(r.psi);
    for (let k = 0; k < 4; k++) {
      const slip = k >= 2 ? r.slipR : r.slipF; r.wheelPos(k, this.p);
      g.skids.mark(4 + k, this.p, lx, lz, on && !jump && r.speed > 2 ? clamp((slip - F.skidSlip) * 1.8, 0, 1) : 0);
    }
  }
  // the duel's panel: who leads and by how much, the drift edge this leg, how near an outright result is
  // 12-01 (ruling 63): the tug of war. Your total on the left, the rival's on the right, the knot pulled toward whoever leads on
  // points (tanh of the balance over a 15 m lead held a whole leg, so it moves early and never leaves the bar); the gap on the
  // road under it with its arrow (up ahead, down behind, level inside the dead band); a heartbeat that quickens as the gap
  // closes, the points run level or a count is on; the colours follow the points (yours, theirs, close); the bar under it fills
  // toward clear-away (lit once the leg is far enough in, blinking while the lead is held)
  panel() {
    const e = this.e, leg = this.leg, m = this.m, P = this.prior, K = RULES.clear;
    const set = (k, el, v) => { if (m[k] !== v) { m[k] = v; el.textContent = v; } };
    const attr = (k, el, name, v) => { if (m[k] !== v) { m[k] = v; el.dataset[name] = v; } };
    set('you', e['d-you'], fmt(P.you + leg.pPts - leg.pen)); set('riv', e['d-riv'], fmt(P.riv + leg.rPts));
    const bal = leg.balance(), L = leg.lead(), kp = (50 - 46 * Math.tanh(bal / this.scale)).toFixed(1);
    if (m.kp !== kp) { m.kp = kp; e['d-knot'].style.left = kp + '%'; e['d-fill'].style.left = Math.min(kp, 50) + '%'; e['d-fill'].style.width = Math.abs(kp - 50).toFixed(1) + '%'; }
    attr('lead', e['h-duel'], 'lead', bal > RULES.tie ? '1' : bal < -RULES.tie ? '-1' : '0');
    attr('pull', e['h-duel'], 'pull', bal > 0 ? '1' : bal < 0 ? '-1' : '0');
    attr('idle', e['h-duel'], 'idle', leg.counting ? '0' : '1');
    set('gap', e['d-gap'], String(Math.round(Math.abs(L))));
    attr('dir', e['d-gapbox'], 'dir', L > RULES.dead ? 'up' : L < -RULES.dead ? 'down' : 'level');
    // the heartbeat: the gap closing to a pass, the points level late in the leg, clear-away being held, a count running
    const v = (L - (m.L ?? L)) / Math.max(1e-3, leg.t - (m.t ?? 0)); m.L = L; m.t = leg.t;
    const closing = Math.abs(L) < 15 ? (1 - Math.abs(L) / 15) * (Math.sign(v) === -Math.sign(L) || Math.abs(L) < RULES.dead ? 1 : 0.5) : 0; // (side by side counts as closing)
    const level = leg.counting ? clamp(1 - Math.abs(bal) / (this.scale * 0.25), 0, 1) * clamp(leg.progress() * 2.5 - 0.25, 0, 1) : 0;
    const ch = leg.chase.on ? leg.chase : leg.rchase.on ? leg.rchase : null, beat = Math.max(closing, level, leg.clearSide ? 0.9 : 0, ch ? 1 : 0);
    attr('beat', e['h-duel'], 'beat', beat < 0.25 ? '0' : beat < 0.55 ? '1' : beat < 0.85 ? '2' : '3');
    // clear-away: how near the gap is to it, on the leader's side
    const f = clamp(Math.abs(L) / K.m, 0, 1).toFixed(2);
    if (m.f !== f) { m.f = f; e['d-outfill'].style.transform = `scaleX(${f})`; }
    // (12-01: only in the legs it is for, lit once the leg is far enough in and the leader on the road leads on points too)
    const here = leg.clearOn(); if (m.here !== here) { m.here = here; e['d-out'].hidden = !here; }
    attr('side', e['d-out'], 'side', L >= 0 ? 'you' : 'riv'); attr('arm', e['d-out'], 'arm', here && leg.counting && leg.progress() >= K.from && (!K.points || Math.sign(bal) === Math.sign(L)) ? (leg.clearSide ? 'hold' : '1') : '0');
    // 12-01: the chase leg's countdown, big: the ring empties as the count runs; it dims while the count waits (red: the rival's)
    // 12-06 (ruling 74): the ring FILLS as the count runs (it emptied before); broken, it snaps back to empty (snapBack)
    const C = TUNING.chase, snapping = !ch && this.snapUntil > performance.now();
    if (!snapping && this.snapUntil) { this.snapUntil = 0; e['h-chase'].classList.remove('drain'); }
    e['h-chase'].hidden = !((ch || snapping) && !leg.done);
    if (ch) { if (this.snapUntil) { this.snapUntil = 0; e['h-chase'].classList.remove('drain'); } e['c-ring'].style.strokeDashoffset = (314.2 * (1 - Math.min(1, ch.t / C.seconds))).toFixed(1); e['h-chase'].classList.toggle('wait', ch.wait); e['h-chase'].classList.toggle('riv', ch === leg.rchase); }
    // the tag over the rival's roof, when it is in front of the camera
    const r = this.rival, cam = this.g.camera;
    this.v.set(r.x, r.y + 2.2, r.z).project(cam);
    const on = this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1 && Math.hypot(r.x - this.g.car.x, r.z - this.g.car.z) > 6;
    e['d-tag'].style.opacity = on ? 1 : 0;
    if (on) e['d-tag'].style.transform = `translate(${((this.v.x + 1) / 2 * view.w).toFixed(0)}px, ${((1 - this.v.y) / 2 * view.h).toFixed(0)}px)`;
  }
  // the HUD shows or hides: outside a duel the rival is put away
  // (12-01: a run's HUD coming up outside a duel puts the zones back, whatever ended the duel)
  visible(on) { if (on && !this.active) { this.hideRival(); if (this.zonesWorld || (this.g.score && !this.g.score.zones)) this.zones(true); } if (!this.active || !on) this.e['h-chase'].hidden = true; if (!this.active) { this.e['h-duel'].hidden = true; this.e['d-tag'].style.opacity = 0; } }
}
