// RING REAPER 0.8.0: THE STRIKE MARK (Evrtek 2026-12-06). A cyan ring of light floats in the lane about a second of flight
// before a rock that breaks. ROLL through it and the ship CHARGES: its wingtips burn white-hot for a moment. Ram the rock it
// guards while charged and the rock bursts (SMASH!) instead of costing a hit, and its pieces fly home at the nearest enemy,
// the way a sent-back shot does. Miss the mark, or pass it without rolling, and the rock is a rock: dodging still works and
// nothing is lost. The charge never pulls the ship and never makes the rock bigger: the player has to steer INTO it.
//
// What lives here: the switch (?smash=off: no marks, no charge, the game exactly as 0.7.3), the numbers, the mark itself (a
// decor kind, so the test pilots, which chase pickups, never chase it), the choice of which rocks get one (levels.js lays
// them after the level's own build, from the level's seed), the white-hot tips, and the pieces sent home. The rules that
// score (the charge, SMASH!, the tally) are main.js's, beside every other rule that scores.
import { THREE, defineDecor, rng, clamp, LEGACY_LINE } from './api.js?v=0.8.0';
import { param } from './params.js?v=0.8.0';

export const SMASH = {
  on: param('smash') !== 'off',
  galaxies: [1],   // where marks are laid (galaxy 2's coral breaks too: PROPOSED, not built); never a boss level or a finale
  lead: 1.0,       // the mark sits this many seconds of flight (at the level's own speed there) before its rock
  catchR: 2.5,     // metres from the mark's middle that still count as through it (the hoop is drawn at lookR)
  lookR: 2.2,
  chargeT: 1.5,    // seconds the charge lasts (world time): the mark to the rock is 1.0 s, 0.56 s under GREED and a boost
  // which rocks: alone in the lane, with a clear run-up
  edge: 0.85,      // the strike point stays this far inside the box (normalised), so it is in easy reach on a phone too
  minT: 25,        // none in a level's opening seconds (course time at its own speed)
  alone: 0.5,      // nothing else that hurts within this many seconds of the rock, anywhere in the lane
  runup: 0.8,      // ...and from this many seconds before the mark to `after` past the rock, nothing solid within
  after: 0.5,
  clear: 2.4,      // ...this many metres of the strike point (to its surface), on a wide screen and a phone alike
  keepOff: 1.2,    // no mark within this many seconds of the checkpoint or a power-up: a mark never asks you to give one up
  every: 4.5,      // about one eligible rock in four or five gets a mark
  pieces: 3,       // the rock's pieces sent home (one an enemy, round the nearest three; none near: they scatter)
};

// where a breakable meets the ship's plane, in the normalised box: a boulder rolls across the lane and meets it at `cross`
const STRIKE_AT = { boulder: (ev) => [ev.cross || 0, ev.ny || 0] };
export const strikeAt = (ev) => (STRIKE_AT[ev.type] ? STRIKE_AT[ev.type](ev) : [ev.nx || 0, ev.ny || 0]);
// the things that break on contact: rocks and any kind that says breaks: true (never decor, never a boss's)
export const breaks = (ev, k) => !!k && !ev.decor && (ev.type === 'rock' || k.breaks === true) && k.role === 'obstacle';

