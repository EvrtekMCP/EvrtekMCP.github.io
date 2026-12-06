// DEGEN DRIFT: where the game keeps things in this browser (11-30). Everything kept (the settings, the careers, ghosts, tips,
// duel records, the tuning panel's numbers) goes through STORE, which is the browser's localStorage itself. A private test
// build lives beside the public game at /degen-drift-test/, the same origin and so the same localStorage: there, and only
// there, every key carries a prefix, and the first visit copies the public game's keys once, so the test starts with your
// garage and never touches the real one. Any other address: no prefix, the keys as they have always been.
const here = typeof location !== 'undefined' && location.pathname ? location.pathname : '';
export const PREFIX = /\/degen-drift-test(\/|$)/.test(here) ? 'ddtest:' : '';
const OURS = 'driftline.'; // every key the game has ever kept starts with this
const ls = () => globalThis.localStorage; // read each time: it can throw (blocked), and the callers catch that

export function makeStore(pre) {
  if (!pre) return { getItem: (k) => ls().getItem(k), setItem: (k, v) => ls().setItem(k, v), removeItem: (k) => ls().removeItem(k), key: (i) => ls().key(i), get length() { return ls().length; } };
  const mine = () => { const out = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(pre)) out.push(k.slice(pre.length)); } return out; };
  return { getItem: (k) => ls().getItem(pre + k), setItem: (k, v) => ls().setItem(pre + k, v), removeItem: (k) => ls().removeItem(pre + k), key: (i) => mine()[i] ?? null, get length() { return mine().length; } };
}
// the public game's keys copied under a prefix, once (a key already there is never written over); false if it was done before
export function copyOnce(pre) {
  const done = pre + 'copied';
  if (ls().getItem(done)) return false;
  const keys = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(OURS)) keys.push(k); }
  for (const k of keys) if (ls().getItem(pre + k) === null) ls().setItem(pre + k, ls().getItem(k));
  ls().setItem(done, '1');
  return true;
}
// 12-06 (Evrtek: "reset this whole thing so that old save files are not being converted up"; 1.3.0, the move to
// /arcade/degen-drift-13/): a clean break. The first start of this era in a browser erases every key the game kept before it
// (at the test's address, only the test's own), and nothing is converted up. The test no longer copies the public game's keys
// either: it starts empty, beside the public game and apart from it. The bench on this PC (127.0.0.1, localhost) keeps its
// saves unless the address says ?wipe=1, so the tools that seed a save before they load still find it.
export const ERA = '13';
export function wipeOld(pre, era = ERA) {
  const mark = pre + OURS + 'era';
  if (ls().getItem(mark) === era) return 0;
  const old = []; for (let i = 0; i < ls().length; i++) { const k = ls().key(i); if (k && k.startsWith(pre + OURS)) old.push(k); }
  for (const k of old) ls().removeItem(k);
  if (pre) ls().removeItem(pre + 'copied');
  ls().setItem(mark, era);
  return old.length;
}
try {
  const bench = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && !/[?&]wipe=1/.test(location.search);
  if (location.protocol !== 'file:' && !bench) wipeOld(PREFIX);
} catch (e) { /* no page (a tool in Node), or storage blocked: nothing to erase */ }
export const STORE = makeStore(PREFIX);
// 12-03 (Custos's 1.2.7 bug hunt, F4): can this browser keep anything? (blocked storage or a full one: the game plays on, nothing
// is kept, and the start menu says so with one small chip)
export function canSave() { try { const k = 'driftline.probe'; STORE.setItem(k, '1'); STORE.removeItem(k); return true; } catch (e) { return false; } }
