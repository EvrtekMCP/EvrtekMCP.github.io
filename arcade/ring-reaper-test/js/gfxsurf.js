// RING REAPER 0.7.1: Kalakar's surfaces on everything that flies at the player, and on galaxy 2's reef and galaxy 3's
// steel (art/gfx-v2/extra/manifest.json and the main set's galaxy surfaces). A look change only, behind the same live
// switch as 0.7.0 (gfx.js): with the look off, nothing here changes a pixel.
// How a model gets its surface. The meshes have no UVs, so every map is box-projected (gfx.js samples it on the three
// planes, weighted by the normal). A kind is built inside its CONTEXT (course.js wraps init, spawn and warm, boss.js a
// boss's build, scenery.js a set piece's init): every lit material made while it is open, whose colour is one the
// kind's surface names, is tagged with that surface (userData.gfxSurf). Glowing parts, tells, plan lines and the freed
// (silver) models are other colours, so they stay as they are. models.js keys its shared materials by context, so two
// kinds that share a colour never share a surface.
//   WEAR[context] = [[surface, colours]]   the context is a kind's name, 'boss:<name>' for a boss, or a key a kind
//                                          opens itself for one part (g2-angler-head, g3-warp-shuttle)
//   SURF[surface]                          its texture set (`set`, default the surface's own name up to the '/'), its lights
// The uniforms are one object per surface, shared by every material that wears it, so a map that loads later (or a
// colour that breathes) reaches them all at once and nothing recompiles.
import * as THREE from '../vendor/three/three.module.min.js?v=0.7.2';

// her lit groups, by family (extra/manifest.json `mesh`)
const LAT = ['#4a5070', '#2a2e44'];                         // the Lattice's plating and truss
const HIDE = ['#24485a', '#132a36', '#3f7a8a'];             // galaxy 2's hunters
const SHELL = ['#6a3a1a', '#b8743a', '#e0a060'];            // galaxy 2's shell and barrel coral
const FORGE = ['#1e1f27', '#4a505e', '#8a94a8', '#2a2730']; // galaxy 3's graphite
const G3 = ['#1e1f27', '#4a505e', '#8a94a8', '#2a2730', '#2a2438'];

