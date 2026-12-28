
import * as AX from './access.js?v=1.5.2-t1';
import * as THREE from '../vendor/three/three.module.min.js?v=1.5.2-t1';
import { TUNING, VERSION } from './config.js?v=1.5.2-t1';
import { installFog, PAL, sunDir, refog, setLook, setDetail } from './look.js?v=1.5.2-t1';
import { Reflections, LIVE_SIZE, COURSE_SIZE, ROOM_SIZE } from './reflect.js?v=1.5.2-t1';
import { SHARED as PAINT, setWorldLight } from './carpaint.js?v=1.5.2-t1';
import { Track } from './track.js?v=1.5.2-t1';
import { COURSES, courseById } from './courses/index.js?v=1.5.2-t1';
import { DUELS } from './duel/duel.js?v=1.5.2-t1';
import { Car } from './car.js?v=1.5.2-t1';
import { DriftScore, camRef } from './scoring.js?v=1.5.2-t1';
import * as G from './garage.js?v=1.5.2-t1';
import { activeSlot, setActive } from './slots.js?v=1.5.2-t1';
import { STORE, PREFIX } from './store.js?v=1.5.2-t1';
import { STARTERS, carById, bodyOf } from './data/cars.js?v=1.5.2-t1';
import * as S from './duel/slips.js?v=1.5.2-t1';
import { countRun, tally, emit } from './career.js?v=1.5.2-t1';
import { Achievements } from './ach/live.js?v=1.5.2-t1';
import { isStock, isTuned } from './ach/engine.js?v=1.5.2-t1';
import { buildWorld } from './world.js?v=1.5.2-t1';
import { GarageRoom, ROOM_AT, ROOM, DISC, TURNTABLE, NAME_BOARD, SHOP_SIGN } from './garageroom.js?v=1.5.2-t1';
import { signLines } from './playername.js?v=1.5.2-t1';
import { CarMesh, WET_VP } from './carmesh.js?v=1.5.2-t1';
import { Surface } from './carsurface.js?v=1.5.2-t1';
import { Smoke, Skids, Sparks, SpeedLines } from './fx.js?v=1.5.2-t1';
import { ChaseCam, VIEWS } from './camera.js?v=1.5.2-t1';
import { sweetLight } from './sweetglow.js?v=1.5.2-t1';
import { Post } from './post.js?v=1.5.2-t1';
import { sweep } from './sweep.js?v=1.5.2-t1';
import { Quality, Pace, QSTATE } from './quality.js?v=1.5.2-t1';
import { Input } from './input.js?v=1.5.2-t1';
import { Sound } from './sound.js?v=1.5.2-t1';
import { UI, M2, MENUS2 } from './ui.js?v=1.5.2-t1';
import { Hud } from './hud.js?v=1.5.2-t1';
import { Debug, loadTuning } from './debug.js?v=1.5.2-t1';
import { appIcon } from './art.js?v=1.5.2-t1';
import { colour as classColour } from './classbadges.js?v=1.5.2-t1';
import { Loader, painted, noLine } from './loader.js?v=1.5.2-t1';
import { Rehearsal } from './rehearse.js?v=1.5.2-t1';
import { TipScreen } from './tips.js?v=1.5.2-t1';
import { stamped } from './levelui.js?v=1.5.2-t1';
import { view, onFit } from './fit.js?v=1.5.2-t1';
import { DIAG, installNanView, waitSafely } from './glsafe.js?v=1.5.2-t1';
import * as ONB from './onboard.js?v=1.5.2-t1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const within = (p, ms = 2500) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
const FLAT = { grade: [0], tx: [0], tz: [1] };
const PICK_AT = { x: ROOM_AT.x, y: ROOM_AT.y + DISC.h, z: ROOM_AT.z, psi: 0, track: FLAT, trackI: 0 }, PICK_DMAX = 17.5;
const STAGE_PSI = -0.62;
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
const H = 1 / 120;
const SKEY = 'driftline.settings.v1';
const loader = new Loader();
const progressBar = (f) => loader.set(f);
function loadSettings() {
const d = { throttle: 'buttons', steer: 'stick', pressure: 'auto', quality: 'auto', fps: false, sound: true };
try { return Object.assign(d, JSON.parse(STORE.getItem(SKEY) || '{}')); } catch (e) { return d; }
}
const NEARJS = ['smoke', 'roadlight', 'trails', 'impact', 'flames', 'dust'].some(sweep) ? import('./near.js?v=1.5.2-t1').catch(() => null) : null;
class Game {
async boot() {
progressBar(0.05);
loadTuning();
this.settings = loadSettings(); AX.use(this.settings);
if (params.has('fps')) this.settings.fps = true;
this.course = courseById(this.settings.course);
G.migrateLegacy(); setActive(null);
this.progress = G.newProgress();
if (ONB.boot(this.settings, G.slots().some((x) => x.filled))) this.saveSettings();
this.input = new Input(this.settings); this.input.racing = () => this.state === 'run' || this.state === 'countdown';
this.quality = new Quality(this.settings.quality, this.input.touch); this.pace = new Pace();
this.sound = new Sound(); this.sound.inDuel = () => !!(this.duel && this.duel.active);
if (this.settings.engineSoundV !== 3) { this.settings.engineSound = 'newplus'; this.settings.engineSoundV = 3; this.saveSettings(); }
this.sound.setEngineSound(this.settings.engineSound);
this.sound.setPlus(TUNING.sound); this.sound.setRegion(this.course.region); this.sound.setTier(this.quality.tier);
installFog(this.course.sun);
const canvas = document.getElementById('view');
installNanView();
this.renderer = new THREE.WebGLRenderer({ canvas, antialias: DIAG.aa, powerPreference: 'high-performance', alpha: false, stencil: false });
waitSafely(this.renderer);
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
this.carMesh = new CarMesh(G.looks(this.progress), bodyOf(this.progress.car));
this.scene.add(this.carMesh.group);
this.carMesh.group.userData.mirror = 2;
this.car = new Car(this.track, G.deriveTune(this.progress));
this.drivers = [{ car: this.car, mesh: this.carMesh, source: 'player' }];
this.score = new DriftScore(this.track);
this.surface = new Surface(this.track);
this.smoke = new Smoke(this.quality.particles); this.skids = new Skids(this.quality.skids, 20000); this.applySkids(); this.sparks = new Sparks(); this.lines = new SpeedLines();
const N = NEARJS && await NEARJS; if (N) { this.near = await N.make(this); if (this.near.smoke) this.smoke = this.near.smoke; if (this.near.sparks) this.sparks = this.near.sparks; }
this.scene.add(this.smoke.mesh, this.skids.mesh, this.sparks.mesh, this.lines.mesh);
this.smoke.setTint(G.looks(this.progress).smoke);
this.room = new GarageRoom(this.quality.tier); this.scene.add(this.room.root);
for (const t of this.room.textures) this.renderer.initTexture(t);
this.stage = { x: ROOM_AT.x, y: ROOM_AT.y + DISC.h, z: ROOM_AT.z, psi: STAGE_PSI, track: FLAT, trackI: 0, ay: 0, ax: 0, delta: 0, wheelRot: 0, brake: 0, handbrake: 0, throttle: 0, rpm: 0, T: null, nosOn: false };
this.cam = new ChaseCam(this.camera); if (sweep('camview')) this.cam.setView(this.settings.cam, true);
this.post = new Post(this.renderer);
this.reflect = new Reflections(this.renderer);
this.hud = new Hud();
if (MENUS2) await MENUS2;
this.ui = new UI(this);
this.ach = new Achievements(this);
this.tipScreen = new TipScreen(this, this.ui.tips);
this.rehearsal = new Rehearsal(this);
this.debug = new Debug(this);
this.fpsEl = document.getElementById('fps'); this.fpsEl.hidden = !this.settings.fps;
this.frames = []; this.fpsT = 0;
this.quality.onScale = () => { this.resize(); this.linkSpare(); };
this.quality.onTier = () => { this.resize(); this.applyReflect(); this.applySkids(); this.sound.setTier(this.quality.tier); this.room.setTier(this.quality.tier); };
this.world.setPixelRatio(this.renderer.getPixelRatio());
this.rnd = mulberry(42);
this.light = [1, 1, 1];
this.time = 0; this.state = 'boot'; this.run = { time: 0, progress: 0, lapS: 0 };
if (this.input.touch) this.input.mountTouch(document.getElementById('touch'));
this.input.onPause = () => this.pause();
if (sweep('unstick')) import('./unstick.js?v=1.5.2-t1').then((M) => { this.unstick = new M.Unstick(this); }).catch(() => { });
if (sweep('finish') || sweep('verdict')) import('./finish.js?v=1.5.2-t1').then((M) => { this.fin = new M.Finish(this); }).catch(() => { });
if (sweep('starline')) import('./starline.js?v=1.5.2-t1').then((M) => { this.hud.attach(this.starline = new M.StarLine(this)); }).catch(() => { });
if (sweep('count') || sweep('wrongway')) import('./racewords.js?v=1.5.2-t1').then((M) => { this.words = new M.RaceWords(this); }).catch(() => { });
this.bindGlobal();
this.resize();
this.car.reset(-8, 0); this.carMesh.update(this.car, [1, 1, 1], 0.016); this.cam.snap(this.car);
this.applyReflect(); if (this.near) this.near.meet();
this.link().catch(() => null);
const warm = this.warmReflect();
progressBar(1);
this.toTitle();
this.bootEl = document.getElementById('boot'); this.bootEl.classList.add('title');
this.last = performance.now();
if (TEST) await this.testHooks();
if (TEST) await warm;
if (!this.capture) requestAnimationFrame((t) => this.loop(t));
this.ready = true; if (this.gone) this.busy('Restoring the picture', async () => {}).catch((e) => console.error(e));
}
async buildCourse(course, step) {
const track = this.chosenTrack && this.chosenTrack.course === course ? this.chosenTrack : new Track(course);
if (step) await step(0.03, 'the road');
const world = await buildWorld(track, course, this.quality.tier, step, this.worldDetail());
this.course = course; this.track = track; this.world = world;
this.sound.setRegion(course.region);
this.scene.fog.color.copy(world.fog.color); this.scene.fog.density = world.fog.density;
this.scene.add(world.root);
}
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
refog(this.scene, this.world.root, this.room.root);
this.parkAtStart(); this.cam.snap(this.car); this.titleS = 30;
if (this.state === 'title') this.titleCam(0);
if (this.paletteWorld !== this.world) this.applyPalette();
if (this.near) this.near.meet();
}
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
refog(this.scene, this.world.root, this.room.root);
this.applyPalette(); this.applyReflect(); if (this.near) this.near.meet();
});
}
choose(id) {
const c = courseById(id);
this.chosen = c === this.course ? null : c;
if (this.chosen && (!this.chosenTrack || this.chosenTrack.course !== c)) this.chosenTrack = new Track(c);
}
get cardCourse() { return this.chosen || this.course; }
cardTrack() { return this.chosen ? this.chosenTrack : this.track; }
async launch(kind) {
if (this.loading) return false;
const course = this.cardCourse, T = this.tipScreen, R = this.rehearsal, build = course !== this.course, D = kind === 'duel' && course.duel ? DUELS[course.id] : null;
let how = 'go';
this.loading = true; const was = this.world;
const tune = D ? this.sound.prepareMusic('duel', this.duelMusic(1, course)) : null;
try {
await T.show(D ? 'Getting ' + D.who + ' to the line' : build ? 'Building ' + course.name : course.name, course.card === 'boss-cloudbreak-crown' ? stamped('art/boss/boss-cloudbreak-crown-' + (innerWidth * (devicePixelRatio || 1) > 1400 ? 1920 : 1280) + '.webp') : null, !!D);
if (this.picking) { this.picks++; const v = this.picking; this.picking = null; this.quality.set(v); }
this.quality.settle(this.pace.room(this.settings.rate)); const said = [R.hud()];
if (build) await this.swapCourse(course, (f) => T.step(0.04 + f * 0.76));
this.chosen = null;
if (kind === 'duel' && this.ui.duel.needsPrep()) { this.ui.duel.prepare(); await T.step(0.82); }
if (D) said.push(this.ui.duel.readyFace(), R.hud(true));
this.setRoom(false); this.stageCar(this.progress.car); this.parkAtStart(); this.cam.snap(this.car); if (!D) this.ui.ghost.begin();
await T.step(0.84);
let warm, n = -1, late = false;
const draw = () => this.picture(async () => {
if (n !== this.lost) {
const at = n = this.lost;
await Promise.all([this.link(), this.quality.bloom && within(this.post.more())]); if (at !== this.lost) return;
warm = this.warmReflect();
await T.step(0.88); if (at !== this.lost) return;
R.draw(); await R.settled(); if (at !== this.lost) return;
await T.step(0.96); if (at !== this.lost) return;
this.warmFrame(); await within(Promise.all(said));
await T.step(1);
}
if (late) { await warm; if (this.needBake()) this.bakeReflections(); R.reflect(); if (await this.linkSpare(true)) this.warmFrame(); }
});
await draw(); late = true;
const waiting = T.wait();
await draw();
how = await waiting;
if (tune && how !== 'back') await Promise.race([tune, new Promise((r) => setTimeout(r, 1500))]);
await draw();
} catch (e) {
console.error(e); how = noLine(e) ? 'No signal. Give it another go.' : 'That one stalled. Give it another go.';
if (this.world === was) { setLook(was.look); setDetail(was.detail !== 'classic'); }
} finally {
R.stop(); this.loading = false; this.last = performance.now(); this.quality.wait = Math.max(this.quality.wait, 1);
T.hide();
}
if (how === 'back') { this.ui.slips.armed = null; if (S.pendingOf(this.progress)) this.toTitle(); else this.ui.course(); return false; }
if (how !== 'go') { this.ui.slips.armed = null; if (kind === 'duel' && S.pendingOf(this.progress)) this.toTitle(); else this.ui.course(); this.ui.toast(how, 3500, 'map'); return false; }
if (kind === 'duel') { if (!this.ui.duel.start()) { this.ui.course(); return false; } } else this.startRun();
if (kind !== 'duel' && this.progress.lastCourse !== course.id) { this.progress.lastCourse = course.id; G.saveProgress(this.progress); }
return true;
}
async busy(label, work) {
if (this.loading) return false;
this.loading = true;
try {
await this.loader.show(label);
await work((f) => this.loader.step(f));
await this.loader.step(0.84);
await this.picture(async () => {
const at = this.lost;
await Promise.all([this.link(), this.warmReflect(), this.quality.bloom && within(this.post.more())]); if (at !== this.lost) return;
await this.loader.step(0.9); if (at !== this.lost) return;
if (!this.inRoom) { this.rehearsal.draw(); await this.rehearsal.settled(); if (at !== this.lost) return; }
this.warmFrame(); if (!this.inRoom) this.rehearsal.reflect();
});
await this.loader.step(1);
} finally {
this.loading = false; this.loader.hide(); this.last = performance.now(); this.quality.wait = Math.max(this.quality.wait, 1);
}
return true;
}
async openRoom(place, show) {
const Q = this.quality, key = [place, Q.name, this.lost].join(), into = () => { this.enterGarage(place); show(); }, H = document.documentElement.classList;
if (this.loading || (this.rooms ||= new Set()).has(key)) { into(); return; }
this.loading = true;
try {
await this.loader.show(place === 'shop' ? 'Opening the car shop' : 'Opening the garage');
into(); H.add('roomload'); await this.loader.step(0.2);
await within(this.gfxP); await this.loader.step(0.35);
await this.picture(async () => {
const at = this.lost;
await Promise.all([this.link(), this.quality.bloom && within(this.post.more())]); if (at !== this.lost) return;
await this.loader.step(0.6); if (at !== this.lost) return;
this.rehearsal.room(); await this.rehearsal.settled();
});
this.loader.set(0.8); this.loading = false; this.last = performance.now(); Q.hold(3);
const t0 = performance.now(); let was = t0;
for (let n = 0, even = 0; (n < 14 || even < 8) && performance.now() - t0 < 2500 && !document.hidden; n++) { await new Promise((r) => { const t = setTimeout(r, 400); requestAnimationFrame(() => { clearTimeout(t); r(); }); }); const t = performance.now(); even = t - was < 30 ? even + 1 : 0; was = t; this.loader.set(0.8 + n / 70); }
this.rooms.add(key);
} finally {
this.loading = false; H.remove('roomload'); this.loader.hide(); this.last = performance.now(); Q.wait = Math.max(Q.wait, 1);
}
}
warmFrame() { if (this.needBake()) this.bakeReflections(); this.world.update(this.time); if (this.post.pic) this.post.pic.feed(this, 0); this.post.render(this.scene, this.camera, this.quality.bloom, 0); }
link(high = this.quality.bloom) {
const r = this.renderer, was = r.getRenderTarget(), air = high && this.near && this.near.airScene; if (high) r.setRenderTarget(this.anyRT ||= new THREE.WebGLRenderTarget(1, 1));
try { return Promise.all([r.compileAsync(this.scene, this.camera), air && r.compileAsync(air, this.camera)]); } finally { r.setRenderTarget(was); }
}
async linkSpare(behind = false) {
const Q = this.quality, r = this.renderer, w = this.world; if (Q.choice !== 'auto' || Q.tier !== 2 || Q.scale > Q.floor() + 1e-3 || this.loading !== behind || this.spareOf === w) return; this.spareOf = w;
if (behind) { this.link(false).catch(() => null); return true; }
const L = []; this.scene.traverse((o) => { if (o.material) L.push(o); });
while (L.length && Q.tier === 2 && this.world === w && !this.loading && !this.gone) {
const was = r.getRenderTarget(), t = performance.now(); r.setRenderTarget(null); try { do r.compile(L.pop(), this.camera, this.scene); while (L.length && performance.now() - t < 2); } finally { r.setRenderTarget(was); }
await new Promise((f) => requestAnimationFrame(f));
}
}
async openProvingGrounds(opts = {}) {
if (!this.ready || this.loading || this.pg || !activeSlot()) return false;
if (G.needsPick(this.progress)) { this.ui.openPick('courses'); return false; }
let pg = null;
try {
await this.busy('Opening the proving grounds', async (step) => { const M = await import('./proving/proving.js?v=1.5.2-t1'); pg = await M.enter(this, step); });
} catch (e) { console.error(e); this.ui.toast(noLine(e) ? 'No signal. Tap it again.' : 'That one stalled. Tap it again.'); return false; }
if (pg) pg.start(opts);
return !!pg;
}
reflectMode() {
const s = this.settings.reflect;
if (s === 'off' || s === 'course' || s === 'live') return s;
return this.quality.tier >= 1 && !this.reflect.fallback ? 'live' : 'course';
}
applyReflect() {
const R = this.reflect, mode = this.reflectMode(), high = this.quality.tier >= 2, live = mode === 'live';
if (this.inRoom) {
R.mode = mode; R.facesPerFrame = 0;
if (mode !== 'off' && !this.roomBaked) this.bakeRoom();
setWorldLight(sunDir(), PAL, this.world.look); PAINT.sunOn.value = 0;
const env = R.room ? R.room.texture : R.course.texture;
this.carMesh.setReflect(mode, env, ROOM_SIZE, high, false);
for (const m of this.pickMeshes || []) m.setReflect(mode, env, ROOM_SIZE, high, false);
return;
}
const wet = ((this.world.look.road && this.world.look.road.sheen) || 0) > 0.1;
R.mode = mode; R.facesPerFrame = live ? (high ? 2 : 1) : 0;
if (live) R.primed = false;
setWorldLight(sunDir(), PAL, this.world.look);
this.carMesh.setReflect(mode, live ? R.live.texture : R.course.texture, live ? LIVE_SIZE : COURSE_SIZE, high, wet);
const rival = this.ui && this.ui.duel && this.ui.duel.mesh;
if (rival) rival.setReflect(mode, R.course.texture, COURSE_SIZE, high, wet);
for (const m of this.pickMeshes || []) m.setReflect(mode, R.course.texture, COURSE_SIZE, high, wet);
}
reflectOpts(bake) {
const hide = [this.carMesh.group, this.smoke.mesh, this.sparks.mesh, this.skids.mesh, this.lines.mesh, this.ui.ghost && this.ui.ghost.mesh, this.near && this.near.root, ...(this.world.noReflect || [])];
const rival = this.ui.duel && this.ui.duel.mesh;
if (rival) { if (bake) hide.push(rival.group); else hide.push(...rival.fxParts()); }
for (const m of this.pickMeshes || []) hide.push(m.group);
if (this.room) hide.push(this.room.root);
return { world: this.world, hide, fov: TUNING.camera.fov, viewH: view.h };
}
bakeRoom() {
const hide = [this.carMesh.group, ...(this.pickMeshes || []).map((m) => m.group), ...this.room.discs];
this.room.forBake(true); this.reflect.bakeRoom(this.scene, this.room.at(0, 1.1, 0), hide); this.room.forBake(false);
this.roomBaked = true;
}
roomSigns() {
if (this.room.where === 'shop') { this.room.setSigns(SHOP_SIGN, 'shop'); return; }
const name = this.progress.name || null;
if (name !== this.signName || !this.signLines) { this.signName = name; this.signLines = signLines(name); }
this.room.setSigns(this.signLines, this.state === 'garage' ? carById(this.carMesh.bodyId).type : null);
}
roomCars() { return this.state === 'pick' ? this.pickMeshes || [] : this.state === 'garage' ? [this.carMesh] : []; }
roomLight() { const l = this.room.light; this.light[0] = l[0]; this.light[1] = l[1]; this.light[2] = l[2]; }
setRoom(on) { if (!on && this.gfx) this.gfx.leave();
on = !!on;
if (on === !!this.inRoom) return;
this.inRoom = on;
this.room.root.visible = on; this.world.root.visible = !on;
for (const d of this.room.discs) d.visible = false;
if (on) this.roomLight();
this.applyReflect();
}
warmReflect() { if (this.reflect.mode === 'off') { this.reflectReady = true; return Promise.resolve(); } this.reflectReady = false; const p = this.reflect.warm(this.scene, this.reflectOpts(false)); p.then(() => { this.reflectReady = true; }); return p; }
needBake() { return !this.gone && this.reflectReady && this.reflect.bakedFor !== this.world && this.reflect.mode !== 'off' && !this.inRoom; }
bakeReflections() {
const T = this.track, tunnel = (s) => { for (let d = -12; d <= 12; d += 4) if (T.kind[Math.floor(T.wrapS(s + d) / T.step) % T.n] === 2) return true; return false; };
const s = [-40, -55, -28, -70, -90, -20].find((x) => !tunnel(x)) ?? -40, p = T.point(s, 0);
this.reflect.bake(this.scene, new THREE.Vector3(p[0], p[1] + 1.6, p[2]), this.reflectOpts(true));
this.applyReflect();
}
reflectInfo() { const R = this.reflect; return `${R.mode}${R.facesPerFrame ? ` (${R.facesPerFrame} face${R.facesPerFrame > 1 ? 's' : ''} a frame, ${R.ema.toFixed(2)} ms)` : ''}${R.fallback ? ', Live gave way: ' + R.fallback : ''}`; }
watchContext(canvas) {
this.lost = 0; this.gone = null; let here, t, said = null; const BACK = 'Restoring the picture', word = () => this.loader && this.loader.what;
const late = () => { t = setTimeout(() => (document.hidden ? late() : this.loader && this.loader.stuck('NO PICTURE', 'Your browser dropped the picture and hasn\'t handed it back.')), 8000); };
canvas.addEventListener('webglcontextlost', () => {
this.lost++; if (this.sound) this.sound.note('picture lost');
if (this.gone) return;
this.gone = new Promise((r) => { here = r; }); if (this.cut) this.cut();
late(); this.pause();
if (this.loading && word()) { said = word().textContent; word().textContent = BACK; }
else if (this.ready) this.busy(BACK, async () => {}).catch((e) => console.error(e));
});
canvas.addEventListener('webglcontextrestored', () => {
clearTimeout(t); if (this.loader) this.loader.stuck(null);
if (said !== null && word().textContent === BACK) word().textContent = said; said = null;
if (this.sound) this.sound.suspect('the picture was lost');
if (this.reflect) { this.reflect.bakedFor = null; this.reflect.primed = false; }
this.roomBaked = false; if (this.inRoom) this.applyReflect();
this.gone = null; here();
});
}
async picture(work) {
const gl = this.renderer.getContext();
for (;;) {
while (this.gone || gl.isContextLost()) await (this.gone || new Promise((r) => setTimeout(r, 30)));
const n = this.lost; let bad = null;
await Promise.race([work().catch((e) => { bad = e; }), new Promise((r) => { this.cut = r; })]);
if (n !== this.lost || gl.isContextLost()) continue;
if (bad) throw bad; return;
}
}
healthInfo() {
const S = this.sound, h = S.health, st = S.ctx ? S.ctx.state : 'none';
return `sound ${st}${h && h.db != null ? ' ' + h.db.toFixed(0) + ' dB' : ''}${S.deaf ? ', DEAF: ' + S.deaf : ''}${S.rebuilds ? ', rebuilt ' + S.rebuilds : ''}  picture lost ${this.lost || 0}  stalls ${this.stalls || 0}${this.stalls ? ' (longest ' + (this.longestStall / 1000).toFixed(1) + ' s)' : ''}${DIAG.nan ? '  NaN VIEW' : ''}${DIAG.aa ? '' : '  MSAA OFF'}`;
}
bindGlobal() {
addEventListener('resize', () => this.resize());
addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
onFit(() => this.resize());
const unlock = () => { if (sweep('tiltkeeps')) this.input.wakeTilt(); this.sound.unlock(); if (!this.soundSet) { this.soundSet = true; this.sound.setMuted(!this.settings.sound); this.sound.setVolumes(this.settings.vol); } };
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, unlock, { passive: true });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.pbody, .glist, .gcars, .debug')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
addEventListener('storage', (e) => {
if (activeSlot() && e.key === PREFIX + G.slotKeyOf() && e.newValue === null && !this.loading && !(this.fin && this.fin.on) && !/^(run|countdown|paused)$/.test(this.state)) { if (this.ui.duel && this.ui.duel.active) this.ui.duel.cancel(); this.toStart(); return; }
if (!activeSlot() || e.key !== PREFIX + G.slotKeyOf() || !e.newValue || this.state === 'run' || this.state === 'countdown' || this.state === 'paused' || this.loading) { if (activeSlot() && e.key === PREFIX + G.slotKeyOf()) this.stale = true; return; }
this.progress = G.loadProgress(); this.refreshCar();
const U = this.ui, at = U.name; if (/^(garage|shop|tuning|worlds|courses)$/.test(at) && !G.needsPick(this.progress) && !U.slips.up() && !U.moments.up()) { U.preview = U.wear = U.sellAsk = U.newCar = null; U[at](); } else this.toTitle();
});
if (sweep('padkeys')) { let p = null; this.navLoad = () => (p ||= import('./menunav.js?v=1.5.2-t1').then((m) => { this.nav = new m.MenuNav(this); }, () => { p = null; })); if (this.input.touch) addEventListener('keydown', this.navLoad); else setTimeout(this.navLoad, 0); }
document.getElementById('pause-btn').addEventListener('click', () => { if (this.state === 'run' || this.state === 'countdown') this.pause(); });
}
resize() {
this.wiped = true;
const w = view.w, h = view.h;
this.renderer.setPixelRatio(this.quality.pixelRatio());
this.renderer.setSize(w, h, false);
this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
if (this.post.rt) this.post.setSize();
this.renderer.getDrawingBufferSize(WET_VP.value);
{ const gl = this.renderer.getContext(); this.bufW = gl.drawingBufferWidth; this.bufH = gl.drawingBufferHeight; this.aaSamples = gl.getParameter(gl.SAMPLES); }
this.world.setPixelRatio(this.renderer.getPixelRatio()); this.sparks.uScale.value = this.renderer.getPixelRatio();
const portrait = this.input.touch && h > w;
document.getElementById('rotate').hidden = !portrait; if (sweep('upright')) M2.upright(portrait);
this.portrait = portrait; if (portrait) this.pause();
}
async pickQuality(v) {
const Q = this.quality, high = v === 'auto' ? !Q.touch : v === 'high' || v === 'ultra', n = (this.picks = (this.picks || 0) + 1); this.picking = v;
if (high !== (Q.tier === 2) && this.world && !this.loading && !this.gone) { await within(this.link(high).catch(() => null), 4000); if (n !== this.picks) return; }
this.picking = null; Q.set(v);
const how = this.reflectMode(); for (const b of this.ui.el.querySelectorAll('[data-key="reflect"]')) b.classList.toggle('on', b.dataset.val === how);
}
saveSettings() { try { STORE.setItem(SKEY, JSON.stringify(this.settings)); } catch (e) { } }
setSetting(k, v) {
this.settings[k] = v; this.saveSettings();
if (k === 'quality') this.pickQuality(v);
if (k === 'fps') this.fpsEl.hidden = !v;
if (k === 'sound') this.sound.setMuted(!v);
if (k === 'engineSound') this.sound.setEngineSound(v);
if (k === 'palette') this.applyPalette();
if (k === 'reflect') this.applyReflect();
if (k === 'cam') this.cam.setView(v, this.state !== 'run' && this.state !== 'countdown');
if (k === 'world') this.rebuildWorld();
if (k === 'steer' && v === 'tilt') this.input.startTilt(true).then((ok) => { if (!ok) { this.settings.steer = 'stick'; this.saveSettings(); this.input.applyLayout(); if (this.ui.name === 'settings') this.ui.settings(this.ui.from); } });
AX.set(this, k); this.input.applyLayout();
}
setVolume(ch, v) { this.settings.vol = Object.assign({}, this.settings.vol, { [ch]: v }); this.saveSettings(); this.sound.setVolume(ch, v); }
applyPalette() {
const safe = this.settings.palette === 'safe';
if (this.world && this.world.setZoneColors) this.world.setZoneColors(new THREE.Color(safe ? '#3d8bff' : '#36f2ff'), new THREE.Color(safe ? '#ffb000' : '#ff3fa4'));
document.documentElement.classList.toggle('cb-safe', safe); this.paletteWorld = this.world; if (sweep('safecolour')) { this.hud.condKey = ''; if (this.run.hits) this.hud.condition(G.carState(this.progress).damage, G.condition(this.progress)); }
}
resetProgress() { this.progress = G.resetProgress(); this.refreshCar(); this.ach.load(); }
afterGarageChange() { G.saveProgress(this.progress); this.refreshCar(); }
useSlot(n, fresh = false) {
if (fresh) G.deleteSlot(n);
setActive(n);
this.progress = n ? G.loadProgress(n) : G.newProgress();
if (this.ui) { this.ui.tips.load(); this.ui.ghost.reset(); this.ui.region = null; this.ui.listPlace = null; }
if (G.courseLock(this.progress, this.cardCourse)) this.choose(COURSES[0].id);
if (n) { this.refreshCar(); emit('slot', { p: this.progress, n, fresh }); }
}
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
fresh() { if (!this.stale) return; this.stale = false; this.progress = G.loadProgress(); }
stageCar(id, tryOn = null) {
const lk = G.looksOf(this.progress, id, tryOn), own = G.ownsCar(this.progress, id), body = bodyOf(id);
if (this.carMesh.bodyId !== body) this.carMesh.build(body, lk); else this.carMesh.setLook(lk);
this.carMesh.setDamage(own ? G.carState(this.progress, id).damage : {});
this.carMesh.group.visible = true; if (lk.smoke) this.smoke.setTint(lk.smoke);
}
enterPick() {
this.state = 'pick'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.pickT = 0;
if (!this.pickMeshes) this.pickMeshes = STARTERS.map((c) => { const m = new CarMesh(G.looksOf(this.progress, c.id), c.id); m.pool.visible = false; this.scene.add(m.group); return m; });
for (const m of this.pickMeshes) m.group.visible = true;
this.carMesh.group.visible = false;
this.room.setPlace('garage'); this.setRoom(true);
this.applyReflect();
}
leavePick() { if (sweep('clearpick')) for (let i = 0; i < 3; i++) this.room.ringLit(i, false); if (this.pickMeshes) for (const m of this.pickMeshes) m.group.visible = false; this.carMesh.group.visible = true; if (this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset(); if (this.state === 'pick') this.state = 'title'; }
leaveGarage() { if (this.state === 'garage') { this.state = 'title'; this.titleS = 30; } }
pickCam(dt) {
this.pickT += dt;
const c = PICK_AT, cam = this.camera, W = view.w, H = view.h;
let fov = 34, tv = Math.tan(fov * Math.PI / 360), th = tv * W / H;
const all = document.querySelector('.pick .pcols'), up = (e) => { let x = 0, y = 0; for (; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; }, o0 = all && up(all), r0 = all && all.getBoundingClientRect();
const cols = !all ? [] : [...all.querySelectorAll('.pstage')].map((e) => { const [x, y] = up(e), left = r0.left + x - o0[0]; return { left, top: r0.top + y - o0[1], width: e.offsetWidth, height: e.offsetHeight, right: left + e.offsetWidth }; });
if (cols.length !== 3) return;
const colW = cols[0].width, stH = cols[0].height;
let D = Math.max(5.2 * W / (2 * colW * th), 2.4 * H / (2 * stH * tv), 9);
if (D > PICK_DMAX) { tv *= D / PICK_DMAX; th *= D / PICK_DMAX; D = PICK_DMAX; fov = Math.atan(tv) * 360 / Math.PI; }
const fx = Math.sin(c.psi), fz = Math.cos(c.psi), lx = Math.cos(c.psi), lz = -Math.sin(c.psi), pitch = 0.12;
cam.position.set(c.x + fx * D, c.y + 0.6 + D * Math.tan(pitch), c.z + fz * D);
cam.lookAt(c.x, c.y + 0.6, c.z);
if (cam.fov !== fov) cam.fov = fov;
const yt = cols[0].top + cols[0].height * 0.58 - view.y, dy = Math.round(H / 2 - yt);
if (!cam.view || cam.view.offsetY !== dy || cam.view.offsetX !== 0 || cam.view.fullWidth !== W || cam.view.fullHeight !== H) cam.setViewOffset(W, H, 0, dy, W, H);
cam.updateProjectionMatrix();
const turn = 0.62 + this.pickT * 0.5, lit = sweep('clearpick') && document.querySelectorAll('.pick .pcol');
this.pickMeshes.forEach((m, i) => {
const r = cols[i], nx = ((r.left + r.right) / 2 - view.x - W / 2) / (W / 2), off = nx * D * th;
const car = this.pickCars ? this.pickCars[i] : null, o = car || { ay: 0, ax: 0, delta: 0, wheelRot: 0, brake: 0, handbrake: 0, throttle: 0, rpm: 0, T: { car: { redline: 7000 } }, nosOn: false };
Object.assign(o, { x: c.x + lx * off, y: c.y, z: c.z + lz * off, psi: c.psi + turn, track: c.track, trackI: c.trackI });
(this.pickCars ||= [])[i] = o;
m.update(o, this.light, dt);
this.room.place(i, o.x - ROOM_AT.x, o.z - ROOM_AT.z, o.psi);
if (lit) { const e = lit[i]; this.room.ringLit(i, !!e && e.matches(this.input.touch ? '.pressed' : '.pressed, :hover, :focus-visible')); }
});
}
parkAtStart() {
this.car.reset(-9, 0); this.skids.clear(this.course.region); if (this.near) this.near.wipe(); this.score.reset(); if (this.world.gate) this.world.gate.lights(-1);
this.carMesh.setDamage(G.carState(this.progress).damage);
}
toTitle() {
if (!activeSlot()) { this.toStart(); return; }
this.fresh(); if (!this.duel && S.interrupted(this.progress)) G.saveProgress(this.progress);
this.leavePick(); this.setRoom(false); this.stageCar(this.progress.car);
this.state = 'title'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.titleS = 30; this.ui.title(); this.sound.music('menu');
this.sound.setPaused(false);
this.backdrop(true);
}
backdrop(on, bare = false) { if (this.bootEl) { this.bootEl.classList.toggle('away', !on); this.bootEl.classList.toggle('bare', on && bare); } }
enterGarage(place = 'garage') { this.state = 'garage'; this.hud.show(false); this.showTouch(false); this.parkAtStart(); this.orbit = 0.6; this.garageDy = null; this.stage.psi = STAGE_PSI; this.room.setPlace(place); this.setRoom(true); if (!this.gfxP && (sweep('buyfx') || sweep('partcam') || sweep('carswap'))) this.gfxP = import('./garagefx.js?v=1.5.2-t1').then((M) => { this.gfx = M.make(this); }).catch(() => { this.gfxP = null; }); }
showTouch(on) { if (on) this.input.shownAt = performance.now(); const t = document.getElementById('touch'); if (this.input.touch) t.hidden = !on; this.hud.root.classList.toggle('pads', !!this.input.touch && on); }
startRun() {
this.ui.clear(); this.leavePick(); this.setRoom(false); this.stageCar(this.progress.car);
this.parkAtStart();
this.straights(true);
this.retune();
this.state = 'countdown'; this.count = 3.2; this.lastCount = 4; this.quality.hold(2);
this.run = { time: 0, progress: 0, lapS: this.car.s, hits: [], wrong: 0, started: performance.now(), odd: { brushes: 0, tailM: 0, wrongM: 0, parkS: 0, still: 0 } };
this.ach.runStarts();
this.car.nosCharge = 1;
if (sweep('cleanstart')) { this.framedT = this.snapT = this.flashT = 0; this.grazeT = -9; this.cam.kick = 0; }
this.cam.snap(this.car);
this.hud.show(true); this.showTouch(true); this.input.showNos(this.car.T.car.nos);
this.hud.condition(G.carState(this.progress).damage, G.condition(this.progress));
if (this.settings.steer === 'tilt') this.input.centreTilt();
this.sound.setEngine(G.soundHints(this.progress), this.car.T.car.redline, this.car.T.car.gears);
this.sound.setView('chase');
if (this.sound.inDuel()) this.sound.music('duel', this.duelMusic(this.duel.legNo));
else this.sound.music(this.course.music || 'race');
this.sound.setPaused(false); this.sound.wake('race');
this.acc = 0;
}
duelMusic(leg, course = this.course) { const d = DUELS[course.id] || {}; return { foe: d.foe || d.who, course: course.id, leg, sudden: leg > 2 }; }
straights(on) { this.score.straights = !!on; if (this.world.cams) { this.world.cams.show(on && TUNING.scoring.cams > 0); this.world.cams.setBests(G.camBests(this.progress, this.course)); } }
pause() { if (this.state !== 'run' && this.state !== 'countdown') return; if (this.camNew && !this.stale) { this.camNew = false; G.saveProgress(this.progress); } this.pausedFrom = this.state; this.state = 'paused'; this.showTouch(false); this.ui.pause(); this.sound.setPaused(true); }
resume() { this.ui.clear(); this.state = this.pausedFrom || 'run'; this.showTouch(true); this.last = performance.now(); this.sound.setPaused(false); }
finish() {
if (this.duel && this.duel.lapDone()) return;
this.score.bank('finish'); this.fresh();
const total = this.score.total, r = DriftScore.rate(total, this.course), p = this.progress, cr0 = p.credits, chain0 = p.tally ? p.tally.bestChain || 0 : 0;
this.camNew = false;
const open0 = G.openIds(p), L0 = G.levelOf(p), S0 = G.starsOf(p), xp0 = p.xp || 0, first = !(p.firsts[this.course.id] && p.firsts[this.course.id].clear);
const xp = G.runXp(p, { stars: r.stars, top: r.top }, this.course);
const pay = G.payout(p, { score: total, stars: r.stars, top: r.top, cam: this.score.stats.camPts }, this.course);
pay.apply(); xp.apply(); p.credits += pay.total; p.earned += pay.total; p.runs++;
const drove = carById(p.car);
countRun(p, { course: this.course, stars: r.stars, top: r.top, score: total, stats: this.score.stats, seconds: this.run.time, metres: this.run.progress * this.track.length, topKmh: (this.run.top || 0) * 3.6, car: drove, odd: this.run.odd, cond: G.condition(p), stock: isStock(p), tuned: isTuned(p) });
const best = p.best[this.course.id];
const newBest = !best || total > best.score;
p.best[this.course.id] = { score: newBest ? total : best.score, stars: Math.max(r.stars, (best && best.stars) || 0), top: r.top || !!(best && best.top) };
const L1 = G.levelOf(p); if (L1 > L0) tally(p, 'levelUps', L1 - L0);
G.saveProgress(p);
const X = { from: xp0, total: xp.total, base: xp.base, steps: xp.steps, L0, L1, opened: G.openedBetween(p, L0, S0, L1, G.starsOf(p), open0) };
emit('run', { p, course: this.course, region: this.course.region, score: total, stars: r.stars, top: r.top, first, newBest, stats: this.score.stats, car: drove.id, clean: !this.score.stats.walls, seconds: this.run.time });
if (L1 > L0) emit('level', { p, from: L0, to: L1 }); if (X.opened.length) emit('opened', { p, list: X.opened });
const t = this.run.time;
this.state = 'results'; this.hud.show(false); this.showTouch(false);
this.lastResult = { score: total, stars: r.stars, top: r.top, newBest, first, boss: this.course.card === 'boss-cloudbreak-crown', pay, xp: X, stats: this.score.stats, hits: this.run.hits, time: Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'), cr0, chain: chain0 > 0 && this.score.stats.bestChain >= chain0, cam: this.run.camBest };
if (this.fin && sweep('finish')) { this.lastResult.seen = true; this.lastResult.kept = this.ui.ghost.end(this.lastResult); this.fin.start({ word: 'FINISH', num: Math.round(total).toLocaleString('en-US'), best: newBest }, () => this.ui.results(this.lastResult)); }
else this.ui.results(this.lastResult);
this.sound.music('results');
}
loop(now) {
requestAnimationFrame((t) => this.loop(t));
if (!this.pace.due(now, this.state === 'run' || this.state === 'countdown' || (this.fin && this.fin.on) ? this.settings.rate : 60) && !this.wiped) return;
const ms = now - this.last; this.last = now;
if (ms <= 0) return;
if (ms > 1500 && !this.loading && !document.hidden && this.ready) { this.stalls = (this.stalls || 0) + 1; this.longestStall = Math.max(this.longestStall || 0, ms); this.sound.stall(ms); }
this.frame(Math.min(ms, 100) / 1000, ms);
}
frame(dt, ms) {
this.car.back();
if (this.loading) { if (this.tipScreen.up) { this.input.read(dt); this.tipScreen.keys(this.input); } this.input.endFrame(); return; }
const c0 = performance.now();
this.time += dt;
const calm = this.input.touch && this.state !== 'run' && this.state !== 'countdown' && !this.capture && !(this.fin && this.fin.on);
QSTATE.race = !this.pg && (this.state === 'run' || this.state === 'countdown');
if (!calm && this.state !== 'paused') this.quality.sample(ms);
const inp = this.autopilot && this.state === 'run' ? this.autopilot.drive(this.car, dt) : this.input.read(dt);
if (this.fin) dt = this.fin.tick(dt);
if (this.state === 'run' || this.state === 'countdown') {
if (this.input.pressed('pause') || this.input.edge('PadPause')) this.pause();
if ((this.input.pressed('reset') || this.input.edge('PadReset')) && this.state === 'run') this.resetCar();
if (sweep('camview') && (this.input.pressed('view') || this.input.edge('PadView')) && this.state !== 'paused') this.nextView();
} else if (this.state === 'paused' && this.ui.name === 'pause' && (this.input.pressed('pause') || this.input.edge('PadPause', 'PadB'))) this.resume();
else if (this.input.edge('Escape', 'PadB')) { if (!(this.nav && this.input.edge('PadB') && this.nav.still())) this.ui.back(); }
if (this.nav) this.nav.frame(); else if (this.navLoad && this.input.pad) this.navLoad();
if (this.input.edge('Backquote')) this.setSetting('fps', !this.settings.fps);
this.input.endFrame();
if (this.portrait) this.pause();
if (this.state === 'countdown') this.countdown(dt, inp);
else if (this.state === 'run') this.simulate(dt, inp);
else if (this.state === 'results') this.simulate(dt, this.fin ? this.fin.drive() : { steer: 0, throttle: 0, brake: 0.25, handbrake: 0 }, true);
if (this.state === 'run' || this.state === 'results' || this.state === 'paused') this.car.ahead(this.acc || 0);
{ const room = this.state === 'garage' || this.state === 'pick'; if (room !== !!this.inRoom) this.setRoom(room); }
if (this.state === 'title' || (this.state === 'paused' && false)) this.titleCam(dt);
else if (this.state === 'garage') this.garageCam(dt);
else if (this.state === 'pick') this.pickCam(dt);
else if (this.state === 'results' && this.fin && this.fin.cam(dt)) { }
else if (this.state !== 'paused' && this.state !== 'look') this.cam.update(this.car, dt, this.time);
if (this.prize) this.prize.turn(dt);
if (sweep('pausecard') && (this.state === 'paused' || (this.state === 'run' && this.pan))) this.pauseCam(dt);
else if (this.state !== 'garage' && this.state !== 'pick' && !(this.state === 'results' && this.fin && this.fin.rig) && this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset();
if (this.pan && this.state !== 'paused' && this.state !== 'run') this.pan = this.panTo = 0;
if (this.inRoom) { this.roomLight(); this.stage.T = this.car.T; this.roomSigns(); }
else this.world.lightAt(this.car.trackI, this.light);
if (this.snapT > 0) { this.snapT = Math.max(0, this.snapT - dt * 4.5); if (!this.inRoom) for (let k = 0; k < 3; k++) this.light[k] += 1.6 * this.snapT * this.snapT; }
this.carMesh.glow.scale.set(this.inRoom ? 1.7 : 1, this.inRoom ? 1.3 : 1, 1);
if (this.gfx) this.gfx.frame(dt);
this.carMesh.update(this.inRoom ? this.stage : this.car, this.light, dt);
if (this.prize) this.prize.light();
this.effects(dt);
const zs = this.world.zoneState; zs.fill(0);
const ahead = this.nextZone(); if (ahead) zs[ahead.id] = 1;
if (this.score.inZone && this.score.drifting && this.score.zoneNear) zs[this.score.zoneNear.id] = 2;
for (const id of this.score.closed) zs[id] = 3;
if (this.world.sweetAt) sweetLight(this.world.sweetAt, this.score, this.track, this.car, dt, this.state === 'run');
if (this.paletteWorld !== this.world) this.applyPalette();
this.world.focus(this.state === 'title' ? this.camera.position.y - 4.5 : this.car.y);
this.world.update(this.time);
this.sound.setPaused(this.state === 'paused');
this.sound.setEngineOn(this.state === 'countdown' || this.state === 'run' || this.state === 'paused' || !!(this.fin && this.fin.on));
{ const v = this.settings.vol || {}, on = this.settings.sound !== false && (v.master ?? 0.8) > 0.02, race = this.state === 'run' || this.state === 'countdown'; this.sound.expect = race ? on && (v.sfx ?? 0.8) > 0.02 : this.state === 'results' && on && (v.music ?? 0.8) > 0.02 ? 'music' : false; }
this.sound.setRPM(this.car.rpm); this.sound.setThrottle(this.state === 'run' || this.state === 'countdown' ? this.car.throttle : 0, this.car.boost);
this.sound.setSlip(Math.max(this.car.slipR, this.car.slipF)); this.sound.setSpeed(this.car.speed); this.sound.setSurface(this.surface.under(this.car)); this.car.surfGrip = this.surface.grip; this.sound.setSpace(this.surface.space(this.car)); this.sound.setDetail(this.car, this.surface); this.sound.tick();
if (this.state === 'run' || this.state === 'countdown') { this.run.cam = this.camAhead(); this.hud.update(this.car, this.score, this.run, this.car.T.car.nos, TUNING.scoring.linkWindow); this.hud.carAt(this.carBox()); }
if (this.unstick) this.unstick.tick(dt, inp);
if (this.words) this.words.tick(dt);
if (this.framedT > 0) { this.framedT -= dt; const b = this.carBox(); if (b) this.hud.frameCar(b); }
this.renderer.info.reset();
const covered = this.state === 'title' && this.bootEl && !this.bootEl.classList.contains('away') && (this.coverT = (this.coverT || 0) + dt) < 1e9 && Math.floor(this.time * 2) === Math.floor((this.time - dt) * 2);
let draw = !covered || this.wiped;
const still = this.state === 'paused' && this.pan === this.panTo && !this.capture;
if (draw && (calm || still) && !this.wiped) { this.calmT = (this.calmT || 0) + dt; if (this.calmT >= (calm && still ? 0.1 : 1 / 30) - 0.004) this.calmT = 0; else draw = false; }
if (draw) { this.wiped = false;
const R = this.reflect;
if (this.needBake()) this.bakeReflections();
const faces = R.bakedFor === this.world ? R.facesPerFrame : 0, ro = faces && this.reflectOpts(false), at = faces && (this._ra ||= new THREE.Vector3()).set(this.car.x, this.car.y + 1.1, this.car.z);
PAINT.coatK.value = TUNING.reflect.coat; PAINT.roughK.value = TUNING.reflect.rough;
if (this.prize) PAINT.coatK.value *= this.prize.coat;
let rms = -1; if (this.post.pic) this.post.pic.feed(this, dt);
const q = this.gpuQ && this.gpuQ.begin();
const mirror = this.inRoom && this.room.mirror.on && !this.noMirror ? this.roomCars() : null;
for (const o of this.room.mirror.overlays) o.visible = !!(mirror && mirror.length);
for (let i = this.gpuQ ? this.gpuQ.reps : 1; i > 0; i--) {
if (faces) rms = R.update(this.scene, at, ro, faces);
if (mirror && mirror.length) this.room.mirror.render(this.renderer, this.scene, this.camera, mirror, ROOM_AT.y + DISC.h);
this.post.render(this.scene, this.camera, this.quality.bloom, this.flashT > 0 && !(this.near && this.near.on.impact) ? this.flashT : 0);
}
if (q) this.gpuQ.end(q);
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
if (n !== this.lastCount && n > 0 && n <= 3) { if (this.words && this.words.el) this.words.say(n); else this.hud.msg(String(n)); this.sound.ui('count', n); if (this.world.gate) this.world.gate.lights(n); }
this.lastCount = n;
this.car.step(dt, { steer: 0, throttle: inp.throttle, hold: true });
if (this.count <= 0) { if (this.words && this.words.el) this.words.say(0); else this.hud.msg('GO'); this.sound.ui('go'); this.state = 'run'; this.run.lapS = this.car.s; if (this.world.gate) this.world.gate.lights(0); }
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
if (this.car.T.car.nos && this.score.inZone && this.score.drifting) this.car.nosCharge = Math.min(1, this.car.nosCharge + TUNING.nos.fillPerSec * H * (this.score.sweet ? TUNING.nos.sweetBonus : 1));
const ds = this.track.ds(prevS, this.car.s);
this.run.progress += ds / this.track.length;
this.run.wrong = ds < -0.002 && this.car.speed > 3 ? this.run.wrong + H : 0;
{ const o = this.run.odd, v = this.car.speed; if (o) { if (ds < 0 && v > 3) o.wrongM -= ds; if (this.car.u < -2) o.tailM += v * H; o.still = v < 0.6 ? o.still + H : 0; if (o.still > o.parkS) o.parkS = o.still; } }
if (this.run.wrong > 2.5 && !(this.words && this.words.ww)) { this.hud.pop('Wrong way', 'info'); this.run.wrong = -3; }
if (this.run.progress >= 1) { this.finish(); return; }
}
if (this.acc > H) this.acc = 0;
if (!coasting) this.run.time += dt;
if (this.nosWas !== this.car.nosOn) { this.nosWas = this.car.nosOn; this.sound.nos(this.car.nosOn); }
}
carEvent(e, coasting) {
if (e.type === 'shift') { this.sound.shift(e.up, e.cut, e.gear); return; }
if (e.type === 'impact') {
if (e.graze) { this.grazeFx(e); return; }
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
this.hud.say({ type: 'hit', lost });
if (lost > 0) this.sound.ui('wipe');
this.hud.flash(); this.flashT = 1;
}
if (e.type === 'graze') {
this.grazeFx(e); if (!coasting && this.run.odd) this.run.odd.brushes++;
if (!coasting && !(this.time - this.grazeT < 1.2)) { this.hud.say({ type: 'scrape' }); this.grazeT = this.time; }
}
if (e.type === 'kiss') this.grazeFx(e);
}
grazeFx(e) {
const lx = this.track.tz[this.car.trackI] * e.side, lz = -this.track.tx[this.car.trackI] * e.side;
this.sparks.burst([e.x, this.car.y + 0.4, e.z], -lx, -lz, 0, this.time, this.rnd);
this.sound.impact('graze', clamp(e.speed / 12, 0.04, 0.16));
}
scoreEvent(e) {
if (e.type === 'link') { this.hud.say(e); this.sound.ui('link'); }
if (e.type === 'bank' && e.value > 0) { e.first = !this.progress.runs && this.score.stats.chains === 1; this.hud.say(e); this.sound.ui('bank'); }
if (e.type === 'start') this.sound.ui('zone');
if (e.type === 'hold' && e.add > 0) this.sound.ui('sweet');
if (e.type === 'switch') { if (e.style) this.hud.swing(e); else this.hud.say(e); this.sound.ui('link'); }
if (e.type === 'brush' && e.points > 0) { this.hud.say(e); this.sound.ui('sweet'); }
if (e.type === 'spin') { this.hud.say(e); this.sound.ui('bank'); }
if (e.type === 'camera') this.speedCamera(e);
if (e.type === 'selfie') { this.hud.say(e); this.sound.ui('bank'); }
this.ach.live(e, this.score.stats);
if (e.type === 'kiss' && (e.points > 0 || !(this.time - this.grazeT < 1.2))) { this.hud.say(e); this.grazeT = this.time; }
}
speedCamera(e) {
const kmh = Math.round(e.kmh), was = G.keepCam(this.progress, this.course, e.id, e.kmh), best = was > 0 && kmh > was;
if (best) this.run.camBest = true;
if (kmh > was) { this.camNew = true; if (this.world.cams) this.world.cams.best(e.id, kmh); }
const lit = this.hud.camera({ kmh, points: e.points, base: e.base, extra: e.extra, slide: e.slide, best });
if (lit && this.world.cams) this.world.cams.flash(e.id, lit);
this.snapT = Math.max(this.snapT || 0, lit); this.framedT = 0.52;
this.sound.ui('camera'); emit('camera', { p: this.progress, course: this.course.id, id: e.id, kmh, best, slide: !!e.slide });
}
carBox() {
const c = this.car, v = (this._cb ||= new THREE.Vector3()), sn = Math.sin(c.psi), cs = Math.cos(c.psi); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
this.camera.updateMatrixWorld();
for (let k = 0; k < 8; k++) {
const a = k & 1 ? 2.25 : -2.25, l = k & 2 ? 0.98 : -0.98; v.set(c.x + sn * a + cs * l, c.y + (k & 4 ? 1.32 : 0.04), c.z + cs * a - sn * l).project(this.camera);
if (v.z > 1) continue; const x = (v.x + 1) / 2 * view.w, y = (1 - v.y) / 2 * view.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}
return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}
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
nextView() { const v = VIEWS[(VIEWS.indexOf(this.cam.view) + 1) % VIEWS.length]; this.setSetting('cam', v); this.hud.viewName(v); this.sound.ui('click'); }
nextZone() { let best = null, bd = Infinity; for (const z of this.track.zones) { const d = this.track.ds(this.car.s, z.s0); if (d > 0 && d < bd && !this.score.closed.has(z.id)) { bd = d; best = z; } } return best; }
effects(dt) {
const car = this.car, F = TUNING.fx, p = [0, 0, 0];
const lum = 0.25 + Math.min(1.6, (this.light[0] + this.light[1] + this.light[2]) / 3 * 1.2);
const smokeLight = [Math.min(1.2, 0.35 + this.light[0] * 0.8), Math.min(1.2, 0.32 + this.light[1] * 0.75), Math.min(1.2, 0.4 + this.light[2] * 0.75)];
const amount = { full: 1, less: 0.55, min: 0.3 }[this.settings.smoke || 'full'];
this.smoke.maxDensity = { full: 1, less: 0.8, min: 0.6 }[this.settings.smoke || 'full'];
const ease = this.smoke.crowd(this.camera.position, this.time) * amount;
const lx = Math.cos(car.psi), lz = -Math.sin(car.psi);
const active = this.state === 'run' || this.state === 'results' || this.state === 'countdown';
for (let k = 0; k < 4; k++) {
const rear = k >= 2, slip = rear ? car.slipR : car.slipF;
car.wheelPos(k, p);
this.skids.mark(k, p, lx, lz, active && car.speed > 2 ? clamp((slip - F.skidSlip) * 1.8, 0, 1) : 0);
if (rear && active && slip > F.smokeSlip && car.speed > 3) {
this['sm' + k] = (this['sm' + k] || 0) + F.smokeRate * (car.T.car.smokeMul || 1) * ease * (slip - F.smokeSlip) * dt * (this.quality.tier === 0 ? 0.5 : 1);
while (this['sm' + k] >= 1) {
this['sm' + k] -= 1;
const r = this.rnd;
this.smoke.emit(p[0] + (r() - 0.5) * 0.3, p[1] + 0.25, p[2] + (r() - 0.5) * 0.3, car.vx * 0.22 + (r() - 0.5) * 2.5, 0.4 + r(), car.vz * 0.22 + (r() - 0.5) * 2.5, smokeLight, 1.6 + r() * 1.2, this.time);
}
}
}
const trySm = this.state === 'garage' && this.ui.wear && this.ui.wear.smoke;
if (trySm !== this.trySm) { this.trySm = trySm; this.trySmT = 0; }
if (trySm && (this.trySmT += dt) % 4.5 < 1.4) {
this.smokeTry = Math.min(3, (this.smokeTry || 0) + 18 * dt);
const c = this.stage, C = this.car.T.car, sn = Math.sin(c.psi), cs = Math.cos(c.psi), r = this.rnd, bz = C.halfLength * 0.62, bx = C.halfWidth * 0.85;
while (this.smokeTry >= 1) { this.smokeTry -= 1; const sd = (this.smokeSide = -(this.smokeSide || 1)); this.smoke.emit(c.x - sn * bz + cs * bx * sd + (r() - 0.5) * 0.2, c.y + 0.15, c.z - cs * bz - sn * bx * sd + (r() - 0.5) * 0.2, -sn * 3.4 + cs * sd * 1.2 + (r() - 0.5), 0.1 + r() * 0.3, -cs * 3.4 - sn * sd * 1.2 + (r() - 0.5), smokeLight, 1.0 + r() * 0.5, this.time); }
}
const dmg = G.carState(this.progress).damage;
if (active && dmg.engine > TUNING.damage.smokeAt && this.rnd() < dt * 8) { const fx = Math.sin(car.psi), fz = Math.cos(car.psi); this.smoke.emit(car.x + fx * 1.6, car.y + 0.9, car.z + fz * 1.6, car.vx * 0.5, 1.2, car.vz * 0.5, [0.25, 0.22, 0.25], 1.2, this.time); }
if (this.near) this.near.update(dt);
this.smoke.flush(this.time); this.skids.flush(); this.sparks.flush(this.time);
const sp = car.speed * 3.6;
this.lines.update(this.time, active ? (sp - 95) / 90 + (car.nosOn ? 0.6 : 0) : 0, car.nosOn);
void lum;
}
titleCam(dt) {
this.titleS = (this.titleS + dt * 9) % this.track.length;
const a = this.track.point(this.titleS, 9), b = this.track.point(this.titleS + 45, -2);
this.camera.position.set(a[0], a[1] + 4.5, a[2]); this.camera.lookAt(b[0], b[1] + 1.5, b[2]);
if (this.camera.fov !== 58) { this.camera.fov = 58; this.camera.updateProjectionMatrix(); }
}
garageCam(dt) {
this.orbit += dt;
const c = this.stage, cam = this.camera, W = view.w, H = view.h;
const spin = TURNTABLE.spin;
c.psi = spin ? c.psi + (this.gfx ? this.gfx.turn(dt) : TURNTABLE.rate * dt) : STAGE_PSI;
this.room.place(1, 0, 0, c.psi);
const panel = document.querySelector('.gpanel'), left = panel ? Math.max(W * 0.3, panel.getBoundingClientRect().left - view.x) : W;
const room = left / W, fov = 40, tanH = Math.tan(fov * Math.PI / 360) * (W / H);
const r = Math.max(4.6, Math.min(11, 4.4 / (1.4 * room * tanH)));
const ang = spin ? STAGE_PSI + 0.62 : c.psi + 0.62 + Math.sin(this.orbit * 0.22) * 0.32;
cam.position.set(c.x + Math.sin(ang) * r, c.y + 1.15 + r * 0.06, c.z + Math.cos(ang) * r);
cam.lookAt(c.x, c.y + 0.55, c.z);
if (cam.fov !== fov) cam.fov = fov;
const dx = Math.round(W / 2 - left / 2);
const info = document.querySelector('.ginfo'), foot = info ? info.getBoundingClientRect().bottom - view.y + 6 : 0;
cam.setViewOffset(W, H, dx, 0, W, H); cam.updateMatrixWorld();
const v = (this._gv ||= new THREE.Vector3()), fx = Math.sin(c.psi), fz = Math.cos(c.psi);
let roof = H;
if (spin) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; v.set(c.x + Math.sin(a) * 1.3, c.y + 1.4, c.z + Math.cos(a) * 1.3).project(cam); roof = Math.min(roof, (1 - v.y) / 2 * H); }
else for (const k of [-2.1, 0, 2.1]) { v.set(c.x + fx * k, c.y + 1.4, c.z + fz * k).project(cam); roof = Math.min(roof, (1 - v.y) / 2 * H); }
const want = Math.max(0, Math.min(H * 0.25, foot - roof));
this.garageDy = this.garageDy == null ? want : this.garageDy + (want - this.garageDy) * Math.min(1, dt * 6);
if (this.garageDy > 0.5) cam.setViewOffset(W, H, dx, -Math.round(this.garageDy), W, H);
if (this.ui.sr) this.ui.sr.cam(cam, W, H, left, foot, view.y, dt);
if (this.gfx) this.gfx.cam(cam, W, H, left, foot, view.y);
}
pauseCam(dt) {
const cam = this.camera, W = view.w, H = view.h, p = this.state === 'paused' && document.querySelector('.pause.pcard');
if (p) {
const v = (this._pv ||= new THREE.Vector3()).copy(this.carMesh.group.position); v.y += 0.7; v.applyMatrix4(cam.matrixWorldInverse);
const x = (v.x / (Math.max(1, -v.z) * Math.tan(cam.fov * Math.PI / 360) * W / H) + 1) / 2 * W;
this.panTo = Math.round(Math.max(0, (p.getBoundingClientRect().right - view.x + W) / 2 - x));
} else if (this.state !== 'paused') this.panTo = 0;
const d = this.panTo - (this.pan || 0);
this.pan = Math.abs(d) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches ? this.panTo : (this.pan || 0) + d * Math.min(1, dt * 12);
if (this.pan) cam.setViewOffset(W, H, -this.pan, 0, W, H); else if (cam.view && cam.view.enabled) cam.clearViewOffset();
}
fpsTick(dt, ms) {
this.frames.push(ms); if (this.frames.length > 240) this.frames.shift();
this.fpsT += dt; if (this.fpsT < 0.25 || this.fpsEl.hidden) return; this.fpsT = 0;
const f = this.frames.slice(-60), avg = f.reduce((a, b) => a + b, 0) / f.length, worst = Math.max(...f);
const info = this.renderer.info.render;
this.fpsEl.textContent = `${(1000 / avg).toFixed(0)} fps  ${avg.toFixed(1)} ms (worst ${worst.toFixed(0)})\n${this.quality.name}  ${this.bufW || 0}x${this.bufH || 0}  x${this.renderer.getPixelRatio().toFixed(2)} (res ${(this.quality.scale * 100).toFixed(0)}%)  ${this.aaSamples ? 'AA ' + this.aaSamples + 'x' : 'no AA'}\ndraws ${info.calls}  tris ${(info.triangles / 1000).toFixed(0)}k\nreflections ${this.reflectInfo()}\n${this.healthInfo()}`;
}
async testHooks() {
const { Autopilot } = await import('./autopilot.js?v=1.5.2-t1');
this.capture = params.has('capture');
const g = this;
const ensure = () => { if (!activeSlot()) { g.useSlot(1, !G.slotInfo(1).filled); if (g.ui.name === 'start') g.toTitle(); } };
window.__dl = {
game: g, version: VERSION, ach: g.ach,
autopilot(on, opt) { g.autopilot = on ? new Autopilot(g.track, opt || {}) : null; },
start() { g.startRun(); },
step(n = 1) {
for (let i = 0; i < n; i++) g.frame(1 / 60, 1000 / 60);
for (const an of document.getAnimations()) { if (an._t0 === undefined) an._t0 = g.time; an.pause(); an.currentTime = Math.max(0, (g.time - an._t0) * 1000); }
return g.state;
},
state() { const c = g.car, s = g.score; return { state: g.state, ui: g.ui.name, speed: c.speed * 3.6, beta: c.beta * 57.3, s: c.s, lat: c.lat, total: s.total, acc: s.acc, mult: s.mult, progress: g.run.progress, credits: g.progress.credits, tier: g.quality.tier, scale: g.quality.scale, ratio: g.renderer.getPixelRatio(), fps: g.frames.length ? 1000 / (g.frames.slice(-120).reduce((a, b) => a + b, 0) / Math.min(120, g.frames.length)) : 0 }; },
frames() { return g.frames.slice(); },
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
pickRide(id = 'kestrel') { ensure(); const ok = G.pickStarter(g.progress, id); if (ok) g.afterGarageChange(); if (g.ui.name === 'start') g.toTitle(); return ok; },
setLevel(L) { ensure(); g.progress.xp = G.xpAtLevel(L); G.saveProgress(g.progress); },
setStars(map) { ensure(); for (const [id, n] of Object.entries(map)) { g.progress.best[id] = { score: 1, stars: n, top: false }; g.progress.firsts[id] = { clear: true, stars: n, top: false }; } G.saveProgress(g.progress); },
beat(...ids) { ensure(); for (const id of ids) S.slipsOf(g.progress).won[id] = { t: 1 }; G.saveProgress(g.progress); },
slot(n, fresh = false) { if (n) { g.useSlot(n, fresh); g.toTitle(); } else g.toStart(); return activeSlot(); },
slots() { return G.slots(); },
active() { return activeSlot(); },
fast(on) { g.fastForward = on; },
loadCourse(id) { return g.loadCourse(id); },
audit() { return g.world.audit(); },
room() {
const R = g.room, at = ROOM_AT, cp = g.camera.position, out = { shown: R.root.visible, world: g.world.root.visible, inRoom: !!g.inRoom, state: g.state };
out.cam = [cp.x - at.x, cp.y - at.y, cp.z - at.z].map((v) => +v.toFixed(2)); out.camInside = R.inside(cp);
const p = g.carMesh.group.position;
out.onSpot = g.state === 'garage' && Math.hypot(p.x - at.x, p.z - at.z) < 0.01 && Math.abs(p.y - at.y - DISC.h) < 0.01 && R.discs[1].visible;
const S = R.signs, NS = R.nameSign, hue = (c) => { const h = {}; c.getHSL(h); return +(h.h * 360).toFixed(1); };
out.sign = { lines: S.lines, cls: S.cls, colours: S.colours, hue: hue(NS.tubeMat.color), want: hue(new THREE.Color(classColour(S.cls || 'tuner'))), glow: hue(NS.glowMat.color) };
const B = NAME_BOARD, zb = ROOM.zb + 0.03, scr = (x, y) => { const q = R.at(x, y, zb).project(g.camera); return [(q.x + 1) / 2 * view.w + view.x, (1 - q.y) / 2 * view.h + view.y]; };
const cs = [scr(B.x - B.w / 2, B.y - B.h / 2), scr(B.x + B.w / 2, B.y - B.h / 2), scr(B.x - B.w / 2, B.y + B.h / 2), scr(B.x + B.w / 2, B.y + B.h / 2)];
const rect = [Math.min(...cs.map((c) => c[0])), Math.min(...cs.map((c) => c[1])), Math.max(...cs.map((c) => c[0])), Math.max(...cs.map((c) => c[1]))].map((v) => Math.round(v));
const area = (a) => Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
out.where = R.where;
const panels = ['.ginfo', '.gpanel', '.phead img', '.pinfo', '.back', '.pback'].flatMap((sel) => [...document.querySelectorAll(sel)].map((e) => { const r = e.getBoundingClientRect(); return { sel, r: [r.left, r.top, r.right, r.bottom] }; }));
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
turntable(on) { TURNTABLE.spin = !!on; return TURNTABLE.spin; },
mirrorOff(on) { g.noMirror = !!on; return g.noMirror; },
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
g.frame(1 / 60, 1000 / 60); g.frame(1 / 60, 1000 / 60);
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
window.openProvingGrounds = () => game.openProvingGrounds();
game.boot().catch((e) => { console.error(e); if (noLine(e)) { loader.stuck(); return; } const b = document.querySelector('.boot-mark'); if (b) b.textContent = 'This device could not start the game.'; });
void appIcon;

