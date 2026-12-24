// THE LETTERS HE FINDS, AND THE BOOK THEY ARE KEPT IN.
//
// Three to a level, in the order they stand in the level's own list. Each one is
// something somebody wrote and nobody ever got. On the map, press up (or tap the
// envelope) to read them.
//
//   LETTERS[level id][n] = [to whom, what it says, from whom]
//
// Five stories run through all ten worlds, and each letter has to work on its own:
// Ida and Walter's chess game (a real one, it can be played through), the gnome
// from number 7, Mrs Pell's complaint, the baker and the guard, Toby's camp.
//
// Writing one: a person writing to a person, one thing in it, under 170 signs, and
// only letters, figures and . , ' ! ? - : because that is what the lettering has.
// ---------------------------------------------------------------------------

var LETTERS = {
  'w01-1': [
    ['The carrier', "If I'm out, put it under the pot. If the dog's out, put it anywhere and run.", 'Number 5'],
    ['Number 3', "Your ball came back. So did our window, in about forty pieces. They're all in here.", 'Number 5'],
    ['The car on the corner', "Your lights have been on since Monday. I don't know whose you are, so I'm writing to you.", 'Number 8']
  ],
  'w01-2': [
    ['Number 6', "Your trampoline is in our garden again. So is your son. He says he is staying for tea.", 'Number 4'],
    ['The garden at number 7', "Don't wait up. Nineteen years by that pond and I have never once seen a fish. I'm off to find one.", 'The gnome'],
    ['Ida, up at the pass', "Pawn to e5. Your move. No hurry, I'm not going anywhere.", 'Walter']
  ],
  'w01-3': [
    ['The post office', "A letter of mine has gone missing. I'm sure it will turn up. I enclose a stamp for your trouble.", 'Mrs Pell'],
    ['Whoever has locker 13', "That is not your sandwich. It has not been your sandwich since March. Please.", 'Locker 14'],
    ['The postmaster', "The dog would like to say sorry about your trousers. He can't write, so I'm doing it. He isn't very sorry.", 'Number 11']
  ],
  'w02-1': [
    ['The man who buys one apple', "Every Saturday you buy one apple and tell me about your week. Come on Wednesdays too. I'll say it's a special offer.", 'The fruit stall'],
    ['The night train guard', "You go past my window at four every morning, and you always look hungry. I've put a roll out on the step.", 'The baker'],
    ['The post office', "My letter about the missing letter seems to be missing. I'm not cross. I'm only writing it down.", 'Mrs Pell']
  ],
  'w02-2': [
    ['The hat shop', "The hat is lovely. It's the wind that is the trouble. Do you sell them in pairs, for when the first one goes?", 'A customer, holding on'],
    ['The lady in the window', "I waved to you every day for two years, and then I got glasses. I still think you have kind eyes.", 'Arthur'],
    ['Walter, Haines Avenue', "Knight to f3. I've put the board on top of the cupboard, where the goat can't get it.", 'Ida']
  ],
  'w02-3': [
    ['The garden at number 7', "The town is loud and nobody has a lawn. I stood in a shop window to rest my feet. They sold me twice.", 'The gnome'],
    ['The town band', "We do love the parade. Could the tuba go round the other side of the square? The baby has only just gone down.", 'Number 2, upstairs'],
    ['The parade committee', "This year's balloon is much bigger than last year's. So is the hole in my roof.", 'The chemist']
  ],
  'w03-1': [
    ['Seat 14', "I got off a stop early because I couldn't think what to say to you. I've thought of it now. It's hello.", 'Seat 15'],
    ['The bakery, High Street', "There is a roll on your step every night, and every night the train is too fast for me. Is it for me? I hope it's for me.", 'The guard'],
    ['Lost property', "One umbrella, black. One glove, left. One trombone. I know how it sounds. It was a long weekend.", 'Platform two']
  ],
  'w03-2': [
    ['Ida', "Pawn to d6. I looked out for the post until it got dark. My knees send their regards.", 'Walter'],
    ['The garden at number 7', "I went on the roof of the train. The moon ran along beside us all night and wasn't even out of breath.", 'The gnome'],
    ['Mum', "The train's late, so I have time to write. We're going into a tunnel now, and I can't see what I'm", 'Sam']
  ],
  'w03-3': [
    ['The cook, dining car', "The soup was very good until the bend at Miller's Hill. After that it was very good on the gentleman opposite.", 'Table three'],
    ['The post office, by rail', "I was told the fast train would be quicker. It is. It went past my house this morning with your answer on it.", 'Mrs Pell'],
    ['Mum and Dad', "The train to camp is fun. You're not allowed to pull the red handle. We know that now.", 'Toby']
  ],
  'w04-1': [
    ['All staff', "Whoever keeps putting the kettle in the parcel lift, please stop. It has been to Norway and back. It has a stamp on it.", 'The foreman'],
    ['The night shift', "We left you the easy pile. There isn't an easy pile. Sorry. There's cake.", 'The day shift'],
    ['Walter', "Bishop to c4. It snowed on the board. I've brushed it off, and I think everything is back where it was.", 'Ida']
  ],
  'w04-2': [
    ['The garden at number 7', "I have been sorted. They had me under toys, then tools, then cheese. Nobody asked.", 'The gnome'],
    ['Whoever sent this parcel', "It has been going round on belt six for eleven years. We've grown fond of it. May we keep it?", 'Belt six'],
    ['The sorting works', "Which letter do you file complaints under? I've sent nine, and I would like to come and see them.", 'Mrs Pell']
  ],
  'w04-3': [
    ['Gran', "I got the job! I push the green button. There's a red button too, but nobody will tell me what it does.", 'June'],
    ['June, at the works', "Leave the red one alone, dear. Your grandfather pushed it once. That's why there's a lake.", 'Gran'],
    ['Mum and Dad', "Camp is good. We made a raft. We need a new tent, because the tent is the sail now.", 'Toby']
  ],
  'w05-1': [
    ['The lighthouse', "Could you not shine it into our bedroom? It's every nine seconds. My husband has started waving back.", 'The cottage'],
    ['The cottage', "I saw him! It was the best part of the night. I'll hang a curtain on your side. I'll miss him.", 'The lighthouse'],
    ['The garden at number 7', "I found a fish. It wasn't what I'd hoped. It looked at me, and then it went and told the others.", 'The gnome']
  ],
  'w05-2': [
    ['Ida', "Bishop to g4. I bet you didn't see that coming. The way this post works, I bet you never will.", 'Walter'],
    ['The night train guard', "It's for you. It was always for you. Bring your own butter.", 'The baker'],
    ['The fish market', "I ordered one crab. One. It has opened the door to the others.", 'A kitchen by the sea']
  ],
  'w05-3': [
    ['Whoever finds this bottle', "I'm not lost or anything. I'm on the pier. It's a nice evening, and there was nobody to tell.", 'Old Pete'],
    ['The harbour post office', "I have put this one in a bottle. I'm told it can't be any slower.", 'Mrs Pell'],
    ['Mum and Dad', "The raft went further than we planned. Everyone here is very nice. What is our address?", 'Toby']
  ],
  'w06-1': [
    ['The ski school', "You told me to lean forward. You never said a word about the barn.", 'Bed four, the clinic'],
    ['Walter', "Knight to c3. The goat got in after all. If a chewed pawn turns up in the post, that one is yours.", 'Ida'],
    ['The garden at number 7', "Nobody told me about snow. For two days I was a small hill. A robin sat on me. They were good days.", 'The gnome']
  ],
  'w06-2': [
    ['The hut across the valley', "When your lamp goes on, I know you're home. So I put mine on. That's all. It's a good arrangement.", 'The other hut'],
    ['The summit post office', "I came up here in person. There is a box and there is a goat. The goat has eaten the form.", 'Mrs Pell'],
    ['Me, next winter', "If you are reading this, you went up there again. Put your hat on.", 'Me, last winter']
  ],
  'w06-3': [
    ['The whole valley', "Sorry about the noise. I sneezed.", 'The hut at the top'],
    ['The baker', "They've put me on the mountain line until spring. There's no bakery up here. There's a cow. It isn't the same.", 'The guard'],
    ['Mum and Dad', "We're on a mountain now. A lady with a goat gave us soup and beat all of us at chess.", 'Toby']
  ],
  'w07-1': [
    ['The farm up the hill', "Thank you for the washing. It came over at about noon, all of it. The blue shirt fits.", 'The farm down the hill'],
    ['The garden at number 7', "They've put me on a roof to show which way the wind blows. It blows from the front.", 'The gnome'],
    ['The school', "Anna was late because of the wind. Tomorrow she may be very early because of the wind.", "Anna's father"]
  ],
  'w07-2': [
    ['Ida', "Pawn to g6. The wind moved it, not me, but I looked at it for a while and I think the wind is right.", 'Walter'],
    ['The guard, mountain line', "The miller let me tie a lamp to the big sail. When you see it going round, that's me saying good night.", 'The baker'],
    ['The miller', "The flour is perfect. The cat that came in the sack is perfect too. Do you want her back? Please say no.", 'The school kitchen']
  ],
  'w07-3': [
    ['The post office', "Your letter came at last! I saw it quite clearly as it went over the roof.", 'Mrs Pell'],
    ['The weather office', "You said breezy. I am writing this in a tree.", 'A farmer'],
    ['Mum and Dad', "We built a kite. It's a very good one. Can you see us? We can see you.", 'Toby']
  ],
  'w08-1': [
    ['Mother', "The train is late, so don't keep the soup warm. No, do. I'll be there by morning.", 'Joseph, 1931'],
    ['The girl in the red scarf', "I wrote this on the tram, and then you got off. I'll post it anyway. You never know.", 'The tram, 1952'],
    ['The garden at number 7', "It's dark here, and nobody has written to any of us. We tell each other stories. The teapot has been to sea twice.", 'The gnome']
  ],
  'w08-2': [
    ['Walter', "Knight takes e5. Yes, that leaves my queen all on her own. Have a good look, Walter. Take your time.", 'Ida'],
    ['The dead letter office', "I think you have all my letters. Good. Then somebody has read them at least. How was the one with the goat?", 'Mrs Pell'],
    ['My brother', "I'm sorry about the bicycle. I've been sorry since we were nine. I thought I'd better write it down.", 'Your brother']
  ],
  'w08-3': [
    ['Father Christmas', "I know it's July. I wanted to be first.", 'Lotte, aged 5'],
    ['Whoever comes down here', "I've looked after these for forty years, and I've read them all. Nearly every one says the same thing. It says come home.", 'The night clerk'],
    ['The baker', "I can see it from the pass. It goes round eleven times a minute. I count until I'm asleep.", 'The guard']
  ],
  'w09-1': [
    ['The pilot', "When you go over our house, please do the thing with the wings. You did it for my brother and he won't stop talking about it.", 'Kate, the red roof'],
    ['The garden at number 7', "I can see the whole road from up here. You're the green one. I had forgotten how green.", 'The gnome'],
    ['Seat 3', "The captain is sorry about the bump. It was a goose. The goose is also sorry.", 'The crew']
  ],
  'w09-2': [
    ['Ida', "Bishop takes queen! Ida, are you all right up there? Are you eating properly?", 'Walter'],
    ['Mum and Dad', "An airship gave us a lift. We'll be home on Sunday. Please can there be pancakes?", 'Toby'],
    ['The airship company', "One of your sandbags came through the greenhouse. I've planted tomatoes in it. No hard feelings.", 'The greenhouse']
  ],
  'w09-3': [
    ['The air mail office', "I'm not angry any more. I've seen the sea, two mountains and an airship. I had never left my street before you lost my letter.", 'Mrs Pell'],
    ['The guard', "The spring timetable is out. You're back on the four o'clock. I have bought a second chair.", 'The baker'],
    ['The cloud over my house', "Nobody else will take this up with you, so I will. It has been a week.", 'A man with washing']
  ],
  'w10-1': [
    ['Counter four', "I've been number 73 since Tuesday. I'm not complaining. Number 74 and I are getting married.", 'Number 73'],
    ['Walter', "Bishop takes f7, check. King to e7, he has nowhere else to go. Knight to d5. Mate. Again next year? I'll bring the goat.", 'Ida'],
    ['All customers', "Please take a number. We have run out of numbers. Please take a chair.", 'The counter']
  ],
  'w10-2': [
    ['Room 12', "To get form A you need form B. To get form B you need form A. We're very proud of this one.", 'Room 12, other door'],
    ['Mrs Pell', "Dear madam, we found your letter. It was behind the radiator all along. It says eggs, milk, string.", 'Head Office'],
    ['The whole route', "We're opening on Sundays from now on. Come for breakfast. Bring your own butter.", 'The baker and the guard']
  ],
  'w10-3': [
    ['The garden at number 7', "I've seen the lot. Keep my place by the pond. And put a fish in it, would you? I know what to say to it now.", 'The gnome'],
    ['Toby', "Pancakes are on the table. So is a bill from an airship. Welcome home. We need to talk.", 'Mum and Dad'],
    ['Whoever has this desk next', "I ran the post from up here for thirty years and never saw one letter arrive. Go down and look, now and then.", 'The one before you']
  ]
};

