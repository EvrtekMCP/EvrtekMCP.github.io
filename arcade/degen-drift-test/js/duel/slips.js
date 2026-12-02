// DEGEN DRIFT: racing for slips (12-01, ruling 55; Evrtek: "you can risk your ride running the duel for 'slips'"), the rules as
// pure JS on the career (the game, tools/test/slips.mjs and the tools share them). The duel itself is js/duel/duel.js; the
// screens are js/duel/slipsui.js; the foes and their cars js/data/foes.js.
//   - The last map of each world is its foe's. Until you beat them there the duel is for slips; after that it is friendly, for
//     good, and the foe has no second car.
//   - THE STAKE is any car of yours worth the foe's floor (its price and everything fitted to it), and you drive it. Under the
//     floor they will not race: the floors are 55-65% of what the foe's own car counts for (js/data/foes.js; a car you won counts
//     too, and each foe's is worth the next one's floor). Evrtek 12-01: players "don't necessarily want to put your best car at
//     risk" (until then it had to be the most valuable).
//   - No foe guards a world (12-01 later; Evrtek: "Boss fights are optional"): stars alone open them (garage.js courseLock). A foe
//     beaten crowns its world, and the last one races nobody who has not beaten the other six: all seven are the ending.
//   - LOSE, quit, or leave: that car is gone, parts and looks with it. Credits, level, stars and every unlock stay. You drive
//     the best of what is left; with nothing left you pick a basic starter, free (Evrtek 11-30: "Only the raced car").
//   - WIN: the foe's own car, as it raced, one of one.
//   - THE PAGE GONE in the middle (a crash, a closed tab): the stake was saved before the lights, so the career comes back
//     with it still on the table: one free go at the whole race, and a second time gone is a loss.
// Every outcome is one change to the career, saved whole in one write (js/garage.js saveProgress), so a crash leaves the save
// before it or after it, never between: never the car and the prize both gone, never both kept, never a save with no car.
import * as G from '../garage.js?v=1.2.3-t1';
import { STARTERS, carById } from '../data/cars.js?v=1.2.3-t1';
import { FOES, foeById } from '../data/foes.js?v=1.2.3-t1';
import { tally } from '../career.js?v=1.2.3-t1';

// the career's slips: won { foe: { t, runs, level } }, lost { foe: n }, met and staked { foe: 1 } (the intro shown), pending
// (the stake on the table), gone [car ids lost]
export const slipsOf = (p) => { const s = (p.slips ||= {}); for (const k of ['won', 'lost', 'met', 'staked']) s[k] ||= {}; s.gone ||= []; return s; };
export const pendingOf = (p) => (p.slips && p.slips.pending) || null;
export const beaten = (p, foe) => !!(p.slips && p.slips.won && p.slips.won[foe]);
export const beatenCount = (p) => FOES.filter((f) => beaten(p, f.id)).length;
export const gameWon = (p) => !!p.champ;

// your cars, the most valuable first; the ones a foe would race you for; the one it would be if you said nothing: the one you
// drive if it will do, else the cheapest that will (else the most valuable, short as it is)
export const byValue = (p) => p.garage.slice().sort((x, y) => G.carValue(p, y) - G.carValue(p, x) || (y === p.car) - (x === p.car));
export const bestCar = (p) => byValue(p)[0];
export const fitFor = (p, F) => byValue(p).filter((id) => G.carValue(p, id) >= F.floor);
export function defaultStake(p, F) { const ok = fitFor(p, F); return ok.includes(p.car) ? p.car : ok.length ? ok[ok.length - 1] : bestCar(p); }
// the foes still to beat before the last one will race (none for the others)
export const owed = (p, F) => (F.boss ? FOES.filter((f) => !f.boss && !beaten(p, f.id)) : []);
// what the table looks like: { foe, kind: 'slips' | 'friendly', car, value, floor, short (what is missing), owed, ok, prize, prizeValue }.
// car: the one you would put up (defaultStake's when not said, or when it is not yours)
export function offer(p, foeId, car = null) {
  const F = foeById(foeId); if (!car || !G.ownsCar(p, car)) car = defaultStake(p, F);
  const value = G.carValue(p, car), floor = F.floor, friendly = beaten(p, foeId), need = owed(p, F);
  return { foe: F, kind: friendly ? 'friendly' : 'slips', car, value, floor, short: Math.max(0, floor - value), owed: need, ok: friendly || (value >= floor && !need.length && !pendingOf(p)), prize: F.car.id, prizeValue: prizeValue(F) };
}
// what the foe's car counts for, as it races (its price and what it comes with)
export function prizeValue(F) { const q = { cars: {}, garage: [F.car.id], car: F.car.id }; G.carState(q, F.car.id); return G.carValue(q, F.car.id); }

