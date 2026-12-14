// DRIFTLINE: every tuning number in one place. The hidden debug panel (F9, or ?debug) edits these live and can copy
// the result back out as JSON; nothing else in the game hard-codes a feel number.
// Units: metres, seconds, kilograms, newtons, radians unless the name says otherwise (Deg, Kmh).
export const VERSION = '1.3.2-garage1';
// 11-21 (Evrtek: "an on screen notice of what test version we're looking at"): the test build's number, shown with the
// version on the title and in the pause menu (js/ui.js testLabel()). From test v18 the version's last number IS the test
// number (v19 = 0.1.19). `node tools/release.mjs --bump X.Y.Z` sets both: 0.x.N gives N, 1.0.0 and on give null (no
// label, only the title's quiet version line). The release check fails if the two disagree.
export const TEST_BUILD = true;
// 11-27 (4), the share button (js/share.js): the game's one address, the only link a shared level ever carries
export const GAME_URL = 'https://reimertek.com/arcade/degen-drift-13/'; // 12-06: the clean break (1.3.0); the old address forwards here
// 12-03 (ruling 68): the city map (js/city/map.js) in place of the WORLDS cards. 0: the cards stay the way in, as they are,
// until Evrtek approves the map; 1: the map for everyone. On a test build (tools/stage.mjs --test) or the bench on this PC
// (127.0.0.1, localhost) the address can say for that visit: ?city=1 the map, ?city=0 the cards. The live game ignores it.
// A test build with no ?city shows the map (12-04, below).
export const UI_FLAGS = { cityMap: 1, santaHat: 1, xmasTrees: 1 }; // xmasTrees 12-10 (Evrtek): lit trees past the walls (scenery/xmas.js), 0 takes them off; // santaHat 12-10 (Evrtek): the seasonal topper on every car (carhat.js), 0 takes it off; // 12-06: Evrtek, "Let's push the new game live": the map for everyone
export function cityMapOn() {
  try {
    const q = new URLSearchParams(location.search).get('city');
    if (q !== null && (TEST_BUILD != null || /^(127\.0\.0\.1|localhost)$/.test(location.hostname))) return q !== '0';
    // 12-04: the private test link IS the map version, so the map is on there by default: the installed web app opens its
    // manifest's start_url, which drops ?city=1 (Evrtek saw the old cards there). ?city=0 still shows the cards.
    if (TEST_BUILD === true) return true;
  } catch (e) { /* no page: a tool in Node */ }
  return !!UI_FLAGS.cityMap;
}

