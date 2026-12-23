// RING REAPER 0.8.1: THE LAUNCH POD (Evrtek 2026-12-08; it replaces 0.8.0's strike mark, a ring to fly through that he
// found meant nothing on screen). A small glowing pod floats in the lane ahead of a rock that breaks, with a faint dotted
// line from it to that rock. ROLL INTO IT (a roll with the pod in the roll's reach, as a roll meets a shot) and it LAUNCHES:
// it streaks down its line and bursts the rock out ahead (SMASH!), so the way is clear before the rock arrives. Fly past
// it, or touch it without rolling, and nothing happens: it is harmless, and the rock stays a rock.
//
// What lives here: the switch (?smash=off: no pods, the game exactly as 0.7.3), the numbers, which rocks get a pod and
// where it floats (levels.js lays them after the level's own build, from the level's seed), the pod itself (a decor kind,
// so the test pilots, which chase pickups, never chase it) with its line and its flight, and the pieces sent home. The
// rules that score (SMASH!, the tally) are main.js's, beside every other rule that scores.
import { THREE, defineDecor, rng, clamp, LEGACY_LINE, DEFLECT_R } from './api.js?v=0.8.3';
import { param } from './params.js?v=0.8.3';

export const SMASH = {
  on: param('smash') !== 'off',
  galaxies: [1],   // where pods are laid (galaxy 2's coral breaks too: PROPOSED, not built); never a boss level or a finale
  lead: 1.2,       // the pod floats this many seconds of flight (at the level's own speed there) before its rock
  podR: 1.35,      // the pod's size; a roll launches it with the pod within the roll's reach (DEFLECT_R) plus this
  side: 0.32,      // it floats this far (normalised) off its rock's own line, toward the middle, so its line to the rock shows
  fly: 0.32,       // its flight takes this long at most...
  land: 0.45,      // ...and never more than this share of the rock's time to the ship, so it lands first at any speed
  // which rocks, and where the pod floats
  edge: 0.85,      // the pod stays this far inside the box (normalised), in easy reach on a phone too
  minT: 25,        // none in a level's opening seconds (course time at its own speed)
  keepOff: 1.2,    // none within this many seconds of the checkpoint or a power-up: a pod never asks you to give one up
  runIn: 0.5,      // the pod's spot: nothing solid within `clear` metres of it from this many seconds before it...
  after: 0.25,     // ...to this many after (wide screen and phone alike)
  clear: 2.4,
  near: 0.35,      // and nothing without a solid shape (an enemy, a mover) within this many seconds of it
  ringT: 0.5,      // no ring within ringClear metres of the spot within this many seconds, and off the ring line through it
  ringClear: 3.0,
  every: 3,        // about one rock in three (of all a level's breakables) gets a pod, as many as can be placed
  gap: 2.0,        // at least this many seconds between two pods (their lines never overlap)
  pieces: 3,       // the rock's pieces sent home at the nearest enemies (none near: they scatter)
};

// where a breakable meets the ship's plane, in the normalised box: a boulder rolls across the lane and meets it at `cross`
const STRIKE_AT = { boulder: (ev) => [ev.cross || 0, ev.ny || 0] };
export const strikeAt = (ev) => (STRIKE_AT[ev.type] ? STRIKE_AT[ev.type](ev) : [ev.nx || 0, ev.ny || 0]);
// the things that break on contact: rocks and any kind that says breaks: true (never decor, never a boss's)
export const breaks = (ev, k) => !!k && !ev.decor && (ev.type === 'rock' || k.breaks === true) && k.role === 'obstacle';

