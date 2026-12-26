
import { TUNING } from '../config.js?v=1.4.2-smooth1';
import * as G from '../garage.js?v=1.4.2-smooth1';
import { CATEGORIES } from '../data/upgrades.js?v=1.4.2-smooth1';
import { FOES, STAIRS, STAIRS_125 } from '../data/foes.js?v=1.4.2-smooth1';
import { camLap } from '../scoring.js?v=1.4.2-smooth1';
import { matchCfg, bandTarget } from './match.js?v=1.4.2-smooth1';
export const DUELS = Object.fromEntries(FOES.map((f) => { const S = (TUNING.duels.stairs === 1 ? STAIRS_125 : STAIRS)[f.step - 1]; return [f.course, { foe: f.id, rival: f.car.id, who: f.who, paint: f.car.look.paint, parts: null, step: S.step, pace: S.pace, gas: S.gas ?? S.pace, keep: 1, angle: f.angle, mistakes: S.mistakes, vmax: S.top ?? undefined, line: f.card, racing: true }]; }));
export const duelCfg = (courseId, p, read = null) => matchCfg(DUELS[courseId], p, read);
export const RULES = {
pts: 10,
dead: 3,
warm: 8,
warmM: 120,
hyst: 1,
contactPts: 2000,
hitSpeed: 2.0, apart: 0.6, rubMax: 2.5,
tie: 2500,
clear: { on: 1, m: 100, hold: 3, from: 0.4, legs: [2, 3], points: 1 },
rivalChase: 0,
};
const onRoad = (tr, c) => Math.abs(c.lat) <= tr.half[c.trackI] + 0.6;
const C = [1.25, -1.25], R = 1.02;
export function contact(a, b) {
let best = null;
if (Math.abs((a.y || 0) - (b.y || 0)) > 3) return null;
for (const ca of C) for (const cb of C) {
const ax = a.x + Math.sin(a.psi) * ca, az = a.z + Math.cos(a.psi) * ca, bx = b.x + Math.sin(b.psi) * cb, bz = b.z + Math.cos(b.psi) * cb;
const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
if (d < 2 * R && (!best || d < best.d)) best = { d, nx: dx / (d || 1), nz: dz / (d || 1) };
}
if (!best) return null;
const { d, nx, nz } = best, push = (2 * R - d) / 2 + 0.01;
a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), closing = va + vb;
if (closing > 0) {
const j = closing * 0.6;
a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j;
a.r *= 0.7; b.r *= 0.7;
}
return { fault: va >= vb ? 'a' : 'b', speed: Math.max(0, closing) };
}
const newCount = () => ({ on: false, t: 0, n: 0, wait: false, best: 0, won: false });
export class Leg {
constructor(track, course, player, rival, driver, playerLeads, decider = false, before = 0) {
const G = course.duel.grid, front = G[0][0], back = G[1][0];
this.track = track; this.cfg = DUELS[course.id]; this.player = player; this.rival = rival; this.driver = driver;
this.playerLeads = playerLeads; this.decider = decider; this.before = before;
this.pStart = playerLeads ? front : back; this.rStart = playerLeads ? back : front;
this.finishAt = front + track.length;
this.pDist = this.pStart; this.rDist = this.rStart; this.pPrevS = null; this.rPrevS = null;
this.t = 0; this.rFinishT = null; this.pFinishT = null; this.contacts = 0; this.bumps = 0; this.rubs = 0; this.touch = null;
this.pPts = 0; this.rPts = 0; this.pen = 0; this.counting = false; this.best = 0; this.worst = 0;
this.chasing = !playerLeads && !decider; this.chase = newCount(); this.resets = 0; this.resetT = -99; this.pMax = -1e9;
this.rChasing = playerLeads && !decider && RULES.rivalChase > 0; this.rchase = newCount(); this.pResetT = -99; this.rMax = -1e9; this.pXZ = null;
this.clearT = 0; this.clearSide = 0; this.outright = null; this.by = null; this.done = false; this.events = []; this.passes = 0; this.wasAhead = playerLeads;
this.leadOn = Math.sign(before);
this.bandHi = 0; this.bandLo = 0;
}
slots(course) { const G = course.duel.grid; return this.playerLeads ? { player: G[0], rival: G[1] } : { player: G[1], rival: G[0] }; }
lead() { return this.pDist - this.rDist; }
score() { return this.pPts - this.rPts - this.pen; }
balance() { return this.before + this.score(); }
progress() { const len = this.finishAt - Math.min(this.pStart, this.rStart); return Math.max(0, Math.min(1, (Math.max(this.pDist, this.rDist) - Math.min(this.pStart, this.rStart)) / len)); }
step(dt, racing = true) {
if (this.done) return;
const tr = this.track;
if (racing) {
this.driver.toLine = this.finishAt - this.rDist;
const inp = this.driver.drive(this.rival, dt, this.player);
this.rival.step(dt, inp);
for (const e of this.rival.events) if (e.type === 'shift') this.events.push({ type: 'rshift', up: e.up, cut: e.cut });
this.rival.events.length = 0;
this.t += dt;
}
if (this.pPrevS !== null) this.pDist += tr.ds(this.pPrevS, this.player.s); this.pPrevS = this.player.s;
if (this.rPrevS !== null) this.rDist += tr.ds(this.rPrevS, this.rival.s); this.rPrevS = this.rival.s;
if (!racing) return;
if (this.rFinishT === null && this.rDist >= this.finishAt) { this.rFinishT = this.t; this.events.push({ type: 'rivalFinished' }); this.end(null); return; }
{ const P = this.player, j = this.pXZ && (P.x - this.pXZ[0]) ** 2 + (P.z - this.pXZ[1]) ** 2 > 2.5 ** 2 && P.speed < 1; this.pXZ = [P.x, P.z]; if (j) this.pResetT = this.t; }
const c = contact(this.player, this.rival);
if (c) {
if (this.touch && this.t - this.touch.t0 > RULES.rubMax) this.touch = null;
if (!this.touch) { this.touch = { t0: this.t, hit: false, bump: false }; this.rubs++; this.events.push({ type: 'rub', speed: c.speed }); }
this.touch.t = this.t;
if (c.speed >= RULES.hitSpeed) {
if (c.fault === 'a' && !this.touch.hit) { this.touch.hit = true; this.contacts++; this.pen += RULES.contactPts; this.events.push({ type: 'contact', fault: 'player', speed: c.speed, pts: RULES.contactPts }); }
else if (c.fault === 'b' && !this.touch.bump) { this.touch.bump = true; this.bumps++; this.events.push({ type: 'contact', fault: 'rival', speed: c.speed }); }
}
} else if (this.touch && this.t - this.touch.t > RULES.apart) this.touch = null;
const L = this.lead();
const dr = this.driver;
if (dr && dr.cfg && dr.cfg.band && TUNING.duels.band > 0) {
const want = bandTarget(L, this.chasing), r = TUNING.duels.bandRate * dt;
dr.band += Math.max(-r, Math.min(r, want - dr.band));
this.bandHi = Math.max(this.bandHi, dr.band); this.bandLo = Math.min(this.bandLo, dr.band);
}
if (this.wasAhead ? L < -RULES.hyst : L > RULES.hyst) { this.wasAhead = !this.wasAhead; this.passes++; this.events.push({ type: this.wasAhead ? 'pass' : 'passed' }); }
if (!this.counting && this.t >= RULES.warm && Math.max(this.pDist - this.pStart, this.rDist - this.rStart) >= RULES.warmM) { this.counting = true; this.events.push({ type: 'counting' }); }
if (this.counting) {
const g = Math.abs(L) - RULES.dead;
if (g > 0) { if (L > 0 ? onRoad(tr, this.player) : onRoad(tr, this.rival)) { if (L > 0) this.pPts += g * RULES.pts * dt; else this.rPts += g * RULES.pts * dt; } }
this.best = Math.max(this.best, L); this.worst = Math.min(this.worst, L);
}
const b = this.balance(), on = b > 0 ? 1 : b < 0 ? -1 : this.leadOn;
if (on !== this.leadOn) { if (this.leadOn !== 0 || this.counting) this.events.push({ type: on > 0 ? 'lead' : 'lost' }); this.leadOn = on; }
this.clearStep(dt, L);
if (this.done) return;
if (this.chasing && this.pFinishT === null) this.chaseStep(dt);
if (this.rChasing && !this.done) this.rChaseStep(dt);
}
clearOn() { const K = RULES.clear; return K.on > 0 && K.legs.includes(this.decider ? 3 : this.playerLeads ? 1 : 2); }
clearStep(dt, L) {
const K = RULES.clear, side = this.clearOn() && this.counting && this.progress() >= K.from && Math.abs(L) >= K.m && (!K.points || Math.sign(this.balance()) === Math.sign(L)) ? Math.sign(L) : 0;
if (side && side === this.clearSide) this.clearT += dt; else { if (this.clearSide && !side) this.events.push({ type: 'clear', how: 'off' }); this.clearT = side ? dt : 0; this.clearSide = side; if (side) this.events.push({ type: 'clear', how: 'on', side }); }
if (side && this.clearT >= K.hold) { this.by = 'clear'; this.end(side > 0 ? 'win' : 'lose'); }
}
chaseStep(dt) {
const resets = this.driver && this.driver.log ? this.driver.log.filter((x) => x === 'reset').length : 0;
if (resets !== this.resets) { this.resets = resets; this.resetT = this.t; this.count(this.chase, 'chase', null); }
const forward = this.pDist > this.pMax - 0.5; this.pMax = Math.max(this.pMax, this.pDist);
this.countOn(dt, this.chase, 'chase', this.lead(), this.pDist, this.rDist, this.player, this.rival, forward, this.resetT, 'win');
}
rChaseStep(dt) {
if (this.pResetT === this.t) this.count(this.rchase, 'rchase', null);
const forward = this.rDist > this.rMax - 0.5; this.rMax = Math.max(this.rMax, this.rDist);
this.countOn(dt, this.rchase, 'rchase', -this.lead(), this.rDist, this.pDist, this.rival, this.player, forward, this.pResetT, 'lose');
}
count(ch, type, how) { if (ch.on && how === null) this.events.push({ type, how: 'off', t: ch.t }); ch.on = false; ch.t = 0; if (how === null) { ch.n = 0; ch.wait = false; } }
countOn(dt, ch, type, L, myDist, itsDist, me, it, forward, itsResetT, outcome) {
const C = TUNING.chase, tr = this.track;
if (!(C.on > 0) || this.done || this.rFinishT !== null) { ch.on = false; ch.t = 0; return; }
if (L <= 0) { this.count(ch, type, null); return; }
const started = this.t > C.warmup && myDist > C.startM && itsDist > C.startM * 0.5;
const ok = started && L >= C.gapM && forward && me.u > 0 && me.speed * 3.6 >= C.minKmh && it.speed * 3.6 >= C.minKmh && Math.abs(me.lat) <= tr.half[me.trackI] + 0.6 && this.t - itsResetT > C.resetWait;
if (!ok && C.consecutive > 0) { if (ch.on) this.count(ch, type, null); return; }
ch.wait = !ok;
if (!ok) return;
if (!ch.on) { ch.on = true; ch.t = 0; ch.n = C.seconds + 1; }
ch.t += dt; ch.best = Math.max(ch.best, ch.t);
const n = Math.ceil(C.seconds - ch.t - 1e-6);
if (n !== ch.n) { ch.n = n; this.events.push({ type, how: 'tick', n }); }
if (ch.t >= C.seconds) { ch.won = true; this.by = type; this.end(outcome); }
}
playerFinished() { if (this.pFinishT === null) this.pFinishT = this.t; this.end(null); }
end(outright) {
if (this.done) return;
this.done = true; this.outright = outright; this.finalGap = this.lead();
this.events.push({ type: 'end', outright, by: this.by });
}
result() {
return { you: Math.round(this.pPts), rival: Math.round(this.rPts), contacts: this.contacts, pen: this.pen, score: Math.round(this.score()),
gapM: Math.round(this.finalGap ?? this.lead()), best: Math.round(this.best), worst: Math.round(this.worst), outright: this.outright, by: this.by,
chased: this.by === 'chase' || this.by === 'rchase', passes: this.passes, playerLeads: this.playerLeads, t: +this.t.toFixed(1), at: +this.progress().toFixed(3) };
}
}
export function verdict(legs) {
const o = legs.find((l) => l.outright);
const total = legs.reduce((a, l) => a + l.score, 0);
if (o) return { won: o.outright === 'win', outright: o.outright, chased: !!o.chased, by: o.by || null, total, suddenDeath: legs.length > 2 };
if (legs.length > 2) return { won: legs[2].score !== 0 ? legs[2].score > 0 : total > 0, outright: null, total, suddenDeath: true };
return { won: total > 0, outright: null, total, suddenDeath: false };
}
export const suddenDeath = (legs) => legs.length === 2 && !legs.some((l) => l.outright) && Math.abs(legs[0].score + legs[1].score) < RULES.tie;
export const playerLeads = (legNo, legs) => (legNo === 1 ? true : legNo === 2 ? false : legs[0].score + legs[1].score < 0);
export const DUEL_PAY = { win: 1.6, lose: 0.8, outright: 0.2, firstWin: 1.0 };
export function duelPay(payout, progress, course, outcome, firstWin) {
const p = JSON.parse(JSON.stringify(progress)); p.firsts[course.id] = { clear: true, stars: 3, top: true };
const decent = Math.round((course.stars[0] + course.stars[1]) / 2 - 0.55 * camLap(course));
const base = payout(p, { score: decent, stars: 1, top: false }, course).total;
const lines = [['Duel entry', base * (outcome.won ? DUEL_PAY.win : DUEL_PAY.lose)]];
if (outcome.won && outcome.outright) lines.push(['Outright', base * DUEL_PAY.outright]);
if (outcome.won && firstWin) lines.push(['First win here', base * DUEL_PAY.firstWin]);
for (const l of lines) l[1] = Math.round(l[1]);
return { lines, total: lines.reduce((a, l) => a + l[1], 0), base };
}
export function carProgress(id, frac) {
const p = G.newProgress(); p.car = id; p.garage = [id];
const st = G.carState(p, id);
if (frac != null) for (const c of CATEGORIES) st.levels[c.id] = Math.round(G.maxLevel(id, c.id) * frac);
return p;
}
export function carTune(id, frac) { return G.deriveTune(carProgress(id, frac)); }
carTune.rating = (id, frac) => G.rating(carProgress(id, frac), id);