export const TUNING = {
  car: {
    mass: 1250,              // kg
    wheelbase: 2.55,         // m
    frontWeight: 0.52,       // share of the weight on the front axle at rest
    cgHeight: 0.50,          // m; drives how much weight shifts under throttle and brake
    transferScale: 1.0,      // 0 = no weight transfer, 1 = physical
    halfWidth: 0.92,         // m, for the walls
    halfLength: 2.2,         // m, for the walls
    yawInertiaScale: 1.05,   // yaw inertia = mass * a * b * this
    // engine and gearbox (automatic). Drive force = power / speed, capped by maxDrive.
    powerKW: 235,
    maxDrive: 9800,          // N at the rear wheels, the low-speed cap
    topSpeedKmh: 215,        // a soft limiter
    reverseShare: 0.35,      // reverse power as a share of forward
    wheelInertia: 30,        // kg, the rear wheels' spin-up inertia as a mass at the tread (lower = they flare quicker)
    band: 0,                 // power band: 0 = flat; more = less power low in the revs (a revvy engine)
    bandLo: 0.3, bandHi: 0.75, // where the band starts and where it is all there (share of the redline)
    smokeMul: 1,             // how much smoke this car makes
    idleRpm: 950, redline: 7800, shiftUpRpm: 7200, shiftDownRpm: 3600,
    // 11-19 (2) the launch clutch (car.js gearbox): the revs a standing start holds while the clutch slips (each car
    // its own, about its torque peak: data/cars.js), leaning up launchLean x the wheels' revs until they meet
    launchRpm: 3600, launchLean: 0.26,
    // 11-21: and the bite: from the moment the car is let go the clutch takes up, the revs dipping by launchDip (a share
    // of the launch rpm) until it bites at launchBite s, then climbing with the road; launchDip 0 and launchLean 0.1 are
    // 11-19's held note
    launchBite: 0.6, launchDip: 0.18,
    gears: [3.4, 2.2, 1.6, 1.25, 1.0, 0.82], finalDrive: 3.9, wheelRadius: 0.33,
    // brakes
    brakeForce: 13000,       // N, both axles
    brakeFront: 0.62,        // brake bias to the front
    handbrakeGrip: 0.5,     // the locked rears' sliding friction (share of their grip); it both slows and frees the tail
    // resistance
    drag: 0.42,              // N per (m/s)^2
    rolling: 14,             // N per m/s
  },
  tires: {
    muFront: 1.10, muRear: 1.02,       // peak friction
    peakFrontDeg: 7.5, peakRearDeg: 8.0, // slip angle at peak grip
    slideFront: 0.90, slideRear: 0.80,   // grip left once well past the peak (the slide)
    falloffDeg: 18,                      // how fast grip falls from peak to slide
    peakSlipRatio: 0.12,                 // rear wheelspin (share of road speed) at peak drive grip
    // 11-28 (ruling 44): the drift grip, both axles' grip once the car is sideways (car.js); 1 stock, raised by the parts
    drift: 1,                            // x grip held sideways (tires, diff, suspension, weight: data/upgrades.js fx drift)
    driftFront: 0,                       // + the front's alone (the angle kit's lock lets the fronts work in the slide)
  },
  steer: {
    maxDeg: 34,              // what the stick gives when parked
    highSpeedDeg: 7,         // what the stick gives at speed (the assist adds its own lock on top)
    highSpeedKmh: 45,        // the stick's range halves (toward highSpeedDeg) by this speed
    lockDeg: 52,             // the most the front wheels can turn, stick and assist together
    rate: 4.2,               // how fast keys move the wheel (share of full lock per s)
    returnRate: 6.0,         // how fast it centres when let go
    counterAssist: 0.62,     // 0 = none; 1 = front wheels follow the slide on their own
    counterMaxDeg: 44,       // the most lock the assist may add
    // 11-17 (2) the phone stick's shaping (js/stick.js), off with assist.launchGrip 0
    stickDead: 0.05,         // share of the stick's travel (62 px) that does nothing: a resting thumb's wander
    stickCurve: 1.15,        // 1 = straight; more = the first px of a correction give less (full travel is full lock)
    // 11-25 the steering's grip mode (car.js step; off with assist.straightAid 0): at speed, while no drift is asked for
    gripFromKmh: 40,         // it comes in from this speed...
    gripFullKmh: 90,         // ...and is all there by this one (hairpins and the launch steer as before)
    centreGain: 0.7,         // the wheel's gain near the middle (1 = straight; full lock is always full lock)
    keyGripShare: 0.5,       // the keys turn the wheel at this share of `rate` (a 0.1 s tap is a nudge)
    modeLag: 0.15,           // s: how smoothly it hands back to the old steering when a drift is asked for
  },
  assist: {
    driftHold: 0.8,          // 0 = raw tires only; 1 = the slide's angle follows the target below firmly
    holdMinDeg: 9,           // the hold wakes once the tail is this far out
    holdBaseDeg: 14,         // target angle off the throttle, steering neutral
    holdThrottleDeg: 24,     // added at full throttle
    holdSteerDeg: 14,        // added steering into the bend, taken away counter-steering
    holdK: 28,               // how hard it pulls toward the target (1/s^2)
    holdD: 5.5,              // how much it damps the swing (1/s)
    // 11-28 (ruling 44): the drift drive (car.js): sideways, the power the parts added (and the nitrous) pulls the car on
    driftDrive: 0.35,        // share of that power's force at the speed, on top of the sliding rear tyres' own...
    driftDriveCap: 0.35,     // ...at most this share of their grip
    spinGuard: 0.6,          // 0 = off; the last line: pulls the nose back past guardDeg
    guardDeg: 62,
    yawDamping: 1400,        // N m per rad/s, steadies the tail
    // 12-06 (ruling 74, the 360): past spinFromDeg off its travel with the handbrake held the car is spinning (car.js): the front
    // tyres keep spinFront of their side grip and the yaw damping lets go, so a swing carries on round. spin 0: the car of 1.3.0
    spin: 1, spinFromDeg: 100, spinFront: 0.35,
    spinRate: 280, spinPull: 2, // the wheel held the way it spins keeps it turning toward spinRate deg/s, at spinPull (1/s)
    lowSpeedKmh: 14,         // under this the car steers like a cart (no slides, no jitter)
    // 11-17 (2) launch grip (car.js step): below drift speed a drift is a choice, never an accident from a small touch
    launchGrip: 1,           // 1 = on; 0 = the feel before 11-17 (2) (the tuning panel's switch); no player setting
    gripFullKmh: 50,         // the help is all there up to this speed...
    gripOffKmh: 95,          // ...and gone by this one
    tcSlip: 0.5,              // traction control: the rear wheels' spin held under this share of the peak slip ratio
    kickKmh: 35,             // the asks (a gas stab, a flick, a big steer on the gas) count from this speed up
    kickRise: 0.3,           // s: the gas flat (over 75%) this soon after it was off (under 25%) is a stab...
    kickSteer: 0.35,         // ...with the wheel turned at least this far...
    kickHold: 0.2,           // ...for at least this many s (a key tap of 0.15 s or a 20 px touch never is; a big steer too)
    flickSteer: 0.45,        // a flick: the wheel past this one way, then the other...
    flickGap: 0.7,           // ...within this many s
    powerSteer: 0.6,         // a big steer: from this much wheel (all of it by 0.95), held kickHold s, gas or none
    intentDeg: 8,            // the ask lasts while the slide is past this angle (or the lever is pulled)...
    intentKeep: 1.0,         // ...and this many s after it straightens...
    intentFade: 0.4,         // ...then fades over this many s
    // 11-25 the straight aid (car.js step, Evrtek: "even the slightest tap of the steering wheel can cause you to start a
    // drift/skid"): the launch grip's traction control at every speed while no drift is asked for
    straightAid: 1,          // 1 = on; 0 = the feel before 11-25 (steering and aid; the tuning panel's switch); no player setting
    aidSteer: 0.45,          // it hands over to the player from this much wheel...
    aidSteerOff: 0.75,       // ...and is gone by this much (a big steer is the player's)
    aidSlipDeg: 5,           // it lets go from this much slide...
    aidSlipOffDeg: 10,       // ...and is gone by this much (the slide is the player's)
    aidBiteDeg: 1.5,         // its traction control bites as the rear tyres slip sideways, all there by this angle
    // 11-26 (4) calmer between the sections (car.js step, Evrtek: "How can we make it slightly easier for a normal drive if
    // you're obviously not trying to break the tires loose?"): on the road between the drift zones only (a player's car)
    calm: 1,                 // 1 = on; 0 = the handling of 0.1.23 (the tuning panel's switch); no player setting
    calmBefore: 40,          // m before a zone's entry it is back to the zone's handling...
    calmAfter: 25,           // ...and m past its exit (a link to the next zone keeps today's asks)
    calmRamp: 20,            // m over which it comes in and goes out
    calmKickSteer: 0.35,     // between the zones a stab needs this much wheel (as in a zone: tip 2's half stick is 0.42)...
    calmKickLift: 0.4,       // ...and the gas back within this many s of letting it go (a quick re-press, not a re-tap)
    calmFlickSteer: 0.55,    // a flick: past this much wheel one way, then the other (a key's 0.3 s tap reaches 0.64)...
    calmFlickGap: 0.45,      // ...within this many s
    calmPowerSteer: 0.75,    // a big steer: from this much wheel
    calmAidSteer: 0.6,       // the straight aid hands over from this much wheel...
    calmAidSteerOff: 0.9,    // ...and is gone by this much
    calmAidSlipDeg: 8,       // it lets go from this much slide...
    calmAidSlipOffDeg: 16,   // ...and is gone by this much
    calmTc: 1,               // the catch's traction control (the straight aid's, kept whatever the wheel and the slide)
    calmCatchK: 10,          // the catch: how hard a slide nobody asked for is pulled back (1/s^2)...
    calmCatchD: 2.5,         // ...and its swing damped (1/s)
    calmSteer: 0.5,          // its counter-steer: this share of the slide angle on the front wheels...
    calmSteerMaxDeg: 6,      // ...up to this many degrees
    // 12-02 the straight-line steadiness (car.js step, Evrtek on 1.2.4: "if you want to do the swing back and forth you can
    // but if you want to drive straight that needs be to easier"): a player's car on the road outside the zones
    steady: 1,               // 1 = on; 0 = the handling of 1.2.4 (the tuning panel's slider); no player setting
    steadyBefore: 40,        // m before a zone's entry the zone's own handling is back (the run-in to a corner)...
    steadyAfter: 0,          // ...and m past a zone's exit it begins...
    steadyRamp: 15,          // ...coming in over this many m
    steadyFlickSteer: 0.6,   // a flick there is the wheel past this one way, then the other (a feint; a correction's overshoot is less)
    steadyCounterDeg: 2,     // the wheel turned the way the car slides, past this much slide, is a counter-steer: never an ask there
    steadyCatch: 1,          // the calm catch there too (its numbers: calmCatchK, calmCatchD, calmSteer, calmSteerMaxDeg, calmTc)...
    steadyCatchSteer: 0.5,   // ...handing over from this much wheel into the slide...
    steadyCatchSteerOff: 0.8, // ...gone by this much (a big steer is the player's)
    steadyBigKeep: 0.3,      // s a big steer let go still asks, if the tail comes out under it (the wheel thrown over and back)
    steadyExit: 1,           // the way out: a drift steered out of there on the gas is spent, the hold aims straight...
    steadyExitSteer: 0.25,   // ...the wheel the way the car slides, past this much...
    steadyExitHold: 0.35,    // ...for this many s all told, while the slide stays past steadyExitDeg (the counter-steer is not winning)...
    steadyExitGap: 0.3,      // ...gaps of up to this many s allowed (a key is tapped)...
    steadyExitGas: 0.8,      // ...on the gas past this (a lift and the counter-steer already take a drift out; a switchback on a lift is untouched)
    steadyExitFade: 0.3,     // s the hold takes to aim straight...
    steadyExitDeg: 12,       // ...and under this much slide the ask fades (intentFade), the catch and the traction control back
    steadyExitQuiet: 1.0,    // s after it the flick and the big steer do not ask there (the wheel unwinding is no swing)...
    steadySwingKeep: 1.5,    // ...but a big steer with the wheel still where a flick threw it, up to this many s, does (a swing on the gas)
    // 12-03 the straightaways (track.js findStraightaways, car.js straightaway(); Evrtek on 1.2.5: "during those areas only the
    // handling can be changed slightly to favour controlled driving to make it easier to get the car back under control")
    straightaway: 1,         // 1 = on; 0 = the handling of 1.2.5 (the tuning panel's slider); no player setting
    straightawayMinM: 95,    // m: a gap between two zones this long or longer is a straightaway (the cameras' straight; read when a road is made)
    stIn: 20,                // m past a zone's exit it is all there (from the exit)...
    stOutBefore: 50,         // ...and m before the next zone's entry it is gone (the run-in is drift road again)...
    stOutRamp: 30,           // ...going out over this many m before that
    stExitGas: 0.5,          // the way out (steadyExit) there takes the gas from this (steadyExitGas elsewhere)...
    stExitLift: 0.05,        // ...and a lift, the gas at this or under (part gas between, a swing's, does not)...
    stExitHold: 0.5,         // ...and the counter-steer held this share of steadyExitHold
  },
  wall: {
    restitution: 0.18,       // bounce off the wall
    scrub: 0.86,             // speed kept along the wall per hit
    // 11-19 (Evrtek: "if you graze the wall gently, then I don't want that to be a punishment"): each touch is judged
    // by how fast the corner that meets the wall is closing on it (car.js contactAt); a graze keeps the chain
    grazes: 1,               // 1 = grazes are forgiven; 0 = the rule before 11-19 (any touch past wipeSpeed wipes)
    grazeSpeed: 2.0,         // m/s: the corner closing on the wall slower than this is a graze, faster is a hit
    noseDeg: 8,              // a front corner meeting the wall with the nose turned in past this is a hit at any speed
    grazePay: 0,             // share of the zone's points paid while touching the wall (0: a scrape pays nothing)
    // 11-25 the wall kiss (Evrtek: "If you manage to get your car to touch a wall close to perfectly sideways so the impact
    // is very light, that should not reset your drift, it should count as a wall kiss"): the flank judged on its own speed
    kisses: 1,               // 1 = on; 0 = 11-19's rule (the flank judged at its corner, like every contact)
    kissSpeed: 2.5,          // m/s: the flank's middle closing on the wall slower than this is a WALL KISS (corners: grazeSpeed)
    kissDeg: 12,             // the flank: within noseDeg of parallel, or with the tail end in, within this (the nose: noseDeg)
    kissPay: 1,              // 12-06: 1 = the kiss pays as below; 0 = 11-25's (kissPoints flat, 150 then, to a live chain only)
    kissPoints: 600,         // 12-06: was 150 flat. Points a kiss adds to the chain at the speed factor (scoring.js: x1 at 80 km/h)...
    kissGap: 1.0,            // s: at most one kiss paid in this time...
    kissGapM: 50,            // ...12-06: and at most one each this many m of new road (no tapping along one wall for a living)
    // 12-06 (ruling 74, Evrtek: "achieving a wall brush needs to be worth some serious points ... especially if you can brush the
    // back left fender or the back right fender gently against a wall or just next to the wall ... wall kisses count for
    // something, but maybe a little bit less because you actually hit"). The names, from here on:
    //   WALL BRUSH  drifting with a rear corner inside brushGap of a wall it never touches (car.js rearGap): points by the metre
    //               held, by how close (none at brushGap, all of brushPerM at the wall) and by the speed factor, paid into the
    //               chain as one callout when it ends (scoring.js); a hit before then takes it with the chain
    //   WALL KISS   a light touch while sliding: the flank laid flat (11-25) and now a rear corner under grazeSpeed (rearKiss)
    //   WALL SCRAPE any other forgiven touch (12-03's grey WALL BRUSH: a rear corner, not sliding): the chain kept, nothing paid
    //   WALL HIT    as it was
    rearKiss: 1,             // 1 = a rear corner's light touch while sliding is a kiss; 0 = 1.3.0's (a graze, unpaid)
    kissSlideDeg: 12,        // the slide angle that makes it one (the scoring's minAngleDeg)
    brush: 1,                // 1 = brushes pay; 0 = 1.3.0 (a near miss is nothing)
    brushGap: 0.6,           // m between the tail and the wall that counts, at most
    brushPerM: 90,           // points a metre right at the wall at the speed factor 1 (the sweet spot pays 21)
    brushMinM: 6,            // m: a brush shorter than this is a flick past the wall, and pays nothing
    brushMax: 3000,          // points one brush can pay at most, however long (then it ends and another may start)
    brushGapM: 40,           // m of new road after a brush is paid before the next can start (one long wall is a brush, a gap, a brush: never a living)
    brushGrace: 0.25,        // s the tail may leave the gap (a touch included) and the brush go on
    wipeSpeed: 0.8,          // (grazes 0) m/s into the wall that counts as a touch (wipes the chain)
    scrapeTime: 0.18,        // (grazes 0) s of continuous scraping that also counts as a touch
  },
  scoring: {
    // Evrtek's ruling (11-15, via Dirigent): points only while drifting inside a corner's zone, per second, scaled
    // by speed (and angle, less); leaving a zone opens a link window; reaching the next zone still drifting links and
    // raises the multiplier; the drift ending or the window running out banks it; a wall wipes what is unbanked.
    minAngleDeg: 12,         // slide angle that counts as drifting
    minSpeedKmh: 40,         // 11-28 (ruling 42, "speed pays"): was 28. Under it nothing pays, and held past dropGrace the drift ends
    dropGrace: 0.55,         // s a drift may fall under the angle (a flick through an S) and still be one drift
    // 11-28 (ruling 42, Evrtek: "Speed should factor into the points too"): a zone pays by the METRE drifted in it, not
    // by the second (a slow car spent longer in a zone and the two nearly cancelled: 40 km/h earned 78% of 80), times a
    // speed factor LINEAR in speed: v / speedRefKmh, so 40 km/h pays 50% of 80 over the same zone, 60 75%, 100 125%
    zonePointsPerM: 10.5,    // base points per metre drifted inside a zone at speedRefKmh (233 a second there; tools/starlines.mjs: the lines keep their values)
    sweetMult: 2.0,          // the sweet spot pays this many times the zone
    speedRefKmh: 80,         // speed where the speed factor is 1 (factor = v / ref, linear)
    speedFactorMax: 3.0,     // the cap (240 km/h)
    angleWeight: 0.35,       // angle is the lesser factor: 1 - weight .. 1 + weight across the range below
    angleIdealDeg: 42,
    linkWindow: 2.6,         // s to reach the next zone still drifting
    multStep: 1,             // each link adds this to the multiplier
    // 11-18 (Evrtek's multiplier): while a chain is live, holding the sweet spot and switchbacks raise it too
    // 11-28 (ruling 42): holds and switchbacks count by DISTANCE, so crawling no longer climbs the multiplier faster
    holdM: 20,               // m in the sweet spot without a break (still sliding) for each hold step (was 1 s: 22 m at 80 km/h)...
    holdStep: 1,             // ...which adds this
    holdGrace: 0.15,         // s past the sweet spot's edge that is no break (the time out does not count)
    switchHoldM: 11,         // m a slide must be held one way to count as a drift that way, both sides of a switchback (was 0.5 s: 11 m at 80 km/h)
    switchStep: 1,           // Evrtek 11-18: +1, not +2. A switchback (one way, then the other, each held switchHoldM) adds this
    multCap: 10,             // 11-18: was 6
    wallWipe: 1.0,           // share of the unbanked points a wall takes (1 = all of it, and the multiplier)
    // 11-30 (ruling 52, Evrtek: "we need more to do on straight aways"): each straight is a choice. SPEED CAMERAS (track.js
    // findCameras places them, scoring.js pays, courses/*.js cams holds each one's own speed): the speed at the painted line
    // pays, banked at once, once a run. With cams 0 there are none (and the lines want tools/starlines.mjs --write again)
    cams: 1,                 // 1 = on; 0 = no cameras (nothing in the world, no points)
    camMinGap: 95,           // m: a straight between two zones this long or longer gets a camera...
    camLaunchGap: 120,       // ...and the first straight off the grid from this long
    camMost: 3,              // cameras a course at most (its longest straights)
    camBrake: 10.5,          // m/s^2: a camera stands where a quick car braking this hard (about flat on the pedal) must start
    camLine: 60,             // m before the finish line, for a camera on the straight that ends at it
    // 12-06 (ruling 74, Evrtek: "the same speed seems to pay differently on different levels"): it did. Until 12-06 a camera paid
    // camShare (10%) of the course's DEGENERATE line, split between its cameras, at the camera's own speed (each camera judged
    // against what a quick lap passes IT at), on a steep curve: 140 km/h paid 1,580 at LAST EXIT's third camera and 49,280 at
    // SKYLINE RIDGE's only one. Now one rule everywhere, shown as it pays (142 KM/H +1,420): every km/h pays camPerKmh
    camPerKmh: 10,           // points a km/h at the line, on every camera of every course
    camSlide: 0.3,           // passed at a drift angle (minAngleDeg): this much more on top
    // SWITCHBACKS ON A STRAIGHT: outside the zones each switchback (the same rule: each way held switchHoldM) also pays style
    // points into the live chain and refills the link window; with no chain live it starts one. New road only, and fast
    swings: 1,               // 1 = on; 0 = the rule of 1.0.0 (+1 while a chain is live, and nothing else)
    swingPoints: 20,         // points for the first of a run of them, twice that for the second in a row, and so on...
    swingRowMax: 5,          // ...up to this many times (then each pays that), times the speed and angle factors a zone pays by
    swingKmh: 60,            // under this speed one pays nothing and refills nothing
    swingGapM: 18,           // m of new road (further along than the car has been this run) since the last one paid
    // 12-06 (ruling 74, Evrtek: "switchbacks pay a small amount of points even before the chain is at the full x10"): a switchback
    // in a zone took the +1 and nothing else (worth what the chain holds at the bank, and at x10 nothing at all). Now it also puts
    // switchPoints, times the speed factor, into the chain, and says so
    switchPoints: 50,        // 0 = 1.3.0's (the +1 alone)
    // 12-06 (ruling 74, Evrtek: "if you manage a full 360, that's worth an insane amount of points"): THE 360. The car's heading
    // against the way it is going, counted round through one unbroken spin (scoring.js spinStep): a full turn of it, the car never
    // under spinMinKmh and never hitting a wall, banks spinPoints at once (no chain, no multiplier). A second full turn in the same
    // spin (a 720) pays spinRow times; every turn paid halves what the next pays (so a run of them is worth a few big ones, never
    // a living); spinGapM of new road between two spins
    spins: 1,                // 0 = none (1.3.0)
    spinMinKmh: 20,          // under this, at any moment of it, the spin is over (no spinning on the spot); 12-07: 30 -> 20, a spin bleeds speed
    spinPoints: 10000,       // the first full turn of a run
    spinRow: 3,              // the next turn of the same spin pays this many times what it would alone
    spinTurnsMax: 3,         // turns one spin can pay
    spinGapM: 60,            // m of new road between two paid spins (12-07: 150 -> 60; a spin too soon after the last pays nothing)
    spinCalmDeg: 20, spinCalmS: 0.8, // (spinChain 0) straight again (heading within spinCalmDeg of the travel this long): the spin is over
    // 12-06 (3) (ruling 76, Evrtek: "a 720 doesn't mean you've done a few 360s, you need to do 2 consecutive 360s in short order to call
    // it a 720, and then also a 1080. If you do a legit 720 or 1080, those points need to be pretty big!"): the turns count only through
    // ONE unbroken spin (scoring.js spinStep). It is over when the heading turns slower than spinStallDps for more than spinStallS, or
    // turns back spinBackDeg the other way (a drift's flick), as well as under spinMinKmh or at a wall hit. The 360 pays spinPoints as
    // before; a 720 is worth spin720 in all (its 360 included), a 1080 spin1080 in all; a later spin in the run pays half of the one
    // before it, all the way up. spinChain 0: ruling 74's count (over when straight again) and pay (spinRow; spinPoints halved a turn)
    spinChain: 1,
    spinStallDps: 45, spinStallS: 0.5, spinBackDeg: 15,
    spinLoose: 1,            // 12-07 (Dirigent): 1 = a stall or turn back before the first full turn only rules out a 720 (the 360 still pays); 0 = store3
    spinHalving: 0,          // 12-08 (Evrtek, "full every time"): 0 = every spin pays in full; 1 = each later spin in the run pays half (store3/store4)
    spinWallS: 1.0,          // 12-06 (ruling 76, Dirigent): a spin starting within this of a wall hit is not a legit 720 or 1080 (its 360 still pays)
    spin720: 40000,          // a 720 in all: four 360s
    spin1080: 120000,        // a 1080 in all: three 720s
    // 12-06 (3) (ruling 76, Evrtek: "extra style points for being able to hit a mid point of a 360 at the time where the speed camera
    // takes your picture. So essentially you're going backwards through the speed camera moment"): THE REVERSE SELFIE. A camera's
    // picture taken mid-spin (a quarter turn or more into one) with the car facing within camBackDeg of straight back against its
    // travel pays camBackPerKmh a km/h on top of the camera (scoring.js cover); needs spins and spinChain on
    camBack: 1,              // 0 = none
    camBackDeg: 45,
    camBackPerKmh: 100,      // ten times a camera's own 10 a km/h: 120 km/h, +12,000
    // the star lines live with each course (courses/*.js: stars and degenerate); the top tier's name is his word
    topTierName: 'DEGENERATE',
  },
  // Damage (Evrtek 11-15): where the car meets the wall decides what suffers. Each part's damage runs 0..1 and every
  // effect is capped small, so a battered car is a little slower, never undrivable.
  damage: {
    perHit: 0.05,            // damage per m/s of impact speed into the wall
    minHit: 1.5,             // m/s: softer touches only scuff the paint
    headOnDeg: 40,           // a wall within this angle of the nose is a head-on (engine)
    engPower: 0.15,          // most power lost at full engine damage
    engTop: 0.08,            // most top speed lost
    frontGrip: 0.12,         // front corners' damage: front grip lost (both corners averaged)
    steerPullDeg: 1.6,       // and the most the wheel pulls toward the worse corner
    rearGrip: 0.10,          // rear corners' damage: rear grip lost
    smokeAt: 0.55,           // engine damage that starts the bonnet smoking
  },
  // Economy (Evrtek 11-15): a few decent runs keep up with repairs and buy a small upgrade; the big parts take a
  // proper grind and are on show from the start. Credits are earned by play only; nothing is ever sold.
  economy: {
    // 12-01 (ruling 55, Evrtek: "a small decrease to both XP and credits"): every payout below is 15% under 1.0.0's (420, 0.024,
    // 0.008, 350/770/1260, 2200, 1000, 400, 3000); what cars, parts and repairs cost is as it was
    entryPay: 357,           // every finished run pays this, however it went (times the course's pay factor)
    perPoint: 0.0204,        // credits per point scored (11-18: was 0.05; the new multiplier doubles scores and lines)
    perCamPoint: 0.0068,     // 11-30: and per point a speed camera paid (a third: the straights were always driven; the money stays about 1.0.0's)
    starPay: [0, 300, 655, 1070], // by stars earned (0..3)
    degeneratePay: 1870,     // on top, for a Degenerate run
    firstClearPay: 850,      // the first time a course is finished
    firstStarPay: 340,       // per star, the first time each star is earned on a course
    firstDegeneratePay: 2550, // the first Degenerate on a course
    payPerDifficulty: 0.008, // harder courses pay more: factor = 1 + difficulty x this (day 3: set against the 15 courses there were)
    // Evrtek 11-25: new players earn more. Every payout gets a boost of +20% on the easiest course falling on an S-curve
    // (flat at both ends) to +5% on the hardest, so it favours the low end of play instead of lifting everything.
    payBoost: { low: 0.20, high: 0.05, from: 10, to: 95 }, // boost at difficulty <= from, at difficulty >= to
    repair: { engine: 1650, front: 675, rear: 600, body: 375 }, // full repair of one part from 1.0 damage (Evrtek 11-25: all 25% off, was 2200/900/800/500)
    resaleCar: 0.6,          // Evrtek 11-25: selling a car returns this share of its price...
    resaleParts: 0.4,        // ...plus this share of what was spent on its parts and looks
    repairCap: 1350,         // a full repair never costs more than this (11-25: was 1800)
    patchShare: 0.3,         // a patch-up costs this share of the full repair...
    patchFix: 0.6,           // ...and takes this share off every part's damage
    startCredits: 500,
    // (11-27 (2)'s credit cuts, outclassed pay and the bored crowd, went with the levels: 11-27 (4). Credits are never cut.)
  },
  // Evrtek 11-27 (4), levels and progression (MCP projects/driftline-progression.md and his addenda): levels 1-100 earned
  // by XP, regions opened by stars, cars and every part tier opened by level. Every number here is a default he may swap;
  // the XP curve below is fitted by `node tools/economy.mjs --fit` to his pace (level 5 by 10 min, 10 by 25 min, 40 at
  // 2 h, 60 at 4 h, 70 at 6 h, 80 at 8 h, 100 at about 12 h). js/garage.js does the arithmetic.
  progression: {
    unlockAll: 0,            // 1 = every course, car and part open whatever the level and stars (testing; the five-tap switch)
    // XP for a run = the course's base XP x how it went x where your level sits against the course's range, plus first-time
    // XP (which the range never touches). Base XP = xpBase x (1 + difficulty x xpPerDiff).
    xpBase: 85,              // 12-01 (ruling 55): was 100: a run's XP is 15% under 1.0.0's
    xpPerDiff: 0.06,         // DRYDOCK (10) 136, RED MESA (26) 218, WIDOWMAKER (58) 381, CLOUDBREAK (95) 570 and LAST EXIT (120) 697 (x1.5 below)
    xpCourse: { 'cloudbreak-crown': 1.5, 'last-exit': 1.5 }, // and a course's own share: these two laps are half as long again (160-170 s), so is their XP
    xpStars: { 0: 0.6, 1: 0.8, 2: 1.0, 3: 1.2 }, // how it went: by stars...
    xpDegenerate: 1.5,       // ...and a DEGENERATE run in place of three stars
    firstClear: 1.5,         // first-time XP, in the course's base XP: the first finish...
    firstStar: 2.5,          // ...each new star...
    firstDegenerate: 2.5,    // ...the first DEGENERATE...
    firstDuelWin: 3,         // ...the first duel won on the course
    duelWin: 2.7,            // a duel (two legs or three) pays the course's base XP times this won...
    duelLoss: 1.35,          // ...and this lost (then the range, as a run): at even odds, XP a minute like a two-star run
    // Evrtek 11-27 (his addendum): each course has a suggested level range. Inside it, normal XP; under it, bonus XP rising
    // to underMax at underSpan levels under (a harder road for you); over it, falling to overFloor within overSpan levels.
    underMax: 0.5, underSpan: 8,
    overFloor: 0.1, overSpan: 4,
    // the ranges, set from the sim's pace so a player at the times above has a course in range open (tools/economy.mjs)
    range: {
      'drydock-run': { lo: 1, hi: 8 }, 'salt-pier': { lo: 1, hi: 11 }, 'ember-bay': { lo: 4, hi: 14 }, 'blacktide-market': { lo: 6, hi: 17 },
      'red-mesa': { lo: 9, hi: 21 }, 'dust-devil': { lo: 11, hi: 26 }, 'scorpion-gulch': { lo: 15, hi: 32 }, 'snakebite-spine': { lo: 16, hi: 35 },
      'pine-hollow': { lo: 24, hi: 38 }, 'cedar-switchbacks': { lo: 28, hi: 44 }, 'widowmaker-gorge': { lo: 33, hi: 49 }, 'sawblade-drop': { lo: 37, hi: 53 },
      'afterglow-boulevard': { lo: 40, hi: 55 }, 'chrome-district': { lo: 45, hi: 60 }, 'midnight-interchange': { lo: 50, hi: 65 }, 'feedback-loop': { lo: 54, hi: 68 },
      'frostline-pass': { lo: 57, hi: 73 }, 'skyline-ridge': { lo: 61, hi: 78 }, 'three-knives': { lo: 65, hi: 82 }, 'cloudbreak-crown': { lo: 69, hi: 86 },
      'cinder-coast': { lo: 73, hi: 88 }, 'obsidian-steps': { lo: 76, hi: 91 }, 'the-furnace': { lo: 79, hi: 94 }, 'rim-of-fire': { lo: 82, hi: 96 },
      'aurora-ramp': { lo: 85, hi: 98 }, 'thunderhead': { lo: 88, hi: 100 }, 'gravity-optional': { lo: 90, hi: 100 }, 'last-exit': { lo: 92, hi: 100 },
    },
    // the XP from each level to the next, at these levels (between them on a smooth geometric curve; level 100 is the top)
    // 12-01 (ruling 55): refit over the 28 maps and the new pace; a career from before keeps its level (garage.js MIGRATE[6])
    curve: { 1: 700, 5: 800, 10: 950, 20: 980, 30: 1000, 40: 1200, 50: 2000, 60: 3300, 70: 4200, 80: 5000, 90: 5600, 99: 5900 },
    // courses open by stars only, the stars won across all of them (three a course: 84): stars are skill, so skill is the fast
    // lane (Evrtek 11-27: "if you are just amazing at the game ... get to the end boss within the first hour ... fine").
    // Each region at its count; CLOUDBREAK CROWN, the boss, at its own (more than the summit's)
    // 12-01 (ruling 55): seven worlds; each one's last map, its foe's, at its own count (never less than it takes to have driven
    // the three before it), LAST EXIT, the final boss's, by stars like the rest. A course open in 1.0.0 stays open (garage.js)
    // 12-01 (later; Evrtek: "Let's keep the unlocks based on stars not based on beating the zone boss"): stars alone, so the counts
    // went up to keep the pace the foes used to hold (tools/economy.mjs): canyon and mountain on two stars a map (8, 16; a third star
    // in the first hour is a wall for the average player), neon to caldera a little higher (was 7 / 14 / 25 / 37 / 49 / 61). A course
    // open under 1.2's gates stays open (garage.js migrate, sealed12)
    // 12-03 (ruling 64, the new-player review M5: "Drop the stars"): canyon 8 -> 6, BLACKTIDE MARKET 5 -> 3. Two stars on all four
    // Harbour maps was a new player's first wall; one star a map now opens Blacktide, and six the canyon. Later gates as they were
    regionStars: { harbour: 0, canyon: 6, mountain: 16, neon: 26, summit: 38, caldera: 52, starway: 61 },
    courseStars: { 'blacktide-market': 3, 'snakebite-spine': 12, 'sawblade-drop': 23, 'feedback-loop': 35, 'cloudbreak-crown': 47, 'rim-of-fire': 59, 'last-exit': 72 }, // 11-28 (ruling 42): was 40; the new lines brought the average player's boss to 5 h 57, under the 7 h - 15% floor (6 h 17 now; the prodigy's 1 h 07-1 h 11 unchanged)
    // cars by level (still bought with credits)... 11-28 (the garage build): twelve, four a class (TUNER, MUSCLE, EURO); the
    // three starters at level 1 (one picked free, PICK YOUR RIDE; the other two at their starter price)
    cars: { kestrel: 0, brawler: 0, stahl: 0, tengu: 10, vanta: 14, halberd: 22, orbit: 28, kaiser: 38, mauler: 40, spectre: 50, zenith: 62, warlord: 64 },
    // ...and every tier of every part, the same on every car (tier 1 = the first level of the part in data/upgrades.js)
    parts: {
      brakes: { 1: 1, 2: 9, 3: 26 }, exhaust: { 1: 1, 2: 10 }, transmission: { 1: 2, 2: 13 }, weight: { 1: 2, 2: 11, 3: 55 },
      tires: { 1: 3, 2: 8, 3: 20, 4: 35 }, suspension: { 1: 4, 2: 14 }, diff: { 1: 5, 2: 16 }, angle: { 1: 6, 2: 18, 3: 50 },
      engine: { 1: 6, 2: 22, 3: 60 }, nos: { 1: 6, 2: 68 }, induction: { 1: 45 },
    },
  },
  // 12-01 (Evrtek: "if you can get ahead of the rival and hold that for even a 5-second on-screen countdown ... then you just
  // win"): the chase leg's countdown (js/duel/duel.js Leg). Racing for slips has its numbers in js/data/foes.js
  chase: {
    on: 1,                   // 1 = on; 0 = no countdown (the duels of 1.1.0)
    seconds: 5,              // ahead this long wins the duel there and then
    gapM: 5,                 // m clear by the road: a car's length of daylight's start; under it the count waits, behind it starts over
    warmup: 8,               // s into the leg, and...
    startM: 120,             // ...m past the line, before a pass can start it (no fluke off the grid)
    minKmh: 25,              // under this the count waits (both cars: yours moving on, the rival not stuck)
    resetWait: 6,            // s after the rival is put back on the road before it counts again
    // 12-06 (ruling 74, Evrtek: "a 5-second consecutive, not 5 seconds in total"): 1 = the count is seconds in a row, anything
    // that breaks it (back inside gapM, off the road, under minKmh) sets it back to nothing; 0 = 12-01's count, which waited
    consecutive: 1,
  },
  // 12-06 (ruling 74, Evrtek: MAMA TSUNAMI "got stuck", he finished 400 m ahead; the chase leg as easy): which staircase the foes
  // drive (js/data/foes.js): 2 = 12-06's, set for a practised player's close race; 1 = 12-02's (1.2.5 to 1.3.0), set for the average one
  // 12-06 (3) (ruling 76, Evrtek after 1.3.0-store2 with his son: "the bosses might need a little bit of rubber banding ... a
  // great player wins but feels like it was competitive"): match 1 paces each foe to the player (js/duel/match.js): the save's
  // skill read sets its pace (stairs is then unused), and band 1 adds the in-race band on the gap. match 0 is the staircase above
  duels: {
    stairs: 2,
    match: 1,                // 1 = foes paced to the player (on); 0 = the fixed staircase (stairs)
    band: 1,                 // 1 = the in-race band (on); 0 = none (with match 0, never)
    // the read: the hardest readCourses courses with a best, each best's star position less readSd x its tries' luck; noRead with none
    readCourses: 6, readSd: 0.4, noRead: 1.8,
    // the pace: data/foes.js MATCH's pace at refRead (a great player: the prodigy of tools/economy.mjs), its low at lowRead (the
    // average player at the later foes), a straight line between; perStarLow slower a star under lowRead, perStarUp faster a
    // star over refRead; never under floor (the row's ceil is the top)
    refRead: 3.05, lowRead: 2.3, perStarLow: 0.05, perStarUp: 0.05, floor: 0.55,
    // the band: behind by pushFrom to pushFull m (in the chase leg chaseFrom to chaseFull) it pushes to push; ahead by easeFrom to
    // easeFull m it eases to ease; it moves bandRate a second
    push: 0.05, pushFrom: 8, pushFull: 50, chaseFrom: 5, chaseFull: 30, ease: 0.03, easeFrom: 40, easeFull: 150, bandRate: 0.02,
  },
  nos: {
    seconds: 3.5,            // a full bottle
    power: 0.45,             // extra power while it flows
    fillPerSec: 0.07,        // share of the bottle refilled per second of drifting inside a zone
    sweetBonus: 1.6,         // faster in the sweet spot
  },
  turbo: { spool: 0.6 },     // seconds for the boost to build
  // the automatic (car.js gearbox, 11-17): it reads the road speed, not the spinning wheels, and waits between shifts
  gearbox: {
    shiftCut: 0.22,          // seconds of no drive on an upshift (the short shifter trims it)
    smooth: 0.25,            // s: how quickly the road speed it reads follows the real one
    minGap: 0.8,             // s: never two shifts closer than this
    reverseGap: 1.5,         // s: never the other way this soon after a shift (no up-down-up)
    bogShare: 0.36,          // on the gas (or in a slide) it changes down only under this share of the redline
    onThrottle: 0.3,         // throttle past this counts as on the gas
    slideDeg: 14,            // a slide past this holds the gear
    overRev: 0.985,          // share of the redline the engine must sit on (a moment) before a slide changes up
  },
  camera: {
    distance: 6.4, height: 2.15, lookHeight: 0.95, lookAhead: 4.0,
    velocityBlend: 0.62,     // 0 = sits behind the nose, 1 = sits behind the direction of travel
    stiffness: 9.5,          // follow spring
    yawStiffness: 5.5,
    fov: 62, fovKick: 13,    // degrees added at top speed
    shake: 0.045,            // at full slide and speed
    hitShake: 0.35,
  },
  fx: {
    smokeSlip: 0.28,         // tire slip that starts smoke
    smokeRate: 70,           // puffs per second per wheel at full slip
    skidSlip: 0.22,          // tire slip that starts a skid mark
  },
  // 11-26 the car reflections (carpaint.js; Settings > Car reflections picks Off / Course / Live)
  reflect: {
    coat: 1.7,               // the clear coat's strength on paint and glass: 0 none, 1 as built, 2 double (Dirigent 11-26: 1 read faint on the KESTREL; 1.7 no blow-out on the white SPECTRE)
    rough: 0,                // added to every finish's roughness: 0 as built (mirror-sharp paint), up to 1 (satin)
  },
  // 11-26 the worlds (graphics uplift part 2; Settings > World detail picks Classic or Full). Under Full each layer can
  // be switched off live here to compare, 1 on, 0 off. The baked light (warm and cool sides, the lamps' pools) is not
  // here: it is made with the world, so only World detail switches it.
  world: {
    road: 1,                 // the road: worn racing lines and skid arcs, patches, worn paint, the sheen toward the sun, puddles, mirage, spindrift
    sky: 1,                  // the sky: drifting clouds lit by the low sun, rays, the far haze
    water: 1,                // the water: the lamps' streaks and the sun's path
    kit: 1,                  // the new roadside pieces (forklifts, cones, signs, pumpjacks...)
    motion: 1,               // the moving things: litter, leaves, snow, steam, flags, flicker, the machines' motion
    pools: 1,                // light spilling on the ground and contact shadows under things
  },
  // 11-26 (3) the sound's depth (Settings > Engine sound: New+; audio/driftaudio.js setPlus). Each layer 1 on, 0 back to
  // New's own (to compare by ear); the levels 1 as built, 0 to 2. audio/bench.html has the same, with solos
  sound: {
    induction: 1,            // the intake as a second mic: a roar that opens with the throttle, the airbox's honk, the runner's ring
    mechanical: 1,           // the third mic: valvetrain ticks, the timing chain's whine (the rotary's gears)
    irregular: 1,            // every combustion a little different, remembering the last, and a slow wander: alive, never rough
    loadTone: 1,             // harder on load (odd harmonics); the overrun burble off it
    overrun: 1,              // afterfire as crackle: clusters of cracks after a lift, more with the revs
    phoneBass: 1,            // the bass a phone cannot play, moved up as its own harmonics so the weight comes through
    shiftFx: 1,              // the clutch's clunk on every change and a crackle on the cut
    turboFx: 1,              // the whistle rising with boost, the compressor's flutter on a lift, the blow-off
    screech: 1,              // the tyres: a stick-slip screech per tyre (0: New's squeal, the shipped loops)
    fourTyres: 1,            // the fronts scrubbing as well as the rears screaming, each its own voice
    transitions: 1,          // a chirp as a slide starts, a bite on regrip, the scrub as it dies, squeaks on painted lines
    reflections: 1,          // the space: the walls beside the car, the city's facades, the canyon, the tunnel's boom
    masterBus: 1,            // the car's mix bus: a gentle saturation, a glue compressor, a limiter
    inductionLvl: 1, mechLvl: 1, overrunLvl: 1, bassLvl: 1, shiftLvl: 1, turboLvl: 1,
    screechLvl: 1, frontLvl: 1, transLvl: 1, spaceLvl: 1, busDrive: 1,
  },
};

