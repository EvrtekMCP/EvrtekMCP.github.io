'use strict';
// ---------------------------------------------------------------------------
// The end-of-level tally.
//
// Evrtek: "the level should end with a tally of how you did, enemies defeated,
// secrets found, things collected, out of the max possible, damage taken,
// damage dealt etc. And a button to try again."
//
// Two things had to exist before this one could. The first is a set of honest
// counters: of the seven rows he named, exactly ONE (deaths) was already a
// usable number and one (P.hits) was the wrong number wearing the right name —
// a COUNT of hits, not a sum of HP. The rest did not exist at all.
//
// The second is a consumer for Level.over. It was set in two places and read by
// nobody: running out of lives left the flag true, the clock stopped, and you
// carried on playing forever on zero lives. This screen is what that flag was
// always for, and it has to handle BOTH endings — the win and the loss.
//
// EVERY COUNTER LIVES HERE, in one object with one reset, because the ones that
// already existed taught the lesson the hard way: P.hits, P.thrown, P.deaths
// and P.blasted are initialised once in player.js's object literal and then
// never touched again — not by playerSpawn, not by playerRespawn, not by
// levelReset, not by the restart hook. A second run reported the first run's
// numbers added on top of its own, and had done since the day they were added.
//
// THE DENOMINATORS ARE SNAPSHOTTED AT BUILD TIME and never derived at the end,
// because the level eats its own evidence as you play it: blockHit() sets the
// tile EMPTY and then `delete World.drops[i]`, so counting the secrets when the
// level is over counts the ones you MISSED.
// ---------------------------------------------------------------------------

var Tally = {
  open: false, reason: '', t: 0,
  // counted during the run
  kills: 0, items: 0, blocks: 0, secrets: 0, dealt: 0, taken: 0,
  // snapshotted when the level is built
  maxKills: 0, maxItems: 0, maxBlocks: 0, maxSecrets: 0, maxDealt: 0,
  startClock: 0, elapsed: 0
};

// Called at the end of buildLevel1(), while the level is still pristine.
function tallySnapshot() {
  var i, n = World.w * World.h;
  Tally.maxKills = World.foes.length;
  var blocks = 0;
  for (i = 0; i < n; i++) if (World.t[i] === BREAK) blocks++;
  Tally.maxBlocks = blocks;
  // A "secret" is a breakable with something inside it. NOT every breakable:
  // two of the eleven in level 1 are the depot roller door and hold nothing, so
  // showing 11 would send the player hunting for two prizes that do not exist.
  var secrets = 0;
  for (var k in World.drops) if (World.drops[k] !== undefined) secrets++;
  Tally.maxSecrets = secrets;
  // Everything obtainable: placed in the level, sealed in a block, or carried
  // by a drone that has to be shot down for it.
  var carried = 0;
  for (i = 0; i < World.foes.length; i++) if (World.foes[i].carry !== undefined && World.foes[i].carry !== null) carried++;
  Tally.maxItems = World.items.length + secrets + carried;
  // Total enemy HP, with a boss counted once per phase. A FLOOR rather than a
  // cap: bosses call things in, and a summoned dog can be killed for more
  // damage than this. Read live from TUNE so a slider move cannot rot it.
  var dealt = 0;
  for (i = 0; i < World.foes.length; i++) {
    dealt += foeTotalHp(World.foes[i].kind, World.foes[i].v);
  }
  Tally.maxDealt = dealt;
}

// One reset, and TRY AGAIN is the only thing that calls it.
function tallyReset() {
  Tally.open = false; Tally.reason = ''; Tally.t = 0;
  Tally.kills = 0; Tally.items = 0; Tally.blocks = 0;
  Tally.secrets = 0; Tally.dealt = 0; Tally.taken = 0;
  Tally.elapsed = 0;
  P.hits = 0; P.thrown = 0; P.deaths = 0; P.blasted = 0;   // the four that never reset
}

// The level has ended, once. Guarded because OUT OF LIVES fires from inside
// playerHurt and the old code carried straight on to respawn and refill.
function tallyEnd(reason) {
  if (Tally.open) return;
  Tally.open = true;
  Tally.reason = reason;
  Tally.t = 0;
  Level.over = true;
  Level.reason = reason;
  if (typeof flowTallied === 'function') flowTallied(reason);
  // Elapsed is accumulated, NOT computed as levelTime - Level.time: running out
  // of time costs a life and sets the clock BACK to full (world.js), leaving no
  // trace, so a run that timed out twice would report as the fastest of the day.
}

