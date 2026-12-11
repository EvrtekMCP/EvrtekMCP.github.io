// STARWAKE 0.2.0: the one import a level, kind, scenery or boss file needs. Everything here is stable API; the
// engine modules behind it may change. See LEVEL-API.md.
//   import { THREE, defineEnemy, rng, ... } from '../../api.js?v=0.8.2';
export * as THREE from '../vendor/three/three.module.min.js?v=0.8.2';
export { rng, clamp, lerp, damp, smooth, smoothstep, fmt } from './util.js?v=0.8.2';
export { definePickup, defineObstacle, defineEnemy, defineDecor, defineAlly, defineScenery, defineBoss, defineLevel, getKind } from './registry.js?v=0.8.2';
export { SPAWN_D, APPEAR_D, READ_D, LEGACY_LINE, FOG_NEAR, FOG_FAR, appear, SHIP_R, RING_R, HIT_R, GRAZE_R, DEFLECT_R, SHOT_T, NET_S, NET_T, HUES, Instanced } from './space.js?v=0.8.2';
export { buildModel, modelGroups, material } from './models.js?v=0.8.2';
export * as TX from './textures.js?v=0.8.2';
export { GlowPoints } from './fx.js?v=0.8.2';
export { layout } from './layout.js?v=0.8.2';
export { ATTACKS } from './boss.js?v=0.8.2';
// 0.7.0, the new look: the rings' sheath, shock ring and miss (js/ringfx.js; draws nothing with the look off)
export { RingFX } from './ringfx.js?v=0.8.2';
// 0.7.1: the look's switch (GFX.on, and GFX.sprite(purpose, fallback): Kalakar's sprite in the new look, else the fallback)
// and the 1 px white map a sprite-less material starts with, so her map can go on later without a shader compile
export { GFX } from './gfx.js?v=0.8.2';
export { WHITE1 } from './gfxsurf.js?v=0.8.2';
