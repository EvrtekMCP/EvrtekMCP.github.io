
import { TEST_BUILD } from './config.js?v=1.3.3-sweep1';
export const SWEEP = {
padkeys: { on: 1, t: 'Arrow keys and a gamepad work every menu' },
hover: { on: 1, t: 'Buttons light up under the mouse' },
worldback: { on: 1, t: 'Each world drawn behind its own courses' },
bigcards: { on: 1, t: 'Course cards big enough to read' },
coursecard: { on: 1, t: 'Course card: big track, star targets, one START' },
bigscreen: { on: 1, t: 'Menus grow on big monitors' },
holdbtn: { on: 1, t: 'HOLD TO RACE keeps its slanted shape' },
clearpick: { on: 1, t: 'The violet film is off the cars' },
upright: { on: 1, t: 'A proper first page on an upright phone' },
settabs: { on: 1, t: 'Settings in tabs that stay put' },
slots2: { on: 1, t: 'Your careers, with your cars' },
pausecard: { on: 1, t: 'Pause knows your run' },
mapglow: { on: 1, t: 'The city map answers' },
logoglow: { on: 1, t: 'The logo\'s glow is not cut' },
gantry: { on: 1, t: 'A real start gate, with lamps that count down' },
unstick: { on: 1, t: 'Stuck on a wall? One button gets you out' },
starline: { on: 1, t: 'The three stars fill while you score' },
practice: { on: 1, t: 'Practice lights up the control you need' },
count: { on: 1, t: 'A big 3, 2, 1, GO, clear of the car' },
wrongway: { on: 1, t: 'WRONG WAY you cannot miss' },
firsttips: { on: 1, t: 'The second race tip already shows the drift' },
tunnelcam: { on: 1, t: 'The camera stays out of the rock' },
cleanstart: { on: 1, t: 'A new run starts clean' },
stillmsg: { on: 1, t: 'Countdown and messages with Reduce Motion' },
sweetglow: { on: 1, t: 'The sweet strip lights up under you' },
duelcall: { on: 1, t: 'Duel calls you cannot miss' },
bigbank: { on: 1, t: 'Big callouts for big chains' },
hudread: { on: 1, t: 'Race numbers you can read' },
camview: { on: 1, t: 'Pick your camera: Close, Chase, Far' },
tiltkeeps: { on: 1, t: 'Tilt still steers after a reload' },
thumbguard: { on: 1, t: 'A steering thumb cannot throw away your result' },
pads: { on: 1, t: 'Pedals that look like pedals' },
tiltwheel: { on: 1, t: 'Tilt shows a live wheel' },
phonetype: { on: 1, t: 'Nothing on a phone is tiny' },
bigcontinue: { on: 1, t: 'One big CONTINUE' },
popsaway: { on: 1, t: 'Pops keep off the numbers' },
tap44: { on: 1, t: 'Every button is thumb size' },
stakeview: { on: 1, t: 'The car you stake is in view' },
safetap: { on: 1, t: 'No buying twice by accident' },
buyfx: { on: 1, t: 'Buying feels like something' },
partcam: { on: 1, t: 'Tap a part, see it on the car' },
carswap: { on: 1, t: 'Cars swap in the room, lights down' },
bestbuy: { on: 1, t: 'One best buy glows, the rest stay calm' },
smoke: { on: 1, t: 'Thick tire smoke that takes the light' },
roadlight: { on: 1, t: 'Head and tail lamps light the road' },
trails: { on: 1, t: 'Tail light trails in a big slide' },
impact: { on: 1, t: 'Wall hits: sparks and a kick, clear road' },
flames: { on: 1, t: 'Flames from the exhaust pipes' },
dust: { on: 1, t: 'Every world kicks up its own dust' },
speedblur: { on: 1, t: 'The edges streak past when you are fast' },
sunshafts: { on: 1, t: 'Shafts of light from sun, moon and fire' },
asphalt: { on: 1, t: 'A road with stones, seams, dust and frost' },
air: { on: 1, t: 'Mist, sand, embers and rain rush past you' },
grade: { on: 1, t: 'Richer colour, no bands or stripes' },
calderalift: { on: 1, t: 'Caldera lit by its own lava' },
};
const KEPT = 'dd-sweep-v1', page = typeof location !== 'undefined';
export const sweepTry = page && (TEST_BUILD != null || /^(127\.0\.0\.1|localhost)$/.test(location.hostname));
let kept = {}, only = null, but = null;
if (sweepTry) {
try { kept = JSON.parse(localStorage.getItem(KEPT) || '{}') || {}; } catch (e) { kept = {}; }
const q = new URLSearchParams(location.search).get('sweep');
if (q === '0') only = new Set();
else if (q === '1') but = new Set();
else if (q) { const ks = q.split(',').map((k) => k.trim()).filter(Boolean); if (ks.every((k) => k[0] === '-')) but = new Set(ks.map((k) => k.slice(1))); else only = new Set(ks); }
}
export function sweep(k) {
const s = SWEEP[k]; if (!s) return false;
if (only) return only.has(k);
if (but) return !but.has(k);
if (sweepTry && kept[k] !== undefined) return !!kept[k];
return !!s.on;
}
export function sweepSet(k, v) {
if (!sweepTry) return;
if (k === '*') kept = v ? {} : Object.fromEntries(Object.keys(SWEEP).map((x) => [x, 0])); else kept[k] = v ? 1 : 0;
try { localStorage.setItem(KEPT, JSON.stringify(kept)); } catch (e) { }
}
if (page && typeof document !== 'undefined') for (const k of Object.keys(SWEEP)) if (sweep(k)) document.documentElement.classList.add('sw-' + k);

