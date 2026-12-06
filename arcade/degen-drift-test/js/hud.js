// DEGEN DRIFT: the driving HUD, read at a glance (day 3 art pass). Top centre: the banked total, small. Under it the live
// chain, the thing to watch: the points so far, big, beside the multiplier in a badge whose colour climbs x1 to x10 and
// whose ring is the link window draining (amber), the zone you are in (cyan, full) or, in the sweet spot, the hold
// filling toward its next step (pink, once round a hold step: 11-18, by distance since 11-28); the badge kicks at
// every step, harder for a switchback (two steps at once). Under that one word for where you are (IN THE ZONE, SWEET
// SPOT, LINK IT, SLIDING).
// 11-28 (ruling 42, speed pays): while a zone is paying, a chip hangs off the badge: a little speedo whose needle swings
// with the speed and the speed factor the zone pays at (x0.5 at 40 km/h, x1 at 80, x1.25 at 100, to x3), growing and
// warming from amber through cyan and pink to gold; red x0 under the minimum speed (nothing pays). The speed digits at
// the bottom take the same colour, so the number you drive by is the number you are paid by. No words.
// 11-30 (ruling 52, the straights): coming to a speed camera a chip by the speed shows the camera and the speed to beat there,
// and the speed digits heat up toward it (amber, pink, gold past it); at its line the number it caught is stamped with the
// points beside it (a drift icon and what it pays for a pass taken sideways; gold with a star for a new best) and the total
// kicks. 12-01 (Evrtek: "a screen flash ... not to the point where the player can't see"): a camera flash over the world and
// under the HUD (white at the edges, 30% in the middle at most, gone in 190 ms; one, never two inside a second; a soft 0.35 s
// lift for reduced motion), viewfinder brackets snapping round the car for half a second, and the number under the car, off
// the road ahead. All three are out of the page (display: none) between cameras. A switchback on a straight pops with what it paid, bigger and hotter for each in a row, and the window's ring kicks
// full again.
// 12-06 (ruling 74, Evrtek: bigger, punchier callouts): what the score just did is called out in the game's own lettering
// (art.js title, never a system font), two or three words and the number (SWITCHBACK +50, BANKED +12,340, LINKED x3,
// WALL KISS +900, WALL BRUSH +2,400, WALL SCRAPE, WALL HIT -13,140, 360! +10,000): it punches in (big, overshoots, settles),
// its glow flares and dims, it holds, and it goes, by transform and opacity alone. They stand under the car, above the
// speedo, on the road already driven, never the road ahead (where the pops stood); two at most, the newest lowest, and
// lifted over a speed camera's number while that is up. The camera's number is lettered the same: 142 KM/H +1,420, the
// pay for a pass taken sideways beside its icon. (pop() stays for messages: wrong way, a reset, the duels', the tutorial's.)
// Bottom centre: speed, gear, revs and the slide angle. Top left: lap progress and the car's condition. Top right:
// pause and the nitrous gauge.
// The markup is made here (index.html keeps an empty #hud); the methods and their arguments are unchanged, so main.js
// feeds it exactly as before. Extras hang off it without main.js: the best run's ghost and a duel (ui.js attaches
// them) get every frame of a run through update(). (11-18 (2): the first-run tip card that hung here is gone; the tips
// are on a race's loading screen, js/tips.js.)
import * as ART from './art.js?v=1.3.0-store1';
import { view } from './fit.js?v=1.3.0-store1';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const RING = 2 * Math.PI * 27;
// x1 to x10 (11-18: the cap was x6): violet-grey, cyan, violet, pink, orange, then golds to white-gold at the top
const MULT_COL = ['#a99cc8', '#a99cc8', '#36f2ff', '#8a5cff', '#ff3fa4', '#ff7a3c', '#ffb347', '#ffc85a', '#ffd36a', '#ffe08a', '#fff2c4'];

// 11-30: a camera; a car sideways
const CAM = '<svg class="cami" viewBox="0 0 24 18" aria-hidden="true"><path d="M8 1h8l1.6 3H21a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.4z" fill="currentColor"/><circle cx="12" cy="10.2" r="4.4" fill="#0b0618"/><circle cx="12" cy="10.2" r="2.2" fill="currentColor"/></svg>';
const SIDE = '<svg class="sidei" viewBox="0 0 24 18" aria-hidden="true"><rect x="5" y="5.4" width="14" height="7.2" rx="2.4" fill="currentColor" transform="rotate(-32 12 9)"/><path d="M2 15.5c3.5 1.4 7 1 9.4-.6M3.4 12.2c1.6.5 3 .4 4.2-.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const STAR = '<svg class="stari" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6 5.7 21.2l1.5-7.1L1.8 9.2 9 8.4z" fill="currentColor"/></svg>';

