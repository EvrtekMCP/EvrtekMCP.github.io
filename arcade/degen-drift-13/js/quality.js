
export const QSTATE = { tier: 1, ultra: false, probe: false, promote: null, giveUp: null, ultraX: 2.25 };
export class Quality {
constructor(choice, touch) {
this.touch = touch;
const forced = new URLSearchParams(location.search).get('tier');
this.choice = forced !== null ? ['low', 'med', 'high', 'ultra'][Math.max(0, Math.min(3, Number(forced)))] : choice || 'auto';
this.tier = this.choice === 'auto' ? (touch ? 1 : 2) : { low: 0, med: 1, high: 2, ultra: 2 }[this.choice];
this.ultra = this.choice === 'ultra'; this.noUltra = false;
this.scale = 1; this.ema = 16.7; this.t = 0; this.slowT = 0; this.fastT = 0; this.ceiling = 1;
this.onTier = null; this.onScale = null; this.log = []; this.wait = 4;
this.fixedScale = new URLSearchParams(location.search).has('fixedres');
QSTATE.promote = (ms) => this.tryUltra(ms); QSTATE.giveUp = () => { this.noUltra = true; this.sync(); };
this.sync();
}
get bloom() { return this.tier >= 2; }
get particles() { return [180, 360, 600][this.tier]; }
get skids() { return [900, 1800, 3000][this.tier]; }
get name() { return this.ultra ? 'ULTRA' : ['LOW', 'MEDIUM', 'HIGH'][this.tier]; }
sync() { QSTATE.tier = this.tier; QSTATE.ultra = this.ultra; { const h = this.ss(1.5, 9.2e6), u = this.ultraRatio(); QSTATE.ultraX = (u / h) * (u / h); } QSTATE.probe = this.choice === 'auto' && !this.touch && this.tier === 2 && !this.ultra && !this.noUltra && !this.fixedScale; }
ss(mult, capPx) { const d = window.devicePixelRatio || 1, cap = Math.sqrt(capPx / Math.max(1, window.innerWidth * window.innerHeight)); return Math.max(Math.min(d, 2), Math.min(d * mult, 2, cap)); }
ultraRatio() { return this.ss(2, 11.5e6); }
maxRatio() { return this.ultra ? this.ultraRatio() : this.tier === 2 ? this.ss(1.5, 9.2e6) : [1, 2][this.tier]; }
floor() { return this.ultra ? 0.75 : this.tier === 2 ? 0.6 : this.tier === 1 ? 0.75 : 0.6; }
pixelRatio() { return (this.tier === 2 ? this.maxRatio() : Math.min(window.devicePixelRatio || 1, this.maxRatio())) * this.scale; }
set(choice) {
this.choice = choice;
const t = choice === 'auto' ? (this.touch ? 1 : 2) : { low: 0, med: 1, high: 2, ultra: 2 }[choice];
this.scale = 1; this.ceiling = 1; this.ultra = choice === 'ultra'; this.noUltra = false;
const was = this.tier; this.tier = t; this.sync();
if (t !== was) { if (this.onTier) this.onTier(t); } else if (this.onScale) this.onScale();
}
tryUltra(ms) {
if (this.choice !== 'auto' || this.tier !== 2 || this.ultra || this.noUltra || this.scale < 1 || this.touch) return false;
this.ultra = true; this.slowT = 0; this.fastT = 0; this.wait = Math.max(this.wait, 1.5); this.sync();
this.log.push({ ultra: true, gpu: ms, at: performance.now() }); this.changed();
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

