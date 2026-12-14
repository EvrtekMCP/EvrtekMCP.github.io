// DEGEN DRIFT: the screens. Title, course list and card, garage (repairs, upgrades, looks), car shop, tuning, settings,
// pause and results. Plain DOM over the 3D view; every button has a data-act the game handles. Text is written as a person would
// say it. Day 3 art pass (Fundi, the interface): every title is lettered in the wordmark's strokes (art.js title()),
// never a system font; panels wear the key art's magenta-to-cyan edge; parts are illustrated; cars are drawn from their
// own bodies; the results screen has its star and DEGENERATE moments; motion stops for reduced-motion. The garage's
// actions call garage.js exactly as before (its logic is the cars builder's).
import { VERSION, TEST_BUILD, cityMapOn } from './config.js?v=1.3.2-garage1';
import { STORE, canSave } from './store.js?v=1.3.2-garage1';
import { CARS, PRIZES, CLASSES, STARTERS, carById, bodyOf } from './data/cars.js?v=1.3.2-garage1';
import { foeById, foeOn } from './data/foes.js?v=1.3.2-garage1';
import { CATEGORIES, COSMETICS, SETUP, SETUP_TABS, category } from './data/upgrades.js?v=1.3.2-garage1';
import { BODIES } from './carbodies.js?v=1.3.2-garage1';
import { REGIONS, COURSES, DIFF_MAX } from './courses/index.js?v=1.3.2-garage1';
import { courseList, worldList, pick, mapSvg } from './courses/select.js?v=1.3.2-garage1'; // 12-02: the worlds, then a world's courses
import * as G from './garage.js?v=1.3.2-garage1';
import { ACTIONS, keyName } from './input.js?v=1.3.2-garage1';
import * as ART from './art.js?v=1.3.2-garage1';
import { Tips } from './tips.js?v=1.3.2-garage1';
import { Ghost } from './ghost.js?v=1.3.2-garage1';
import { Duel } from './duel/duelui.js?v=1.3.2-garage1';
import { DUELS, RULES } from './duel/duel.js?v=1.3.2-garage1';
import * as S from './duel/slips.js?v=1.3.2-garage1';
import { SlipsUI, SLIP } from './duel/slipsui.js?v=1.3.2-garage1'; // 12-01 (ruling 55): racing for slips
import { portraitHtml } from './duel/foeart.js?v=1.3.2-garage1';
import { emit, tally } from './career.js?v=1.3.2-garage1';
import { taps } from './loader.js?v=1.3.2-garage1';
import { fsOK, isFs, toggleFs, iphoneHint } from './fit.js?v=1.3.2-garage1';
// 11-27 (4), the levels: the emblems, the rank badges, the moments and the share button
import * as EM from './emblems.js?v=1.3.2-garage1';
import { levelRow, verdictHtml, starLock, levelLock, xpBlock, reveal, Moments, levelUpHtml, stampsHtml, slamStamps, carBadge, rivalTag, stamped, rank, tierOf, lvHex } from './levelui.js?v=1.3.2-garage1';
import { Share } from './share.js?v=1.3.2-garage1';
// 11-28, the garage build: the class badges (Kalakar's), the four bars
import * as CB from './classbadges.js?v=1.3.2-garage1';
import { barsHtml } from './statbars.js?v=1.3.2-garage1';
import { BARS } from './stats.js?v=1.3.2-garage1'; // 12-02: the bars' names, on a part's chips
import * as TF from './tunefigs.js?v=1.3.2-garage1'; // 11-30: tuning's readout
import { complete } from './ach/engine.js?v=1.3.2-garage1'; // 12-01: the achievements (js/ach/live.js has the rest)
import { TROPHY } from './ach/live.js?v=1.3.2-garage1';
// 11-28 (ruling 43): three save slots
import { activeSlot, SLOT_COUNT } from './slots.js?v=1.3.2-garage1';
// 11-28 (6): the player's name (the garage's neon sign)
import { check as checkName, owner, NAME_MAX } from './playername.js?v=1.3.2-garage1';
import * as ONB from './onboard.js?v=1.3.2-garage1'; // 12-03: the first play's way in (a new game's pick, the invitation card)

// 11-16 (fit): full screen, where the browser allows it (js/fit.js); the icon shows what a tap will do
const FS_ICON = ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>'];
const fsLabel = () => (isFs() ? 'Leave full screen' : 'Full screen');
const fsButton = () => (fsOK() ? `<button class="icon-btn fsbtn" data-act="fs" aria-label="${fsLabel()}" title="${fsLabel()}">${FS_ICON[isFs() ? 1 : 0]}</button>` : '');
const HINT_KEY = 'driftline.fshint';
// 12-02: a results screen's way to the menu, an icon beside its three buttons (a house: the title)
const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.5h4.5v-5h3v5H18V10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const hintGone = () => { try { return STORE.getItem(HINT_KEY) === '1'; } catch (e) { return false; } };

