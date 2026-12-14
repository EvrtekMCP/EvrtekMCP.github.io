// DEGEN DRIFT: racing for slips on screen (12-01, ruling 55). The rules are js/duel/slips.js; the race is js/duel/duelui.js. Here:
// the table (your car, theirs, what each counts for, hold to race), the foe's intro (a freeze-frame: streaks, the figure
// slamming in, the name landing in two blows, its title, its line shouted on a plate, its car; under three seconds, a tap
// sends it off; the lettering is js/duel/foetype.js, asked for here and never at boot), what happens to the car
// after (theirs rolls in, or yours is driven away), and the ending. Pictures and numbers;
// the only sentences are the foe's own lines and the one short warning on a hold button.
import * as G from '../garage.js?v=1.3.2-garage1';
import * as S from './slips.js?v=1.3.2-garage1';
import * as ART from '../art.js?v=1.3.2-garage1';
import * as EM from '../emblems.js?v=1.3.2-garage1';
import * as CB from '../classbadges.js?v=1.3.2-garage1';
import { BODIES } from '../carbodies.js?v=1.3.2-garage1';
import { CATEGORIES } from '../data/upgrades.js?v=1.3.2-garage1';
import { carById, bodyOf } from '../data/cars.js?v=1.3.2-garage1';
import { FOES, foeById } from '../data/foes.js?v=1.3.2-garage1';
import { COURSES, STAR_MAX } from '../courses/index.js?v=1.3.2-garage1';
import { heroHtml, portraitHtml } from './foeart.js?v=1.3.2-garage1';
import { rivalTag, stampImg, rank, starLock } from '../levelui.js?v=1.3.2-garage1';
import { emit, tally, count } from '../career.js?v=1.3.2-garage1';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const HOLD_MS = 1100;
// the foes' lettering (js/duel/foetype.js and its stylesheet): asked for the first time a foe's name is wanted, so a first
// visit never pays for it. Until it is in, a name stands in the menu's letters and is swapped where it stands
let FT = null, asking = null;
export const lettering = () => asking || (asking = import('./foetype.js?v=1.3.2-garage1').then((m) => m.ready.then(() => { FT = m; for (const e of document.querySelectorAll('.ftslot')) { const F = foeById(e.dataset.foe); if (F) e.outerHTML = m.compact(F, e.dataset.cls); } return m; })).catch(() => { asking = null; return null; }));
// a foe's name on one line, in its own lettering (the table, the course card, the call)
export function foeName(F, cls = '', tone = 'hot') { if (FT) return FT.compact(F, cls); lettering(); return `<span class="ftslot" style="display:contents" data-foe="${F.id}" data-cls="${cls}">${ART.title(F.who, cls, tone)}</span>`; }
// a pink slip: the sign of the stakes wherever it stands
export const SLIP = (px = 18, cls = '') => `<svg class="slipic ${cls}" viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true"><g transform="rotate(-9 12 12)"><path d="M5 2h14v20H5z" fill="#ff8ac6" stroke="#2a0a20" stroke-width="1.3"/><path d="M5 2h14v4H5z" fill="#ff3fa4"/><path d="M7.5 9h9M7.5 12h6M7.5 15h9" stroke="#7a1450" stroke-width="1.5"/><path d="M8 19c2-2.4 2.6 1 4-.6s2 .4 4-1" stroke="#2a0a20" stroke-width="1.2" fill="none"/></g></svg>`;
// 12-01 (later; Evrtek: "the car needs a minimum value for the boss fights. this isn't well explained on screen"): a car from the
// side, the sign of a stake's worth (the minimum on a boss card, the car shop's button); a tick, a car that is worth it; an arrow
// up, what upgrades do to a car's worth (the garage's button)
export const CARIC = (px = 18, cls = '') => `<svg class="caric ${cls}" viewBox="0 0 24 14" width="${px}" height="${Math.round(px * 14 / 24)}" aria-hidden="true"><path d="M1.5 10.6V8.1l2.4-.7 3.6-3.6h7.6l3.8 3.4 3.4.7.2 2.7z" fill="currentColor"/><path d="M8.4 5h3.2v2.6H6z M12.6 5h2.2l2.6 2.6h-4.8z" fill="#14062a" opacity="0.55"/><circle cx="6.6" cy="10.9" r="2.3" fill="#14062a" stroke="currentColor" stroke-width="1.4"/><circle cx="17.6" cy="10.9" r="2.3" fill="#14062a" stroke="currentColor" stroke-width="1.4"/></svg>`;
export const TICK = (px = 14, cls = '') => `<svg class="tick ${cls}" viewBox="0 0 16 16" width="${px}" height="${px}" aria-hidden="true"><path d="M2.5 8.6l3.6 3.6 7.4-8.2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const UP = (px = 18) => `<svg class="upic" viewBox="0 0 16 16" width="${px}" height="${px}" aria-hidden="true"><path d="M8 2.5l5 5.2H9.8V14H6.2V7.7H3z" fill="currentColor"/></svg>`;
// the minimum, so it cannot be missed: what your car is worth and what the foe needs, big, side by side, on one scale with a mark at
// the minimum; green when it is met, red when it is short (a tick or a lock too)
export function needHtml(v, floor) {
  const top = Math.max(floor * 1.6, v * 1.08), at = (x) => Math.min(100, 100 * x / top).toFixed(1), ok = v >= floor;
  return `<div class="stneed ${ok ? 'ok' : 'short'}"><div class="snum"><small>YOUR CAR</small><b class="num">${fmt(v)}</b></div>
    <div class="sgauge"><span class="sgbar"><i style="width:${at(v)}%"></i></span><em style="left:${at(floor)}%"></em><small style="left:${at(floor)}%">MIN</small></div>
    <div class="snum need"><small>NEEDS</small><b class="num">${fmt(floor)}</b></div><span class="sverd">${ok ? TICK(26) : EM.lock(24)}</span></div>`;
}
// a boss card's minimum (the course list): the figure and the car, green with a tick when a car of yours is worth it, red with a lock
export const minChip = (p, F) => { const ok = S.fitFor(p, F).length > 0; return `<span class="bmin ${ok ? 'ok' : 'short'}">${CARIC(20)}<small>MIN</small><b class="num">${fmt(F.floor)}</b>${ok ? TICK(12) : EM.lock(12)}</span>`; };
// 12-01 (later; Evrtek: "The boss fight should also be its own 'course' select ... It can share the same map but needs to be its
// own card"): a world's foe as a card beside its four maps (js/courses/select.js): the portrait, the name in its lettering, the
// title, the car it races for, what you put up (12-03, ruling 65: AT STAKE, your car and its parts) and the minimum; locked by stars as a course is; beaten, crowned and a rematch for fun; the last
// one, the six it wants beaten first (the ending is all seven). A tap is the duel (ui.js boss), never a run
export function bossCard(p, F, starN, tint) {
  const c = COURSES.find((x) => x.id === F.course), lock = G.courseLock(p, c, starN), won = S.beaten(p, F.id), owed = S.owed(p, F), C = carById(F.car.id);
  const six = F.boss ? FOES.filter((f) => !f.boss) : [];
  // 12-03 (ruling 65; Evrtek: "we need to say the risks of battling and losing"): before the duel, the car you would put up in its
  // paint and the parts on it, under AT STAKE (the table's own pick when nothing is said: slips.js defaultStake)
  const mine = S.defaultStake(p, F), [on, all] = partsOn(p, mine, true);
  const chips = won ? `<span class="bwon">${SlipsUI.crown(15)}<b>REMATCH</b></span>`
    : `<span class="bstake">${SLIP(13)}<small>AT STAKE</small>${ART.carSide(BODIES[bodyOf(mine)], G.looksOf(p, mine).paint, 'carside', 'bs' + F.id)}<b class="num">PARTS ${on}/${all}</b></span>${minChip(p, F)}`;
  const state = lock ? starLock(lock, 'verdict')
    : owed.length ? `<span class="bowed">${EM.lock(14)}${six.map((f) => `<i class="${S.beaten(p, f.id) ? 'got' : ''}">${rivalTag(f.id, 22)}</i>`).join('')}<b class="num">${six.length - owed.length}/${six.length}</b></span>`
    : `<span class="bcar">${ART.title(C.name, 'bcarn')}${CB.badge(C.type, 13)}</span>`;
  return `<button class="ccard bosscard ${lock ? 'locked' : ''} ${won ? 'won' : ''} ${owed.length ? 'owed' : ''} ${F.boss ? 'final' : ''}" data-act="boss" data-foe="${F.id}" aria-label="${esc(F.who)}" style="--tint:${tint};--c1:${F.c1};--c2:${F.c2}">
      <span class="bstage">${portraitHtml(F, 'fport bport')}<span class="bprize">${ART.carSide(BODIES[bodyOf(C.id)], C.look.paint, 'carside', 'bc' + F.id)}</span>${won ? `<span class="bcrown">${SlipsUI.crown(28)}</span>` : ''}</span>
      <span class="cnum bnum">${F.boss ? 'FINAL BOSS' : 'BOSS'}</span>
      ${foeName(F, 'bname')}
      <span class="btitle">${esc(F.title)}</span>
      <span class="bchips">${chips}</span>
      <span class="bstate">${state}</span>
    </button>`;
}
// the parts on a car and all it can take: [on, all] (a car not yours: as it comes)
function partsOn(p, id, own) {
  const q = own ? p : { cars: {}, garage: [id], car: id }, st = G.carState(q, id);
  let on = 0, all = 0; for (const cat of CATEGORIES) { const m = G.maxLevel(id, cat.id); all += m; on += Math.min(m, st.levels[cat.id] || 0); }
  return [on, all];
}
// one car as the table shows it: from the side in its own paint, its name, class, what it counts for, its rating and its parts
function carCard(p, id, own, value, cls, who) {
  const c = carById(id), q = own ? p : { cars: {}, garage: [id], car: id }, lk = G.looksOf(own ? p : q, id), [on, all] = partsOn(p, id, own);
  return `<div class="slcard ${cls}"><div class="slwho">${who}</div>${ART.carSide(BODIES[bodyOf(id)], lk.paint, 'carside', cls + id)}
    <div class="slname2">${ART.title(c.name, 'slcn')}${CB.badge(c.type, 15)}</div>
    <div class="slval num">${fmt(value)}</div>
    <div class="slbits"><span class="chip">RATING ${G.rating(q, id, own)}</span><span class="chip slparts"><i style="width:${Math.round(100 * on / Math.max(1, all))}%"></i><b>PARTS ${on}/${all}</b></span>${c.prize ? '<span class="chip one">ONE OF ONE</span>' : ''}</div></div>`;
}

export class SlipsUI {
  constructor(ui) { this.ui = ui; this.g = ui.g; this.armed = null; this.stake = null; this.seen = null; this.el = null; }
  // ---------------------------------------------------------------- the way to a duel (ui.js: the boss card, a result's rematch)
  // a beaten foe races for fun; one that is not plays for slips: its intro the first time you come to it, then the table. A foe
  // whose map the stars have not opened yet: the table to look at, no intro and no race
  open(foeId) {
    const p = this.g.progress, sl = S.slipsOf(p), F = foeById(foeId);
    if (G.courseLock(p, COURSES.find((c) => c.id === F.course))) { this.table(foeId); return; }
    if (S.beaten(p, foeId)) { this.armed = null; this.ui.launch('duel', 'duel'); return; }
    emit('slips', { p, foe: foeId, how: 'open' });
    if (sl.met[foeId]) { this.table(foeId); return; }
    sl.met[foeId] = 1; G.saveProgress(p); this.seen = foeId;
    this.intro(foeById(foeId), () => this.table(foeId));
  }
  // car: the one put up (your pick; none said: slips.js defaultStake)
  table(foeId, car = null) {
    const ui = this.ui, g = this.g, p = g.progress, o = S.offer(p, foeId, car), F = o.foe, lock = G.courseLock(p, COURSES.find((c) => c.id === F.course)), ok = o.ok && !lock; this.stake = o.car;
    ui.clear(); ui.name = 'stake'; ui.el.classList.add('dim'); this.foe = foeId; SlipsUI.warm(g, F); // 12-03: the first stake's intro
    if (!ok) emit('slips', { p, foe: foeId, how: 'refused', car: o.car, value: o.value });
    // every car you own with its worth: a tick, worth the minimum (a tap puts it up; the one put up is lit), or a lock, short of it;
    // the six still owed before the last foe races
    const strip = p.garage.length < 2 ? '' : `<div class="ststrip">${S.byValue(p).map((id) => { const v = G.carValue(p, id), fit = v >= o.floor; return `<button class="stcar ${id === o.car ? 'cur' : ''} ${fit ? 'fit' : 'short'}" ${fit ? `data-act="stakecar" data-car="${id}" data-foe="${foeId}"` : 'disabled'} aria-label="${esc(carById(id).name)}">${ART.carSide(BODIES[bodyOf(id)], G.looksOf(p, id).paint, 'carside', 'st' + id)}<b class="num">${fit ? TICK(12) : EM.lock(11)}${fmt(v)}</b></button>`; }).join('')}</div>`;
    const owed = o.owed.length ? `<div class="stowed">${EM.lock(18)}${FOES.filter((f) => !f.boss).map((f) => `<i class="${S.beaten(p, f.id) ? 'got' : ''}">${rivalTag(f.id, 44)}</i>`).join('')}<b class="num">${FOES.length - 1 - o.owed.length}/${FOES.length - 1}</b></div>` : '';
    // no car worth it: how far short, and the two ways to more (parts raise a car's worth; a better car). Words: three at most
    const none = !S.fitFor(p, F).length;
    const way = none ? `<div class="stway"><span class="stgap">${EM.lock(16)}<b class="num">−${fmt(o.short)}</b></span><button class="btn cyan" data-act="garage">${UP(18)}<span>Garage</span></button><button class="btn cyan" data-act="shop">${CARIC(22)}<span>Car shop</span></button></div>` : '';
    // the minimum first (what yours is worth against what it needs), then the way to more or the car to put up, then the two cars
    const btn = ok ? `<button class="btn primary hold" data-hold="race" aria-label="Hold to race for slips"><i></i><span>Hold to race</span><small>Lose it and it's gone</small></button>`
      : lock ? `<button class="btn primary" disabled>${starLock(lock)}</button>` : `<button class="btn primary" disabled>${EM.lock(14)} ${o.short ? `<span class="num">${fmt(o.floor)}</span>` : 'Race'}</button>`;
    ui.el.innerHTML = `<div class="stake panel fp" style="--c1:${F.c1};--c2:${F.c2}"><div class="phead2">${portraitHtml(F, 'fport')}<div>${foeName(F, 'stwho')}<p class="stline">${esc(F.line)}</p></div>${SLIP(34, 'stslip')}</div>
      <div class="pbody">${needHtml(o.value, o.floor)}${owed}${way}${strip}<div class="sttable">
        ${carCard(p, o.car, true, o.value, 'mine', `${SLIP(15)}<span>AT STAKE</span>`)}
        <div class="stvs">${ART.title('VS', 'stvst', 'gold2')}</div>
        ${carCard(p, o.prize, false, o.prizeValue, 'theirs', `${SLIP(15)}<span>${esc(F.who)}</span>`)}</div></div>
      <div class="pfoot">${btn}${way ? '' : '<button class="btn" data-act="garage">Garage</button>'}<button class="btn" data-act="back" data-to="courses" data-back>Back</button></div></div>`;
    this.bindHold('race', () => this.put(foeId));
  }
  // a button held HOLD_MS: the bar fills, letting go empties it. Keys and a pad's A hold too
  bindHold(name, done) {
    const b = this.ui.el.querySelector(`[data-hold="${name}"]`); if (!b) return;
    let t0 = 0, raf = 0, fired = false;
    const bar = b.querySelector('i');
    const stop = () => { if (fired) return; t0 = 0; cancelAnimationFrame(raf); bar.style.width = '0%'; b.classList.remove('holding'); };
    const tick = (now) => {
      if (!t0 || !b.isConnected) return;
      const k = Math.min(1, (now - t0) / HOLD_MS); bar.style.width = (k * 100).toFixed(1) + '%';
      if (k >= 1) { fired = true; b.classList.add('done'); this.g.sound.ui('bank'); done(); return; }
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (t0 || fired) return; t0 = performance.now(); b.classList.add('holding'); this.g.sound.ui('click'); raf = requestAnimationFrame(tick); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* a test's made-up pointer */ } start(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
    b.addEventListener('keyup', stop); b.addEventListener('blur', stop);
  }
  // the hold done: you are in the stake; the foe's intro if this is the first time you put a car up against them (and it has
  // not just played); then the race. Nothing is on the table until the lights (duelui.js start())
  put(foeId) {
    const g = this.g, p = g.progress, o = S.offer(p, foeId, this.stake), F = o.foe; if (!o.ok) return;
    const first = !S.slipsOf(p).staked[foeId] && this.seen !== foeId;
    const go = () => {
      this.seen = null; this.armed = foeId; this.stake = o.car;
      const race = () => this.ui.launch('duel', 'duel');
      if (p.car === o.car && g.carMesh.bodyId === bodyOf(o.car)) { race(); return; }
      p.car = o.car; G.saveProgress(p); g.refreshCar(); race();
    };
    if (first) this.intro(F, go); else go();
  }
  // the lights (duelui.js start()): the stake on the table and saved. Returns the foe, or null (no stake)
  lights(foeId) {
    const p = this.g.progress, armed = this.armed; this.armed = null;
    if (armed !== foeId) return null;
    if (!S.begin(p, foeId, this.stake)) return null;
    G.saveProgress(p);
    emit('slips', { p, foe: foeId, how: 'stake', car: S.pendingOf(p).car, value: S.pendingOf(p).value });
    return foeId;
  }
  // the stake gone without a finish (given up on the pause menu's hold): settled and saved, then shown
  lose(why, then) {
    const g = this.g, p = g.progress, r = S.settleLoss(p, why); if (!r) { then(); return; }
    G.saveProgress(p); g.refreshCar();
    emit('slips', { p, foe: r.foe.id, how: why === 'race' ? 'lost' : 'forfeit', car: r.car, value: r.value }); emit('car', { p, how: 'lost', id: r.car });
    this.ui.clear(); this.ui.name = 'slips-out';
    this.outro('lost', r, then);
  }

  // ---------------------------------------------------------------- the moments: full screen, over everything, one at a time
  show(html, cls, ms, then, style = '') {
    this.hide();
    const host = document.getElementById('screen'); host.insertAdjacentHTML('beforeend', `<div class="foemoment ${cls} ${still() ? 'still' : ''}" style="${style}" role="dialog">${html}</div>`);
    const el = (this.el = host.lastElementChild); let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(t); removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), still() ? 0 : 180); if (this.el === el) this.el = null; then(); };
    const t = setTimeout(end, ms), born = performance.now();
    const key = (e) => { if (['Enter', ' ', 'Escape'].includes(e.key) && performance.now() - born > 250) { e.stopPropagation(); e.preventDefault(); end(); } };
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (performance.now() - born > 250) end(); });
    el.addEventListener('click', (e) => e.stopPropagation()); el.addEventListener('pointerup', (e) => e.stopPropagation());
    addEventListener('keydown', key, true);
    this.end = end; return el;
  }
  hide() { this.wait = null; if (this.el) { this.el.remove(); this.el = null; } }
  // a moment's words are drawn by the lettering: if it is not in yet, the moment starts when it is (null: it could not be had,
  // and the moment goes on in the menu's letters)
  typed(fn) { if (FT) { fn(FT); return; } const w = (this.wait = {}); lettering().then((m) => { if (this.wait !== w) return; this.wait = null; fn(m); }); }
  up() { return !!this.el; }
  sounds(list) { for (const [ms, name] of list) setTimeout(() => { if (this.el) this.g.sound.ui(name); }, still() ? 0 : ms); }
  streaks(F, n = 16) { let s = ''; for (let k = 0; k < n; k++) { const y = (k * 61.8) % 100, w = 18 + (k * 37) % 46, d = (k * 53) % 260; s += `<i style="top:${y.toFixed(1)}%;width:${w}%;height:${2 + (k * 7) % 12}px;background:${k % 3 ? F.c1 : k % 2 ? F.c2 : '#fff'};animation-delay:${d}ms"></i>`; } return `<div class="fstreaks">${s}</div>`; }
  // the foe's intro: freeze, streaks, the figure slams in past its mark and back, the name lands in two blows (one flash, a
  // shake, the car skidding in under it), its title punches in, its line is stamped on. 2.8 s (css/foecards.css has the beats)
  // 12-03 (ruling 70, Evrtek: "the title cards should have cooler sounds or even a little boss intro music"): the foe's own sting
  // (audio/driftaudio.js sting(), js/config.js SOUND.stings), the music ducked under it, in place of the four run sounds it played
  // (zone, link, bank (THE DEGENERATE: degenerate), sweet; the bank was the harsh one). Its file is fetched when the foe's card is
  // near (warm()); one not in yet holds the moment 0.6 s at most (with the lettering's wait), then the four sounds play instead.
  // Tapped through early, the sting fades in 0.3 s; left to run, its tail rings on under the table
  intro(F, then) {
    const C = F.car, car = ART.carSide(BODIES[C.body], C.look.paint, 'carside', 'in' + F.id), badge = CB.badge(carById(C.id).type, 14);
    const snd = this.g.sound, t0 = performance.now(), sp = snd.prepareSting ? snd.prepareSting(F.id) : Promise.resolve(false);
    let got = null; sp.then((ok) => { got = !!ok; });
    this.typed((T) => {
      const go = () => {
        const words = T ? T.intro(F, { car, carName: C.name, badge }) : `<div class="fwords"><div class="fname">${F.who.split(' ').map((w) => ART.title(w, 'fnm', 'gold')).join('')}</div><p class="fline">${esc(F.line)}</p><div class="fcar">${car}<div>${ART.title(C.name, 'fcn')}${badge}</div></div></div>`;
        const ms = still() ? 2200 : 2800, born = performance.now(), done = () => { if (performance.now() - born < ms - 60 && snd.stopSting) snd.stopSting(0.3); then(); };
        this.show(`${this.streaks(F)}<div class="ffig">${heroHtml(F, 'fhero')}</div>${words}${rivalTag(F.id, 64, 'fcrew')}<div class="fwhite"></div>`, 'fintro' + (F.boss ? ' boss' : ''), ms, done, `--c1:${F.c1};--c2:${F.c2}`);
        this.stung = !!(got && snd.sting && snd.sting(F.id));
        if (!this.stung) this.sounds([[0, 'zone'], [330, 'link'], [820, F.boss ? 'degenerate' : 'bank'], [1500, 'sweet']]);
      };
      const left = 600 - (performance.now() - t0);
      if (got !== null || left <= 0) { go(); return; }
      const w = (this.wait = {}); Promise.race([sp, new Promise((r) => setTimeout(r, left))]).then(() => { if (this.wait !== w) return; this.wait = null; go(); });
    });
  }
  // 12-03 (ruling 70): a foe's sting fetched while its card is on the screen, when its intro is still to come (a first meeting, or a
  // first car put up) and its course is open
  static warm(g, F) {
    const p = g.progress, sl = S.slipsOf(p);
    if (!F || !g.sound || !g.sound.prepareSting || S.beaten(p, F.id) || (sl.met[F.id] && sl.staked[F.id])) return;
    if (G.courseLock(p, COURSES.find((c) => c.id === F.course))) return;
    g.sound.prepareSting(F.id);
  }
  // what happens to the car. won: the slip changes hands and theirs rolls in; lost: yours is driven away
  outro(how, r, then) {
    const F = r.foe, won = how === 'won', id = won ? r.car : r.car, c = carById(id), lk = won ? c.look : r.look;
    this.typed((T) => {
      const line = won ? F.out.lost : F.out.won, words = T ? T.outro(won, F, line) : `<div class="fwords"><div class="fname small">${ART.title(won ? 'SLIP TAKEN' : 'SLIP LOST', 'fnm', won ? 'gold' : 'grey')}</div><p class="fline">${esc(line)}</p></div>`;
      this.show(`${this.streaks(F, 9)}<div class="ffig">${heroHtml(F, 'fhero')}</div>${words}
        <div class="froad"><div class="fcarrun">${ART.carSide(BODIES[bodyOf(id)], lk.paint, 'carside', 'out' + id)}</div><div class="fslip">${SLIP(58)}</div></div>
        <div class="fcarname">${T ? T.tag(c.name, F) : ART.title(c.name, 'fcn', won ? 'gold2' : 'grey')}<span class="num">${won ? '+' : '−'}${fmt(won ? S.prizeValue(F) : r.value)}</span></div>`,
      'foutro ' + how, still() ? 2600 : 3400, then, `--c1:${F.c1};--c2:${F.c2}`);
      this.sounds(won ? [[0, 'link'], [700, 'bank'], [1300, 'levelup']] : [[0, 'wipe'], [900, 'wipe']]);
    });
  }
  // the ending: the game won. A short roll: the badge, the numbers of the career, the names
  ending(then) {
    const p = this.g.progress, ch = p.champ || {}, h = Math.floor((ch.seconds || 0) / 3600), m = Math.round(((ch.seconds || 0) % 3600) / 60);
    const row = (a, b) => `<span><i>${a}</i><b class="num">${b}</b></span>`;
    this.show(`<div class="endroll"><div class="endbadge">${stampImg('champion', 'endstamp')}</div>${ART.title('GRIP IS FOR QUITTERS', 'endt', 'gold')}
      <div class="endnums">${row('LEVEL', ch.level)}${row('RACES', fmt(ch.runs || 0))}${row('ON THE ROAD', h ? `${h} H ${m}` : `${m} MIN`)}${row('STARS', `${G.starsOf(p)}/${STAR_MAX}`)}${row('SLIPS', `${count(p, 'slipsWon')}-${count(p, 'slipsLost')}`)}</div>
      <div class="endnames"><p><i>AN IDEA BY</i> EVRTEK</p><p><i>BUILT BY</i> FUNDI</p><p><i>DRAWN BY</i> KALAKAR &amp; PORTERO</p><p><i>RUN BY</i> DIRIGENT</p><p><i>SOUND</i> ELEVENLABS</p><p class="endst">REIMERTEK STUDIOS</p></div>
      <p class="endnow">The road is yours. Keep driving.</p></div>`, 'fend', still() ? 9000 : 10500, then);
    this.sounds([[0, 'degenerate'], [1400, 'star'], [2600, 'levelup']]);
  }
  // the crown beside a name that has won the game (the title, a slot's card)
  // a foe's name in its own lettering, for the screens outside this file (ui.js: the course card, the call)
  static who(F, cls) { return foeName(F, cls); }
  static crown(px = 22) { return `<svg class="crown" viewBox="0 0 24 24" width="${px}" height="${px}" role="img" aria-label="Game won"><path d="M3 18L2 6l6 5 4-8 4 8 6-5-1 12z" fill="url(#gGold)" stroke="#2a0a20" stroke-width="1.2" stroke-linejoin="round"/><path d="M3 20h18v2.4H3z" fill="url(#gGold)"/></svg>`; }
}
void rank; void tally;
