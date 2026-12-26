
import * as G from '../garage.js?v=1.4.2-smooth1';
import { STARTERS, carById } from '../data/cars.js?v=1.4.2-smooth1';
import { FOES, foeById } from '../data/foes.js?v=1.4.2-smooth1';
import { tally } from '../career.js?v=1.4.2-smooth1';
export const slipsOf = (p) => { const s = (p.slips ||= {}); for (const k of ['won', 'lost', 'met', 'staked']) s[k] ||= {}; s.gone ||= []; return s; };
export const pendingOf = (p) => (p.slips && p.slips.pending) || null;
export const beaten = (p, foe) => !!(p.slips && p.slips.won && p.slips.won[foe]);
export const beatenCount = (p) => FOES.filter((f) => beaten(p, f.id)).length;
export const gameWon = (p) => !!p.champ;
export const byValue = (p) => p.garage.slice().sort((x, y) => G.carValue(p, y) - G.carValue(p, x) || (y === p.car) - (x === p.car));
export const bestCar = (p) => byValue(p)[0];
export const fitFor = (p, F) => byValue(p).filter((id) => G.carValue(p, id) >= F.floor);
export function defaultStake(p, F) { const ok = fitFor(p, F); return ok.includes(p.car) ? p.car : ok.length ? ok[ok.length - 1] : bestCar(p); }
export const owed = (p, F) => (F.boss ? FOES.filter((f) => !f.boss && !beaten(p, f.id)) : []);
export function offer(p, foeId, car = null) {
const F = foeById(foeId); if (!car || !G.ownsCar(p, car)) car = defaultStake(p, F);
const value = G.carValue(p, car), floor = F.floor, friendly = beaten(p, foeId), need = owed(p, F);
return { foe: F, kind: friendly ? 'friendly' : 'slips', car, value, floor, short: Math.max(0, floor - value), owed: need, ok: friendly || (value >= floor && !need.length && !pendingOf(p)), prize: F.car.id, prizeValue: prizeValue(F) };
}
export function prizeValue(F) { const q = { cars: {}, garage: [F.car.id], car: F.car.id }; G.carState(q, F.car.id); return G.carValue(q, F.car.id); }
export function begin(p, foeId, car = null) {
if (car && !G.ownsCar(p, car)) return false;
const o = offer(p, foeId, car); if (o.kind !== 'slips' || !o.ok) return false;
p.car = o.car;
slipsOf(p).pending = { foe: foeId, car: o.car, value: o.value, t: Date.now() };
slipsOf(p).staked[foeId] = 1; tally(p, 'slips'); tally(p, 'foe:' + foeId);
return true;
}
export function interrupted(p) {
if (!pendingOf(p)) return false;
delete p.slips.pending; return true;
}
export function settleWin(p) {
const s = pendingOf(p); if (!s) return null;
const F = foeById(s.foe), S = slipsOf(p), id = F.car.id;
delete p.slips.pending;
if (S.won[s.foe]) return { foe: F, car: null, stake: s.car };
S.won[s.foe] = { t: Date.now(), runs: p.runs || 0, level: G.levelOf(p) };
if (!G.ownsCar(p, id)) { p.garage.push(id); delete p.cars[id]; G.carState(p, id); }
tally(p, 'slipsWon'); tally(p, 'down:' + s.foe); tally(p, 'carsWon');
const won = !!F.boss && !p.champ && FOES.every((f) => S.won[f.id]);
if (won) { p.champ = { t: Date.now(), runs: p.runs || 0, level: G.levelOf(p), seconds: Math.round((p.tally && p.tally.seconds) || 0), lost: Object.values(S.lost).reduce((a, n) => a + n, 0) }; tally(p, 'wins'); }
return { foe: F, car: id, stake: s.car, champ: won };
}
export function settleLoss(p, why = 'race') {
const s = pendingOf(p); if (!s) return null;
const F = foeById(s.foe), S = slipsOf(p), id = s.car, name = carById(id).name, look = G.looksOf(p, id), value = s.value;
delete p.slips.pending;
S.lost[s.foe] = (S.lost[s.foe] || 0) + 1; S.gone.push(id); if (S.gone.length > 40) S.gone.shift();
const left = p.garage.filter((x) => x !== id);
let repick = false;
if (left.length) { p.car = left.reduce((a, x) => (a && G.rating(p, a, false) >= G.rating(p, x, false) ? a : x), null); p.garage = left; delete p.cars[id]; }
else {
p.garage = [STARTERS[0].id]; p.car = STARTERS[0].id; p.cars = {}; G.carState(p, STARTERS[0].id); p.repick = true; repick = true;
}
tally(p, 'slipsLost'); tally(p, 'carsLost'); if (why !== 'race') tally(p, 'forfeits');
return { foe: F, car: id, name, look, value, drive: p.car, repick, why };
}
export const prizesOwned = (p) => FOES.map((f) => f.car.id).filter((id) => G.ownsCar(p, id));

