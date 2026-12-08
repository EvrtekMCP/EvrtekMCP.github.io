// DEGEN DRIFT (project DRIFTLINE): the game. Boots the world, runs the states (title, course card, garage,
// countdown, run, pause, results), steps the car at a fixed 120 Hz, feeds the scoring, the effects, the sound and the
// HUD, and renders. The car list is an array of drivers so a rival car (downhill duels) can join later: each driver is
// a car, its mesh and where its inputs come from; 0.1.0 has the player alone.
import * as THREE from '../vendor/three/three.module.min.js?v=1.3.0-store4';
import { TUNING, VERSION } from './config.js?v=1.3.0-store4';
import { installFog, PAL, sunDir } from './look.js?v=1.3.0-store4';
import { Reflections, LIVE_SIZE, COURSE_SIZE, ROOM_SIZE } from './reflect.js?v=1.3.0-store4';
import { SHARED as PAINT, setWorldLight } from './carpaint.js?v=1.3.0-store4';
import { Track } from './track.js?v=1.3.0-store4';
import { COURSES, courseById } from './courses/index.js?v=1.3.0-store4';
import { DUELS } from './duel/duel.js?v=1.3.0-store4';
import { Car } from './car.js?v=1.3.0-store4';
import { DriftScore, camRef } from './scoring.js?v=1.3.0-store4';
import * as G from './garage.js?v=1.3.0-store4';
import { activeSlot, setActive } from './slots.js?v=1.3.0-store4';
import { STORE, PREFIX } from './store.js?v=1.3.0-store4';
import { STARTERS, carById, bodyOf } from './data/cars.js?v=1.3.0-store4';
import * as S from './duel/slips.js?v=1.3.0-store4';
import { countRun, tally, emit } from './career.js?v=1.3.0-store4';
import { Achievements } from './ach/live.js?v=1.3.0-store4';
import { isStock, isTuned } from './ach/engine.js?v=1.3.0-store4';
import { buildWorld } from './world.js?v=1.3.0-store4';
import { GarageRoom, ROOM_AT, ROOM, DISC, TURNTABLE, NAME_BOARD, SHOP_SIGN } from './garageroom.js?v=1.3.0-store4';
import { signLines } from './playername.js?v=1.3.0-store4';
import { CarMesh, WET_VP } from './carmesh.js?v=1.3.0-store4';
import { Surface } from './carsurface.js?v=1.3.0-store4';
import { Smoke, Skids, Sparks, SpeedLines } from './fx.js?v=1.3.0-store4';
import { ChaseCam } from './camera.js?v=1.3.0-store4';
import { Post } from './post.js?v=1.3.0-store4';
import { Quality } from './quality.js?v=1.3.0-store4';
import { Input } from './input.js?v=1.3.0-store4';
import { Sound } from './sound.js?v=1.3.0-store4';
import { UI } from './ui.js?v=1.3.0-store4';
import { Hud } from './hud.js?v=1.3.0-store4';
import { Debug, loadTuning } from './debug.js?v=1.3.0-store4';
import { appIcon } from './art.js?v=1.3.0-store4';
import { colour as classColour } from './classbadges.js?v=1.3.0-store4';
import { Loader, painted } from './loader.js?v=1.3.0-store4';
import { TipScreen } from './tips.js?v=1.3.0-store4';
import { stamped } from './levelui.js?v=1.3.0-store4';
import { view, onFit } from './fit.js?v=1.3.0-store4';
import { DIAG, installNanView } from './glsafe.js?v=1.3.0-store4';
import * as ONB from './onboard.js?v=1.3.0-store4';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// 11-28 (5): the garage room's stand-in for a road under a car (level), PICK YOUR RIDE's middle place (the cars face
// the camera, the back wall behind them) and how far back its camera may stand (the room's front wall is at 19 m)
const FLAT = { grade: [0], tx: [0], tz: [1] };
const PICK_AT = { x: ROOM_AT.x, y: ROOM_AT.y + DISC.h, z: ROOM_AT.z, psi: 0, track: FLAT, trackI: 0 }, PICK_DMAX = 17.5;
const STAGE_PSI = -0.62; // the garage's car, its face to the camera (a front three-quarter); the turntable turns it from here
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const H = 1 / 120;
const SKEY = 'driftline.settings.v1';
// the boot's bar and the loading screen are one (js/loader.js); painted() lets a frame reach the screen between steps
const loader = new Loader();
const progressBar = (f) => loader.set(f);

function loadSettings() {
  const d = { throttle: 'buttons', steer: 'stick', pressure: 'auto', quality: 'auto', fps: false, sound: true };
  try { return Object.assign(d, JSON.parse(STORE.getItem(SKEY) || '{}')); } catch (e) { return d; }
}