// 11-30 (ruling 53, Evrtek: "separate the garage from the new vehicles ... any tuning should be a separate menus system from
// parts upgrades"): three screens in the room, the garage (your car: parts, looks, repairs), the car shop and tuning
const ROOMS = ['garage', 'shop', 'tuning'];
// a setup slider's number: -10 to 10
const setupFig = (v) => { const n = Math.round(v * 10); return n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0'; };
const TUNE_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.6"/><circle cx="9" cy="6" r="2.6" fill="currentColor"/><circle cx="16" cy="12" r="2.6" fill="currentColor"/><circle cx="7" cy="18" r="2.6" fill="currentColor"/></svg>';
const ZERO_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9a8 8 0 1 1-1 5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmt =(n) => Math.round(n).toLocaleString('en-US');
// 11-21 (Evrtek on test v17: "i need to have an on screen notice of what test version we're looking at in browser just
// in case i'm still seeing a version back"): the test build and its version, from config.js, which every module imports
// under the same stamp as the page's own scripts, so the label is always the build that is running. A build from before
// v18 has no label at all (its title says "TEST BUILD 0.1.0" in small grey). Shown on the title and in the pause menu,
// never over the driving HUD; at go-live (TEST_BUILD null) it is gone and the title keeps its quiet version line.
// 11-30: a private test of a released version (tools/stage.mjs --test: TEST_BUILD true) says TEST and the version
export const testLabel = () => (TEST_BUILD == null ? '' : TEST_BUILD === true ? `TEST &middot; ${VERSION}` : `TEST v${TEST_BUILD} &middot; ${VERSION}`);
// 11-28 (ruling 43): the slot card's bin (delete) and clock (last played)
const BIN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CLOCK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
// how long since a slot was played, in a few characters: 5 MIN, 3 H, 2 D, then the date
export function ago(t, now = Date.now()) {
  if (!t) return '';
  const m = Math.max(1, Math.round((now - t) / 60000));
  if (m < 60) return m + ' MIN';
  if (m < 60 * 24) return Math.round(m / 60) + ' H';
  if (m < 60 * 24 * 30) return Math.round(m / 1440) + ' D';
  const d = new Date(t); return MONTHS[d.getMonth()] + ' ' + d.getDate();
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 12-03 (ruling 68): the city map (js/city/map.js and its stylesheet), fetched the first time it is wanted, never at boot;
// only while the switch is on (config.js cityMapOn)
let cityP = null, CITY = null;
const cityMap = () => (cityP ||= Promise.all([import('./city/map.js?v=1.3.2-garage1'), new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/citymap.css?v=${VERSION}`; l.onload = l.onerror = () => ok(); document.head.appendChild(l); })])
  .then(([m]) => (CITY = m), (e) => { cityP = null; throw e; }));
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

export class UI {
  constructor(game) {
    this.g = game;
    this.el = document.getElementById('screen');
    document.body.insertAdjacentHTML('afterbegin', ART.DEFS);
    // 11-16: a button looks pressed the moment the finger lands and acts as it lifts (js/loader.js taps())
    taps(this.el, (b) => this.tap(b));
    this.garageTab = 'perf'; this.tuneTab = 'tires'; this.verTaps = 0;
    // setup sliders apply as they move (no redraw, so the thumb keeps its grip)
    this.el.addEventListener('input', (e) => {
      if (e.target.id === 'pname') { this.nameLive(); return; } // 11-28 (6)
      const d = e.target.dataset || {};
      if (d.vol) { this.g.setVolume(d.vol, Number(e.target.value)); return; } // day 4: the volume sliders (cars builder)
      const k = d.setup; if (!k) return; G.carState(this.g.progress).setup[k] = Number(e.target.value); this.g.afterGarageChange(); if (!this.tuned) { this.tuned = true; tally(this.g.progress, 'tunes'); emit('tune', { p: this.g.progress }); } this.tuneSlid(e.target);
    });
    // 11-28 (6): Enter in the name box does what its screen's main button does
    this.el.addEventListener('keydown', (e) => { if (e.target.id === 'pname' && e.key === 'Enter') { e.preventDefault(); const b = this.el.querySelector('[data-act="nameok"], [data-act="namesave"]'); if (b && !b.disabled) this.tap(b); } });
    // the tips (11-18 (2): on a race's loading screen only, js/tips.js; Settings starts them over) and the best run's
    // ghost, which rides on the HUD's frames (main.js knows nothing of it)
    this.tips = new Tips(game); this.ghost = new Ghost(game);
    this.duel = new Duel(game, this); // day 4: the downhill duels (js/duel/)
    this.slips = new SlipsUI(this); // 12-01
    this.moments = new Moments(this); this.share = new Share(this); // 11-27 (4): the level-up and its kin; the share button
    game.hud.attach(this.ghost);
    // the full-screen button follows the state, however it changed (the button, Esc, the browser's own control)
    const fsSync = () => { for (const b of this.el.querySelectorAll('[data-act="fs"]')) { b.innerHTML = FS_ICON[isFs() ? 1 : 0]; b.title = fsLabel(); b.setAttribute('aria-label', fsLabel()); } };
    for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, fsSync);
  }
  // a tap while something slow is under way (a course building) is never lost: the latest one waits and runs when the
  // work is done; the same button again is the same request, and is not run twice
  tap(b) {
    const d = b.dataset, key = d.act + ':' + (d.id || d.car || '');
    if (this.busy) { if (key !== this.busy) this.queued = [d.act, d]; return; }
    this.g.sound.ui('click'); this.act(d.act, d);
  }
  async busyWith(key, work) {
    this.busy = key; this.queued = null;
    try { await work(); } finally { this.busy = null; }
    const q = this.queued; this.queued = null;
    if (q) { this.g.sound.ui('click'); this.act(q[0], q[1]); }
  }
  clear(stay = false) {
    if (ROOMS.includes(this.name)) { const L = this.el.querySelector('.glist'); if (L) (this.listTops ||= {})[this.listKey] = L.scrollTop; if (!stay) { this.sellAsk = null; this.view = null; this.preview = null; this.wear = null; if (this.g.stageCar) this.g.stageCar(this.g.progress.car); if (this.g.leaveGarage) this.g.leaveGarage(); } } // 11-28; 11-28 (5): out of the room
    if (this.name === 'pick' && this.g.leavePick) this.g.leavePick(); // 11-28
    if (this.duel && !this.duel.active) this.duel.hideRival();
    if (this.name === 'courses') this.keepListPlace(); // 11-18 (2): the list comes back where it was left
    if (this.moments) this.moments.clear(); clearTimeout(this.toastT); if (this.slips) this.slips.hide();
    this.el.innerHTML = ''; this.el.className = 'screen'; this.name = null; this.shownAt = performance.now();
    if (this.g.backdrop) this.g.backdrop(false); for (const id of this.resTs || []) clearTimeout(id); this.resTs = [];
  }
  // 11-18 (2), Evrtek: "you get so far into a path that you can't return". Every screen but the title marks one button
  // as its way back (data-back); Esc and a pad's B press it (main.js frame). A screen that comes up as a race ends
  // ignores them for its first 0.9 s, so a key or a B (the nitrous) still held from the run cannot skip it.
  back() {
    if (!this.name || this.name === 'start' || this.busy || this.g.input.capturing) return; // (not while a key is being set; 11-28: the start menu is the root)
    if (/^(results|duel-)/.test(this.name) && performance.now() - this.shownAt < 900) return;
    { const h = this.el.querySelector('.achfull'); if (h) { h._end(); return; } } // 12-01: the hundred percent
    if (this.slips.up()) { this.slips.end(); return; } // 12-01: a foe's moment
    if (this.moments.up()) { this.moments.next(); return; } // 11-27 (4): Esc or B sends a level-up (or a splash) off first
    const b = this.el.querySelector('[data-back]');
    if (b && !b.disabled) this.tap(b);
  }
  // a race launched from a menu goes behind the tip screen (main.js launch); the same button again is the same launch
  launch(act, kind) { return this.busyWith(act + ':', () => this.g.launch(kind)); }
  act(a, d) {
    this.inputAt = performance.now(); // 12-02: a pad's button too (partFx waits for quiet)
    const g = this.g;
    switch (a) {
      case 'drive': if (G.needsPick(g.progress)) { this.openPick('courses'); break; } this.worlds(); break; // 11-28: a new profile picks its ride first
      case 'golast': { const c = this.lastCourse(); if (!c) { this.worlds(); break; } g.choose(c.id); this.region = c.region; this.launch('golast', 'run'); break; } // 12-03 (ruling 66)
      // 12-02 (Evrtek on 1.2.4: "we don't need to see all the worlds in the same screen as the courses"): Drive opens the
      // worlds; a world tapped opens its courses; their Back returns to the worlds
      case 'worlds': this.worlds(); break;
      case 'goracing': this.region = this.zone(); this.courses(); break; // 12-13 (ruling 80)
      case 'region': this.region = d.region; this.listPlace = null; this.courses(); break;
      case 'citylock': if (CITY) CITY.shake(this, d.region); break; // 12-03 (ruling 68): a locked district on the city map opens nothing
      case 'proving': { const f = this.provingGrounds(); if (f) f(); break; } // 12-02: the proving grounds' one way in (worldList)
      case 'pginv': ONB.accept(this, d.where); break; // 12-03: the invitation card's Let's go and Not now (js/onboard.js)
      case 'pginvx': ONB.dismiss(this); break;
      case 'godrift': ONB.goDrift(this); break; // 12-03 (ruling 69): a new game's choice (js/onboard.js choose)
      case 'gopractice': ONB.goPractice(this); break;
      case 'pick': pick(this, d.id); break;
      case 'garage': if (G.needsPick(g.progress)) { this.openPick('garage'); break; } g.enterGarage(); this.garage(); break;
      // 11-30 (ruling 53): the car shop; tuning (its button in the garage) and its way back (a locked slider's, on the part that
      // opens it); a level-up's cards: a car opens the shop on it, a part the garage on it
      case 'shop': if (G.needsPick(g.progress)) { this.openPick('shop'); break; } g.enterGarage('shop'); this.shop(); break;
      case 'tuning': this.tuned = false; this.tuning(); break;
      case 'ttab': this.tuneTab = d.tab; this.tuning(); break;
      case 'togarage': if (d.cat) { this.garageTab = 'perf'; this.preview = G.nextLevel(g.progress, d.cat) ? d.cat : null; } this.garage(); if (d.cat) this.showPart(d.cat); break;
      case 'unlock':
        if (d.kind === 'car') { g.enterGarage('shop'); this.view = d.id; this.shop(); break; }
        g.enterGarage(); this.act('togarage', { cat: d.id }); break;
      // 11-28 (ruling 43): the start menu and the save slots
      case 'newgame': this.delAsk = null; this.slots('new'); break;
      case 'continue': this.delAsk = null; this.slots('continue'); break;
      case 'tostart': this.delAsk = null; g.toStart(); break;
      case 'slot': this.openSlot(Number(d.id)); break;
      case 'slotdel': {
        const n = Number(d.id);
        if (this.delAsk !== n) { this.delAsk = n; this.slots(this.slotMode); break; } // the first tap asks (the sell pattern)
        this.delAsk = null; if (G.deleteSlot(n)) g.sound.ui('buy');
        if (this.slotMode === 'continue' && !G.slots().some((x) => x.filled)) g.toStart(); else this.slots(this.slotMode);
        break;
      }
      case 'pickback': if (!G.slotInfo(activeSlot()).filled) this.nameAsk(); else g.toTitle(); break; // a new game not picked yet goes back to its name (11-28 (6); the slots before)
      // 11-28 (6): the name screen (NEW GAME, after the slot): Next keeps a name that keeps the rules, Skip goes without,
      // Back returns to the slots; Settings' Save changes the loaded slot's name (an empty box takes it away)
      case 'nameok': { const v = this.nameValue(), c = checkName(v); if (!c.ok) { this.nameLive(c.why === 'empty' ? c.msg : null); break; } G.setName(g.progress, v); this.openPick('courses'); break; }
      case 'nameskip': G.setName(g.progress, null); this.openPick('courses'); break;
      case 'nameback': g.toStart(); this.slots('new'); break;
      case 'namesave': { const v = this.nameValue(), c = G.setName(g.progress, v); if (!c.ok) { this.nameLive(); break; } G.saveProgress(g.progress); g.sound.ui('buy'); this.settings(this.from); emit('name', { p: g.progress }); break; }
      case 'pickride': if (G.pickStarter(g.progress, d.car)) { emit('car', { p: g.progress, how: 'pick', id: d.car }); g.sound.ui('buy'); g.leavePick(); g.afterGarageChange(); if (this.pickNext !== 'courses') { const next = this.pickNext; g.toTitle(); this.act(next, {}); } else { g.toTitle(); ONB.afterPick(this); } } break; // (12-03: a new player into the first play, js/onboard.js)
      case 'view': this.view = d.car; this.sellAsk = this.sellAsk === d.car ? this.sellAsk : null; this.shop(); break; // 11-28: any car on the stage
      case 'part': this.preview = this.preview === d.cat ? null : d.cat; this.garage(); break; // 11-28: a part's change on the bars
      case 'settings': this.settings(d.from || 'title'); break;
      case 'title': g.toTitle(); break;
      case 'start': if (!G.courseLock(g.progress, g.cardCourse)) this.launch('start', 'run'); break; // 11-27 (4): a locked course does not start
      case 'retry': this.launch('retry', 'run'); break;
      case 'resume': g.resume(); break;
      case 'restart': if (this.duel.active) this.duel.restartLeg(); else g.startRun(); break;
      case 'quit': if (this.duel.active) { if (this.duel.slips) break; this.duel.cancel(); } g.toTitle(); break; // (12-01: with a stake on the table the way out is its own hold, quitHold)
      // 12-01 (later): a boss card on the list (js/courses/select.js): its map chosen (the duel is raced on it), then the foe's way in
      case 'boss': { const F = foeById(d.foe); if (!F) break; g.choose(F.course); this.region = F.region; this.slips.open(F.id); break; }
      // 12-01 (ruling 55): a world's last map: for slips until its foe is beaten (js/duel/slipsui.js), friendly after (a result's Rematch)
      case 'duel': { const c = g.cardCourse; if (!G.courseLock(g.progress, c) && DUELS[c.id]) this.slips.open(DUELS[c.id].foe); break; }
      case 'stakecar': this.slips.table(d.foe, d.car); break;
      case 'share': this.share.go(g.progress); tally(g.progress, 'shares'); emit('share', { p: g.progress }); break; // 11-27 (4): the phone's share sheet, or the clipboard
      case 'duel-next': this.duel.next(); break;
      case 'back': if (d.to === 'pause') this.pause(); else if (d.to === 'course') this.course(); else if (d.to === 'courses') this.courses(); else if (d.to === 'worlds') this.worlds(); else if (d.to === 'stake' && this.slips.foe) this.slips.table(this.slips.foe); else g.toTitle(); break;
      case 'tab': this.garageTab = d.tab; this.preview = null; this.wear = null; this.garage(); break;
      case 'buy': if (G.buyLevel(g.progress, d.cat)) { emit('part', { p: g.progress, cat: d.cat, tier: G.carState(g.progress).levels[d.cat], car: g.progress.car }); g.sound.ui('buy'); g.afterGarageChange(); this.preview = null; } this.garage(); break;
      // 11-29 (ruling 49, Evrtek: "a view first before you commit to the purchase"): a look not owned goes on the car to
      // see (another tap takes it off; several can be on at once), and its row's button buys it; an owned one is worn
      case 'cos': {
        const w = Object.assign({}, this.wear), own = G.carState(g.progress).owned[d.cos].includes(d.opt);
        if (own) { delete w[d.cos]; if (G.carState(g.progress).pick[d.cos] !== d.opt && G.buyCosmetic(g.progress, d.cos, d.opt)) g.afterGarageChange(); }
        else if (w[d.cos] === d.opt) delete w[d.cos]; else w[d.cos] = d.opt;
        this.wear = Object.keys(w).length ? w : null; this.garage(); break;
      }
      case 'buycos': if (this.wear && this.wear[d.cos] === d.opt && G.buyCosmetic(g.progress, d.cos, d.opt)) { const w = Object.assign({}, this.wear); delete w[d.cos]; this.wear = Object.keys(w).length ? w : null; emit('look', { p: g.progress, cos: d.cos, opt: d.opt, car: g.progress.car }); g.sound.ui('buy'); g.afterGarageChange(); } this.garage(); break;
      case 'repair': if (G.repair(g.progress, d.patch === '1')) { emit('repair', { p: g.progress }); g.sound.ui('buy'); g.afterGarageChange(); } this.garage(); break;
      case 'buycar': this.swapCar('buycar', d.car, () => { if (G.buyCar(g.progress, d.car)) { emit('car', { p: g.progress, how: 'buy', id: d.car }); g.sound.ui('buy'); g.afterGarageChange(); this.view = d.car; } this.shop(); }); break;
      // the first tap asks, the second sells; the car you drive goes too (never the last): you drive the best of the rest
      case 'sellcar': {
        if (!G.canSell(g.progress, d.car)) break;
        if (this.sellAsk !== d.car) { this.sellAsk = d.car; this.shop(); break; }
        const mine = g.progress.car === d.car, sell = () => { this.sellAsk = null; if (G.sellCar(g.progress, d.car)) { emit('car', { p: g.progress, how: 'sell', id: d.car }); g.sound.ui('buy'); g.afterGarageChange(); if (mine) this.view = g.progress.car; } this.shop(); };
        if (mine) this.swapCar('sellcar', G.nextDrive(g.progress, d.car), sell, d.car); else sell();
        break;
      }
      case 'drivecar': this.swapCar('drivecar', d.car, () => { if (G.switchCar(g.progress, d.car)) { g.afterGarageChange(); this.preview = null; this.wear = null; } this.garage(); }); break;
      case 'setup-zero': G.carState(g.progress).setup[d.id] = 0; g.afterGarageChange(); this.tuning(); break;
      case 'setup-reset': { const st = G.carState(g.progress); for (const k of Object.keys(st.setup)) st.setup[k] = 0; g.afterGarageChange(); this.tuning(); break; }
      case 'set': g.setSetting(d.key, d.val === 'true' ? true : d.val === 'false' ? false : d.val); this.settings(this.from); break;
      // day 4 (cars builder): move a key; Esc keeps the old one
      case 'rebind': { const b = this.el.querySelector(`[data-act="rebind"][data-a="${d.a}"]`); if (b) b.textContent = 'Press a key'; g.input.capture((code) => { if (code) g.setSetting('keys', Object.assign({}, g.settings.keys, { [d.a]: code })); this.settings(this.from); }); break; }
      case 'keys-reset': g.setSetting('keys', {}); this.settings(this.from); break;
      case 'info': { const m = this.el.querySelector(`.note.more[data-i="${d.i}"]`), b = this.el.querySelector(`.ib[data-i="${d.i}"]`); if (m) { m.hidden = !m.hidden; if (b) b.setAttribute('aria-expanded', String(!m.hidden)); } break; } // 12-03: a setting's long text, behind its (i)
      case 'tips-again': this.tips.again(); d.done = '1'; this.settings(this.from); break;
      case 'tilt-centre': g.input.centreTilt(); break;
      case 'reset-progress': if (d.sure === '1') { g.resetProgress(); this.settings(this.from); } else { d.sure = '1'; this.el.querySelector('[data-act="reset-progress"]').dataset.sure = '1'; this.el.querySelector('[data-act="reset-progress"]').textContent = 'Tap again to erase'; } break;
      // 12-01: the achievements (js/ach/)
      case 'ach': g.ach.open(d.from); break;
      case 'ach-tab': case 'ach-pick': case 'ach-hundred': g.ach.act(a, d); break;
      case 'ver': if (++this.verTaps >= 5) { this.verTaps = 0; g.debug.toggle(); } break;
      case 'fs': toggleFs(); break;
      case 'fshint-x': { try { STORE.setItem(HINT_KEY, '1'); } catch (e) { /* not kept: it shows again next time */ } const h = this.el.querySelector('.fshint'); if (h) h.remove(); break; }
    }
  }

  // 11-16: the slow ones under the loading screen (main.js busy). A new car's body is built when you buy or switch to
  // it; the first duel on a course builds the rival's car.
  // (key: the car its button names, when that is not the one brought out: a car sold)
  swapCar(act, id, change, key = id) {
    if (id === this.g.progress.car || this.g.carMesh.bodyId === bodyOf(id)) { change(); return; }
    return this.busyWith(act + ':' + key, () => this.g.busy('Bringing out the ' + carById(id).name, async () => change()));
  }
  // (a duel's rival is brought out under the race's tip screen since 11-18 (2): main.js launch)
  // the course list's region and how far down it was scrolled, kept as it goes and put back as it returns
  keepListPlace() { const b = this.el.querySelector('.clist .pbody'); if (b) this.listPlace = { region: this.region || this.g.cardCourse.region, top: b.scrollTop }; }

  // ------------------------------------------------------------------ 11-28 (ruling 43): the start menu
  // Evrtek: "the game should start with a menu that has New Game, Continue, and options". Over Portero's painting, as the
  // title: NEW GAME, CONTINUE (only with a slot filled), SETTINGS, the version line (its five taps open the testing panel).
  // No sentences. 12-03 (ruling 66, the review's M10): "Options" and "Settings" were one screen under two names; Settings now
  start() {
    this.clear(); this.name = 'start'; this.g.backdrop(true);
    const any = G.slots().some((x) => x.filled);
    this.el.innerHTML = `<div class="title-wrap on-art startmenu">
      <div class="menu">
        <button class="btn ${any ? '' : 'primary'}" data-act="newgame">New game</button>
        ${any ? '<button class="btn primary" data-act="continue">Continue</button>' : ''}
        <button class="btn" data-act="settings" data-from="start">Settings</button>
        ${fsButton()}
      </div>
      ${canSave() ? '' : '<div class="nosave" role="status"><span aria-hidden="true">&#9888;</span> NOT SAVING</div>'}
      <div class="ver" data-act="ver">REIMERTEK STUDIOS &middot; ${testLabel() ? `<span class="testbuild">${testLabel()}</span>` : 'v' + VERSION}</div>
    </div>`;
  }
  // the three slots. NEW GAME: an empty one starts a career at PICK YOUR RIDE, a filled one is greyed; with all three
  // filled, each wears a delete. CONTINUE: a filled one loads into the title, an empty one is greyed; every filled one wears
  // a delete. A delete is a bin, then SURE?, then gone (the garage's sell pattern). A card: the slot's number, its rank
  // badge (its level in the hexagon, its tier's frame round it), its car (art and class badge), its stars and how long since it was played; EMPTY when empty.
  slots(mode = this.slotMode || 'continue') {
    this.clear(); this.name = 'slots'; this.slotMode = mode; this.g.backdrop(true, true);
    const all = G.slots(), full = all.every((x) => x.filled);
    const card = (x) => {
      const usable = mode === 'new' ? !x.filled : x.filled, del = x.filled && (mode === 'continue' || full), ask = this.delAsk === x.n;
      const inner = x.filled
        ? `<span class="sltop"><span class="slrank">${rank(x.level, 34)}</span>${x.full ? `<span class="slfull">${SlipsUI.crown(22)}${ART.title('100%', 'slf', 'hot')}</span>` : x.champ ? SlipsUI.crown(22) : ''}</span>
          ${x.name ? `<span class="slname">${ART.title(x.name, 'slnm', 'pink')}</span>` : ''}<span class="slcar">${carBadge(x.car)}</span>
          <span class="slmeta">${CB.badge(x.type, 16)}<span class="slstars">${EM.star(15)}<b class="num">${x.stars}</b><small class="num">/${COURSES.length * 3}</small></span><span class="sllast">${CLOCK}<b class="num">${ago(x.last)}</b></span></span>`
        : `<span class="slempty">${ART.title('EMPTY', 'slet', mode === 'new' ? 'chrome' : 'grey')}</span>`;
      return `<div class="slot ${x.filled ? 'full' : 'empty'} ${usable ? 'go' : 'grey'} ${del ? 'hasdel' : ''} ${ask ? 'ask' : ''}">
        <button class="slotgo" data-act="slot" data-id="${x.n}" ${usable ? '' : 'disabled'} aria-label="${x.filled ? (x.name ? esc(x.name) + ', level ' : 'Level ') + x.level : 'Empty'}"><span class="sln">${ART.title(String(x.n), 'slnum', usable ? 'gold2' : 'grey')}</span>${inner}</button>
        ${del ? `<button class="btn small slotdel ${ask ? 'primary' : ''}" data-act="slotdel" data-id="${x.n}" aria-label="${ask ? 'Sure?' : 'Delete'}">${ask ? 'Sure?' : BIN}</button>` : ''}
      </div>`;
    };
    this.el.innerHTML = `<div class="sheet panel slotsheet fp">${ART.title(mode === 'new' ? 'NEW GAME' : 'CONTINUE')}
      <div class="slotrow ${all.some((x) => x.filled && (mode === 'continue' || full)) ? 'dels' : ''}">${all.map(card).join('')}</div>
      <div class="pfoot"><button class="btn back" data-act="tostart" data-back>Back</button></div></div>`;
  }
  // a slot tapped: NEW GAME starts its career at PICK YOUR RIDE (the course list after); CONTINUE loads it into the title.
  // A car whose body is not built yet comes out under the loading screen, as one from the garage does
  openSlot(n) {
    const g = this.g, x = G.slotInfo(n);
    if (this.slotMode === 'new') { if (x.filled) return; this.delAsk = null; g.useSlot(n, true); this.nameAsk(); return; } // 11-28 (6): its name, then PICK YOUR RIDE
    if (!x.filled) return;
    this.delAsk = null;
    const go = () => { g.useSlot(n); g.toTitle(); ONB.returned(this); }; // (12-03: and the invitation card, if it is due)
    if (g.carMesh.bodyId === bodyOf(x.car)) { go(); return; }
    return this.busyWith('slot:' + n, () => g.busy('Bringing out the ' + carById(x.car).name, async () => go()));
  }

  // ------------------------------------------------------------------ 11-28 (6): the player's name (the garage's neon sign)
  // NEW GAME, after the slot, before PICK YOUR RIDE: one short screen. Its heading is the sign the name makes, lettered as
  // the garage's sign is and following the box as it is typed (THE GARAGE while the box is empty or breaks a rule); the
  // box (capitals, a count to 12); one plain line when a rule is broken; Back (the slots), Skip (no name), Next.
  nameAsk() {
    this.clear(); this.name = 'name'; this.g.backdrop(true, true);
    const cur = this.g.progress.name || '';
    this.el.innerHTML = `<div class="sheet panel namesheet fp">
      <div class="nsign" aria-hidden="true"></div>
      <label class="namebox">${this.nameInput(cur, 'YOUR NAME')}</label>
      <div class="nmsg" role="status" aria-live="polite"></div>
      <div class="pfoot"><button class="btn back" data-act="nameback" data-back>Back</button><span class="pgrow"></span><button class="btn" data-act="nameskip">Skip</button><button class="btn primary" data-act="nameok">Next</button></div></div>`;
    if (!this.g.input.touch) { const i = this.el.querySelector('#pname'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } // (a phone's keyboard comes up when the box is tapped)
    this.nameLive();
  }
  nameInput(cur, ph) { return `<input id="pname" type="text" value="${esc(cur)}" placeholder="${ph}" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Your name"><span class="ncount num"></span>`; }
  nameValue() { const i = this.el.querySelector('#pname'); return i ? i.value : ''; }
  // as the box changes: the sign, the count, the line saying which rule is broken (say: a line to show anyway), the buttons
  nameLive(say = null) {
    const v = this.nameValue(), c = checkName(v), n = [...v.trim()].length;
    const sign = this.el.querySelector('.nsign'), text = owner(c.ok ? c.name : null) + ' GARAGE';
    if (sign && sign.dataset.text !== text) { sign.dataset.text = text; sign.innerHTML = ART.title(text, 'nsart', 'pink'); }
    const cnt = this.el.querySelector('.ncount'); if (cnt) { cnt.textContent = n + '/' + NAME_MAX; cnt.classList.toggle('over', n > NAME_MAX); }
    const msg = this.el.querySelector('.nmsg'); if (msg) { msg.textContent = say || (c.ok || c.why === 'empty' ? '' : c.msg); msg.classList.toggle('on', !!msg.textContent); }
    const next = this.el.querySelector('[data-act="nameok"]'); if (next) next.disabled = !c.ok && c.why !== 'empty';
    const save = this.el.querySelector('[data-act="namesave"]'); if (save) save.disabled = !(c.ok || c.why === 'empty') || (c.ok ? c.name : null) === (this.g.progress.name || null);
  }

  // ------------------------------------------------------------------ title
  title() {
    this.clear(); this.name = 'title'; this.g.backdrop(true);
    const p = this.g.progress;
    const touch = this.g.input.touch;
    // over Portero's painting: the boot screen's wordmark and tagline stay in the calm top third; the menu sits in the
    // dark band at the bottom, clear of the car. 11-16: full screen beside it where the browser allows it; on an iPhone
    // in Safari (which does not), one quiet line saying how to get it.
    // 12-02 (Evrtek on 1.2.4: the menus "too busy"): DRIVE the big one; the last course's best and the controls sentence
    // gone (the list has every best; a phone's controls are on its screen in a run); on a computer the keys as caps
    const hint = iphoneHint() && !hintGone() ? '<div class="fshint">For full screen: Share &rarr; Add to Home Screen<button data-act="fshint-x" aria-label="Dismiss">&times;</button></div>' : '';
    this.el.innerHTML = `<div class="title-wrap on-art">
      ${complete(p) ? `<div class="champrow full">${SlipsUI.crown(30)}${ART.title('100%', 'chmp', 'hot')}${SlipsUI.crown(30)}</div>` : p.champ ? `<div class="champrow">${SlipsUI.crown(26)}${ART.title('GAME WON', 'chmp', 'gold2')}</div>` : ''}${levelRow(p, { extra: this.g.ach ? this.g.ach.button() : '' }).replace('class="lvrow"', `class="lvrow ${complete(p) ? 'full' : ''}"`)}
      <div class="menu${this.lastCourse() ? ' six' : ''}">
        ${this.driveButtons()}
        <button class="btn" data-act="garage">Garage</button>
        <button class="btn" data-act="shop">Car shop</button>
        <button class="btn" data-act="settings" data-from="title">Settings</button>
        <button class="btn back tback" data-act="tostart" data-back>Back</button>
        ${fsButton()}
      </div>
      ${touch ? '' : this.keyHint()}
      ${hint}<div class="ver" data-act="ver">REIMERTEK STUDIOS &middot; ${testLabel() ? `<span class="testbuild">${testLabel()}</span>` : 'v' + VERSION}</div>
    </div>`;
    ONB.landed(this, 'title');
    if (cityMapOn()) cityMap().catch(() => {}); // 12-03: fetched while the title is up, so WORLDS does not wait for it
  }
  // day 4 (cars builder): the title's keys are the ones the player has set (Settings > Keys), not the defaults. 12-02: as caps,
  // a word under each (the arrows always drive too: Settings > Keys says so)
  keyHint() {
    const k = (a) => keyName(this.g.input.keysFor(a)[0]), four = ['up', 'left', 'down', 'right'].map(k);
    const cap = (keys, word) => `<span class="kc">${keys.map((x) => `<kbd>${esc(x)}</kbd>`).join('')}<small>${word}</small></span>`;
    return `<div class="keycaps">${cap(four.every((x) => x.length === 1) ? [four.join('')] : four, 'DRIVE')}${cap([k('hand')], 'HANDBRAKE')}${cap([k('reset')], 'RESET')}${cap([k('pause')], 'PAUSE')}</div>`;
  }

  // ------------------------------------------------------------------ 12-02: the worlds (js/courses/select.js draws it)
  worlds() {
    if (cityMapOn()) { this.city(); return; } // 12-03 (ruling 68): the city map, behind its switch
    this.clear(); this.name = 'worlds'; this.el.classList.add('dim');
    this.el.innerHTML = worldList(this);
    ONB.landed(this, 'worlds');
  }
  // 12-03 (ruling 68): the worlds as districts of one city (js/city/map.js). The same screen to the rest of the game (its name
  // is 'worlds'; a district opens its courses, their Back comes here); the painting stands behind it so the 3D world rests.
  // If the map cannot be fetched, the cards
  city() {
    const show = () => {
      this.clear(); this.name = 'worlds'; this.el.classList.add('city'); this.g.backdrop(true, true);
      this.el.innerHTML = CITY.cityHtml(this); CITY.mountCity(this);
      ONB.landed(this, 'worlds');
    };
    if (CITY) { show(); return; }
    this.busyWith('city:', () => cityMap().then(show, () => { this.clear(); this.name = 'worlds'; this.el.classList.add('dim'); this.el.innerHTML = worldList(this); }));
  }
  // 12-03 (ruling 66, the review's M10: "Returning: CONTINUE, slot, title, DRIVE, WORLDS, world, card, START"): the title's
  // first button is the course this career last raced, straight into it (the tip screen, then the lights); the worlds are
  // the button beside it. A career that has not raced yet (or whose last course is shut to it): DRIVE, the worlds
  lastCourse() {
    const g = this.g, p = g.progress; if (G.needsPick(p)) return null;
    // 12-03 (Custos's 1.2.7 bug hunt, F6): a career from before 1.2.7 has no lastCourse; its own furthest course raced, never the
    // course this page happens to have loaded (another slot's, after a switch)
    const c = COURSES.find((x) => x.id === p.lastCourse) || [...COURSES].reverse().find((x) => p.best && p.best[x.id]) || null;
    return c && !G.courseLock(p, c) ? c : null;
  }
  driveButtons() {
    const c = this.lastCourse();
    return c ? `<button class="btn primary go cont" data-act="golast" aria-label="Continue: ${esc(c.name)}"><small>CONTINUE</small><span>${esc(c.name)}</span></button><button class="btn" data-act="drive">Worlds</button>`
      : '<button class="btn primary go" data-act="drive">Drive</button>';
  }
  // 12-02: the proving grounds (a free-drive area, built on its own branch): its one way in is a card on the worlds screen,
  // drawn only while one of these is a function, and a tap on it calls that function (bound to its owner)
  provingGrounds() {
    for (const o of [this, this.g, typeof window !== 'undefined' ? window : null]) if (o && typeof o.openProvingGrounds === 'function') return () => o.openProvingGrounds();
    return null;
  }
  // ------------------------------------------------------------------ a world's courses (js/courses/select.js draws it)
  courses() {
    this.clear(); this.name = 'courses'; this.el.classList.add('dim');
    this.el.innerHTML = courseList(this);
    // 11-18 (2): back from a card (or the garage, or a results screen), the list is where it was left
    const P = this.listPlace, b = this.el.querySelector('.clist .pbody');
    if (P && b && P.region === (this.region || this.g.cardCourse.region)) b.scrollTop = P.top;
  }

  // ------------------------------------------------------------------ the course card
  course() {
    this.clear(); this.name = 'course'; this.el.classList.add('dim');
    // 11-18 (2): the chosen course (its world is built when a race on it launches); until then Portero's painting
    // stands behind its card rather than another course's world
    const g = this.g, c = g.cardCourse, track = g.cardTrack(), p = g.progress, rate = G.rating(p), best = p.best[c.id], region = REGIONS.find((r) => r.id === c.region), lock = G.courseLock(p, c);
    if (g.chosen) g.backdrop(true, true);
    const tierRow = (label, pts, got, icon, cls = '') => `<div class="tier ${got ? 'got' : ''} ${cls}">${icon}<span>${label}</span><span class="pts num">${fmt(pts)}</span></div>`;
    // 11-29 (ruling 48): the targets light by what was earned (the stars and DEGENERATE the list shows), not by the best score
    // against the lines: a best set on an older road can be over a line this road has not been driven to
    const bs = best ? best.score : 0, bst = best ? best.stars : 0, btop = !!(best && best.top);
    // 11-16 (fit): the card's two columns scroll as one body; its actions sit in a bar under them that never scrolls.
    // 12-01 (later; Evrtek: "The boss fight should also be its own 'course' select"): a world's last map is a course card like
    // the rest; its foe's duel is the boss card beside it on the list (js/duel/slipsui.js bossCard), the one way in.
    // 12-02 (Evrtek: the menus "too busy"): the course's sentence gone (its map says it), the meter's labels cut to the car and
    // the course with their numbers, the targets as one, two and three stars
    this.el.innerHTML = `<div class="card panel fp"><div class="pbody">
      <div>
        <div class="kicker">${esc(region ? region.name.toUpperCase() : '')} &middot; COURSE ${c.number || 1} OF ${COURSES.length}</div>
        ${ART.title(c.name, 'ctitle')}
        <div class="cfacts">${mapSvg(c, 120, 72, 'cmap small')}
          <span class="fact"><b class="num">${(track.length / 1000).toFixed(2)}</b>KM</span>
          <span class="fact"><b class="num">${track.zones.length}</b>ZONES</span>
          <span class="fact"><b class="num">${c.difficulty}</b>DIFFICULTY</span></div>
        <div class="meter"><div class="row"><span>${esc(carById(p.car).name)} ${CB.badge(carById(p.car).type, 14)} RATING <b class="num">${rate}</b></span><span>DIFFICULTY <b class="num">${c.difficulty}</b></span></div>
          <div class="bar"><i style="width:${(100 * c.difficulty / DIFF_MAX).toFixed(1)}%;background:linear-gradient(90deg,#ffb347,#ff4f6a)"></i><b style="left:calc(${(100 * Math.min(rate, DIFF_MAX) / DIFF_MAX).toFixed(1)}% - 1px)"></b></div>
          ${lock ? starLock(lock) : verdictHtml(p, c)}</div>
      </div>
      <div>
        <div class="kicker">TARGETS${best ? ` &middot; BEST <span class="num">${fmt(bs)}</span>` : ''}</div>
        <div class="tiers">
          ${[1, 2, 3].map((n) => tierRow(`<span class="tstars" role="img" aria-label="${['One star', 'Two stars', 'Three stars'][n - 1]}">${ART.star(bst >= n, 20).repeat(n)}</span>`, c.stars[n - 1], bst >= n, '')).join('')}
          ${tierRow('DEGENERATE', c.degenerate, btop, ART.degenerateBadge('tierbadge').replace('<svg', '<svg width="20" height="20"'), 'deg')}
        </div>
        ${this.ghost.has(c) ? '<p class="note tag">GHOST ON</p>' : ''}
      </div></div>
      <div class="pfoot"><button class="btn primary" data-act="start" ${lock ? 'disabled' : ''}>${lock ? starLock(lock) : 'Start run'}</button><button class="btn" data-act="garage">Garage</button><button class="btn" data-act="back" data-to="courses" data-back>Back</button></div></div>`;
  }

  // ------------------------------------------------------------------ the downhill duel (js/duel/duelui.js runs it)
  // (12-01 later: the foe's box on its map's course card went with the duel button: the boss card on the list is the one way in)
  legRows(L, who) {
    const sg = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toLocaleString('en-US');
    // 12-01 (ruling 63): what each banked for the road it held ahead, and the most either way
    return `<span>Your lead, held</span><span>+${L.you.toLocaleString('en-US')}</span><span>${esc(who)}'s lead, held</span><span>−${L.rival.toLocaleString('en-US')}</span>
      <span>Furthest ahead / behind</span><span>${Math.max(0, L.best || 0)} m / ${Math.max(0, -(L.worst || 0))} m</span>
      <span>Contact you caused</span><span>${L.contacts}${L.pen ? ' (−' + L.pen.toLocaleString('en-US') + ')' : ''}</span><span><b>Leg</b></span><span class="lscore ${L.score >= 0 ? 'up' : 'down'}">${sg(L.score)}</span>`;
  }
  duelLeg(L, duel) {
    this.clear(); this.name = 'duel-leg'; this.el.classList.add('dim');
    // after leg 1, or after leg 2 when the two are too close to call (day 5: sudden death, led by whoever is behind)
    const D = duel.cfg(), who = esc(D.who), sd = duel.legNo === 2, tot = duel.legs.reduce((a, l) => a + l.score, 0), lead = sd && tot < 0;
    const n = (v) => Math.abs(v).toLocaleString('en-US');
    const note = !sd
      ? `${L.score >= 0 ? `Up ${n(L.score)}.` : `${who} up ${n(L.score)}.`} Now you chase. Door to door.`
      : tot > 0 ? `Only ${n(tot)} in it. Too close to call. ${who} leads, you chase.`
      : tot < 0 ? `Only ${n(tot)} in it. Too close to call. You lead.`
      : `Dead level. Too close to call. ${who} leads, you chase.`;
    this.el.innerHTML = `<div class="sheet panel duelleg fp"><div class="kicker">${esc(this.g.course.name)} &middot; DOWNHILL DUEL &middot; LEG ${duel.legNo}</div>${ART.title(sd ? 'ONE MORE TIME' : 'LEG 1')}
      <div class="pbody"><div class="stats">${this.legRows(L, D.who)}</div>
      <p class="note">${note}</p></div>
      <div class="pfoot"><button class="btn primary" data-act="duel-next">${!sd ? 'Leg 2: chase' : lead ? 'One more time: lead' : 'One more time: chase'}</button>${duel.slips ? this.quitHold(duel) : '<button class="btn" data-act="quit" data-back>Give up</button>'}</div></div>`;
    if (duel.slips) this.bindQuit();
  }
  // 12-01 (ruling 55): with a stake on the table, giving up is a held button that says what it costs
  quitHold() { return `<button class="btn hold" data-hold="quit" aria-label="Hold to give up the car"><i></i><span>Hold to give up</span><small>${esc(carById(this.g.progress.car).name)} goes</small></button>`; }
  bindQuit() { this.slips.bindHold('quit', () => { const g = this.g; this.duel.cancel(); g.hud.show(false); g.state = 'title'; this.slips.lose('quit', () => g.toTitle()); }); }
  duelResult(r) {
    this.clear(); this.name = 'duel-result'; this.el.classList.add('dim');
    const v = r.verdict, won = v.won, D = r.cfg;
    const sdL = r.legs[2], how = v.chased ? (won ? `Got by ${esc(D.who)} and stayed there. Five seconds of it.` : `${esc(D.who)} got by and stayed there. Five seconds of it.`) : v.outright ? (won ? `You got ${RULES.clear.m} m clear. Won outright, no contest.` : `${esc(D.who)} got ${RULES.clear.m} m clear. Gone.`) : sdL ? `Too close to call, so ONE MORE TIME. It went ${sdL.score >= 0 ? 'your way' : `${esc(D.who)}'s way`} by ${Math.abs(sdL.score).toLocaleString('en-US')}.` : `Two legs, ${v.total >= 0 ? '+' : '−'}${Math.abs(v.total).toLocaleString('en-US')} overall.`;
    this.el.innerHTML = `<div class="degflash"></div><div class="results panel duelres fp ${won ? 'won' : 'lost'}"><div class="pbody"><div>
        <div class="kicker">${rivalTag(D.who, 38)}${esc(this.g.course.name)} &middot; V ${esc(D.who)}</div>
        ${ART.title(won ? 'DUEL WON' : 'DUEL LOST', 'rtitle', won ? 'gold' : 'chrome')}
        <p class="blurb">${how} Your record here: ${r.record.won}-${r.record.lost}.</p>
        ${stampsHtml([won && 'duel-won', won && r.slips && r.slips.car && (r.slips.champ ? 'champion' : 'slips')].filter(Boolean))}
        ${r.slips && r.slips.car ? `<div class="slipres ${won ? 'won' : 'lost'}">${ART.carSide(BODIES[bodyOf(r.slips.car)], won ? carById(r.slips.car).paint : r.slips.look.paint, 'carside', 'res' + r.slips.car)}<div>${ART.title(carById(r.slips.car).name, 'slcn', won ? 'gold2' : 'grey')}<span class="num">${won ? '+' : '−'}${fmt(won ? S.prizeValue(r.slips.foe) : r.slips.value)}</span></div></div>` : ''}
        ${r.legs.map((L, i) => `<div class="kicker" style="margin-top:0.6rem">${i === 2 ? 'ONE MORE TIME' : 'LEG ' + (i + 1)} &middot; ${L.playerLeads ? 'YOU LED' : 'YOU CHASED'}${L.outright ? ' &middot; OUTRIGHT' : ''}</div><div class="stats">${this.legRows(L, D.who)}</div>`).join('')}
      </div><div>
        ${r.xp ? xpBlock(r.xp) : ''}${this.g.ach.rowHtml()}
        <div class="kicker">PAYOUT</div>
        <div class="stats pay">${r.pay.lines.map(([l, x]) => `<span>${esc(l)}</span><span>+${x.toLocaleString('en-US')}</span>`).join('')}<span><b>Total</b></span><span class="total num">+${r.pay.total.toLocaleString('en-US')}</span></div>
        <div class="stats" style="margin-top:0.6rem"><span>Credits</span><span class="num" style="color:var(--gold)">${this.g.progress.credits.toLocaleString('en-US')}</span><span>Condition</span><span>${G.condition(this.g.progress)}%</span></div>
      </div></div>
      <div class="pfoot">${G.needsPick(this.g.progress) ? '<button class="btn primary" data-act="drive">Pick your ride</button>' : `<button class="btn primary" data-act="duel">${!won && r.slips ? SLIP(16) + ' ' : ''}Rematch</button>`}<button class="btn" data-act="back" data-to="courses" data-back>Courses</button><button class="btn" data-act="garage">Garage</button>${this.menuBtn()}</div></div>`;
    const flash = this.el.querySelector('.degflash');
    const go = () => { if (this.name !== 'duel-result') return; if (won) { flash.classList.add('go'); this.g.sound.ui('degenerate'); } else this.g.sound.ui('wipe'); };
    const id = setTimeout(go, still() ? 0 : 450); (this.resTs ||= []).push(id);
    slamStamps(this, this.el, 450);
    this.g.ach.fillRow(this.el, still() ? 0 : 1500);
    if (r.xp) { this.share.prepare(this.g.progress); this.xpThen(r.xp, 450 + 380 * this.el.querySelectorAll('.stamps .stamp').length + 250); }
  }

  // ------------------------------------------------------------------ the garage
  garage() {
    const again = this.name === 'garage' || this.name === 'tuning'; this.clear(ROOMS.includes(this.name)); this.name = 'garage';
    const g = this.g, p = g.progress, tab = this.garageTab;
    // the car you drive on the stage; a part tapped on the Performance tab is previewed on the bars, a look on the car
    this.view = p.car; this.listKey = tab;
    if (tab !== 'perf') this.preview = null;
    if (tab !== 'looks') this.wear = null;
    const car = carById(p.car), st = G.carState(p), cond = G.condition(p);
    g.stageCar(p.car, this.wear);
    let list = '';
    if (tab === 'perf') {
      const rc = G.repairCost(p), pc = G.patchCost(p);
      // 12-02 (Evrtek: the menus "too busy"; show, don't explain): the condition row is the car drawn by its damage, the
      // figure and the two repairs; each part says what it does as the bars would move (+n HANDLING), worked out a few a frame
      // after the list is up (each is a drive in the physics) and kept; its sentence is the row's tooltip
      const fx = this.fxFor(p);
      list += `<div class="repair">${ART.conditionCar(st.damage, 44, 80)}<div><b class="${cond < 100 ? 'hurt' : ''}">Condition ${cond}%</b>
        ${cond < 100 ? `<div class="rb"><button class="btn small cyan" data-act="repair" data-patch="0" ${p.credits < rc ? 'disabled' : ''}>Full repair ${fmt(rc)}</button><button class="btn small" data-act="repair" data-patch="1" ${p.credits < pc ? 'disabled' : ''}>Patch up ${fmt(pc)}</button></div>` : ''}</div></div>`;
      // 12-03 (ruling 67; the review's m4, the first visit a wall of padlocks): the parts a player can fit (or save for) first, one
      // row each; the ones a level still holds back folded into one strip of small tiles under them, the soonest first (a tap
      // still previews one on the bars). A shortfall reads as one: −700, not NEED 700
      const held = [];
      for (const c of CATEGORIES) {
        const max = G.maxLevel(p.car, c.id); if (!max) continue;
        const lv = st.levels[c.id], nxt = G.nextLevel(p, c.id), price = nxt ? G.levelPrice(p.car, c.id, nxt) : 0;
        const named = (L) => (L && c.id === 'induction' ? Object.assign({}, L, { name: car.induction.name, blurb: car.induction.kind === 'super' ? 'A supercharger. 25% more power the moment you floor it, no waiting for boost.' : L.blurb }) : L);
        const lvl = named(nxt ? c.levels[nxt - 1] : null), have = named(c.levels[Math.min(lv, max) - 1]);
        const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
        // the whole row previews its next level on the bars (locked by level or money too); buying stays on the button
        const lock = nxt && G.partLocked(p, c.id, nxt);
        if (lock) { const n = G.partLevel(c.id, nxt), nm = esc(lvl.name); held.push({ n, html: `<div class="part mini ${this.preview === c.id ? 'on' : ''}" data-act="part" data-cat="${c.id}" title="${esc(lvl.blurb)}" role="button" aria-label="${nm}, level ${n}">${ART.partArt(c.id === 'induction' && car.induction.kind === 'super' ? 'super' : c.art)}<b>${nm}</b><span class="btn small lockchip">${levelLock(n)}</span></div>` }); continue; }
        list += `<div class="part ${c.band === 'big' ? 'big' : ''} ${nxt ? 'tappable' : ''} ${this.preview === c.id ? 'on' : ''}" ${nxt ? `data-act="part" data-cat="${c.id}"` : ''} title="${esc(lvl ? lvl.blurb : have.blurb)}">${ART.partArt(c.id === 'induction' && car.induction.kind === 'super' ? 'super' : c.art)}
          <div><h3>${esc(lvl ? lvl.name : have.name)}</h3>${nxt ? `<p class="pfx" data-fx="${c.id}">${fx.has(c.id) ? fx.get(c.id) : ''}</p>` : ''}<div class="pips">${pips}</div></div>
          <div class="price">${lvl ? (lock ? `<span class="num">${fmt(price)}</span><br><span class="btn small lockchip">${levelLock(G.partLevel(c.id, nxt))}</span>` : `<span class="num">${fmt(price)}</span><br><button class="btn small ${p.credits >= price ? 'primary' : ''}" data-act="buy" data-cat="${c.id}" ${p.credits < price ? 'disabled' : ''}>${p.credits >= price ? 'Fit' : '−' + fmt(price - p.credits)}</button>`) : '<span class="maxed">MAXED</span>'}</div></div>`;
      }
      if (held.length) list += `<div class="plocks">${held.sort((a, b) => a.n - b.n).map((h) => h.html).join('')}</div>`;
    } else {
      for (const c of COSMETICS) {
        const opts = c.options.slice(0, carById(p.car).levels[c.id] || c.options.length);
        const tid = this.wear && this.wear[c.id], tr = tid && opts.find((o) => o.id === tid), tp = tr ? G.cosmeticPrice(p.car, c.id, tid) : 0, shown = tr || opts.find((o) => o.id === st.pick[c.id]);
        list += `<div class="part look">${ART.partArt(c.art)}<div><h3>${esc(c.name)}${shown ? ` <small>${esc(shown.name)}</small>` : ''}</h3><div class="swatches">${opts.map((o) => {
          const owned = st.owned[c.id].includes(o.id), on = st.pick[c.id] === o.id, price = G.cosmeticPrice(p.car, c.id, o.id);
          const bg = c.id === 'paint' ? (o.value || car.paint) : c.id === 'smoke' ? o.value : c.id === 'glow' ? (o.value || '#222') : '#1a1030';
          const label = c.id === 'rims' ? o.name.split(' ')[0] : '';
          return `<button class="sw ${on ? 'on' : ''} ${tid === o.id ? 'try' : ''}" style="background:${bg}" title="${esc(o.name)}" aria-label="${esc(o.name)}" data-act="cos" data-cos="${c.id}" data-opt="${o.id}">${label}${owned ? '' : `<span class="tag">${fmt(price)}</span>`}</button>`;
        }).join('')}</div></div><div class="price">${tr ? `<span class="num">${fmt(tp)}</span><br><button class="btn small ${p.credits >= tp ? 'primary' : ''}" data-act="buycos" data-cos="${c.id}" data-opt="${tid}" ${p.credits < tp ? 'disabled' : ''}>${p.credits >= tp ? 'Buy' : '−' + fmt(tp - p.credits)}</button>` : ''}</div></div>`;
      }
    }
    const now = G.bars(p, p.car), next = this.preview ? G.bars(p, p.car, { cat: this.preview }) : null;
    const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">CONDITION ${cond}%</span><span class="chip">RATING ${G.rating(p)}</span>`;
    // your cars, when you own more than one (a tap brings one out), and tuning's button
    const cars = p.garage.length < 2 ? '' : CARS.concat(PRIZES).filter((c) => G.ownsCar(p, c.id)).map((c) => `<button class="gcar ${c.id === p.car ? 'cur' : ''} ${c.prize ? 'one' : ''}" data-act="drivecar" data-car="${c.id}" aria-label="${esc(c.name)}" title="${esc(c.name)}">${ART.carSide(BODIES[bodyOf(c.id)] || BODIES.kestrel, G.looksOf(p, c.id).paint, 'carside', 'g-' + c.id)}</button>`).join('');
    this.room('garage', car, chips, barsHtml(now, next, 'gbars'), `${this.roomWays()}<div class="gcars">${cars}</div><button class="btn cyan tunebtn" data-act="tuning">${TUNE_ICON}<span>Tuning</span></button>`,
      `${ART.title('GARAGE')}${levelRow(p, { hex: 26 })}${this.creditsHtml()}`,
      `<div class="tabs"><button class="tab ${tab === 'perf' ? 'on' : ''}" data-act="tab" data-tab="perf">Performance</button><button class="tab ${tab === 'looks' ? 'on' : ''}" data-act="tab" data-tab="looks">Looks</button></div>`, list, again);
    const strip = this.el.querySelector('.gcars'), cur = strip.querySelector('.cur');
    if (cur) strip.scrollLeft = cur.offsetLeft - strip.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
    if (tab === 'perf') this.partFx(p);
  }
  // 12-02: what each part's next level does to the four bars, as chips (the two biggest moves), kept per car and state so a
  // redraw shows them at once. Each is a drive or two in the physics (js/stats.js: about 5 to 20 ms on a computer, several
  // times that on a slow phone) and cannot be cut in half, so they are worked out only while nobody is pressing anything
  // (0.6 s quiet), one at a time, and left the moment a finger, a key or a pad button goes down: a tap never waits behind
  // more than the one under way (tools/test/menutaps.mjs phone --cpu 4: 0.76 s on the first tap in the garage without this)
  fxFor(p) {
    const st = G.carState(p), key = JSON.stringify([p.car, st.levels, st.damage, st.setup]);
    if (!this.fx || this.fx.key !== key) this.fx = { key, chips: new Map() };
    return this.fx.chips;
  }
  partFx(p) {
    const token = (this.fxTok = (this.fxTok || 0) + 1), memo = this.fxFor(p);
    const todo = [...this.el.querySelectorAll('.pfx[data-fx]')].filter((e) => !memo.has(e.dataset.fx));
    if (!todo.length) return;
    if (!this.fxIn) { this.fxIn = true; for (const t of ['pointerdown', 'touchstart', 'keydown']) addEventListener(t, () => { this.inputAt = performance.now(); }, { capture: true, passive: true }); }
    this.inputAt = performance.now(); // the tap that opened the garage counts
    const quiet = () => performance.now() - (this.inputAt || 0) > 600;
    const chip = (now, next) => BARS.map(({ id, name }) => ({ name, n: Math.round(next[id] - now[id]) })).filter((x) => x.n).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, 2)
      .map((x) => `<b class="fx ${x.n > 0 ? 'up' : 'down'}">${x.n > 0 ? '+' : '−'}${Math.abs(x.n)}<small>${x.name}</small></b>`).join('');
    const step = () => {
      if (token !== this.fxTok || this.name !== 'garage') return; // moved on, or drawn again
      if (quiet()) {
        const el = todo.shift(), cat = el.dataset.fx;
        if (!memo.has(cat)) memo.set(cat, chip(G.bars(p, p.car), G.bars(p, p.car, { cat })));
        if (el.isConnected) el.innerHTML = memo.get(cat);
      }
      if (todo.length) setTimeout(step, quiet() ? 40 : 200);
    };
    setTimeout(step, 650);
  }
  // the room's screens, drawn the same: the stage (the car's name, class, chips, bars; its foot) and the panel (head, what
  // stands under it, the list, where it was if it is drawn again)
  room(kind, car, chips, bars, foot, head, under, list, again) {
    this.el.innerHTML = `<div class="garage${again ? ' again' : ''}" data-room="${kind}">
      <div class="gstage">
        <div class="ginfo"><div class="gname">${ART.title(car.name, 'carname')}${CB.badge(car.type, 26)}</div><div class="chips">${chips}</div>
          ${bars}</div>
        <div class="gfoot">${foot}</div>
      </div>
      <div class="gpanel panel">
        <div class="ghead">${head}</div>
        ${under}
        <div class="glist">${list}</div>
      </div></div>`;
    if (again && this.listTops && this.listTops[this.listKey] != null) { const L = this.el.querySelector('.glist'); if (L) L.scrollTop = this.listTops[this.listKey]; }
  }
  menuBtn() { return `<button class="icon-btn homebtn" data-act="title" aria-label="Menu" title="Menu">${HOME}</button>`; } // 12-02
  creditsHtml() { return `<div class="credits num">${fmt(this.g.progress.credits)}<small>CREDITS</small></div>`; }
  // 12-13 (ruling 80, Evrtek: "we should not call this a 'back' and it should not go to the last race you did"): the garage and
  // the car shop have two ways out, named for where they go: the world (Esc and a pad's B too), and the courses of the zone you
  // are in: the one last opened or raced, after a fresh start the last course's, for a new career the first
  roomWays() { return '<button class="btn" data-act="worlds" data-back>World</button><button class="btn primary" data-act="goracing">Go racing</button>'; }
  zone() { const c = this.lastCourse(); return this.region || (c ? c.region : REGIONS[0].id); }
  // a row brought to the middle of the list
  toMiddle(sel) { const L = this.el.querySelector('.glist'), r = L && L.querySelector(sel); if (!r) return; const a = L.getBoundingClientRect(), b = r.getBoundingClientRect(); L.scrollTop += (b.top + b.bottom - a.top - a.bottom) / 2; }
  showPart(cat) { this.toMiddle(`.part[data-cat="${cat}"]`); }

  // ------------------------------------------------------------------ 11-30 (ruling 53): the car shop
  // every car, by class; a tap puts it on the stage (owned or not, locked or not), its bars against the car you drive; the
  // price column buys, wears its lock chip (LV n and the price), or sells (asked once more: SURE? and, for the car you
  // drive, the one you would drive instead)
  shop() {
    const again = this.name === 'shop'; this.clear(ROOMS.includes(this.name)); this.name = 'shop'; this.listKey = 'shop';
    const g = this.g, p = g.progress, jump = !again && !!this.view;
    if (!CARS.concat(PRIZES).some((c) => c.id === this.view)) this.view = p.car;
    const vid = this.view, car = carById(vid), own = G.ownsCar(p, vid);
    g.stageCar(vid);
    let list = '';
    for (const k of CLASSES) {
      list += `<div class="clshead">${CB.badge(k.id, 22)}</div>`;
      // 12-01 (ruling 55): a foe's one-off you won stands with its class (never for sale: yours, or not there)
      for (const c of CARS.filter((x) => x.type === k.id).concat(PRIZES.filter((x) => x.type === k.id && G.ownsCar(p, x.id)))) {
        const mine = G.ownsCar(p, c.id), cur = p.car === c.id, r0 = c.rating[0], r1 = c.rating[1], gated = G.carLocked(p, c.id), ask = this.sellAsk === c.id;
        const act = mine
          ? `<span class="maxed">${ask && cur ? 'DRIVE ' + esc(carById(G.nextDrive(p, c.id)).name) : cur ? 'DRIVING' : 'OWNED'}</span>${G.canSell(p, c.id) ? `<br><button class="btn small sell ${ask ? 'primary' : ''}" data-act="sellcar" data-car="${c.id}">${ask ? 'Sure?' : 'Sell'} <b class="num">${fmt(G.saleValue(p, c.id))}</b></button>` : ''}`
          : gated ? `<span class="num">${fmt(c.price)}</span><br><span class="btn small lockchip">${levelLock(G.carLevel(c.id))}</span>`
          : `<span class="num">${fmt(c.price)}</span><br><button class="btn small ${p.credits >= c.price ? 'primary' : ''}" data-act="buycar" data-car="${c.id}" ${p.credits < c.price ? 'disabled' : ''}>${p.credits >= c.price ? 'Buy' : '−' + fmt(c.price - p.credits)}</button>`;
        list += `<div class="carcard tappable ${cur ? 'cur' : ''} ${mine ? '' : 'locked'} ${vid === c.id ? 'view' : ''}" data-act="view" data-car="${c.id}">${gated ? carBadge(c.id, true) : ART.carSide(BODIES[bodyOf(c.id)] || BODIES.kestrel, mine ? G.looksOf(p, c.id).paint : c.paint, 'carside', c.id)}
            <div>${ART.title(c.name)}<div class="meta">${CB.badge(c.type, 16, gated ? 'dim' : '')}${c.prize ? `<span class="chip one">ONE OF ONE</span>` : ''}<span>${esc(c.engine.toUpperCase())} &middot; <span class="nw">RATING ${mine ? G.rating(p, c.id) : r0}</span> &middot; <span class="nw">MAX ${r1}</span></span></div>
              <div class="rbar"><i style="left:${r0}%;width:${r1 - r0}%"></i></div><span class="chip hand">${esc(c.handling || '')}</span></div>
            <div class="price">${act}</div></div>`;
      }
    }
    const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">RATING ${own ? G.rating(p, vid) : car.rating[0]}</span><span class="chip">MAX ${car.rating[1]}</span>${vid !== p.car ? `<span class="chip vs">VS ${esc(carById(p.car).name)}</span>` : ''}`;
    this.room('shop', car, chips, barsHtml(G.bars(p, p.car), vid !== p.car ? G.bars(p, vid) : null, 'gbars'), `${this.roomWays()}`,
      `${ART.title('CAR SHOP')}${levelRow(p, { hex: 26 })}${this.creditsHtml()}`, '', list, again);
    if (jump) this.toMiddle('.carcard.view');
  }

  // ------------------------------------------------------------------ 11-30 (ruling 53): tuning
  // the car's setup, five tabs of sliders (data/upgrades.js SETUP): each with its number (a tap on it puts it back in the
  // middle) or, locked, the part that opens it (a tap goes to it); the bars and the readout against the car with every
  // slider in the middle, following the thumb
  tuning() {
    const again = this.name === 'tuning'; this.clear(ROOMS.includes(this.name)); this.name = 'tuning'; this.listKey = 'tuning';
    const g = this.g, p = g.progress, car = carById(p.car), st = G.carState(p);
    this.view = p.car; this.wear = null; this.preview = null; g.stageCar(p.car);
    if (!again) this.tuneBase = this.tuneMiddle();
    const list = SETUP.filter((k) => k.tab === this.tuneTab).map((k) => {
      const r = G.setupRange(st, p.car, k), v = st.setup[k.id] || 0, n = G.setupNeed(p.car, k);
      if (!r) return `<button class="part tsl shut" data-act="togarage" data-cat="${n[0]}"><span class="tn">${esc(k.name)}</span><span class="tlock">${EM.lock(15)}${esc(category(n[0]).levels[n[1] - 1].name)}</span></button>`;
      return `<div class="part tsl"><span class="tn">${esc(k.name)}</span><span class="tr"><input type="range" min="${-r}" max="${r}" step="0.1" value="${v}" data-setup="${k.id}" aria-label="${esc(k.name)}"><small><span>${esc(k.lo)}</span><span>${esc(k.hi)}</span></small></span><button class="tv num ${v ? 'set' : ''}" data-act="setup-zero" data-id="${k.id}" aria-label="Reset">${ZERO_ICON}<b>${setupFig(v)}</b></button></div>`;
    }).join('');
    const chips = `<span class="chip">${esc(car.engine.toUpperCase())}</span><span class="chip">RATING ${G.rating(p)}</span>`;
    this.room('tuning', car, chips, this.tuneBars(), `<button class="btn back" data-act="togarage" data-back>Back</button><div class="treads">${this.readsHtml()}</div>`,
      `${ART.title('TUNING')}<button class="btn small" data-act="setup-reset">Reset all</button>`,
      `<div class="tabs ttabs">${SETUP_TABS.map((t) => `<button class="tab ${t.id === this.tuneTab ? 'on' : ''} ${SETUP.some((k) => k.tab === t.id && st.setup[k.id] && G.setupRange(st, p.car, k)) ? 'set' : ''}" data-act="ttab" data-tab="${t.id}">${esc(t.name)}</button>`).join('')}</div>`, list, false);
    this.tuneReads();
  }
  // the same car with every slider in the middle: its bars, its tune and (as they are worked out) its readout
  tuneMiddle() {
    const p = this.g.progress, q = Object.assign({}, p, { cars: Object.assign({}, p.cars, { [p.car]: Object.assign({}, G.carState(p), { setup: {} }) }) });
    return { bars: G.bars(q, p.car), T: G.tuneFor(q, p.car), reads: {} };
  }
  tuneBars() { const st = G.carState(this.g.progress), on = SETUP.some((k) => st.setup[k.id]); return barsHtml(this.tuneBase.bars, on ? G.bars(this.g.progress) : null, 'gbars'); }
  // a slider moved (no redraw: the thumb keeps its grip): its number, then the bars and the readout
  tuneSlid(input) {
    const b = input.closest('.tsl').querySelector('.tv'), v = Number(input.value);
    b.classList.toggle('set', !!v); b.querySelector('b').textContent = setupFig(v);
    const tab = this.el.querySelector('.ttabs .on'), st = G.carState(this.g.progress); if (tab) tab.classList.toggle('set', SETUP.some((k) => k.tab === this.tuneTab && st.setup[k.id]));
    this.tuneReads(true);
  }
  // the readout, a figure a frame (each is a drive in the physics), so the thumb never waits on it; bars: the bars first
  readsHtml() {
    const now = this.reads || {}, base = this.tuneBase.reads;
    return TF.readsFor(this.tuneTab).map((f) => {
      const v = now[f.id], b = base[f.id], d = v != null && b != null ? Number(v.toFixed(f.dp)) - Number(b.toFixed(f.dp)) : 0, cls = Math.abs(d) < 1e-9 ? '' : d * f.good > 0 ? 'up' : 'down';
      return `<span class="tread ${cls}" data-f="${f.id}"><i>${f.name}</i><b class="num">${v == null ? '&ndash;' : v.toFixed(f.dp)}</b><small class="num">${cls ? (d > 0 ? '+' : '\u2212') + Math.abs(d).toFixed(f.dp) : f.unit}</small></span>`;
    }).join('');
  }
  tuneReads(bars = false) {
    const token = (this.tuneTok = (this.tuneTok || 0) + 1), T = G.tuneFor(this.g.progress), base = this.tuneBase, jobs = [];
    if (bars) jobs.push(() => { const el = this.el.querySelector('.gbars'); if (el) el.outerHTML = this.tuneBars(); });
    else this.reads = {};
    const work = (f, tune, put) => (f.steps ? f.steps(tune) : [() => f.of(tune)]).forEach((run, i, all) => jobs.push(() => { const v = run(); if (i === all.length - 1) put(v); }));
    for (const f of TF.readsFor(this.tuneTab)) { if (base.reads[f.id] == null) work(f, base.T, (v) => { base.reads[f.id] = v; }); work(f, T, (v) => { (this.reads ||= {})[f.id] = v; }); }
    const step = () => {
      if (token !== this.tuneTok || this.name !== 'tuning') return; // moved on, or moved again
      const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 5) jobs.shift()();
      const el = this.el.querySelector('.treads'); if (el) el.innerHTML = this.readsHtml();
      if (jobs.length) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ------------------------------------------------------------------ 11-28, PICK YOUR RIDE (a new profile, before its first race)
  // the first time, the three bodies are built under the loading screen (as a car brought out of the garage is)
  openPick(next) {
    const go = async () => { this.pickRide(next); this.g.enterPick(); };
    if (this.g.pickMeshes) { go(); return; }
    return this.busyWith('pick:', () => this.g.busy('Rolling out the starters', go));
  }
  // Kalakar's header; the three starters side by side, each turning on the stage above its column (main.js pickCam lines
  // them up), its name, its class badge, its four bars (stock). One tap on a column picks it, free. No sentences.
  // (12-03, the new-player review M8: the easy one wears its feel's first words beside its badge, FORGIVES A LOT)
  pickRide(next = 'courses') {
    this.clear(); this.name = 'pick'; this.pickNext = next;
    this.el.innerHTML = `<div class="pick"><div class="phead"><img class="pyr" src="${stamped('art/pick/pick-your-ride.svg')}" alt="PICK YOUR RIDE" draggable="false"></div>
      <div class="pcols">${STARTERS.map((c) => `<button class="pcol" data-act="pickride" data-car="${c.id}" aria-label="${esc(c.name)}"><span class="pstage"></span>
        <span class="pinfo"><span class="pname">${ART.title(c.name, 'pnt')}</span><span class="pcls">${CB.badge(c.type, 24)}${c.easy ? `<span class="peasy">${esc(c.feel.split('.')[0].toUpperCase())}</span>` : ''}</span>${barsHtml(G.bars(this.g.progress, c.id), null, 'pbars')}</span></button>`).join('')}</div>
      <button class="btn back pback" data-act="pickback" data-back>Back</button></div>`;
  }

  // ------------------------------------------------------------------ settings
  settings(from) {
    this.clear(); this.name = 'settings'; this.from = from; this.el.classList.add('dim');
    const g = this.g, s = this.g.settings, touch = this.g.input.touch;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(s[key] ?? (key === 'ghost' ? true : '')) === String(v) ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${v}">${l}</button>`).join('')}</div>`;
    const P = this.g.input.press;
    // 12-03 (ruling 67; the new-player review's M7: "settings: one 2-4 word caption per option, the long text behind an (i)")
    let ni = 0; const info = (cap, long) => { const i = ni++; return `<div class="note cap">${cap}<button class="ib" data-act="info" data-i="${i}" aria-label="More" aria-expanded="false">i</button></div><div class="note more" data-i="${i}" hidden>${long}</div>`; };
    this.el.innerHTML = `<div class="sheet panel fp">${ART.title('SETTINGS')}<div class="pbody">
      ${activeSlot() ? `<div class="opt"><label>Name</label><div><div class="namerow"><label class="namebox small">${this.nameInput(g.progress.name || '', 'NO NAME')}</label><button class="btn small" data-act="namesave" disabled>Save</button></div><div class="nsign small" aria-hidden="true"></div><div class="nmsg" role="status" aria-live="polite"></div></div></div>` : ''}<!-- 11-28 (6): the loaded slot's name -->
      ${touch ? `<div class="opt"><label>Throttle</label><div>${seg('throttle', [['buttons', 'Gas &amp; brake'], ['slider', 'Slider'], ['pressure', 'More thumb']])}
        ${info(s.throttle === 'pressure' ? 'Press harder, more gas' : s.throttle === 'slider' ? 'Thumb up, more gas' : 'Flat out or nothing', s.throttle === 'pressure' ? 'Press harder, or mash more thumb on it, for more gas. The gauge by the pad shows what your phone is reading. ' + (P.forceSeen ? 'This phone reads real pressure. Nice.' : P.radiusSeen ? 'This phone only reads how much thumb is down. Roll more thumb onto the pad.' : 'Nothing read yet. Give the pad a squeeze in a run.') : s.throttle === 'slider' ? 'Thumb up the bar for more gas. Let go to lift.' : 'Hold GAS. It\'s flat out or nothing.')}</div></div>
      <div class="opt"><label>Steering</label><div>${seg('steer', [['stick', 'Thumb stick'], ['tilt', 'Tilt']])}${s.steer === 'tilt' ? '<div class="row-btns"><button class="btn small" data-act="tilt-centre">Centre tilt here</button></div>' + info('Steer with the phone', 'Steer with the whole phone, like a wheel. It re-centres at the start of every run.') : ''}</div></div>
      ${s.throttle === 'pressure' ? `<div class="opt"><label>Pressure from</label>${seg('pressure', [['auto', 'Auto'], ['force', 'Force'], ['area', 'Contact size'], ['position', 'Thumb height']])}</div>` : ''}` : ''}
      <div class="opt"><label>Quality</label><div>${seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']].concat(touch ? [] : [['ultra', 'Ultra']]))}${info('Auto holds 60 fps', 'Auto starts High on a computer and Medium on a phone, then trims resolution, down to Low if it must, to hold 60 frames a second.' + (touch ? '' : ' Ultra is for a strong graphics card: a sharper picture, finer glow and reflections. Auto only picks it when it has measured room to spare.'))}</div></div>
      ${(() => { const v = g.reflectMode ? g.reflectMode() : 'off'; return `<div class="opt"><label>Car reflections</label><div><div class="seg">${[['off', 'Off'], ['course', 'Course'], ['live', 'Live']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="reflect" data-val="${k}">${l}</button>`).join('')}</div>${info('Off runs fastest', 'Live puts the street lamps sliding over the paint and glass as you go. Course paints in the view from the start line, easier on an old phone. Off is bare paint. Live by default on Medium and High, Course on Low.')}</div></div>`; })()}<!-- 11-26 -->
      ${(() => { const v = s.world === 'classic' ? 'classic' : 'full'; return `<div class="opt"><label>World detail</label><div><div class="seg">${[['classic', 'Classic'], ['full', 'Full']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="world" data-val="${k}">${l}</button>`).join('')}</div>${info('Full: more on the roadside', 'Full brings beat-up roads, better light, moving clouds and more junk at the roadside, some of it moving. Classic is the old look. Low quality gets a lighter Full.')}</div></div>`; })()}<!-- 11-26 (graphics uplift part 2) -->
      <div class="opt"><label>Sound</label><div>${seg('sound', [[true, 'On'], [false, 'Off']])}<div class="vols">${[['master', 'Everything'], ['music', 'Music'], ['sfx', 'Car and effects']].map(([ch, n]) => `<label class="sl"><span>${n}</span><input type="range" min="0" max="1" step="0.05" value="${(s.vol && s.vol[ch] != null) ? s.vol[ch] : 0.8}" data-vol="${ch}" aria-label="${n} volume"></label>`).join('')}</div></div></div>
      ${(() => { const v = s.engineSound === 'classic' || s.engineSound === 'recorded' || s.engineSound === 'new' ? s.engineSound : 'newplus'; return `<div class="opt"><label>Engine sound</label><div><div class="seg">${[['newplus', 'New+'], ['new', 'New'], ['recorded', 'Recorded'], ['classic', 'Classic']].map(([k, l]) => `<button class="${v === k ? 'on' : ''}" data-act="set" data-key="engineSound" data-val="${k}">${l}</button>`).join('')}</div>${info('New+ is the fullest', "New+ is New with the intake and the engine's guts in it too, every tire on its own voice, and the walls, tunnels and city throwing it back. New builds each engine from its firing pulses and its pipes. Recorded is real engine and tire tape, KESTREL only. Classic is the original sound.")}</div></div>`; })()}<!-- 11-17, 11-18, 11-26 (3) (sound builder) -->
      <div class="opt"><label>Tire smoke</label><div>${seg('smoke', [['full', 'Full'], ['less', 'Less'], ['min', 'Light']])}${info('Light: easier on phones', 'Less smoke is easier on an old phone. It is also less fun.')}</div></div>
      <div class="opt"><label>Zone colours</label><div>${seg('palette', [['neon', 'Cyan and pink'], ['safe', 'Blue and amber']])}${info('Blue and amber: colour-blind safe', 'Blue and amber stay apart for the common kinds of colour blindness.')}</div></div>
      <div class="opt"><label>Ghost</label><div>${seg('ghost', [[true, 'On'], [false, 'Off']])}${info('Race your best run', 'Your best run on each course rides along, see-through. Something to beat.')}</div></div>
      ${activeSlot() ? `<div class="opt"><label>Tips</label><div><button class="btn small" data-act="tips-again" ${this.tips.fresh ? 'disabled' : ''}>${this.tips.fresh ? 'The basics come first next race' : 'Show the tips again'}</button>${info('Back to the basics', 'A tip shows while each race loads. Hit this to start over from the basics.')}</div></div>` : ''}
      <div class="opt"><label>FPS readout</label>${seg('fps', [[true, 'On'], [false, 'Off']])}</div>
      ${!touch ? `<div class="opt"><label>Keys</label><div class="keys"><div class="keymap">${ACTIONS.map(([a, n]) => `<span>${n}</span><button class="btn small" data-act="rebind" data-a="${a}">${keyName(g.input.keysFor(a)[0])}</button>`).join('')}</div><div class="note cap"><button class="btn small" data-act="keys-reset">Reset keys</button></div>${info('Arrows always drive', 'The arrows, E (nitrous), P (pause) and Shift (reset) always work too. A gamepad works too: left stick, triggers, A handbrake, B nitrous, Y reset.')}</div></div>` : ''}
      ${activeSlot() ? '<div class="opt"><label>Progress</label><div><button class="btn small" data-act="reset-progress">Erase my progress</button></div></div>' : ''}</div>
      <div class="pfoot"><button class="btn primary" data-act="back" data-to="${from}" data-back>Done</button></div></div>`;
    if (activeSlot()) this.nameLive(); // 11-28 (6)
  }

  // ------------------------------------------------------------------ pause
  pause() {
    this.clear(); this.name = 'pause'; this.el.classList.add('dim');
    // 11-16 (fit): two by two on a short screen; full screen beside the title where the browser allows it
    this.el.innerHTML = `<div class="pause panel"><div class="phead"><button class="icon-btn achbtn" data-act="ach" data-from="pause" aria-label="Achievements">${TROPHY}</button>${ART.title('PAUSED')}${fsButton()}</div>
      <div class="pbtns"><button class="btn primary" data-act="resume" data-back>Resume</button>${this.duel.active && this.duel.slips ? '' : '<button class="btn" data-act="restart">Restart</button>'}
      <button class="btn" data-act="settings" data-from="pause">Settings</button>${this.duel.active && this.duel.slips ? this.quitHold() : '<button class="btn" data-act="quit">Quit to menu</button>'}</div>
      ${testLabel() ? `<div class="pver"><span class="testbuild">${testLabel()}</span></div>` : ''}</div>`;
    if (this.duel.active && this.duel.slips) this.bindQuit();
  }

  // ------------------------------------------------------------------ results
  results(r) {
    this.clear(); this.name = 'results'; this.el.classList.add('dim');
    const g = this.g, c = g.course, p = g.progress;
    const ghostSaved = this.ghost.end(r);
    const dmg = r.hits.map((h) => G.PART_NAMES[h.part]).filter((v, i, a) => a.indexOf(v) === i).join(', ');
    // 12-02 (Evrtek: the menus "too busy"): the run's numbers as tiles, the number first and a word or two under it (a camera's
    // only when there was one); credits and the car's condition on one line, the car drawn by its damage, what broke named only
    // when something did; the way out to the menu an icon beside Again, Courses and Garage
    const tile = (v, w, cls = '') => `<span class="rtile ${cls}"><b class="num">${v}</b><small>${w}</small></span>`;
    // 12-03 (ruling 67; the new-player review): a finish without a star says FINISHED and how far the first star was (never SENT IT
    // and a FIRST CLEAR stamp over three empty stars); the stamps sit apart; the camera's tile wraps, never cut off; the walls
    // tile names what it counts (a WALL HIT, as the HUD says it)
    const gap = !r.stars && !r.top ? Math.max(1, Math.ceil(c.stars[0] - r.score)) : 0;
    this.el.innerHTML = `<div class="degflash"></div><div class="results panel fp"><div class="pbody">
      <div>
        <div class="kicker">${esc(c.name)}</div>
        ${ART.title(r.top ? 'DEGENERATE RUN' : r.stars >= 3 ? 'THREE STARS' : r.stars ? 'SENT IT' : 'FINISHED', 'rtitle', r.top || r.stars >= 3 ? 'gold' : 'chrome')}
        <div class="score-big num" id="r-score">0</div>
        <div class="bigstars">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${ART.star(false, 46)}<img src="${stamped('art/stamps/stamp-star.svg')}" alt=""></span>`).join('')}${gap ? `<span class="rgap">${EM.star(15)}<b class="num">${fmt(gap)}</b><small>TO GO</small></span>` : ''}</div>
        ${stampsHtml([r.newBest && 'new-best', r.first && r.stars && 'first-clear', r.top && 'degenerate', r.boss && 'boss-down'].filter(Boolean))}
        <div class="rtiles">
          ${tile(fmt(r.stats.bestChain), 'BEST CHAIN')}${tile('&times;' + r.stats.maxMult, 'MULTIPLIER')}${tile(r.stats.links, 'LINKS')}${tile(r.time, 'LAP')}
          ${tile(r.stats.zoneTime.toFixed(1) + '<i>s</i>', 'IN ZONE')}${tile(r.stats.sweetTime.toFixed(1) + '<i>s</i>', 'SWEET SPOT')}${tile(r.stats.walls + (r.stats.wiped ? ` <i class="lost">&minus;${fmt(r.stats.wiped)}</i>` : ''), 'WALL HITS', r.stats.walls ? 'bad' : '')}
          ${r.stats.cams ? tile(`${Math.round(r.stats.camBest)}<i>km/h</i> <i class="won">+${fmt(r.stats.camPts)}</i>`, r.stats.cams > 1 ? 'CAMERAS' : 'CAMERA', 'wrap') : ''}
        </div>
        ${ghostSaved ? '<p class="note tag">NEW GHOST</p>' : ''}
      </div>
      <div>
        ${r.xp ? xpBlock(r.xp) : ''}${this.g.ach.rowHtml()}
        <div class="kicker">PAYOUT</div>
        <div class="stats pay">${r.pay.lines.map(([l, v]) => `<span>${esc(l)}</span><span>+${fmt(v)}</span>`).join('')}<span><b>Total</b></span><span class="total num" id="r-pay">0</span></div>
        <div class="rwallet"><span class="rcred"><b class="num">${fmt(p.credits)}</b><small>CREDITS</small></span><span class="rcond ${dmg ? 'hit' : ''}">${ART.conditionCar(G.carState(p).damage, 16, 29)}<b class="num">${G.condition(p)}%</b>${dmg ? `<small>${esc(dmg.toUpperCase())}</small>` : ''}</span></div>
      </div></div>
      <div class="pfoot"><button class="btn primary" data-act="retry">Again</button><button class="btn" data-act="back" data-to="courses" data-back>Courses</button><button class="btn" data-act="garage">Garage</button>${this.menuBtn()}</div></div>`;
    // the score and the pay count up; then the stars land one by one; then the stamps slam down (DEGENERATE with its flash
    // and fanfare); then the XP counts in, chip by chip, and a level crossed brings the level-up; then whatever the stars
    // opened (a region's splash, the boss's title card)
    const sEl = this.el.querySelector('#r-score'), pEl = this.el.querySelector('#r-pay'), t0 = performance.now(), dur = still() ? 0 : 1100;
    const stars = [...this.el.querySelectorAll('.bigstars .st')], flash = this.el.querySelector('.degflash'), nStamps = this.el.querySelectorAll('.stamps .stamp').length;
    if (r.xp) this.share.prepare(p);
    this.g.ach.fillRow(this.el, still() ? 0 : dur + 900);
    const after = (ms, f) => { const id = setTimeout(() => { if (this.name === 'results') f(); }, still() ? 0 : ms); (this.resTs ||= []).push(id); };
    const tick = (now) => {
      if (this.name !== 'results') return;
      const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      sEl.textContent = fmt(r.score * e); pEl.textContent = '+' + fmt(r.pay.total * e);
      if (k < 1) { requestAnimationFrame(tick); return; }
      stars.forEach((s, i) => after(260 * i, () => { if (i < r.stars) { s.classList.add('lit'); s.querySelector('path').setAttribute('fill', 'url(#gGold)'); this.g.sound.ui('star'); } }));
      const st0 = 260 * Math.max(1, r.stars) + 200;
      slamStamps(this, this.el, st0);
      if (r.top) after(st0 + 380 * [r.newBest, r.first].filter(Boolean).length, () => { flash.classList.add('go'); this.g.sound.ui('degenerate'); });
      if (r.xp) this.xpThen(r.xp, st0 + 380 * nStamps + 250);
    };
    requestAnimationFrame(tick);
  }
  // ------------------------------------------------------------------ 11-27 (4): the XP count, the level-up, what opened
  xpThen(X, at) {
    reveal(this, this.el, X, still() ? 0 : at);
    const done = still() ? 0 : at + 650 + X.steps.length * 570 + 400, name = this.name;
    const id = setTimeout(() => { if (this.name === name) this.openedMoments(X); }, done); (this.resTs ||= []).push(id);
  }
  levelUp(X, L) {
    const p = this.g.progress;
    this.share.prepare(p);
    this.moments.add({ cls: 'lvup', html: levelUpHtml(p, Object.assign({}, X, { L1: L })), ms: 2500, sound: 'levelup', on: (el) => { el.dataset.level = L; } });
  }
  // the bar rolled over another level while the level-up is up: the badge and the number slam again
  levelUpMore(L) {
    const el = this.el.querySelector('.moment.lvup'); if (!el) return;
    const b = el.querySelector('.lvbadge'), t = el.querySelector('.lvtitle'), tier = el.querySelector('.lvtier'), was = Number(el.dataset.level || L - 1);
    el.dataset.level = L; b.innerHTML = rank(L, lvHex()); b.classList.remove('again'); void b.offsetWidth; b.classList.add('again');
    t.innerHTML = ART.title('LEVEL ' + L, 'lvt', 'gold2');
    if (tierOf(L).n !== tierOf(was).n) { const html = ART.title(tierOf(L).name, 'lvtn', 'gold2'); if (tier) tier.innerHTML = html; else t.insertAdjacentHTML('afterend', '<div class="lvtier">' + html + '</div>'); }
  }
  // what the run's stars opened: each region's splash, the boss's title card (fetched now, never at boot)
  openedMoments(X) {
    for (const o of X.opened) {
      if (o.kind === 'region') this.moments.add({ cls: 'splash', html: `<img src="${stamped(`art/regions/splash-${o.id}.svg`)}" alt="">`, ms: 2800, sound: 'star' });
      const f = o.kind === 'course' && o.id !== 'cloudbreak-crown' && foeOn(o.id); // 12-01: a world's last map: its foe looks up
      if (f) this.moments.add({ cls: 'foecall', html: `<div class="fcbox" style="--c1:${f.c1};--c2:${f.c2}">${portraitHtml(f, 'fport')}<div>${ART.title(o.name, 'fcc', 'chrome')}${SlipsUI.who(f, 'fcw')}</div>${SLIP(44)}</div>`, ms: 3000, sound: 'degenerate' });
      else if (o.kind === 'course') this.moments.add({ cls: 'boss', html: `<img src="${stamped(`art/boss/boss-cloudbreak-crown-${innerWidth * (devicePixelRatio || 1) > 1400 ? 1920 : 1280}.webp`)}" alt="">`, ms: 3200, sound: 'degenerate' });
    }
  }
  toast(msg) {
    const old = this.el.querySelector('.toast'); if (old) old.remove();
    this.el.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(msg)}</div>`);
    clearTimeout(this.toastT); this.toastT = setTimeout(() => { const t = this.el.querySelector('.toast'); if (t) t.remove(); }, 2400);
  }
}
