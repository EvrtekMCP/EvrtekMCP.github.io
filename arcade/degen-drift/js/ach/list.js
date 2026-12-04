// DEGEN DRIFT: the hundred achievements (Evrtek 11-30: "I want to see 100 achievements so players have something to work for to
// have said they've 100%'d the game"). Pure data, no imports: js/ach/engine.js measures them, js/ach/icons.js draws them (an icon
// for every id), js/ach/screen.js shows them, tools/test/ach.mjs proves there are exactly 100 and that every one can be earned.
//   [ id, category, tier, name, goal, how, n, hint ]
//   tier  1 bronze, 2 silver, 3 gold, 4 DEGENERATE (about a third each of the first two, the rest hard)
//   goal  what to do, in a few words (shown once tapped; a hidden one's only once earned)
//   how   what is measured (engine.js MEASURES; 't:key' is a counter of the career's, js/career.js); n: how much of it earns it
//   hint  makes it hidden: a lock and these two words until it is earned
// The rules they keep: none needs a date, a streak of days or luck alone; none is lost for good by a choice (a class, a starter, a car
// sold or lost, a foe already beaten): what only a stake could do, a rematch can do too. A new one goes at the end of its group.
// 12-03 (ruling 67, the new-player review's achievement table): goals in plain words, the currency named, the worlds' names cased
const A = (id, cat, tier, name, goal, how, n = 1, hint = null) => ({ id, cat, tier, name, goal, how, n, hint });

export const CATS = [
  { id: 'road', name: 'Road' }, { id: 'stars', name: 'Stars' }, { id: 'skill', name: 'Skill' }, { id: 'speed', name: 'Speed' },
  { id: 'slips', name: 'Slips' }, { id: 'garage', name: 'Garage' }, { id: 'odd', name: 'Odd' },
];
export const TIER_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD', 'DEGENERATE'];
// what one pays, once (credits, by tier): 22,000 in all, under 3% of what the average player earns by level 100 (tools/economy.mjs)
export const PAY = [0, 50, 150, 400, 1000];

