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
// its glow flares and dims, it holds, and it goes, by transform and opacity alone. They stand under the car, on the road
// already driven, never the road ahead (where the pops stood); two at most, the newest lowest, and over a speed camera's
// number while that is up (12-06 (2): in the band, below). The camera's number is lettered the same: 142 KM/H +1,420, the
// pay for a pass taken sideways beside its icon. (pop() stays for messages: wrong way, a reset, the duels', the tutorial's.)
// 12-06 (2) (ruling 75, Evrtek on 1.3.0-store1: "the scores are flashing up kind of over top of the back of the car ... Let's
// move the speedometer ... on the top left ... move the car damage and progress ... down to the bottom of the screen ... side by
// side ... the flashing up notifications ... underneath the car towards the bottom of the usable space"): top left, the speedo
// (speed, the slide angle's arc, gear and revs, the camera's cue beside the digits). Bottom, one slim row: the car's condition,
// the lap's progress and its clock; on a phone it sits between the thumbs' controls. The callouts and a speed camera's number
// stand in the band between the two: under the car's box (main.js feeds it every frame), over the row, clear of the controls
// (band()). Top right: pause and the nitrous gauge.
// The markup is made here (index.html keeps an empty #hud); the methods and their arguments are unchanged, so main.js
// feeds it exactly as before. Extras hang off it without main.js: the best run's ghost and a duel (ui.js attaches
// them) get every frame of a run through update(). (11-18 (2): the first-run tip card that hung here is gone; the tips
// are on a race's loading screen, js/tips.js.)
import * as ART from './art.js?v=1.3.2-garage1';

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
// 12-06 (2): the thumbs' controls the band keeps clear of
const PADS = '.tc-rest, .tc-tilt, .tc-gas, .tc-slider, .tc-brake, .tc-hand, .tc-nos';
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