function tallyActive() { return Tally.open; }

// ---------------------------------------------------------------------------
// The rows. Value, maximum, and how to say it.
// ---------------------------------------------------------------------------
function tallyRows() {
  var pct = function (a, b) { return b > 0 ? Math.round(Math.min(1, a / b) * 100) : 0; };
  var cap = function (a, b) { return Math.min(a, b); };
  var all = typeof Stamps !== 'undefined' ? Stamps.a.length : 0;
  return (all ? [{ k: 'STAMPS', v: stampsHad(LevelCur.id), m: all }] : []).concat([
    { k: 'ENEMIES BEATEN', v: cap(Tally.kills, Tally.maxKills), m: Tally.maxKills },
    { k: 'SECRETS FOUND', v: cap(Tally.secrets, Tally.maxSecrets), m: Tally.maxSecrets },
    { k: 'MAIL COLLECTED', v: cap(Tally.items, Tally.maxItems), m: Tally.maxItems },
    { k: 'BLOCKS BROKEN', v: cap(Tally.blocks, Tally.maxBlocks), m: Tally.maxBlocks },
    { k: 'DAMAGE DEALT', v: pct(Tally.dealt, Tally.maxDealt), m: -1, suffix: '%' },
    { k: 'DAMAGE TAKEN', v: Tally.taken, m: -1, suffix: ' HP' },
    { k: 'TIMES DOWN', v: P.deaths, m: -1 },
    { k: 'TIME', v: Tally.elapsed, m: -1, time: true },
    // Evrtek: the score belongs here and does NOT count up like the rest. It is
    // the sum of everything above rather than another measurement of it, so it
    // arrives whole, below the rule, at the size that says so.
    { k: 'SCORE', v: P.score, m: -1, still: true, big: true }
  ]);
}

// A grade, from the things the player chose to do rather than the things that
// happened to them.
//
// FINISHING IS THE FLOOR, and it has to be. The first version made completion
// the whole score and graded the fight-everything bot an E — 18 of 43 enemies,
// no deaths, level finished, bottom mark. That curve assumed near-total
// collection was the normal case, and the measured reality is that a bot which
// holds right gets 17% of the content and one that fights everything in reach
// gets 37%. A player who gets to the end deserves a middling grade for it; the
// collection lifts them off that floor, and damage and deaths tax them.
//
// Calibrated against the two bots and the two extremes:
//   hold right, 3 deaths, 553 HP   ->  D
//   fight everything, no deaths    ->  C
//   everything, untouched          ->  S
//   nothing, out of lives          ->  E
function tallyGrade() {
  var got = Tally.kills + Tally.secrets + Tally.items + Tally.blocks;
  var max = Tally.maxKills + Tally.maxSecrets + Tally.maxItems + Tally.maxBlocks;
  var done = max > 0 ? Math.min(1, got / max) : 0;
  var hurt = Math.min(1, Tally.taken / Math.max(1, P.hpMax * 3));
  var s = (Tally.reason === 'DELIVERED' ? 40 : 0) + done * 55 - hurt * 15 - Math.min(P.deaths * 4, 20);   // the story lets him try all day; it should not cost him more than a mark
  return s >= 90 ? 'S' : s >= 75 ? 'A' : s >= 60 ? 'B' : s >= 45 ? 'C' : s >= 25 ? 'D' : 'E';
}

// The grade landing. In the story a good one gets a jingle as well; a poor one
// is not rubbed in.
function tallyGradeSound() {
  sfx(Tally.reason === 'OUT OF LIVES' ? 'tallyLost' : 'tallyGrade');
  if (typeof Flow === 'undefined' || !Flow.on || typeof musicSting !== 'function') return;
  var g = tallyGrade();
  if (g === 'S' || g === 'A') musicSting('rankTop');
  else if (g === 'B') musicSting('rank');
}

function tallyClock(secs) {
  var m = Math.floor(secs / 60), s = Math.floor(secs % 60);
  return m + ':' + ('0' + s).slice(-2);
}