// a surface: set (its maps), em (its lights' strength; 0: off), emCol (a grey map's colour; none: the map is in colour),
// emDiffuse (a grey map that takes the material's own colour), graft (galaxy 2: the whole surface shows only while the
// model keeps the colour it was made in; a freed creature turns silver, and its graft and plates go with it, as her notes
// ask), breathe (her galaxy 2 lights: 0.6 to 1.0, about once every four seconds), tile (mesh units a tile, over hers),
// world (the main set: metres, not the model's units), look ('accent' or 'key': the lights take the look's colour)
export const SURF = {
  'boss.warden': { em: 1.2 }, 'boss.leviathan': { em: 1.2 }, 'boss.twins': { em: 1.2 }, 'boss.lattice-heart': { em: 1.2 },
  'boss.g2-whirlmaw': { em: 1.2, graft: true }, 'boss.g2-snare': { em: 1.2, graft: true }, 'boss.g2-murmur': { em: 1.2, graft: true },
  'boss.g2-rootmind': { em: 1.2, graft: true },
  'boss.g3-counterfeit': { em: 1.2 }, 'boss.g3-foreman': { em: 1.2 }, 'boss.g3-high-roller': { em: 1.2 }, 'boss.g3-weftwork': { em: 1.2 },
  'enemy.lattice': { em: 1.0 },
  'enemy.deep-hide': { em: 1.0, graft: true }, 'enemy.deep-hide/head': { set: 'enemy.deep-hide', em: 1.0, graft: true, tile: 12 },
  'enemy.deep-shell': { em: 1.0, graft: true },
  'enemy.deep-soft': { em: 0.9, graft: true, breathe: true },
  'enemy.forge': { em: 1.0 },
  // Dirigent's ruling (12-03): her OPTIONAL rock and crystal maps go on; Evrtek judges by playing
  // 12-05 (Evrtek, on the test link: "the asteroids don't look any different"): finer tiles and real relief (bump: the
  // detail as a height, that fraction of a tile deep; her default 0.02 read as faint cracks only), and level one's own rock
  'obstacle.rock': { em: 0, tile: 1.7, bump: 0.12 },                                       // rocks: no embers
  'obstacle.rock/boulder': { set: 'obstacle.rock', em: 1.0, emCol: 0xff4a3a, tile: 2.2, bump: 0.1 }, // the boulder's fissures glow the hurts red
  'obstacle.rock/chunk': { set: 'obstacle.rock', em: 0, tile: 1.7, bump: 0.12 },     // level one's moon chunks (the boulder's mesh)
  'obstacle.rock/slab': { set: 'obstacle.rock', em: 0, tile: 5, bump: 0.06 },        // level one's crack slabs and canyon walls (about 20 units across)
  'obstacle.rock/moon': { set: 'obstacle.rock', em: 0, tile: 0.45 },                 // the broken moon's shards, far off: colour only
  'obstacle.crystal': { em: 0.6, emDiffuse: true },
  'obstacle.root/whip': { set: 'obstacle.root', em: 1.0, emCol: 0xff99aa },
  'obstacle.root/knot': { set: 'obstacle.root', em: 1.0, emCol: 0xff3355 },
  'obstacle.bulkhead': { em: 1.0 },
  'obstacle.bulkhead/vault': { set: 'obstacle.bulkhead', em: 0 },                    // the vault's door lights are warm and mean something
  // the main set's galaxy surfaces (DIRECTION.md): albedo, normal, ORM and lights, in metres
  'g2.reef': { set: 'galaxy2.surface', world: true, tile: 6, lift: 1.33, em: 0.9, look: 'accent', breathe: true, metal: 0, rough: 1, normal: 1.0 },
  'g3.steel': { set: 'galaxy3.surface', world: true, tile: 8, lift: 1.33, em: 0.4, look: 'key', metal: 0.8, rough: 1, normal: 0.6 },
};