// 12-06: a word in the lettering over its glow (the callouts and the camera's number)
const GLOW = { pink: '#ff3fa4', hot: '#ff7a3c', gold: '#ffb347', gold2: '#ffb347', green: '#2dff9a', cyan: '#36f2ff', grey: '#8a96c0', red: '#ff2d55', chrome: '#ff3fa4', lilac: '#a99cc8' };
// (the colour-safe palette, main.js: pink reads amber, as the pops did)
const ltr = (text, tone) => { if (tone === 'pink' && document.documentElement.classList.contains('cb-safe')) tone = 'gold2'; return `<span class="cl">${ART.glow(text, GLOW[tone] || GLOW.pink, 'lg', 1.35)}${ART.title(text, '', tone, 1.35)}</span>`; };
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

const MARKUP = `
  <div class="snap" id="h-snap"></div>
  <div class="hud-tl">
    <div class="lapbar"><i id="h-lapfill"></i></div>
    <div class="lap"><span id="h-lap">0%</span><span id="h-time">0:00.0</span></div>
    <div class="cond" id="h-cond"></div>
  </div>
  <div class="hud-top"><div class="total-label">BANKED</div><div class="total num" id="h-total">0</div></div>
  <div class="chain" id="h-chain">
    <div class="chain-row">
      <span class="acc num" id="h-acc">0</span>
      <div class="multb" id="h-multb">
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" class="mtrack"/><circle cx="32" cy="32" r="27" class="mfill" id="h-ring" transform="rotate(-90 32 32)"/></svg>
        <span class="mult num" id="h-mult">×1</span>
      </div>
      <span class="spd" id="h-spd" hidden><svg viewBox="0 0 24 15" aria-hidden="true"><path d="M3 13 A9 9 0 0 1 21 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/><path id="h-spdn" d="M12 13 L12 5.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="13" r="1.9" fill="currentColor"/></svg><small>SPEED</small><b class="num" id="h-spdx">×1</b></span>
    </div>
    <div class="state" id="h-state"></div>
  </div>
  <div class="pops" id="h-pops"></div>
  <div class="cos" id="h-co"></div>
  <div class="hud-bottom">
    <svg class="angle" id="h-angle" viewBox="0 0 200 110" aria-hidden="true">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8"/>
      <path d="M38 64 L30 58 M100 20 V10 M162 64 L170 58" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <path id="h-angle-arc" d="M20 100" fill="none" stroke="url(#gAngle)" stroke-width="8" stroke-linecap="round"/>
      <defs><linearGradient id="gAngle" x1="0" x2="1"><stop offset="0" stop-color="#36f2ff"/><stop offset="1" stop-color="#ff3fa4"/></linearGradient></defs>
    </svg>
    <div class="speed" id="h-speedbox"><span class="num" id="h-speed">0</span><small>KM/H</small><span class="camcue" id="h-cam" hidden>${CAM}<b id="h-cambest"></b></span></div>
    <div class="gear"><span class="gbox num" id="h-gear">1</span><div class="rpm"><div id="h-rpm"></div></div></div>
  </div>
  <div class="hud-tr">
    <button id="pause-btn" class="icon-btn" aria-label="Pause"><svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button>
    <div class="nosbar" id="h-nos" hidden><div id="h-nos-fill"></div><span>N2O</span></div>
  </div>
  <div class="center-msg" id="h-msg"></div>
  <div class="vf" id="h-vf"><i></i><i></i><i></i><i></i></div><div class="camstamp" id="h-stamp"></div>
  <div class="flash" id="h-flash"></div>`;

