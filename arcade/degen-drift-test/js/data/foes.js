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
//   pace, angle, mistakes, vmax (km/h): as js/duel/duel.js and rival.js read them (12-01, ruling 63: retuned for the duel by
//            distance, tools/duels.mjs; the outright margin each had went with the drift scoring: clear-away is one measured
//            rule now, duel.js RULES.clear)
//   car      the one-off. body: whose body it wears; base: whose engine, tune and parts it has (default the body's);
//            rating: [stock, full]; fitted: the parts it comes with; bonus: what no shop sells (garage.js deriveTune);
//            look: paint and the rest; plate: the words on its tail; price: what the bare car counts for; sale: what it
//            sells for, whatever is fitted (a trophy, never a payday)
export const FOES = [
  {
    id: 'mama-tsunami', who: 'MAMA TSUNAMI', course: 'blacktide-market', region: 'harbour', c1: '#2ee6d0', c2: '#ff7a3c',
    title: 'BOSS OF THE DOCKS', line: 'I gutted bigger fish before breakfast.', card: 'She takes a corner like a late delivery. Seventy years old and she has never once lifted.',
    out: { lost: "Take her. And eat something, you're skinny.", won: 'Keys on the ice, sweetheart.' },
    floor: 16000, pace: 0.99, angle: 33, mistakes: 0.08, art: { hero: true, portrait: true },
    car: { id: 'undertow', name: 'UNDERTOW', body: 'tengu', rating: [46, 78], price: 15650, sale: 4500, plate: 'UNDERTOW',
      blurb: "Mama's delivery sedan. One of one, and it still smells of ice.", feel: 'Heavy, planted, and it pulls like the tide going out.',
      look: { paint: '#0b7f78', rim: 'dish', decal: 'spear', glow: '#2ee6d0', smoke: '#bff8ff', decalCol: '#ff9a5c' },
      fitted: { tires: 1, brakes: 1, suspension: 0, diff: 1, angle: 0, weight: 1, exhaust: 1, transmission: 1, engine: 0, induction: 0, nos: 0 }, bonus: { power: 0.2, drift: 0.055, muFront: 0.01, muRear: 0.01, mass: -80 } },
  },
  {
    id: 'sidewinder', who: 'SIDEWINDER', course: 'snakebite-spine', region: 'canyon', c1: '#ffb347', c2: '#c03c7c',
    title: 'MEANEST THING IN THE CANYON', line: "Nice ride. I've got a hook for those keys.", card: 'Smooth, but he scares easy. Lean on him into the coils.',
    out: { lost: "Well, I'll be bit.", won: 'Adios. Enjoy the walk.' },
    floor: 28500, pace: 0.96, angle: 33, mistakes: 0.1, art: { hero: true, portrait: true },
    car: { id: 'coldblood', name: 'COLDBLOOD', body: 'vanta', rating: [44, 82], price: 7400, sale: 8000, plate: 'COLDBLOOD',
      blurb: "Sidewinder's straight six. Every part in it came off somebody else's car.", feel: 'Silk until you stand on it. Then it bites and hangs on.',
      look: { paint: '#c03c7c', rim: 'mesh', decal: 'stripes', glow: '#ffb347', smoke: '#ffd9a8', decalCol: '#ffc85a' },
      fitted: { tires: 2, brakes: 2, suspension: 1, diff: 1, angle: 1, weight: 2, exhaust: 1, transmission: 1, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.16, drift: 0.04, mass: -50 } },
  },
  {
    id: 'timber', who: 'TIMBER', course: 'sawblade-drop', region: 'mountain', c1: '#ffcf6a', c2: '#2f8a6a',
    title: 'SEVEN FEET OF BAD NEWS', line: "I knock down trees. You're a twig.", card: 'Big V8, bigger smoke. Brakes late, then falls out of every tooth.',
    out: { lost: 'Huh. Somebody yelled it at me.', won: 'TIMBERRR.' },
    floor: 51500, pace: 0.93, angle: 35, mistakes: 0.05, art: { hero: true, portrait: true },
    car: { id: 'widowsaw', name: 'WIDOWSAW', body: 'halberd', rating: [58, 90], price: 21350, sale: 14000, plate: 'WIDOWSAW',
      blurb: "Timber's V8, carved down to the bone. One of one.", feel: 'Comes in late, goes in sideways, leaves a clearing.',
      look: { paint: '#2f8a6a', rim: 'dish', decal: 'stripes', glow: null, smoke: '#e8e4ee', decalCol: '#f0d9a6' },
      fitted: { tires: 3, brakes: 2, suspension: 2, diff: 1, angle: 1, weight: 2, exhaust: 2, transmission: 1, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.16, drift: 0.04, mass: -60 } },
  },
  {
    id: 'glitch', who: 'GLITCH', course: 'feedback-loop', region: 'neon', c1: '#36f2ff', c2: '#ff3fa4',
    title: 'NO FACE. NO SIGNAL.', line: "Smile. You're about to buffer.", card: 'A DJ with a broken screen for a face. Never drops a beat. Drops plenty of cars.',
    out: { lost: 'Rage. Quit.', won: 'Your car has been moved to my folder.' },
    floor: 88000, pace: 0.97, angle: 35, mistakes: 0.07, art: { hero: true, portrait: true },
    car: { id: 'dead-pixel', name: 'DEAD PIXEL', body: 'spectre', rating: [70, 98], price: 31750, sale: 24000, plate: 'DEAD PIXEL',
      blurb: "Glitch's twin-turbo. Wired wrong on purpose.", feel: 'It answers before you ask. Do not ask twice.',
      look: { paint: '#161a2c', rim: 'mesh', decal: 'spear', glow: '#36f2ff', smoke: '#5fe8ff', decalCol: '#36f2ff' },
      fitted: { tires: 3, brakes: 3, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 2, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.14, drift: 0.04, mass: -60 } },
  },
  {
    id: 'halo', who: 'HALO', course: 'cloudbreak-crown', region: 'summit', c1: '#ffe6a8', c2: '#8a8cff',
    title: 'UNDEFEATED. UNBOTHERED.', line: "Cute car. It'll look better in my garage.", card: 'Fastest on the mountain, and she knows it. She slips once a night. Be there.',
    out: { lost: "That never happened. Here's the key.", won: "Don't cry. It's only everything you had." },
    floor: 137500, pace: 0.85, angle: 36, mistakes: 0.15, art: { hero: true, portrait: true },
    car: { id: 'seraph', name: 'SERAPH', body: 'zenith', rating: [84, 106], price: 61000, sale: 38000, plate: 'SERAPH',
      blurb: "Halo's flat six. White gold and very bad intentions.", feel: 'Weightless over the top. Holds any angle you dare and one you did not.',
      look: { paint: '#eceaf6', rim: 'mesh', decal: 'stripes', glow: '#ffe6a8', smoke: '#fff3d0', decalCol: '#e8b84a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 2, weight: 2, exhaust: 2, transmission: 2, engine: 1, induction: 0, nos: 0 }, bonus: { power: 0.3, drift: 0.04, mass: -70 } },
  },
  {
    id: 'lava-lamp-larry', who: 'LAVA LAMP LARRY', course: 'rim-of-fire', region: 'caldera', c1: '#ff8a2a', c2: '#b45cff',
    title: 'LAST MAN AT THE DISCO', line: "Baby, I've been sideways since '77.", card: 'The disco king, stuck on one record. He does not race you. He dances you off the road.',
    out: { lost: 'Far out. Painful, but far out.', won: 'Groovy wheels. Mine now.' },
    floor: 203500, pace: 1.03, angle: 34, mistakes: 0.02, art: { hero: true, portrait: true },
    car: { id: 'hot-wax', name: 'HOT WAX', body: 'brawler', base: 'warlord', rating: [86, 108], price: 113000, sale: 55000, plate: 'HOT WAX',
      blurb: "Larry's old muscle with a big block where the back seat was. Shag carpet optional. It was not optional.", feel: 'Slow groove in, all the way down, and then the whole floor lights up.',
      look: { paint: '#ff6a1a', rim: 'dish', decal: 'stripes', glow: '#b45cff', smoke: '#ffb0e8', decalCol: '#ffe14a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 2, exhaust: 2, transmission: 2, engine: 2, induction: 0, nos: 0 }, bonus: { power: 0.2, drift: 0.05, mass: -100 } },
  },
  {
    id: 'the-degenerate', who: 'THE DEGENERATE', course: 'last-exit', region: 'starway', c1: '#ffd36a', c2: '#ff3fa4', boss: true,
    title: 'NOBODY HAS SEEN THE FACE', line: 'You wanted the top. I am the top.', card: 'Everyone who has raced this one has the same view: tail lights, getting smaller.',
    out: { lost: 'Finally. Somebody worth losing to.', won: 'Come back when it hurts less.' },
    floor: 236500, pace: 0.9, angle: 37, mistakes: 0.12, vmax: 100, art: { hero: true, portrait: true },
    car: { id: 'original-sin', name: 'ORIGINAL SIN', body: 'kestrel', base: 'spectre', rating: [92, 114], price: 139750, sale: 72000, plate: 'ORIGINAL SIN',
      blurb: "The same car everybody starts in. It just never stopped.", feel: 'Light, and lives sideways. You remember this. It remembers you.',
      look: { paint: '#0d0a12', rim: 'mesh', decal: 'spear', glow: '#ffd36a', smoke: '#ffd36a', decalCol: '#ffd36a' },
      fitted: { tires: 4, brakes: 3, suspension: 2, diff: 2, angle: 3, weight: 3, exhaust: 2, transmission: 2, engine: 3, induction: 0, nos: 1 }, bonus: { power: 0.4, top: 30, muFront: 0.03, muRear: 0.04, drift: 0.06, mass: -130, brake: 0.12 } },
  },
];
export const foeById = (id) => FOES.find((f) => f.id === id) || null;
export const foeOn = (courseId) => FOES.find((f) => f.course === courseId) || null;
export const foeOfCar = (carId) => FOES.find((f) => f.car.id === carId) || null;
export const BOSS = FOES.find((f) => f.boss);