class Game {
  async boot() {
    progressBar(0.05);
    loadTuning();
    this.settings = loadSettings();
    if (params.has('fps')) this.settings.fps = true;
    this.course = courseById(this.settings.course);
    // 11-28 (ruling 43): three save slots. The one save from before moves to slot 1 (once); the game opens on the start
    // menu with no slot loaded, holding a blank career that is never kept, until NEW GAME or CONTINUE loads one
    G.migrateLegacy(); setActive(null);
    this.progress = G.newProgress();
    if (ONB.boot(this.settings, G.slots().some((x) => x.filled))) this.saveSettings(); // 12-03: a new player or an existing one (js/onboard.js)
    this.input = new Input(this.settings);
    this.quality = new Quality(this.settings.quality, this.input.touch);
    this.sound = new Sound(); this.sound.inDuel = () => !!(this.duel && this.duel.active);
    // 11-18 (sound builder): New became the default; a choice saved before it (Recorded or Classic) starts on New once
    // 11-26 (3): New+ became the default the same way (every saved choice starts on New+ once)
    if (this.settings.engineSoundV !== 3) { this.settings.engineSound = 'newplus'; this.settings.engineSoundV = 3; this.saveSettings(); }
    this.sound.setEngineSound(this.settings.engineSound); // 11-17 (sound builder): Settings > Engine sound
    this.sound.setPlus(TUNING.sound); this.sound.setRegion(this.course.region); this.sound.setTier(this.quality.tier); // 11-26 (3): New+'s layers, the region, the low tier
    installFog(this.course.sun);
    const canvas = document.getElementById('view');
    // 11-26 (Evrtek: "a lot of jagged lines in the cars"): 4x MSAA on phones too. Apple's GPUs draw in tiles, where it is close
    // to free (measured on this PC's phone viewport: WORKBENCH 11-26, the worlds); before, touch devices had none
    // 11-26 (4): the two diagnostic switches (js/glsafe.js): the NaN view patches every shader before the first compiles; MSAA
    // off starts the context without multisampling (to tell a multisampling fault on his phone from anything else)
    installNanView();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: DIAG.aa, powerPreference: 'high-performance', alpha: false, stencil: false });
    this.watchContext(canvas);
    this.renderer.setPixelRatio(this.quality.pixelRatio());
    this.renderer.setSize(view.w, view.h, false);
    this.renderer.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(PAL.fog.clone(), 0.0024);
    this.camera = new THREE.PerspectiveCamera(TUNING.camera.fov, view.w / view.h, 0.15, 3600);
    this.loader = loader;
    await painted(); progressBar(0.2);
    await this.buildCourse(this.course, (f) => loader.step(0.2 + f * 0.6));
    progressBar(0.82);
    // the player's car (the drivers list leaves room for a rival later)
    this.carMesh = new CarMesh(G.looks(this.progress), bodyOf(this.progress.car));
    this.scene.add(this.carMesh.group);
    this.carMesh.group.userData.mirror = 2; // 11-30: the wet road's mirror shows the car on high and up (js/planar.js)
    this.car = new Car(this.track, G.deriveTune(this.progress));
    this.drivers = [{ car: this.car, mesh: this.carMesh, source: 'player' }];
    this.score = new DriftScore(this.track);
    this.surface = new Surface(this.track);
    this.smoke = new Smoke(this.quality.particles); this.skids = new Skids(this.quality.skids, 20000); this.applySkids(); this.sparks = new Sparks(); this.lines = new SpeedLines();
    this.scene.add(this.smoke.mesh, this.skids.mesh, this.sparks.mesh, this.lines.mesh);
    this.smoke.setTint(G.looks(this.progress).smoke);
    // 11-28 (5): the garage room (js/garageroom.js): built and its textures sent up now, compiled with the scene below;
    // shown only for the garage and PICK YOUR RIDE (setRoom). stage: where the garage's car stands in it (its turntable)
    this.room = new GarageRoom(this.quality.tier); this.scene.add(this.room.root);
    for (const t of this.room.textures) this.renderer.initTexture(t);
    this.stage = { x: ROOM_AT.x, y: ROOM_AT.y + DISC.h, z: ROOM_AT.z, psi: STAGE_PSI, track: FLAT, trackI: 0, ay: 0, ax: 0, delta: 0, wheelRot: 0, brake: 0, handbrake: 0, throttle: 0, rpm: 0, T: null, nosOn: false };
    this.cam = new ChaseCam(this.camera);
    this.post = new Post(this.renderer);
    this.reflect = new Reflections(this.renderer); // 11-26: what the cars reflect (js/reflect.js)
    this.hud = new Hud();
    this.ui = new UI(this);
    this.ach = new Achievements(this); // 12-01: the hundred achievements (js/ach/)
    this.tipScreen = new TipScreen(this, this.ui.tips); // 11-18 (2): the loading screen a race launches behind
    this.debug = new Debug(this);
    this.fpsEl = document.getElementById('fps'); this.fpsEl.hidden = !this.settings.fps;
    this.frames = []; this.fpsT = 0;
    this.quality.onScale = () => this.resize();
    this.quality.onTier = () => { this.resize(); this.applyReflect(); this.applySkids(); this.sound.setTier(this.quality.tier); this.room.setTier(this.quality.tier); }; // 11-26 (3): New+'s low tier; 11-28 (5): the room's sheen
    this.world.setPixelRatio(this.renderer.getPixelRatio());
    this.rnd = mulberry(42);
    this.light = [1, 1, 1];
    this.time = 0; this.state = 'boot'; this.run = { time: 0, progress: 0, lapS: 0 };
    if (this.input.touch) this.input.mountTouch(document.getElementById('touch'));
    this.input.onPause = () => this.pause();
    this.bindGlobal();
    this.resize();
    // warm every shader before the first real frame (no hitch at the first drift)
    this.car.reset(-8, 0); this.carMesh.update(this.car, [1, 1, 1], 0.016); this.cam.snap(this.car);
    this.applyReflect();
    this.renderer.compile(this.scene, this.camera);
    const warm = this.warmReflect(); // 11-26: linked beside the title; the first frame after makes the course's map
    progressBar(1);
    this.toTitle();
    this.bootEl = document.getElementById('boot'); this.bootEl.classList.add('title');
    this.last = performance.now();
    if (TEST) await this.testHooks();
    if (TEST) await warm; // tests start from a linked map, so capture mode's frames are the same every run
    if (!this.capture) requestAnimationFrame((t) => this.loop(t));
    this.ready = true;
  }

  // ---------------------------------------------------------------- courses (the courses builder's: world, track, fog)
  // step(fraction 0..1, what): awaited between the stages (the boot's bar, the loading screen)
  async buildCourse(course, step) {
    const track = this.chosenTrack && this.chosenTrack.course === course ? this.chosenTrack : new Track(course); // the card's road, if it has one
    if (step) await step(0.03, 'the road');
    const world = await buildWorld(track, course, this.quality.tier, step, this.worldDetail());
    // swapped in only once built (no frame sees a half-made course)
    this.course = course; this.track = track; this.world = world;
    this.sound.setRegion(course.region); // 11-26 (3): the space round the car (New+)
    this.scene.fog.color.copy(world.fog.color); this.scene.fog.density = world.fog.density;
    this.scene.add(world.root);
  }
  // change course: a new world and track for every system that reads them. Since 11-16 behind the loading screen
  // (js/loader.js): it comes up on the tap, its bar follows the build's stages, and nothing is drawn while it is up (the
  // frame loop rests), so no frame sees a half-made course. Only what outlives the course (the car, the smoke, the
  // skids, a ghost or a rival) is marked to recompile with the region's fog (look.js bumps the fog's epoch in every
  // program key); the new world's materials are new and compile once. The shaders compile and one frame is drawn under
  // the loading screen, so the card that follows answers at once. The old world goes after the new one is built.
  // 11-18 (2): since the tips moved to the race's loading screen, a player picks a course (choose) and its world is
  // built when a race on it launches (launch); loadCourse builds one at once, under the plain loading screen (the
  // tests' __dl.loadCourse).
  async loadCourse(id) {
    const course = courseById(id);
    this.chosen = null;
    if (course === this.course || this.loading) return false;
    return this.busy('Building ' + course.name, (step) => this.swapCourse(course, (f) => step(0.04 + f * 0.8)));
  }
  async swapCourse(course, step) {
    this.settings.course = course.id; this.saveSettings();
    const old = this.world;
    await this.buildCourse(course, step);
    this.scene.remove(old.root); old.dispose();
    this.car.track = this.track; this.score = new DriftScore(this.track); this.surface = new Surface(this.track);
    if (this.autopilot) this.autopilot.track = this.track;
    this.world.setPixelRatio(this.renderer.getPixelRatio());
    this.skids.clear();
    for (const o of this.scene.children) if (o !== this.world.root && o !== this.room.root) o.traverse((x) => { for (const m of [].concat(x.material || [])) m.needsUpdate = true; });
    this.parkAtStart(); this.cam.snap(this.car); this.titleS = 30;
    if (this.state === 'title') this.titleCam(0);
    if (this.paletteWorld !== this.world) this.applyPalette();
  }
  // 11-26: Settings > World detail (Classic: 0.1.21's worlds; Full, the default: the graphics uplift, part 2). A change
  // remakes the course's world under the loading screen with the same road, the car left where it is; the skid marks
  // last a lap under Full (fx.js)
  worldDetail() { return this.settings.world === 'classic' ? 'classic' : 'full'; }
  applySkids() { this.skids.setLength(this.worldDetail() === 'full' ? [6000, 14000, 20000][this.quality.tier] : this.quality.skids); }
  async rebuildWorld() {
    this.applySkids();
    if (!this.world || this.world.detail === this.worldDetail() || this.loading) return false;
    return this.busy(this.worldDetail() === 'full' ? 'Adding the detail' : 'Building the classic world', async (step) => {
      const old = this.world;
      const world = await buildWorld(this.track, this.course, this.quality.tier, (f) => step(0.04 + f * 0.8), this.worldDetail());
      this.world = world; this.scene.fog.color.copy(world.fog.color); this.scene.fog.density = world.fog.density;
      this.scene.add(world.root); this.scene.remove(old.root); old.dispose(); this.straights(this.score.straights);
      this.world.setPixelRatio(this.renderer.getPixelRatio());
      for (const o of this.scene.children) if (o !== this.world.root && o !== this.room.root) o.traverse((x) => { for (const m of [].concat(x.material || [])) m.needsUpdate = true; });
      this.applyPalette(); this.applyReflect();
    });
  }
  // 11-18 (2): picking a course chooses it. Its card opens at once, read from its road alone (a Track: a few ms); the
  // world behind the card stays the one built until a race on the chosen course launches.
  choose(id) {
    const c = courseById(id);
    this.chosen = c === this.course ? null : c;
    if (this.chosen && (!this.chosenTrack || this.chosenTrack.course !== c)) this.chosenTrack = new Track(c);
  }
  get cardCourse() { return this.chosen || this.course; }
  cardTrack() { return this.chosen ? this.chosenTrack : this.track; }
  // 11-18 (2), Evrtek: "a brief, say, 2 to 3 second loading screen when you go to launch into a race. So this will give
  // the system a little bit of time to load the assets in the background while giving the player a visual". A run or
  // a duel launched from a menu (the card's Start run and Start duel, a results screen's Again and Rematch): the tip
  // screen (js/tips.js) comes up on the tap; under it the chosen course is built if it is not the one already built,
  // a duel's rival is brought out, the car is put on the line, the shaders compile and one frame is drawn; then it
  // stays to about 2.5 s from when it appeared (at once if the work took longer), or goes on a tap; Esc or a pad's B
  // goes back to the card instead. The frame loop rests under it as under the loading screen. Restart in pause and a
  // duel's next leg go straight in: they are the race's own flow.
  async launch(kind) {
    if (this.loading) return false;
    const course = this.cardCourse, T = this.tipScreen, build = course !== this.course, D = kind === 'duel' && course.duel ? DUELS[course.id] : null;
    let how = 'go';
    this.loading = true;
    const tune = D ? this.sound.prepareMusic('duel', this.duelMusic(1, course)) : null; // 12-01: its first bars, while the rest is got ready
    try {
      await T.show(D ? 'Getting ' + D.who + ' to the line' : build ? 'Building ' + course.name : course.name, course.card === 'boss-cloudbreak-crown' ? stamped('art/boss/boss-cloudbreak-crown-' + (innerWidth * (devicePixelRatio || 1) > 1400 ? 1920 : 1280) + '.webp') : null, !!D); // 11-27 (4): the boss's title card
      if (build) await this.swapCourse(course, (f) => T.step(0.04 + f * 0.76));
      this.chosen = null;
      if (kind === 'duel' && this.ui.duel.needsPrep()) { this.ui.duel.prepare(); await T.step(0.82); }
      this.setRoom(false); this.stageCar(this.progress.car); this.parkAtStart(); this.cam.snap(this.car);
      await T.step(0.84);
      await this.renderer.compileAsync(this.scene, this.camera);
      const warm = this.warmReflect(); // 11-26: the reflection's shaders link while the tip is read (the map follows)
      await T.step(0.9);
      this.warmFrame();
      await T.step(1);
      const waiting = T.wait();
      await warm; if (this.needBake()) this.bakeReflections(); // under the tip's own 2.5 s, as a rule
      how = await waiting;
      if (tune && how !== 'back') await Promise.race([tune, new Promise((r) => setTimeout(r, 1500))]); // (a slow line: the music joins the countdown late rather than hold it)
    } finally {
      this.loading = false; this.last = performance.now(); this.quality.wait = Math.max(this.quality.wait, 1);
      T.hide();
    }
    if (how === 'back') { this.ui.slips.armed = null; if (S.pendingOf(this.progress)) this.toTitle(); else this.ui.course(); return false; } // (12-01: nothing was put up before the lights)
    if (kind === 'duel') { if (!this.ui.duel.start()) { this.ui.course(); return false; } } else this.startRun(); // (12-01: a duel that cannot start is no run)
    if (kind !== 'duel' && this.progress.lastCourse !== course.id) { this.progress.lastCourse = course.id; G.saveProgress(this.progress); } // 12-03 (ruling 66): the title's CONTINUE
    return true;
  }
  // 11-16: something slow asked for by a tap (a course built, a car brought out, a duel set up): the loading screen
  // comes up on the tap, the work runs in steps under it (step(f) moves the bar and lets the page paint), the new
  // shaders compile and one frame is drawn underneath, and it fades onto the screen it led to. One at a time.
  async busy(label, work) {
    if (this.loading) return false;
    this.loading = true;
    try {
      await this.loader.show(label);
      await work((f) => this.loader.step(f));
      await this.loader.step(0.84);
      await Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.warmReflect()]);
      await this.loader.step(0.9);
      this.warmFrame();
      await this.loader.step(1);
    } finally {
      this.loading = false; this.loader.hide(); this.last = performance.now(); this.quality.wait = Math.max(this.quality.wait, 1);
    }
    return true;
  }
  // one frame drawn under the loading screen: the new shaders link and the meshes and textures go up to the GPU here,
  // not on the first frame the player sees
  // (11-26: and a new course's reflection map is made here, once its shaders are linked)
  warmFrame() { if (this.needBake()) this.bakeReflections(); this.world.update(this.time); this.post.render(this.scene, this.camera, this.quality.bloom, 0); }
  // 12-02: the PROVING GROUNDS (js/proving/): an open lot to try the car on, no clock, no rivals, nothing paid. Its
  // module comes on the tap (never in the first download) and the lot is built behind the loading screen; the menus
  // call this, or window.openProvingGrounds, where they offer it. False: not opened (busy, no career, no car yet).
  async openProvingGrounds(opts = {}) { // (12-03 opts: first, the first play; back, 'worlds' or 'title': where its way out goes)
    if (!this.ready || this.loading || this.pg || !activeSlot()) return false;
    if (G.needsPick(this.progress)) { this.ui.openPick('courses'); return false; }
    let pg = null;
    try {
      await this.busy('Opening the proving grounds', async (step) => { const M = await import('./proving/proving.js?v=1.3.0-store4'); pg = await M.enter(this, step); });
    } catch (e) { console.error(e); return false; }
    if (pg) pg.start(opts);
    return !!pg;
  }

  // ---------------------------------------------------------------- 11-26 car reflections (js/reflect.js, js/carpaint.js)
  // Settings > Car reflections: Off (the matcaps, the cars before 11-26), Course (the course's map), Live (a map riding
  // with the car). Left on its default it is Live on medium and high and Course on low, and Live gives way to Course
  // for the session if it runs over its budget (reflect.js watch). The rival in a duel reads the course's map.
  reflectMode() {
    const s = this.settings.reflect;
    if (s === 'off' || s === 'course' || s === 'live') return s;
    return this.quality.tier >= 1 && !this.reflect.fallback ? 'live' : 'course';
  }
  applyReflect() {
    const R = this.reflect, mode = this.reflectMode(), high = this.quality.tier >= 2, live = mode === 'live';
    // 11-28 (5): in the garage room the cars reflect the room (its own map, made once: no live faces, no sun)
    if (this.inRoom) {
      R.mode = mode; R.facesPerFrame = 0;
      if (mode !== 'off' && !this.roomBaked) this.bakeRoom();
      setWorldLight(sunDir(), PAL, this.world.look); PAINT.sunOn.value = 0;
      const env = R.room ? R.room.texture : R.course.texture;
      this.carMesh.setReflect(mode, env, ROOM_SIZE, high, false);
      for (const m of this.pickMeshes || []) m.setReflect(mode, env, ROOM_SIZE, high, false);
      return;
    }
    const wet = ((this.world.look.road && this.world.look.road.sheen) || 0) > 0.1; // the neon city's wet streets
    R.mode = mode; R.facesPerFrame = live ? (high ? 2 : 1) : 0;
    if (live) R.primed = false;
    setWorldLight(sunDir(), PAL, this.world.look);
    this.carMesh.setReflect(mode, live ? R.live.texture : R.course.texture, live ? LIVE_SIZE : COURSE_SIZE, high, wet);
    const rival = this.ui && this.ui.duel && this.ui.duel.mesh;
    if (rival) rival.setReflect(mode, R.course.texture, COURSE_SIZE, high, wet);
    for (const m of this.pickMeshes || []) m.setReflect(mode, R.course.texture, COURSE_SIZE, high, wet); // 11-28
  }
  // what a reflection leaves out: the player's car, the smoke, sparks, skid marks, speed lines and the ghost, and a
  // rival's glows (sized for the screen); from the course's map the rival too (it waits on the grid at the bake)
  reflectOpts(bake) {
    const hide = [this.carMesh.group, this.smoke.mesh, this.sparks.mesh, this.skids.mesh, this.lines.mesh, this.ui.ghost && this.ui.ghost.mesh, ...(this.world.noReflect || [])]; // 11-26: and the world's small new things
    const rival = this.ui.duel && this.ui.duel.mesh;
    if (rival) { if (bake) hide.push(rival.group); else hide.push(...rival.fxParts()); }
    for (const m of this.pickMeshes || []) hide.push(m.group); // 11-28
    if (this.room) hide.push(this.room.root); // 11-28 (5)
    return { world: this.world, hide, fov: TUNING.camera.fov, viewH: view.h };
  }
  // 11-28 (5): the room's map, from roof height over the middle turntable, the cars and turntables out of it. Once (the
  // room never changes); its shaders were compiled with the scene's at load (reflect.js warm)
  bakeRoom() {
    const hide = [this.carMesh.group, ...(this.pickMeshes || []).map((m) => m.group), ...this.room.discs];
    this.room.forBake(true); this.reflect.bakeRoom(this.scene, this.room.at(0, 1.1, 0), hide); this.room.forBake(false);
    this.roomBaked = true;
  }
  // 11-28 (6): the room's two signs: the player's name (NAME'S GARAGE, THE GARAGE with none), both in the colour of the car
  // on the garage's stage, in the house colours on PICK YOUR RIDE (three classes at once). Rebuilt only when they change
  roomSigns() {
    if (this.room.where === 'shop') { this.room.setSigns(SHOP_SIGN, 'shop'); return; } // 11-30: the car shop's own sign
    const name = this.progress.name || null;
    if (name !== this.signName || !this.signLines) { this.signName = name; this.signLines = signLines(name); }
    this.room.setSigns(this.signLines, this.state === 'garage' ? carById(this.carMesh.bodyId).type : null);
  }
  // 11-28 (6), high tier: the cars standing in the room mirrored in the turntables' steel (floormirror.js)
  roomCars() { return this.state === 'pick' ? this.pickMeshes || [] : this.state === 'garage' ? [this.carMesh] : []; }
  // 11-28 (5): the garage and PICK YOUR RIDE stand in the room: the course's world goes (it stays built, hidden), the room
  // comes, the car's finish reflects the room; out of it, the course is back as it was (its fog, its light, its map)
  roomLight() { const l = this.room.light; this.light[0] = l[0]; this.light[1] = l[1]; this.light[2] = l[2]; }
  setRoom(on) {
    on = !!on;
    if (on === !!this.inRoom) return;
    this.inRoom = on;
    this.room.root.visible = on; this.world.root.visible = !on;
    for (const d of this.room.discs) d.visible = false;
    if (on) this.roomLight();
    this.applyReflect();
  }
  // the world's shaders for the reflection's faces, compiled in the background (reflect.js warm); the map is made once
  // they are linked (warmFrame, launch, or the next frame drawn), so it never waits on a compile
  // (with Car reflections Off nothing is compiled or made; a switch to Course or Live makes the map on the next frame)
  warmReflect() { if (this.reflect.mode === 'off') { this.reflectReady = true; return Promise.resolve(); } this.reflectReady = false; const p = this.reflect.warm(this.scene, this.reflectOpts(false)); p.then(() => { this.reflectReady = true; }); return p; }
  needBake() { return this.reflectReady && this.reflect.bakedFor !== this.world && this.reflect.mode !== 'off' && !this.inRoom; } // 11-28 (5): never from inside the room
  // the course's map: from 1.6 m over the road about 40 m before the start line. Not under the start gantry (its row
  // of lights straight overhead would ride on every car's roof all lap) and not in a tunnel (its roof would)
  bakeReflections() {
    const T = this.track, tunnel = (s) => { for (let d = -12; d <= 12; d += 4) if (T.kind[Math.floor(T.wrapS(s + d) / T.step) % T.n] === 2) return true; return false; };
    const s = [-40, -55, -28, -70, -90, -20].find((x) => !tunnel(x)) ?? -40, p = T.point(s, 0);
    this.reflect.bake(this.scene, new THREE.Vector3(p[0], p[1] + 1.6, p[2]), this.reflectOpts(true));
    this.applyReflect();
  }
  reflectInfo() { const R = this.reflect; return `${R.mode}${R.facesPerFrame ? ` (${R.facesPerFrame} face${R.facesPerFrame > 1 ? 's' : ''} a frame, ${R.ema.toFixed(2)} ms)` : ''}${R.fallback ? ', Live gave way: ' + R.fallback : ''}`; }

  // 11-26 (4): the picture's WebGL context lost and restored. three.js rebuilds its own state; the game re-makes the reflection
  // maps and compiles every shader again in the background under the loading screen (all at once on the next frame would
  // be seconds on a phone's GPU), and since on an iPhone a lost context means the GPU process restarted, which carries the
  // page's audio too, the sound is rebuilt at the next tap
  watchContext(canvas) {
    this.lost = 0;
    canvas.addEventListener('webglcontextlost', () => { this.lost++; if (this.sound) this.sound.note('picture lost'); });
    canvas.addEventListener('webglcontextrestored', () => {
      if (this.sound) this.sound.suspect('the picture was lost');
      if (this.reflect) { this.reflect.bakedFor = null; this.reflect.primed = false; }
      this.roomBaked = false; if (this.inRoom) this.applyReflect(); // 11-28 (5): the room's map went with the context
      if (this.ready) this.busy('Restoring the picture', async () => {});
    });
  }
  healthInfo() {
    const S = this.sound, h = S.health, st = S.ctx ? S.ctx.state : 'none';
    return `sound ${st}${h && h.db != null ? ' ' + h.db.toFixed(0) + ' dB' : ''}${S.deaf ? ', DEAF: ' + S.deaf : ''}${S.rebuilds ? ', rebuilt ' + S.rebuilds : ''}  picture lost ${this.lost || 0}  stalls ${this.stalls || 0}${this.stalls ? ' (longest ' + (this.longestStall / 1000).toFixed(1) + ' s)' : ''}${DIAG.nan ? '  NaN VIEW' : ''}${DIAG.aa ? '' : '  MSAA OFF'}`;
  }
  bindGlobal() {
    // 11-16: the box (js/fit.js) follows the window, the visual viewport and how much of a host's frame is on the screen
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    onFit(() => this.resize());
    // audio unlocks inside the first gesture (iPhone Safari). 11-19 (2): and every later tap, click or key wakes it if iOS
    // suspended or interrupted it (js/sound.js unlock). The same three events as before and on the way up, after the
    // screen's own handler: a button answers before the context is made (caught earlier, on the way down or on
    // pointerup, it held the first tip screen back by up to half a second); the saved mute and volumes go to the sound
    // once (they were written again on every touch)
    const unlock = () => { this.sound.unlock(); if (!this.soundSet) { this.soundSet = true; this.sound.setMuted(!this.settings.sound); this.sound.setVolumes(this.settings.vol); } };
    // 11-28 (Evrtek: menu taps gave no sound; a tap on empty screen did): a menu button acts on pointerup and redraws the
    // screen, so its touchend lands on a detached button and never reaches the window, and its late click is stopped as
    // already done (js/loader.js taps). pointerup reaches the window after the button acted, still inside the gesture.
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, unlock, { passive: true });
    // no pinch zoom, no double-tap zoom, no page scroll on iOS
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('touchmove', (e) => { if (!e.target.closest('.pbody, .glist, .gcars, .debug')) e.preventDefault(); }, { passive: false });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'run') this.pause(); });
    // 12-01 (ruling 55): the same career open in another tab, and that tab saved it: this one takes it up, so an old copy here can
    // never write back a car lost for slips there (not in the middle of a race: its own finish writes what it changed)
    addEventListener('storage', (e) => {
      if (!activeSlot() || e.key !== PREFIX + G.slotKeyOf() || !e.newValue || this.state === 'run' || this.state === 'countdown' || this.state === 'paused' || this.loading) { if (activeSlot() && e.key === PREFIX + G.slotKeyOf()) this.stale = true; return; }
      this.progress = G.loadProgress(); this.refreshCar(); this.toTitle();
    });
    document.getElementById('pause-btn').addEventListener('click', () => { if (this.state === 'run' || this.state === 'countdown') this.pause(); });
  }
  resize() {
    const w = view.w, h = view.h; // the box the canvas fills (js/fit.js)
    this.renderer.setPixelRatio(this.quality.pixelRatio());
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.post.rt) this.post.setSize();
    this.renderer.getDrawingBufferSize(WET_VP.value); // 11-26: the lamps' streaks in the road are sized in pixels
    { const gl = this.renderer.getContext(); this.bufW = gl.drawingBufferWidth; this.bufH = gl.drawingBufferHeight; this.aaSamples = gl.getParameter(gl.SAMPLES); } // 11-26: what the FPS readout shows (the pixels really drawn)
    this.world.setPixelRatio(this.renderer.getPixelRatio()); this.sparks.uScale.value = this.renderer.getPixelRatio();
    const portrait = this.input.touch && h > w;
    document.getElementById('rotate').hidden = !portrait;
    if (portrait && this.state === 'run') this.pause();
  }
  saveSettings() { try { STORE.setItem(SKEY, JSON.stringify(this.settings)); } catch (e) { /* not kept */ } }
  setSetting(k, v) {
    this.settings[k] = v; this.saveSettings();
    if (k === 'quality') this.quality.set(v);
    if (k === 'fps') this.fpsEl.hidden = !v;
    if (k === 'sound') this.sound.setMuted(!v);
    if (k === 'engineSound') this.sound.setEngineSound(v); // 11-17 (sound builder)
    if (k === 'palette') this.applyPalette();
    if (k === 'reflect') this.applyReflect(); // 11-26
    if (k === 'world') this.rebuildWorld(); // 11-26 (graphics uplift part 2)
    if (k === 'steer' && v === 'tilt') this.input.startTilt(true).then((ok) => { if (!ok) { this.settings.steer = 'stick'; this.saveSettings(); this.input.applyLayout(); if (this.ui.name === 'settings') this.ui.settings(this.ui.from); } });
    this.input.applyLayout();
  }
  // day 4: volumes per channel (master, music, sfx), kept in the settings
  setVolume(ch, v) { this.settings.vol = Object.assign({}, this.settings.vol, { [ch]: v }); this.saveSettings(); this.sound.setVolume(ch, v); }
  // day 4: the zone colours (cyan and pink, or blue and amber for colour-blind players), in the road and the HUD
  applyPalette() {
    const safe = this.settings.palette === 'safe';
    if (this.world && this.world.setZoneColors) this.world.setZoneColors(new THREE.Color(safe ? '#3d8bff' : '#36f2ff'), new THREE.Color(safe ? '#ffb000' : '#ff3fa4'));
    document.documentElement.classList.toggle('cb-safe', safe); this.paletteWorld = this.world;
  }
  resetProgress() { this.progress = G.resetProgress(); this.refreshCar(); this.ach.load(); }
  // the garage changed something: rebuild the car's tune and looks, save
  afterGarageChange() { G.saveProgress(this.progress); this.refreshCar(); }
  // 11-28 (ruling 43): a save slot. NEW GAME on an empty one (fresh: a blank career, kept from its pick on) or CONTINUE
  // on a filled one: its career, tips, ghosts and duel record become the game's; a course it has not opened leaves the
  // card (the list opens where this career can drive). No slot: the start menu's blank career, never kept.
  useSlot(n, fresh = false) {
    if (fresh) G.deleteSlot(n); // an empty slot can still hold an unpicked career or an old one's leftovers
    setActive(n);
    this.progress = n ? G.loadProgress(n) : G.newProgress();
    if (this.ui) { this.ui.tips.load(); this.ui.ghost.reset(); this.ui.region = null; this.ui.listPlace = null; }
    if (G.courseLock(this.progress, this.cardCourse)) this.choose(COURSES[0].id);
    if (n) { this.refreshCar(); emit('slot', { p: this.progress, n, fresh }); } // (the start menu shows the painting, not the car: no body built for the blank career)
  }
  // the start menu: NEW GAME, CONTINUE, OPTIONS. Coming back to it puts the career away (it is kept as it goes)
  toStart() {
    this.leavePick(); this.setRoom(false); if (activeSlot()) this.useSlot(null);
    this.state = 'title'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.titleS = 30; this.ui.start(); this.sound.music('menu');
    this.sound.setPaused(false);
    this.backdrop(true);
  }
  refreshCar() {
    this.retune();
    const lk = G.looks(this.progress);
    const body = bodyOf(this.progress.car); if (this.carMesh.bodyId !== body) this.carMesh.build(body, lk); else this.carMesh.setLook(lk);
    this.smoke.setTint(lk.smoke);
    this.carMesh.setDamage(G.carState(this.progress).damage);
  }
  retune() { if (this.car) this.car.setTune(G.deriveTune(this.progress)); this.sound.setPlus(TUNING.sound); }
  // 12-01 (ruling 55): another tab saved this career while a race was on here: what is written next starts from that save
  fresh() { if (!this.stale) return; this.stale = false; this.progress = G.loadProgress(); }
  // 11-28: any car on the garage stage, owned or not (a car not owned in its stock looks, no dents); the player's own car
  // comes back on the way out (ui.js, and every launch)
  // 11-29 (ruling 49): tryOn, the looks being tried on before they are bought
  stageCar(id, tryOn = null) {
    const lk = G.looksOf(this.progress, id, tryOn), own = G.ownsCar(this.progress, id), body = bodyOf(id); // 12-01: (a one-off wears one of the twelve bodies)
    if (this.carMesh.bodyId !== body) this.carMesh.build(body, lk); else this.carMesh.setLook(lk);
    this.carMesh.setDamage(own ? G.carState(this.progress, id).damage : {});
    this.carMesh.group.visible = true; if (lk.smoke) this.smoke.setTint(lk.smoke);
  }
  // 11-28, PICK YOUR RIDE: the three starters side by side on the stage, each turning on its spot over its own column of
  // the screen (pickCam lines them up with ui.js's columns). Their bodies are built once, under the loading screen.
  enterPick() {
    this.state = 'pick'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.pickT = 0;
    if (!this.pickMeshes) this.pickMeshes = STARTERS.map((c) => { const m = new CarMesh(G.looksOf(this.progress, c.id), c.id); m.pool.visible = false; this.scene.add(m.group); return m; });
    for (const m of this.pickMeshes) m.group.visible = true;
    this.carMesh.group.visible = false;
    this.room.setPlace('garage'); this.setRoom(true); // 11-28 (5): in the garage room, not on the course
    this.applyReflect();
  }
  leavePick() { if (this.pickMeshes) for (const m of this.pickMeshes) m.group.visible = false; this.carMesh.group.visible = true; if (this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset(); if (this.state === 'pick') this.state = 'title'; }
  // 11-28 (5): the garage screen put away (ui.js clear): back to the menus' own camera, out of the room (frame() follows)
  leaveGarage() { if (this.state === 'garage') { this.state = 'title'; this.titleS = 30; } }
  pickCam(dt) {
    this.pickT += dt;
    // 11-28 (5): the three stand in the garage room, the middle one on the middle turntable, nose to the camera
    const c = PICK_AT, cam = this.camera, W = view.w, H = view.h;
    let fov = 34, tv = Math.tan(fov * Math.PI / 360), th = tv * W / H;
    const cols = [...document.querySelectorAll('.pick .pstage')].map((e) => e.getBoundingClientRect());
    if (cols.length !== 3) return;
    // far enough back that a car turning (5.2 m across) fits its column, and 2.4 m of height fits the stage's height;
    // never further than the room allows (a tall, narrow screen): there the view widens instead (the cars' places and
    // their size on the screen come out the same)
    const colW = cols[0].width, stH = cols[0].height;
    let D = Math.max(5.2 * W / (2 * colW * th), 2.4 * H / (2 * stH * tv), 9);
    if (D > PICK_DMAX) { tv *= D / PICK_DMAX; th *= D / PICK_DMAX; D = PICK_DMAX; fov = Math.atan(tv) * 360 / Math.PI; }
    const fx = Math.sin(c.psi), fz = Math.cos(c.psi), lx = Math.cos(c.psi), lz = -Math.sin(c.psi), pitch = 0.12;
    cam.position.set(c.x + fx * D, c.y + 0.6 + D * Math.tan(pitch), c.z + fz * D);
    cam.lookAt(c.x, c.y + 0.6, c.z);
    if (cam.fov !== fov) cam.fov = fov;
    // the cars stand a little under the stage's middle (the projection moved up or down to it)
    const yt = cols[0].top + cols[0].height * 0.58 - view.y, dy = Math.round(H / 2 - yt);
    if (!cam.view || cam.view.offsetY !== dy || cam.view.offsetX !== 0 || cam.view.fullWidth !== W || cam.view.fullHeight !== H) cam.setViewOffset(W, H, 0, dy, W, H);
    cam.updateProjectionMatrix();
    const turn = 0.62 + this.pickT * 0.5;
    this.pickMeshes.forEach((m, i) => {
      const r = cols[i], nx = ((r.left + r.right) / 2 - view.x - W / 2) / (W / 2), off = nx * D * th; // seen nose-on, the screen's right is the car's left (+x)
      const car = this.pickCars ? this.pickCars[i] : null, o = car || { ay: 0, ax: 0, delta: 0, wheelRot: 0, brake: 0, handbrake: 0, throttle: 0, rpm: 0, T: { car: { redline: 7000 } }, nosOn: false };
      Object.assign(o, { x: c.x + lx * off, y: c.y, z: c.z + lz * off, psi: c.psi + turn, track: c.track, trackI: c.trackI });
      (this.pickCars ||= [])[i] = o;
      m.update(o, this.light, dt);
      this.room.place(i, o.x - ROOM_AT.x, o.z - ROOM_AT.z, o.psi); // its turntable turns with it
    });
  } // 11-26 (3): the five-tap panel's sound layers too

  // ---------------------------------------------------------------- states
  parkAtStart() {
    this.car.reset(-9, 0); this.skids.clear(); this.score.reset();
    this.carMesh.setDamage(G.carState(this.progress).damage);
  }
  toTitle() {
    if (!activeSlot()) { this.toStart(); return; } // 11-28: no career loaded: the start menu
    this.fresh(); if (!this.duel && S.interrupted(this.progress)) G.saveProgress(this.progress); // 12-03 (ruling 65): a stake the page's going left on the table comes off it, quietly; the car stays yours
    this.leavePick(); this.setRoom(false); this.stageCar(this.progress.car);
    this.state = 'title'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.titleS = 30; this.ui.title(); this.sound.music('menu');
    this.sound.setPaused(false); // 11-19 (2): Quit to menu from a paused race left the car's sound off (frame() follows it too)
    this.backdrop(true);
  }
  // Portero's painting is the title's backdrop; every other screen shows the 3D world
  // (11-18 (2): and behind the card of a course not built yet, bare: without the wordmark)
  backdrop(on, bare = false) { if (this.bootEl) { this.bootEl.classList.toggle('away', !on); this.bootEl.classList.toggle('bare', on && bare); } }
  // 11-18 (2): the garage's Back returns to the screen it was opened from (a results screen's to that course's card)
  // place (11-30): 'garage', or 'shop' (the car shop: the same room with its own lights and sign)
  enterGarage(place = 'garage') { const n = this.ui.name; this.garageFrom = n === 'courses' ? 'courses' : n === 'stake' ? 'stake' : n === 'worlds' ? 'worlds' : n === 'course' || n === 'results' || n === 'duel-result' ? 'course' : 'title'; this.state = 'garage'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.orbit = 0.6; this.garageDy = null; this.stage.psi = STAGE_PSI; this.room.setPlace(place); this.setRoom(true); } // 11-28 (5): in the room; 11-28 (6): the turntable from the start
  // (12-06 (2), ruling 75: the HUD knows the thumbs' controls are up, and lays its bottom row out between them)
  showTouch(on) { const t = document.getElementById('touch'); if (this.input.touch) t.hidden = !on; this.hud.root.classList.toggle('pads', !!this.input.touch && on); }
  startRun() {
    this.ui.clear(); this.leavePick(); this.setRoom(false); this.stageCar(this.progress.car);
    this.parkAtStart();
    this.straights(true); // 11-30: (a duel turns them off after this)
    this.retune();
    this.state = 'countdown'; this.count = 3.2; this.lastCount = 4; this.quality.hold(2);
    this.run = { time: 0, progress: 0, lapS: this.car.s, hits: [], wrong: 0, started: performance.now(), odd: { brushes: 0, tailM: 0, wrongM: 0, parkS: 0, still: 0 } };
    this.ach.runStarts();
    this.car.nosCharge = 1;
    this.cam.snap(this.car);
    this.hud.show(true); this.showTouch(true); this.input.showNos(this.car.T.car.nos);
    this.hud.condition(G.carState(this.progress).damage, G.condition(this.progress));
    if (this.settings.steer === 'tilt') this.input.centreTilt();
    this.sound.setEngine(G.soundHints(this.progress), this.car.T.car.redline, this.car.T.car.gears); // 11-18 (sound builder): the ratios
    this.sound.setView('chase');
    if (this.sound.inDuel()) this.sound.music('duel', this.duelMusic(this.duel.legNo)); // 12-01: the foe's own track, across the legs
    else this.sound.music(this.course.music || 'race'); // 11-27: CLOUDBREAK CROWN plays its boss track; every other course the race pool
    // 11-19 (2): every run starts with its sound on (Restart in pause used to keep the pause's silence) and the context
    // asked to run (iOS may have stopped it on the menu; the touch that launched the race asked first)
    this.sound.setPaused(false); this.sound.wake('race');
    this.acc = 0;
  }
  // 12-01: what a duel's leg plays (audio/driftaudio.js DUEL_MUSIC); a foe by its id, or by the name on the HUD
  duelMusic(leg, course = this.course) { const d = DUELS[course.id] || {}; return { foe: d.foe || d.who, course: course.id, leg, sudden: leg > 2 }; }
  // 11-30 (ruling 52): the cameras and the straights' switchbacks, on for a run and off for a duel; the boards show this career's bests
  straights(on) { this.score.straights = !!on; if (this.world.cams) { this.world.cams.show(on && TUNING.scoring.cams > 0); this.world.cams.setBests(G.camBests(this.progress, this.course)); } }
  pause() { if (this.state !== 'run' && this.state !== 'countdown') return; if (this.camNew && !this.stale) { this.camNew = false; G.saveProgress(this.progress); } this.pausedFrom = this.state; this.state = 'paused'; this.showTouch(false); this.ui.pause(); this.sound.setPaused(true); }
  // (11-17's hold(), which froze the start line under the first-run tip card, went with the card on 11-18 (2): the
  // tips are on the race's loading screen now, js/tips.js)
  resume() { this.ui.clear(); this.state = this.pausedFrom || 'run'; this.showTouch(true); this.last = performance.now(); this.sound.setPaused(false); }
  finish() {
    if (this.duel && this.duel.lapDone()) return; // a downhill duel takes the lap's end (js/duel/duelui.js, day 4)
    this.score.bank('finish'); this.fresh();
    const total = this.score.total, r = DriftScore.rate(total, this.course), p = this.progress;
    // 11-27 (4): the XP is reckoned before the payout marks the first-time bonuses taken; the level and stars before and
    // after say what opened
    this.camNew = false; // saved with the rest below
    const open0 = G.openIds(p), L0 = G.levelOf(p), S0 = G.starsOf(p), xp0 = p.xp || 0, first = !(p.firsts[this.course.id] && p.firsts[this.course.id].clear);
    const xp = G.runXp(p, { stars: r.stars, top: r.top }, this.course);
    const pay = G.payout(p, { score: total, stars: r.stars, top: r.top, cam: this.score.stats.camPts }, this.course);
    pay.apply(); xp.apply(); p.credits += pay.total; p.earned += pay.total; p.runs++;
    const drove = carById(p.car);
    countRun(p, { course: this.course, stars: r.stars, top: r.top, score: total, stats: this.score.stats, seconds: this.run.time, metres: this.run.progress * this.track.length, topKmh: (this.run.top || 0) * 3.6, car: drove, odd: this.run.odd, cond: G.condition(p), stock: isStock(p), tuned: isTuned(p) }); // 12-01 (js/career.js)
    const best = p.best[this.course.id];
    const newBest = !best || total > best.score;
    // 11-29 (ruling 48): a star or DEGENERATE earned counts on any run, not only on a new best: a best set on an older road or
    // under older lines can stand out of reach of the road as it is now, and it never holds the stars back (nothing is lost)
    p.best[this.course.id] = { score: newBest ? total : best.score, stars: Math.max(r.stars, (best && best.stars) || 0), top: r.top || !!(best && best.top) };
    const L1 = G.levelOf(p); if (L1 > L0) tally(p, 'levelUps', L1 - L0);
    G.saveProgress(p);
    const X = { from: xp0, total: xp.total, base: xp.base, steps: xp.steps, L0, L1, opened: G.openedBetween(p, L0, S0, L1, G.starsOf(p), open0) };
    emit('run', { p, course: this.course, region: this.course.region, score: total, stars: r.stars, top: r.top, first, newBest, stats: this.score.stats, car: drove.id, clean: !this.score.stats.walls, seconds: this.run.time });
    if (L1 > L0) emit('level', { p, from: L0, to: L1 }); if (X.opened.length) emit('opened', { p, list: X.opened });
    const t = this.run.time;
    this.state = 'results'; this.hud.show(false); this.showTouch(false);
    this.lastResult = { score: total, stars: r.stars, top: r.top, newBest, first, boss: this.course.card === 'boss-cloudbreak-crown', pay, xp: X, stats: this.score.stats, hits: this.run.hits, time: Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0') };
    this.ui.results(this.lastResult);
    this.sound.music('results');
  }

  // ---------------------------------------------------------------- the frame
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const ms = now - this.last; this.last = now;
    // 11-26 (4): a main-thread stall (not a hidden page, not a loading screen): noted, counted, shown on the FPS readout
    if (ms > 1500 && !this.loading && !document.hidden && this.ready) { this.stalls = (this.stalls || 0) + 1; this.longestStall = Math.max(this.longestStall || 0, ms); this.sound.stall(ms); }
    this.frame(Math.min(ms, 100) / 1000, ms);
  }
  frame(dt, ms) {
    // the loading screen is up: nothing is drawn, the build has the time. Under a race's tip screen the keys and a pad
    // still answer it (11-18 (2): Enter, Space or A goes once the course is ready; Esc or B goes back to the card)
    if (this.loading) { if (this.tipScreen.up) { this.input.read(dt); this.tipScreen.keys(this.input); } this.input.endFrame(); return; }
    const c0 = performance.now();
    this.time += dt;
    // 11-16: on a phone the world behind a menu is drawn about 30 times a second (10 while paused) rather than every
    // frame, so the phone has time for the taps; a run is drawn every frame as before, and its frame rate alone steers
    // the resolution
    const calm = this.input.touch && this.state !== 'run' && this.state !== 'countdown' && !this.capture;
    if (!calm) this.quality.sample(ms);
    const inp = this.autopilot && this.state === 'run' ? this.autopilot.drive(this.car, dt) : this.input.read(dt);
    if (this.state === 'run' || this.state === 'countdown') {
      if (this.input.pressed('pause') || this.input.edge('PadPause')) this.pause();
      if ((this.input.pressed('reset') || this.input.edge('PadReset')) && this.state === 'run') this.resetCar();
    } else if (this.state === 'paused' && this.ui.name === 'pause' && (this.input.pressed('pause') || this.input.edge('PadPause', 'PadB'))) this.resume();
    // 11-18 (2): on every menu screen but the title, Esc and a pad's B do what its back button does (ui.js back())
    else if (this.input.edge('Escape', 'PadB')) this.ui.back();
    if (this.input.edge('Backquote')) this.setSetting('fps', !this.settings.fps);
    this.input.endFrame();

    if (this.state === 'countdown') this.countdown(dt, inp);
    else if (this.state === 'run') this.simulate(dt, inp);
    else if (this.state === 'results') this.simulate(dt, { steer: 0, throttle: 0, brake: 0.25, handbrake: 0 }, true);

    // 11-28 (5): the garage and PICK YOUR RIDE stand in the garage room; every other state on the course
    { const room = this.state === 'garage' || this.state === 'pick'; if (room !== !!this.inRoom) this.setRoom(room); }
    // cameras
    if (this.state === 'title' || (this.state === 'paused' && false)) this.titleCam(dt);
    else if (this.state === 'garage') this.garageCam(dt);
    else if (this.state === 'pick') this.pickCam(dt); // 11-28
    else if (this.state !== 'paused' && this.state !== 'look') this.cam.update(this.car, dt, this.time);
    if (this.state !== 'garage' && this.state !== 'pick' && this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset();

    // 11-28 (5): in the garage room the car stands on its turntable in the room's light (the physics car waits on the line)
    if (this.inRoom) { this.roomLight(); this.stage.T = this.car.T; this.roomSigns(); }
    else this.world.lightAt(this.car.trackI, this.light);
    if (this.snapT > 0) { this.snapT = Math.max(0, this.snapT - dt * 4.5); if (!this.inRoom) for (let k = 0; k < 3; k++) this.light[k] += 1.6 * this.snapT * this.snapT; } // 11-30: lit by the camera's flash
    this.carMesh.glow.scale.set(this.inRoom ? 1.7 : 1, this.inRoom ? 1.3 : 1, 1); // 11-29: the underglow's pool reaches past the car on the bright turntable (races as they were)
    this.carMesh.update(this.inRoom ? this.stage : this.car, this.light, dt);
    this.effects(dt);
    // zone lights: the one you are in pulses, the next one ahead glows
    const zs = this.world.zoneState; zs.fill(0);
    const ahead = this.nextZone(); if (ahead) zs[ahead.id] = 1;
    if (this.score.inZone && this.score.drifting && this.score.zoneNear) zs[this.score.zoneNear.id] = 2;
    if (this.paletteWorld !== this.world) this.applyPalette(); // a new course was built
    this.world.focus(this.state === 'title' ? this.camera.position.y - 4.5 : this.car.y); // 11-26: what blows on the wind stays near the car (on the title, near the road the camera drives along)
    this.world.update(this.time);
    // sound (11-19 (2): the pause is the game's state, so no way out of a paused race can leave the car's sound off)
    this.sound.setPaused(this.state === 'paused');
    this.sound.setEngineOn(this.state === 'countdown' || this.state === 'run' || this.state === 'paused'); // 12-03 (ruling 71): the car only in a race (and the proving grounds); never on a menu
    { const v = this.settings.vol || {}, on = this.settings.sound !== false && (v.master ?? 0.8) > 0.02, race = this.state === 'run' || this.state === 'countdown'; this.sound.expect = race ? on && (v.sfx ?? 0.8) > 0.02 : this.state === 'results' && on && (v.music ?? 0.8) > 0.02 ? 'music' : false; } // 11-26 (4): the silence rule's 'should play' (12-03: the results screen's car is quiet now: its music)
    this.sound.setRPM(this.car.rpm); this.sound.setThrottle(this.state === 'run' || this.state === 'countdown' ? this.car.throttle : 0, this.car.boost);
    this.sound.setSlip(Math.max(this.car.slipR, this.car.slipF)); this.sound.setSpeed(this.car.speed); this.sound.setSurface(this.surface.under(this.car)); this.car.surfGrip = this.surface.grip; this.sound.setSpace(this.surface.space(this.car)); this.sound.setDetail(this.car, this.surface); this.sound.tick(); // 11-26 (3): setDetail, New+'s tyres and walls
    if (this.state === 'run' || this.state === 'countdown') { this.run.cam = this.camAhead(); this.hud.update(this.car, this.score, this.run, this.car.T.car.nos, TUNING.scoring.linkWindow); this.hud.carAt(this.carBox()); } // (12-06 (2): the callouts keep under the car)
    if (this.framedT > 0) { this.framedT -= dt; const b = this.carBox(); if (b) this.hud.frameCar(b); } // 12-01: half a second after a speed camera, its brackets stay round the car
    this.renderer.info.reset();
    // on the title the painting covers the view: draw the world only now and then, so it is ready, and save the battery
    const covered = this.state === 'title' && this.bootEl && !this.bootEl.classList.contains('away') && (this.coverT = (this.coverT || 0) + dt) < 1e9 && Math.floor(this.time * 2) === Math.floor((this.time - dt) * 2);
    let draw = !covered;
    if (draw && calm) { this.calmT = (this.calmT || 0) + dt; if (this.calmT >= (this.state === 'paused' ? 0.1 : 1 / 30) - 0.004) this.calmT = 0; else draw = false; }
    if (draw) {
      // tests only: GPU time per frame (EXT_disjoint_timer_query_webgl2), the frame drawn reps times over so the card
      // runs at its working clocks (a light load idles it down and the timer reads several times too slow)
      // 11-26: the live reflection's faces are drawn first (inside the timer, so the tests count them; reflect.js)
      const R = this.reflect;
      if (this.needBake()) this.bakeReflections(); // its shaders linked since the last frame (or Off was left)
      const faces = R.bakedFor === this.world ? R.facesPerFrame : 0, ro = faces && this.reflectOpts(false), at = faces && (this._ra ||= new THREE.Vector3()).set(this.car.x, this.car.y + 1.1, this.car.z); // the probe at roof height
      PAINT.coatK.value = TUNING.reflect.coat; PAINT.roughK.value = TUNING.reflect.rough; // the five-tap panel's sliders
      let rms = -1;
      const q = this.gpuQ && this.gpuQ.begin();
      const mirror = this.inRoom && this.room.mirror.on && !this.noMirror ? this.roomCars() : null; // (noMirror: tests only, to time it)
      for (const o of this.room.mirror.overlays) o.visible = !!(mirror && mirror.length);
      for (let i = this.gpuQ ? this.gpuQ.reps : 1; i > 0; i--) {
        if (faces) rms = R.update(this.scene, at, ro, faces);
        if (mirror && mirror.length) this.room.mirror.render(this.renderer, this.scene, this.camera, mirror, ROOM_AT.y + DISC.h);
        this.post.render(this.scene, this.camera, this.quality.bloom, this.flashT > 0 ? this.flashT : 0);
      }
      if (q) this.gpuQ.end(q);
      // left on its default, Live gives way to Course if it runs over its budget (not while a test times the GPU)
      if (rms >= 0 && !this.gpuQ && !this.settings.reflect && !R.fallback && this.quality.wait <= 0) {
        const why = R.watch(dt, this.quality.ema, this.state === 'run');
        if (why) { R.fallback = why; this.applyReflect(); }
      }
    }
    this.flashT = Math.max(0, (this.flashT || 0) - dt * 3);
    this.debug.tick(dt);
    this.fpsTick(dt, ms);
    (this.cpu ||= []).push(performance.now() - c0); if (this.cpu.length > 600) this.cpu.shift();
  }
  countdown(dt, inp) {
    this.count -= dt;
    const n = Math.ceil(this.count);
    if (n !== this.lastCount && n > 0 && n <= 3) { this.hud.msg(String(n)); this.sound.ui('count', n); }
    this.lastCount = n;
    // held on the line: the engine can rev. 11-19 (2): the car's own hold (js/car.js), in first with the clutch down, the
    // gas taking the revs to the car's launch rpm, so GO carries straight on into the launch clutch with no flare
    this.car.step(dt, { steer: 0, throttle: inp.throttle, hold: true });
    if (this.count <= 0) { this.hud.msg('GO'); this.sound.ui('go'); this.state = 'run'; this.run.lapS = this.car.s; }
  }
  simulate(dt, inp, coasting = false) {
    this.acc = (this.acc || 0) + dt;
    let steps = 0;
    while (this.acc >= H && steps < 12) {
      this.acc -= H; steps++;
      const prevS = this.car.s;
      this.car.step(H, inp); if (this.car.speed > (this.run.top || 0)) this.run.top = this.car.speed;
      for (const e of this.car.events) this.carEvent(e, coasting);
      this.car.events.length = 0;
      if (coasting) continue;
      this.score.update(H, this.car);
      for (const e of this.score.events) this.scoreEvent(e);
      this.score.events.length = 0;
      // nitrous fills while drifting in a zone
      if (this.car.T.car.nos && this.score.inZone && this.score.drifting) this.car.nosCharge = Math.min(1, this.car.nosCharge + TUNING.nos.fillPerSec * H * (this.score.sweet ? TUNING.nos.sweetBonus : 1));
      const ds = this.track.ds(prevS, this.car.s);
      this.run.progress += ds / this.track.length;
      this.run.wrong = ds < -0.002 && this.car.speed > 3 ? this.run.wrong + H : 0;
      { const o = this.run.odd, v = this.car.speed; if (o) { if (ds < 0 && v > 3) o.wrongM -= ds; if (this.car.u < -2) o.tailM += v * H; o.still = v < 0.6 ? o.still + H : 0; if (o.still > o.parkS) o.parkS = o.still; } } // 12-01: what the score does not count (achievements)
      if (this.run.wrong > 2.5) { this.hud.pop('Wrong way', 'info'); this.run.wrong = -3; }
      if (this.run.progress >= 1) { this.finish(); return; }
    }
    if (this.acc > H) this.acc = 0;
    if (!coasting) this.run.time += dt;
    if (this.nosWas !== this.car.nosOn) { this.nosWas = this.car.nosOn; this.sound.nos(this.car.nosOn); }
  }
  carEvent(e, coasting) {
    if (e.type === 'shift') { this.sound.shift(e.up, e.cut, e.gear); return; } // 11-18 (sound builder): the gear
    if (e.type === 'impact') {
      if (e.graze) { this.grazeFx(e); return; } // 11-19: a knock in a contact that is still a graze does no damage
      // 12-03 (new-player review M1): on the results screen the car coasts on and could meet a wall, which cost condition
      // (100% shown, 93% kept: about 290 credits of repairs) after the run had ended. Past the finish a knock is felt, never paid
      const h = coasting ? { amt: 0 } : G.hit(this.progress, e.rel, e.speed);
      if (!coasting && (h.amt > 0 || e.speed > 2)) { this.run.hits && this.run.hits.push(h); this.retune(); this.carMesh.setDamage(G.carState(this.progress).damage); this.hud.condition(G.carState(this.progress).damage, G.condition(this.progress)); }
      const lx = this.track.tz[this.car.trackI] * e.side, lz = -this.track.tx[this.car.trackI] * e.side;
      const p = [this.car.x + lx * 1.0, this.car.y + 0.5, this.car.z + lz * 1.0];
      this.sparks.burst(p, -lx, -lz, e.speed, this.time, this.rnd);
      this.cam.hit(clamp(e.speed / 10, 0.15, 1));
      this.sound.impact(e.speed > 6 ? 'hard' : 'scrape', clamp(e.speed / 12, 0, 1));
    }
    if (e.type === 'wall' && !coasting) {
      const lost = this.score.chainValue;
      this.score.wipe('wall');
      this.score.events.length = 0;
      // 12-03 (ruling 67; the review's m5): the kinds of wall contact by one name each, everywhere, and a colour each on the
      // HUD: a WALL HIT red (the chain lost, its points with a minus), a WALL SCRAPE grey (kept, nothing paid; 12-06: it was
      // the WALL BRUSH, a name the near miss has now), a WALL KISS pink (paid); 12-06 the WALL BRUSH cyan (no touch: scoring.js)
      this.hud.say({ type: 'hit', lost });
      if (lost > 0) this.sound.ui('wipe');
      this.hud.flash(); this.flashT = 1;
    }
    // 11-19 (Evrtek: "if you graze the wall gently, then I don't want that to be a punishment"): a graze keeps the chain
    // (car.js judges each contact). It says so in a small pop, not more than once in 1.2 s along a wall
    // 11-25: "Brushed the wall" (was "Kissed the wall"): the kiss is now its own thing, the flank laid on the wall (below)
    // 12-06: WALL SCRAPE (the brush is the near miss now); run.odd.brushes keeps counting these touches (WALLFLOWER, SURGICAL)
    if (e.type === 'graze') {
      this.grazeFx(e); if (!coasting && this.run.odd) this.run.odd.brushes++;
      if (!coasting && !(this.time - this.grazeT < 1.2)) { this.hud.say({ type: 'scrape' }); this.grazeT = this.time; }
    }
    // 11-25 (Evrtek: "it should count as a wall kiss"): felt like a graze; its callout comes with the score's 'kiss'
    if (e.type === 'kiss') this.grazeFx(e);
  }
  // 11-19: a graze, felt: a few sparks where the corner met the wall and the light scrape (the sound module maps
  // 'graze' to its scrape takes), no camera kick, no damage
  grazeFx(e) {
    const lx = this.track.tz[this.car.trackI] * e.side, lz = -this.track.tx[this.car.trackI] * e.side;
    this.sparks.burst([e.x, this.car.y + 0.4, e.z], -lx, -lz, 0, this.time, this.rnd);
    this.sound.impact('graze', clamp(e.speed / 12, 0.04, 0.16));
  }
  scoreEvent(e) {
    // 12-06 (ruling 74): every one of these is called out in the lettering (hud.js say)
    if (e.type === 'link') { this.hud.say(e); this.sound.ui('link'); }
    if (e.type === 'bank' && e.value > 0) { this.hud.say(e); this.sound.ui('bank'); }
    if (e.type === 'start') this.sound.ui('zone');
    // 11-18 (game builder): the new multiplier steps. A hold ticks the HUD's badge (its ring) and chimes; a switchback pops
    if (e.type === 'hold' && e.add > 0) this.sound.ui('sweet');
    // 11-30: on a straight it pays (style, by how many in a row) and fills the window's ring again
    if (e.type === 'switch') { if (e.style) this.hud.swing(e); else this.hud.say(e); this.sound.ui('link'); }
    // 12-06 (ruling 74): a WALL BRUSH (the tail held close along a wall, banked when it ends) and a full turn (THE 360)
    if (e.type === 'brush' && e.points > 0) { this.hud.say(e); this.sound.ui('sweet'); }
    if (e.type === 'spin') { this.hud.say(e); this.sound.ui('bank'); }
    if (e.type === 'camera') this.speedCamera(e);
    // 12-06 (3) (ruling 76): THE REVERSE SELFIE comes right after its camera's picture (scoring.js): the flash and the number first, then
    // its callout over them
    if (e.type === 'selfie') { this.hud.say(e); this.sound.ui('bank'); }
    this.ach.live(e, this.score.stats); // 12-01: the ones that can be earned mid-run
    // 11-25 the wall kiss (scoring.js): the callout, with what it added to the chain; an unpaid one (no chain live, or
    // one too soon after the last) says so no more than once in 1.2 s along a wall, as a graze does
    if (e.type === 'kiss' && (e.points > 0 || !(this.time - this.grazeT < 1.2))) { this.hud.say(e); this.grazeT = this.time; }
  }
  // 11-30 (ruling 52): a speed camera took the car's picture: the flash (the gantry's heads, the car lit by it, the screen's
  // edge), the number and what it paid, the board and the career's best
  speedCamera(e) {
    const kmh = Math.round(e.kmh), was = G.keepCam(this.progress, this.course, e.id, e.kmh), best = was > 0 && kmh > was;
    if (kmh > was) { this.camNew = true; if (this.world.cams) this.world.cams.best(e.id, kmh); }
    const lit = this.hud.camera({ kmh, points: e.points, base: e.base, extra: e.extra, slide: e.slide, best }); // 12-01: 0 (a flash inside the last second), 1, or less for reduced motion
    if (lit && this.world.cams) this.world.cams.flash(e.id, lit);
    this.snapT = Math.max(this.snapT || 0, lit); this.framedT = 0.52;
    this.sound.ui('camera'); emit('camera', { p: this.progress, course: this.course.id, id: e.id, kmh, best, slide: !!e.slide });
  }
  // 12-01: the car's box on the screen (CSS pixels in the HUD), for the camera's brackets
  carBox() {
    const c = this.car, v = (this._cb ||= new THREE.Vector3()), sn = Math.sin(c.psi), cs = Math.cos(c.psi); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    this.camera.updateMatrixWorld();
    for (let k = 0; k < 8; k++) {
      const a = k & 1 ? 2.25 : -2.25, l = k & 2 ? 0.98 : -0.98; v.set(c.x + sn * a + cs * l, c.y + (k & 4 ? 1.32 : 0.04), c.z + cs * a - sn * l).project(this.camera);
      if (v.z > 1) continue; const x = (v.x + 1) / 2 * view.w, y = (1 - v.y) / 2 * view.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }
  // the camera ahead on this straight, for the HUD's cue: { d (m to its line), best (the speed to beat, km/h; 0 none yet), ref }
  camAhead() {
    if (!this.score.straights || !(TUNING.scoring.cams > 0) || this.state !== 'run') return null;
    const s = this.car.s; let out = null;
    for (const c of this.track.cameras) { const d = this.track.ds(s, c.s); if (d > 0 && d < 190 && d < c.len && !this.score.camSeen.has(c.id) && (!out || d < out.d)) out = { d, id: c.id, best: G.camBests(this.progress, this.course)[c.id] || 0, ref: camRef(this.track, c.id) }; }
    return out;
  }
  resetCar() {
    const s = this.car.s;
    if (this.score.acc > 0) this.hud.pop('Reset: chain lost', 'wipe');
    this.score.wipe('reset'); this.score.events.length = 0;
    this.car.reset(s, 0); this.skids.lift(); this.cam.snap(this.car);
  }
  nextZone() { let best = null, bd = Infinity; for (const z of this.track.zones) { const d = this.track.ds(this.car.s, z.s0); if (d > 0 && d < bd) { bd = d; best = z; } } return best; }

  effects(dt) {
    const car = this.car, F = TUNING.fx, p = [0, 0, 0];
    const lum = 0.25 + Math.min(1.6, (this.light[0] + this.light[1] + this.light[2]) / 3 * 1.2);
    const smokeLight = [Math.min(1.2, 0.35 + this.light[0] * 0.8), Math.min(1.2, 0.32 + this.light[1] * 0.75), Math.min(1.2, 0.4 + this.light[2] * 0.75)];
    const amount = { full: 1, less: 0.55, min: 0.3 }[this.settings.smoke || 'full'];
    this.smoke.maxDensity = { full: 1, less: 0.8, min: 0.6 }[this.settings.smoke || 'full'];
    const ease = this.smoke.crowd(this.camera.position, this.time) * amount; // less smoke when the camera is already in it, or by choice
    const lx = Math.cos(car.psi), lz = -Math.sin(car.psi);
    const active = this.state === 'run' || this.state === 'results' || this.state === 'countdown';
    for (let k = 0; k < 4; k++) {
      const rear = k >= 2, slip = rear ? car.slipR : car.slipF;
      car.wheelPos(k, p);
      // skids
      this.skids.mark(k, p, lx, lz, active && car.speed > 2 ? clamp((slip - F.skidSlip) * 1.8, 0, 1) : 0);
      // smoke from the rears
      if (rear && active && slip > F.smokeSlip && car.speed > 3) {
        this['sm' + k] = (this['sm' + k] || 0) + F.smokeRate * (car.T.car.smokeMul || 1) * ease * (slip - F.smokeSlip) * dt * (this.quality.tier === 0 ? 0.5 : 1);
        while (this['sm' + k] >= 1) {
          this['sm' + k] -= 1;
          const r = this.rnd;
          this.smoke.emit(p[0] + (r() - 0.5) * 0.3, p[1] + 0.25, p[2] + (r() - 0.5) * 0.3, car.vx * 0.22 + (r() - 0.5) * 2.5, 0.4 + r(), car.vz * 0.22 + (r() - 0.5) * 2.5, smokeLight, 1.6 + r() * 1.2, this.time);
        }
      }
    }
    // 11-29 (ruling 49): tire smoke being tried on comes off the rear tires of the car on its turntable, thrown clear behind
    // it in bursts (1.4 s in every 4.5), so the car and its other looks stay in plain view between them
    const trySm = this.state === 'garage' && this.ui.wear && this.ui.wear.smoke;
    if (trySm !== this.trySm) { this.trySm = trySm; this.trySmT = 0; }
    if (trySm && (this.trySmT += dt) % 4.5 < 1.4) {
      this.smokeTry = Math.min(3, (this.smokeTry || 0) + 18 * dt);
      const c = this.stage, C = this.car.T.car, sn = Math.sin(c.psi), cs = Math.cos(c.psi), r = this.rnd, bz = C.halfLength * 0.62, bx = C.halfWidth * 0.85;
      while (this.smokeTry >= 1) { this.smokeTry -= 1; const sd = (this.smokeSide = -(this.smokeSide || 1)); this.smoke.emit(c.x - sn * bz + cs * bx * sd + (r() - 0.5) * 0.2, c.y + 0.15, c.z - cs * bz - sn * bx * sd + (r() - 0.5) * 0.2, -sn * 3.4 + cs * sd * 1.2 + (r() - 0.5), 0.1 + r() * 0.3, -cs * 3.4 - sn * sd * 1.2 + (r() - 0.5), smokeLight, 1.0 + r() * 0.5, this.time); }
    }
    // a hurt engine smokes from the bonnet
    const dmg = G.carState(this.progress).damage;
    if (active && dmg.engine > TUNING.damage.smokeAt && this.rnd() < dt * 8) { const fx = Math.sin(car.psi), fz = Math.cos(car.psi); this.smoke.emit(car.x + fx * 1.6, car.y + 0.9, car.z + fz * 1.6, car.vx * 0.5, 1.2, car.vz * 0.5, [0.25, 0.22, 0.25], 1.2, this.time); }
    this.smoke.flush(this.time); this.skids.flush(); this.sparks.flush(this.time);
    const sp = car.speed * 3.6;
    this.lines.update(this.time, active ? (sp - 95) / 90 + (car.nosOn ? 0.6 : 0) : 0);
    void lum;
  }
  titleCam(dt) {
    // a slow drive-by along the harbour and up the pass, at sunset
    this.titleS = (this.titleS + dt * 9) % this.track.length;
    const a = this.track.point(this.titleS, 9), b = this.track.point(this.titleS + 45, -2);
    this.camera.position.set(a[0], a[1] + 4.5, a[2]); this.camera.lookAt(b[0], b[1] + 1.5, b[2]);
    if (this.camera.fov !== 58) { this.camera.fov = 58; this.camera.updateProjectionMatrix(); }
  }
  // Day 4: the car framed in the space beside the garage panel, its face toward you (a front three-quarter view that
  // sways a little), on any screen. The panel's left edge says how much room there is; the projection's centre is
  // moved into that room (setViewOffset), so the car sits in the middle of it rather than behind the panel; the distance
  // is the one that makes the car about two thirds of that room's width.
  garageCam(dt) {
    this.orbit += dt;
    const c = this.stage, cam = this.camera, W = view.w, H = view.h; // 11-28 (5): the car on its turntable in the room
    // 11-28 (6): the turntable turns (garageroom.js TURNTABLE) and the camera holds still, square to the door; with the
    // spin off the car stands at its angle and the camera sways round it (11-28 (5))
    const spin = TURNTABLE.spin;
    c.psi = spin ? c.psi + TURNTABLE.rate * dt : STAGE_PSI;
    this.room.place(1, 0, 0, c.psi);
    const panel = document.querySelector('.gpanel'), left = panel ? Math.max(W * 0.3, panel.getBoundingClientRect().left - view.x) : W;
    const room = left / W, fov = 40, tanH = Math.tan(fov * Math.PI / 360) * (W / H);
    const r = Math.max(4.6, Math.min(11, 4.4 / (1.4 * room * tanH)));
    const ang = spin ? STAGE_PSI + 0.62 : c.psi + 0.62 + Math.sin(this.orbit * 0.22) * 0.32;
    cam.position.set(c.x + Math.sin(ang) * r, c.y + 1.15 + r * 0.06, c.z + Math.cos(ang) * r);
    cam.lookAt(c.x, c.y + 0.55, c.z);
    if (cam.fov !== fov) cam.fov = fov;
    const dx = Math.round(W / 2 - left / 2); // the room's centre is this far left of the screen's
    // 11-28 (5): the name, chips and bars stand on a solid panel now; on a short screen (a phone held sideways) it would
    // cover the roof, so the car is moved down until its roof clears the panel's foot (never more than a quarter screen)
    const info = document.querySelector('.ginfo'), foot = info ? info.getBoundingClientRect().bottom - view.y + 6 : 0;
    cam.setViewOffset(W, H, dx, 0, W, H); cam.updateMatrixWorld();
    const v = (this._gv ||= new THREE.Vector3()), fx = Math.sin(c.psi), fz = Math.cos(c.psi);
    let roof = H;
    if (spin) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; v.set(c.x + Math.sin(a) * 1.3, c.y + 1.4, c.z + Math.cos(a) * 1.3).project(cam); roof = Math.min(roof, (1 - v.y) / 2 * H); } // (turning: the roof's whole circle, so the camera never bobs)
    else for (const k of [-2.1, 0, 2.1]) { v.set(c.x + fx * k, c.y + 1.4, c.z + fz * k).project(cam); roof = Math.min(roof, (1 - v.y) / 2 * H); }
    const want = Math.max(0, Math.min(H * 0.25, foot - roof));
    this.garageDy = this.garageDy == null ? want : this.garageDy + (want - this.garageDy) * Math.min(1, dt * 6);
    if (this.garageDy > 0.5) cam.setViewOffset(W, H, dx, -Math.round(this.garageDy), W, H);
  }
  fpsTick(dt, ms) {
    this.frames.push(ms); if (this.frames.length > 240) this.frames.shift();
    this.fpsT += dt; if (this.fpsT < 0.25 || this.fpsEl.hidden) return; this.fpsT = 0;
    const f = this.frames.slice(-60), avg = f.reduce((a, b) => a + b, 0) / f.length, worst = Math.max(...f);
    const info = this.renderer.info.render;
    this.fpsEl.textContent = `${(1000 / avg).toFixed(0)} fps  ${avg.toFixed(1)} ms (worst ${worst.toFixed(0)})\n${this.quality.name}  ${this.bufW || 0}x${this.bufH || 0}  x${this.renderer.getPixelRatio().toFixed(2)} (res ${(this.quality.scale * 100).toFixed(0)}%)  ${this.aaSamples ? 'AA ' + this.aaSamples + 'x' : 'no AA'}\ndraws ${info.calls}  tris ${(info.triangles / 1000).toFixed(0)}k\nreflections ${this.reflectInfo()}\n${this.healthInfo()}`; // 11-26
  }

  // ---------------------------------------------------------------- test hooks (?test): never loaded for players
  async testHooks() {
    const { Autopilot } = await import('./autopilot.js?v=1.3.0-store4');
    this.capture = params.has('capture');
    const g = this;
    // 11-28: the tests written before the slots drive one career from the start; with none loaded, their first call loads
    // slot 1 (as CONTINUE would), or starts it (as NEW GAME would) when it is empty, and shows its menu
    const ensure = () => { if (!activeSlot()) { g.useSlot(1, !G.slotInfo(1).filled); if (g.ui.name === 'start') g.toTitle(); } };
    window.__dl = {
      game: g, version: VERSION, ach: g.ach,
      autopilot(on, opt) { g.autopilot = on ? new Autopilot(g.track, opt || {}) : null; },
      start() { g.startRun(); },
      // advance the game by n fixed frames of 1/60 s (capture mode renders each)
      step(n = 1) {
        for (let i = 0; i < n; i++) g.frame(1 / 60, 1000 / 60);
        // keep the page's CSS animations (pops, count-down, flashes) on game time, not wall time
        for (const an of document.getAnimations()) { if (an._t0 === undefined) an._t0 = g.time; an.pause(); an.currentTime = Math.max(0, (g.time - an._t0) * 1000); }
        return g.state;
      },
      state() { const c = g.car, s = g.score; return { state: g.state, ui: g.ui.name, speed: c.speed * 3.6, beta: c.beta * 57.3, s: c.s, lat: c.lat, total: s.total, acc: s.acc, mult: s.mult, progress: g.run.progress, credits: g.progress.credits, tier: g.quality.tier, scale: g.quality.scale, ratio: g.renderer.getPixelRatio(), fps: g.frames.length ? 1000 / (g.frames.slice(-120).reduce((a, b) => a + b, 0) / Math.min(120, g.frames.length)) : 0 }; },
      frames() { return g.frames.slice(); },
      // GPU time per frame, where the browser gives timer queries (tests only)
      gpuTimer(on, reps = 1) {
        const gl = g.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
        if (!on || !ext) { g.gpuQ = null; return !!ext; }
        const pending = [], done = [];
        g.gpuQ = { done, reps, begin() { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); return q; }, end(q) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(q); for (let i = pending.length - 1; i >= 0; i--) { const x = pending[i]; if (gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT)) { done.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6 / g.gpuQ.reps); gl.deleteQuery(x); pending.splice(i, 1); } } if (done.length > 600) done.shift(); } };
        return true;
      },
      gpu() { return g.gpuQ ? g.gpuQ.done.slice() : []; },
      cpu() { return (g.cpu || []).slice(); },
      progress() { return JSON.parse(JSON.stringify(g.progress)); },
      setCredits(n) { ensure(); g.progress.credits = n; G.saveProgress(g.progress); },
      // 11-28: a profile that has picked its ride (the tests that start from a new one and are not about the pick)
      pickRide(id = 'kestrel') { ensure(); const ok = G.pickStarter(g.progress, id); if (ok) g.afterGarageChange(); if (g.ui.name === 'start') g.toTitle(); return ok; },
      // 11-27 (4): a level (its XP), and stars on courses, for the tests
      setLevel(L) { ensure(); g.progress.xp = G.xpAtLevel(L); G.saveProgress(g.progress); },
      setStars(map) { ensure(); for (const [id, n] of Object.entries(map)) { g.progress.best[id] = { score: 1, stars: n, top: false }; g.progress.firsts[id] = { clear: true, stars: n, top: false }; } G.saveProgress(g.progress); },
      // 12-01: foes beaten (the worlds they guard open, their rematches friendly)
      beat(...ids) { ensure(); for (const id of ids) S.slipsOf(g.progress).won[id] = { t: 1 }; G.saveProgress(g.progress); },
      // 11-28 (ruling 43): the save slots. slot(n): load slot n as CONTINUE does (fresh: as NEW GAME does on an empty one)
      // and show its menu; slot(null): back to the start menu; slots(): the three cards' numbers; active(): the slot loaded
      slot(n, fresh = false) { if (n) { g.useSlot(n, fresh); g.toTitle(); } else g.toStart(); return activeSlot(); },
      slots() { return G.slots(); },
      active() { return activeSlot(); },
      fast(on) { g.fastForward = on; },
      // courses: switch, the craft-rule audit, and a lap driven through the game's own simulate() without rendering
      loadCourse(id) { return g.loadCourse(id); },
      audit() { return g.world.audit(); },
      // 11-28 (5): the garage room. Is it up (and the course down), is the camera inside its walls, is the garage's car on
      // the middle turntable; on PICK YOUR RIDE each starter's turning circle (its farthest point from its middle, wheels
      // and all) against the walls, every prop on the floor and the other two, and its place against its column
      room() {
        const R = g.room, at = ROOM_AT, cp = g.camera.position, out = { shown: R.root.visible, world: g.world.root.visible, inRoom: !!g.inRoom, state: g.state };
        out.cam = [cp.x - at.x, cp.y - at.y, cp.z - at.z].map((v) => +v.toFixed(2)); out.camInside = R.inside(cp);
        const p = g.carMesh.group.position;
        out.onSpot = g.state === 'garage' && Math.hypot(p.x - at.x, p.z - at.z) < 0.01 && Math.abs(p.y - at.y - DISC.h) < 0.01 && R.discs[1].visible;
        // 11-28 (6): the signs (their lines, the class they glow for, the name sign's hue against that class's badge), the
        // name board on the screen (its box in page pixels, each line's letter height in pixels, the most of it any panel
        // covers), the turntable (spinning, the stage's angle) and the floor mirror (on, drawn, its target's size)
        const S = R.signs, NS = R.nameSign, hue = (c) => { const h = {}; c.getHSL(h); return +(h.h * 360).toFixed(1); };
        out.sign = { lines: S.lines, cls: S.cls, colours: S.colours, hue: hue(NS.tubeMat.color), want: hue(new THREE.Color(classColour(S.cls || 'tuner'))), glow: hue(NS.glowMat.color) };
        const B = NAME_BOARD, zb = ROOM.zb + 0.03, scr = (x, y) => { const q = R.at(x, y, zb).project(g.camera); return [(q.x + 1) / 2 * view.w + view.x, (1 - q.y) / 2 * view.h + view.y]; };
        const cs = [scr(B.x - B.w / 2, B.y - B.h / 2), scr(B.x + B.w / 2, B.y - B.h / 2), scr(B.x - B.w / 2, B.y + B.h / 2), scr(B.x + B.w / 2, B.y + B.h / 2)];
        const rect = [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))].map((v) => Math.round(v));
        const area = (a) => Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
        out.where = R.where;
        const panels = ['.ginfo', '.gpanel', '.phead', '.pinfo', '.back', '.pback'].flatMap((sel) => [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(); return { sel, r: [r.left, r.top, r.right, r.bottom] }; }));
        const cover = panels.map((P) => ({ sel: P.sel, f: area([Math.max(rect[0], P.r[0]), Math.max(rect[1], P.r[1]), Math.min(rect[2], P.r[2]), Math.min(rect[3], P.r[3])]) / Math.max(1, area(rect)) })).sort((a, b) => b.f - a.f)[0] || { sel: null, f: 0 };
        const letterPx = NS.lay.map((l) => { const ys = l.segs.flatMap((sg) => [sg[1], sg[3]]), xs = l.segs.flatMap((sg) => [sg[0], sg[2]]), x = (Math.min(...xs) + Math.max(...xs)) / 2; return +Math.abs(scr(B.x + x, B.y + Math.min(...ys))[1] - scr(B.x + x, B.y + Math.max(...ys))[1]).toFixed(1); });
        const lineW = NS.lay.map((l) => +l.w.toFixed(3)), fits = NS.lay.every((l) => l.segs.every((sg) => Math.abs(sg[0]) <= B.w / 2 && Math.abs(sg[2]) <= B.w / 2 && Math.abs(sg[1]) <= B.h / 2 && Math.abs(sg[3]) <= B.h / 2));
        out.board = { rect, inView: rect[0] >= view.x - 1 && rect[2] <= view.x + view.w + 1 && rect[1] >= view.y - 1 && rect[3] <= view.y + view.h + 1, cover: { by: cover.sel, f: +cover.f.toFixed(3) }, letterPx, lineW, fits };
        out.spin = { on: TURNTABLE.spin, psi: +g.stage.psi.toFixed(3), cam: out.cam };
        out.mirror = { on: R.mirror.on, drawn: R.mirror.overlays.some((o) => o.visible && o.parent.visible), rt: R.mirror.rt ? [R.mirror.rt.width, R.mirror.rt.height] : null, tier: g.quality.tier };
        if (g.state === 'pick' && g.pickMeshes) {
          const v = new THREE.Vector3(), skip = (m) => new Set([m.shadow, m.pool, m.glow]);
          const radius = (m) => { let r = 0; const c = m.group.position, s = skip(m); m.group.updateMatrixWorld(true); m.group.traverse((o) => { if (!o.isMesh || s.has(o) || !o.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x - c.x, v.z - c.z)); } }); return r; };
          const cars = g.pickMeshes.map((m) => ({ id: m.bodyId, x: m.group.position.x - at.x, z: m.group.position.z - at.z, r: radius(m) }));
          const box = (x, z, b) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
          const { xw, zb, zf } = ROOM;
          out.clear = cars.map((c, i) => {
            const props = Math.min(...R.obstacles().map((b) => box(c.x, c.z, b))) - c.r, walls = Math.min(xw - Math.abs(c.x), c.z - zb, zf - c.z) - c.r;
            const others = Math.min(...cars.filter((_, j) => j !== i).map((d) => Math.hypot(c.x - d.x, c.z - d.z) - c.r - d.r));
            return { car: c.id, at: [+c.x.toFixed(2), +c.z.toFixed(2)], r: +c.r.toFixed(2), props: +props.toFixed(2), walls: +walls.toFixed(2), others: +others.toFixed(2), ok: props >= 0.25 && walls >= 0.25 && others >= 0 };
          });
          const cols = [...document.querySelectorAll('.pick .pstage')].map((e) => e.getBoundingClientRect());
          out.cols = g.pickMeshes.map((m, i) => { const q = m.group.position.clone(); q.y += 0.6; q.project(g.camera); const x = (q.x + 1) / 2 * view.w + view.x, mid = (cols[i].left + cols[i].right) / 2; return { car: m.bodyId, x: Math.round(x), col: Math.round(mid), ok: Math.abs(x - mid) <= 0.06 * cols[i].width }; });
        }
        return out;
      },
      course() { const c = g.course; return { id: c.id, name: c.name, length: g.track.length, zones: g.track.zones.length }; },
      // 11-28 (6): the turntable's toggle (garageroom.js TURNTABLE), the floor mirror held off (to time it), the room's
      // canvas pixels inside a box (the sign's colour, read off the picture: the mean hue of its bright, saturated pixels)
      turntable(on) { TURNTABLE.spin = !!on; return TURNTABLE.spin; },
      mirrorOff(on) { g.noMirror = !!on; return g.noMirror; },
      // the turntables on the screen (their discs' box, page pixels), and how much the floor mirror changes the pixels there:
      // the picture drawn with it and without it, the mean difference per channel (0-255)
      mirrorDiff() {
        const R = g.room, pts = []; for (const d of R.discs) { if (!d.visible) continue; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, q = new THREE.Vector3(Math.cos(a) * DISC.r, DISC.h, Math.sin(a) * DISC.r).applyMatrix4(d.matrixWorld).project(g.camera); pts.push([(q.x + 1) / 2 * view.w, (1 - q.y) / 2 * view.h]); } }
        if (!pts.length) return null;
        const cv = g.renderer.domElement, sx = cv.width / view.w, sy = cv.height / view.h;
        const x = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0])) * sx)), y = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])) * sy)), w = Math.min(cv.width - x, Math.ceil((Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]))) * sx)), h = Math.min(cv.height - y, Math.ceil((Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]))) * sy));
        const grab = () => { const cap = g.capture; g.capture = true; g.frame(0, 1000 / 60); g.capture = cap; const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d'); x2.drawImage(cv, x, y, w, h, 0, 0, w, h); return x2.getImageData(0, 0, w, h).data; };
        const was = g.noMirror; g.noMirror = false; const on = grab(); g.noMirror = true; const off = grab(); g.noMirror = was;
        let d = 0; for (let i = 0; i < on.length; i += 4) d += Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]);
        return { diff: +(d / (on.length / 4) / 3).toFixed(2), box: [x, y, w, h] };
      },
      hueIn(rect) {
        g.frame(1 / 60, 1000 / 60); g.frame(1 / 60, 1000 / 60); // (a calm menu draws every other frame: one of the two is drawn, and the picture is still there in this task)
        const cv = g.renderer.domElement, sx = cv.width / view.w, sy = cv.height / view.h, x = Math.max(0, Math.round((rect[0] - view.x) * sx)), y = Math.max(0, Math.round((rect[1] - view.y) * sy)), w = Math.max(1, Math.min(cv.width - x, Math.round((rect[2] - rect[0]) * sx))), h = Math.max(1, Math.min(cv.height - y, Math.round((rect[3] - rect[1]) * sy)));
        const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const x2 = c2.getContext('2d'); x2.drawImage(cv, x, y, w, h, 0, 0, w, h);
        const d = x2.getImageData(0, 0, w, h).data, col = new THREE.Color(), hsl = {}; let sx2 = 0, sy2 = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { col.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); col.getHSL(hsl, THREE.SRGBColorSpace); if (hsl.s > 0.5 && hsl.l > 0.45 && hsl.l < 0.95) { sx2 += Math.cos(hsl.h * 2 * Math.PI); sy2 += Math.sin(hsl.h * 2 * Math.PI); n++; } }
        return { n, hue: n ? +(((Math.atan2(sy2, sx2) / (2 * Math.PI) + 1) % 1) * 360).toFixed(1) : null };
      },
    };
  }
}
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const game = new Game();
window.openProvingGrounds = () => game.openProvingGrounds(); // 12-02: for the menus (js/proving/)
game.boot().catch((e) => { console.error(e); const b = document.querySelector('.boot-mark'); if (b) b.textContent = 'This device could not start the game (' + (e && e.message ? e.message : e) + ').'; });
void appIcon;