// ---------------------------------------------------------------------------
// The count-up. Drawn in the game's own pixels, as the slip a delivery leaves.
// ---------------------------------------------------------------------------
// THE WHOLE SCREEN POPULATES IN UNDER FIVE SECONDS, which is Evrtek's number
// and is the constraint the rest of this is derived from rather than a target
// it happens to meet. At 60 Hz that is 300 frames, and the budget is spent:
//
//   panel arrives                     14
//   9 counting rows at 25 each       225     label in, then the number counts
//   the score, whole, no count        16
//   the grade                         18
//   the button                        10
//                                    ---
//                                     283 frames = 4.72 s
//
// A row takes the same time whether it is counting to 9 or to 553 — the number
// steps faster, the rhythm does not change. A duration that scaled with the
// value would make DAMAGE TAKEN the longest line on the screen, which is the
// opposite of what it deserves.
var TALLY_IN = 14;          // panel arrives
var TALLY_LBL = 6;          // label lands, before its number starts moving
var TALLY_CNT = 17;         // the count itself
var TALLY_GAP = 2;          // a beat before the next row
var TALLY_ROW = TALLY_LBL + TALLY_CNT + TALLY_GAP;     // 25
var TALLY_STILL = 16;       // a row that does not count (the score)
var TALLY_GRADE = 18;
var TALLY_TICK = 2;         // a tick every other frame while a row counts

// When each row STARTS, in frames from the panel opening. Counting rows take
// TALLY_ROW; a still one takes TALLY_STILL.
function tallyRowStart(i, rows) {
  var t = TALLY_IN;
  for (var k = 0; k < i; k++) t += rows[k].still ? TALLY_STILL : TALLY_ROW;
  return t;
}
function tallyTotal(rows) {
  return tallyRowStart(rows.length, rows) + TALLY_GRADE;
}

// 0 = not started, 1 = fully counted. The label is in before this moves.
function tallyRowProgress(i, rows) {
  var st = tallyRowStart(i, rows);
  if (Tally.t < st) return -1;                       // not on screen at all
  if (rows[i].still) return Tally.t >= st + TALLY_STILL ? 1 : 0;
  var c = (Tally.t - st - TALLY_LBL) / TALLY_CNT;
  return Math.max(0, Math.min(1, c));
}

function tallyStep() {
  if (!Tally.open) return;
  Tally.t++;
  var rows = tallyRows();
  // The ticker, and the full stop at the end of each row.
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].still) continue;
    var st = tallyRowStart(i, rows);
    var into = Tally.t - st - TALLY_LBL;
    if (into > 0 && into < TALLY_CNT) {
      if (into % TALLY_TICK === 0 && tallyRowValue(i, rows) > 0) sfx('tallyTick');
    } else if (into === TALLY_CNT) {
      sfx('tallyRow');
    }
  }
  if (Tally.t === tallyRowStart(rows.length, rows) + TALLY_GRADE) tallyGradeSound();
}

// What a row reads RIGHT NOW: its final value scaled by how far it has counted.
// Time counts in whole seconds, everything else in whole units.
function tallyRowValue(i, rows) {
  var r = rows[i], pr = tallyRowProgress(i, rows);
  if (pr < 0) return 0;
  if (r.still) return r.v;
  return r.time ? r.v * pr : Math.round(r.v * pr);
}

function tallyShownRows() {
  var rows = tallyRows(), n = 0;
  for (var i = 0; i < rows.length; i++) if (Tally.t >= tallyRowStart(i, rows)) n++;
  return n;
}
function tallyGradeIn() { return Tally.t >= tallyRows().length && Tally.t >= tallyRowStart(tallyRows().length, tallyRows()); }
function tallyDone() { return Tally.t >= tallyTotal(tallyRows()); }

// A press while it is still counting: all of it, now.
function tallyPress() {
  if (!Tally.open || tallyDone()) return;
  Tally.t = tallyTotal(tallyRows()); tallyGradeSound();
}

// TRY AGAIN. This REBUILDS THE LEVEL, and it has to.
//
// The restart hook in main.js resets the entities and not the world, which is
// correct for its own job and wrong for this one: blockHit() sets a broken tile
// EMPTY and DELETES the item sealed inside it, so a second run through the old
// hook starts with every block already broken and nine collectibles gone for
// good. Measured, not assumed.
function tallyRestart() {
  Tally.open = false;
  // Whichever world is up — the level that was loaded, at the tile it was
  // started from, or the sandbox. levelRebuild() is the one thing that knows.
  levelRebuild();         // the world itself, blocks and drops restored
  levelReset();
  playerSpawn();
  P.lives = TUNE.startLives | 0;
  P.score = 0;
  P.checkX = P.checkY = P.checkI = -1;
  // A WIN leaves the power-ups on: playerStripRun only runs from playerDie, so
  // the DELIVERED path would hand run two a free THICK and EXPRESS.
  playerStripRun();
  tallyReset();
  foesReset(); itemsReset(); checkReset(false);
  if (typeof Parts !== 'undefined') Parts.n = 0;   // the last level's dust
  stageBegin();
  if (typeof camSnap === 'function') camSnap();
}