// context -> [[surface, the colours it goes on]]
export const WEAR = {
  // the twelve bosses (never the plan, the glow, the freed eel's silver; boss.js opens 'boss:<name>' round build())
  'boss:warden': [['boss.warden', LAT]],
  'boss:leviathan': [['boss.leviathan', LAT]],
  'boss:twins': [['boss.twins', LAT]],
  'boss:lattice-heart': [['boss.lattice-heart', ['#2a2e44', '#2a1018', '#140408']]],
  'boss:g2-whirlmaw': [['boss.g2-whirlmaw', ['#24485a', '#3f7a8a', '#2a2730']]],
  'boss:g2-snare': [['boss.g2-snare', HIDE]],
  'boss:g2-murmur': [['boss.g2-murmur', ['#9a90b0']]],
  'boss:g2-rootmind': [['boss.g2-rootmind', ['#4a3220', '#2a1c12']]],
  'boss:g3-counterfeit': [['boss.g3-counterfeit', ['#1e1f27', '#4a505e', '#8a94a8']]],
  'boss:g3-foreman': [['boss.g3-foreman', ['#4a505e', '#1e1f27', '#8a94a8']]],
  'boss:g3-high-roller': [['boss.g3-high-roller', ['#4a505e', '#8a94a8', '#1e1f27']]],
  'boss:g3-weftwork': [['boss.g3-weftwork', ['#8a94a8', '#4a505e', '#1e1f27']]],
  'g3-forgery': [['boss.g3-counterfeit', ['#1e1f27', '#4a505e', '#8a94a8']]],      // the same hull as the Counterfeit
  // the Lattice
  'pod': [['enemy.lattice', LAT]], 'shrike': [['enemy.lattice', LAT]], 'gate-turret': [['enemy.lattice', LAT]],
  'seeker-drone': [['enemy.lattice', LAT]], 'sniper': [['enemy.lattice', LAT]], 'searchlight-sentry': [['enemy.lattice', LAT]],
  'swarm-unit': [['enemy.lattice', ['#ffffff', '#2a2e44']]],                        // its plates are white, tinted per unit
  'mines': [['enemy.lattice', LAT]],
  'g3-forge-turret': [['enemy.lattice', LAT], ['enemy.forge', FORGE]],              // its pod, its bracket
  'crystal-emitter': [['enemy.lattice', ['#2a2e44']], ['obstacle.crystal', ['#b09aff']]],
  'ice-mine': [['enemy.lattice', ['#2a2e44']], ['obstacle.crystal', ['#dfe6f2']]],
  // galaxy 2's creatures (their freed models are silver: other colours)
  'g2-angler': [['enemy.deep-hide', HIDE]], 'g2-angler-head': [['enemy.deep-hide/head', HIDE]],
  'g2-gulper': [['enemy.deep-hide', HIDE]], 'g2-hound': [['enemy.deep-hide', HIDE]], 'g2-leech': [['enemy.deep-hide', HIDE]],
  'g2-slinger': [['enemy.deep-shell', SHELL]], 'g2-thrummer': [['enemy.deep-shell', SHELL]],
  'g2-drifter': [['enemy.deep-soft', ['#6a4ac0', '#3a2a7a']]], 'g2-bloomer': [['enemy.deep-soft', ['#3a5a1a', '#6a2a9a']]],
  'g2-sap-knot': [['obstacle.root/knot', ['#4a3220']]],
  // galaxy 3's machines
  'g3-augur': [['enemy.forge', FORGE]], 'g3-plotter': [['enemy.forge', FORGE]], 'g3-riveter': [['enemy.forge', FORGE]],
  'g3-shuttler': [['enemy.forge', FORGE]], 'g3-fractal': [['enemy.forge', FORGE]],
  // obstacles
  'rock': [['obstacle.rock', ['#7a6a62']]], 'boulder': [['obstacle.rock/boulder', ['#6a5a4e']]],
  'l2-chunk': [['obstacle.rock/chunk', ['#6a5a4e']]], 'l2-slab': [['obstacle.rock/slab', ['#3a2e2a']]], 'l2-moon': [['obstacle.rock/moon', ['#6a5a4e']]],
  'crystal': [['obstacle.crystal', ['#b070ff']]],
  'g2-root-whip': [['obstacle.root/whip', ['#4a3220']]],
  'g3-blueprint-wall': [['obstacle.bulkhead', ['#1e1f27']]],                         // the built cells; the plan and its lines glow
  'g3-lockgate': [['obstacle.bulkhead', ['#1e1f27', '#4a505e']]],                     // posts, beams, doors
  'g3-vault': [['obstacle.bulkhead/vault', FORGE]],                                   // the drum
  'g3-heddle': [['obstacle.bulkhead', ['#1e1f27', '#8a94a8']]],                       // its frame
  'g3-warp-thread': [['obstacle.bulkhead', FORGE]], 'g3-warp-shuttle': [['enemy.forge', FORGE]], // its spools; its shuttle
  // galaxy 2's reef, coral heads and arches (never kelp, motes or creatures)
  'g2-l1-coral': [['g2.reef', ['#2a9a6a', '#5ad090']]],
  'g2-l1-arch': [['g2.reef', ['#145a40', '#2a9a6a', '#5ad090']]],
  'g2-l3-drum': [['g2.reef', SHELL]], 'g2-l3-cliff': [['g2.reef', SHELL.concat(['#2a9a6a', '#5ad090'])]], 'g2-l3-heart': [['g2.reef', SHELL]],
  'g2-l6-reef': [['g2.reef', ['#8a96a8']]], 'g2-l6-arch': [['g2.reef', ['#6a3a1a']]], 'g2-l6-deadreef': [['g2.reef', ['#8a96a8']]],
  'g2-l7-bank': [['g2.reef', ['#145a40', '#2a9a6a', '#5ad090']]],
  // galaxy 3's towers, floors, scaffolds and bulkheads (never a blueprint wall: that white is a tell)
  'g3-l1-tower': [['g3.steel', G3]], 'g3-l1-floor': [['g3.steel', G3]], 'g3-l3-frame': [['g3.steel', G3]],
  'g3-l4-pylon': [['g3.steel', G3]], 'g3-l7-gantry': [['g3.steel', G3]], 'g3-l7-hull': [['g3.steel', G3]],
  'g3-l8-frame': [['g3.steel', G3]], 'g3-l9-treasury': [['g3.steel', G3]], 'g3-l10-beam': [['g3.steel', G3]], 'g3-l10-frame': [['g3.steel', G3]],
};

