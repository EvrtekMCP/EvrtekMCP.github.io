// DRIFTLINE: the upgrade tree, as data (Dirigent's plan, projects/driftline-design.md). Every level changes something
// you can feel, hear or see. A car fits as many levels of each category as its `levels` says (data/cars.js); prices
// are the KESTREL's and scale with the car's partScale. Prices are in credits; a decent run pays about 1,300.
//   fx keys (garage.js deriveTune): power (share), top (km/h), mass (kg), muFront, muRear, slideRear, brake (share),
//   handbrakeGrip, lockDeg, counterMaxDeg, cgHeight (m), transferScale, driftHold, holdThrottleDeg, peakSlipRatio,
//   shiftCut (s), nosSeconds (s), boost (share, arrives with the turbo's spool). sound: hints for the sound module.
//   11-28 (ruling 44, Evrtek: "you need to buy some parts to help you with your speed in the drift corners"): drift (the
//   grip both axles keep once the car is sideways, car.js; it adds, 1 stock) and driftFront (the front's alone). Each
//   category does its own job: tires, diff and suspension the speed a slide holds round a bend; weight a little of that
//   and the regain (less to push); the angle kit the front's bite at big angles (the line through tight bends); engine,
//   exhaust, gearbox, induction and nitrous the regain (power, already in the physics). tools/driftpad.mjs measures each.
//   band (per category, or per level where it differs): cheap 1-3 decent runs, mid 4-8, big 15-30 (the plan's bands).
export const CATEGORIES = [
  { id: 'tires', name: 'Tires', art: 'tire', band: 'cheap', levels: [
    { name: 'Sport tires', price: 1800, blurb: "Proper grippy street tires. You'll carry more speed when the car's sideways.", fx: { muFront: 0.04, muRear: 0.03, drift: 0.05 } },
    { name: 'Semi-slicks', price: 3400, blurb: 'Half race tire. More grip again, and the back slides smooth instead of snapping.', fx: { muFront: 0.04, muRear: 0.02, drift: 0.015 } },
    { name: 'Drift-spec', price: 5200, blurb: 'Grippy fronts, harder rears. The back breaks loose when you ask and the front still steers.', fx: { muFront: 0.03, muRear: -0.02, slideRear: 0.04, drift: 0.01 }, sound: { squeal: 'high' } },
    { name: 'Competition', price: 9000, blurb: 'The best rubber in the shop. The most grip in a slide, front and back.', fx: { muFront: 0.04, muRear: 0.03, drift: 0.03 } },
  ] },
  { id: 'brakes', name: 'Brakes', art: 'brake', band: 'cheap', levels: [
    { name: 'Sport pads', price: 1200, blurb: 'Better pads, so you can brake later into a corner.', fx: { brake: 0.12 } },
    { name: 'Big brake kit', price: 2800, blurb: 'Bigger discs and calipers. Shorter stops, so you can go in deeper.', fx: { brake: 0.12 } },
    { name: 'Hydraulic handbrake', price: 4200, blurb: 'A proper drift handbrake. Pull it and the rear locks right away to swing the tail out.', fx: { handbrakeGrip: -0.08 } },
  ] },
  { id: 'suspension', name: 'Suspension', art: 'coilover', band: 'mid', levels: [
    { name: 'Coilovers', price: 4800, blurb: 'Lower and stiffer. Turns in sharper and holds more speed through a slide.', fx: { cgHeight: -0.05, transferScale: -0.12, muFront: 0.02, drift: 0.03 } },
    { name: 'Adjustable coilovers', price: 8200, blurb: 'Lower again. Twice the range on springs and anti-roll in Tuning, and it opens steering and gearing too.', fx: { cgHeight: -0.03, muFront: 0.01, drift: 0.01 } },
  ] },
  { id: 'diff', name: 'Differential', art: 'diff', band: 'mid', levels: [
    { name: '1.5-way LSD', price: 4200, blurb: 'Locks the rear wheels together under power. Easier to start a drift and keep it going.', fx: { driftHold: 0.08, peakSlipRatio: -0.015, drift: 0.04 } },
    { name: '2-way LSD', price: 7600, blurb: 'Locks on and off the gas, so the car holds its angle even when you lift.', fx: { driftHold: 0.08, holdThrottleDeg: 3, drift: 0.015 } },
  ] },
  { id: 'angle', name: 'Angle kit', art: 'knuckle', band: 'mid', levels: [
    { name: 'Angle kit', price: 4400, blurb: 'More steering lock. Run bigger angles and catch slides that used to spin you out.', fx: { lockDeg: 6, counterMaxDeg: 6, driftFront: 0.05 } },
    { name: 'Pro angle kit', price: 8800, blurb: 'Even more lock, and the fronts bite harder at big angles for tighter lines.', fx: { lockDeg: 5, counterMaxDeg: 5, driftFront: 0.025 } },
    { name: 'Super lock', price: 15000, blurb: 'Full competition lock. As much angle as the car can take.', fx: { lockDeg: 5, counterMaxDeg: 5, driftFront: 0.04 } },
  ] },
  { id: 'weight', name: 'Weight', art: 'seat', band: 'mid', levels: [
    { name: 'Bucket seats', price: 1600, blurb: 'Swaps the stock seats for buckets. 35 kg off, so it gets back up to speed quicker.', fx: { mass: -35, drift: 0.02 } },
    { name: 'Stripped interior', price: 4400, blurb: 'Carpets, back seats and sound deadening come out. Another 50 kg off.', fx: { mass: -50, drift: 0.01 } },
    { name: 'Carbon panels', price: 11000, blurb: 'Carbon hood, doors and trunk. 60 kg off, the biggest drop you can buy.', fx: { mass: -60, drift: 0.04 } },
  ] },
  { id: 'exhaust', name: 'Exhaust', art: 'exhaust', band: 'cheap', levels: [
    { name: 'Cat-back exhaust', price: 1500, blurb: 'A freer-flowing exhaust. A bit more power and a lot more noise.', fx: { power: 0.03 }, sound: { exhaust: 1 } },
    { name: 'Straight pipe', price: 4200, blurb: 'No mufflers at all. More power again, and it pops and crackles when you lift.', fx: { power: 0.04 }, sound: { exhaust: 2 } },
  ] },
  { id: 'transmission', name: 'Transmission', art: 'shifter', band: 'mid', levels: [
    { name: 'Short shifter', price: 1400, blurb: 'A shorter throw on the stick. Quicker shifts, less time off the power.', fx: { shiftCut: -0.12 } },
    { name: 'Close-ratio box', price: 6800, blurb: 'Gears packed closer together, so you pull harder coming out of a drift.', fx: { shiftCut: -0.04, power: 0.03 } },
  ] },
  { id: 'engine', name: 'Engine', art: 'engine', band: 'big', levels: [
    { name: 'Stage 1', price: 9000, band: 'mid', blurb: 'A tune and some bolt-ons. 12% more power to get your speed back after a drift.', fx: { power: 0.12 } },
    { name: 'Stage 2', price: 19000, blurb: 'Hotter cams and a bigger tune. Another 14%, and a little more top speed.', fx: { power: 0.14, top: 6 }, sound: { harsh: 1 } },
    { name: 'Stage 3', price: 30000, blurb: 'A fully built engine. Another 16%, and it sounds angry just sitting there.', fx: { power: 0.16, top: 6 }, sound: { harsh: 2 } },
  ] },
  { id: 'induction', name: 'Forced induction', art: 'turbo', band: 'big', levels: [
    { name: 'Big turbo', price: 32000, blurb: "A bigger turbo. 25% more power once it spools up, and you'll hear it whistle.", fx: { boost: 0.25, top: 10 }, sound: { turbo: 1 } },
  ] },
  { id: 'nos', name: 'Nitrous', art: 'nos', band: 'big', levels: [
    { name: 'Nitrous: small bottle', price: 24000, blurb: 'Drifting fills the bottle. Hit it coming out of a corner for a burst of speed.', fx: { nosSeconds: 2.5 } },
    { name: 'Nitrous: twin bottles', price: 36000, blurb: 'A second bottle, so each burst lasts longer.', fx: { nosSeconds: 2.0 } },
  ] },
];

