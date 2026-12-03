// DEGEN DRIFT: the PROVING GROUNDS (12-02; Evrtek after playing 1.2.4: "we need a 'proving grounds' more open playground
// area to test out the car. There should be obstacles, stuff to drift around, stuff to drift through or under, but
// mostly just to get a better feel for the game"). Free driving on an open lot (pad.js, padworld.js) in the player's own
// car with its tune and parts: no clock, no rivals, nothing to fail, and nothing paid: no credits, no XP, no damage, no
// runs, bests or achievements counted. The drift HUD runs for the feel of it (a session total, the live angle and the
// peak); the pause has Resume, Reset car, Back to garage and Exit.
// How it sits in the game: main.js openProvingGrounds() loads this module behind the loading screen and calls enter(),
// which builds the lot, puts the course's world, road and score aside (kept, not disposed: leaving is quick) and points
// the game at the lot's own. For the time it is open the game object's simulate() and resetCar() and the menu's pause()
// are this module's (own properties over the class's methods, removed on the way out), so main.js's frame loop, input,
// camera, effects, sound and HUD run as in a race while the race's lap, finish and payout are never reached.
import * as THREE from '../../vendor/three/three.module.min.js?v=1.2.5';
import { TUNING } from '../config.js?v=1.2.5';
import { setLook, setDetail } from '../look.js?v=1.2.5';
import { PRE, RAYS } from '../post.js?v=1.2.5';
import { DriftScore } from '../scoring.js?v=1.2.5';
import * as G from '../garage.js?v=1.2.5';
import * as ART from '../art.js?v=1.2.5';
import { taps } from '../loader.js?v=1.2.5';
import * as K from '../scenery/props.js?v=1.2.5';
import { buildPad } from './padworld.js?v=1.2.5';
import { PadTrack, PadSurface, knockables, gapTo, sdf } from './pad.js?v=1.2.5';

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
.pause.pgpause .btn.pgfocus { outline: 2px solid #36f2ff; outline-offset: 2px; }`;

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
    this.tag.innerHTML = '<div class="k">PROVING GROUNDS</div><div class="a num" id="pg-ang">0°</div><div class="p num" id="pg-peak">PEAK 0°</div>';
    if (tl) tl.appendChild(this.tag);
    this.label = g.hud.root.querySelector('.total-label');
  }
  // ---------------------------------------------------------------- driving
  start() {
    const g = this.g;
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
    g.hud.msg('FREE DRIVE');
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
      for (const e of sc.events) this.scoreEvent(e);
      sc.events.length = 0;
      if (car.T.car.nos && sc.inZone && sc.drifting) car.nosCharge = Math.min(1, car.nosCharge + TUNING.nos.fillPerSec * H * (sc.sweet ? TUNING.nos.sweetBonus : 1));
    }
    if (g.acc > H) g.acc = 0;
    g.run.time += dt;
    this.kn.update(dt, g.time);
    if (g.nosWas !== car.nosOn) { g.nosWas = car.nosOn; g.sound.nos(car.nosOn); }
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
      g.hud.pop(lost > 0 ? `Wall! Chain lost (${lost.toLocaleString('en-US')})` : 'Wall!', 'wipe');
      if (lost > 0) g.sound.ui('wipe');
      g.hud.flash(); g.flashT = 1;
    }
    if (e.type === 'graze') { g.grazeFx(e); if (!(g.time - g.grazeT < 1.2)) { g.hud.pop('Brushed the wall', 'graze'); g.grazeT = g.time; } }
    if (e.type === 'kiss') g.grazeFx(e);
  }
  // the score's moments as in a race (no achievements counted, no cameras here)
  scoreEvent(e) {
    const g = this.g;
    if (e.type === 'link') { g.hud.pop(`Linked ×${e.mult}`, 'link'); g.sound.ui('link'); }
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
    ui.el.innerHTML = `<div class="pause panel pgpause"><div class="phead">${ART.title('PROVING GROUNDS')}</div>
      <div class="pbtns"><button class="btn primary" data-act="resume" data-back>Resume</button>
      <button class="btn" data-pg="reset">Reset car</button>
      <button class="btn" data-pg="garage">Back to garage</button>
      <button class="btn" data-pg="exit">Exit</button></div></div>`;
    const panel = ui.el.querySelector('.pgpause');
    taps(panel, (b) => { g.sound.ui('click'); this.act(b.dataset.pg); }, '[data-pg]');
    this.padNav(panel);
  }
  act(a) {
    const g = this.g;
    if (a === 'reset') { this.resetCar(); g.resume(); }
    if (a === 'garage' || a === 'exit') this.exit(a === 'garage' ? 'garage' : 'title');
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
    await g.busy('Leaving the proving grounds', async (step) => { this.restore(); await step(0.5); });
    if (to === 'garage') { g.enterGarage(); g.ui.garage(); g.sound.music('menu'); }
    else g.toTitle();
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
    g.hud.root.classList.remove('proving'); if (this.label) this.label.textContent = this.labelWas || 'BANKED'; this.tag.remove();
    g.applyPalette(); g.applyReflect();
    g.parkAtStart(); g.cam.snap(g.car);
    g.state = 'title';
  }
  // the tests' read-out: nothing here may pay (tools/test/proving.mjs)
  stats() { return { time: this.g.run.time, angle: this.angle, peak: this.peak, total: this.g.score.total, knocked: this.kn.knocked, moving: this.kn.moving, impacts: this.impacts, hit: this.track.hit }; }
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
