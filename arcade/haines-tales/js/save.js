'use strict';
// ---------------------------------------------------------------------------
// SAVES. Three slots, a checksum, and the good copy before this one.
// Contract section 7.
//
// No drawing and no page in here: everything works in node, with or without a
// localStorage, so tools/save-check.js can break a save every way it can break.
//
// A slot is two strings under two keys: the save, and the one before it. The
// newer is written last, so a tab closed half way through a write costs the
// last few seconds and never the save.
//
//   MR1|<checksum>|{"v":1,"name":...}
//
// The key names nobody: the title has to stay removable (js/version.js).
// ---------------------------------------------------------------------------

var SAVE_SLOTS = 3;
var SAVE_VERSION = 1;          // bump when the shape changes, and teach saveUpgrade the step
var SAVE_KEY_SLOT = 'mailrun.slot.';
var SAVE_KEY_SET = 'mailrun.settings.v1';
var SAVE_NAME_MAX = 8;
var SAVE_RANKS = 'SABCDE';     // best first

var Save = {
  slot: -1,            // which slot is being played, -1 for none
  d: null,             // its data
  dirty: false,        // something was earned; written once at the end of the step
  blocked: false,      // this browser keeps nothing: memory only, until the tab closes
  mem: Object.create(null),
  undo: [null, null, null],   // what an erase took away, until he leaves the screen
  note: ''             // one plain sentence for the player, when there is something to say
};

// The switches on the options screen. One set for the machine; a copy travels
// in each slot, so a save pasted onto a new phone brings them along.
var Opt = {};
var OPT_DEFAULT = {
  music: 7, sound: 8,          // 0 to 10
  shake: 1, flash: 1, hitstop: 1, stomp: 1,
  buttons: 1,                  // 0 small, 1 normal, 2 large
  lefty: 0, big: 0, timer: 0
};
(function () { for (var k in OPT_DEFAULT) Opt[k] = OPT_DEFAULT[k]; })();

// --- where the strings live --------------------------------------------------

function saveGet(key) {
  if (!Save.blocked) {
    try { var v = localStorage.getItem(key); if (v !== null && v !== undefined) return v; }
    catch (e) { Save.blocked = true; }
  }
  return key in Save.mem ? Save.mem[key] : null;
}
function savePut(key, text) {
  if (!Save.blocked) {
    try { localStorage.setItem(key, text); delete Save.mem[key]; return true; }
    catch (e) { Save.blocked = true; }
  }
  Save.mem[key] = text;
  return false;
}
function saveDel(key) {
  delete Save.mem[key];
  try { localStorage.removeItem(key); } catch (e) {}
}

// Can this browser keep anything? Asked once at boot, so the menu can say so
// before he has played an hour rather than after.
function saveProbe() {
  try {
    localStorage.setItem('mailrun.probe', '1');
    Save.blocked = localStorage.getItem('mailrun.probe') !== '1';
    localStorage.removeItem('mailrun.probe');
  } catch (e) { Save.blocked = true; }
  return !Save.blocked;
}

// --- text in, text out -------------------------------------------------------

function saveSum(s) {                 // FNV-1a, 32 bits
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return ('0000000' + (h >>> 0).toString(16)).slice(-8);
}
function savePack(d) { var j = JSON.stringify(d); return 'MR1|' + saveSum(j) + '|' + j; }

// The data, or null for anything at all that is wrong with it.
function saveUnpack(text) {
  if (typeof text !== 'string') return null;
  var m = /^MR1\|([0-9a-f]{8})\|([\s\S]+)$/.exec(text);
  if (!m || saveSum(m[2]) !== m[1]) return null;
  try {
    var d = JSON.parse(m[2]);
    if (!d || typeof d !== 'object' || d instanceof Array) return null;
    return saveUpgrade(d.v, d);
  } catch (e) { return null; }
}

// OLD SAVES MUST ALWAYS OPEN. Each step takes a save from version n to n + 1.
// The tidy-up at the end fills whatever is missing, so a save from a build that
// had not heard of a field opens the same as one that had.
var SAVE_STEPS = [
  // 0 -> 1: the first drafts kept finished levels as a plain list of names.
  function (d) {
    if (d.done instanceof Array) {
      d.levels = d.levels || {};
      for (var i = 0; i < d.done.length; i++) d.levels[d.done[i]] = { done: 1, rank: 'E' };
      delete d.done;
    }
  }
];
function saveUpgrade(v, d) {
  v = v | 0;
  for (; v < SAVE_VERSION; v++) if (SAVE_STEPS[v]) SAVE_STEPS[v](d);
  return saveTidy(d);
}

function saveNum(v, def, lo, hi) {
  return (typeof v === 'number' && isFinite(v)) ? Math.max(lo, Math.min(hi, v)) : def;
}
function saveObj(v) { return (v && typeof v === 'object' && !(v instanceof Array)) ? v : {}; }

