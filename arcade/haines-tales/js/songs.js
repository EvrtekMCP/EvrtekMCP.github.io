'use strict';
// ---------------------------------------------------------------------------
// The score of the full game: the map, the menu, a theme for each world from
// the second on, the bosses, the story cards, the results, the ending, and the
// short jingles. The first level's track, the title and the Postmaster are in
// audio.js and are not touched from here.
//
//   musicPlay(musicFor(world))         the level theme of world 1 to 10
//   musicPlay(bossMusicFor(world))     and its boss
//   musicPlay('level'), musicPlay('boss')   the same two, for the level that is loaded
//   musicPlay('map' | 'menu' | 'story' | 'results' | 'ending')
//   musicSting('powerup' | 'checkpoint' | 'letter' | 'rank' | 'rankTop' | 'worldClear' | 'runOver')
//
// A song is written the way a lead sheet is: chords, a melody in note names,
// and patterns for the band to play over the chords. songBuild() works it out
// into one flat list of notes per sixteenth, so playing it allocates nothing.
// tools/songcheck.js reads the same data and complains about a bar that does
// not add up, a note that fights its chord, a song that is too loud, too short
// or silent; nobody writing these can hear them.
//
// HOW TO READ ONE
//   ch    a chord for each bar; 'C,G' is half a bar each
//   v     the tunes: [instrument, level, notes, options]
//         notes: 'e5/6 g5 -/2' is E5 for six steps, G5 for six, rest for two.
//         a ^ on the end scoops up into the note, a ! leans on it.
//         options: up (semitones), pan (-1 0 1), harm (play a harmony under it)
//   bass  [instrument, level, patterns]  digits are notes of the chord, 8 the
//         octave, l the fifth below, a and d a step under and over the NEXT
//         chord; . holds, - stops
//   comp  [instrument, level, patterns, pan]  x strikes the chord, . holds
//   arp   [instrument, level, patterns, pan]  digits count up the chord
//   pad   [instrument, level]            the chord, held
//   dr    drums, one line each: x full, o softer, , softest
//   fill  what the drums do instead in the section's last bar
//
// THE HOOK. The first level's tune climbs three notes and comes home (A C D E
// D C). It is the letter with no address: in the major it is the map, the
// results and the ending; slow, it is the story; as a ghost it haunts the Dead
// Letter Office; and in the last world it is played upside down and backwards,
// because that world sends everything back.
// ---------------------------------------------------------------------------

var SONG_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
var SONG_CH = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m6: [0, 3, 7, 9],
                '6': [0, 4, 7, 9], dim: [0, 3, 6], sus: [0, 5, 7], add: [0, 4, 7, 14], '5': [0, 7, 12] };
var SONG_SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11] };