export class Hud {
  constructor() {
    this.root = $('hud');
    this.root.innerHTML = MARKUP;
    this.e = { total: $('h-total'), chain: $('h-chain'), acc: $('h-acc'), mult: $('h-mult'), multb: $('h-multb'), ring: $('h-ring'), state: $('h-state'), pops: $('h-pops'), speed: $('h-speed'), gear: $('h-gear'), rpm: $('h-rpm'), arc: $('h-angle-arc'), lap: $('h-lap'), lapfill: $('h-lapfill'), time: $('h-time'), cond: $('h-cond'), nos: $('h-nos'), nosFill: $('h-nos-fill'), msg: $('h-msg'), flash: $('h-flash'), tips: $('h-tips'),
      spd: $('h-spd'), spdx: $('h-spdx'), spdn: $('h-spdn'), speedbox: $('h-speedbox'), cam: $('h-cam'), camBest: $('h-cambest'), snap: $('h-snap'), vf: $('h-vf'), stamp: $('h-stamp'), angle: $('h-angle'), co: $('h-co') };
    for (const x of [this.e.snap, this.e.vf]) x.addEventListener('animationend', (ev) => { if (ev.target === x) x.classList.remove('go'); });
    this.shotAt = -1e9; this.lim = null;
    this.e.ring.style.strokeDasharray = `${RING} ${RING}`;
    this.last = {}; this.condKey = '';
    this.extras = []; // things that want every frame of a run: { frame(car, score, run), visible(on) }
  }
  attach(x) { this.extras.push(x); }
  show(on) { this.root.classList.toggle('off', !on); for (const x of this.extras) if (x.visible) x.visible(on); }
  set(key, el, text) { if (this.last[key] !== text) { this.last[key] = text; el.textContent = text; } }
  update(car, sc, run, nosOwned, linkWindow) {
    const e = this.e;
    this.set('total', e.total, fmt(sc.total));
    const live = sc.acc > 0;
    e.chain.classList.toggle('live', live || sc.drifting);
    this.set('acc', e.acc, '+' + fmt(sc.acc));
    const m = Math.max(1, Math.round(sc.mult * 4) / 4);
    if (this.last.m !== m) {
      const up = m - (this.last.m || 1);
      this.last.m = m; e.mult.textContent = '×' + (Number.isInteger(m) ? m : m.toFixed(1)); e.multb.style.setProperty('--mc', MULT_COL[Math.min(MULT_COL.length - 1, Math.floor(m))]);
      e.multb.classList.remove('bump', 'bump2'); void e.multb.offsetWidth; if (m > 1 && up > 0) e.multb.classList.add(up >= 2 ? 'bump2' : 'bump');
    }
    // the ring: the link window draining, the zone you are in (full), the sweet spot's hold filling (11-18), or nothing
    const st = sc.inZone && sc.drifting ? (sc.sweet ? 'sweet' : 'zone') : sc.linkOpen ? 'linkwin' : sc.drifting ? 'drift' : '';
    const f = sc.linkOpen ? Math.max(0, sc.linkT / linkWindow) : st === 'sweet' ? (sc.holdFrac ?? 1) : st === 'zone' ? 1 : 0;
    const off = (RING * (1 - f)).toFixed(1);
    if (this.last.off !== off) { this.last.off = off; e.ring.style.strokeDashoffset = off; }
    if (this.last.st !== st) {
      this.last.st = st; e.state.className = 'state ' + st; e.multb.dataset.st = st; e.chain.dataset.st = st;
      e.state.textContent = { sweet: 'SWEET SPOT', zone: 'IN THE ZONE', linkwin: 'LINK IT', drift: 'SLIDING', '': '' }[st];
    }
    // 11-28: what speed pays, live: the chip while a zone is paying (or would, but for the speed), the speedo's colour
    const paying = sc.inZone && sc.drifting && sc.speedF !== undefined, sf = paying ? sc.speedF : -1, q = sf < 0 ? -1 : Math.round(sf * 20) / 20;
    if (this.last.sf !== q) {
      this.last.sf = q;
      const band = q < 0 ? '' : q <= 0 ? '0' : q < 0.8 ? '1' : q < 1.1 ? '2' : q < 1.4 ? '3' : '4';
      e.spd.hidden = q < 0; e.spd.dataset.pay = band; e.speedbox.dataset.pay = band;
      if (q >= 0) {
        e.spdx.textContent = '×' + (q <= 0 ? '0' : String(+q.toFixed(2)));
        e.spd.style.setProperty('--ps', (0.86 + 0.3 * Math.min(1, Math.max(0, (q - 0.5) / 1.5))).toFixed(3));
        e.spdn.setAttribute('transform', `rotate(${(-80 + 160 * Math.min(1, q / 2)).toFixed(0)} 12 13)`);
      }
    }
    this.set('speed', e.speed, String(Math.round(car.speed * 3.6)));
    // 11-30: the camera ahead: its chip and the speed to beat, the digits heating toward it (its own speed until there is one)
    const cam = run.cam || null, heat = cam ? car.speed * 3.6 / (cam.best || cam.ref) : 0, ck = cam ? cam.best + ':' + (heat >= 1 ? 4 : heat >= 0.94 ? 3 : heat >= 0.86 ? 2 : 1) : '';
    if (this.last.cam !== ck) {
      this.last.cam = ck; e.cam.hidden = !cam; e.speedbox.dataset.cam = ck ? ck.split(':')[1] : '';
      if (cam) e.camBest.textContent = cam.best ? String(cam.best) : '';
    }
    this.set('gear', e.gear, car.gear < 0 ? 'R' : String(car.gear));
    const rp = Math.min(1, car.rpm / car.T.car.redline);
    e.rpm.style.transform = `scaleX(${rp.toFixed(3)})`; e.rpm.classList.toggle('red', rp > 0.92);
    // the slide angle as an arc (0 to 70 degrees)
    const a = Math.min(70, Math.abs(car.beta) * 57.3), th = a / 70 * Math.PI, x = 100 - 80 * Math.cos(th), y = 100 - 80 * Math.sin(th);
    const d = a < 0.5 ? 'M20 100' : `M20 100 A80 80 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
    if (this.last.arc !== d) { this.last.arc = d; e.arc.setAttribute('d', d); }
    const pr = Math.max(0, Math.min(1, run.progress));
    this.set('lap', e.lap, Math.floor(pr * 100) + '%');
    if (this.last.pr !== Math.floor(pr * 200)) { this.last.pr = Math.floor(pr * 200); e.lapfill.style.transform = `scaleX(${pr.toFixed(3)})`; }
    const t = run.time; this.set('time', e.time, Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0'));
    e.nos.hidden = !nosOwned;
    if (nosOwned) { e.nosFill.style.transform = `scaleX(${car.nosCharge.toFixed(3)})`; e.nos.classList.toggle('on', car.nosOn); }
    for (const xx of this.extras) if (xx.frame) xx.frame(car, sc, run);
  }
  condition(dmg, pct) {
    const key = JSON.stringify(dmg) + pct; if (key === this.condKey) return; this.condKey = key;
    this.e.cond.innerHTML = ART.conditionCar(dmg) + `<span class="num">${pct}%</span>`;
  }
  pop(text, cls) {
    const d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text;
    this.e.pops.appendChild(d); d.addEventListener('animationend', () => d.remove()); setTimeout(() => d.remove(), 8000);
    while (this.e.pops.children.length > 3) this.e.pops.firstChild.remove();
  }
  // 11-30: one pop made of parts (numbers and icons of ours only)
  popHtml(html, cls) { this.pop('', cls); this.e.pops.lastChild.innerHTML = html; return this.e.pops.lastChild; }
  // 12-06 (ruling 74): a callout (above): its words in one tone and its number in another, each over its glow
  callout(kind, words, num, tone, numTone = tone) {
    const box = this.e.co, d = document.createElement('div');
    d.className = 'co ' + kind; d.setAttribute('aria-label', words + (num ? ' ' + num : ''));
    d.innerHTML = `<span class="cw">${ltr(words, tone)}</span>${num ? `<span class="cn">${ltr(num, numTone)}</span>` : ''}`;
    d.addEventListener('animationend', (ev) => { if (ev.target === d) d.remove(); }); setTimeout(() => d.remove(), 8000);
    box.prepend(d); while (box.children.length > 2) box.lastChild.remove();
    // on the speedo's shoulders: its foot just over the slide-angle arc, wherever the layout has put that
    const R = this.root.getBoundingClientRect(), a = this.e.angle.getBoundingClientRect();
    if (a.height > 0) box.style.bottom = Math.round(R.bottom - a.top + 4) + 'px';
    return d;
  }
  // the score's moments, called out (main.js and the proving ground hand them here): a chain linked or banked, a
  // switchback in a zone, a wall kissed, brushed, scraped or hit, a full turn
  say(e) {
    const t = e.type, n = (v) => '+' + fmt(v);
    if (t === 'link') return this.callout('link', 'LINKED', '×' + e.mult, 'gold2', 'hot');
    if (t === 'bank') return this.callout('bank', 'BANKED', n(e.value), 'green', 'gold2');
    if (t === 'switch') return this.callout('switch', 'SWITCHBACK', e.points > 0 ? n(e.points) : '×' + e.mult, 'pink', e.points > 0 ? 'gold2' : 'hot');
    if (t === 'kiss') return this.callout('kiss', 'WALL KISS', e.points > 0 ? n(e.points) : null, 'pink', 'gold2');
    if (t === 'brush') return this.callout('brush', 'WALL BRUSH', n(e.points), 'cyan', 'gold2');
    if (t === 'scrape') return this.callout('scrape', 'WALL SCRAPE', null, 'grey');
    if (t === 'hit') return this.callout('hit', 'WALL HIT', e.lost > 0 ? '−' + fmt(e.lost) : null, 'red');
    if (t === 'spin') return this.callout('spin', (360 * Math.max(1, e.turns || 1)) + '!', n(e.points), 'gold', 'gold2');
    return null;
  }
  // the callouts' lift over a speed camera's number (px; 0 when it has gone), by transform
  coUp(px) { this.e.co.style.transform = px > 0 ? `translate(-50%, ${-px}px)` : ''; }
  // a speed camera's picture: the speed, the points, a pass taken sideways, a new best
  camera({ kmh, points, base, extra, slide, best }) {
    const d = document.createElement('div'), e = this.e; d.className = 'pop cam' + (best ? ' best' : '');
    // 12-06 (ruling 74): in the lettering, the rule in plain sight: the speed and what it paid (10 a km/h: 142 KM/H +1,420), and
    // for a pass taken sideways its extra beside the drift icon
    const own = base ?? points, more = slide ? (extra ?? points - own) : 0;
    d.innerHTML = `${CAM}<span class="ck">${ltr(String(kmh), best ? 'gold' : 'chrome')}</span><span class="cu">${ltr('KM/H', 'cyan')}</span>${own > 0 ? `<span class="cn">${ltr('+' + fmt(own), 'gold2')}</span>` : ''}${more > 0 ? `<i>${SIDE}${ltr('+' + fmt(more), 'pink')}</i>` : ''}${best ? STAR : ''}`;
    d.setAttribute('aria-label', `${kmh} KM/H${own > 0 ? ' +' + fmt(own) : ''}${more > 0 ? ' +' + fmt(more) : ''}`);
    d.addEventListener('animationend', (ev) => { if (ev.target === d) { d.remove(); this.coUp(0); } }); setTimeout(() => { if (d.isConnected) { d.remove(); this.coUp(0); } }, 8000);
    e.stamp.replaceChildren(d); e.vf.dataset.best = best ? '1' : '0';
    const T = this.e.total; if (points > 0) { T.classList.remove('kick'); void T.offsetWidth; T.classList.add('kick'); }
    // where the stamp may go: between the touch controls, above the speedo
    const R = this.root.getBoundingClientRect(), w = d.offsetWidth / 2, T0 = $('touch'), touch = !!T0 && !T0.hidden;
    this.lim = { w, h: d.offsetHeight, x0: 0.21 * view.w + w, x1: (touch ? 0.69 : 0.97) * view.w - w, y1: e.angle.getBoundingClientRect().top - R.top - d.offsetHeight };
    this.coUp(d.offsetHeight + 6); // (the callouts stand over it while it is up)
    const now = performance.now(), lit = now - this.shotAt > 1000, go = (x) => { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); };
    if (lit) { this.shotAt = now; go(e.snap); } // one flash: a second camera inside the second stamps its number and lights nothing
    go(e.vf);
    return lit ? (still() ? 0.35 : 1) : 0; // how hard the world is lit by it (main.js)
  }
  // the car's box on the screen while a camera's picture is up: the brackets stand round it, the number under it
  frameCar(b) {
    const px = Math.max(b.w * 0.2, 12), py = Math.max(b.h * 0.2, 10), v = this.e.vf.style, L = this.lim;
    v.left = (b.x - px).toFixed(1) + 'px'; v.top = (b.y - py).toFixed(1) + 'px'; v.width = (b.w + 2 * px).toFixed(1) + 'px'; v.height = (b.h + 2 * py).toFixed(1) + 'px';
    if (!L) return;
    const x = L.x0 > L.x1 ? view.w / 2 : Math.max(L.x0, Math.min(L.x1, b.x + b.w / 2)), y = Math.min(L.y1, b.y + b.h + py + 4);
    this.e.stamp.style.transform = `translate(${(x - L.w).toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  // a switchback on a straight: what it paid, hotter for each in a row, and the window full again
  // (one pop for the run of them, replaced as it climbs, so a fast run never stacks over the car)
  swing({ mult, style, row }) {
    for (const old of this.e.co.querySelectorAll('.swing')) old.remove();
    const r = Math.min(5, row), d = this.callout('switch swing', `SWITCHBACK${mult > 1 ? ` ×${mult}` : ''}`, '+' + fmt(style), ['pink', 'pink', 'pink', 'hot', 'gold2', 'gold'][r], 'gold2');
    d.style.setProperty('--row', r); d.dataset.row = r;
    const m = this.e.multb; m.classList.remove('refill'); void m.offsetWidth; m.classList.add('refill');
  }
  msg(text) { const m = this.e.msg; m.textContent = text; m.classList.remove('show'); void m.offsetWidth; m.classList.add('show'); }
  flash() { const f = this.e.flash; f.classList.add('hit'); setTimeout(() => f.classList.remove('hit'), 60); }
}