export const LIST = [
  // the road
  A('first-run', 'road', 1, 'OUT OF THE LOT', 'Finish a race', 'runs', 1),
  A('open-canyon', 'road', 1, 'SUNBURN', 'Unlock Canyon', 'open:canyon', 1),
  A('open-mountain', 'road', 1, 'CABIN FEVER', 'Unlock Mountain Pass', 'open:mountain', 1),
  A('open-neon', 'road', 2, 'BRIGHT LIGHTS', 'Unlock Neon City', 'open:neon', 1),
  A('open-summit', 'road', 2, 'NOSEBLEED SEATS', 'Unlock Summit', 'open:summit', 1),
  A('open-caldera', 'road', 3, 'FLOOR IS LAVA', 'Unlock Caldera', 'open:caldera', 1),
  A('open-starway', 'road', 3, 'OFF THE MAP', 'Unlock Starway', 'open:starway', 1),
  A('all-courses', 'road', 3, 'SEEN IT ALL', 'Finish all 28 courses', 'courses', 28),
  A('level-10', 'road', 1, 'BAD INFLUENCE', 'Reach level 10', 'level', 10),
  A('level-25', 'road', 1, 'KNOWN PROBLEM', 'Reach level 25', 'level', 25),
  A('level-50', 'road', 2, 'HALFWAY GONE', 'Reach level 50', 'level', 50),
  A('level-75', 'road', 3, 'NO GOING BACK', 'Reach level 75', 'level', 75),
  A('level-100', 'road', 4, 'PEAK DEGEN', 'Reach level 100', 'level', 100),
  A('km-42', 'road', 1, 'MARATHON', 'Drive 42 km', 'km', 42),
  A('km-500', 'road', 3, 'OIL CHANGE DUE', 'Drive 500 km', 'km', 500),
  A('drift-hour', 'road', 2, 'SIDEWAYS HOUR', 'Drift for 60 minutes', 'driftMin', 60),
  // stars
  A('star-1', 'stars', 1, 'GOLD STAR', 'Earn a star', 'stars', 1),
  A('three-1', 'stars', 1, "TEACHER'S PET", 'Three stars on a course', 'three', 1),
  A('stars-harbour', 'stars', 2, 'DOCK BOSS', '12 stars in Harbour', 'region:harbour', 12),
  A('stars-canyon', 'stars', 2, 'DIRT ROYALTY', '12 stars in Canyon', 'region:canyon', 12),
  A('stars-mountain', 'stars', 2, 'OLD GROWTH', '12 stars in Mountain Pass', 'region:mountain', 12),
  A('stars-neon', 'stars', 2, 'HEADLINER', '12 stars in Neon City', 'region:neon', 12),
  A('stars-summit', 'stars', 3, 'TOP OF THE WORLD', '12 stars in Summit', 'region:summit', 12),
  A('stars-caldera', 'stars', 3, 'HOT HANDS', '12 stars in Caldera', 'region:caldera', 12),
  A('stars-starway', 'stars', 3, 'STARGAZER', '12 stars in Starway', 'region:starway', 12),
  A('stars-all', 'stars', 4, 'CONSTELLATION', 'All 84 stars', 'stars', 84),
  A('deg-1', 'stars', 2, 'ONE OF US', 'Beat a DEGENERATE line', 'deg', 1),
  A('deg-worlds', 'stars', 3, 'WORLD TOUR', 'DEGENERATE in all seven worlds', 'degWorlds', 7),
  A('deg-all', 'stars', 4, 'LOST CAUSE', 'DEGENERATE on all 28 courses', 'deg', 28),
  // skill
  A('mult-5', 'skill', 1, 'TAKE FIVE', 'Reach a ×5 multiplier', 't:maxMult', 5),
  A('mult-10', 'skill', 2, 'TEN OUT OF TEN', 'Hit the ×10 cap', 't:maxMult', 10),
  A('chain-10', 'skill', 1, 'DAISY CHAIN', 'Bank a 10,000 chain', 't:bestChain', 10000),
  A('chain-30', 'skill', 2, 'CHAIN LETTER', 'Bank a 30,000 chain', 't:bestChain', 30000),
  A('chain-100', 'skill', 4, 'CHAINSAW', 'Bank a 100,000 chain', 't:bestChain', 100000),
  A('link-3', 'skill', 1, 'HOLDING HANDS', 'Link 3 zones in one chain', 't:chainLinks', 3),
  A('link-8', 'skill', 3, 'UNBROKEN', 'Link 8 zones in one chain', 't:chainLinks', 8),
  A('hold-10', 'skill', 2, 'SWEET TOOTH', 'Hold pink 10 times in a run', 't:holdsRun', 10),
  A('clean-1', 'skill', 1, 'NOT A SCRATCH', 'One run, no wall hit', 't:clean', 1),
  A('clean-25', 'skill', 2, 'SAFE DRIVER', '25 runs, no wall hit', 't:clean', 25),
  A('clean-worlds', 'skill', 3, 'SPOTLESS RECORD', 'No wall hit, in all seven worlds', 'cleanWorlds', 7),
  A('flawless', 'skill', 3, 'SURGICAL', 'Three stars, no wall contact at all', 't:flawless', 1),
  A('kiss-1', 'skill', 1, 'FIRST KISS', 'One wall kiss', 't:kisses', 1),
  A('kiss-3', 'skill', 2, 'PUBLIC AFFECTION', '3 wall kisses in one run', 't:kissRun', 3),
  A('switch-100', 'skill', 1, 'SWITCH HITTER', '100 switchbacks', 't:switches', 100),
  A('row-3', 'skill', 1, 'ZIGZAG', '3 switchbacks down one straight', 't:bestRow', 3),
  A('row-8', 'skill', 3, 'SNAKE CHARMER', '8 switchbacks down one straight', 't:bestRow', 8),
  A('swing-100', 'skill', 2, 'NOTHING STRAIGHT', '100 switchbacks on straights', 't:swings', 100),
  A('drift-600', 'skill', 3, 'LONG STORY', 'One 600 m drift', 't:longDrift', 600),
  // speed
  A('cam-1', 'speed', 1, 'SAY CHEESE', 'Pass a speed camera', 'cams', 1),
  A('cam-beat', 'speed', 1, 'RETAKE', 'Beat your camera best', 't:camBeats', 1),
  A('cam-side', 'speed', 1, 'MY GOOD SIDE', 'Pass a camera sideways', 't:camSlides', 1),
  A('cam-150', 'speed', 2, 'LICENSE PHOTO', '150 km/h at a camera', 'camTop', 150),
  A('cam-200', 'speed', 3, 'LICENSE REVOKED', '200 km/h at a camera', 'camTop', 200),
  A('cam-all', 'speed', 3, 'SURVEILLANCE STATE', 'Pass all 58 cameras', 'camSpots', 58),
  // slips
  A('foe-mama-tsunami', 'slips', 1, 'MARKET CLOSED', 'Beat Mama Tsunami', 'foe:mama-tsunami', 1),
  A('foe-sidewinder', 'slips', 1, 'SHED SKIN', 'Beat Sidewinder', 'foe:sidewinder', 1),
  A('foe-timber', 'slips', 2, 'TIMBER!', 'Beat Timber', 'foe:timber', 1),
  A('foe-glitch', 'slips', 2, 'UNPLUGGED', 'Beat Glitch', 'foe:glitch', 1),
  A('foe-halo', 'slips', 3, 'FALLEN ANGEL', 'Beat Halo', 'foe:halo', 1),
  A('foe-lava-lamp-larry', 'slips', 3, 'LIGHTS OUT', 'Beat Lava Lamp Larry', 'foe:lava-lamp-larry', 1),
  A('foe-the-degenerate', 'slips', 4, 'GRIP IS FOR QUITTERS', 'Beat all seven foes. Win the game.', 'foe:the-degenerate', 1),
  A('stake', 'slips', 1, 'SKIN IN THE GAME', 'Bet your car', 'staked', 1),
  A('duels-20', 'slips', 2, 'REPEAT OFFENDER', 'Win 20 duels', 'duelsWon', 20),
  A('countdown', 'slips', 2, 'FIVE SECOND RULE', 'Pass and hold the lead 5 s', 't:chased', 1),
  A('outright', 'slips', 2, 'SEE YOU LATER', 'Get 100 m clear of a foe', 't:duelClear', 100), // 12-01 (ruling 63): was 'Win a duel outright'; the duel by distance gives you clear-away only in a decider, so it is the gap itself now
  A('decider', 'slips', 2, 'ONE MORE TIME', 'Win a third leg', 't:deciderWon', 1),
  A('min-stake', 'slips', 2, 'MINIMUM BET', 'Win with a car near the minimum', 't:minStake', 1),
  A('underdog', 'slips', 3, 'UNDERDOG', 'Win in the weaker car', 't:underdog', 1),
  A('revenge', 'slips', 2, 'SECOND OPINION', 'Beat a foe who beat you', 't:revenge', 1),
  A('untouched', 'slips', 2, 'NO TOUCHING', 'Win with no contact', 't:untouched', 1),
  A('lose', 'slips', 1, 'HUMBLE PIE', 'Lose a duel', 'lost', 1, 'OUCH, EGO'),
  A('rematch-7', 'slips', 4, 'VICTORY LAP', 'Beat all seven in rematches', 'rematch', 7),
  A('encore', 'slips', 3, 'ENCORE', 'Race on after the ending', 'encore', 1, 'AFTER PARTY'),
  // the garage
  A('own-3', 'garage', 1, 'ILLEGALLY PARKED', 'Own 3 cars', 'cars', 3),
  A('own-6', 'garage', 2, 'HOARDER', 'Own 6 cars', 'cars', 6),
  A('own-12', 'garage', 3, 'DEALER PLATES', 'Own every shop car once', 'shopCars', 12),
  A('part-1', 'garage', 1, 'SOME ASSEMBLY', 'Fit a part', 'parts', 1),
  A('full-1', 'garage', 2, 'NO EMPTY SLOTS', 'Max out a car', 'full', 1),
  A('full-3', 'garage', 3, 'THREE OF A KIND', 'Max out a car of each class', 'full', 3),
  A('look-1', 'garage', 1, 'FRESH COAT', 'Buy a look', 'looks', 1),
  A('look-kit', 'garage', 2, 'FULL OUTFIT', 'Every kind of look on one car', 'lookKit', 5),
  A('tune-1', 'garage', 1, 'TINKERER', 'Change a setup', 'tunes', 1),
  A('spend-250', 'garage', 2, 'MONEY PIT', 'Spend 250,000 credits', 'spent', 250000),
  A('earn-1m', 'garage', 3, 'MILLIONAIRE', 'Earn 1,000,000 credits', 'earned', 1000000),
  A('sell', 'garage', 1, "SELLER'S REMORSE", 'Sell a car', 't:carsSold', 1, 'BYE BYE'),
  A('repair', 'garage', 1, 'BONDO', 'Repair a car', 't:repairs', 1),
  A('classes', 'garage', 1, 'TRY EVERYTHING', 'Race a car of each class', 'classes', 3),
  A('name', 'garage', 1, 'NAME IN LIGHTS', 'Name your garage', 'named', 1),
  A('stock-3', 'garage', 2, 'SHOWROOM SPEC', 'Three stars in a stock car', 't:stock3', 1),
  // oddities
  A('zero', 'odd', 1, 'PARTICIPATION TROPHY', 'Finish with 0 points', 't:zero', 1, 'NOTHING DOING'),
  A('wrong-way', 'odd', 1, 'SCENIC ROUTE', '150 m the wrong way', 't:wrongM', 150, 'ABOUT FACE'),
  A('tail-first', 'odd', 1, 'REVERSE PSYCHOLOGY', '50 m tail first', 't:tailM', 50, 'LOOK BEHIND'),
  A('pinball', 'odd', 1, 'PINBALL', 'Finish with 10 wall hits', 't:wallRun', 10, 'BOING BOING'),
  A('butter', 'odd', 2, 'BUTTERFINGERS', 'A wall hit costs a 10,000 chain', 't:lostMost', 10000, 'OH NO'),
  A('wreck', 'odd', 2, "IT'S FINE", 'Finish with the car under 50%', 't:brokenPct', 51, 'STILL ROLLS'),
  A('brag', 'odd', 1, 'HUMBLE BRAG', 'Share your level', 't:shares', 1, 'TELL THEM'),
  A('sunday', 'odd', 1, 'SUNDAY DRIVER', 'Take 4 minutes on a lap', 't:slowS', 240, 'NO RUSH'),
  A('park', 'odd', 1, 'NICE VIEW', 'Stand still for 20 seconds', 't:parkS', 20, 'STAY PUT'),
  A('brush-10', 'odd', 2, 'WALLFLOWER', '10 wall brushes in one run', 't:brushRun', 10),
  // and the hundredth
  A('all', 'odd', 4, 'COMPLETE DEGENERATE', 'Earn the other 99', 'others', 99),
];
export const LAST = 'all';
export const byId = (id) => LIST.find((a) => a.id === id) || null;
