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
    { name: 'Sport tires', price: 1800, blurb: 'Real rubber at last. Bite at both ends.', fx: { muFront: 0.04, muRear: 0.03, drift: 0.05 } },
    { name: 'Semi-slicks', price: 3400, blurb: 'Half race rubber. When it lets go, it goes clean.', fx: { muFront: 0.04, muRear: 0.02, drift: 0.015 } },
    { name: 'Drift-spec', price: 5200, blurb: 'Glue up front. The rear screams on cue.', fx: { muFront: 0.03, muRear: -0.02, slideRear: 0.04, drift: 0.01 }, sound: { squeal: 'high' } },
    { name: 'Competition', price: 9000, blurb: 'Fresh skins, top shelf. Don\'t ask where the money came from.', fx: { muFront: 0.04, muRear: 0.03, drift: 0.03 } },
  ] },
  { id: 'brakes', name: 'Brakes', art: 'brake', band: 'cheap', levels: [
    { name: 'Sport pads', price: 1200, blurb: 'Brake later than the other guy.', fx: { brake: 0.12 } },
    { name: 'Big brake kit', price: 2800, blurb: 'Stops like a wall. Minus the wall.', fx: { brake: 0.12 } },
    { name: 'Hydraulic handbrake', price: 4200, blurb: 'Yank it. Tail comes round. Every time.', fx: { handbrakeGrip: -0.08 } },
  ] },
  { id: 'suspension', name: 'Suspension', art: 'coilover', band: 'mid', levels: [
    { name: 'Coilovers', price: 4800, blurb: 'Slammed and stiff. Turns in right now.', fx: { cgHeight: -0.05, transferScale: -0.12, muFront: 0.02, drift: 0.03 } },
    { name: 'Adjustable coilovers', price: 8200, blurb: 'Lower still. Dial it as loose as you dare.', fx: { cgHeight: -0.03, muFront: 0.01, drift: 0.01 } },
  ] },
  { id: 'diff', name: 'Differential', art: 'diff', band: 'mid', levels: [
    { name: '1.5-way LSD', price: 4200, blurb: 'Kicks out easy. Stays out.', fx: { driftHold: 0.08, peakSlipRatio: -0.015, drift: 0.04 } },
    { name: '2-way LSD', price: 7600, blurb: 'Locked on the gas and off it. Angle all night.', fx: { driftHold: 0.08, holdThrottleDeg: 3, drift: 0.015 } },
  ] },
  { id: 'angle', name: 'Angle kit', art: 'knuckle', band: 'mid', levels: [
    { name: 'Angle kit', price: 4400, blurb: 'More lock, bigger angle. Save the ones you used to lose.', fx: { lockDeg: 6, counterMaxDeg: 6, driftFront: 0.05 } },
    { name: 'Pro angle kit', price: 8800, blurb: 'More lock. Catches it before your nerve goes.', fx: { lockDeg: 5, counterMaxDeg: 5, driftFront: 0.025 } },
    { name: 'Super lock', price: 15000, blurb: 'Full comp lock. The fronts nearly face backwards.', fx: { lockDeg: 5, counterMaxDeg: 5, driftFront: 0.04 } },
  ] },
  { id: 'weight', name: 'Weight', art: 'seat', band: 'mid', levels: [
    { name: 'Bucket seats', price: 1600, blurb: '35 kg gone. You stay put sideways.', fx: { mass: -35, drift: 0.02 } },
    { name: 'Stripped interior', price: 4400, blurb: 'Carpet in the skip. 50 kg gone.', fx: { mass: -50, drift: 0.01 } },
    { name: 'Carbon panels', price: 11000, blurb: '60 kg lighter. Looks mean doing it.', fx: { mass: -60, drift: 0.04 } },
  ] },
  { id: 'exhaust', name: 'Exhaust', art: 'exhaust', band: 'cheap', levels: [
    { name: 'Cat-back exhaust', price: 1500, blurb: 'More horses. Way more mouth.', fx: { power: 0.03 }, sound: { exhaust: 1 } },
    { name: 'Straight pipe', price: 4200, blurb: 'Crackles on the lift. Neighbours hate you.', fx: { power: 0.04 }, sound: { exhaust: 2 } },
  ] },
  { id: 'transmission', name: 'Transmission', art: 'shifter', band: 'mid', levels: [
    { name: 'Short shifter', price: 1400, blurb: 'Snap shifts. No dead air.', fx: { shiftCut: -0.12 } },
    { name: 'Close-ratio box', price: 6800, blurb: 'Tight gears. Clutch-kick it and it lights up.', fx: { shiftCut: -0.04, power: 0.03 } },
  ] },
  { id: 'engine', name: 'Engine', art: 'engine', band: 'big', levels: [
    { name: 'Stage 1', price: 9000, band: 'mid', blurb: '+12% power. Now it means it.', fx: { power: 0.12 } },
    { name: 'Stage 2', price: 19000, blurb: '+14% more. Hot cams, worse attitude.', fx: { power: 0.14, top: 6 }, sound: { harsh: 1 } },
    { name: 'Stage 3', price: 30000, blurb: '+16% more. Idles like it wants a fight.', fx: { power: 0.16, top: 6 }, sound: { harsh: 2 } },
  ] },
  { id: 'induction', name: 'Forced induction', art: 'turbo', band: 'big', levels: [
    { name: 'Big turbo', price: 32000, blurb: '+25% once it spools. You hear it coming.', fx: { boost: 0.25, top: 10 }, sound: { turbo: 1 } },
  ] },
  { id: 'nos', name: 'Nitrous', art: 'nos', band: 'big', levels: [
    { name: 'Nitrous: small bottle', price: 24000, blurb: 'Drift to fill it. Hit it. Hold on to your angle.', fx: { nosSeconds: 2.5 } },
    { name: 'Nitrous: twin bottles', price: 36000, blurb: 'Second bottle. More juice, worse decisions.', fx: { nosSeconds: 2.0 } },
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
// The setup sheet (unlocked by adjustable coilovers): five sliders, each -1..1, kept per car. What each one does is in
// garage.js deriveTune.
export const SETUP = [
  { id: 'balance', name: 'Grip balance', lo: 'Planted', hi: 'Loose', blurb: 'Loose kicks out early. Planted waits for you.' },
  { id: 'assist', name: 'Slide help', lo: 'Raw', hi: 'Held', blurb: 'Held babysits your angle. Raw is all you.' },
  { id: 'lock', name: 'Steering lock', lo: 'Less', hi: 'More', blurb: 'Crank it. Save the lost causes.' },
  { id: 'bias', name: 'Brake bias', lo: 'Rear', hi: 'Front', blurb: 'Go rearward. A stab of brake swings the tail.' },
  { id: 'gearing', name: 'Gearing', lo: 'Long', hi: 'Short', blurb: 'Short shoves harder. Long keeps pulling.' },
];
export const category = (id) => CATEGORIES.find((c) => c.id === id);
export const cosmetic = (id) => COSMETICS.find((c) => c.id === id);