// Two at the front that are not lying about in any level: the one in his hand the
// whole way, open once he has handed it over, and one that is only written when
// every other letter has got where it was going.
var LETTERS_OWN = [
  ['Whoever runs the post', "Dear whoever, thank you for always coming. Even when it rains, and even when the dog's out. He only wants to play.", 'Love, the girl at number 9'],
  ['The carrier', "They all came. Every one. Some were forty years late, and nobody minds. There's a long table out on the avenue on Sunday. One of the chairs is yours.", 'Everybody on the route']
];

// i is a level's place in the order of play, n the letter's place on its page.
function lettersIn(i) { var r = campaignRoute()[i]; return r ? campaignLetters(r.id) + (i === 0 ? 2 : 0) : 0; }
function lettersHas(i, n) {
  if (!Save.d) return false;
  if (i === 0) { if (n === 0) return !!Save.d.finished; if (n === 1) { var q = lettersCount(); return q.all > 0 && q.got >= q.all; } n -= 2; }
  return saveLetterHas(campaignRoute()[i].id, n);
}
function lettersOf(i, n) {
  if (i === 0) { if (n < 2) return LETTERS_OWN[n]; n -= 2; }
  var L = LETTERS[campaignRoute()[i].id];
  return (L && L[n]) || ['Somebody', 'The rain got at this one.', 'Somebody'];
}
function lettersCount() {
  var R = campaignRoute(), o = { got: 0, all: 0 };
  for (var i = 0; i < R.length; i++) { var d = Save.d && Save.d.levels[R[i].id], n = campaignLetters(R[i].id); o.all += n; if (d) o.got += Math.min(n, saveBits(d.letters)); }
  return o;
}
// The first one he has and has not read, or null. Read ones are kept as bits in Save.d.read, by level.
function lettersNew() {
  if (!Save.d) return null;
  var R = campaignRoute();
  for (var i = 0; i < R.length; i++) for (var n = 0, m = lettersIn(i); n < m; n++) if (lettersHas(i, n) && !(Save.d.read[R[i].id] >> n & 1)) return { i: i, n: n };
  return null;
}