// Unknown fields are kept, not dropped: an older build must not strip what a
// newer one wrote.
function saveTidy(d) {
  d.v = Math.max(SAVE_VERSION, d.v | 0);
  d.name = saveName(d.name);
  if (d.name2 !== undefined) d.name2 = d.name2 ? saveName(d.name2) : '';      // the second carrier's, in a game of two
  d.made = saveNum(d.made, 0, 0, 1e15);
  d.last = saveNum(d.last, d.made, 0, 1e15);
  d.time = saveNum(d.time, 0, 0, 1e9);
  d.levels = saveObj(d.levels);
  for (var id in d.levels) {
    var r = d.levels[id] = saveObj(d.levels[id]);
    r.done = r.done ? 1 : 0;
    r.rank = (typeof r.rank === 'string' && r.rank.length === 1 && SAVE_RANKS.indexOf(r.rank) >= 0) ? r.rank : '';
    r.time = saveNum(r.time, 0, 0, 1e7);
    r.score = saveNum(r.score, 0, 0, 1e9);
    r.letters = saveNum(r.letters, 0, 0, 255) | 0;
    r.stamps = saveNum(r.stamps, 0, 0, 1023) | 0;                // which of the ten stamps (js/stamps.js)
  }
  d.powers = saveObj(d.powers);
  d.cards = saveObj(d.cards);
  d.read = saveObj(d.read);                                    // which letters he has read, as bits by level (js/letters.js)
  d.gear = saveObj(d.gear);
  d.run = saveObj(d.run);
  d.run.best = saveNum(d.run.best, 0, 0, 1e9);
  d.at = saveObj(d.at);
  if (typeof d.at.level !== 'string') d.at.level = '';
  if (d.at.check && (typeof d.at.check !== 'object' || !isFinite(d.at.check.i))) d.at.check = null;
  d.set = saveObj(d.set);
  return d;
}

// Letters, digits and the odd space, because that is what the lettering has.
function saveName(s) {
  s = (typeof s === 'string' ? s : '').toUpperCase().replace(/[^A-Z0-9 .'-]/g, '').replace(/^ +/, '').slice(0, SAVE_NAME_MAX);
  return s.replace(/ +$/, '') || 'CARRIER';
}

function saveFresh(name) {
  var now = Date.now();
  return saveTidy({ v: SAVE_VERSION, name: name, made: now, last: now });
}

// --- slots -------------------------------------------------------------------

// What is in a slot, without starting to play it.
//   state: 'empty' | 'ok' | 'copy' (damaged, the copy before it is good) | 'bad'
function savePeek(n) {
  var a = saveGet(SAVE_KEY_SLOT + n), b = saveGet(SAVE_KEY_SLOT + n + '.prev');
  if (a === null && b === null) return { state: 'empty', d: null };
  var d = saveUnpack(a);
  if (d) return { state: 'ok', d: d };
  d = saveUnpack(b);
  return d ? { state: 'copy', d: d } : { state: 'bad', d: null };
}

// Play slot n. Returns its data, or null when there is nothing to play.
function saveOpen(n) {
  var p = savePeek(n);
  if (!p.d) return null;
  Save.slot = n; Save.d = p.d; Save.dirty = false;
  Save.note = p.state === 'copy' ? 'THAT SAVE WAS DAMAGED. THIS IS THE GOOD COPY FROM JUST BEFORE.' : '';
  // Put the good copy back in front at once; the next write would otherwise
  // push the damaged one into the place the good one is in.
  if (p.state === 'copy') savePut(SAVE_KEY_SLOT + n, savePack(p.d));
  return Save.d;
}

function saveNew(n, name) {
  Save.slot = n; Save.d = saveFresh(name); Save.undo[n] = null;
  saveDel(SAVE_KEY_SLOT + n); saveDel(SAVE_KEY_SLOT + n + '.prev');
  saveWrite();
  return Save.d;
}

function saveClose() { saveFlush(); Save.slot = -1; Save.d = null; }

function saveTouch() { if (Save.d) Save.dirty = true; }
function saveFlush() { if (Save.dirty) saveWrite(); }
function saveWrite() {
  Save.dirty = false;
  if (Save.slot < 0 || !Save.d) return false;
  Save.d.last = Date.now();
  for (var k in Opt) Save.d.set[k] = Opt[k];
  return saveStore(Save.slot, Save.d);
}
function saveStore(n, d) {
  var key = SAVE_KEY_SLOT + n, old = saveGet(key);
  if (old !== null && saveUnpack(old)) savePut(key + '.prev', old);   // only a good one becomes the copy
  return savePut(key, savePack(d));
}

// The slot played last, or -1. What CONTINUE continues.
function saveLatest() {
  var best = -1, t = -1;
  for (var n = 0; n < SAVE_SLOTS; n++) {
    var p = savePeek(n);
    if (p.d && p.d.last > t) { t = p.d.last; best = n; }
  }
  return best;
}
function saveFreeSlot() {
  for (var n = 0; n < SAVE_SLOTS; n++) if (savePeek(n).state === 'empty') return n;
  return -1;
}

// Erase, and take it back. The strings are kept in memory until saveUndoForget.
function saveErase(n) {
  var key = SAVE_KEY_SLOT + n;
  Save.undo[n] = { a: saveGet(key), b: saveGet(key + '.prev') };
  saveDel(key); saveDel(key + '.prev');
  if (Save.slot === n) { Save.slot = -1; Save.d = null; Save.dirty = false; }
}
function saveUndo(n) {
  var u = Save.undo[n];
  if (!u) return false;
  if (u.b !== null) savePut(SAVE_KEY_SLOT + n + '.prev', u.b);
  if (u.a !== null) savePut(SAVE_KEY_SLOT + n, u.a);
  Save.undo[n] = null;
  return true;
}
function saveUndoForget() { for (var n = 0; n < SAVE_SLOTS; n++) Save.undo[n] = null; }

// --- a save as text ----------------------------------------------------------
// Base64, so a chat or a mail program cannot curl its quotes. Pure ASCII in:
// the name and the ids are, and anything else is written as \uXXXX.

function saveToText(d) {
  var s = savePack(d).replace(/[\u0080-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); });
  // The checksum was taken before the escaping; take it again so it still matches.
  var j = s.slice(13);
  return 'MAIL-' + saveB64('MR1|' + saveSum(j) + '|' + j);
}
// The data, or null. Forgives spaces, line breaks and whatever was typed round it.
function saveFromText(t) {
  var m = /MAIL-([A-Za-z0-9+\/=\s]+)/.exec(String(t || ''));
  if (!m) return null;
  try { return saveUnpack(saveUnB64(m[1].replace(/\s+/g, ''))); } catch (e) { return null; }
}
var SAVE_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function saveB64(s) {
  var o = '';
  for (var i = 0; i < s.length; i += 3) {
    var a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2);
    o += SAVE_B64[a >> 2] + SAVE_B64[(a & 3) << 4 | (b || 0) >> 4] +
         (i + 1 < s.length ? SAVE_B64[(b & 15) << 2 | (c || 0) >> 6] : '=') + (i + 2 < s.length ? SAVE_B64[c & 63] : '=');
  }
  return o;
}
function saveUnB64(s) {
  s = s.replace(/=+$/, '');
  var o = '', acc = 0, bits = 0;
  for (var i = 0; i < s.length; i++) {
    acc = acc << 6 | SAVE_B64.indexOf(s[i]); bits += 6;
    if (bits >= 8) { bits -= 8; o += String.fromCharCode(acc >> bits & 255); acc &= (1 << bits) - 1; }
  }
  return o;
}

