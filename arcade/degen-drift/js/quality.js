// DRIFTLINE: quality tiers and adaptive resolution.
// Tiers: 0 low (pixel ratio <= 1, fewer trees and puffs, no bloom), 1 medium (<= 2, no bloom), 2 high (<= 2, bloom).
// 11-26 (Evrtek: "a lot of jagged lines in the cars"): medium went from 1.5 to 2 (a phone held sideways draws about
// 1690x780 instead of 1270x590), and on medium and high the adaptive scale stops at 75%, not 60%.
// AUTO starts phones and tablets on medium and computers on high. Resolution then adapts inside the tier: every half
// second the smoothed frame time is checked; slow frames scale the render down (to 75% at the least on medium and high, 60% on low), steady frames
// at the display's own rate probe back up a step at a time. If the scale has bottomed out and frames are still slow
// for three seconds, AUTO drops a tier. A manual tier never moves on its own (only its resolution does).
// 11-30 (ruling 54: "I don't feel like we're tasking the GPU's yet at all on PC"): ULTRA, for strong computers. It is
// the high tier (tier stays 2, so everything that reads the tier sees high) with `ultra` set: the picture is drawn at
// up to twice the display's pixels each way (about nine million at the most) and the post pass and the wet road's mirror work finer
// (post.js, planar.js). Picked by hand it stays, as any picked tier does. AUTO only goes there when the post pass has
// timed the GPU on the high tier and found room (post.js's probe; a browser with no GPU timer never goes), and the
// first second's worth of slow frames takes it back to high for the rest of the session, before any resolution is given up.
// QSTATE is the same state for the modules that cannot reach this object (the world, the post pass).
export const QSTATE = { tier: 1, ultra: false, probe: false, promote: null, giveUp: null, ultraX: 2.25 }; // ultraX: ULTRA's pixels over HIGH's here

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
  // ULTRA: twice the display's pixels each way where that stays under about nine million pixels (a 1080p window is
  // drawn at 4K, a 1440p one at about one and a half times; a 4K screen is nine million already: there ULTRA keeps
  // the display's own and spends on the finer passes only). Never under what HIGH draws.
  // 11-30 round 2 (Evrtek: work the GPU): HIGH too is drawn finer than the display, half again each way (a 1440p
  // window at 4K; about nine million pixels at the most), ULTRA up to twice (about eleven and a half million: a 1080p window at 4K, a 1440p one at 1.77x). A display that is
  // already fine (pixel ratio 2 and up) is drawn as before. HIGH may give more of it back when frames run slow (to
  // 60%, which is about the display's own pixels) before AUTO leaves the tier.
  ss(mult, capPx) { const d = window.devicePixelRatio || 1, cap = Math.sqrt(capPx / Math.max(1, window.innerWidth * window.innerHeight)); return Math.max(Math.min(d, 2), Math.min(d * mult, 2, cap)); }
  ultraRatio() { return this.ss(2, 11.5e6); } // (11.5 million, not 15: at 5120x2880 two laps of four read 11.7 and 12.4 ms on a shared RTX 3070, over ULTRA's 11; this is 0.77 of those pixels)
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
  // AUTO only: the post pass found the GPU has room on high (ms: its median there). Returns whether it went.
  tryUltra(ms) {
    if (this.choice !== 'auto' || this.tier !== 2 || this.ultra || this.noUltra || this.scale < 1 || this.touch) return false;
    this.ultra = true; this.slowT = 0; this.fastT = 0; this.wait = Math.max(this.wait, 1.5); this.sync();
    this.log.push({ ultra: true, gpu: ms, at: performance.now() }); this.changed();
    return true;
  }
  // frame: ms since the last frame
  hold(s = 3) { this.wait = s; }
  sample(ms) {
    if (ms <= 0) return;
    // 11-30: AUTO's ULTRA is watched in real time, ahead of everything below: a second's worth of slow frames (each
    // counted for a quarter of a second at the most, so a hitch or two is not a trend; good frames pay it back at half
    // the rate) and it goes, whole, before any resolution is given up for it, and stays gone this session
    if (this.ultra && this.choice === 'auto' && !this.fixedScale && this.wait <= 0) {
      this.uSlow = ms > 24 ? (this.uSlow || 0) + Math.min(ms, 250) : Math.max(0, (this.uSlow || 0) - ms * 0.5);
      if (this.uSlow > 1000) {
        this.ultra = false; this.noUltra = true; this.uSlow = 0; this.scale = 1; this.ceiling = 1; this.slowT = 0; this.fastT = 0; this.longN = 0; this.wait = 1.5; this.ema = 16.7; this.sync();
        this.log.push({ ultra: false, at: performance.now() }); this.changed();
        return;
      }
    }
    // a hitch (a shader compiling, the tab waking) is not a trend, but a string of them is: a device that cannot reach
    // 11 fps at all must still step down (day 4; before, every such frame was ignored and AUTO never moved)
    if (ms > 90) { this.longN = (this.longN || 0) + 1; if (this.longN < 8) return; ms = 90; } else if (ms < 33) this.longN = 0; // only a quick frame says the long one was a hitch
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