// --- the book ------------------------------------------------------------------------
// One letter on the table at a time. Left and right go through them, up and down a
// level at a time, over every level he may walk into. What he has not found yet is
// an empty place on the table, so he knows which level it is still lying in.
Screens.letters = {
  open: function () {
    mapBuild();
    this.t = 0; this.in = 99; this.dir = 1;
    var u = lettersNew(), n;
    this.i = u ? u.i : Flow.stop; this.n = u ? u.n : 0;
    if (!u) for (n = lettersIn(this.i) - 1; n >= 0; n--) if (lettersHas(this.i, n)) this.n = n;
    if (!lettersIn(this.i)) { this.i = 0; this.n = 0; }
    this.lay();
  },
  // The letter on the table, and its words broken into lines.
  lay: function () {
    this.has = lettersHas(this.i, this.n); this.lines = null; this.count = lettersCount();
    if (this.has && Save.d) {
      var id = campaignRoute()[this.i].id, was = Save.d.read[id] | 0, now = was | 1 << this.n;
      if (now !== was) { Save.d.read[id] = now; saveTouch(); }
    }
  },
  turn: function (d, level) {
    var R = campaignRoute(), i = this.i, n = this.n, k;
    if (level) { n = d > 0 ? 99 : -1; }
    else n += d;
    if (n < 0 || n >= lettersIn(i)) {
      for (k = 0; k < R.length; k++) { i = (i + d + R.length) % R.length; if (campaignOpen(i) && lettersIn(i)) break; }
      n = d < 0 && !level ? lettersIn(i) - 1 : 0;
    }
    if (i === this.i && n === this.n) return;
    this.i = i; this.n = n; this.dir = d; this.in = 0;
    sfx('tallyTick'); this.lay();
  },
  step: function () {
    this.t++; if (this.in < 99) this.in++;
    if (UI.tap === UI_BACK) UI.q[UI.n++] = 'back';
    else if (UI.tap === 70) this.turn(-1);
    else if (UI.tap === 71) this.turn(1);
    for (var i = 0; i < UI.n; i++) {
      var p = UI.q[i];
      if (p === 'back') { sfx('menu'); Screens.map.fresh = !!lettersNew(); flowBack(); return; }
      if (p === 'right' || p === 'accept') this.turn(1); else if (p === 'left') this.turn(-1);
      else if (p === 'down') this.turn(1, true); else if (p === 'up') this.turn(-1, true);
    }
  },
  draw: function (c) {
    var W = view.w, H = view.h, r = campaignRoute()[this.i], k, x, y, big = Opt.big ? 1 : 0;
    scrTable(c, W, H);
    var head = (r.w + 1) + '-' + (r.n + 1) + ' ' + scrTitle(r.id);
    var il = touchInset('l'), ir = touchInset('r');
    uiHead(c, head, W / 2, 20, 2, W - 370 - il - ir);           // one size for every title, or it jumps as he leafs through
    uiBackButton(c);
    scrFound(c, W - 172 - ir, this.count.got, this.count.all);
    // This level's letters in a row: the ones he has, and the one on the table marked.
    var n = lettersIn(this.i); x = Math.round(W / 2 - n * 20 + 6);
    for (k = 0; k < n; k++) { if (k === this.n) uiRect(c, x + k * 40 - 4, 66, 36, 32, UI_C.gold); uiPip(c, x + k * 40, 70, 4, lettersHas(this.i, k)); }
    // The sheet slides in from the side it was turned from.
    var w = Math.min(740, W - 150 - il - ir), ease = Math.max(0, 1 - this.in / 11), h, S = 3 + big, L = lettersOf(this.i, this.n);
    if (this.has && (!this.lines || this.lw !== w)) {                 // new, or he has turned the phone
      this.lw = w;
      for (;; S--) { this.lines = uiWrap(L[1], S, w - 76); if (S === 2 || this.lines.length * S * 11 <= 216) break; }
      this.S = S;
    }
    h = this.has ? Math.max(236, 148 + this.lines.length * this.S * 11) : 236;
    x = Math.round((W + il - ir - w) / 2 + this.dir * ease * ease * 90); y = Math.round(104 + Math.max(0, (H - 104 - 34 - h) / 2));
    if (this.has) this.sheet(c, x, y, w, h, L, r.w);
    else this.gap(c, x, y, w, h);
    this.arrow(c, 70, 10 + il, H / 2 + 20, '<'); this.arrow(c, 71, W - 62 - ir, H / 2 + 20, '>');
    uiHint(c, '', 'BACK');
  },
  arrow: function (c, id, x, y, s) {
    uiPanel(c, x, y - 30, 52, 60, ''); uiText(c, s, x + 26, y + 11, 4, UI_C.gold, 'center'); uiHot(id, x - 10, y - 90, 72, 180);
  },
  sheet: function (c, x, y, w, h, L, world) {
    var i, S = this.S, sw = 86, q = x + w - sw - 26, z = y + 16;
    c.globalAlpha = 0.4; c.fillStyle = '#0c0604'; c.fillRect(x + 8, y + 10, w, h); c.globalAlpha = 1;
    uiRect(c, x, y, w, h, '#cbbd9d'); uiRect(c, x, y, w - 2, h - 2, '#fbf4e2');
    uiRect(c, x + 2, y + Math.round(h / 2), w - 6, 2, '#eee2c6');                                  // where it was folded
    // The stamp in its corner, with the world it was found in, and the postmark run over it.
    scrStamp(c, q, z, sw, 56, world, true);
    var to = L[0], T = uiSize(to, 3, w - 38 - 180);
    uiText(c, to, x + 38, y + 58, T, UI_C.rust);
    uiRect(c, x + 38, y + 68, Math.min(w - 38 - 180, uiTextW(to, T)), 2, '#d9b48c');
    for (i = 0; i < this.lines.length; i++) uiText(c, this.lines[i], x + 38, y + 96 + (i + 0.5) * S * 11, S, UI_C.cardInk);
    uiText(c, L[2], x + w - 38, y + h - 26, uiSize(L[2], 3, w - 76), UI_C.rust, 'right');
  },
  // Nothing here yet: the place where it will lie.
  gap: function (c, x, y, w, h) {
    var i, own = this.i === 0 && this.n < 2, a = own ? (this.n ? 'NOT WRITTEN YET' : 'SEALED') : 'STILL OUT THERE', col = '#2c1408';
    c.globalAlpha = 0.35; uiRect(c, x, y, w, h, '#1c0c04'); c.globalAlpha = 1;
    for (i = 0; i < w; i += 20) { uiRect(c, x + i, y, 12, 4, col); uiRect(c, x + i, y + h - 4, 12, 4, col); }
    for (i = 0; i < h; i += 20) { uiRect(c, x, y + i, 4, 12, col); uiRect(c, x + w - 4, y + i, 4, 12, col); }
    if (own && !this.n) uiEnvelope(c, x + w / 2 - 44, y + 42, 8);
    uiTextS(c, a, x + w / 2, y + (own && !this.n ? 162 : 116), 4, UI_C.gold, 'center');
    var b = own ? (this.n ? 'IT NEEDS ALL THE OTHERS FIRST.' : 'IT IS NOT ADDRESSED TO YOU.') : 'IT IS IN THIS LEVEL SOMEWHERE.';
    uiTextS(c, b, x + w / 2, y + (own && !this.n ? 200 : 158), uiSize(b, 3, w - 40), UI_C.tan, 'center');
  }
};
