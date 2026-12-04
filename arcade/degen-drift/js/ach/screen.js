// DEGEN DRIFT: the achievements on screen (12-01): the grid of a hundred, one's detail, a pop, a results row, the summary of what a
// save had already done, and the hundred percent. Fetched the first time one is needed (js/ach/live.js). Icons, numbers and two or
// three words; a hidden one is a lock and its two words until it is earned.
import { LIST, CATS, TIER_NAMES, byId } from './list.js?v=1.2.8';
import * as E from './engine.js?v=1.2.8';
import * as G from '../garage.js?v=1.2.8';
import * as ART from '../art.js?v=1.2.8';
import * as EM from '../emblems.js?v=1.2.8';
import { STAR_MAX } from '../courses/index.js?v=1.2.8';
import { count } from '../career.js?v=1.2.8';
import { record } from '../duel/duelui.js?v=1.2.8';
import { TROPHY } from './live.js?v=1.2.8';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => (n < 100 && n % 1 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n).toLocaleString('en-US'));
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const day = (t) => { const d = new Date(t); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const CHECK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const COIN = '<svg class="ico acoin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="url(#gGold)"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="#5a2a08" stroke-width="1.8"/></svg>';
const payHtml = (n) => (n > 0 ? `<span class="achpay num">${COIN}+${n.toLocaleString('en-US')}</span>` : '');
const TONE = ['', 'bronze', 'chrome', 'gold2', 'hot'];
// the tabs' icons: one glyph of each group
const TAB_ICON = { road: 'km-42', stars: 'star-1', skill: 'chain-10', speed: 'cam-1', slips: 'stake', garage: 'part-1', odd: 'pinball' };
// the number by a bar: what is there of what it takes
const ofHtml = (s) => `<span class="num"><b>${fmt(s.have)}</b><small>/${fmt(s.n)}</small></span>`;
// a 1 of 1 has nothing to count
// 12-03: the view's toggle: the icon of the view it goes to
const LIST_ICO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const GRID_ICO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
const counts = (a) => a.n > 1;

// ---- the small ones
export function popHtml(a, I, at) { return `${I.icon(a, at === 'run' ? 38 : 48)}<span class="apt">${ART.title(a.name, 'apn', TONE[a.tier] === 'bronze' ? 'gold2' : TONE[a.tier])}${payHtml(E.pay(a))}</span>`; }
export function rowHtml(list, I) {
  const show = list.slice(0, 3), more = list.length - show.length, pay = list.reduce((n, a) => n + E.pay(a), 0);
  return show.map((a) => `<span class="achchip t${a.tier}">${I.icon(a, 30)}<b>${esc(a.name)}</b></span>`).join('') + (more > 0 ? `<span class="achchip more">+${more}</span>` : '') + `<span class="achchip pay">${payHtml(pay)}</span>`;
}
// a save met the achievements: how many it had, the best of them, what they paid
export function sumHtml(p, list, I) {
  const top = list.slice().sort((a, b) => b.tier - a.tier).slice(0, 10), pay = list.reduce((n, a) => n + E.pay(a), 0);
  return `<div class="achsumbox">${TROPHY}<div class="achsumn">${ART.title(`${E.got(p)}/${LIST.length}`, 'asn', 'gold')}</div><div class="achsumrow">${top.map((a, i) => `<span style="--i:${i}">${I.icon(a, 44)}</span>`).join('')}${list.length > top.length ? `<b class="num">+${list.length - top.length}</b>` : ''}</div>${payHtml(pay)}</div>`;
}

// ---- the screen
export class Screen {
  constructor(game, I) { this.g = game; this.ui = game.ui; this.I = I; this.cat = 'all'; this.sel = null; this.from = 'title'; this.view = 'list'; }
  list() { return this.cat === 'all' ? LIST : LIST.filter((a) => a.cat === this.cat); }
  open(from = this.from) {
    const ui = this.ui; this.from = from === 'pause' ? 'pause' : 'title';
    ui.clear(); ui.name = 'ach'; ui.el.classList.add('dim'); if (this.from === 'title') this.g.backdrop(true, true);
    this.duels = record();
    this.st = new Map(LIST.map((a) => [a.id, E.state(this.g.progress, a, this.duels)]));
    if (!this.sel) { const t = LIST.filter((a) => !this.st.get(a.id).got && !a.hint).sort((a, b) => this.st.get(b.id).frac - this.st.get(a.id).frac)[0]; this.sel = t ? t.id : LIST[LIST.length - 1].id; } // the nearest one first
    this.draw(); this.keys();
  }
  draw() {
    const p = this.g.progress, n = E.got(p), all = LIST.length, done = E.complete(p), of = (c) => { const L = c === 'all' ? LIST : LIST.filter((a) => a.cat === c); return [L.filter((a) => this.st.get(a.id).got).length, L.length]; };
    // 12-03 (ruling 67; the review's p2): the tabs named, All without a second count of the total beside it; a list (icon, name,
    // goal) by default, the grid of icons a tap away
    const tab = (id, icon, label) => { const [x, y] = of(id); return `<button class="achtab ${this.cat === id ? 'on' : ''} ${x === y ? 'done' : ''}" data-act="ach-tab" data-id="${id}" aria-label="${label}, ${x} of ${y}">${icon}<span class="achtw"><b>${label.toUpperCase()}</b>${id === 'all' ? '' : `<span class="num">${x}<small>/${y}</small></span>`}</span></button>`; };
    const list = this.view === 'list', VIEW = list ? GRID_ICO : LIST_ICO;
    this.ui.el.innerHTML = `<div class="achs panel fp ${done ? 'full' : ''}">
      <div class="achhead"><button class="btn back achback" data-act="back" data-to="${this.from}" data-back>Back</button>
        <div class="achtotal">${done ? `<button class="achdone" data-act="ach-hundred" aria-label="100%">${ART.title('100%', 'atn', 'hot')}</button>` : ART.title(`${n}/${all}`, 'atn', 'gold2')}<div class="achbar"><i style="width:${(100 * n / all).toFixed(1)}%"></i></div></div>
        <div class="achtabs">${tab('all', TROPHY, 'All')}${CATS.map((c) => tab(c.id, this.I.bare(byId(TAB_ICON[c.id]), 24), c.name)).join('')}</div>
        <button class="icon-btn achview" data-act="ach-view" aria-label="${list ? 'Grid' : 'List'}">${VIEW}</button></div>
      <div class="achbody"><div class="pbody achgrid${list ? ' list' : ''}" role="listbox" aria-label="Achievements">${this.list().map((a) => this.cell(a)).join('')}</div><div class="achdet"></div></div></div>`;
    if (!this.list().some((a) => a.id === this.sel)) this.sel = this.list()[0].id;
    this.pick(this.sel, true);
  }
  cell(a) {
    const s = this.st.get(a.id), hid = !!a.hint && !s.got;
    const words = this.view === 'list' ? `<span class="achtx"><b>${esc(hid ? a.hint : a.name)}</b><small>${hid ? EM.lock(12) : esc(a.goal)}</small></span>` : '';
    return `<button class="achcell t${a.tier} ${s.got ? 'got' : ''}" data-act="ach-pick" data-id="${a.id}" role="option" aria-label="${esc(hid ? a.hint : a.name)}${s.got ? ', earned' : ''}">${this.I.icon(a, this.view === 'list' ? 44 : 54, { off: !s.got, hid })}${words}${!s.got && !hid && counts(a) ? `<span class="achmini"><i style="width:${(100 * s.frac).toFixed(1)}%"></i></span>` : ''}${s.got ? `<span class="achtick">${CHECK}</span>` : ''}</button>`;
  }
  pick(id, quiet = false) {
    this.sel = id; const el = this.ui.el, a = byId(id), s = this.st.get(id), hid = !!a.hint && !s.got;
    for (const c of el.querySelectorAll('.achcell')) { const on = c.dataset.id === id; c.classList.toggle('sel', on); c.setAttribute('aria-selected', on); if (on) c.scrollIntoView({ block: 'nearest' }); }
    const bar = s.got || !counts(a) || hid ? '' : `<div class="achprog"><div class="achbar"><i style="width:${(100 * s.frac).toFixed(1)}%"></i></div>${ofHtml(s)}</div>`;
    const when = s.got ? `<span class="achwhen">${CHECK}<b>${s.old ? 'FROM YOUR SAVE' : day(s.got)}</b></span>` : '';
    const D = el.querySelector('.achdet');
    D.innerHTML = `<div class="achbig ${s.got ? 'got' : ''}">${this.I.icon(a, 124, { off: !s.got, hid })}</div>
      <div class="achtier t${a.tier}">${TIER_NAMES[a.tier]}</div>
      ${ART.title(hid ? a.hint : a.name, 'achname', s.got ? (a.tier === 4 ? 'hot' : 'gold2') : 'lilac')}
      ${hid ? `<p class="achgoal">${EM.lock(16)}</p>` : `<p class="achgoal">${esc(a.goal)}</p>`}
      ${bar}<div class="achfoot">${when}${s.got || hid ? '' : payHtml(E.pay(a))}</div>`;
    if (!quiet) { D.classList.remove('in'); void D.offsetWidth; D.classList.add('in'); }
  }
  act(a, d) {
    if (this.ui.name !== 'ach') return;
    if (a === 'ach-tab') { this.cat = d.id; this.draw(); } else if (a === 'ach-pick') this.pick(d.id);
    else if (a === 'ach-view') { this.view = this.view === 'list' ? 'grid' : 'list'; this.draw(); }
  }
  // arrows and a pad's stick or cross move the pick (Q and E, LB and RB the tabs); Esc and B are the screen's Back (js/main.js)
  step(dx, dy) {
    const cells = [...this.ui.el.querySelectorAll('.achcell')], i = cells.findIndex((c) => c.dataset.id === this.sel); if (i < 0) return;
    const y0 = cells[0].offsetTop, cols = Math.max(1, cells.filter((c) => c.offsetTop === y0).length), j = Math.max(0, Math.min(cells.length - 1, i + dx + dy * cols));
    if (j !== i) { this.g.sound.ui('click'); this.pick(cells[j].dataset.id); }
  }
  turn(d) { const ids = ['all', ...CATS.map((c) => c.id)], i = ids.indexOf(this.cat); this.cat = ids[(i + d + ids.length) % ids.length]; this.g.sound.ui('click'); this.draw(); }
  keys() {
    if (this.on) return; this.on = true;
    const key = (e) => {
      if (this.ui.name !== 'ach') { stop(); return; }
      if (document.querySelector('.achfull')) return;
      const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (m) { e.preventDefault(); this.step(...m); } else if (e.code === 'KeyQ' || e.code === 'KeyE') { e.preventDefault(); this.turn(e.code === 'KeyE' ? 1 : -1); }
    };
    let held = null, at = 0;
    const pad = (now) => {
      if (!this.on) return; if (this.ui.name !== 'ach') { stop(); return; }
      const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((x) => x && x.connected) : null;
      if (gp && !document.querySelector('.achfull')) {
        const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        const k = b(14) || ax < -0.55 ? 'l' : b(15) || ax > 0.55 ? 'r' : b(12) || ay < -0.55 ? 'u' : b(13) || ay > 0.55 ? 'd' : b(4) ? 'L' : b(5) ? 'R' : null;
        if (k !== held || (k && now > at)) { at = now + (k === held ? 130 : 340); held = k; if (k === 'l') this.step(-1, 0); if (k === 'r') this.step(1, 0); if (k === 'u') this.step(0, -1); if (k === 'd') this.step(0, 1); if (k === 'L') this.turn(-1); if (k === 'R') this.turn(1); }
      }
      requestAnimationFrame(pad);
    };
    const stop = () => { this.on = false; removeEventListener('keydown', key, true); };
    addEventListener('keydown', key, true); requestAnimationFrame(pad);
  }
}

// ---- the hundred percent: full screen, over everything; it stays until it is sent off
export function hundred(g, I) {
  const ui = g.ui, p = g.progress, old = document.querySelector('.achfull'); if (old) old.remove();
  const s = count(p, 'seconds'), h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60), row = (a, b) => `<span><i>${a}</i><b class="num">${b}</b></span>`;
  const el = document.createElement('div'); el.className = 'achfull' + (still() ? ' still' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '100 percent');
  el.innerHTML = `<div class="afwall">${LIST.map((a, i) => `<span style="--i:${(i * 37) % 100}">${I.icon(a, 46)}</span>`).join('')}</div><div class="afshade"></div><div class="afrays"></div>
    <div class="afbox">${I.icon(byId('all'), 150, { cls: 'afbig' })}${ART.title('100%', 'afn', 'gold')}${ART.title('COMPLETE DEGENERATE', 'aft', 'hot')}
      <div class="afnums">${row('LEVEL', G.levelOf(p))}${row('STARS', `${G.starsOf(p)}/${STAR_MAX}`)}${row('RACES', fmt(p.runs || 0))}${row('ON THE ROAD', h ? `${h} H ${m}` : `${m} MIN`)}</div>
      <div class="afbtns"><button class="btn cyan" data-af="share">${EM.share(18)}<span>Brag</span></button><button class="btn primary" data-af="go">Keep driving</button></div></div>`;
  ui.el.appendChild(el); // (in the screen, under its toasts)
  ui.share.prepare(p);
  const born = performance.now(), end = () => { if (performance.now() - born < 900 || el.classList.contains('out')) return; removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), still() ? 0 : 240); };
  const key = (e) => { if (!el.isConnected) return; if (e.key === 'Enter' || e.key === ' ') { if (e.target && e.target.closest && e.target.closest('[data-af="share"]')) return; e.preventDefault(); e.stopPropagation(); end(); } }; // (Esc and a pad's B: ui.js back)
  el._end = end;
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-af]'); e.stopPropagation(); if (!b) return; g.sound.ui('click'); if (b.dataset.af === 'share') ui.act('share', {}); else end(); });
  for (const ev of ['pointerdown', 'pointerup']) el.addEventListener(ev, (e) => e.stopPropagation());
  addEventListener('keydown', key, true);
  // a pad's A sends it off too
  const pad = () => { if (!el.isConnected || el.classList.contains('out')) return; const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((x) => x && x.connected) : null; if (gp && performance.now() - born > 1500 && (gp.buttons[0] || {}).pressed) { end(); return; } requestAnimationFrame(pad); };
  requestAnimationFrame(pad);
  for (const [ms, n] of [[0, 'degenerate'], [900, 'star'], [1700, 'levelup']]) setTimeout(() => { if (el.isConnected) g.sound.ui(n); }, still() ? 0 : ms);
  return el;
}
