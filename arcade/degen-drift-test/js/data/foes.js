// DEGEN DRIFT: the seven foes (12-01, ruling 55; Evrtek: "Each duel needs to have a character ... with a cool name"), one on
// the last map of each world, racing for slips: the player's most valuable car against the foe's own. Pure data (no DOM, no
// imports): data/cars.js makes the seven one-off cars from it, js/duel/duel.js the duels, js/duel/slips.js the stakes,
// js/duel/foeart.js the pictures. Each is optional (12-01 later, Evrtek: "Boss fights are optional"; they guarded the next world
// in 1.2.0); beating the last one, with the other six beaten, wins the game.
//   id       its key in a save (slips.won) and the name of its art: art/foes/<id>-hero.webp (a cut-out on nothing),
//            art/foes/<id>-portrait.webp, art/rivals/tag-<id>.svg. art says which of the two are in (Portero draws them;
//            until then foeart.js draws a stand-in)
//   who      the name; title: what it is called behind its back (the slab over the name); line: its one shout (the intro); card: how it drives (the course card); out: what it says
//            with its keys in your hand, and with yours in its own
//   floor    the least a stake may be worth (credits: the car's price and everything fitted to it): 55% of what the foe's own car
//            counts for, so it is a real risk; and never more than the foe before's car counts for, so a car won is a stake for the
//            next (tools/test/slips.mjs proves every floor can be reached by a player who has just lost the lot)
//   step     its row in STAIRS below: how hard it drives (12-02; before, each foe carried its own pace, mistakes and vmax)
//   angle    how much angle it holds in a slide (its style, not its difficulty)
//   car      the one-off. body: whose body it wears; base: whose engine, tune and parts it has (default the body's);
//            rating: [stock, full]; fitted: the parts it comes with; bonus: what no shop sells (garage.js deriveTune);
//            look: paint and the rest; plate: the words on its tail; price: what the bare car counts for; sale: what it
//            sells for, whatever is fitted (a trophy, never a payday)

