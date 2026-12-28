
import { brakes, hub } from './corner.js?v=1.5.2-t1';
import { coilover } from './suspension.js?v=1.5.2-t1';
import { knuckle, LOCK } from './angle.js?v=1.5.2-t1';
import { tire } from './tires.js?v=1.5.2-t1';
import * as CABIN from './cabin.js?v=1.5.2-t1';
import { diff, driveline } from './driveline.js?v=1.5.2-t1';
import { engine } from './engine.js?v=1.5.2-t1';
import { turbo } from './turbo.js?v=1.5.2-t1';
import { bay } from './bay.js?v=1.5.2-t1';
import { gearbox } from './gearbox.js?v=1.5.2-t1';
import { exhaust } from './exhaust.js?v=1.5.2-t1';
import { handbrake } from './handbrake.js?v=1.5.2-t1';
import { bare } from './strip.js?v=1.5.2-t1';
import { panels } from './panels.js?v=1.5.2-t1';
import { bayOf } from './bayplace.js?v=1.5.2-t1';
import { CARS as ALL, PRIZES } from '../data/cars.js?v=1.5.2-t1';
const { shifter, seats, bottles, tub, seat } = CABIN;
export const PLACES = {
shifter: { cat: 'transmission', levels: [1], open: 'cabin', make: shifter, with: tub, clear: true, az: 1.66, el: 0.42, fill: 0.62 },
seats: { cat: 'weight', levels: [1], open: 'cabin', make: seats, each: seat, with: tub, az: 1.02, el: 0.26, fill: 0.84, cars: { tengu: { az: 0.88 }, stahl: { az: 0.88 } } },
bottles: { cat: 'nos', levels: [1, 2], open: 'cabin', make: bottles, with: tub, clear: true, cage: true, az: 1.36, el: 0.6, fill: 0.52, cars: { warlord: { fill: 0.56 } } },
brakes: { cat: 'brakes', levels: [1, 2], open: 'wheel', make: brakes, both: true, with: hub, az: 1.16, el: 0.1, fill: 0.74 },
engine: { cat: 'engine', levels: [1, 2, 3], open: 'bonnet', make: engine, with: bay, big: true, needs: ['induction', 'suspension'], az: 0.74, el: 0.66, fill: 0.8, rear: { az: Math.PI - 0.74, el: 0.66 } },
induction: { cat: 'induction', levels: [1], open: 'bonnet', make: turbo, with: bay, big: true, needs: ['engine', 'suspension'], az: 0.98, el: 0.6, fill: 0.62, rear: { az: Math.PI - 0.8, el: 1.05, fill: 0.9 } },
gearbox: { cat: 'transmission', levels: [2], open: 'under', make: gearbox, with: driveline, needs: ['exhaust', 'diff'], az: 1.92, el: 0.12, fill: 0.5, rear: { az: 0.87, el: 0.42, fill: 0.65 } },
exhaust: { cat: 'exhaust', levels: [1, 2], open: 'under', make: exhaust, with: driveline, needs: ['transmission', 'diff'], out: 0.16, az: Math.PI - 0.4, el: 0.13, fill: 0.66 },
diff: { cat: 'diff', levels: [1, 2], open: 'under', make: diff, with: driveline, needs: ['exhaust', 'transmission'], az: Math.PI - 0.52, el: 0.16, fill: 0.42, rear: { az: 0.87, el: 0.42, fill: 0.55 }, cars: { orbit: { az: Math.PI - 0.19 } } },
coilovers: { cat: 'suspension', levels: [1, 2], open: 'wheel', make: coilover, with: hub, needs: ['brakes', 'angle'], hub: 'turned', az: 1.08, el: 0.1, fill: 0.8 },
angle: { cat: 'angle', levels: [1, 2, 3], open: 'wheel', make: knuckle, with: hub, needs: ['brakes', 'suspension'], lock: LOCK, az: 1.08, el: 0.14, fill: 0.7 },
tires: { cat: 'tires', levels: [1, 2, 3, 4], open: 'tread', make: tire, both: true, wheel: true, skin: true, turn: 25, az: 0.56, el: 0.14, fill: 0.8 },
handbrake: { cat: 'brakes', levels: [3], open: 'cabin', make: handbrake, with: tub, clear: true, az: 1.5, el: 0.4, fill: 0.56 },
bare: { cat: 'weight', levels: [2], open: 'cabin', make: bare, with: tub, az: 1.08, el: 0.3, fill: 0.92 },
panels: { cat: 'weight', levels: [3], open: 'skin', make: panels, skin: true, az: 0.62, el: 0.5, fill: 0.9 },
};
export const placeOf = (cat, lv) => Object.keys(PLACES).find((k) => PLACES[k].cat === cat && PLACES[k].levels.includes(lv)) || null;
export const carOf = (body, car, have = {}, show = null) => ({ id: body.id, S: body.S, B: body.B, car, have, show });
export const CARS = [...ALL, ...PRIZES].map((c) => c.id);
export const best = (place, lv) => PLACES[place].levels.reduce((b, l) => (l <= lv && l > b ? l : b), 0);
const READS = { engine: ['induction'], induction: ['engine'], angle: ['brakes'] };
export const reads = (place) => READS[place] || [];
for (const p of ['engine', 'induction', 'angle']) PLACES[p].tight = true;
export const rowOf = (place, C) => { const D = PLACES[place]; return D.rear && bayOf(C).rear ? Object.assign({}, D, D.rear) : D.cars && D.cars[C.id] ? Object.assign({}, D, D.cars[C.id]) : D; };
const FRAMED = { exhaust: (b) => [b[0], b[1], b[2], b[3], b[4], Math.min(b[5], b[2] + 1.15)] };
export const framed = (place, b) => (FRAMED[place] ? FRAMED[place](b) : b);