// `buttons` ([key, words] pairs, or null until the counting is done) and `sel`
// come from Screens.results (js/screens.js), which is what presses them.
function tallyDraw(c, buttons, sel) {
  if (!Tally.open) return;
  var W = view.w, H = view.h, win = Tally.reason === 'DELIVERED', k = Math.min(1, Tally.t / TALLY_IN);
  scrDim(c, 0.62 * k);
  var top = Math.ceil(HUD.h / Fit.scale) + 8, w = Math.min(700, W - 24), h = H - top - 10, x = Math.round((W - w) / 2);
  var y = top + Math.round((1 - k) * (1 - k) * 90);
  tallySlip(c, x, y, w, h);
  var words = win ? (Flow.mode === 'score' && !Flow.next ? 'RUN COMPLETE' : 'DELIVERED') : Tally.reason;
  uiHead(c, words, x + (w - 206) / 2, y + 22, 3, w - 236);

  var rows = tallyRows(), n = rows.length, y0 = y + 80, lh = Math.floor((h - 80 - 76) / (n + 0.4)), rw = w - 242;
  // The form is printed before anything is written on it: a line for every count, and the ring where the postmark goes.
  for (var g = 0; g < n - 1; g++) for (var gx = 0; gx < rw; gx += 6) uiRect(c, x + 20 + gx, y0 + (g + 1) * lh - 2, 3, 1, '#c3ab7c');
  var S = lh >= 26 ? 3 : 2;
  for (var i = 0; i < n; i++) {
    var r = rows[i], pr = tallyRowProgress(i, rows);
    if (pr < 0) continue;
    var v = tallyRowValue(i, rows), base = y0 + i * lh + Math.round(lh * 0.78);
    if (r.big) { uiRect(c, x + 20, y0 + i * lh + 2, rw, 2, UI_C.cardLo); base = Math.max(base + 6, y0 + i * lh + 6 + (S + 1) * 8); }
    var txt = r.time ? tallyClock(v) : r.m >= 0 ? v + '/' + r.m : v + (r.suffix || '');
    uiText(c, r.k, x + 22, base, S, r.big ? UI_C.cardInk : UI_C.tan);
    // Dim while it counts, green when it landed on everything there was.
    uiText(c, txt, x + 20 + rw, base, r.big ? S + 1 : S, pr < 1 && !r.still ? UI_C.cardLo : r.m > 0 && v >= r.m ? '#3f7c46' : UI_C.cardInk, 'right');
  }

  // His letters, and the rank banged down on the slip like a postmark.
  var cx = x + w - 104, cy = y0 + 76, story = Flow.mode === 'story';
  if (!tallyGradeIn()) for (i = 0; i < 40; i += 2) uiRect(c, Math.round((cx + Math.cos(i * Math.PI / 20) * 56) / 2) * 2 - 2, Math.round((cy + Math.sin(i * Math.PI / 20) * 56) / 2) * 2 - 2, 4, 4, '#cdb88f');
  else {
    var since = Tally.t - tallyRowStart(n, rows), note = '';
    tallyStamp(c, tallyGrade(), cx, cy, since < 5 ? 5 - since : 0);
    if (story && Flow.beat) note = Flow.beat.rank ? 'NEW BEST' : Flow.beat.time ? 'FASTEST YET' : '';
    if (Flow.runBest) note = 'BEST RUN';
    if (note) uiText(c, note, cx, cy + 100, uiSize(note, 3, 180), UI_C.red, 'center');
  }
  var of = story ? campaignLetters(LevelCur.id) : 0;
  for (i = 0; i < of; i++) tallyLetter(c, cx - of * 24 + i * 48 + 6, cy + 118, saveLetterHas(LevelCur.id, i));

  if (!buttons) return;
  var bn = buttons.length, bw = Math.floor((w - 40 - (bn - 1) * 10) / bn), by = y + h - 68;
  if (bn === 1) bw = 300;
  var bx0 = x + (w - bw * bn - 10 * (bn - 1)) / 2;
  for (i = 0; i < bn; i++) {
    var px = bx0 + i * (bw + 10), on = i === sel, bs = 3;
    uiNip(c, px, by, bw, 52, 2, UI_C.ink);
    uiNip(c, px + 2, by + 2, bw - 4, 48, 2, on ? (((Tally.t >> 4) & 1) ? UI_C.rust : UI_C.leather) : UI_C.brown);
    if (on) uiRect(c, px + 6, by + 2, bw - 12, 2, UI_C.gold);
    while (bs > 1 && uiTextW(buttons[i][1], bs) > bw - 20) bs--;
    uiText(c, buttons[i][1], px + bw / 2, by + 37, bs, on ? UI_C.paper : UI_C.tan, 'center');
    uiHot(i, px, by - 4, bw, 60);
  }
}
// The slip: cream paper with an airmail edge, a line of holes down to the stub where the postmark goes, and a few specks of the road.
function tallySlip(c, x, y, w, h) {
  uiPanel(c, x, y, w, h, 'paper');
  scrAirmail(c, x + 4, y + 4, w - 8, 8); scrAirmail(c, x + 4, y + h - 10, w - 8, 6);
  uiRect(c, x + 4, y + 12, w - 8, 2, '#d8c69c'); uiRect(c, x + 4, y + h - 12, w - 8, 2, '#d8c69c');
  uiRect(c, x + w - 204, y + 14, 200, h - 26, '#e2d2ae');
  for (var i = 18; i < h - 18; i += 10) { uiRect(c, x + w - 206, y + i, 4, 4, '#a98f62'); uiRect(c, x + w - 206, y + i, 4, 1, '#7c6440'); }
  for (i = 0; i < 46; i++) uiRect(c, x + 10 + (i * 173) % (w - 24), y + 18 + (i * 89) % (h - 40), i % 5 ? 2 : 4, 2, i & 1 ? '#dfcfa9' : '#f2e8d0');
}
// One of the level's letters: the envelope itself, or the dotted place where it would lie.
function tallyLetter(c, x, y, got) {
  if (got) { c.globalAlpha = 0.3; uiRect(c, x + 2, y + 4, 36, 26, '#4a2a14'); c.globalAlpha = 1; uiEnvelope(c, x, y, 3); return; }
  for (var i = 0; i < 36; i += 6) { uiRect(c, x - 2 + i, y - 2, 4, 2, '#a98f62'); uiRect(c, x - 2 + i, y + 24, 4, 2, '#a98f62'); }
  for (i = 0; i < 28; i += 6) { uiRect(c, x - 2, y - 2 + i, 2, 4, '#a98f62'); uiRect(c, x + 32, y - 2 + i, 2, 4, '#a98f62'); }
}
// A round postmark with the rank in it. `up` lifts it off the paper: for the last
// few steps before it lands it is bigger than it will be.
var TALLY_INK = Object.create(null);
function tallyStamp(c, g, x, y, up) {
  var r = 60 + up * 8, col = g === 'S' ? '#c98a1e' : g === 'E' ? '#8a7a6a' : UI_C.red, q = 4;
  c.fillStyle = col;
  for (var yy = -r; yy < r; yy += q) {
    var o = Math.sqrt(Math.max(0, r * r - yy * yy)), a = r - 8, n = Math.abs(yy) < a ? Math.sqrt(a * a - yy * yy) : 0;
    o = Math.round(o / q) * q; n = Math.round(n / q) * q;
    if (n) { c.fillRect(x - o, y + yy, o - n, q); c.fillRect(x + n, y + yy, o - n, q); } else c.fillRect(x - o, y + yy, 2 * o, q);
  }
  for (var i = 0; i < 4; i++) { c.fillRect(x - r - 24, y - 26 + i * 16, 22, 4); c.fillRect(x + r + 2, y - 26 + i * 16, 22, 4); }
  // The letter is the title's own face: in the small one a D is an O.
  var key = g + col, m = TALLY_INK[key] || (TALLY_INK[key] = lfTint(lfMask(LF_DISPLAY, g, 1).canvas, col, 0, 0)), s = 5 + (up >> 1);
  c.drawImage(m, Math.round(x - m.width * s / 2), Math.round(y - m.height * s / 2) + (g === 'S' ? 0 : 1), m.width * s, m.height * s);
}
