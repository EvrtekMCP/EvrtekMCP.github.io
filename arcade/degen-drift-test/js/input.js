
import { view } from './fit.js?v=1.4.2-smooth1';
import { TUNING } from './config.js?v=1.4.2-smooth1';
import { sweep } from './sweep.js?v=1.4.2-smooth1';
import { lefty, thumbs } from './access.js?v=1.4.2-smooth1';
import { shapeStick } from './stick.js?v=1.4.2-smooth1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ACTIONS = [
['left', 'Steer left', 'KeyA'], ['right', 'Steer right', 'KeyD'], ['up', 'Throttle', 'KeyW'], ['down', 'Brake / reverse', 'KeyS'],
['hand', 'Handbrake', 'Space'], ['nos', 'Nitrous', 'KeyN'], ['reset', 'Reset', 'KeyR'], ['pause', 'Pause', 'Escape'],
];
if (sweep('camview')) ACTIONS.splice(-1, 0, ['view', 'Camera', 'KeyC']);
const ALT = { view: [], left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], hand: [], nos: ['KeyE'], reset: ['ShiftLeft', 'ShiftRight'], pause: ['KeyP'] };
export const keyName = (code) => (!code ? 'None' : { Space: 'Space', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', Enter: 'Enter', Backspace: 'Backspace', Tab: 'Tab' }[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num '));
export const NOT = /^(Tab|Enter|NumpadEnter|Backquote|F\d+|(Control|Alt|Meta|OS)(Left|Right)?|ContextMenu|CapsLock|NumLock|ScrollLock|PrintScreen)$/;
const MOD = /^(Control|Alt|Meta|OS)(Left|Right)?$/;
export const fixedElsewhere = (a, code) => Object.keys(ALT).some((x) => x !== a && ALT[x].includes(code));
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const two = (d) => `<path class="pk" d="${d}"/><path class="pp" d="${d}"/>`;
const PAD = {
gas: '<svg viewBox="0 0 60 104" aria-hidden="true">' + two('M14 5H46Q54 5 53.4 13L49 90Q48.5 98 41 98H19Q11.5 98 11 90L6.6 13Q6 5 14 5Z') + [18, 34, 50, 66, 82].map((y, i) => [21.5 + i / 2, 38.5 - i / 2].map((x) => `<circle class="ph" cx="${x}" cy="${y}" r="${4.6 - i / 4}"/>`).join('')).join('') + '</svg>',
brake: '<svg viewBox="3 1 82 60" aria-hidden="true">' + two('M13 6H75Q83 6 82 14L78 48Q77 56 69 56H19Q11 56 10 48L6 14Q5 6 13 6Z') + '<path class="pr" d="M20.5 18L23 44M32.5 18L33.5 44M44 18V44M55.5 18L54.5 44M67.5 18L65 44"/></svg>',
hand: '<svg viewBox="2 3 74 72" aria-hidden="true"><g transform="translate(20 58) rotate(-44)"><path class="pk" d="M0 0H20M60 0H68" stroke-width="12"/><path class="pr s" d="M0 0H20"/><path class="pb" d="M61 0H68"/>' + two('M20 -7.5H54Q61 -7.5 61 0Q61 8 55 8Q50.5 11.5 46 8Q41.5 11.5 37 8Q32.5 11.5 28 8H20Q16 8 16 0Q16 -7.5 20 -7.5Z') + '<path class="pr" d="M27 -1.5H50"/></g>' + two('M5 72H43L38.5 61Q37 56.5 32 56.5H16Q11 56.5 9.5 61Z') + '</svg>',
nos: '<svg viewBox="0 0 44 64" aria-hidden="true">' + two('M12 24Q12 16 22 16Q32 16 32 24V51Q32 59 22 59Q12 59 12 51Z') + '<path class="pr" d="M13 31H31M13 45H31"/><path class="pk" d="M22 14V7M15 7H29" stroke-width="8"/><path class="pb" d="M22 14V7M15 7H29"/></svg>',
};
const RIM = '<path d="M24 71A33 33 0 1 1 76 71Q73 75 68 75H32Q27 75 24 71Z"/><path d="M18 46H40M82 46H60M50 58V75"/>';
const WHEEL = `<svg class="twr" viewBox="0 0 100 100" aria-hidden="true"><circle class="tw0" cx="50" cy="50" r="46"/><path class="tw1" pathLength="180" d="M50 4A46 46 0 0 1 50 96"/><path class="twn" d="M42.5 -1H57.5L50 11Z"/></svg><svg class="tww" viewBox="0 0 100 100" aria-hidden="true"><g class="pk">${RIM}</g><g class="twb">${RIM}</g><circle class="twh" cx="50" cy="48" r="10"/><path class="twm" d="M43 18.3A33 33 0 0 1 57 18.3"/></svg>`;
export class Input {
constructor(settings) {
this.settings = settings;
this.keys = new Set(); this.edges = new Set();
this.out = { steer: 0, throttle: 0, brake: 0, handbrake: 0, nos: false, analog: false };
this.touch = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && !matchMedia('(any-pointer: fine)').matches);
if (settings.keys) for (const [a, k] of Object.entries(settings.keys)) if (NOT.test(k) && !MOD.test(k)) delete settings.keys[a];
this.pad = null; this.padPrev = [];
this.t = { steer: 0, steerOn: false, throttle: 0, brake: 0, hand: 0, nos: false };
this.press = { source: 'none', raw: 0, base: 0, value: 0, forceSeen: false, radiusSeen: false, rMin: Infinity, rMax: 0, fMin: 1, fMax: 0 };
this.tilt = { on: false, angle: 0, neutral: null, ok: false };
addEventListener('keydown', (e) => {
const mod = (e.ctrlKey || e.metaKey || e.altKey) && !MOD.test(e.code);
if (mod && !this.capturing && !(this.racing && this.racing() && Object.values(this.settings.keys || {}).some((k) => MOD.test(k)))) return;
if (e.repeat || e.navTook) return;
const k = e.code;
if (e.target && e.target.closest && e.target.closest('input[type="text"], textarea')) { if (k === 'Escape') this.edges.add(k); return; }
if (e.target && e.target.closest && e.target.closest('input[type="range"]') && /^Arrow/.test(k)) return;
if (this.capturing) { e.preventDefault(); const done = this.capturing; this.capturing = null; done(k === 'Escape' ? null : k); return; }
if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) || this.mapped().has(k)) e.preventDefault();
this.keys.add(k); this.edges.add(k);
});
addEventListener('pointerdown', (e) => { if (this.capturing && !(e.target.closest && e.target.closest('[data-act="rebind"]'))) this.letGo(); }, true);
addEventListener('keyup', (e) => this.keys.delete(e.code));
addEventListener('blur', () => this.keys.clear());
}
edge(...codes) { let hit = false; for (const c of codes) if (this.edges.has(c)) hit = true; return hit; }
keysFor(a) {
const def = ACTIONS.find((x) => x[0] === a)[2], ks = this.settings.keys;
if (a === 'view' && ks && !ks.view && ACTIONS.some((x) => x[0] !== a && ks[x[0]] === def)) return [];
if (ks && sweep('settabs')) return [ks[a] || def, ...ALT[a].filter((k) => !ACTIONS.some((x) => x[0] !== a && ks[x[0]] === k)), ...(a === 'pause' && ks[a] ? ['Escape'] : [])];
return [(ks && ks[a]) || def, ...ALT[a]];
}
held(a) { for (const k of this.keysFor(a)) if (this.keys.has(k)) return true; return false; }
pressed(a) { return this.edge(...this.keysFor(a)); }
mapped() { const m = new Set(); for (const [a] of ACTIONS) for (const k of this.keysFor(a)) m.add(k); return m; }
capture(done, undo = null) { this.capturing = done; this.undo = undo; this.keys.clear(); }
letGo() { if (!this.capturing) return; this.capturing = null; const f = this.undo; this.undo = null; if (f) f(); }
endFrame() { this.edges.clear(); }
mountTouch(root) {
this.root = root;
root.innerHTML = `
      <div class="tc-steer" id="tc-steer"><div class="tc-rest" id="tc-rest"><i></i></div><div class="tc-ring" id="tc-ring"><div class="tc-knob" id="tc-knob"></div></div><div class="tc-tilt" id="tc-tilt"><span></span></div></div>
      <div class="tc-right">
        <button class="tc-btn tc-nos" id="tc-nos" hidden aria-label="Nitrous"><svg viewBox="0 0 40 40"><path d="M14 6h12v6l3 3v19a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V15l3-3z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 22h10M15 28h10" stroke="currentColor" stroke-width="3"/></svg></button>
        <button class="tc-btn tc-brake" id="tc-brake" aria-label="Brake"><svg viewBox="0 0 40 40"><rect x="6" y="11" width="28" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M11 17h18M11 21h18M11 25h18" stroke="currentColor" stroke-width="2"/></svg></button>
        <button class="tc-btn tc-hand" id="tc-hand" aria-label="Handbrake"><svg viewBox="0 0 40 40"><path d="M10 32 L28 10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="9" r="5" fill="currentColor"/><path d="M6 33h14" stroke="currentColor" stroke-width="3"/></svg></button>
        <div class="tc-gas" id="tc-gas"><div class="tc-fill" id="tc-gas-fill"></div><svg viewBox="0 0 40 64"><rect x="9" y="6" width="22" height="52" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 16h12M14 22h12M14 28h12M14 34h12M14 40h12M14 46h12" stroke="currentColor" stroke-width="2"/></svg></div>
        <div class="tc-slider" id="tc-slider"><div class="tc-fill" id="tc-slider-fill"></div><div class="tc-grip" id="tc-grip"></div></div>
        <div class="tc-gauge" id="tc-gauge"><div class="tc-gfill" id="tc-gfill"></div><div class="tc-glabel" id="tc-glabel">AREA</div></div>
      </div>`;
const $ = (id) => root.querySelector('#' + id);
if ((this.pads = sweep('pads'))) for (const k in PAD) $('tc-' + k).querySelector('svg').outerHTML = PAD[k];
if ((this.wheel = sweep('tiltwheel'))) $('tc-tilt').innerHTML = WHEEL;
this.el = { steer: $('tc-steer'), ring: $('tc-ring'), knob: $('tc-knob'), tiltEl: $('tc-tilt'), nos: $('tc-nos'), brake: $('tc-brake'), hand: $('tc-hand'), gas: $('tc-gas'), gasFill: $('tc-gas-fill'), slider: $('tc-slider'), sliderFill: $('tc-slider-fill'), grip: $('tc-grip'), gauge: $('tc-gauge'), gfill: $('tc-gfill'), glabel: $('tc-glabel') };
this.owners = new Map();
this.stick = { id: null, x0: 0, y0: 0 };
const opts = { passive: false };
root.addEventListener('touchstart', (e) => this.onTouch(e, 'start'), opts);
root.addEventListener('touchmove', (e) => this.onTouch(e, 'move'), opts);
root.addEventListener('touchend', (e) => this.onTouch(e, 'end'), opts);
root.addEventListener('touchcancel', (e) => this.onTouch(e, 'end'), opts);
this.applyLayout();
}
applyLayout() {
if (!this.el) return;
const s = this.settings; thumbs(s);
this.root.dataset.throttle = s.throttle; this.root.dataset.steer = s.steer;
this.el.slider.hidden = s.throttle !== 'slider';
this.el.gas.hidden = s.throttle === 'slider';
this.el.gauge.hidden = s.throttle !== 'pressure';
this.el.tiltEl.hidden = s.steer !== 'tilt';
this.tilt.on = s.steer === 'tilt';
if (this.tilt.on) this.startTilt(false);
if (sweep('tiltkeeps')) { this.wakeTilt(); this.showSteer(); }
}
steerBy() { const s = this.settings.steer; return s === 'tilt' && sweep('tiltkeeps') && !(this.tilt.ok && performance.now() - this.tilt.at < 2000) ? 'stick' : s; }
showSteer() { const s = this.steerBy(); this.steerShown = s; this.root.dataset.steer = s; this.el.tiltEl.hidden = s !== 'tilt'; }
async wakeTilt() {
if (this.settings.steer !== 'tilt' || this.tiltBound || this.tiltNo || this.asking) return;
try { const M = typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent; if (M && typeof M.requestPermission === 'function' && (await M.requestPermission()) !== 'granted') this.tiltNo = true; else await this.startTilt('yes'); } catch (e) { }
}
showNos(on) { if (this.el) this.el.nos.hidden = !on; }
hit(x, y) {
const away = (el) => { if (!el || el.hidden) return Infinity; const r = el.getBoundingClientRect(); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
const slider = this.settings.throttle === 'slider';
let best = null, bd = 10.001;
for (const [name, el] of [['nos', this.el.nos], ['hand', this.el.hand], ['brake', this.el.brake], slider ? ['slider', this.el.slider] : ['gas', this.el.gas]]) {
const d = away(el); if (d < bd) { bd = d; best = name; }
}
if (best) return best;
if (this.wheel && !this.el.tiltEl.hidden && away(this.el.tiltEl) < 10) return 'wheel';
if (lefty()) return x >= view.x + view.w * 0.5 && y > view.y + view.h * 0.3 && this.steerBy() === 'stick' && !document.elementsFromPoint(x, y).some((e) => e.dataset && e.dataset.tpass != null) ? 'stick' : null;
if (x < view.x + view.w * 0.5 && this.steerBy() === 'stick') return 'stick';
return null;
}
onTouch(e, phase) {
e.preventDefault();
for (const t of e.changedTouches) {
const id = t.identifier;
if (phase === 'start') {
const what = this.hit(t.clientX, t.clientY);
if (!what && sweep('thumbguard') && performance.now() - (this.shownAt || 0) < 400) continue;
if (what === 'wheel') this.wheelAt = [performance.now(), t.clientX, t.clientY];
if (!what) { const pb = document.getElementById('pause-btn').getBoundingClientRect(); if (t.clientX >= pb.left - 8 && t.clientX <= pb.right + 8 && t.clientY >= pb.top - 8 && t.clientY <= pb.bottom + 8 && this.onPause) this.onPause(); else { const x = document.elementsFromPoint(t.clientX, t.clientY).find((e) => e.dataset && e.dataset.tpass !== undefined); if (x) x.click(); } continue; }
this.owners.set(id, what);
if (what === 'stick') { this.stick = { id, x0: t.clientX, y0: t.clientY }; const r = this.el.steer.getBoundingClientRect(); this.el.ring.style.transform = `translate(${t.clientX - r.left - 60}px, ${t.clientY - r.top - 60}px)`; this.el.ring.classList.add('on'); this.el.steer.classList.add('held'); }
if (what === 'gas') this.pressStart(t);
}
const what = this.owners.get(id);
if (!what) continue;
if (phase === 'end') { this.owners.delete(id); if (what === 'wheel' && performance.now() - this.wheelAt[0] < 450 && Math.hypot(t.clientX - this.wheelAt[1], t.clientY - this.wheelAt[2]) < 24) this.tapWheel(); if (what === 'stick') { this.t.steer = 0; this.t.steerOn = false; this.el.ring.classList.remove('on'); this.el.steer.classList.remove('held'); this.el.knob.style.transform = ''; } continue; }
if (phase === 'move' && what !== 'stick' && what !== 'slider' && what !== 'wheel') { const now = this.hit(t.clientX, t.clientY); if (now && now !== 'stick' && now !== 'wheel' && now !== what) { this.owners.set(id, now); if (now === 'gas') this.pressStart(t); } }
if (what === 'stick') {
const dx = clamp((t.clientX - this.stick.x0) / 62, -1, 1);
this.t.steer = -dx; this.t.steerOn = true;
this.el.knob.style.transform = `translateX(${dx * 42}px)`;
}
if (what === 'slider') { const r = this.el.slider.getBoundingClientRect(); this.t.sliderV = clamp(1 - (t.clientY - r.top - 14) / (r.height - 28), 0, 1); }
if (this.owners.get(id) === 'gas') this.pressRead(t);
}
let gas = false, brake = false, hand = false, nos = false, slider = false;
for (const [, w] of this.owners) { if (w === 'gas') gas = true; if (w === 'brake') brake = true; if (w === 'hand') hand = true; if (w === 'nos') nos = true; if (w === 'slider') slider = true; }
if (!slider) this.t.sliderV = 0;
this.t.gas = gas; this.t.brake = brake ? 1 : 0; this.t.hand = hand ? 1 : 0; this.t.nos = nos;
if (!gas) this.press.value = 0;
for (const [k, on] of [['brake', brake], ['hand', hand], ['nos', nos], ['gas', gas]]) this.el[k].classList.toggle('down', on);
}
pressStart(t) { this.press.touchBase = Infinity; this.press.t0 = performance.now(); this.pressRead(t); }
pressRead(t) {
const P = this.press, f = t.force || 0, r = Math.max(t.radiusX || 0, t.radiusY || 0), FLOOR = 0.25;
if (f > 0 && f < 1 && Math.abs(f - 0.5) > 1e-3) P.forceSeen = true;
if (f > 0) { P.fMin = Math.min(P.fMin, f); P.fMax = Math.max(P.fMax, f); if (P.fMax - P.fMin > 0.02) P.forceSeen = true; }
if (r > 0) { P.rMin = Math.min(P.rMin, r); P.rMax = Math.max(P.rMax, r); if (P.rMax - P.rMin >= 0.9) P.radiusSeen = true; if (performance.now() - P.t0 < 90) P.touchBase = Math.min(P.touchBase, r); }
const want = this.settings.pressure;
let src = want === 'auto' ? (P.forceSeen ? 'force' : r > 0 ? 'area' : 'position') : want;
if (src === 'force' && !(f > 0)) src = r > 0 && want === 'auto' ? 'area' : 'position';
if (src === 'area' && !(r > 0)) src = 'position';
let v;
if (src === 'force') { P.raw = f; v = FLOOR + (1 - FLOOR) * clamp((f - 0.12) / 0.55, 0, 1); }
else if (src === 'area') { const base = isFinite(P.touchBase) ? P.touchBase : r; P.raw = r; P.base = base; v = FLOOR + (1 - FLOOR) * clamp((r - base) / Math.max(1.5, base * 0.45), 0, 1); }
else { const rc = this.el.gas.getBoundingClientRect(); P.raw = t.clientY; v = clamp(1 - (t.clientY - rc.top) / rc.height, FLOOR, 1); }
P.source = src; P.target = v;
}
async startTilt(fromGesture) {
if (this.tiltBound) return true;
try {
if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
if (!fromGesture) return false;
this.asking = fromGesture !== 'yes';
const r = fromGesture === 'yes' ? 'granted' : await DeviceMotionEvent.requestPermission(); this.asking = false; if (r !== 'granted') return false;
if (this.tiltBound) return true;
}
} catch (e) { this.asking = false; return false; }
addEventListener('devicemotion', (e) => {
const g = e.accelerationIncludingGravity; if (!g || g.x === null) return;
const a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
const sx = g.x * Math.cos(a) - g.y * Math.sin(a), sy = g.x * Math.sin(a) + g.y * Math.cos(a);
this.tilt.angle = Math.atan2(sy, sx); this.tilt.ok = true; this.tilt.at = performance.now();
if (this.tilt.neutral === null) this.tilt.neutral = this.tilt.angle;
});
this.tiltBound = true; return true;
}
centreTilt() { this.tilt.neutral = this.tilt.ok ? this.tilt.angle : null; }
turnWheel(steer) {
const q = Math.round(-steer * 90); if (q === this.wheelQ) return; this.wheelQ = q;
const E = this.wheelE ||= [this.el.tiltEl.querySelector('.tww'), this.el.tiltEl.querySelector('.tw1')];
E[0].style.transform = `rotate(${q}deg)`; E[1].style.strokeDasharray = `${Math.abs(q)} 400`; E[1].style.transform = q < 0 ? 'scaleX(-1)' : '';
}
tapWheel() { this.centreTilt(); const w = this.el.tiltEl; w.classList.remove('blink'); void w.offsetWidth; w.classList.add('blink'); }
fillGas(to, dt) { const v = this.gasV || 0; if (v === to) return; const n = v + (to - v) * Math.min(1, dt * 20); this.gasV = Math.abs(to - n) < 0.01 ? to : n; this.el.gasFill.style.height = (this.gasV * 100).toFixed(1) + '%'; }
read(dt) {
const k = this.keys, o = this.out;
let steer = 0, thr = 0, brk = 0, hand = 0, nos = false, analog = false;
if (this.held('left')) steer += 1;
if (this.held('right')) steer -= 1;
if (this.held('up')) thr = 1;
if (this.held('down')) brk = 1;
if (this.held('hand')) hand = 1;
if (this.held('nos')) nos = true;
void k;
const pads = navigator.getGamepads ? navigator.getGamepads() : [];
const gp = pads && [...pads].find((p) => p && p.connected);
this.pad = gp || null;
if (gp) {
const ax = gp.axes[0] || 0, dz = 0.12;
if (Math.abs(ax) > dz) { steer = -Math.sign(ax) * (Math.abs(ax) - dz) / (1 - dz); analog = true; }
const b = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0);
thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6)); hand = Math.max(hand, b(0), b(5)); if (b(1) > 0.5) nos = true;
const prev = this.padPrev; const press = (i) => b(i) > 0.5 && !(prev[i] > 0.5);
if (press(3)) this.edges.add('PadReset'); if (press(9)) this.edges.add('PadPause'); if (press(4)) this.edges.add('PadView'); if (press(0)) this.edges.add('PadA');
if (press(1)) this.edges.add('PadB');
this.padPrev = gp.buttons.map((x) => x.value || (x.pressed ? 1 : 0));
}
if (this.el) {
const t = this.t, s = this.settings, by = this.steerBy();
if (by === 'stick' && t.steerOn) { steer = shapeStick(t.steer, TUNING.steer, TUNING.assist); analog = true; }
if (by === 'tilt' && this.tilt.ok && this.tilt.neutral !== null) { steer = clamp(-wrap(this.tilt.angle - this.tilt.neutral) / (28 * Math.PI / 180), -1, 1); if (Math.abs(steer) < 0.04) steer = 0; analog = true; }
if (sweep('tiltkeeps') && by !== this.steerShown) this.showSteer();
if (this.wheel && by === 'tilt') this.turnWheel(steer);
if (s.throttle === 'slider') { thr = Math.max(thr, t.sliderV || 0); this.el.sliderFill.style.height = ((t.sliderV || 0) * 100) + '%'; this.el.grip.style.bottom = `calc(${(t.sliderV || 0) * 100}% - ${(t.sliderV || 0) * 28}px)`; }
else if (s.throttle === 'buttons') { thr = Math.max(thr, t.gas ? 1 : 0); if (this.pads) this.fillGas(t.gas ? 1 : 0, dt); }
else {
const P = this.press; P.value += ((t.gas ? P.target || 0 : 0) - P.value) * Math.min(1, dt * 14);
thr = Math.max(thr, P.value);
this.el.gfill.style.height = (P.value * 100) + '%';
this.el.gasFill.style.height = (P.value * 100) + '%';
this.el.gauge.classList.toggle('full', P.value > 0.97);
if (this.wheel && this.el.glabel.hidden === !!this.dev) this.el.glabel.hidden = !this.dev;
this.el.glabel.textContent = P.source === 'force' ? 'FORCE ' + P.raw.toFixed(2) : P.source === 'area' ? 'AREA ' + P.raw.toFixed(1) : t.gas ? 'POSITION' : (P.forceSeen ? 'FORCE' : P.radiusSeen ? 'AREA' : '---');
}
brk = Math.max(brk, t.brake); hand = Math.max(hand, t.hand); nos = nos || t.nos;
}
o.steer = steer; o.throttle = thr; o.brake = brk; o.handbrake = hand; o.nos = nos; o.analog = analog;
return o;
}
}

