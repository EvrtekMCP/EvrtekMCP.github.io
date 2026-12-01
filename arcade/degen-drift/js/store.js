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
if (PREFIX) { try { copyOnce(PREFIX); } catch (e) { /* storage blocked or full: what was copied stays, the rest is tried again next start */ } }
export const STORE = makeStore(PREFIX);