// ---- the choice (levels.js prepareLevel calls it after the checkpoint and the cells are laid; nothing else moves).
// L: the level; lay: its layout; o: { getKind, BOXES }. Returns the pods laid.
export function layPods(L, lay, o) {
  if (!SMASH.on || !SMASH.galaxies.includes(L.g || 1) || L.boss) return [];
  const { getKind, BOXES } = o, S = SMASH, events = lay.events.slice().sort((a, b) => a.d - b.d);
  const tab = []; let t = 0; for (let d = 0; d <= L.length + 600; d += 5) { tab.push(t); t += 5 / Math.max(1, L.speed(d)); }
  const tAt = (d) => tab[Math.max(0, Math.min(tab.length - 1, Math.round(d / 5)))];
  const kindOf = (e) => getKind(e.type);
  const keep = events.filter((e) => e.type === 'checkpoint' || !!(kindOf(e) || {}).powerup);
  const rings = events.filter((e) => !e.decor && !!(kindOf(e) || {}).countsAsRing);
  const hazards = events.filter((e) => { if (e.decor) return false; const k = kindOf(e); return !!k && (k.role === 'obstacle' || k.role === 'enemy'); });
  const at = (e, B) => [e.x ?? (e.nx || 0) * B.x, e.y ?? (e.ny || 0) * B.y];
  // is a ship sitting on P (normalised) at course distance d safe there, and off the rings?
  function safe(P, d, v) {
    const lo = d - S.runIn * v, hi = d + S.after * v;
    for (const x of hazards) {
      if (x.d < lo - 120 || x.d > hi + 120) continue;
      const k = kindOf(x);
      if (!k.solid) { if (Math.abs(x.d - d) < S.near * v) return false; continue; } // not modelled, so not near
      for (const B of BOXES) for (const it of k.solid(x, B, L.speed(x.d)) || []) {
        const xd = x.d + (it.at || 0); if (xd < lo || xd > hi) continue;
        if (it.dist(P[0] * B.x, P[1] * B.y) < S.clear) return false;
      }
    }
    const rt = S.ringT * v; let pre = null, post = null;
    for (const r of rings) {
      if (r.d < d - rt || r.d > d + rt) continue;
      for (const B of BOXES) { const [rx, ry] = at(r, B); if (Math.hypot(rx - P[0] * B.x, ry - P[1] * B.y) < S.ringClear) return false; }
      if (r.d <= d && (!pre || r.d > pre.d)) pre = r;
      if (r.d >= d && (!post || r.d < post.d)) post = r;
    }
    if (pre && post && post !== pre) { // the ring line between the rings either side of it
      const f = (d - pre.d) / Math.max(1, post.d - pre.d);
      for (const B of BOXES) {
        const [ax, ay] = at(pre, B), [bx, by] = at(post, B);
        if (Math.hypot(ax + (bx - ax) * f - P[0] * B.x, ay + (by - ay) * f - P[1] * B.y) < S.ringClear) return false;
      }
    }
    return true;
  }
  const E = S.edge, eligible = [], st = { breakable: 0, early: 0, near: 0, unsafe: 0, eligible: 0 };
  for (const b of events) {
    if (!breaks(b, kindOf(b))) continue;
    st.breakable++;
    const v = L.speed(b.d), podD = b.d - S.lead * v;
    if (tAt(podD) < S.minT) { st.early++; continue; }
    if (keep.some((e) => e.d > podD - S.keepOff * v && e.d < b.d + S.keepOff * v)) { st.near++; continue; }
    // where it floats: a little off its rock's own line (so the line between them shows, not hidden behind the pod), toward
    // the middle first; then the other ways round; its rock's own line last
    const P = strikeAt(b), c = (x, y) => [clamp(x, -E, E), clamp(y, -E, E)], o = S.side;
    const sx = P[0] > 0.05 ? -1 : P[0] < -0.05 ? 1 : (b.d % 2 < 1 ? 1 : -1), sy = P[1] > 0.05 ? -1 : 1;
    const spots = [c(P[0] + sx * o, P[1] + sy * o), c(P[0] + sx * o, P[1]), c(P[0], P[1] + sy * o * 1.2), c(P[0] - sx * o, P[1] + sy * o),
      c(P[0] + sx * o, P[1] - sy * o), c(P[0] - sx * o, P[1]), c(P[0], P[1] - sy * o * 1.2), c(P[0], P[1])];
    const spot = spots.find((s) => safe(s, podD, v));
    if (spot) eligible.push({ b, spot, podD, v }); else st.unsafe++;
  }
  st.eligible = eligible.length; L.podStats = st; // (check-levels reports it)
  // about one rock in three (of all its breakables, as many as can be placed), spread down the level, each pick nudged by the level's own seed (the same course every run), and
  // never two closer than S.gap seconds
  const n = eligible.length ? Math.min(eligible.length, Math.max(1, Math.round(st.breakable / S.every))) : 0, R = rng(((L.seed || 0) * 31 + 0x5317) >>> 0), out = [];
  let last = -1, lastD = -1e9;
  for (let i = 0; i < n; i++) {
    let j = Math.max(last + 1, Math.floor((i + 0.5) * eligible.length / n) + R.int(-1, 1));
    while (j < eligible.length && eligible[j].podD - lastD < S.gap * eligible[j].v) j++;
    if (j >= eligible.length) break;
    last = j; lastD = eligible[j].podD;
    const { b, spot, podD } = eligible[j];
    out.push(lay.add(podD, 'launch-pod', { nx: spot[0], ny: spot[1], guard: b }));
  }
  return out;
}