// Where game sound goes (Dirigent 11-15): a second builder is making audio/driftaudio.js (ElevenLabs takes). Until it
// lands this stays false and the synthesized placeholder plays; flip it to true in the commit that adds the module.
// 12-03 (ruling 70, Evrtek: "there's still a harsh sound ... the title cards should have cooler sounds or even a little boss intro
// music"): bank1203 1, the bank's soft take (soft-bank) where the harsh ui-bank played (0: ui-bank again); stings 1, each foe's own
// intro sting on its title card, the music ducked under it (0: the four run sounds the card played before). Both: audio/driftaudio.js
export const SOUND = { driftaudio: true, module: '../audio/driftaudio.js', bank1203: 1, stings: 1 };

// Ranges for the debug panel: [min, max, step]. Anything not listed gets a range around its own value.
export const RANGES = {
  'car.mass': [800, 2000, 10], 'car.frontWeight': [0.4, 0.62, 0.01], 'car.cgHeight': [0.2, 0.9, 0.01],
  'car.transferScale': [0, 2, 0.05], 'car.powerKW': [80, 500, 5], 'car.maxDrive': [3000, 16000, 100],
  'car.handbrakeGrip': [0.1, 1, 0.01], 'car.topSpeedKmh': [100, 300, 5],
  'tires.muFront': [0.6, 1.6, 0.01], 'tires.muRear': [0.6, 1.6, 0.01], 'tires.slideFront': [0.4, 1, 0.01],
  'tires.slideRear': [0.4, 1, 0.01], 'tires.peakSlipRatio': [0.03, 0.4, 0.01], 'car.wheelInertia': [5, 200, 1],
  'steer.counterAssist': [0, 1, 0.01], 'steer.maxDeg': [15, 50, 1], 'steer.highSpeedDeg': [2, 20, 0.5], 'steer.highSpeedKmh': [10, 150, 1], 'steer.lockDeg': [25, 65, 1], 'steer.counterMaxDeg': [0, 60, 1],
  'assist.spinGuard': [0, 2, 0.01], 'assist.guardDeg': [30, 90, 1], 'assist.driftHold': [0, 1.5, 0.01],
  'assist.holdMinDeg': [3, 25, 0.5], 'assist.holdBaseDeg': [0, 40, 0.5], 'assist.holdThrottleDeg': [0, 50, 0.5], 'assist.holdSteerDeg': [0, 40, 0.5],
  'assist.holdK': [0, 80, 0.5], 'assist.holdD': [0, 20, 0.1], 'assist.yawDamping': [0, 4000, 50],
  // 11-17 (2) launch grip: launchGrip is the switch (1 on, 0 the old feel); the panel's button flips it too
  'assist.launchGrip': [0, 1, 1], 'assist.gripFullKmh': [0, 120, 1], 'assist.gripOffKmh': [10, 160, 1], 'assist.tcSlip': [0.2, 2, 0.05],
  'assist.kickKmh': [0, 100, 1], 'assist.kickRise': [0.05, 1, 0.05], 'assist.kickSteer': [0, 1, 0.05], 'assist.kickHold': [0, 1, 0.05],
  'assist.flickSteer': [0.1, 1, 0.05], 'assist.flickGap': [0.1, 2, 0.05], 'assist.powerSteer': [0.1, 0.95, 0.05],
  'assist.intentDeg': [0, 30, 0.5], 'assist.intentKeep': [0, 3, 0.05], 'assist.intentFade': [0.05, 2, 0.05],
  'steer.stickDead': [0, 0.3, 0.01], 'steer.stickCurve': [1, 3, 0.05],
  // 11-25 the straight aid and the steering's grip mode: straightAid is the switch (1 on, 0 the old feel)
  'assist.straightAid': [0, 1, 1], 'assist.aidSteer': [0.1, 1, 0.05], 'assist.aidSteerOff': [0.15, 1, 0.05],
  'assist.aidSlipDeg': [0, 20, 0.5], 'assist.aidSlipOffDeg': [1, 30, 0.5], 'assist.aidBiteDeg': [0, 8, 0.25],
  // 11-26 (4) calmer between the sections: calm is the switch (1 on, 0 the handling of 0.1.23)
  'assist.calm': [0, 1, 1], 'assist.calmBefore': [0, 150, 1], 'assist.calmAfter': [0, 150, 1], 'assist.calmRamp': [1, 80, 1],
  'assist.calmKickSteer': [0, 1, 0.05], 'assist.calmKickLift': [0.05, 2, 0.05], 'assist.calmFlickSteer': [0.1, 1, 0.05], 'assist.calmFlickGap': [0.1, 2, 0.05],
  'assist.calmPowerSteer': [0.1, 0.95, 0.05], 'assist.calmAidSteer': [0.1, 1, 0.05], 'assist.calmAidSteerOff': [0.15, 1, 0.05],
  'assist.calmAidSlipDeg': [0, 30, 0.5], 'assist.calmAidSlipOffDeg': [1, 40, 0.5], 'assist.calmCatchK': [0, 60, 0.5], 'assist.calmCatchD': [0, 20, 0.25],
  'assist.calmSteer': [0, 1.5, 0.05], 'assist.calmSteerMaxDeg': [0, 20, 0.5], 'assist.calmTc': [0, 1, 0.05],
  // 12-02 the straight-line steadiness: steady is the switch (1 on, 0 the handling of 1.2.4)
  'assist.steady': [0, 1, 1], 'assist.steadyBefore': [0, 150, 1], 'assist.steadyAfter': [0, 150, 1], 'assist.steadyRamp': [1, 80, 1],
  'assist.steadyFlickSteer': [0.1, 1, 0.05], 'assist.steadyCounterDeg': [0, 20, 0.5], 'assist.steadyCatch': [0, 1, 0.05],
  'assist.steadyCatchSteer': [0.1, 1, 0.05], 'assist.steadyCatchSteerOff': [0.15, 1, 0.05],
  'assist.steadyBigKeep': [0, 1, 0.05], 'assist.steadyExit': [0, 1, 1], 'assist.steadyExitSteer': [0.05, 1, 0.05], 'assist.steadyExitHold': [0, 1.5, 0.05], 'assist.steadyExitFade': [0.05, 1.5, 0.05],
  'assist.steadyExitGas': [0, 1, 0.05], 'assist.steadyExitQuiet': [0, 3, 0.05], 'assist.steadyExitGap': [0, 1, 0.05], 'assist.steadyExitDeg': [0, 30, 0.5], 'assist.steadySwingKeep': [0, 4, 0.1],
  // 12-03 the straightaways: straightaway is the switch (1 on, 0 the handling of 1.2.5); straightawayMinM is read when a road is made
  'assist.straightaway': [0, 1, 1], 'assist.straightawayMinM': [40, 300, 5], 'assist.stIn': [1, 80, 1], 'assist.stOutBefore': [0, 150, 1],
  'assist.stOutRamp': [1, 80, 1], 'assist.stExitGas': [0, 1, 0.05], 'assist.stExitLift': [0, 0.4, 0.01], 'assist.stExitHold': [0, 1, 0.05],
  'steer.gripFromKmh': [0, 150, 1], 'steer.gripFullKmh': [1, 200, 1], 'steer.centreGain': [0.1, 1, 0.05],
  'steer.keyGripShare': [0.1, 1, 0.05], 'steer.modeLag': [0.02, 1, 0.01],
  'wall.restitution': [0, 0.8, 0.01], 'wall.scrub': [0.5, 1, 0.01],
  'wall.grazes': [0, 1, 1], 'wall.grazeSpeed': [0.5, 5, 0.1], 'wall.noseDeg': [0, 30, 1], 'wall.grazePay': [0, 1, 0.05],
  'wall.kisses': [0, 1, 1], 'wall.kissSpeed': [0.5, 6, 0.1], 'wall.kissDeg': [0, 30, 1], 'wall.kissPoints': [0, 2000, 10], 'wall.kissGap': [0, 5, 0.1], 'wall.kissGapM': [0, 200, 5],
  'wall.rearKiss': [0, 1, 1], 'wall.brush': [0, 1, 1], 'wall.brushGap': [0.1, 2, 0.05], 'wall.brushPerM': [0, 300, 5], 'wall.brushMax': [0, 10000, 100], 'wall.brushGapM': [0, 200, 5], // 12-06
  'scoring.sweetMult': [1, 4, 0.1], 'scoring.zonePointsPerM': [1, 40, 0.1], 'scoring.angleWeight': [0, 1, 0.01],
  'scoring.linkWindow': [0.5, 6, 0.1], 'scoring.multStep': [0, 2, 0.25], 'scoring.multCap': [1, 20, 1],
  'scoring.holdM': [5, 60, 1], 'scoring.holdStep': [0, 3, 0.25], 'scoring.holdGrace': [0, 0.6, 0.05],
  'scoring.switchHoldM': [3, 30, 0.5], 'scoring.switchStep': [0, 4, 0.25],
  'scoring.wallWipe': [0, 1, 0.05],
  // 11-30 (ruling 52): the straights (where a camera stands is read when a road is made: camMinGap to camLine on the next course)
  'scoring.cams': [0, 1, 1], 'scoring.camPerKmh': [0, 100, 1], 'scoring.camSlide': [0, 1, 0.05], 'scoring.switchPoints': [0, 500, 5], // 12-06
  'scoring.spins': [0, 1, 1], 'scoring.spinPoints': [0, 50000, 500], 'scoring.spinRow': [1, 5, 0.25], 'scoring.spinMinKmh': [0, 80, 5],
  'scoring.spinChain': [0, 1, 1], 'scoring.spinHalving': [0, 1, 1], 'scoring.spin720': [0, 200000, 1000], 'scoring.spin1080': [0, 500000, 5000], 'scoring.spinStallDps': [0, 180, 5], 'scoring.spinStallS': [0, 2, 0.05], // 12-06 (3)
  'scoring.camBack': [0, 1, 1], 'scoring.camBackDeg': [10, 90, 5], 'scoring.camBackPerKmh': [0, 500, 10],
  'scoring.swings': [0, 1, 1], 'scoring.swingPoints': [0, 300, 5], 'scoring.swingRowMax': [1, 10, 1], 'scoring.swingKmh': [40, 120, 5], 'scoring.swingGapM': [0, 60, 1],
  'camera.velocityBlend': [0, 1, 0.01], 'camera.fov': [40, 90, 1], 'camera.fovKick': [0, 30, 1],
  'reflect.coat': [0, 2, 0.05], 'reflect.rough': [0, 1, 0.01],
  'progression.unlockAll': [0, 1, 1], 'progression.underMax': [0, 2, 0.05], 'progression.overFloor': [0, 1, 0.05], // 11-27 (4)
  'progression.underSpan': [1, 30, 1], 'progression.overSpan': [1, 30, 1],
  'world.road': [0, 1, 1], 'world.sky': [0, 1, 1], 'world.water': [0, 1, 1], 'world.kit': [0, 1, 1], 'world.motion': [0, 1, 1], 'world.pools': [0, 1, 1],
  // 11-26 (3) the sound's layers: switches, and levels 0..2
  ...Object.fromEntries(['induction', 'mechanical', 'irregular', 'loadTone', 'overrun', 'phoneBass', 'shiftFx', 'turboFx', 'screech', 'fourTyres', 'transitions', 'reflections', 'masterBus'].map((k) => ['sound.' + k, [0, 1, 1]])),
  ...Object.fromEntries(['inductionLvl', 'mechLvl', 'overrunLvl', 'bassLvl', 'shiftLvl', 'turboLvl', 'screechLvl', 'frontLvl', 'transLvl', 'spaceLvl', 'busDrive'].map((k) => ['sound.' + k, [0, 2, 0.05]])),
};

// A copy of the shipped numbers, so the panel can put them back.
export const DEFAULTS = JSON.parse(JSON.stringify(TUNING));

export function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj); }
export function setPath(obj, path, v) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((a, k) => a[k], obj); o[last] = v; }
// Copy saved overrides onto TUNING, only for keys that exist and only numbers (or the tier name).
export function applyOverrides(over) {
  if (!over || typeof over !== 'object') return;
  for (const [path, v] of Object.entries(over)) {
    const cur = getPath(TUNING, path);
    if (typeof cur === 'number' && typeof v === 'number' && isFinite(v)) setPath(TUNING, path, v);
  }
}
export function diffFromDefaults() {
  const out = {};
  const walk = (a, b, pre) => { for (const k of Object.keys(a)) { const p = pre ? pre + '.' + k : k; if (typeof a[k] === 'object' && !Array.isArray(a[k])) walk(a[k], b[k], p); else if (typeof a[k] === 'number' && a[k] !== b[k]) out[p] = a[k]; } };
  walk(TUNING, DEFAULTS, '');
  return out;
}