function songPc(s) { return SONG_PC[s.charAt(0).toLowerCase()] + (s.charAt(1) === '#' ? 1 : s.charAt(1) === 'b' ? -1 : 0); }
function songHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// 'Am7' -> its root and tones. A slash names another bass note.
function songChord(name, tr) {
  var m = /^([A-G][#b]?)(m7|m6|M7|dim|sus|add|m|5|6|7)?(?:\/([A-G][#b]?))?$/.exec(name);
  if (!m || !SONG_CH[m[2] || '']) throw new Error('song: no chord ' + name);
  var root = (songPc(m[1]) + tr + 24) % 12;
  return { name: name, root: root, low: m[3] ? (songPc(m[3]) + tr + 24) % 12 : root, iv: SONG_CH[m[2] || ''] };
}

// The chord's tones, low to high, in the octave that starts at lo.
function songVoice(ch, lo, three) {
  var out = [];
  for (var i = 0; i < ch.iv.length; i++) {
    if (three && ch.iv.length === 4 && i === 2) continue;          // four notes on three strings: the fifth goes
    out.push(lo + ((ch.root + ch.iv[i] - lo) % 12 + 12) % 12);
  }
  return out.sort(function (a, b) { return a - b; });
}

function songVel(c) { return c === 'x' ? 1 : c === 'o' ? 0.62 : c === ',' ? 0.34 : 0; }

// d: the song as written. log(kind, ...) hears about every note and every
// mistake; only the checker passes one.
function songBuild(d, log) {
  var bar = d.bar || 16, tr = d.tr || 0, gain = d.gain || 1;
  var S = { bpm: d.bpm, div: 4, bar: bar, bars: 0, loop: d.loop || 0, echo: d.echo || 3, wet: d.wet || 0.32,
            swing: d.swing || 0, tonic: (songPc(d.key) + tr + 24) % 12, ev: [], loopStep: 0, endStep: 0, ends: {} };      // ends: the step at which a section is over
  if (d.div) S.div = d.div;
  var form = d.form.split(' '), chords = [], at = 0, i, j;
  // The chords first, end to end, because a bass line looks ahead to the next.
  for (i = 0; i < form.length; i++) {
    if (form[i] === ':') { S.loop = chords.length / bar; continue; }
    var sec = d.sec[form[i]];
    if (!sec) throw new Error('song: no section ' + form[i]);
    var cs = sec.ch.trim().split(/\s+/);
    for (j = 0; j < cs.length; j++) {
      var part = cs[j].split(','), n = bar / part.length;
      for (var q = 0; q < bar; q++) chords.push(songChord(part[(q / n) | 0], tr));
    }
    S.ends[form[i]] = chords.length;
  }
  S.bars = chords.length / bar; S.loopStep = S.loop * bar; S.endStep = chords.length;
  for (i = 0; i < S.endStep; i++) S.ev.push(null);

  function put(step, inst, m, len, vel, pan, bend, what) {
    if (step >= S.endStep) { if (log) log('late', what, step); return; }
    (S.ev[step] || (S.ev[step] = [])).push(inst, m > 0 ? songHz(m) : 0, len, vel * gain, pan || 0, +bend || 0);
    if (log) log('note', what, step, inst, m, len, vel * gain);
  }
  function acc(step) { var b = step % bar; return b === 0 ? 1 : b % S.div === 0 ? 0.95 : 0.87; }
  // How long a pattern's note lasts: until the next mark that is not a dot.
  function hold(p, k) { var n = 1; while (k + n < p.length && p.charAt(k + n) === '.') n++; return n; }
  function pats(p) { p = typeof p === 'string' ? [p] : p; return p.map(function (x) { return x.replace(/\s+/g, ''); }); }
  function beats(x, what) { if (log && x.length !== bar) log('bad', what + ': a pattern of ' + x.length + ' steps in a bar of ' + bar + ': ' + x); return x; }
  var sc = SONG_SCALE[d.scale || 'major'];
  function near(root, dir) {                                       // the scale step under or over a root
    for (var k = 1; k < 4; k++) if (sc.indexOf(((root + dir * k - S.tonic) % 12 + 12) % 12) >= 0) return dir * k;
    return dir;
  }

  for (i = 0; i < form.length; i++) {
    if (form[i] === ':') continue;
    var s = d.sec[form[i]], nb = s.ch.trim().split(/\s+/).length, len = nb * bar, tag = form[i];
    (s.v || []).forEach(function (v) {
      var o = v[3] || {}, st = 0, ln = 4, bars = v[2].split('|');
      bars.forEach(function (txt, bi) {
        var b0 = st;
        txt.trim().split(/\s+/).forEach(function (tk) {
          if (!tk) return;
          var m = /^(-|[a-g][#b]?\d)(?:\/(\d+))?([\^!]*)$/.exec(tk);
          if (!m) throw new Error('song: cannot read ' + tk);
          if (m[2]) ln = +m[2];
          if (m[1] !== '-') {
            var p = songPc(m[1]) + 12 * (+m[1].charAt(m[1].length - 1) + 1) + tr + (o.up || 0), step = at + st;
            if (o.harm) {
              var c = chords[Math.min(step, S.endStep - 1)], h = p - 3;
              while (c.iv.indexOf(((h - c.root) % 12 + 12) % 12) < 0) h--;
              p = h;
            }
            put(step, v[0], p, ln, v[1] * acc(st) * (m[3].indexOf('!') >= 0 ? 1.2 : 1), o.pan === undefined ? 1 : o.pan, m[3].indexOf('^') >= 0, o.harm ? 'harmony' : (o.as || 'tune'));
          }
          st += ln;
        });
        if (log && (st - b0) !== bar) log('bad', tag + ' ' + v[0] + ' bar ' + (bi + 1) + ' has ' + (st - b0) + ' steps: ' + txt.trim());
      });
      if (log && st !== len) log('bad', tag + ' ' + v[0] + ' is ' + st + ' steps in a section of ' + len);
    });
    var pb = s.bass && pats(s.bass[2]), pc = s.comp && pats(s.comp[2]), pa = s.arp && pats(s.arp[2]);
    for (var b = 0; b < nb; b++) {
      var bs = at + b * bar, p, k, c, ch, m2, vv;
      if (pb) {
        p = beats(pb[b % pb.length], tag + ' bass');
        for (k = 0; k < bar; k++) {
          c = p.charAt(k); if (c === '.' || c === '-') continue;
          ch = chords[bs + k];
          var nx = chords[(bs + bar) < S.endStep ? bs + bar : S.loopStep];
          m2 = 31 + ((ch.low - 31) % 12 + 12) % 12;
          var nr = 31 + ((nx.low - 31) % 12 + 12) % 12;
          if (nr - m2 > 6) nr -= 12; else if (m2 - nr > 6) nr += 12;
          m2 = c === '1' ? m2 : c === '8' ? m2 + 12 : c === '5' ? m2 + ch.iv[2] : c === '3' ? m2 + ch.iv[1] : c === '6' ? m2 + 9
             : c === '7' ? m2 + (ch.iv[3] || 10) : c === 'l' ? m2 - 5 : c === 'a' ? nr + near(nx.low, -1) : c === 'd' ? nr + near(nx.low, 1) : -1;
          if (m2 < 0) throw new Error('song: bass ' + c);
          if (m2 < 28) m2 += 12;
          put(bs + k, s.bass[0], m2, hold(p, k) * 0.92, s.bass[1] * acc(k), 0, 0, 'bass');
        }
      }
      if (pc) {
        p = beats(pc[b % pc.length], tag + ' comp');
        for (k = 0; k < bar; k++) {
          vv = songVel(p.charAt(k)); if (!vv) continue;
          songVoice(chords[bs + k], 55, true).forEach(function (n2) { put(bs + k, s.comp[0], n2, hold(p, k) * 0.9, s.comp[1] * vv, s.comp[3], 2, 'comp'); });
        }
      }
      if (pa) {
        p = beats(pa[b % pa.length], tag + ' arp');
        for (k = 0; k < bar; k++) {
          c = p.charAt(k); if (!(c >= '1' && c <= '9')) continue;
          var vs = songVoice(chords[bs + k], s.arp[4] || 57, false), ix = +c - 1;
          put(bs + k, s.arp[0], vs[ix % vs.length] + 12 * ((ix / vs.length) | 0), hold(p, k) * 0.9, s.arp[1] * acc(k), s.arp[3] === undefined ? -1 : s.arp[3], 0, 'arp');
        }
      }
      if (s.pad) {
        for (k = 0; k < bar; k++) {
          if (k && chords[bs + k].name === chords[bs + k - 1].name) continue;
          var e = k + 1; while (e < bar && chords[bs + e].name === chords[bs + k].name) e++;
          songVoice(chords[bs + k], s.pad[2] || 55, true).forEach(function (n2) { put(bs + k, s.pad[0], n2, e - k, s.pad[1], 0, 2, 'pad'); });
          k = e - 1;
        }
      }
      var dr = (s.fill && b === nb - 1) ? s.fill : s.dr;
      for (var id in dr) {
        if (!dr.hasOwnProperty(id)) continue;
        p = pats(dr[id]); p = beats(p[b % p.length], tag + ' ' + id);
        for (k = 0; k < bar; k++) if ((vv = songVel(p.charAt(k)))) put(bs + k, id, 0, 1, vv, id === 'hat' || id === 'shake' || id === 'tick' ? 1 : id === 'tamb' || id === 'clank' ? -1 : 0, 0, 'drum');
      }
    }
    if (s.hit) { put(at, 'boom', 0, 1, s.hit, 0, 0, 'drum'); put(at, 'crash', 0, 1, s.hit, 0, 0, 'drum'); }
    if (s.crash) put(at, 'crash', 0, 1, s.crash, 0, 0, 'drum');
    at += len;
  }
  return S;
}

// Sections that differ only in who plays: a copy of a with b laid over it.
function songWith(a, b) {
  var o = {}, k;
  for (k in a) if (a.hasOwnProperty(k)) o[k] = a[k];
  for (k in b) if (b.hasOwnProperty(k)) o[k] = b[k];
  return o;
}

var SONGS = {};

// --- The map: walking the route. The hook in the major, on a tin whistle. ----
SONGS.map = (function () {
  var A = 'd5/3 f#5 g5/2 a5/4 g5/2 f#5 | e5/3 g5 a5/2 b5/6 -/2 | a5/3 g5 e5/2 c#5/4 e5 | f#5/3 e5 d5/2 a4/6 -/2 |' +
          'd5/3 f#5 g5/2 a5/4 b5 | d6/6! b5/2 a5/4 g5 | e5/3 f#5 g5/2 a5 g5 f#5 e5 | d5/10 -/6';
  var B = 'b5/6 g5/2 d5/4 g5 | a5/6 f#5/2 d5/8 | g5/4 f#5/2 e5 b4/4 e5 | c#5/4 d5/2 e5 a5/8 |' +
          'b5/6 g5/2 b5/4 d6 | c#6/4 b5 f#5/8 | e5/2 g#5 b5/4 a5/2 g#5 e5/4 | a5/8 -/2 a4 c#5 e5';
  var a = { ch: 'D G A7 D Bm G A7 D', v: [['whistle', 0.17, A]],
    bass: ['upright', 0.36, ['1...5...1...5.a.', '1...5...8...5...']],
    comp: ['pluck', 0.034, '-...x.-.-...x.o.', -1], pad: ['strings', 0.012],
    dr: { soft: 'x.......x.......', wood: '....o...,...o.,.', shake: 'o.,.o.,.o.,.o.,o' },
    fill: { soft: 'x.......x.......', wood: '....o...o.o.x.x.', shake: 'o.,.o.,.o.,.o.,o' } };
  return { key: 'D', bpm: 116, swing: 0.14, echo: 3, loop: 0,
    sec: {
      I: { ch: 'D A7', bass: a.bass, comp: a.comp, dr: { soft: 'x.......x.......', wood: '....o...,...o.,.' }, v: [['celesta', 0.10, '-/16 | -/8 a4/2 c#5 e5 g5', { pan: -1 }]] },
      A: a,
      B: { ch: 'G D Em A G Bm E7 A7', v: [['reed', 0.11, B], ['whistle', 0.10, B, { harm: 1, pan: -1 }]],
           bass: ['upright', 0.36, ['1...3...5...a...', '1...5...8.5.a...']], arp: ['celesta', 0.040, '1.2.3.4.3.2.3.2.'], pad: ['strings', 0.016],
           dr: { soft: 'x.......x.o.....', brush: '....x.......x...', shake: 'o.,.o.,.o.,.o.,o' },
           fill: { soft: 'x.......x.o.....', brush: '....x...o.o.xoxo', shake: 'o.,.o.,.o.,.o.,o' } },
      C: songWith(a, { v: [['whistle', 0.17, A], ['reed', 0.060, A, { harm: 1, pan: -1 }]], arp: ['celesta', 0.034, '1.2.3.4.3.2.3.2.'],
           dr: { soft: 'x.......x.o.....', brush: '....x.......x...', wood: '......,...o...,.', shake: 'o.,.o.,.o.,.o.,o' } })
    },
    form: 'I : A B C' };
})();

// --- The menu: the sorting room before anyone is in. -------------------------
SONGS.menu = {
  key: 'C', bpm: 92, echo: 3, wet: 0.42,
  sec: {
    A: { ch: 'CM7 Am7 F G CM7 Am7 F G', hit: 0,
      v: [['celesta', 0.17, 'e5/4 d5/2 e5 g5/8 | a5/4 g5/2 e5 c5/8 | d5/2 e5 f5/4 a5 g5 | d5/12 -/4 |' +
                            'e5/4 d5/2 e5 g5/8 | c6/6 b5/2 a5/4 e5 | g5/2 f5 e5 f5 a5/4 c5 | d5/6 e5/2 b4/8']],
      bass: ['round', 0.24, ['1.......5.......', '1.......5...a...']], arp: ['pluck', 0.034, '1.2.3.4.3.2.3.4.'], pad: ['strings', 0.018],
      dr: { soft: 'x.........o.....', shake: ',...,...,...,.,.' } },
    B: { ch: 'Dm7 G7 Em7 Am7 F Fm6 CM7 G7',
      v: [['whistle', 0.16, 'f5/6 e5/2 d5/4 a5 | g5/6 f5/2 d5/8 | e5/6 d5/2 b4/4 g5 | a5/12 -/4 |' +
                            'c6/6 a5/2 f5/4 a5 | g#5/6 g5/2 f5/4 c5 | e5/8 g5/4 e5 | d5/8 -/2 g4 b4 d5'],
          ['celesta', 0.055, '-/8 d6/4 a5 | -/8 b5/4 g5 | -/8 g5/4 b5 | -/8 e6/4 c6 | -/8 a5/4 c6 | -/8 c6/4 g#5 | -/8 g5/4 b5 | -/8 b5/4 f5', { pan: -1, as: 'answer' }]],
      bass: ['round', 0.24, ['1.......5.......', '1.......5...a...']], pad: ['strings', 0.024],
      dr: { soft: 'x.........o.....', brush: '........o.......', shake: ',...,...,...,.,.' } }
  },
  form: 'A B' };

// --- World 2, High Street: a market morning. ---------------------------------
SONGS.w02 = (function () {
  var A1 = 'd5/2 g5 -/1 g5 b5/2 a5 g5 e5 d5 | c5/2 e5 -/1 e5 g5/2 e5/4 c5 | d5/2 f#5 -/1 f#5 a5/2 c6 b5 a5 f#5 | g5/4 d5/2 b4 d5/4 -/4 |' +
           'd5/2 g5 -/1 g5 b5/2 d6 b5 g5 b5 | c6/3 b5/1 a5/2 g5 e5/4 g5 | a5/2 c6 b5 a5 f#5 d5 e5 f#5 | g5/6 -/2 g5/2 d5 g5/4';
  var a = { ch: 'G C D7 G G C Am,D7 G', v: [['reed', 0.125, A1]],
    bass: ['tuba', 0.20, ['1...5...1...5...', '1...5...1.3.a...']], comp: ['pluck', 0.050, '-.x.-.x.-.x.-.x.', -1],
    dr: { kick: 'o.......o.......', brush: '....x.......x...', hat: 'o.x.o.x.o.x.o.xo', wood: '..........o..o..' },
    fill: { kick: 'o.......o.......', snare: '....o.....oo.ox.', hat: 'o.x.o.x.o.x.o.x.' }, crash: 0.7 };
  var b = { ch: 'Em B7 Em G C G A7 D7',
    v: [['fiddle', 0.105, 'e5/4 g5/2 b5 b5/6 a5/2 | f#5/4 a5/2 d#5 b4/8 | e5/4 g5/2 b5 e6/6! d6/2 | b5/4 a5/2 g5 d5/8 |' +
                          'e5/2 g5 c6/4 b5/2 a5 g5/4 | d5/2 g5 b5/4 a5/2 g5 d5/4 | c#5/2 e5 a5 g5 e5 c#5 a4 c#5 | d5/4 a5/2 f#5 d5 e5 f#5 a5']],
    bass: ['tuba', 0.20, ['1...5...8...5.a.', '1...3...5...a...']], arp: ['pluck', 0.050, '1.3.2.3.4.3.2.3.'], pad: ['strings', 0.013],
    dr: { kick: 'o.....o.o.......', brush: '....x.......x...', hat: 'o.o.x.o.o.o.x.oo', tamb: '....o.......o...' },
    fill: { kick: 'o.......o...o...', snare: '....o...o.oooxxx', hat: 'o.o.x...........' } };
  // Two stallholders: one calls, the other answers from across the road.
  var c = { ch: 'C G Am D7 C Cm G D7',
    v: [['xylo', 0.22, 'c6/2 g5 e5 g5 -/8 | b5/2 g5 d5 g5 -/8 | a5/2 e5 c5 e5 -/8 | a5/2 f#5 d5 f#5 -/8 |' +
                       'c6/2 g5 e5 g5 -/8 | c6/2 g5 d#5 g5 -/8 | d6/2 b5 g5 b5 -/8 | c6/2 a5 f#5 d5 -/8', { pan: -1 }],
        ['reed', 0.115, '-/8 e5/2 c5 g4 c5 | -/8 d5/2 b4 g4 b4 | -/8 c5/2 a4 e5 c5 | -/8 d5/2 e5 f#5 a5 |' +
                       '-/8 e5/2 g5 c6 g5 | -/8 d#5/2 g5 c6 g5 | -/8 g5/2 a5 b5 d6 | -/8 a4/2 c5 d5 f#5', { as: 'answer' }]],
    bass: ['tuba', 0.20, ['1...5...1...a...']], comp: ['pluck', 0.040, '-...x...-...x...', -1],
    dr: { kick: 'o.......o.......', clap: '....o.......o...', wood: 'o.oo..........o.', shake: 'o.,.o.,.o.,.o.,.' },
    fill: { kick: 'o.......o...x...', snare: '........o.oo.oxx', wood: 'o.oo............' } };
  return { key: 'G', bpm: 138, swing: 0.20, echo: 3,
    sec: { I: { ch: 'G D7', bass: a.bass, comp: a.comp, dr: { wood: 'x..x..x...x.x...', hat: 'o.x.o.x.o.x.o.xo' }, fill: a.fill },
      A: a, B: b, C: c,
      A2: songWith(a, { v: [['reed', 0.125, A1], ['fiddle', 0.055, A1, { harm: 1, pan: -1 }]],
        dr: { kick: 'o.....o.o.......', brush: '....x.......x..o', hat: 'o.x.o.x.o.x.o.xo', tamb: '....o.......o...' } }) },
    form: 'I : A A2 B C A2' };
})();

// --- World 3, the Night Mail Train. ------------------------------------------
SONGS.w03 = (function () {
  var chug = { kick: 'x.......x.......', chug: 'x,ox,ox,x,ox,oxo', brush: '....x.......x...', hat: '..o...o...o...o.' };
  var a = { ch: 'Em7 Em7 G D Em7 C Am7 B7',
    v: [['harp', 0.105, 'e5/6^ g5/2 b5/8 | a5/2 g5 e5/4 -/4 d5/2 e5 | g5/6^ a5/2 b5/4 d6 | a5/10 -/2 b5/2 a5 |' +
                        'g5/4^ e5 b4 e5 | g5/6 e5/2 c5/4 e5 | a5/4 g5/2 a5 c6/4 a5 | b5/12^ -/4']],
    bass: ['saw', 0.17, ['1.1.5.1.6.5.3.5.', '1.1.5.6.8.6.5.a.']], pad: ['strings', 0.018], dr: chug,
    fill: { kick: 'x.......x.......', chug: 'x,ox,ox,x,ox,oxo', snare: '....o.....o.o.xx' }, crash: 0.6 };
  var a2 = songWith(a, { ch: 'Em7 Em7 G D C G Am7,B7 Em7',
    v: [['harp', 0.105, 'e5/6^ g5/2 b5/8 | a5/2 g5 e5/4 -/4 d5/2 e5 | g5/6^ a5/2 b5/4 d6 | a5/10 -/2 b5/2 d6 |' +
                        'c6/4^ b5/2 g5 e5/8 | b5/4 a5/2 g5 d5/8 | a5/2 g5 e5 c5 b4 d#5 f#5 a5 | g5/2 e5/10 -/4'],
        ['strings', 0.026, 'b4/16 | d5/16 | d5/16 | f#5/16 | e5/16 | d5/16 | c5/8 d#5 | e5/16', { pan: -1, as: 'under' }]],
    arp: ['pulse', 0.022, '-.1.-.2.-.3.-.2.'], pad: null, crash: 0 });
  var b = { ch: 'C D G Em C D B7 B7',
    v: [['strings', 0.062, 'g5/8 e5/4 g5 | a5/8 f#5/4 a5 | b5/6 a5/2 g5/4 d5 | e5/10 -/2 g5/2 a5 | c6/8 b5/4 a5 | d6/8 a5/4 f#5 | d#5/4 f#5 a5 b5 | b5/2 c#6 a5 f#5 d#5/4 b4'],
        ['bell', 0.055, 'e6/4 -/12 | f#6/4 -/12 | g6/4 -/12 | b5/4 -/12 | e6/4 -/12 | f#6/4 -/12 | b5/4 -/12 | b5/4 -/12', { pan: -1, as: 'signal' }]],
    bass: ['saw', 0.17, ['1...8...1.8.5.a.', '1...8...5.8.5.a.']], arp: ['pluck', 0.036, '1.2.3.4.5.4.3.2.'],
    dr: { kick: 'x...o...x...o...', chug: 'o,oo,oo,o,oo,oo,', brush: '....x.......x...', ohat: '..o...o...o...o.' },
    fill: { kick: 'x...o...x...o...', snare: '..o..oo.o.oooxxx' } };
  // Over the points: the band drops out and the horn answers itself down the line.
  var h = { ch: 'Em7 Em7 Am7 B7',
    v: [['brass', 0.040, 'b4/3 -/1 b4/8 -/4 | -/16 | c5/3 -/1 c5/8 -/4 | b4/3 -/1 b4/4 -/8', { pan: -1, as: 'horn' }],
        ['brass', 0.040, 'g5/3 -/1 g5/8 -/4 | -/16 | g5/3 -/1 g5/8 -/4 | f#5/3 -/1 f#5/4 -/8', { pan: -1, as: 'horn' }],
        ['harp', 0.085, '-/16 | -/4 e5/2^ g5 a5/4 b5 | -/16 | -/8 b5/2^ a5 f#5 d#5']],
    bass: ['saw', 0.19, ['1.3.5.6.8.6.5.3.', '1.3.5.6.8.6.5.a.']],
    dr: { kick: 'x.......x.......', chug: 'x,ox,ox,x,ox,oxo', wood: '......o.......o.' },
    fill: { kick: 'x.......x.......', chug: 'x,ox,ox,x,ox,oxo', snare: '........o.o.ooxx' } };
  return { key: 'E', scale: 'dorian', bpm: 144, echo: 3, wet: 0.36,
    sec: { I: songWith(h, { v: h.v.slice(0, 2) }), A: a, A2: a2, B: b, H: h },
    form: 'I : A A2 B H A2' };
})();

// --- World 4, the Sorting Works: seven to the bar, 4 and 4 and 6. -------------
SONGS.w04 = (function () {
  var A = 'd5/4 f5 a5/2 g5 f5 | e5/4 d5 a4/6 | d5/4 f5 a#5/2 a5 f5 | e5/4 c#5 a4/6 |' +
          'd5/4 f5 a5/2 g5 f5 | a5/4 c6 a5/2 g5 f5 | a#5/4 a5/2 g5 d5 e5 f5 | e5/4 a5 c#5/6';
  var gears = { kick: 'x...o...x.....', tick: 'o.,.o.,.o.,.,.', clank: '....x.....o...', wood: 'o.....o.....o.' };
  var a = { ch: 'Dm Dm Bb A7 Dm F Gm A7', v: [['pulse', 0.115, A]],
    bass: ['round', 0.30, ['1...5...8.5.a.', '1...8...5.3.a.']], arp: ['xylo', 0.070, '1.3.2.3.4.3.2.'],
    dr: gears, fill: { kick: 'x...o...x.x.x.', tick: 'o.,.o.,.o.o.o.', snare: '....o...ooxoxo' } };
  var b = { ch: 'Gm C F Bb Gm Dm A7 A7',
    v: [['lead', 0.090, 'a#5/2 a5 g5/4 d5/2 g5 a#5 | g5/2 f5 e5/4 c5/2 e5 g5 | a5/2 g5 f5/4 c5/2 f5 a5 | f5/2 e5 d5/4 a#4/2 d5 f5 |' +
                        'g5/2 a5 a#5/4 d6/2 c6 a#5 | a5/4 f5 d5/6 | c#5/2 e5 g5/4 a#5/2 a5 g5 | a5/8 -/6']],
    bass: ['round', 0.30, ['1.1.8...5.8.a.', '1.1.8...5.3.a.']], comp: ['pizz', 0.060, '-...x...-.x.-.', -1], pad: ['strings', 0.018],
    dr: { kick: 'x.....o.x.....', snare: '....x.....x...', tick: 'o.o.o.o.o.o.o.', clank: 'o.............' },
    fill: { kick: 'x...o...x.x.x.', snare: 'o.o.x.o.xoxoxo' }, crash: 0.6 };
  // The machine alone, then the tune in long notes over it, answered below.
  var m = { ch: 'Dm Dm Dm A7', arp: ['xylo', 0.095, ['1.3.2.3.4.3.2.', '4.3.2.3.1.3.2.']], bass: ['saw', 0.17, ['1.1.--8.1.--5.', '1.1.--8.1.a.a.']],
    dr: { kick: 'x...o...x...o.', tick: 'oooooooooooooo', clank: 'x...o.....x...', wood: '..o.....o...o.' } };
  var n = { ch: 'Dm C Bb A7', v: [['bell', 0.13, 'd6/4 a5 f5/6 | c6/4 g5 e5/6 | a#5/4 f5 d5/6 | a5/2 g5 e5 c#5 a4/6', { pan: -1 }],
                                 ['reed', 0.070, '-/8 a4/2 d5 f5 | -/8 g4/2 c5 e5 | -/8 f4/2 a#4 d5 | -/8 e5/2 g5 a5', { as: 'answer' }]],
    bass: ['round', 0.30, ['1.......5...a.']], arp: ['pizz', 0.050, '1.2.3.2.1.2.3.'], pad: ['strings', 0.020],
    dr: { kick: 'x.......o.....', tick: 'o.,.o.,.o.,.,.', clank: '..........o...' },
    fill: { kick: 'x...o...x.x.x.', tick: 'o.,.o.,.o.o.o.', snare: '....o...ooxoxo' } };
  return { key: 'D', scale: 'minor', bpm: 126, bar: 14, echo: 2,
    sec: { I: { ch: 'Dm A7', arp: m.arp, dr: { tick: 'o.,.o.,.o.,.,.', wood: 'o.....o.....o.' } }, A: a, B: b, M: m, N: n,
      A2: songWith(a, { v: [['pulse', 0.105, A], ['reed', 0.050, A, { harm: 1, pan: -1 }]],
        dr: { kick: 'x...o...x.....', snare: '....o.....o...', tick: 'o.o.o.o.o.o.o.', clank: '....x.....o...' } }) },
    form: 'I : A A2 B M N A2' };
})();

// --- World 5, the Harbour: a shanty with the tide under it (two 6/8 to a bar).
SONGS.w05 = (function () {
  var A = 'd5/2 d5/1 d5/2 e5/1 f5/2 e5/1 d5/3 | c5/2 d5/1 e5/2 c5/1 g4/3 c5 | d5/2 d5/1 d5/2 e5/1 f5/2 g5/1 a5/3 | g5/2 e5/1 c5/2 e5/1 d5/6 |' +
          'a5/3 c6/2 a5/1 g5/2 f5/1 a5/3 | g5/2 a5/1 g5/2 e5/1 c5/3 e5 | f5/2 e5/1 d5/2 f5/1 e5/2 d5/1 c5/2 a4/1 | d5/6 d5/3 -/3';
  var B = 'c6/3! a5/2 c6/1 f5/3 a5 | g5/3 e5/2 g5/1 c5/6 | f5/2 g5/1 a5/2 f5/1 d6/3 a5 | c6/2 b5/1 a5/2 g5/1 e5/6 |' +
          'c6/3! a5/2 c6/1 f5/3 a5 | g5/2 a5/1 g5/2 e5/1 c5/3 d5/2 e5/1 | f5/2 e5/1 d5/2 f5/1 e5/2 d5/1 c5/2 a4/1 | d5/9 -/3';
  var deck = { kick: 'x.....o.....', clap: '...x.....x..', shake: 'o.,o.,o.,o.,' };
  var a = { ch: 'Dm C Dm C,Dm F C Dm,Am Dm', v: [['reed', 0.125, A]], bass: ['tuba', 0.20, ['1..5..1..5..', '1..5..8..a..']],
    comp: ['pluck', 0.040, '-..x..-..x..', -1], dr: deck, fill: { kick: 'x..o..x..x..', clap: '...x........', snare: '......o.ox.x' } };
  var b = { ch: 'F C Dm Am F C Dm,Am Dm', v: [['reed', 0.115, B], ['fiddle', 0.060, B, { harm: 1, pan: -1 }]],
    bass: ['tuba', 0.21, ['1..5..8..5..', '1..3..5..a..']], comp: ['harp', 0.022, '-..x.o-..x.o', -1], pad: ['strings', 0.014],
    dr: { kick: 'x..o..x..o..', snare: '...x.....x..', tamb: '...o.....o..', shake: 'o.,o.,o.,o.,' },
    fill: { kick: 'x..o..x..x..', snare: '...x.oo.oxxx' }, crash: 0.8 };
  // Out past the wall: the swell, a bell buoy, a whistle.
  var c = { ch: 'Dm Bb C Dm Gm Dm Am A7',
    v: [['whistle', 0.16, 'a5/6 f5/3 d5 | f5/6 d5/3 a#4 | e5/3 g5 c6 g5 | a5/9 -/3 | a#5/6 a5/3 g5 | a5/6 f5/3 d5 | e5/3 c5 a4 e5 | c#5/6 e5/3 a5'],
        ['bell', 0.075, 'd6/6 -/6 | -/12 | -/6 g5/6 | -/12 | d6/6 -/6 | -/12 | -/6 e6/6 | -/12', { pan: -1, as: 'buoy' }]],
    bass: ['round', 0.28, ['1........5..', '1.....5..a..']], arp: ['pluck', 0.034, '1..2..3..2..'], pad: ['strings', 0.026],
    dr: { soft: 'x.....o.....', gust: 'o...........', shake: ',..,..,..,..' },
    fill: { soft: 'x.....o.....', snare: '......o.oo.x' } };
  return { key: 'D', scale: 'dorian', bpm: 126, div: 3, bar: 12, echo: 3,
    sec: { I: { ch: 'Dm C', bass: a.bass, comp: a.comp, dr: deck }, A: a, B: b, C: c,
      A2: songWith(a, { v: [['fiddle', 0.105, A], ['reed', 0.055, A, { harm: 1, pan: -1 }]], dr: { kick: 'x..o..x..o..', clap: '...x.....x..', shake: 'o.,o.,o.,o.,' } }) },
    form: 'I : A B A2 C B' };
})();

// --- World 6, Snow Pass: downhill, and it does not brake. ---------------------
SONGS.w06 = (function () {
  var A = 'b5/6 g#5/2 e5/4 g#5 | f#5/6 d#5/2 b4/4 f#5 | g#5/6 e5/2 c#5/4 e5 | c#5/4 e5 a5/8 |' +
          'b5/6 g#5/2 e5/4 b5 | d#6/6! b5/2 f#5/4 b5 | c#6/4 b5/2 a5 b5 a5 f#5/4 | e5/12 -/4';
  var B = 'e5/2 a5 c#6/4 b5/2 a5 e5/4 | e5/2 g#5 b5/4 a5/2 g#5 e5/4 | f#5/2 a5 c#6/4 b5/2 a5 f#5/4 | b5/8 f#5/4 d#5 |' +
          'e5/2 a5 c#6/4 e6! c#6 | d#6/4 b5/2 f#5 b5/4 d#6 | e6/6! d#6/2 c#6/4 g#5 | b5/4 a5/2 g#5 f#5/4 -/4';
  var run = { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.oox.oox.oox.oo', sleigh: 'x...x...x...x...' };
  var a = { ch: 'E B C#m A E B A,B E', v: [['pulse', 0.092, A], ['bell', 0.060, A, { up: 12, pan: -1, as: 'bells' }]],
    bass: ['saw', 0.19, ['1.1.8.1.1.1.5.a.', '1.1.8.1.5.1.8.a.']], arp: ['celesta', 0.034, '1.3.2.4.1.3.2.4.'],
    dr: run, fill: { kick: 'x.....x.x...x...', snare: '....x...ooooxxxx', sleigh: 'x...x...x...x...' }, crash: 0.7 };
  var b = { ch: 'A E F#m B A B C#m B', v: [['lead', 0.088, B]], bass: ['saw', 0.19, ['1.8.1.8.1.8.5.a.']],
    comp: ['celesta', 0.050, 'x..x..x...x..x..', -1], pad: ['strings', 0.022],
    dr: { kick: 'x...x...x...x...', snare: '....x.......x..o', hat: 'o.x.o.x.o.x.o.x.', sleigh: 'x.o.x.o.x.o.x.o.' },
    fill: { kick: 'x...x...x...x...', snare: '..o.x.o.xoxoxxxx' }, crash: 0.8 };
  var c = { ch: 'C#m A E B C#m A F#m B', v: [['strings', 0.062, 'g#5/12 e5/4 | c#5/8 e5 | b4/8 e5/4 g#5 | f#5/16 | c#6/12 g#5/4 | a5/8 e5 | a5/4 g#5 f#5 c#5 | d#5/8 f#5']],
    bass: ['round', 0.26, ['1.......5...a...']], arp: ['bell', 0.050, '1.2.3.4.5.4.3.2.'], pad: ['choir', 0.022],
    dr: { soft: 'x.........o.....', sleigh: 'o.,.o.,.o.,.o.,.', gust: ',...............' },
    fill: { soft: 'x.........o.....', sleigh: 'o.o.o.o.o.o.o.o.', snare: '........,,oooxxx' } };
  return { key: 'E', bpm: 168, echo: 3,
    sec: { I: { ch: 'E B', arp: ['bell', 0.060, '1.2.3.4.5.4.3.2.'], dr: { sleigh: 'x...x...x...x...', hat: '..o...o...o...o.' }, fill: { sleigh: 'x...x...x...x...', snare: '........ooooxxxx' } },
      A: a, B: b, C: c,
      A2: songWith(a, { v: [['lead', 0.084, A], ['pulse', 0.050, A, { harm: 1, pan: -1 }], ['bell', 0.050, A, { up: 12, pan: -1, as: 'bells' }]] }) },
    form: 'I : A A2 B C B A2' };
})();

// --- World 7, Storm Moor: a dance tune holding its hat on. --------------------
SONGS.w07 = (function () {
  var A = 'b4/3 d5/1 f#5/4 e5/3 d5/1 b4/4 | a4/3 c#5/1 e5/4 d5/3 c#5/1 a4/4 | b4/3 d5/1 f#5/4 b5/3 a5/1 f#5/4 | f#5/3 e5/1 c#5/3 e5/1 f#5/8 |' +
          'g5/3 f#5/1 d5/4 b4/3 d5/1 g5/4 | f#5/3 e5/1 d5/4 a4/3 d5/1 f#5/4 | e5/3 d5/1 b4/3 d5/1 c#5/3 b4/1 a4/3 c#5/1 | b4/12 -/4';
  var B = 'a5/4^ f#5/3 a5/1 d6/4 a5 | c#6/3 b5/1 a5/3 f#5/1 e5/8 | b5/3^ a5/1 f#5/3 d5/1 f#5/4 b5 | a5/3 f#5/1 e5/3 c#5/1 f#5/8 |' +
          'b5/4^ g5/3 b5/1 d6/4! b5 | a5/3 f#5/1 d5/3 f#5/1 a5/8 | g5/3 f#5/1 e5/3 g5/1 f#5/3 e5/1 c#5/3 a#4/1 | b4/12 -/4';
  var beat = { soft: 'x..o..x...o.x...', tomL: '......,.......,.', shake: 'o.,oo.,oo.,oo.,o' };
  var a = { ch: 'Bm A Bm F#m G D Em,F#m Bm', v: [['fiddle', 0.105, A]], bass: ['round', 0.29, ['1.....8.5.....a.', '1.....5.8...5.a.']],
    pad: ['reed', 0.014], dr: beat, fill: { soft: 'x..o..x...o.x...', tomM: '........x..o....', tomL: '............x.xo', gust: 'o...............' } };
  var b = { ch: 'D A Bm F#m G D Em,F# Bm', v: [['fiddle', 0.100, B], ['whistle', 0.075, B, { harm: 1, pan: -1 }]],
    bass: ['round', 0.30, ['1...8...5...8.a.', '1...5...8...5.a.']], comp: ['pluck', 0.042, 'x..o..x...o.x...', -1], pad: ['strings', 0.016],
    dr: { kick: 'x.....x...o.....', brush: '....x.......x..o', tamb: 'o.,oo.,oo.,oo.,o', tomL: '......o.......o.' },
    fill: { kick: 'x.....x.........', tomH: '....x..o........', tomM: '........x..o....', tomL: '............x.xx' }, crash: 0.7 };
  // The eye of it: long notes, wind, a drum a long way off.
  var c = { ch: 'Bm G D A Bm G Em F#', v: [['whistle', 0.16, 'f#5/8 d5/4 f#5 | g5/8 d5 | a5/8 f#5/4 d5 | e5/12 -/4 | b5/8 a5/4 f#5 | d5/8 g5 | b5/4 g5 e5 g5 | f#5/8 a#5/4 c#6'],
                                         ['fiddle', 0.030, 'b4/16 | b4/16 | a4/16 | c#5/16 | d5/16 | b4/16 | b4/16 | a#4/8 c#5', { pan: -1, as: 'drone' }]],
    bass: ['round', 0.26, ['1.......5.....a.']], pad: ['choir', 0.022],
    dr: { gust: ['x...............', '................'], soft: 'x.......,.......' },
    fill: { soft: 'x...o...o.o.x.x.', shake: '........o.,oo.xx', snare: '........,.o.ooxx' } };
  return { key: 'B', scale: 'minor', bpm: 128, echo: 3, wet: 0.36,
    sec: { I: { ch: 'Bm A', bass: a.bass, pad: a.pad, dr: { gust: 'x...............', soft: 'x..o..x...o.x...' } }, A: a, B: b, C: c,
      A2: songWith(a, { v: [['fiddle', 0.105, A], ['reed', 0.050, A, { harm: 1, pan: -1 }]], comp: ['pluck', 0.040, 'x..o..x...o.x...', -1],
        dr: { kick: 'x.....x...o.....', brush: '....x.......x...', shake: 'o.,oo.,oo.,oo.,o' } }) },
    form: 'I : A A2 B C B' };
})();

// --- World 8, the Dead Letter Office: a waltz nobody is dancing. --------------
SONGS.w08 = (function () {
  var A = 'c5/4 d#5 g5 | g#5/8 g5/4 | f5/4 g#5 c#6 | c6/8 g5/4 | g#5/4 f5 c5 | g5/4 d#5 c5 | b4/4 d5 f5 | g#5/4 g5/8 |' +
          'c5/4 d#5 g5 | b5/8 d6/4 | c6/4 g#5 d#5 | g5/8 a#4/4 | f5/4 g#5 c6 | b5/4 g5 d5 | c5/12 | -/12';
  var clock = { tick: 'x...,...,...', brush: '....,...,...' };
  var a = { ch: 'Cm Fm C# Cm Fm Cm G7 G7 Cm G7 Ab Eb Fm G7 Cm Cm', v: [['celesta', 0.17, A]],
    bass: ['round', 0.24, ['1...........', '1.......5...']], comp: ['pizz', 0.046, '-...x...x...', -1], pad: ['glass', 0.016],
    dr: clock };
  var a2 = songWith(a, { v: [['celesta', 0.15, A], ['choir', 0.030, 'g4/12 | c5/12 | g#4/12 | g4/12 | c5/12 | g4/12 | f4/12 | b4/12 | g4/12 | b4/12 | c5/12 | a#4/12 | c5/12 | d5/12 | d#5/8 d5/4 | c5/12', { pan: -1, as: 'choir' }]] });
  // Somebody remembers a dance in the major.
  var b = { ch: 'Eb Bb Ab Eb Fm Cm C# G7',
    v: [['strings', 0.050, 'a#5/8 g5/4 | f5/8 d5/4 | c6/8 g#5/4 | a#5/12 | g#5/4 g5 f5 | g5/4 d#5 c5 | f5/4 g#5 f5 | d5/8 b4/4'],
        ['celesta', 0.060, '-/4 d#6 a#5 | -/4 a#5 f5 | -/4 d#6 c6 | -/4 g5 a#5 | -/4 c6 g#5 | -/4 c6 g5 | -/4 c#6 g#5 | -/4 b5 g5', { pan: -1, as: 'answer' }]],
    bass: ['round', 0.25, ['1.......5...', '1...3...5...']], pad: ['choir', 0.020],
    dr: { soft: 'x...........', brush: '....o...o...', tick: 'x...,...,...' } };
  // And the hook goes by, three beats to the bar, a floor below.
  var c = { ch: 'Cm Cm Gm F Cm Eb C# G7',
    v: [['whistle', 0.125, 'c5/4 d#5 f5 | g5/6 f5/2 d#5/4 | d5/4 f5 g5 | a5/6 g5/2 f5/4 | c6/4 a#5 g5 | g5/4 f5 d#5 | f5/4 g#5 c#5 | d5/12']],
    bass: ['round', 0.24, ['1...........']], arp: ['celesta', 0.040, '1...2...3...'], pad: ['glass', 0.022],
    dr: { tick: 'x...,...,...', gust: [',...........', '............', '............', '............'] } };
  return { key: 'C', scale: 'minor', bpm: 110, bar: 12, echo: 6, wet: 0.50,
    sec: { I: { ch: 'Cm Cm', dr: clock, comp: a.comp, bass: ['round', 0.24, ['1...........']] }, A: a, A2: a2, B: b, C: c },
    form: 'I : A B C A2' };
})();

// --- World 9, Air Mail: the ground lets go. ----------------------------------
SONGS.w09 = (function () {
  var A = 'c5/4 f5 c6/8 | b5/6 a5/2 g5/8 | d5/4 f5 a#5/8 | a5/6 g5/2 f5/8 | a5/4 d6! c6 a5 | a#5/6 a5/2 g5/4 f5 | g5/4 a5 a#5 d6 | c6/12 -/4';
  var A2 = 'c5/4 f5 c6/8 | b5/6 a5/2 g5/8 | d5/4 f5 a#5/8 | a5/6 g5/2 f5/8 | d6/6! c6/2 a5/4 f5 | d5/4 f5 a#5 d6 | c6/4 a#5 g5 e5 | f5/12 -/4';
  var wind = ['1234543212345432', '1234543214345434'];
  var a = { ch: 'F G Bb F Dm Bb Gm C', v: [['brass', 0.084, A]], bass: ['round', 0.29, ['1..1..8...5...a.', '1..1..5...8...a.']],
    arp: ['chip', 0.030, wind], pad: ['strings', 0.020],
    dr: { kick: 'x.....x...x.....', snare: '....o.......o...', ride: 'x.o.x.o.x.o.x.o.' },
    fill: { kick: 'x.....x...x.....', snare: '....o...o.o.xxxx', ride: 'x.o.x.o.x.......' }, crash: 0.8 };
  var b = { ch: 'C# Eb Ab Fm C# Eb C C7',
    v: [['strings', 0.066, 'g#5/6 f5/2 c#5/4 f5 | g5/6 d#5/2 a#4/4 d#5 | c6/6 g#5/2 d#5/4 g#5 | c6/4 g#5 f5/8 | c#6/6! c6/2 g#5/4 f5 | a#5/6 g#5/2 g5/4 d#5 | c6/4 g5 e5 g5 | c6/8 a#5/4 g5'],
        ['brass', 0.034, '-/8 g#4/8 | -/8 a#4/8 | -/8 c5/8 | -/8 c5/8 | -/8 c#5/8 | -/8 d#5/8 | -/8 c5/8 | e5/16', { pan: -1, as: 'horns' }]],
    bass: ['round', 0.29, ['1...8...1...5.a.']], arp: ['chip', 0.028, wind], pad: ['choir', 0.020],
    dr: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..o...o...o...o.', ride: 'o...o...o...o...' },
    fill: { kick: 'x...x...x...x...', snare: '....x...x.o.xxxx', tomM: '..........x.....' }, crash: 0.7 };
  // Above the cloud: nothing but light.
  var c = { ch: 'F Bb F Bb Dm Gm Bb C', v: [['whistle', 0.17, 'a5/12 c6/4 | d6/8 a#5 | c6/12 a5/4 | f5/16 | f5/4 a5 d6/8 | a#5/8 g5 | f5/4 g5 a5 a#5 | g5/8 c6']],
    bass: ['round', 0.24, ['1.......5.......']], arp: ['celesta', 0.044, '1.2.3.4.5.4.3.2.'], pad: ['strings', 0.026],
    dr: { ride: 'o...,...o...,...', gust: [',...............', '................'] },
    fill: { ride: 'o...,...o...,...', snare: '......,.,.ooooxx' } };
  return { key: 'F', bpm: 140, allow: 'g#', echo: 3, wet: 0.38,
    sec: { I: { ch: 'F Bb', arp: ['chip', 0.036, wind], pad: ['strings', 0.020], dr: { ride: 'x.o.x.o.x.o.x.o.' }, fill: { ride: 'x.o.x.o.x.o.x.o.', snare: '........,.o.oxxx' } },
      A: a, B: b, C: c,
      A2: songWith(a, { ch: 'F G Bb F Dm Bb C F', v: [['brass', 0.084, A2], ['strings', 0.040, A2, { harm: 1, pan: -1 }]], crash: 0,
        dr: { kick: 'x.....x...x.....', snare: '....x.......x..o', ride: 'x.o.x.o.x.o.x.o.', hat: '..o...o...o...o.' } }) },
    form: 'I : A A2 B C A2' };
})();

// --- World 10, Return to Sender: the first level's tune turned on itself. -----
SONGS.w10 = (function () {
  // Upside down: every step the hook takes up, this takes down.
  var DOWN = 'a5/3 f5/2 e5/3 d5/2 e5 f5/4 | g5/3 e5/2 d5/3 c5/2 d5 e5/4 | a4/3 b4/2 c5/3 d5/2 e5 f5/4 | e5/2 d5 c5 b4 g#4/8 |' +
             'a5/3 f5/2 e5/3 d5/2 e5 f5/4 | g5/3 e5/2 d5/3 c5/2 d5 e5/4 | a4/3 b4/2 c5/3 d5/2 e5 f5/4 | e5/2 d5 c5 b4 a4/8';
  // The right way up, in the cellar.
  var UP = 'a3/3 c4/2 d4/3 e4/2 d4 c4/4 | b3/3 d4/2 e4/3 g4/2 e4 d4/4 | a4/3 g4/2 f4/3 e4/2 d4 c4/4 | d4/2 e4 g#4 b4 e4/8 |' +
           'a3/3 c4/2 d4/3 e4/2 d4 c4/4 | b3/3 d4/2 e4/3 g4/2 e4 d4/4 | a4/3 g4/2 f4/3 e4/2 d4 c4/4 | d4/2 e4 g#4 b4 a4/8';
  // And last note first.
  var BACK = 'a5/8 g5/2 f5 e5 d5 | c5/4 d5/2 e5 f5/3 g5/2 a5/3 | d5/4 e5/2 f5 e5/3 d5/2 b4/3 | c5/4 d5/2 e5 d5/3 c5/2 a4/3 |' +
             'a5/8 g5/2 f5 e5 d5 | c5/4 d5/2 e5 f5/3 g5/2 a5/3 | d5/4 e5/2 f5 g#5/3 b5/2 d6/3 | c6/4 b5/2 g#5 a5/8';
  var a = { ch: 'Am,F C,Am Am,Dm Am,E Am,F C,Am Am,Dm E,Am', v: [['lead', 0.092, DOWN]],
    bass: ['saw', 0.18, ['1.1.8.1.1.1.8.a.', '1.1.8.1.5.1.8.a.']], pad: ['strings', 0.022],
    dr: { kick: 'x.....x...x.....', snare: '....x.......x..o', hat: 'o.,.o.,.o.,.o.,o', clank: '..............o.' },
    fill: { kick: 'x.....x...x.....', snare: '....x.....o.oxxx', tomL: '........x..x....' }, crash: 0.8 };
  var b = { ch: 'F,Dm Am,F Dm,E Am F,Dm Am,F Dm,E E,Am', v: [['fiddle', 0.105, BACK], ['pulse', 0.042, BACK, { harm: 1, pan: -1 }]],
    bass: ['saw', 0.18, ['1.8.1.8.1.8.1.8.', '1.8.1.8.1.8.5.a.']], arp: ['chip', 0.030, '1323132313231323'], pad: ['strings', 0.016],
    dr: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.', ohat: '..o...o...o...o.' },
    fill: { kick: 'x...x...x...x...', snare: '..o.x.o.x.oxxxxx' }, crash: 0.8 };
  // The street as it was, for as long as it lasts.
  var c = { ch: 'A A E D F G E E7',
    v: [['celesta', 0.17, 'a4/6 c#5/4 d5/2 e5/4 | e5/4 d5 c#5/8 | b4/6 d5/4 e5/6 | f#5/4 e5 d5/8 | c5/6 f5/4 a5/6 | b5/4 g5 d5/8 | e5/4 g#5 b5/8 | d6/4 b5 g#5 e5']],
    bass: ['round', 0.25, ['1.......5.......', '1.......5.....a.']], pad: ['choir', 0.026],
    dr: { tick: 'o...,...o...,...', soft: 'x...............' },
    fill: { snare: ',.,.,.o.o.o.oxxx', tomL: 'x.......x...x.x.', kick: 'x.......x.......' } };
  return { key: 'A', scale: 'minor', bpm: 152, echo: 3,
    sec: { I: { ch: 'Am E', hit: 0.8, v: [['brass', 0.060, 'a3/3 c4/2 d4/3 e4/2 d4 c4/4 | b3/3 d4/2 e4/3 g#4/2 e4 d4/4', { pan: 0, as: 'cellar' }]], bass: ['saw', 0.18, '1.1.1.1.1.1.1.1.'], dr: { tomL: 'x.....x...x.....' }, fill: { tomL: 'x.....x...x.....', snare: '........,,ooxxxx' } },
      A: a, A2: songWith(a, { v: [['lead', 0.092, DOWN], ['brass', 0.052, UP, { pan: -1, as: 'cellar' }]], arp: ['chip', 0.022, '1323132313231323'] }), B: b, C: c },
    form: 'I : A A2 B C B' };
})();

// --- The story cards. The hook, slowly, for the kid with the letter. ----------
SONGS.story = {
  key: 'G', bpm: 80, echo: 3, wet: 0.46,
  sec: {
    A: { ch: 'G Em7 CM7 D G Em7 C,D G', v: [['celesta', 0.19, 'd5/4 b4/2 d5 g5/8 | f#5/4 e5/2 d5 b4/8 | e5/4 d5/2 e5 c6/4 b5 | a5/12 -/4 | b5/4 a5/2 g5 d5/8 | g5/4 f#5/2 g5 b5/4 e5 | e5/4 g5 f#5 a5 | g5/12 -/4']],
      bass: ['round', 0.22, ['1.......5.......', '1.......5...a...']], arp: ['pluck', 0.030, '1.3.2.3.4.3.2.3.'], pad: ['strings', 0.020] },
    B: { ch: 'Em7 Bm7 CM7 G Am7 Em7 Am7 D7',
      v: [['whistle', 0.155, 'b5/6 a5/2 g5/4 e5 | f#5/6 e5/2 d5/8 | e5/4 g5 c6 b5 | d5/12 -/4 | c6/6 b5/2 a5/4 e5 | g5/6 b5/2 e5/8 | c5/4 e5 a5 g5 | f#5/8 a5/4 d5'],
          ['strings', 0.026, 'g4/16 | a4/16 | g4/16 | b4/16 | c5/16 | b4/16 | c5/16 | c5/16', { pan: -1, as: 'under' }]],
      bass: ['round', 0.22, ['1.......5.......', '1.......5...a...']], arp: ['celesta', 0.034, '1...2...3...4...'], pad: ['strings', 0.020] }
  },
  form: 'A B' };

// --- The results: feet up on the mail sack. -----------------------------------
SONGS.results = (function () {
  var A = 'a4/3 c#5/2 d5/3 e5/4 -/4 | f#5/3 e5/2 d5/3 a4/4 -/4 | b4/3 d5/2 e5/3 g#5/4 -/2 a5/2 | a5/2 e5 c#5/4 -/8 |' +
          'c#5/3 e5/2 f#5/3 a5/4 -/4 | a5/3 f#5/2 d5/3 f#5/4 -/4 | d5/2 f#5 b5/4 g#5/2 e5 b4/4 | a4/2 c#5 e5 a5 -/8';
  var a = { ch: 'A D E A F#m D Bm,E A', v: [['pulse', 0.110, A]], bass: ['saw', 0.18, ['1..1..5...8.5.a.', '1..1..8...5.3.a.']],
    comp: ['organ', 0.026, '-.....x...-.x...', -1], dr: { kick: 'x..o....x.o.....', clap: '....x.......x...', hat: 'o.x.o.x.o.x.o.xo' },
    fill: { kick: 'x..o....x.o.....', snare: '....x...o.o.ooxx', hat: 'o.x.o.x.........' }, crash: 0.5 };
  return { key: 'A', bpm: 124, swing: 0.16, echo: 3,
    sec: { A: a, B: { ch: 'D A E A D A B7 E7', v: [['lead', 0.085, 'a5/4 f#5/2 d5 a5/4 f#5 | e5/8 c#5/4 e5 | g#5/4 e5/2 b4 g#5/4 b5 | a5/8 e5 | f#5/2 a5 d6/4 c#6/2 b5 a5/4 | c#6/4 a5 e5/8 | d#5/2 f#5 a5/4 b5 f#5 | g#5/8 e5/2 f#5 g#5 b5']],
        bass: ['saw', 0.18, ['1...5...8...5.a.', '1...3...5...a...']], arp: ['pluck', 0.046, '1.3.2.3.4.3.2.3.'], pad: ['strings', 0.018],
        dr: { kick: 'x.....o.x.......', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.', tamb: '....o.......o...' },
        fill: { kick: 'x.....o.x.......', snare: '....o...o.ooooxx' } },
      A2: songWith(a, { v: [['pulse', 0.110, A], ['reed', 0.050, A, { harm: 1, pan: -1 }]] }) },
    form: 'A B A2' };
})();

// --- The ending. The letter is delivered, and the hook gets its real chords. ---
SONGS.ending = (function () {
  var A = 'a4/3 c#5 d5/2 e5/4 d5/2 c#5 | b4/3 d5 e5/2 g#5/4 e5 | a5/3 g#5 f#5/2 e5/4 c#5 | d5/2 e5 f#5 e5 d5/4 a4 |' +
          'a4/3 c#5 d5/2 e5/4 a5 | g#5/6 e5/2 c#5/4 g#5 | f#5/4 a5 g#5 b5 | a5/12 -/4';
  var B = 'f#5/6 a5/2 d6/4 c#6 | b5/6 g#5/2 e5/4 g#5 | c#6/6! b5/2 g#5/4 e5 | a5/8 f#5/4 c#5 | d5/4 f#5 b5 a5 | g#5/6 a5/2 b5/4 e5 | c#6/6! b5/2 a5/4 e5 | b5/12 -/4';
  var ch = 'A E F#m D A C#m D,E A';
  var soft = { ch: ch, v: [['celesta', 0.17, A]], bass: ['round', 0.20, ['1.......5.......']], pad: ['strings', 0.018] };
  var a = { ch: ch, v: [['whistle', 0.17, A], ['reed', 0.045, A, { harm: 1, pan: -1 }]], bass: ['round', 0.27, ['1...5...8...5.a.', '1...5...8.5.a...']],
    comp: ['pluck', 0.040, '-...x...-...x.o.', -1], pad: ['strings', 0.018],
    dr: { kick: 'x.......x.o.....', brush: '....x.......x...', shake: 'o.,.o.,.o.,.o.,o' },
    fill: { kick: 'x.......x.o.....', snare: '....o...o.o.ooxx', shake: 'o.,.o.,.........' } };
  var b = { ch: 'D E C#m F#m Bm E A E7', v: [['strings', 0.066, B], ['brass', 0.030, B, { harm: 1, pan: -1 }]], bass: ['round', 0.28, ['1...8...5...3.a.', '1...5...8...a...']],
    arp: ['pluck', 0.044, '1.2.3.4.5.4.3.2.'], pad: ['choir', 0.022],
    dr: { kick: 'x.....x.x.......', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.', tamb: '....o.......o...' },
    fill: { kick: 'x.....x.x...x...', snare: '....x...o.oooxxx' }, crash: 0.8 };
  var big = songWith(b, { ch: ch, v: [['brass', 0.066, A], ['strings', 0.044, A, { harm: 1, pan: -1 }], ['bell', 0.050, A, { up: 12, pan: -1, as: 'bells' }]] });
  return { key: 'A', bpm: 104, echo: 3, wet: 0.40,
    sec: { S: soft, A: a, B: b, Z: big }, form: 'S : A B Z S' };
})();

// --- The bosses. One theme, dressed by whoever is waiting: its key, its speed,
// who carries the tune, what is hit, and two bars of its own at the door. -----
var SONG_BOSS = {
  2: { tr: 0, bpm: 154, lead: ['reed', 0.120], dress: { wood: 'x..x..x...x.x...' },       // the market tune, soured
       door: [['reed', 0.13, 'd5/2 g#5 -/1 g#5 a5/2 g#5 f5 d5/4 | d#5/2 a5 -/1 a5 a#5/2 a5 g5 d#5/4']] },
  3: { tr: 2, bpm: 162, lead: ['harp', 0.105], dress: { chug: 'x,ox,ox,x,ox,oxo' },         // the horn, close
       door: [['brass', 0.060, 'a4/3 -/1 a4/12 | a#4/3 -/1 a#4/12'], ['brass', 0.060, 'f5/3 -/1 f5/12 | g5/3 -/1 g5/12']] },
  4: { tr: -1, bpm: 148, lead: ['pulse', 0.145], dress: { clank: 'x..o..x...o..o..' },       // gears that will not mesh
       door: [['xylo', 0.22, 'd5/2 a5 f5 a5 d5 g#5 f5 g#5 | d#5/2 a#5 g5 a#5 d#5 a5 g5 a5']] },
  5: { tr: -2, bpm: 152, lead: ['fiddle', 0.150], dress: { tomL: 'x.....x...x.....' },       // a wave standing up
       door: [['fiddle', 0.11, 'd5/2 f5 a5 d6 c6 a5 f5 a5 | d#5/2 g5 a#5 d#6 d6 a#5 g5 a#5']] },
  6: { tr: 1, bpm: 170, lead: ['lead', 0.105], dress: { sleigh: 'x.o.x.o.x.o.x.o.' },        // ice coming down
       door: [['bell', 0.13, 'd6/2 a5 f5 d5 g#5 f5 d5 a4 | d#6/2 a#5 g5 d#5 a5 g5 d#5 a#4']] },
  7: { tr: -3, bpm: 158, lead: ['fiddle', 0.155], dress: { tomM: '..x..x....x..x..', gust: ['x...............', '................', '................', '................'] },
       door: [['fiddle', 0.11, 'd5/3^ f5/1 a5/4 g5/3 f5/1 d5/4 | d#5/3^ g5/1 a#5/4 a5/3 g5/1 d#5/4']] },
  8: { tr: -2, bpm: 146, lead: ['organ', 0.110], dress: { tick: 'x.o.x.o.x.o.x.o.' },        // the waltz, out of its box
       door: [['celesta', 0.18, 'd5/4 f5 a5 a#5 | a5/4 g5 d#5 g5'], ['organ', 0.045, 'd4/16 | d#4/16']] },
  9: { tr: 3, bpm: 164, lead: ['lead', 0.105], dress: { ride: 'x.o.x.o.x.o.x.o.' },          // falling past the clouds
       door: [['brass', 0.080, 'a4/4 d5 a5/8 | a#4/4 d#5 a#5/8']] }
};

function songBoss(w) {
  var W = SONG_BOSS[w], L = W.lead;
  var A = 'd5/3! a5 g#5/2 g5/4 f5 | e5/3 f5 d5/2 a4/8 | d5/3 a#5 a5/2 f5/4 d5 | c#5/3 e5 g5/2 a5/8 |' +
          'd5/3! a5 g#5/2 g5/4 f5 | g5/3 a#5 a5/2 g5/4 d5 | d#5/3 g5 a#5/2 a5 g5 d#5/4 | a5/6 g5/2 e5/4 c#5';
  var B = 'a#5/2 a5 g5 d5 g5/4 a#5 | a5/2 g5 f5 d5 f5/4 a5 | g5/2 f5 e5 c#5 e5/4 g5 | f5/2 e5 d5 a4 d5/8 |' +
          'a#5/2 a5 g5 d5 g5/4 a#5 | d6/2 c6 a5 f5 a5/4 d6 | d#6/4! d6/2 a#5 g5/4 d#5 | e5/4 a5 c#6 a5';
  var C = 'a5/2 - a5 - f5/4 a5 | a#5/12 -/4 | a5/2 - a5 - d5/4 a5 | g5/12 -/4 |' +
          'a#5/2 - a#5 - g5/4 a#5 | c6/12 -/4 | c#6/4 a5 e5 a5 | c#6/4 d6/2 c#6 a#5 a5 g5 e5';
  var kit = { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'o.,oo.,oo.,oo.,o' };
  var kit2 = { kick: 'x...x...x...x...', snare: '....x.......x..o', hat: 'o.x.o.x.o.x.o.x.', ohat: '..o...o...o...o.' };
  var roll = { kick: 'x.....x.x...x...', snare: '....x...o.ooxxxx', tomH: '......x.........', tomL: '..............x.' };
  var a = { ch: 'Dm Dm Bb A7 Dm Gm Eb A7', v: [[L[0], L[1], A]], bass: ['saw', 0.20, ['1.1.8.1.3.1.5.3.', '1.1.8.1.8.5.3.a.']],
    pad: ['strings', 0.022], dr: songWith(kit, W.dress), fill: roll, crash: 0.9 };
  return { key: 'D', scale: 'minor', allow: 'g#', tr: W.tr,          // the G sharp is the theme's sour note
     bpm: W.bpm, echo: 3,
    sec: {
      D: { ch: 'Dm Eb', hit: 1, v: W.door, pad: ['strings', 0.026], bass: ['drive', 0.24, ['1.......8...1...', '1...8...1.1.8.a.']],
           dr: { tomL: 'x.....x.....x...' }, fill: { tomL: 'x.....x.........', snare: '........o.o.xxxx' } },
      A: a,
      A2: songWith(a, { v: [[L[0], L[1], A], ['brass', 0.040, A, { harm: 1, pan: -1 }]], arp: ['chip', 0.022, '1323132313231323'] }),
      B: { ch: 'Gm Dm A7 Dm Gm Dm Eb A7', v: [[L[0], L[1], B], ['strings', 0.036, B, { harm: 1, pan: -1 }]], bass: ['saw', 0.20, ['1.8.1.8.1.8.5.a.']],
           arp: ['chip', 0.024, '1.3.2.3.1.3.2.3.'], dr: songWith(kit2, W.dress), fill: roll, crash: 0.8 },
      C: { ch: 'Dm Eb Dm Eb Gm Ab A7 A7', v: [['brass', 0.082, C]], bass: ['drive', 0.24, ['1.1.--1.1.--1.a.', '1.1.1.1.1.1.8.a.']], pad: ['strings', 0.024],
           dr: songWith({ kick: 'x.......x.......', tomL: '......x.......x.', snare: '............o...' }, W.dress), fill: roll, crash: 0.7 }
    },
    form: 'D : A A2 B C B' };
}

// --- The last boss. The hook in brass, against everything. -------------------
SONGS.boss10 = (function () {
  var A = 'a4/6 c5/2 e5/8 | f5/6 e5/2 c5/8 | d5/6 f5/2 a5/8 | g#5/6 a5/2 b5/8 | c6/6! b5/2 a5/4 e5 | a5/6 g5/2 f5/4 c5 | d5/4 f5 a#5 f5 | e5/8 g#5/4 b5';
  var HOOK = 'a4/3 c5/2 d5/3 e5/2 d5 c5/4 | b4/3 d5/2 e5/3 g5/2 e5 d5/4 | a5/3 g5/2 f5/3 e5/2 d5 c5/4 | b4/2 d5 e5 g#5 b5/8 |' +
             'a4/3 c5/2 d5/3 e5/2 d5 c5/4 | b4/3 d5/2 e5/3 g5/2 e5 d5/4 | a5/3 g5/2 f5/3 e5/2 d5 c5/4 | e5/2 g#5 b5 d6 c6/4 a5';
  var DOWN = '-/8 a5/2 g5 e5/4 | -/8 g5/2 b5 d6/4 | -/8 c6/2 a5 f5/4 | -/8 g#5/2 e5 b4/4 | -/8 a5/2 g5 e5/4 | -/8 g5/2 b5 d6/4 | -/8 c6/2 a5 f5/4 | -/8 b5/2 g#5 e5/4';
  var C = 'c6/6 a5/2 f5/4 a5 | d6/6 b5/2 g5/4 b5 | e6/6! d6/2 c6/4 g5 | a5/4 b5 c6/8 | c6/6 a5/2 f5/4 a5 | b5/4 d6 b5 g5 | c#6/12! e6/4 | d6/4 b5 g#5 e5';
  var war = { kick: 'x..x..x.x..x..x.', snare: '....x.......x..o', hat: 'o.o.o.o.o.o.o.o.', clank: 'o.......o.......' };
  var roll = { kick: 'x..x..x.x...x...', snare: '..o.x.o.x.xoxxxx', tomH: 'x...............', tomM: '....x...........', tomL: '........x...x.x.' };
  var a = { ch: 'Am F Dm E Am F Bb E', v: [['brass', 0.082, A], ['choir', 0.044, A, { harm: 1, pan: -1 }]], bass: ['drive', 0.24, ['1.1.8.1.1.1.5.a.', '1.1.8.1.5.1.8.a.']],
    pad: ['strings', 0.022], arp: ['chip', 0.022, '1323132313231323'], dr: war, fill: roll, crash: 1 };
  var h = { ch: 'Am G F E Am G F E7,Am', v: [['lead', 0.092, HOOK], ['strings', 0.050, DOWN, { pan: -1, as: 'against' }]], bass: ['saw', 0.20, ['1.8.1.8.1.8.5.a.']],
    pad: ['choir', 0.020], dr: { kick: 'x...x...x...x...', snare: '....x.......x..o', hat: 'o.x.o.x.o.x.o.x.', ohat: '..o...o...o...o.' }, fill: roll, crash: 0.9 };
  var c = { ch: 'F G C Am F G A E7', v: [['brass', 0.074, C], ['strings', 0.050, C, { harm: 1, pan: -1 }]], bass: ['saw', 0.20, ['1.1.8.1.5.1.8.a.']],
    arp: ['bell', 0.034, '1.2.3.4.5.4.3.2.'], pad: ['choir', 0.024], dr: war, fill: roll, crash: 1 };
  // The desk itself: organ, drums, and the whole building leaning in.
  var d = { ch: 'Am Bb Am E7', v: [['organ', 0.060, 'a5/2 - e5 - c5/4 e5 | a#5/2 - f5 - d5/4 f5 | c6/2 - a5 - e5/4 a5 | g#5/4 b5 d6 b5'], ['organ', 0.040, 'a3/16 | a#3/16 | a3/16 | g#3/8 e4', { pan: -1, as: 'pedal' }]],
    bass: ['drive', 0.24, ['1...1...1...1.a.']],
    dr: { kick: 'x.......x.......', tomL: 'x.....x.x.....x.', tomM: '...x.......x....', clank: '....o.......o...' }, fill: roll };
  return { key: 'A', scale: 'minor', bpm: 152, echo: 3,
    sec: { I: { ch: 'Am Am F E', hit: 1, v: [['brass', 0.085, 'a3/8 c4 | d4/8 e4 | f4/8 a4 | g#4/8 b4', { pan: 0, as: 'cellar' }], ['organ', 0.040, 'a4/16 | a4/16 | c5/16 | b4/16', { pan: -1, as: 'under' }]], bass: ['drive', 0.24, ['1.......1.......']],
           dr: { tomL: 'x..x..x.x..x..x.', boom: 'o...............' }, fill: { tomL: 'x..x..x.x..x..x.', snare: '....,,,,ooooxxxx' } },
      A: a, H: h, C: c, D: d },
    form: 'I : A H D C H' };
})();
for (var songW = 2; songW <= 9; songW++) SONGS['boss' + songW] = songBoss(songW);

// --- The jingles. Written with no third where they may land on any song. ------
var STING_SCORE = {
  powerup: { key: 'C', bpm: 150, bar: 16, echo: 2, form: 'A', sec: { A: { ch: 'C5',
    v: [['pulse', 0.15, 'g4/1 c5 d5 g5 c6/2 g5/1 c6 d6/4 -/4', { pan: 0 }], ['bell', 0.12, '-/8 g6/4 -/4', { pan: -1 }]], dr: { crash: '........o.......', shake: 'oooo............' } } } },
  checkpoint: { key: 'C', bpm: 150, bar: 12, echo: 2, form: 'A', sec: { A: { ch: 'C5',
    v: [['brass', 0.10, 'g4/2 c5 g5/5 -/3', { pan: 0 }], ['bell', 0.14, '-/4 g5/2 d6/2 -/4', { pan: 1 }]], dr: { soft: 'x...x.......' } } } },
  letter: { key: 'C', bpm: 132, bar: 16, echo: 3, form: 'A', sec: { A: { ch: 'C',
    v: [['celesta', 0.22, 'c5/2 e5 f5 g5 c6/8', { pan: 0 }], ['bell', 0.10, '-/8 e6/2 g6 -/4', { pan: -1 }], ['strings', 0.040, '-/6 e5/2 g5/6 -/2', { pan: 1 }]] } } },
  rank: { key: 'A', bpm: 140, bar: 16, echo: 2, form: 'A', sec: { A: { ch: 'A',
    v: [['brass', 0.13, 'e5/2 e5/1 e5 a5/8 -/4', { pan: 0 }], ['lead', 0.060, 'c#5/2 c#5/1 c#5 e5/8 -/4', { pan: -1 }]], bass: ['round', 0.30, '1...1.......----'], dr: { snare: 'x.oox...........', crash: '....x...........', kick: '....x...........' } } } },
  rankTop: { key: 'A', bpm: 140, bar: 16, echo: 2, form: 'A B', sec: {
    A: { ch: 'A,D', v: [['brass', 0.13, 'e5/2 e5/1 e5 a5/4 b5/2 a5 b5 c#6', { pan: 0 }], ['lead', 0.060, 'c#5/2 c#5/1 c#5 e5/4 f#5/8', { pan: -1 }]], bass: ['round', 0.30, '1...1...1...1...'], dr: { snare: 'x.oox...x.x.xoxo', crash: '....x...........', kick: '....x...x...x...' } },
    B: { ch: 'A', v: [['brass', 0.14, 'e6/10 -/6', { pan: 0 }], ['strings', 0.060, 'c#6/10 -/6', { pan: -1 }], ['bell', 0.13, 'a5/2 c#6 e6 a6/4 -/6', { pan: 1 }]], bass: ['round', 0.30, '1.........------'], dr: { crash: 'x...............', kick: 'x...............' } } } },
  worldClear: { key: 'A', bpm: 132, bar: 16, echo: 3, form: 'A B C', sec: {
    A: { ch: 'A,E', v: [['brass', 0.12, 'a4/3 c#5 d5/2 e5/4 g#5', { pan: 0 }], ['strings', 0.050, 'e4/8 b4', { pan: -1 }]], bass: ['round', 0.30, '1...5...1...a...'], dr: { snare: 'x..x..x.x...oooo', kick: 'x.......x.......', crash: 'o...............' } },
    B: { ch: 'F#m,D', v: [['brass', 0.12, 'a5/3 g#5 f#5/2 a5/4 d6', { pan: 0 }], ['strings', 0.050, 'c#5/8 f#5', { pan: -1 }]], bass: ['round', 0.30, '1...5...1...a...'], dr: { snare: 'x..x..x.x.x.xoxx', kick: 'x.......x.......' } },
    C: { ch: 'A', v: [['brass', 0.13, 'c#6/12 -/4', { pan: 0 }], ['strings', 0.060, 'e5/12 -/4', { pan: -1 }], ['bell', 0.13, 'a5/2 c#6 e6 a6/6 -/4', { pan: 1 }]], bass: ['round', 0.30, '1...........----'], dr: { crash: 'x...............', kick: 'x...............' } } } },
  // The last life of a score run is gone: the hook as he knows it, and then it goes on down instead of coming home. One reed, one low note.
  runOver: { key: 'A', scale: 'minor', bpm: 132, bar: 32, echo: 3, form: 'A', sec: { A: { ch: 'Am',
    v: [['reed', 0.10, 'a4/3 c5/2 d5/3 e5/2 d5 c5 -/18', { pan: 0 }], ['reed', 0.078, '-/14 a4/3 g4 e4/8 -/4', { pan: 0 }]], bass: ['round', 0.26, '8..............................-'] } } }
};

// How far each song is turned up or down so that they all sit where the first
// level's track does. Measured by tools/songcheck.js, never guessed.
var SONG_GAIN = { map: 1.02, menu: 1.14, w02: 1.12, w03: 1.32, w04: 1.22, w05: 0.99, w06: 1.14, w07: 1.12, w08: 1.80, w09: 1.07, w10: 1.22,
  story: 1.20, results: 1.42, ending: 1.26, boss2: 1.06, boss3: 1.03, boss4: 1.18, boss5: 1.10, boss6: 1.08, boss7: 1.02, boss8: 1.18, boss9: 1.08, boss10: 1.05,
  powerup: 1.25, checkpoint: 1.30, letter: 1.70, rank: 0.80, rankTop: 0.72, worldClear: 0.76, runOver: 1.26 };

// --- Worked out the first time it is asked for. A phone should not sit through
// thirty songs being worked out before it may show the title. ------------------
var STINGS = {};
function songShelf(shelf, name, d) {
  d.gain = SONG_GAIN[name] || 1;
  Object.defineProperty(shelf, name, { enumerable: true, configurable: true, get: function () {
    var t = songBuild(d);
    Object.defineProperty(shelf, name, { enumerable: true, configurable: true, writable: true, value: t });
    return t;
  }, set: function (t) { Object.defineProperty(shelf, name, { enumerable: true, configurable: true, writable: true, value: t }); } });
}
(function () {
  var n;
  for (n in SONGS) if (SONGS.hasOwnProperty(n)) songShelf(MUSIC, n, SONGS[n]);
  for (n in STING_SCORE) if (STING_SCORE.hasOwnProperty(n)) songShelf(STINGS, n, STING_SCORE[n]);
})();

function musicFor(world) {
  var n = 'w' + (world < 10 ? '0' : '') + (world | 0);
  return world >= 2 && SONGS[n] ? n : 'level';
}
function bossMusicFor(world) {
  return world >= 2 && SONGS['boss' + (world | 0)] ? 'boss' + (world | 0) : 'boss';
}

// The world a level belongs to, by its name: 'w05-2' is 5, his 'level-1-1' is 1.
function musicWorld() {
  var m = typeof LevelCur !== 'undefined' && LevelCur.id ? /^w(\d\d)-/.exec(LevelCur.id) : null;
  return m ? +m[1] : 1;
}
function musicHere(name) {
  return name === 'level' ? musicFor(musicWorld()) : name === 'boss' ? bossMusicFor(musicWorld()) : name;
}

// THE SCREENS CALL THEIR OWN TUNE. Every step this looks at where the game is
// (flow.js) and starts that screen's music when it changes, so a new way from
// one screen to another cannot forget to. Inside a level it does nothing: the
// level, its boss and its ending say what they want themselves. Nor does it over
// the count-up of a lost run: there it stays quiet until he goes on (flowTallied).
var MusicAt = '';
function musicWatch() {
  if (typeof Flow === 'undefined' || !Flow.on) return;
  var top = Flow.top.length ? Flow.top[Flow.top.length - 1] : '', at = Flow.base, up = Flow.top.length;
  if (at === 'level') at = top !== 'results' ? 'level' : Tally.reason === 'OUT OF LIVES' ? 'lost' : 'results';
  else if (at === 'card' && Screens.card.i > 9) at = 'credits';       // the last two cards: the ending begins on them and runs on
  else if (at === 'title' && up && (top === 'slots' || top === 'slotbox' || top === 'name')) at = 'menu';
  else if (at === 'title' && up && (top === 'ask' || top === 'options')) at = MusicAt === 'menu' ? 'menu' : 'title';   // on the way through: no change
  if (at === MusicAt) return;
  if (MusicAt === 'lost') musCut();                                   // its few notes stay where they belong
  MusicAt = at;
  if (at === 'card') musicPlay('story');
  else if (at === 'credits') musicPlay('ending');
  else if (at === 'map' || at === 'results' || at === 'title' || at === 'menu') musicPlay(at);
}

// A boss beaten in the worlds from the second on gets the longer fanfare. Where
// a truck waits behind his room it has come as he fell (bossBeaten, enemy.js),
// and at the truck there is the ordinary one.
function musicVictoryName() {
  return musicWorld() >= 2 && typeof World !== 'undefined' && World.arena && !(World.bossDone && World.pickup) ? 'worldClear' : 'victory';
}

// HOW LONG THE CREDITS LAST. The ending has begun two cards before them, and its
// big finish (section Z) belongs to the names: the seconds from now to the end of
// its last chord, a beat before the section is over. If most of it has gone by, to
// the next time round, but never more than once round (73.8 s). 0 if it is not on:
// the credits from the options, music switched off, or a page without sound.
function musicFinish() {
  if (!Mus.on || !AUD.vMusic || Mus.name !== 'ending') return 0;
  var tr = Mus.track, round = tr.endStep - tr.loopStep, n = tr.ends.Z - 4 - Mus.step;
  if (n * Mus.spb < 10) n = Math.min(round, n + round);
  return Mus.nextT - AUD.ctx.currentTime + n * Mus.spb;
}