// ---- the pod: a glowing cyan core caged in two dark belts (a pinball bumper, a little bomb), a soft halo, a slow turn,
// and the dotted line to its rock crawling toward it. Launched: it flashes white and streaks down the line with a cyan
// trail. Passed by: it goes cold and fades with its line. It hurts nothing and is never a target.
let coreGeo, beltGeo, coreMat, beltMat, haloMat, dotMat, swirlMat;
const CYAN = 0x53e6ff, CORE = 0x62eaff, COLD = 0x50607a, HOT = 0xf2feff, DOTS = 22, HALO = 7.4;
// 0.8.3 (Evrtek 12-22: the pod still did not say "roll into me"): THE SWIRL, a barrel roll in miniature round the pod. Two
// bright wingtips, opposite each other like the Wake's, sweep one full turn in the roll's own 0.45 s with its easing and its
// way round (clockwise as the player sees it, a roll's default), then hold level, then roll again. Each tip drags a comet
// tail of where it was a moment ago, so the tail stretches in the turn and folds into a lamp when level.
const SWIRL = { arm: 16, r: 2.6, turn: 0.45, every: 1.05, lag: 0.016, size: 1.15 };
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function make() {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const core = new THREE.Mesh(coreGeo, coreMat.clone()); spin.add(core);
  const b1 = new THREE.Mesh(beltGeo, beltMat); b1.rotation.x = Math.PI / 2; spin.add(b1);   // round its middle
  const b2 = new THREE.Mesh(beltGeo, beltMat); b2.rotation.y = Math.PI / 2; spin.add(b2);   // over its top
  const halo = new THREE.Sprite(haloMat.clone()); halo.scale.set(HALO, HALO, 1); g.add(halo);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3));
  const line = new THREE.Points(geo, dotMat.clone()); line.frustumCulled = false; g.add(line);
  const sg = new THREE.BufferGeometry(), sn = SWIRL.arm * 2;
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sn * 3), 3)); sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sn * 3), 3));
  const swirl = new THREE.Points(sg, swirlMat); swirl.frustumCulled = false; g.add(swirl);
  g.userData = { spin, core: core.material, halo, line, swirl };
  return g;
}
export const podKind = defineDecor({
  name: 'launch-pod',
  sample: { nx: 0, ny: 0 },
  init(api) {
    coreGeo = new THREE.IcosahedronGeometry(SMASH.podR * 0.78, 1);
    beltGeo = new THREE.TorusGeometry(SMASH.podR * 0.86, 0.16, 6, 24);
    coreMat = new THREE.MeshBasicMaterial({ color: CORE });
    coreMat.userData.gfxGlow = 1.5; // the new look: it burns as the rings do (gfx.js; nothing in the old look)
    beltMat = new THREE.MeshLambertMaterial({ color: 0x3c4a5c, flatShading: true });
    haloMat = new THREE.SpriteMaterial({ map: api.glowTex, color: CYAN, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 });
    swirlMat = new THREE.PointsMaterial({ map: null, size: SWIRL.size, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    dotMat = new THREE.PointsMaterial({ map: (swirlMat.map = dotTexture()), color: CYAN, size: 1.0, sizeAttenuation: true, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  },
  spawn(e, ev, api) {
    e.obj = api.course.get('launch-pod', make);
    const u = e.obj.userData;
    u.core.color.setHex(CORE); u.halo.material.color.setHex(CYAN); u.line.visible = false; e.obj.children[0].visible = true; u.swirl.visible = true;
    e.state = 'idle'; e.k = 0; e.done = false; e.target = null;
  },
  update(e, dt, api) {
    const u = e.obj.userData, ship = api.ship, guard = e.ev && e.ev.guard;
    u.spin.rotation.y += dt * 1.3; u.spin.rotation.x = 0.35 + 0.15 * Math.sin(e.t * 0.9);
    if (guard && !(e.target && e.target.alive)) e.target = api.course.list.find((q) => q.ev === guard && q.alive && !q.hit) || null;
    const T = e.target && e.target.alive && !e.target.hit ? e.target : null;
    if (e.state === 'idle') {
      // in reach: the roll's own reach (MIRROR SHELL's too) plus the pod's size, measured at the nearest it came this frame
      const R = (ship.deflectR || DEFLECT_R) + SMASH.podR, lat = Math.hypot(ship.x - e.x, ship.y - e.y);
      const dz = e.pz < 0 && e.z >= 0 ? 0 : Math.min(Math.abs(e.z), Math.abs(e.pz));
      if (api.game.rolling && Math.hypot(lat, dz) < R) {
        e.state = 'fly'; e.done = true; e.k = 0; e.p0 = { x: e.x, y: e.y, z: e.z }; e.tgt = T;
        // its flight, never more than SMASH.land of the rock's time to the ship: it lands first at any speed
        e.T = T ? Math.min(SMASH.fly, SMASH.land * -T.z / Math.max(1, api.v)) : SMASH.fly;
        if (api.game.launch) api.game.launch(e);
      } else if (e.z > R) { e.state = 'passed'; e.done = true; e.k = 0; }
    }
    if (e.state === 'fly') {
      e.k += dt; const k = Math.min(1, e.k / Math.max(0.05, e.T)), q = k * (0.45 + 0.55 * k); // it leaves quick and gathers pace
      const tg = e.tgt && e.tgt.alive && !e.tgt.hit ? e.tgt : null;
      const tx = tg ? tg.x : e.p0.x, ty = tg ? tg.y : e.p0.y, tz = tg ? tg.z : e.p0.z - 70;
      e.x = e.p0.x + (tx - e.p0.x) * q; e.y = e.p0.y + (ty - e.p0.y) * q; e.z = e.p0.z + (tz - e.p0.z) * q;
      u.core.color.setHex(HOT); u.halo.material.opacity = 0.9; u.halo.scale.setScalar(HALO * 1.2); u.line.visible = false; u.swirl.visible = false;
      if (api.game.emit) for (let i = 0; i < 3; i++) api.game.emit(e.x + (Math.random() - 0.5) * 0.3, e.y + (Math.random() - 0.5) * 0.3, e.z + (Math.random() - 0.5) * 2,
        { life: 0.28, s0: 0.9, s1: 0.1, r: 0.45, g: 0.93, b: 1, a: 0.9, carry: 0, spr: 1 });
      if (k >= 1) {
        e.alive = false;
        if (tg) { tg.hit = true; tg.alive = false; if (api.game.smash) api.game.smash(tg, e); }
        else if (api.game.burst) api.game.burst(e.x, e.y, e.z, 12, { speed: 12, life: 0.4, s0: 0.8, r: 0.45, g: 0.93, b: 1, carry: 0.5, spr: 1 }); // nothing to hit: it just bursts
      }
      api.pose(e);
      return;
    }
    // the dotted line to its rock, its dots crawling toward the rock: where it will go
    const fade = e.state === 'passed' ? Math.max(0, 1 - (e.k += dt) / 0.3) : 1;
    if (T && fade > 0) {
      const sc = Math.max(0.01, e.obj.scale.x), ox = (T.x - e.x) / sc, oy = (T.y - e.y) / sc, oz = (T.z - e.z) / sc;
      const len = Math.hypot(ox, oy, oz) || 1, f0 = Math.min(0.3, 1.4 / len), f1 = Math.max(f0, 1 - ((T.r || 1) + 0.6) / len);
      const p = u.line.geometry.attributes.position, ph = (e.t * 0.7) % 1;
      for (let i = 0; i < DOTS; i++) { const f = f0 + (f1 - f0) * ((i + ph) / DOTS); p.setXYZ(i, ox * f, oy * f, oz * f); }
      p.needsUpdate = true;
      u.line.visible = true; u.line.material.opacity = 0.6 * fade * Math.min(1, T.appear ?? 1);
    } else u.line.visible = false;
    if (e.state === 'passed') {
      u.core.color.setHex(COLD); u.halo.material.color.setHex(COLD); u.halo.material.opacity = 0.2 * fade;
      e.obj.children[0].visible = fade > 0.05; u.swirl.visible = false;
    } else {
      swirl(u.swirl, e.t);
      const pulse = 0.82 + 0.18 * Math.sin(e.t * 5);
      u.halo.material.opacity = 0.55 * pulse; u.halo.scale.setScalar(HALO * (0.94 + 0.06 * pulse));
    }
    api.pose(e);
    if (e.z > 14) e.alive = false;
  },
});

// the swirl's angle at time t: a full turn with the roll's easing (main.js), then level until the next
function rollAngle(t) {
  const c = ((t % SWIRL.every) + SWIRL.every) % SWIRL.every, k = Math.min(1, c / SWIRL.turn);
  return -Math.PI * 2 * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
}
function swirl(pts, t) {
  const P = pts.geometry.attributes.position, C = pts.geometry.attributes.color, A = SWIRL.arm;
  for (let i = 0; i < A; i++) {
    const th = rollAngle(t - i * SWIRL.lag), f = Math.pow(1 - i / A, 1.2), w = i < 2 ? 1 : 0.5; // the head white-hot, the tail cyan
    for (let a = 0; a < 2; a++) {
      const j = a * A + i, q = th + a * Math.PI;
      P.setXYZ(j, Math.cos(q) * SWIRL.r, Math.sin(q) * SWIRL.r, 0);
      C.setXYZ(j, (0.33 + 0.67 * w) * f, (0.9 + 0.1 * w) * f, f);
    }
  }
  P.needsUpdate = true; C.needsUpdate = true; pts.visible = true;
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
