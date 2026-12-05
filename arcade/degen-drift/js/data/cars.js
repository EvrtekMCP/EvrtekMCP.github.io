// DRIFTLINE (DEGEN DRIFT): the cars, as data (Dirigent's plan, projects/driftline-design.md: six fictional cars, bought
// with race money and kept). Each overrides the base physics in config.js TUNING, names its body (carbodies.js), its
// engine-sound preset, and how many levels of each upgrade category it can take (better cars, more levels).
//   tune: partial TUNING (car / tires / steer / assist) merged over the base. car.band shapes the power with the revs
//         (0 = flat; higher = little below bandLo of the redline, all of it by bandHi: a revvy engine)
//   levels: category id -> how many levels this car can fit (data/upgrades.js); cosmetics: how many options
//   car.launchRpm (11-19 (2)): the revs a standing start holds on the slipping clutch, about the engine's torque peak
//   induction: what its forced-induction level is (a turbo spools; a supercharger is there at once and whines)
//   type (11-28): the class, tuner / muscle / euro (CLASSES), shown as its badge wherever the name shows; starter: one of
//   the three PICK YOUR RIDE offers a new player
//   12-01 (ruling 55): the foes' one-offs (PRIZES below, from js/data/foes.js): a car of their own in a save, worn on one of
//   the twelve bodies (body: bodyOf(id)); never in the shop
//   rating: [stock, fully built] ability rating; price: credits (about `runs` decent runs on the courses of the band
//   before it: day 3, set against the fifteen courses by tools/economy.mjs)
import { FOES } from './foes.js?v=1.2.8';
const ALL = [
  {
    id: 'kestrel', name: 'KESTREL', type: 'tuner', starter: true, cls: 'Street', engine: 'Turbo four', sound: 'turbo4', price: 6000, runs: 0, playable: true,
    blurb: 'Everybody\'s first. Light, and lives sideways.',
    feel: 'Forgives a lot. The slide holds itself, and the tail asks before it leaves.',
    handling: 'FORGIVING', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    easy: true, // 12-03 (new-player review M8): PICK YOUR RIDE wears its feel's first words, the one beginner's signal there
    rating: [20, 55], partScale: 1.0, paint: '#68147f', // deep metallic violet (Portero's key art and 002 sheet)
    induction: { kind: 'turbo', name: 'Big turbo' },
    tune: {
      car: { mass: 1180, powerKW: 182, maxDrive: 8600, topSpeedKmh: 200, redline: 7600, launchRpm: 3400, shiftUpRpm: 7100, shiftDownRpm: 3500, turbo: true, wheelbase: 2.56, frontWeight: 0.53 },
      tires: { muFront: 1.08, muRear: 1.0 },
      steer: { counterAssist: 0.66 },
      assist: { driftHold: 0.88, holdD: 6.0 },
    },
    levels: { tires: 3, brakes: 2, suspension: 2, diff: 1, angle: 1, weight: 2, exhaust: 2, transmission: 1, engine: 2, induction: 1, nos: 1, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'vanta', name: 'VANTA', type: 'euro', cls: 'Street', engine: 'Straight six', sound: 'i6', price: 12000, runs: 10, playable: true,
    blurb: 'Silky straight six. Screams to the limiter.',
    feel: 'Steady in a long slide, and it tells you before it lets go.',
    handling: 'STEADY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [30, 65], partScale: 1.1, paint: '#1b2b57', // midnight navy (Portero's 002 sheet)
    induction: { kind: 'turbo', name: 'Turbo kit' },
    tune: {
      car: { mass: 1290, powerKW: 228, maxDrive: 9400, topSpeedKmh: 212, redline: 7400, launchRpm: 3600, shiftUpRpm: 7000, shiftDownRpm: 3600, wheelbase: 2.7, frontWeight: 0.52, band: 0.12 },
      tires: { muFront: 1.09, muRear: 1.02 },
      steer: { counterAssist: 0.6 },
      assist: { driftHold: 0.78, holdD: 6.5 },
    },
    levels: { tires: 3, brakes: 2, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 1, engine: 2, induction: 1, nos: 1, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'halberd', name: 'HALBERD', type: 'muscle', cls: 'Sport', engine: 'V8', sound: 'v8', price: 29000, runs: 22, playable: true,
    blurb: 'Fat V8 smoke show. Plant it and vanish.',
    feel: 'Lazy to turn in. Then you touch the throttle and the whole block goes up in smoke.',
    handling: 'LAZY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [42, 78], partScale: 1.25, paint: '#8c0c18', // candy red (Portero's 002 sheet)
    induction: { kind: 'super', name: 'Supercharger' },
    tune: {
      car: { mass: 1480, powerKW: 300, maxDrive: 12500, topSpeedKmh: 225, redline: 6600, launchRpm: 3000, shiftUpRpm: 6200, shiftDownRpm: 3000, wheelbase: 2.8, frontWeight: 0.55, yawInertiaScale: 1.18, cgHeight: 0.54, smokeMul: 1.5 },
      tires: { muFront: 1.1, muRear: 1.0, slideRear: 0.74 },
      steer: { counterAssist: 0.6 },
      assist: { driftHold: 0.8, holdBaseDeg: 16, holdThrottleDeg: 30, holdK: 22 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 2, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'orbit', name: 'ORBIT', type: 'tuner', cls: 'Sport', engine: 'Rotary', sound: 'rotary', price: 42000, runs: 30, playable: true,
    blurb: 'Rotary. Never stops revving. Bites lazy hands.',
    feel: 'Twitchy. Keep it screaming and catch it early, or go meet a wall.',
    handling: 'TWITCHY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [48, 82], partScale: 1.35, paint: '#aabc16', // acid lime (Portero's 002 sheet)
    induction: { kind: 'turbo', name: 'Turbo kit' },
    tune: {
      // shiftDownRpm 5200 -> 4700 (11-17): first to second is the box's biggest step (x1.55), and at 5200 a change
      // up landed only 7% over the change-down point, a change down 7% under the change-up; now 18% and 16%
      car: { mass: 1210, powerKW: 265, maxDrive: 8800, topSpeedKmh: 228, redline: 9000, launchRpm: 4200, shiftUpRpm: 8600, shiftDownRpm: 4700, wheelbase: 2.43, frontWeight: 0.5, yawInertiaScale: 0.86, band: 0.45, bandLo: 0.45, bandHi: 0.85 },
      tires: { muFront: 1.12, muRear: 1.02 },
      steer: { counterAssist: 0.55, rate: 5.2 },
      assist: { driftHold: 0.62, holdD: 3.8, holdK: 34 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'spectre', name: 'SPECTRE', type: 'tuner', cls: 'Pro', engine: 'Twin-turbo V6', sound: 'v6tt', price: 77000, runs: 48, playable: true,
    blurb: 'Big power, zero patience. Sloppy goes home on a tow.',
    feel: 'Grips like crazy, then snaps. Less help catching it, so be quick.',
    handling: 'SNAPPY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [62, 92], partScale: 1.5, paint: '#e6e9ef', // white under the magenta and cyan livery (Portero's 002 sheet)
    induction: { kind: 'turbo', name: 'Hybrid turbos' },
    tune: {
      car: { mass: 1420, powerKW: 360, maxDrive: 12500, topSpeedKmh: 245, redline: 7600, launchRpm: 3400, shiftUpRpm: 7200, turbo: true, wheelbase: 2.72, frontWeight: 0.53 },
      tires: { muFront: 1.15, muRear: 1.07, peakSlipRatio: 0.1, slideRear: 0.78 },
      steer: { counterAssist: 0.5 },
      assist: { driftHold: 0.58, spinGuard: 0.4, holdD: 4.5 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'zenith', name: 'ZENITH', type: 'euro', cls: 'Pro', engine: 'Flat six', sound: 'flat6', price: 108000, runs: 75, playable: true,
    blurb: 'Endgame. A flat-six screaming behind your head.',
    feel: 'Engine out back and traction for days. Whatever angle you dare, it holds.',
    handling: 'SURE-FOOTED', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [74, 100], partScale: 2.0, paint: '#303136', // gunmetal (Portero's 002 sheet)
    induction: { kind: 'super', name: 'Supercharger' },
    tune: {
      car: { mass: 1330, powerKW: 390, maxDrive: 12800, topSpeedKmh: 255, redline: 9200, launchRpm: 4200, shiftUpRpm: 8800, shiftDownRpm: 5000, wheelbase: 2.45, frontWeight: 0.42, yawInertiaScale: 0.95, band: 0.25 },
      tires: { muFront: 1.16, muRear: 1.1 },
      steer: { counterAssist: 0.6, lockDeg: 56 },
      assist: { driftHold: 0.72, holdD: 5.5 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  // ---- 11-28, the garage build (MCP projects/driftline-garage.md section 1): three classes, four cars each. The six below
  // are new: their bodies authored in house as body tables in carbodies.js, their tunes set against the four bars
  // (js/stats.js) and the economy sim. BRAWLER and STAHL are starters with KESTREL: the same level overall, a different
  // feel (their stock bars within 3 points overall: tools/stats.mjs checks it).
  {
    id: 'tengu', name: 'TENGU', type: 'tuner', cls: 'Street', engine: 'Turbo four', sound: 'turbo4s', price: 12000, runs: 10, playable: true,
    blurb: 'Four doors, one bad idea. The boost hits like a slap.',
    feel: 'Heavier than it looks. Wait for the boost, then hang on.',
    handling: 'TURBO LAG', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [30, 65], partScale: 1.1, paint: '#e0571c', // tangerine
    induction: { kind: 'turbo', name: 'Bigger turbo' },
    tune: {
      car: { mass: 1300, powerKW: 226, maxDrive: 9600, topSpeedKmh: 214, redline: 7400, launchRpm: 3600, shiftUpRpm: 6900, shiftDownRpm: 3500, turbo: true, wheelbase: 2.66, frontWeight: 0.54, yawInertiaScale: 1.08 },
      tires: { muFront: 1.09, muRear: 1.02 },
      steer: { counterAssist: 0.62 },
      assist: { driftHold: 0.82, holdD: 6.0 },
    },
    levels: { tires: 3, brakes: 2, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 1, engine: 2, induction: 1, nos: 1, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'brawler', name: 'BRAWLER', type: 'muscle', starter: true, cls: 'Street', engine: 'Old V8', sound: 'v8old', price: 6000, runs: 0, playable: true,
    blurb: 'Old-school V8. All torque, no manners.',
    feel: 'Heavy and lazy. Lean on it and it smokes the whole street.',
    handling: 'HEAVY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [20, 55], partScale: 1.0, paint: '#1a7f86', // teal under twin white stripes
    induction: { kind: 'super', name: 'Blower' },
    tune: {
      car: { mass: 1440, powerKW: 262, maxDrive: 13400, topSpeedKmh: 204, redline: 6000, launchRpm: 2600, shiftUpRpm: 5600, shiftDownRpm: 2600, wheelbase: 2.74, frontWeight: 0.55, yawInertiaScale: 1.06, cgHeight: 0.53, smokeMul: 1.7, brakeForce: 14800 },
      tires: { muFront: 1.1, muRear: 1.01, slideRear: 0.78 },
      steer: { counterAssist: 0.64 },
      assist: { driftHold: 0.88, holdBaseDeg: 16, holdThrottleDeg: 30, holdK: 22, holdD: 6.0 },
    },
    levels: { tires: 3, brakes: 2, suspension: 2, diff: 1, angle: 1, weight: 2, exhaust: 2, transmission: 1, engine: 2, induction: 1, nos: 1, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'mauler', name: 'MAULER', type: 'muscle', cls: 'Sport', engine: 'Supercharged V8', sound: 'v8sc', price: 52000, runs: 36, playable: true,
    blurb: 'Supercharged V8. The whine is the warning.',
    feel: 'Big shove, big weight. Steer it with your right foot.',
    handling: 'BIG SHOVE', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [55, 86], partScale: 1.4, paint: '#e8a20c', // amber under black stripes
    induction: { kind: 'super', name: 'Bigger blower' },
    tune: {
      car: { mass: 1520, powerKW: 340, maxDrive: 13800, topSpeedKmh: 238, redline: 6800, launchRpm: 3000, shiftUpRpm: 6400, shiftDownRpm: 3100, wheelbase: 2.78, frontWeight: 0.55, yawInertiaScale: 1.15, cgHeight: 0.52, smokeMul: 1.6, brakeForce: 16000 },
      tires: { muFront: 1.13, muRear: 1.04, slideRear: 0.76 },
      steer: { counterAssist: 0.6 },
      assist: { driftHold: 0.8, holdBaseDeg: 16, holdThrottleDeg: 30, holdK: 24 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'warlord', name: 'WARLORD', type: 'muscle', cls: 'Pro', engine: 'Big-block V8', sound: 'v8big', price: 112000, runs: 75, playable: true,
    blurb: 'Big-block endgame. It does not do subtle.',
    feel: 'A wall of torque on fat rubber. Hold the angle and it holds the road.',
    handling: 'GRIPPY', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [74, 100], partScale: 2.0, paint: '#141418', // black under the gold pinstripe
    induction: { kind: 'super', name: 'Twin blowers' },
    tune: {
      car: { mass: 1580, powerKW: 430, maxDrive: 15500, topSpeedKmh: 262, redline: 6800, launchRpm: 3000, shiftUpRpm: 6400, shiftDownRpm: 3200, wheelbase: 2.82, frontWeight: 0.54, yawInertiaScale: 1.1, cgHeight: 0.5, smokeMul: 1.9, brakeForce: 18000 },
      tires: { muFront: 1.17, muRear: 1.11, slideRear: 0.78 },
      steer: { counterAssist: 0.62, lockDeg: 55 },
      assist: { driftHold: 0.78, holdBaseDeg: 16, holdThrottleDeg: 32, holdK: 24 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'stahl', name: 'STAHL', type: 'euro', starter: true, cls: 'Street', engine: 'Straight six', sound: 'six2', price: 6000, runs: 0, playable: true,
    blurb: 'Boxy six-pot sedan. Built like a bank vault.',
    feel: 'Long and steady. It tells you before it lets go.',
    handling: 'SMOOTH', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [20, 55], partScale: 1.0, paint: '#7a1430', // maroon
    induction: { kind: 'turbo', name: 'Turbo kit' },
    tune: {
      car: { mass: 1350, powerKW: 196, maxDrive: 9600, topSpeedKmh: 212, redline: 7000, launchRpm: 3400, shiftUpRpm: 6600, shiftDownRpm: 3400, wheelbase: 2.84, frontWeight: 0.52, yawInertiaScale: 1.1, band: 0.08, brakeForce: 14200 },
      tires: { muFront: 1.09, muRear: 1.01, slideRear: 0.82 },
      steer: { counterAssist: 0.64 },
      assist: { driftHold: 0.84, holdD: 7.0, holdK: 26 },
    },
    levels: { tires: 3, brakes: 2, suspension: 2, diff: 1, angle: 1, weight: 2, exhaust: 2, transmission: 1, engine: 2, induction: 1, nos: 1, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
  {
    id: 'kaiser', name: 'KAISER', type: 'euro', cls: 'Sport', engine: 'Twin-turbo six', sound: 'sixtt', price: 52000, runs: 36, playable: true,
    blurb: 'Twin-turbo six coupe. Autobahn manners, alley-fight attitude.',
    feel: 'Planted till you ask. Then it slides like it was born there.',
    handling: 'PLANTED', // 12-03 (ruling 67): the car shop's chip, in place of the blurb (the review's M7)
    rating: [55, 86], partScale: 1.4, paint: '#1f4a3a', // deep green
    induction: { kind: 'turbo', name: 'Hybrid turbos' },
    tune: {
      car: { mass: 1440, powerKW: 340, maxDrive: 12400, topSpeedKmh: 242, redline: 7400, launchRpm: 3400, shiftUpRpm: 7000, shiftDownRpm: 3600, turbo: true, wheelbase: 2.74, frontWeight: 0.52, band: 0.06, brakeForce: 15000 },
      tires: { muFront: 1.13, muRear: 1.06, slideRear: 0.8 },
      steer: { counterAssist: 0.58 },
      assist: { driftHold: 0.7, holdD: 6.0 },
    },
    levels: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 1, nos: 2, paint: 6, rims: 3, smoke: 4, glow: 3, decal: 3 },
  },
];
// the showroom's order: by class (TUNER, MUSCLE, EURO), in each by the level it opens at (config.js
// TUNING.progression.cars); KESTREL first (the fallback for an id nobody knows)
export const CLASSES = [{ id: 'tuner', name: 'TUNER' }, { id: 'muscle', name: 'MUSCLE' }, { id: 'euro', name: 'EURO' }];
const ORDER = ['kestrel', 'tengu', 'orbit', 'spectre', 'brawler', 'halberd', 'mauler', 'warlord', 'stahl', 'vanta', 'kaiser', 'zenith'];
export const CARS = ORDER.map((id) => ALL.find((c) => c.id === id));
// 11-28: the three a new player picks from (PICK YOUR RIDE), each free once; the other two stay buyable at their price
export const STARTERS = CARS.filter((c) => c.starter);
// 12-01 (ruling 55, slips): the foes' own cars, won and never sold new. Each is its base car's engine, tune and part list on
// its body's wheels, with its own name, rating, looks and what it comes with fitted
export const PRIZES = FOES.map((f) => {
  const C = f.car, body = ALL.find((c) => c.id === C.body), base = ALL.find((c) => c.id === (C.base || C.body));
  const tune = JSON.parse(JSON.stringify(base.tune || {}));
  if (base !== body) Object.assign(tune.car, { wheelbase: body.tune.car.wheelbase, frontWeight: body.tune.car.frontWeight });
  return Object.assign({}, base, { id: C.id, name: C.name, type: body.type, body: body.id, prize: f.id, starter: false, price: C.price, sale: C.sale, runs: 0, rating: C.rating, paint: C.look.paint, look: C.look, plate: C.plate, blurb: C.blurb, feel: C.feel, handling: C.handling,
    fitted: C.fitted, bonus: C.bonus, tune, levels: Object.assign({}, base.levels, Object.fromEntries(Object.entries(C.fitted).map(([k, n]) => [k, Math.max(n, base.levels[k] || 0)]))) });
});
export const carById = (id) => CARS.find((c) => c.id === id) || PRIZES.find((c) => c.id === id) || CARS[0];
// the body a car wears (carbodies.js, art/cars/): its own id, or a one-off's
export const bodyOf = (id) => { const c = carById(id); return c.body || c.id; };
export const classOf = (car) => CLASSES.find((k) => k.id === car.type) || CLASSES[0];