// the stake on the table, before the lights: you are in it, and the save says so. False if the foe would not race for it
export function begin(p, foeId, car = null) {
  if (car && !G.ownsCar(p, car)) return false;
  const o = offer(p, foeId, car); if (o.kind !== 'slips' || !o.ok) return false;
  p.car = o.car;
  slipsOf(p).pending = { foe: foeId, car: o.car, value: o.value, tries: 1, t: Date.now() };
  slipsOf(p).staked[foeId] = 1; tally(p, 'slips'); tally(p, 'foe:' + foeId);
  return true;
}
// a career loaded with a stake on the table (the page went in the middle of the race): 'free' (one go at it again), 'lost'
// (that go went too), or null. A stake that no longer makes sense (its car gone, its foe beaten) is taken off the table
export function interrupted(p) {
  const s = pendingOf(p); if (!s) return null;
  if (!foeById(s.foe) || !G.ownsCar(p, s.car) || beaten(p, s.foe)) { delete p.slips.pending; return null; }
  return s.tries >= 2 ? 'lost' : 'free';
}
// the free go, before its lights
export function resume(p) { const s = pendingOf(p); if (!s || s.tries >= 2) return false; s.tries = 2; p.car = s.car; return true; }

// ---- the outcomes
export function settleWin(p) {
  const s = pendingOf(p); if (!s) return null;
  const F = foeById(s.foe), S = slipsOf(p), id = F.car.id;
  delete p.slips.pending;
  if (S.won[s.foe]) return { foe: F, car: null, stake: s.car }; // (never a second car)
  S.won[s.foe] = { t: Date.now(), runs: p.runs || 0, level: G.levelOf(p) };
  if (!G.ownsCar(p, id)) { p.garage.push(id); delete p.cars[id]; G.carState(p, id); }
  tally(p, 'slipsWon'); tally(p, 'down:' + s.foe); tally(p, 'carsWon');
  // the game is won with all seven beaten, THE DEGENERATE last
  const won = !!F.boss && !p.champ && FOES.every((f) => S.won[f.id]);
  if (won) { p.champ = { t: Date.now(), runs: p.runs || 0, level: G.levelOf(p), seconds: Math.round((p.tally && p.tally.seconds) || 0), lost: Object.values(S.lost).reduce((a, n) => a + n, 0) }; tally(p, 'wins'); }
  return { foe: F, car: id, stake: s.car, champ: won };
}
// why: 'race' (beaten on the road), 'quit', 'gone' (the page went twice)
export function settleLoss(p, why = 'race') {
  const s = pendingOf(p); if (!s) return null;
  const F = foeById(s.foe), S = slipsOf(p), id = s.car, name = carById(id).name, look = G.looksOf(p, id), value = s.value;
  delete p.slips.pending;
  S.lost[s.foe] = (S.lost[s.foe] || 0) + 1; S.gone.push(id); if (S.gone.length > 40) S.gone.shift();
  const left = p.garage.filter((x) => x !== id);
  let repick = false;
  if (left.length) { p.car = left.reduce((a, x) => (a && G.rating(p, a, false) >= G.rating(p, x, false) ? a : x), null); p.garage = left; delete p.cars[id]; }
  else { // the last one: a stock starter at once (a save always has a car), and the class of it yours to pick (garage.js pickStarter)
    p.garage = [STARTERS[0].id]; p.car = STARTERS[0].id; p.cars = {}; G.carState(p, STARTERS[0].id); p.repick = true; repick = true;
  }
  tally(p, 'slipsLost'); tally(p, 'carsLost'); if (why !== 'race') tally(p, 'forfeits');
  return { foe: F, car: id, name, look, value, drive: p.car, repick, why };
}
// the one-offs a career owns, in the foes' order
export const prizesOwned = (p) => FOES.map((f) => f.car.id).filter((id) => G.ownsCar(p, id));
