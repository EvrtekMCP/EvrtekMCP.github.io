
import * as THREE from '../../vendor/three/three.module.min.js?v=1.4.2-smooth1';
export const on = (ctx) => !!ctx.full && ctx.tier >= 1;
export const PLANS = {
'aurora-ramp': {
look: { pal: { zenith: '#020414', sky: '#0a1436', horizonAway: '#1c2a5e', horizonSun: '#2fcf9c', fog: '#0e1840', fogSun: '#1a5a5a', skyAmb: '#5a7ac0', sunLight: '#7affd0' }, sun: [0.32, 0.16, -0.94], fogDensity: 0.0013, sky: { stars: 2.0 }, skyFull: { cover: [0.62, 0.86], k: 0.3 } },
air: { deck: 96, gap: 150, cover: 0.62, relief: 34, calm: 1 },
light: { dir: [0.3, 0.45, -0.84], col: '#8affd8', k: 0.75 },
flash: { every: 9, k: 0.55 },
sky: { aurora: { az: 2.9, k: 1.45, wide: 1 }, milky: 0.8, meteors: 0, sunrise: 0, planet: { dir: [-0.66, 0.27, 0.7], size: 1500, k: 1 }, moons: [[0.62, 0.42, 0.66, 60, 0.4]] },
towers: [[-2.2, 1950, 990, 260, 1], [-1.4, 2300, 1210, 320, 1], [0.6, 2150, 770, 200, 0.5], [1.4, 1800, 570, 170, 0], [3.9, 2200, 1080, 280, 1]],
turrets: 7,
skyways: [[720, 60, 1.6, 1.4, 1], [1050, -20, 3.6, 1.6, 1]],
marks: [['skyport', 1690, 1, 46], ['mast', 0, 0, 0, 2], ['buoys', 22]],
},
'thunderhead': {
look: { pal: { zenith: '#02020a', sky: '#0b0b24', horizonAway: '#1e1c44', horizonSun: '#4a6aa8', fog: '#100e2c', fogSun: '#2a3a66', skyAmb: '#5c5ca8', groundAmb: '#3a3070', sunLight: '#a8c0ff' }, sun: [-0.42, 0.36, -0.83], sunK: 0.5, fogDensity: 0.0016, sky: { stars: 1.1, moon: [-0.42, 0.36, -0.83], moonSize: 0.03 }, skyFull: { cover: [0.42, 0.7], k: 0.75, lit: '#6a7ad0' } },
air: { deck: 88, gap: 130, cover: 0.78, relief: 44, calm: 0.3 },
light: { dir: [-0.42, 0.36, -0.83], col: '#b0c4ff', k: 0.95 },
flash: { every: 3.2, k: 0.9, col: '#d8b8ff' },
sky: { aurora: { az: 1.0, k: 1.25, wide: 1, lit: 0.12 }, milky: 0.35, meteors: 0, sunrise: 0, planet: null, moons: [] },
towers: [[0.15, 1300, 1490, 420, 1], [-0.9, 2050, 1100, 300, 1], [1.2, 1850, 880, 260, 0.6], [2.6, 2200, 1270, 330, 1], [-2.4, 2150, 720, 210, 0]],
neon: 1.0, turrets: 10, cell: { s: [525, 800], r: 24, top: 62, anvil: { az: 0.15, dist: 1500, y: 520, r: 1300 } },
skyways: [[900, 80, 3.3, 1.2, 1]],
marks: [['station', 1010, -1, 40], ['harvester', 1250, 1, 34], ['harvester', 1560, -1, 36], ['harvester', 1700, 1, 44], ['mast', 0, 0, 0, 3], ['buoys', 16]],
},
'gravity-optional': {
look: { pal: { zenith: '#06031a', sky: '#1a0e44', horizonAway: '#3a2266', horizonSun: '#ff6a9a', sunCore: '#ffd8e8', fog: '#1e1240', fogSun: '#6a2a6a', skyAmb: '#7a6ac0', sunLight: '#ffa0c8' }, sun: [-0.78, 0.02, 0.62], sunK: 0.55, fogDensity: 0.0013, sky: { stars: 1.5 }, skyFull: { cover: [0.56, 0.8], k: 0.55, lit: '#ff8ab8', rays: 0.25 } },
air: { deck: 92, gap: 160, cover: 0.55, relief: 36, calm: 0.7 },
light: { dir: [-0.78, 0.06, 0.62], col: '#ff9ac0', k: 0.85 },
flash: { every: 7, k: 0.6 },
sky: { aurora: { az: -0.6, k: 0.45 }, milky: 0.6, meteors: 0, sunrise: 0.55, planet: { dir: [0.5, 0.2, -0.84], size: 1600, k: 1.1 }, moons: [[-0.2, 0.5, -0.84, 70, 0.7], [0.75, 0.32, 0.58, 34, 0.2]] },
towers: [[-2.3, 1950, 1050, 280, 1], [2.2, 2200, 1210, 320, 1], [0.4, 2300, 770, 220, 0.3], [-0.9, 2150, 620, 180, 0]],
turrets: 8,
skyways: [[650, 70, -0.7, 1.3, 1], [980, -10, 2.0, 1.8, 1]],
marks: [['gravity', 0, 0, 0], ['derelict', 0, 0, 0], ['works', 0, 0, 0], ['mast', 0, 0, 0, 2], ['buoys', 20]],
},
'last-exit': {
look: { pal: { zenith: '#04041a', sky: '#161446', horizonAway: '#3a2a6a', horizonSun: '#f49068', sunCore: '#ffdcb8', fog: '#1c1442', fogSun: '#a0507a', skyAmb: '#7a72c8', sunLight: '#ffc8a0' }, sun: [-0.83, 0.035, 0.55], sunK: 0.7, fogDensity: 0.0012, sky: { stars: 1.6 }, skyFull: { cover: [0.55, 0.78], k: 0.6, lit: '#ffa880', rays: 0.4 } },
air: { deck: 92, gap: 150, cover: 0.68, relief: 40, calm: 0.5 },
light: { dir: [-0.83, 0.08, 0.55], col: '#ffb890', k: 0.9 },
flash: { every: 4.5, k: 0.75 },
sky: { aurora: { az: 2.6, k: 0.6 }, milky: 0.55, meteors: 1, sunrise: 1, planet: { dir: [0.62, 0.3, -0.72], size: 1300, k: 1 }, moons: [[0.1, 0.55, 0.83, 52, -0.83]] },
towers: [[-1, 1850, 1100, 300, 1], [-2.1, 2150, 1320, 340, 1], [0.3, 2200, 880, 240, 1], [1.6, 1950, 770, 230, 0.3], [2.9, 2300, 1160, 300, 1], [-0.55, 2450, 660, 200, 0]],
turrets: 9,
skyways: [[560, 55, 1.0, 2.2, 1], [900, 95, 3.0, 2.0, 1], [1250, 140, -1.0, 2.2, 1]],
marks: [['gate', 3190, 0, 0], ['mast', 0, 0, 0, 3], ['buoys', 24]],
},
};
export const planFor = (id) => PLANS[id] || PLANS['last-exit'];
export function lookFor(base, course) {
const L = planFor(course.id).look;
return Object.assign({}, base, L, { pal: Object.assign({}, base.pal, L.pal), sky: Object.assign({}, base.sky, L.sky), skyFull: Object.assign({}, base.skyFull, L.skyFull), road: Object.assign({}, base.road, L.road) });
}
export function air(ctx) {
if (ctx.sw) return ctx.sw;
const P = planFor(ctx.course.id), B = ctx.bbox, A = P.air, l = P.light.dir, L = new THREE.Vector3(l[0], l[1], l[2]).normalize();
const top = B.minY - A.deck, low = top - A.gap;
ctx.stormY = top;
return (ctx.sw = { P, top, low, L, LC: new THREE.Color(P.light.col).multiplyScalar(P.light.k), hi: ctx.tier >= 2, med: ctx.tier === 1 });
}