// ---- the choice (levels.js prepareLevel calls it after the checkpoint and the cells are laid; nothing else moves).
// L: the level; lay: its layout; o: { getKind, BOXES }. Returns the marks laid.
export function layMarks(L, lay, o) {
  if (!SMASH.on || !SMASH.galaxies.includes(L.g || 1) || L.boss) return [];
  const { getKind, BOXES } = o, S = SMASH, events = lay.events;
  const tab = []; let t = 0; for (let d = 0; d <= L.length + 600; d += 5) { tab.push(t); t += 5 / Math.max(1, L.speed(d)); }
  const tAt = (d) => tab[Math.max(0, Math.min(tab.length - 1, Math.round(d / 5)))];
  const keep = events.filter((e) => { if (e.type === 'checkpoint') return true; const k = getKind(e.type); return !!(k && k.powerup); });
  const eligible = [];
  for (const b of events) {
    if (!breaks(b, getKind(b.type))) continue;
    const v = L.speed(b.d), P = strikeAt(b), markD = b.d - S.lead * v;
    if (Math.abs(P[0]) > S.edge || Math.abs(P[1]) > S.edge || tAt(markD) < S.minT) continue;
    if (keep.some((e) => e.d > markD - S.keepOff * v && e.d < b.d + S.keepOff * v)) continue;
    const lo = markD - S.runup * v, hi = b.d + S.after * v;
    let ok = true;
    for (const x of events) {
      if (x === b || x.decor || x.d < lo - 60 || x.d > hi + 60) continue;
      const k = getKind(x.type); if (!k || (k.role !== 'obstacle' && k.role !== 'enemy')) continue;
      if (Math.abs(x.d - b.d) < S.alone * v) { ok = false; break; }                       // not alone in the lane
      if (!k.solid) { if (x.d >= lo && x.d <= hi) { ok = false; break; } continue; }    // an enemy, a mover: not modelled, so not near
      for (const B of BOXES) for (const it of k.solid(x, B, L.speed(x.d)) || []) {
        const xd = x.d + (it.at || 0); if (xd < lo || xd > hi) continue;
        if (it.dist(P[0] * B.x, P[1] * B.y) < S.clear) ok = false;                      // steering into it would put you into this
      }
      if (!ok) break;
    }
    if (ok) eligible.push({ b, P, markD });
  }
  // about one in four or five, spread down the level, each pick nudged by the level's own seed (the same course every run)
  const n = eligible.length ? Math.max(1, Math.round(eligible.length / S.every)) : 0, R = rng(((L.seed || 0) * 31 + 0x5317) >>> 0), out = [];
  let last = -1;
  for (let i = 0; i < n; i++) {
    const c = Math.floor((i + 0.5) * eligible.length / n), j = clamp(c + R.int(-1, 1), last + 1, eligible.length - (n - i));
    last = j;
    const { b, P, markD } = eligible[j];
    out.push(lay.add(markD, 'strike-mark', { nx: P[0], ny: P[1], guard: b }));
  }
  return out;
}

// ---- the mark: a cyan hoop (the roll's colour) with four ticks pointing in, a soft halo, a slow pulse. Taken: it flashes
// white and opens out. Passed by: it goes cold and fades. It hurts nothing and is never a target.
let hoopGeo, tickGeo, hoopMat, tickMat, haloMat;
const CYAN = 0x53e6ff, COLD = 0x50607a, HOT = 0xeefcff;
function make() {
  const g = new THREE.Group();
  const hoop = new THREE.Mesh(hoopGeo, hoopMat.clone()); g.add(hoop);
  const ticks = new THREE.Group(); g.add(ticks);
  const tm = tickMat.clone();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, m = new THREE.Mesh(tickGeo, tm);
    m.position.set(Math.cos(a) * (SMASH.lookR + 0.55), Math.sin(a) * (SMASH.lookR + 0.55), 0); m.rotation.z = a; ticks.add(m);
  }
  const halo = new THREE.Sprite(haloMat.clone()); halo.scale.set(7.2, 7.2, 1); g.add(halo);
  g.userData = { hoop: hoop.material, tick: tm, halo: halo.material, ticks };
  return g;
}
export const markKind = defineDecor({
  name: 'strike-mark',
  sample: { nx: 0, ny: 0 },
  init(api) {
    hoopGeo = new THREE.TorusGeometry(SMASH.lookR, 0.1, 8, 64);
    // a tick: a small wedge pointing at the middle (the hoop's reticle), in the hoop's plane
    const s = new THREE.Shape(); s.moveTo(-0.34, 0.2); s.lineTo(0.3, 0); s.lineTo(-0.34, -0.2); s.lineTo(-0.2, 0); s.closePath();
    tickGeo = new THREE.ShapeGeometry(s); tickGeo.rotateZ(Math.PI); // pointing inward once placed at its angle
    hoopMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true });
    hoopMat.userData.gfxGlow = 1.6; // the new look: it burns as the rings do (gfx.js; nothing in the old look)
    tickMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, side: THREE.DoubleSide });
    tickMat.userData.gfxGlow = 1.6;
    haloMat = new THREE.SpriteMaterial({ map: api.glowTex, color: CYAN, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 });
  },
  spawn(e, ev, api) {
    e.obj = api.course.get('strike-mark', make);
    const u = e.obj.userData;
    u.hoop.color.setHex(CYAN); u.tick.color.setHex(CYAN); u.halo.color.setHex(CYAN);
    e.took = 0; e.passed = 0; e.done = false; e.grow = 1;
  },
  update(e, dt, api) {
    const u = e.obj.userData, fade = e.z > 0 ? Math.max(0, 1 - e.z / 4) : 1;
    u.ticks.rotation.z -= dt * 0.9;
    const pulse = 0.82 + 0.18 * Math.sin(e.t * 6);
    if (!e.done && e.crossed) {
      e.done = true;
      const d = Math.hypot(api.ship.x - e.x, api.ship.y - e.y);
      if (d < SMASH.catchR && api.game.rolling) { e.took = 0.001; api.game.charge(e); } else e.passed = 0.001;
    }
    if (e.took > 0) {
      e.took += dt; const k = Math.min(1, e.took / 0.22);
      e.grow = 1 + k * 0.6; u.hoop.color.setHex(HOT); u.tick.color.setHex(HOT);
      u.hoop.opacity = u.tick.opacity = (1 - k) * fade; u.halo.opacity = 0.9 * (1 - k);
      if (k >= 1) e.alive = false;
    } else if (e.passed > 0) {
      e.passed += dt; const k = Math.min(1, e.passed / 0.3);
      u.hoop.color.setHex(COLD); u.tick.color.setHex(COLD); u.halo.color.setHex(COLD);
      u.hoop.opacity = u.tick.opacity = 0.6 * (1 - k) * fade; u.halo.opacity = 0.15 * (1 - k) * fade;
    } else {
      u.hoop.opacity = fade; u.tick.opacity = fade * (0.75 + 0.25 * pulse); u.halo.opacity = 0.4 * pulse * fade;
    }
    e.sx = e.sy = e.sz = e.grow;
    api.pose(e);
    if (e.z > 14) e.alive = false;
  },
});