const MARKUP = `
  <div class="snap" id="h-snap"></div>
  <div class="hud-tl">
    <svg class="angle" id="h-angle" viewBox="0 0 200 110" aria-hidden="true">
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8"/>
      <path d="M38 64 L30 58 M100 20 V10 M162 64 L170 58" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
      <path id="h-angle-arc" d="M20 100" fill="none" stroke="url(#gAngle)" stroke-width="8" stroke-linecap="round"/>
      <defs><linearGradient id="gAngle" x1="0" x2="1"><stop offset="0" stop-color="#36f2ff"/><stop offset="1" stop-color="#ff3fa4"/></linearGradient></defs>
    </svg>
    <div class="speed" id="h-speedbox"><span class="num" id="h-speed">0</span><small>KM/H</small><span class="camcue" id="h-cam" hidden>${CAM}<b id="h-cambest"></b></span></div>
    <div class="gear"><span class="gbox num" id="h-gear">1</span><div class="rpm"><div id="h-rpm"></div></div></div>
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
  <div class="hud-bottom" id="h-row">
    <div class="cond" id="h-cond"></div>
    <div class="lapbar"><i id="h-lapfill"></i></div>
    <div class="lap"><span id="h-lap">0%</span><span id="h-time">0:00.0</span></div>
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
      spd: $('h-spd'), spdx: $('h-spdx'), spdn: $('h-spdn'), speedbox: $('h-speedbox'), cam: $('h-cam'), camBest: $('h-cambest'), snap: $('h-snap'), vf: $('h-vf'), stamp: $('h-stamp'), angle: $('h-angle'), co: $('h-co'), row: $('h-row') };
    for (const x of [this.e.snap, this.e.vf]) x.addEventListener('animationend', (ev) => { if (ev.target === x) x.classList.remove('go'); });
    this.shotAt = -1e9; this.car = null; this.bandOn = false; this.coOn = false; this.bandTop = 1e9;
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
    // (12-06 (2): one gone, the band is laid out again, so what is left keeps to its foot and the band's state stays true)
    const gone = () => { if (d.isConnected) { d.remove(); this.band(); } };
    d.addEventListener('animationend', (ev) => { if (ev.target === d) gone(); }); setTimeout(gone, 8000);
    box.prepend(d); while (box.children.length > 2) box.lastChild.remove();
    this.band(); // (12-06 (2): in the band under the car)
    return d;
  }
  // the score's moments, called out (main.js and the proving ground hand them here): a chain linked or banked, a
  // switchback in a zone, a wall kissed, brushed, scraped or hit, a full turn
  // 12-06 (3) (ruling 76): the 720 and the 1080 (the second and third full turn of one spin) each a size up from the 360 and hotter,
  // and THE REVERSE SELFIE (a camera's picture taken mid-spin facing back), in the band over the camera's number
  say(e) {
    const t = e.type, n = (v) => '+' + fmt(v);
    if (t === 'link') return this.callout('link', 'LINKED', '×' + e.mult, 'gold2', 'hot');
    if (t === 'bank') return this.callout('bank', 'BANKED', n(e.value), 'green', 'gold2');
    if (t === 'switch') return this.callout('switch', 'SWITCHBACK', e.points > 0 ? n(e.points) : '×' + e.mult, 'pink', e.points > 0 ? 'gold2' : 'hot');
    if (t === 'kiss') return this.callout('kiss', 'WALL KISS', e.points > 0 ? n(e.points) : null, 'pink', 'gold2');
    if (t === 'brush') return this.callout('brush', 'WALL BRUSH', n(e.points), 'cyan', 'gold2');
    if (t === 'scrape') return this.callout('scrape', 'WALL SCRAPE', null, 'grey');
    if (t === 'hit') return this.callout('hit', 'WALL HIT', e.lost > 0 ? '−' + fmt(e.lost) : null, 'red');
    if (t === 'spin') { const k = Math.max(1, Math.min(3, e.turns || 1)); return this.callout(['spin', 'spin s720', 'spin s1080'][k - 1], (360 * k) + '!', n(e.points), ['gold', 'hot', 'pink'][k - 1], k > 1 ? 'gold' : 'gold2'); }
    if (t === 'selfie') return this.callout('selfie', 'REVERSE SELFIE', n(e.points), 'chrome', 'gold');
    return null;
  }
  // 12-06 (2) (ruling 75): the car's box on the screen, every frame of a run (main.js carBox): the band keeps under it
  carAt(b) { this.car = b; if (this.bandOn && b && b.y + b.h > this.bandTop) this.band(); }
  // 12-06 (2): where the callouts and a speed camera's number stand. A band under the car's box and over the bottom row, as
  // wide as the thumbs' controls leave it at that height (on a phone the left pad and the right cluster), the number at its
  // foot and the callouts over it, centred. What does not fit is scaled (by transform, never under 0.55); two callouts that
  // would go under 0.8 leave the newest alone. Laid out when one comes or the number goes, and again if the car comes down
  // into it (carAt)
  band() {
    const e = this.e, co = e.co, st = e.stamp.firstElementChild, coFresh = !this.coOn;
    let calls = [...co.children].filter((x) => x.offsetHeight > 0);
    this.bandOn = calls.length > 0 || !!st; this.coOn = calls.length > 0;
    if (!this.bandOn) { this.bandTop = 1e9; return; }
    const R = this.root.getBoundingClientRect(), W = R.width, H = R.height, gap = Math.max(4, Math.round(0.008 * H));
    const car = this.car, top = (car ? car.y + car.h : 0.75 * H) + gap;
    const row = e.row.getBoundingClientRect(), foot = (row.height > 0 ? row.top - R.top : H) - gap;
    let L = 0.02 * W, Rr = 0.98 * W;
    const T = $('touch');
    if (T && !T.hidden) for (const p of T.querySelectorAll(PADS)) {
      const r = p.getBoundingClientRect(); if (r.width < 1 || p.hidden || +getComputedStyle(p).opacity < 0.05) continue;
      if (r.bottom - R.top < top || r.top - R.top > foot) continue;
      const x0 = r.left - R.left, x1 = r.right - R.left;
      if ((x0 + x1) / 2 < W / 2) L = Math.max(L, x1 + (p.classList.contains('tc-rest') ? 26 : 0) + gap); else Rr = Math.min(Rr, x0 - gap); // (the pad's arrows stand 25 px out)
    }
    const cg = parseFloat(getComputedStyle(co).rowGap) || 0, sh = st ? st.offsetHeight : 0, sw = st ? st.offsetWidth : 0;
    const fit = (list) => { const h = list.reduce((a, x) => a + x.offsetHeight, 0) + Math.max(0, list.length - 1) * cg + (st ? sh + (list.length ? gap : 0) : 0), w = Math.max(sw, ...list.map((x) => x.offsetWidth)); return Math.min(1, (Rr - L) / w, (foot - top) / h); };
    let s = fit(calls);
    if (s < 0.8 && calls.length > 1) { for (const x of calls.slice(1)) x.remove(); calls = calls.slice(0, 1); s = fit(calls); }
    s = Math.max(0.55, s);
    const at = (w) => (Rr - L < w * s ? (L + Rr) / 2 : Math.max(L + w * s / 2, Math.min(Rr - w * s / 2, W / 2))) - w * s / 2;
    let y = foot;
    if (st) { y -= sh * s; e.stamp.style.transform = `translate(${at(sw).toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`; y -= gap; }
    if (calls.length) { const w = co.offsetWidth, h = co.offsetHeight; co.style.transition = coFresh ? 'none' : ''; co.style.transform = `translate(${at(w).toFixed(1)}px, ${(y - h * s).toFixed(1)}px) scale(${s.toFixed(3)})`; }
    this.bandTop = top - gap; this.bandS = s; this.gap = gap;
  }
  // a speed camera's picture: the speed, the points, a pass taken sideways, a new best
  camera({ kmh, points, base, extra, slide, best }) {
    const d = document.createElement('div'), e = this.e; d.className = 'pop cam' + (best ? ' best' : '');
    // 12-06 (ruling 74): in the lettering, the rule in plain sight: the speed and what it paid (10 a km/h: 142 KM/H +1,420), and
    // for a pass taken sideways its extra beside the drift icon
    const own = base ?? points, more = slide ? (extra ?? points - own) : 0;
    d.innerHTML = `${CAM}<span class="ck">${ltr(String(kmh), best ? 'gold' : 'chrome')}</span><span class="cu">${ltr('KM/H', 'cyan')}</span>${own > 0 ? `<span class="cn">${ltr('+' + fmt(own), 'gold2')}</span>` : ''}${more > 0 ? `<i>${SIDE}${ltr('+' + fmt(more), 'pink')}</i>` : ''}${best ? STAR : ''}`;
    d.setAttribute('aria-label', `${kmh} KM/H${own > 0 ? ' +' + fmt(own) : ''}${more > 0 ? ' +' + fmt(more) : ''}`);
    d.addEventListener('animationend', (ev) => { if (ev.target === d) { d.remove(); this.band(); } }); setTimeout(() => { if (d.isConnected) { d.remove(); this.band(); } }, 8000);
    e.stamp.replaceChildren(d); e.vf.dataset.best = best ? '1' : '0';
    const T = this.e.total; if (points > 0) { T.classList.remove('kick'); void T.offsetWidth; T.classList.add('kick'); }
    this.band(); // 12-06 (2): at the foot of the band under the car, the callouts over it while it is up
    const now = performance.now(), lit = now - this.shotAt > 1000, go = (x) => { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); };
    if (lit) { this.shotAt = now; go(e.snap); } // one flash: a second camera inside the second stamps its number and lights nothing
    go(e.vf);
    return lit ? (still() ? 0.35 : 1) : 0; // how hard the world is lit by it (main.js)
  }
  // the car's box on the screen while a camera's picture is up: the brackets stand round it (12-06 (2): the number is in the band,
  // so while the band is up the lower brackets close in to the car's foot and stand clear of it)
  frameCar(b) {
    const px = Math.max(b.w * 0.2, 12), py = Math.max(b.h * 0.2, 10), pb = this.bandOn ? Math.min(py, Math.max(2, (this.gap || py) - 2)) : py, v = this.e.vf.style;
    v.left = (b.x - px).toFixed(1) + 'px'; v.top = (b.y - py).toFixed(1) + 'px'; v.width = (b.w + 2 * px).toFixed(1) + 'px'; v.height = (b.h + py + pb).toFixed(1) + 'px';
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