// --- what gets earned --------------------------------------------------------

function saveLevel(id) {
  if (!Save.d) return null;
  return Save.d.levels[id] || (Save.d.levels[id] = { done: 0, rank: '', time: 0, score: 0, letters: 0, stamps: 0 });
}
function saveLevelIsDone(id) { return !!(Save.d && Save.d.levels[id] && Save.d.levels[id].done); }

// Keeps the best of each: the best rank, the best time and the best score may
// come from three different runs. Returns what was beaten, for the results.
function saveLevelDone(id, rank, time, score) {
  var r = saveLevel(id); if (!r) return null;
  var was = { first: !r.done, rank: r.rank, time: r.time }, beat = { first: was.first, rank: false, time: false };
  if (!r.rank || SAVE_RANKS.indexOf(rank) < SAVE_RANKS.indexOf(r.rank)) { beat.rank = !!r.rank; r.rank = rank; }
  if (!r.time || time < r.time) { beat.time = !!r.time; r.time = Math.round(time * 100) / 100; }
  if (score > r.score) r.score = score;
  r.done = 1;
  saveTouch();
  return beat;
}

function saveLetterHas(id, i) { return !!(Save.d && Save.d.levels[id] && (Save.d.levels[id].letters >> i & 1)); }
function saveLetter(id, i) {
  var r = saveLevel(id); if (!r) return false;
  if (r.letters >> i & 1) return false;
  r.letters |= 1 << i; saveTouch();
  return true;
}
function saveBits(n) { var c = 0; for (n = n | 0; n; n >>= 1) c += n & 1; return c; }

// Lasting powerups. `id` is the powerup's own name; n is how many (a health cell counts up).
function savePower(id, n) {
  if (!Save.d) return false;
  Save.d.powers[id] = n === undefined ? 1 : n; saveTouch();
  return true;
}
function savePowerHas(id) { return (Save.d && Save.d.powers[id]) || 0; }

// --- settings ----------------------------------------------------------------

function optTake(o) {
  for (var k in OPT_DEFAULT) if (typeof o[k] === 'number' && isFinite(o[k])) Opt[k] = o[k] | 0;
  Opt.music = Math.max(0, Math.min(10, Opt.music)); Opt.sound = Math.max(0, Math.min(10, Opt.sound));
  Opt.buttons = Math.max(0, Math.min(2, Opt.buttons));
}
// Returns whether this machine had any of its own.
function optLoad() {
  var t = saveGet(SAVE_KEY_SET);
  if (t === null) return false;
  try { optTake(saveObj(JSON.parse(t))); return true; } catch (e) { return false; }
}
function optSave() { savePut(SAVE_KEY_SET, JSON.stringify(Opt)); saveTouch(); }