// THE STAIRCASE (12-02; Evrtek after 1.2.4: "the first boss fight is way too hard. even with an experienced player running a
// $23,000 ride, I lost horribly. All the fights should be staggered on difficulty"). How hard each foe drives, one row a step,
// in the order you meet them, and nothing else sets it. Every foe drives its own one-off with the same hands (js/duel/rival.js);
// a step only says how hard those hands push. No rubber band on any step: a foe never speeds up because you are behind or eases
// off because you are ahead, and both cars have the same physics. In 1.2.4 every foe drove at 85-103% of the hands' pace,
// as fast as the stand-ins (the foe's own hands too), and a person laps a foe's road 15-25% slower than those hands.
//   pace      how hard it drives, as a share of what its hands can do (1: on the limit, as every foe drove in 1.2.4): the speed
//             it takes a bend at, and the share of the throttle it uses out of the bends and down the straights. It keeps
//             to it: over its pace in a bend it lifts and brushes the brake, so an easy foe grips round where a hard one slides
//   mistakes  the chance, at each bend, that it gets that bend wrong: runs wide, lifts mid-corner, or turns in late on grip
//   top       km/h, as fast as it cares to go down a straight (null: as fast as its car goes)
//   wins      (the comment after each row) what people win against it in %, measured by tools/duels.mjs, 80 duels each, in the
//             car a player has when this foe comes up: new (a new player's thumb), average (from a new player to a practised
//             one: the stand-in the targets are for, and tools/economy.mjs's WIN.average), skilled (the economy's prodigy)
// Read the staircase in the wins, not in the pace: a pace is a share of the foe's own hands in its own one-off on its own road,
// and the roads ask different things of a person (a new player drives CLOUDBREAK CROWN as the hands do at 0.66 of their pace,
// SAWBLADE DROP at 0.77: tools/duels.mjs measures it every run), so HALO at 0.69 is a harder fight than TIMBER at 0.79. Steps 6
// and 7 drive cleaner, not faster: RIM OF FIRE's walls punish LARRY past 0.85 (at 0.86 he is passed early in leg 2 and the
// average player wins 75%, measured 12-02), so his last step is fewer mistakes.
// 12-06 (ruling 74, Evrtek on 1.3.0: MAMA TSUNAMI "too easy", "ahead by 400 meters"; the chase leg "really easy to get past
// them"): the 12-02 rows were set for the average stand-in, so a practised player (the skilled stand-in, who finished 415 m
// ahead of MAMA) won every fight by hundreds of metres, and their gas was their pace (MAMA at 0.63 used 63% of her throttle out
// of every bend). These rows are set for the skilled stand-in (a practised player: Evrtek), so each foe races it close: full
// throttle out of the bends, and a pace that leaves it a lead-leg gap at the line of 30-80 m, where 1.3.0's were 200-415 m.
// The price is the rest of the field: a new player wins almost none of these, the average stand-in a quarter at MAMA and
// less after (the wins below). TUNING.duels.stairs 1 puts the 12-02 rows back (STAIRS_125, below). LARRY: past 0.84 his
// HOT WAX meets RIM OF FIRE's walls (26-31 a lap at THE DEGENERATE's pace), so he is the one foe a skilled player still
// beats by a long way; he fights back through the chase (26 of 40 counts broken). Wins in %, new / average / skilled, 40
// duels each (tools/duels.mjs --gaps, 12-06), and the skilled stand-in's lead-leg gap at the line:
export const STAIRS = [
  { step: 1, pace: 0.84, gas: 1, mistakes: 0.35, top: null }, // MAMA TSUNAMI      0 / 23 / 93   +77 m (1.3.0: 80 / 88 / 100, +415 m)
  { step: 2, pace: 0.9, gas: 1, mistakes: 0.3, top: null }, //  SIDEWINDER        0 /  8 / 75   +46 m (1.3.0: 35 / 80 / 100, +290 m)
  { step: 3, pace: 0.94, gas: 1, mistakes: 0.27, top: null }, // TIMBER            0 / 28 / 73   +49 m (1.3.0: 35 / 68 / 100, +256 m)
  { step: 4, pace: 0.97, gas: 1, mistakes: 0.24, top: null }, // GLITCH            0 / 20 / 60   +28 m (1.3.0: 13 / 60 / 95, +203 m)
  { step: 5, pace: 0.86, gas: 1, mistakes: 0.21, top: null }, // HALO              0 /  3 / 63   +34 m (1.3.0: 25 / 63 / 100, +393 m)
  { step: 6, pace: 0.84, gas: 1, mistakes: 0.02, top: null }, // LAVA LAMP LARRY   0 / 45 / 98  +164 m (1.3.0: 0 / 40 / 98, +156 m)
  { step: 7, pace: 0.98, gas: 1, mistakes: 0.05, top: null }, // THE DEGENERATE    5 /  5 / 53   +76 m (1.3.0: 5 / 55 / 95, +376 m)
];
// 12-06: the staircase as 1.2.5 to 1.3.0 had it (above until ruling 74), kept for the before and after (tools/duels.mjs --stairs125)
export const STAIRS_125 = [
  { step: 1, pace: 0.63, mistakes: 0.35, top: null }, { step: 2, pace: 0.71, mistakes: 0.3, top: null }, { step: 3, pace: 0.79, mistakes: 0.27, top: null },
  { step: 4, pace: 0.84, mistakes: 0.24, top: null }, { step: 5, pace: 0.69, mistakes: 0.21, top: null }, { step: 6, pace: 0.85, mistakes: 0.08, top: null },
  { step: 7, pace: 0.82, mistakes: 0.05, top: null },
];
// 12-06 (3) (ruling 76, Evrtek after 1.3.0-store2: "a great player wins but feels like it was competitive"): the foes paced to
// the player (TUNING.duels.match, js/duel/match.js). A row a step: pace, what it drives at against a great player's read
// (TUNING.duels.refRead), set for the skilled stand-in to win about 75-80%; low, what it drives at against an average one's
// (lowRead), set for the average stand-in to win MAMA about 65% falling to a third at THE DEGENERATE (read off tools/duels.mjs
// --pace, the win rates of every stand-in at paces 0.66 to 0.98, 40 duels each); ceil, the fastest its own car goes round its
// own road cleanly, the top of its pace and of the band's push (tools/duels.mjs --ceiling: the foe alone, no mistakes, one lap
// from each slot; past it the wall hits climb and the lap stops getting quicker: HALO 0 hits a lap at 0.88, 4 at 0.90; LARRY 3
// at 0.84, 7.5 at 0.88; THE DEGENERATE 4 at 0.84, 10.5 at 0.88, and 29.5 at the 0.98 the staircase above had it at); mistakes
// as above. LARRY and THE DEGENERATE sit at their ceilings from an average read up: no pace is left in them for a better
// player. LARRY's HOT WAX is the slower car on RIM OF FIRE (83.5 s a lap clean, against 79.6 s for the SERAPH a player brings
// there), so a skilled player still beats him nearly every time. On LAST EXIT the two cars are level clean (163 and 165 s);
// past 0.84 both only find the walls, and the skilled stand-in, at the hands' 1.0, scrapes through them quicker
// (26 hits a lap alone). Wins in % below, new / average / skilled / great, 40 duels each with the band on, and the skilled
// stand-in's lead-leg gap at the line (tools/duels.mjs --gaps, 12-06 (3)):
export const MATCH = [
  { step: 1, pace: 0.85, low: 0.745, ceil: 1, mistakes: 0.35 }, // MAMA TSUNAMI     13 / 68 / 83 / 80   +34 m
  { step: 2, pace: 0.885, low: 0.797, ceil: 1, mistakes: 0.3 }, // SIDEWINDER        8 / 58 / 83 / 93   +32 m
  { step: 3, pace: 0.93, low: 0.848, ceil: 0.98, mistakes: 0.27 }, // TIMBER           20 / 55 / 80 / 75   +51 m
  { step: 4, pace: 0.95, low: 0.868, ceil: 1, mistakes: 0.24 }, // GLITCH           15 / 48 / 80 / 63   +30 m
  { step: 5, pace: 0.835, low: 0.718, ceil: 0.88, mistakes: 0.21 }, // HALO             15 / 40 / 78 / 90   +43 m
  { step: 6, pace: 0.84, low: 0.84, ceil: 0.84, mistakes: 0.02 }, // LAVA LAMP LARRY   8 / 45 / 98 / 100 +164 m
  { step: 7, pace: 0.84, low: 0.84, ceil: 0.84, mistakes: 0.05 }, // THE DEGENERATE    8 / 33 / 80 / 90  +344 m
];
export const FOES = [
  {
    id: 'mama-tsunami', who: 'MAMA TSUNAMI', course: 'blacktide-market', region: 'harbour', c1: '#2ee6d0', c2: '#ff7a3c',
    title: 'BOSS OF THE DOCKS', line: 'I gutted bigger fish before breakfast.', card: 'She takes a corner like a late delivery. Seventy years old and she has never once lifted.',
    out: { lost: "Take her. And eat something, you're skinny.", won: 'Keys on the ice, sweetheart.' },
    floor: 16000, step: 1, angle: 33, art: { hero: true, portrait: true },
    car: { id: 'undertow', name: 'UNDERTOW', body: 'tengu', rating: [46, 78], price: 15650, sale: 4500, plate: 'UNDERTOW',
      blurb: "Mama's delivery sedan. One of one, and it still smells of ice.", feel: 'Heavy, planted, and it pulls like the tide going out.', handling: 'HEAVY PULL',
      look: { paint: '#0b7f78', rim: 'dish', decal: 'spear', glow: '#2ee6d0', smoke: '#bff8ff', decalCol: '#ff9a5c' },
      fitted: { tires: 1, brakes: 1, suspension: 0, diff: 1, angle: 0, weight: 1, exhaust: 1, transmission: 1, engine: 0, induction: 0, nos: 0 }, bonus: { power: 0.2, drift: 0.055, muFront: 0.01, muRear: 0.01, mass: -80 } },
  },
  {
    id: 'sidewinder', who: 'SIDEWINDER', course: 'snakebite-spine', region: 'canyon', c1: '#ffb347', c2: '#c03c7c',
    title: 'MEANEST THING IN THE CANYON', line: "Nice ride. I've got a hook for those keys.", card: 'Smooth, but he scares easy. Lean on him into the coils.',
    out: { lost: "Well, I'll be bit.", won: 'Adios. Enjoy the walk.' },
    floor: 28500, step: 2, angle: 33, art: { hero: true, portrait: true },
    car: { id: 'coldblood', name: 'COLDBLOOD', body: 'vanta', rating: [44, 82], price: 7400, sale: 8000, plate: 'COLDBLOOD',
      blurb: "Sidewinder's straight six. Every part in it came off somebody else's car.", feel: 'Silk until you stand on it. Then it bites and hangs on.', handling: 'BITES BACK',
      look: { paint: '#c03c7c', rim: 'mesh', decal: 'stripes', glow: '#ffb347', smoke: '#ffd9a8', decalCol: '#ffc85a' },
      fitted: { tires: 2, brakes: 2, suspension: 1, diff: 1, angle: 1, weight: 2, exhaust: 1, transmission: 1, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.16, drift: 0.04, mass: -50 } },
  },
  {
    id: 'timber', who: 'TIMBER', course: 'sawblade-drop', region: 'mountain', c1: '#ffcf6a', c2: '#2f8a6a',
    title: 'SEVEN FEET OF BAD NEWS', line: "I knock down trees. You're a twig.", card: 'Big V8, bigger smoke. Brakes late, then falls out of every tooth.',
    out: { lost: 'Huh. Somebody yelled it at me.', won: 'TIMBERRR.' },
    floor: 51500, step: 3, angle: 35, art: { hero: true, portrait: true },
    car: { id: 'widowsaw', name: 'WIDOWSAW', body: 'halberd', rating: [58, 90], price: 21350, sale: 14000, plate: 'WIDOWSAW',
      blurb: "Timber's V8, carved down to the bone. One of one.", feel: 'Comes in late, goes in sideways, leaves a clearing.', handling: 'WILD',
      look: { paint: '#2f8a6a', rim: 'dish', decal: 'stripes', glow: null, smoke: '#e8e4ee', decalCol: '#f0d9a6' },
      fitted: { tires: 3, brakes: 2, suspension: 2, diff: 1, angle: 1, weight: 2, exhaust: 2, transmission: 1, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.16, drift: 0.04, mass: -60 } },
  },
  {
    id: 'glitch', who: 'GLITCH', course: 'feedback-loop', region: 'neon', c1: '#36f2ff', c2: '#ff3fa4',
    title: 'NO FACE. NO SIGNAL.', line: "Smile. You're about to buffer.", card: 'A DJ with a broken screen for a face. Never drops a beat. Drops plenty of cars.',
    out: { lost: 'Rage. Quit.', won: 'Your car has been moved to my folder.' },
    floor: 88000, step: 4, angle: 35, art: { hero: true, portrait: true },
    car: { id: 'dead-pixel', name: 'DEAD PIXEL', body: 'spectre', rating: [70, 98], price: 31750, sale: 24000, plate: 'DEAD PIXEL',
      blurb: "Glitch's twin-turbo. Wired wrong on purpose.", feel: 'It answers before you ask. Do not ask twice.', handling: 'HAIR-TRIGGER',
      look: { paint: '#161a2c', rim: 'mesh', decal: 'spear', glow: '#36f2ff', smoke: '#5fe8ff', decalCol: '#36f2ff' },
      fitted: { tires: 3, brakes: 3, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 2, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.14, drift: 0.04, mass: -60 } },
  },
  {
    id: 'halo', who: 'HALO', course: 'cloudbreak-crown', region: 'summit', c1: '#ffe6a8', c2: '#8a8cff',
    title: 'UNDEFEATED. UNBOTHERED.', line: "Cute car. It'll look better in my garage.", card: 'Fastest on the mountain, and she knows it. She slips once a night. Be there.',
    out: { lost: "That never happened. Here's the key.", won: "Don't cry. It's only everything you had." },
    floor: 137500, step: 5, angle: 36, art: { hero: true, portrait: true },
    car: { id: 'seraph', name: 'SERAPH', body: 'zenith', rating: [84, 106], price: 61000, sale: 38000, plate: 'SERAPH',
      blurb: "Halo's flat six. White gold and very bad intentions.", feel: 'Weightless over the top. Holds any angle you dare and one you did not.', handling: 'WEIGHTLESS',
      look: { paint: '#eceaf6', rim: 'mesh', decal: 'stripes', glow: '#ffe6a8', smoke: '#fff3d0', decalCol: '#e8b84a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 2, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.3, drift: 0.04, mass: -70 } },
  },
  {
    id: 'lava-lamp-larry', who: 'LAVA LAMP LARRY', course: 'rim-of-fire', region: 'caldera', c1: '#ff8a2a', c2: '#b45cff',
    title: 'LAST MAN AT THE DISCO', line: "Baby, I've been sideways since '77.", card: 'The disco king, stuck on one record. He does not race you. He dances you off the road.',
    out: { lost: 'Far out. Painful, but far out.', won: 'Groovy wheels. Mine now.' },
    floor: 203500, step: 6, angle: 34, art: { hero: true, portrait: true },
    car: { id: 'hot-wax', name: 'HOT WAX', body: 'brawler', base: 'warlord', rating: [86, 108], price: 113000, sale: 55000, plate: 'HOT WAX',
      blurb: "Larry's old muscle with a big block where the back seat was. Shag carpet optional. It was not optional.", feel: 'Slow groove in, all the way down, and then the whole floor lights up.', handling: 'SLOW BURN',
      look: { paint: '#ff6a1a', rim: 'dish', decal: 'stripes', glow: '#b45cff', smoke: '#ffb0e8', decalCol: '#ffe14a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 2, exhaust: 2, transmission: 2, engine: 2, induction: 0, nos: 0 }, bonus: { power: 0.2, drift: 0.05, mass: -100 } },
  },
  {
    id: 'the-degenerate', who: 'THE DEGENERATE', course: 'last-exit', region: 'starway', c1: '#ffd36a', c2: '#ff3fa4', boss: true,
    title: 'NOBODY HAS SEEN THE FACE', line: 'You wanted the top. I am the top.', card: 'Everyone who has raced this one has the same view: tail lights, getting smaller.',
    out: { lost: 'Finally. Somebody worth losing to.', won: 'Come back when it hurts less.' },
    floor: 236500, step: 7, angle: 37, art: { hero: true, portrait: true },
    car: { id: 'original-sin', name: 'ORIGINAL SIN', body: 'kestrel', base: 'spectre', rating: [92, 114], price: 139750, sale: 72000, plate: 'ORIGINAL SIN',
      blurb: "The same car everybody starts in. It just never stopped.", feel: 'Light, and lives sideways. You remember this. It remembers you.', handling: 'LIVES SIDEWAYS',
      look: { paint: '#0d0a12', rim: 'mesh', decal: 'spear', glow: '#ffd36a', smoke: '#ffd36a', decalCol: '#ffd36a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 0, nos: 1 }, bonus: { power: 0.4, top: 30, muFront: 0.03, muRear: 0.04, drift: 0.06, mass: -130, brake: 0.12 } },
  },
];
export const foeById = (id) => FOES.find((f) => f.id === id) || null;
export const foeOn = (courseId) => FOES.find((f) => f.course === courseId) || null;
export const foeOfCar = (carId) => FOES.find((f) => f.car.id === carId) || null;
export const BOSS = FOES.find((f) => f.boss);