// Looks only: buy an option once, then pick it freely. The first option of each is the stock one (free).
export const COSMETICS = [
  { id: 'paint', name: 'Paint', art: 'paint', options: [
    { id: 'stock', name: 'Stock', price: 0, value: null },
    { id: 'coral', name: 'Sunset Coral', price: 700, value: '#ff6a5a' },
    { id: 'violet', name: 'Ultraviolet', price: 700, value: '#8a5cff' },
    { id: 'lime', name: 'Acid Lime', price: 700, value: '#b6ff3a' },
    { id: 'pearl', name: 'Pearl White', price: 900, value: '#eef2f6' },
    { id: 'midnight', name: 'Midnight', price: 900, value: '#1c2440' },
  ] },
  { id: 'rims', name: 'Rims', art: 'rim', options: [
    { id: 'spoke', name: 'Stock', price: 0, value: 'spoke' }, // each car's own rims (Portero 002: five, six, fifteen spokes or turbine)
    { id: 'mesh', name: 'Gold mesh', price: 1100, value: 'mesh' },
    { id: 'dish', name: 'Deep dish', price: 1300, value: 'dish' },
  ] },
  { id: 'smoke', name: 'Tire smoke', art: 'smoke', options: [
    { id: 'white', name: 'White', price: 0, value: '#e8e4ee' },
    { id: 'pink', name: 'Hot pink', price: 900, value: '#ff5fb4' },
    { id: 'cyan', name: 'Ice blue', price: 900, value: '#5fe8ff' },
    { id: 'violet', name: 'Violet', price: 900, value: '#a77bff' },
  ] },
  { id: 'decal', name: 'Decals', art: 'decal', options: [
    { id: 'none', name: 'None', price: 0, value: null },
    { id: 'stripes', name: 'Twin stripes', price: 1000, value: 'stripes' },
    { id: 'spear', name: 'Side spear', price: 800, value: 'spear' },
  ] },
  { id: 'glow', name: 'Underglow', art: 'glow', options: [
    { id: 'none', name: 'None', price: 0, value: null },
    { id: 'cyan', name: 'Cyan', price: 1200, value: '#36f2ff' },
    { id: 'pink', name: 'Pink', price: 1200, value: '#ff3fa4' },
  ] },
];
// Tuning (11-30, ruling 53; Evrtek: "tuning should include brake bias, downforce, and any other common adjustments that
// might be made to gain that little extra edge"): each slider -1..1, kept per car, 0 the car as it comes. What each one
// does is in garage.js applySetup; every one is a trade, never best at one end (tools/setup.mjs measures them all).
//   need: the part that opens it [category, level] (the best the car can fit, where it cannot fit that one); none: open
//   from the start. old: one of 1.0.0's five, which adjustable coilovers open too. wide: the whole range takes
//   adjustable coilovers, half of it without them.
export const SETUP_TABS = [
  { id: 'tires', name: 'Tires' }, { id: 'chassis', name: 'Chassis' }, { id: 'brakes', name: 'Brakes' }, { id: 'aero', name: 'Aero' }, { id: 'drive', name: 'Drive' },
];
export const SETUP = [
  { id: 'pf', tab: 'tires', name: 'Front pressure', lo: 'Soft', hi: 'Hard' },
  { id: 'pr', tab: 'tires', name: 'Rear pressure', lo: 'Soft', hi: 'Hard' },
  { id: 'camber', tab: 'tires', name: 'Front camber', lo: 'Less', hi: 'More', need: ['suspension', 1] },
  { id: 'toe', tab: 'tires', name: 'Front toe', lo: 'In', hi: 'Out', need: ['suspension', 1] },
  { id: 'springs', tab: 'chassis', name: 'Springs', lo: 'Soft', hi: 'Stiff', need: ['suspension', 1], wide: true },
  { id: 'balance', tab: 'chassis', name: 'Anti-roll', lo: 'Planted', hi: 'Loose', need: ['suspension', 1], wide: true, old: true },
  { id: 'lock', tab: 'chassis', name: 'Steering lock', lo: 'Less', hi: 'More', need: ['angle', 1], old: true },
  { id: 'assist', tab: 'chassis', name: 'Slide help', lo: 'Raw', hi: 'Held', need: ['angle', 1], old: true },
  { id: 'bias', tab: 'brakes', name: 'Brake bias', lo: 'Rear', hi: 'Front', old: true },
  { id: 'press', tab: 'brakes', name: 'Brake pressure', lo: 'Less', hi: 'More', need: ['brakes', 1] },
  { id: 'df', tab: 'aero', name: 'Front downforce', lo: 'Less', hi: 'More' },
  { id: 'dr', tab: 'aero', name: 'Rear downforce', lo: 'Less', hi: 'More' },
  { id: 'accel', tab: 'drive', name: 'Diff on gas', lo: 'Open', hi: 'Locked', need: ['diff', 1] },
  { id: 'decel', tab: 'drive', name: 'Diff off gas', lo: 'Open', hi: 'Locked', need: ['diff', 1] },
  { id: 'gearing', tab: 'drive', name: 'Gearing', lo: 'Long', hi: 'Short', need: ['transmission', 2], old: true },
];
export const category = (id) => CATEGORIES.find((c) => c.id === id);
export const cosmetic = (id) => COSMETICS.find((c) => c.id === id);