// ---- the charge on the ship: the wingtips burn white-hot (a white core and a pale halo on each tip, riding the roll with
// the blades) and shed white sparks that stream back. k: 0..1 of the charge left, or -1 for none. Sprites, so it reads the
// same with or without the bloom (a phone's mid tier has none).
export function chargeLook(S, glowTex) {
  // the tips where ship.js puts them (its TIP: 1.55 on the twin-engine hull, 1.38 before), in the body's own units
  const TIP = S.version === 3 ? 1.55 : 1.38, tips = [new THREE.Vector3(TIP, 0, 0.88), new THREE.Vector3(-TIP, 0, 0.88)];
  const sp = (color, op) => new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
  // small and hot: a tight pale halo, a white core drawn twice (additive, so its middle burns out to white)
  const coreMat = sp(0xffffff, 0), haloMat = sp(0xd8f8ff, 0), parts = [];
  for (const t of tips) {
    const h = new THREE.Sprite(haloMat); h.position.copy(t); h.scale.set(1.2, 1.2, 1); S.body.add(h);
    for (let i = 0; i < 2; i++) { const c = new THREE.Sprite(coreMat); c.position.copy(t); c.scale.set(0.55, 0.55, 1); S.body.add(c); parts.push(c); }
    parts.push(h);
  }
  for (const p of parts) p.visible = false;
  const tmp = new THREE.Vector3();
  let t = 0;
  function update(k, dt, fx, tier) {
    const on = k > 0;
    for (const p of parts) p.visible = on;
    if (!on) return;
    t += dt;
    // full at once (the moment of the charge), held, out over its last quarter; a quick white-hot flicker
    const life = Math.min(1, k * 4), flick = 0.86 + 0.14 * Math.sin(t * 47) * Math.sin(t * 23);
    coreMat.opacity = life * flick; haloMat.opacity = 0.65 * life * flick;
    const s = 0.5 + 0.15 * life * flick; for (const p of parts) if (p.material === coreMat) p.scale.set(s, s, 1);
    if (fx && (tier > 0 || Math.random() < 0.5)) for (const p of tips) {
      tmp.copy(p); S.body.localToWorld(tmp);
      fx.emit(tmp.x + (Math.random() - 0.5) * 0.08, tmp.y + (Math.random() - 0.5) * 0.08, tmp.z, { life: 0.26, s0: 0.24, s1: 0.04, r: 1, g: 0.97, b: 0.9, a: 0.85 * life, carry: 1, spr: 1 });
    }
  }
  return { update };
}

// ---- the pieces sent home: up to SMASH.pieces cyan shards from where the rock was, each homing on one of the nearest live
// enemies ahead (round the three nearest), as a roll sends a shot home (course.echo). -> the shards sent (0: no enemy near)
export function sendPieces(course, from) {
  const targets = [];
  for (const e of course.list) {
    if (e.kind.role !== 'enemy' || !e.alive || e.dead || e.z >= -5 || e.z < -LEGACY_LINE) continue;
    if (e.kind.targetable && !e.kind.targetable(e)) continue;
    targets.push(e);
  }
  if (!targets.length) return 0;
  targets.sort((a, b) => b.z - a.z);
  const near = targets.slice(0, SMASH.pieces);
  for (let i = 0; i < SMASH.pieces; i++) course.echo(near[i % near.length], { x: from.x + (Math.random() - 0.5) * 1.2, y: from.y + (Math.random() - 0.5) * 1.2, z: Math.min(-0.5, from.z) });
  return SMASH.pieces;
}
