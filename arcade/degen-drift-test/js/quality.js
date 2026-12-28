
export const QSTATE = { tier: 1, ultra: false, probe: false, race: false, timed: null, ultraX: 2.25 };
const ULTRA_ROOM = 9.5, ULTRA_SHARE = 0.57;
export class Pace {
constructor() { this.beat = 1000 / 60; this.raw = []; this.was = 0; this.drawn = -1e9; const q = new URLSearchParams(location.search); this.forced = q.get('rate') ?? (q.has('fixedres') ? 'full' : null); }
every(rate) { const hz = 1000 / this.beat; return Math.max(1, rate === 'full' ? Math.ceil(hz / 250 - 0.05) : Math.floor(hz / (Number(rate) || 60) + 0.05)); }
fps(rate) { return Math.round(1000 / this.beat / this.every(rate)); }
room(rate) { return this.beat * this.every(this.forced || rate); }
rates() { const L = []; for (const r of ['60', '120', 'full']) { const f = this.fps(r); if (!L.some((x) => x[1] === f)) L.push([r, f]); } return L; }
due(now, rate) {
const d = now - this.was, B = this.raw; this.was = now;
if (d > 0.5 && d < 250) { B.push(d); if (B.length >= 90) { B.sort((a, b) => a - b); const q = B[22], L = B.filter((x) => Math.abs(x - q) < q * 0.2); this.beat = L.reduce((a, b) => a + b, 0) / L.length; B.length = 0; } }
const n = this.every(this.forced || rate); if (n > 1 && now - this.drawn < (n - 0.5) * this.beat) return false;
this.drawn = now; return true;
}
}
export class Quality {
constructor(choice, touch) {
this.touch = touch;
const forced = new URLSearchParams(location.search).get('tier');
this.choice = forced !== null ? ['low', 'med', 'high', 'ultra'][Math.max(0, Math.min(3, Number(forced)))] : choice || 'auto';
this.tier = this.choice === 'auto' ? (touch ? 1 : 2) : { low: 0, med: 1, high: 2, ultra: 2 }[this.choice];
this.ultra = this.choice === 'ultra'; this.noUltra = false;
this.scale = 1; this.ema = 16.7; this.t = 0; this.slowT = 0; this.fastT = 0; this.ceiling = 1;
this.onTier = null; this.onScale = null; this.log = []; this.wait = 4; this.found = null; this.reads = 0; this.want = 1000 / 60;
this.fixedScale = new URLSearchParams(location.search).has('fixedres');
QSTATE.timed = (ms) => this.timed(ms);
this.sync();
}
get bloom() { return this.tier >= 2; }
get particles() { return [180, 360, 600][this.tier]; }
get skids() { return [900, 1800, 3000][this.tier]; }
get name() { return this.ultra ? 'ULTRA' : ['LOW', 'MEDIUM', 'HIGH'][this.tier]; }
sync() { QSTATE.tier = this.tier; QSTATE.ultra = this.ultra; { const h = this.ss(1.5, 9.2e6), u = this.ultraRatio(); QSTATE.ultraX = (u / h) * (u / h); } QSTATE.probe = this.choice === 'auto' && !this.touch && this.tier === 2 && !this.ultra && !this.noUltra && !this.fixedScale && this.reads < 4 && !this.fits(this.want); }
ss(mult, capPx) { const d = window.devicePixelRatio || 1, cap = Math.sqrt(capPx / Math.max(1, window.innerWidth * window.innerHeight)); return Math.max(Math.min(d, 2), Math.min(d * mult, 2, cap)); }
ultraRatio() { return this.ss(2, 11.5e6); }
maxRatio() { return this.ultra ? this.ultraRatio() : this.tier === 2 ? this.ss(1.5, 9.2e6) : [1, 2][this.tier]; }
floor() { return this.ultra ? 0.75 : this.tier === 2 ? 0.6 : this.tier === 1 ? 0.75 : 0.6; }
pixelRatio() { return (this.tier === 2 ? this.maxRatio() : Math.min(window.devicePixelRatio || 1, this.maxRatio())) * this.scale; }
set(choice) {
this.choice = choice;
const t = choice === 'auto' ? (this.touch ? 1 : 2) : { low: 0, med: 1, high: 2, ultra: 2 }[choice];
this.scale = 1; this.ceiling = 1; this.ultra = choice === 'ultra'; this.noUltra = false; this.found = null; this.reads = 0;
const was = this.tier; this.tier = t; this.sync();
if (t !== was) { if (this.onTier) this.onTier(t); } else if (this.onScale) this.onScale();
}
timed(ms) { ms /= this.scale * this.scale; this.found = this.found === null ? ms : Math.min(this.cost(), ms); this.foundPx = this.px(); this.reads++; this.sync(); }
px() { const r = this.ss(1.5, 9.2e6); return r * r * window.innerWidth * window.innerHeight; }
cost() { if (this.found === null) return null; const k = this.px() / this.foundPx; return this.found * Math.max(k, (1 + k) / 2); }
fits(room, ms = this.cost()) { return ms !== null && ms * Math.max(1.5, QSTATE.ultraX) <= Math.min(ULTRA_ROOM, ULTRA_SHARE * room); }
settle(room) {
this.want = room; this.sync();
if (this.choice !== 'auto' || this.tier !== 2 || this.noUltra || this.scale < 1 || this.touch || this.found === null || this.fits(room) === this.ultra) return false;
this.ultra = !this.ultra; this.slowT = 0; this.fastT = 0; this.wait = Math.max(this.wait, 1.5); this.sync();
this.log.push({ ultra: this.ultra, gpu: this.cost(), at: performance.now() }); this.changed();
return true;
}
hold(s = 3) { this.wait = s; }
sample(ms) {
if (ms <= 0) return;
if (this.ultra && this.choice === 'auto' && !this.fixedScale && this.wait <= 0) {
this.uSlow = ms > 24 ? (this.uSlow || 0) + Math.min(ms, 250) : Math.max(0, (this.uSlow || 0) - ms * 0.5);
if (this.uSlow > 1000) {
this.ultra = false; this.noUltra = true; this.uSlow = 0; this.scale = 1; this.ceiling = 1; this.slowT = 0; this.fastT = 0; this.longN = 0; this.wait = 1.5; this.ema = 16.7; this.sync();
this.log.push({ ultra: false, at: performance.now() }); this.changed();
return;
}
}
if (ms > 90) { this.longN = (this.longN || 0) + 1; if (this.longN < 8) return; ms = 90; } else if (ms < 33) this.longN = 0;
if (this.wait > 0) { this.wait -= ms / 1000; return; }
this.ema += (ms - this.ema) * 0.08;
this.t += ms / 1000;
if (this.t < 0.5 || this.fixedScale) return;
this.t = 0;
const slow = this.ema > 19.5, steady = this.ema < 17.6;
if (slow) { this.fastT = 0; this.slowT += 0.5; if (this.scale > this.floor() + 1e-3) { this.ceiling = Math.min(this.ceiling, this.scale); this.scale = Math.max(this.floor(), this.scale * 0.88); this.changed(); } else if (this.choice === 'auto' && this.tier > 0 && this.slowT > 4) { this.tier--; this.scale = 1; this.ceiling = 1; this.slowT = 0; this.sync(); this.log.push({ tier: this.tier, at: performance.now() }); if (this.onTier) this.onTier(this.tier); } }
else { this.slowT = 0; if (steady && this.scale < 1) { this.fastT += 0.5; if (this.fastT > (this.scale < this.ceiling ? 2 : 6)) { this.scale = Math.min(1, this.scale * 1.08); this.fastT = 0; this.changed(); } } }
}
changed() { if (this.onScale) this.onScale(); }
}