// ---- the uniforms, one set a surface
const one = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
export const WHITE1 = one;
export const SU = {};
for (const [id, s] of Object.entries(SURF)) {
  SU[id] = {
    gfxSurfOn: { value: 0 }, gfxSurfD: { value: one }, gfxSurfE: { value: one }, gfxSurfN: { value: one }, gfxSurfO: { value: one },
    gfxSurfTile: { value: s.tile ? 1 / s.tile : 1 }, gfxSurfLift: { value: s.lift || 1 }, gfxSurfWorld: { value: s.world ? 1 : 0 },
    gfxSurfMaps: { value: 0 }, gfxSurfNK: { value: s.normal || 0 }, gfxSurfBump: { value: s.bump ?? 0.02 },
    gfxSurfEC: { value: new THREE.Color(s.emCol ?? 0xffffff).multiplyScalar(s.em ?? 1) }, gfxSurfEDiff: { value: s.emDiffuse ? 1 : 0 },
    gfxSurfGraft: { value: s.graft ? 1 : 0 }, gfxSurfMetal: { value: s.metal ?? -1 }, gfxSurfRough: { value: s.rough ?? -1 },
  };
}
export const setOf = (id) => SURF[id].set || id.split('/')[0];

// ---- the context
const stack = [];
export function within(key, fn) { stack.push(key); try { return fn(); } finally { stack.pop(); } }
export const ctxKey = () => (stack.length ? stack[stack.length - 1] || '' : '');
// the surface a lit material made now should wear (by its colour), or null
function surfFor(hex) {
  const w = WEAR[ctxKey()]; if (!w) return null;
  for (const [id, cols] of w) if (cols.includes(hex)) return id;
  return null;
}
// a lit material is tagged as it is made (its constructor's setValues), before anything can share it or draw it
for (const C of [THREE.MeshStandardMaterial, THREE.MeshLambertMaterial]) {
  const base = C.prototype.setValues;
  C.prototype.setValues = function (p) {
    base.call(this, p);
    if (stack.length && p) { const id = surfFor('#' + this.color.getHexString()); if (id) { this.userData.gfxSurf = id; this.userData.gfxSurfC0 = this.color.getHex(); } }
  };
}

// ---- the lights that move: galaxy 2's breathe, and the main set's take the look's colour (backdrop.js passes it)
const tmpC = new THREE.Color();
export function surfUpdate(t, accent, key) {
  const br = 0.8 + 0.2 * Math.sin(t * Math.PI / 2);   // 0.6 to 1.0, once every four seconds
  for (const [id, s] of Object.entries(SURF)) {
    if (!s.breathe && !s.look) continue;
    const ec = SU[id].gfxSurfEC.value;
    if (s.look) {
      // the look's own colour at full strength (its hue kept), times the surface's strength
      tmpC.copy(s.look === 'key' ? key : accent); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, 1e-4); ec.copy(tmpC).multiplyScalar(1 / m);
    } else ec.setHex(s.emCol ?? 0xffffff);
    ec.multiplyScalar((s.em ?? 1) * (s.breathe ? br : 1));
  }
}
