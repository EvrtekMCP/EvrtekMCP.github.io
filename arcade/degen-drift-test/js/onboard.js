// DEGEN DRIFT: the first play (12-03). Evrtek, via Dirigent: the first play of the Proving Grounds should explain what
// the game's objective is and give "a nice little ease-in tutorial about how to play"; on a NEW GAME only, pick a car,
// then straight into the Proving Grounds' first play (the guided tutorial); once they have done it at least once, an
// invitation can flash up after the car pick (and on later new games or returns) that they can accept or decline; don't
// nag (once per session at most, never during a run); existing saves are never forced in, they get the invitation once.
// The first play itself (the objective, the lessons, SKIP, the finish) is js/proving/proving.js; this is only the way in
// and what is remembered, in the settings (one per device, as the tutorial's toggle is: a later new game is not a new
// player), as settings.pgFirst:
//   'new'     a device with no save when this version first ran: the next car pick goes straight into the first play
//   'invite'  a device that had saves already (an existing player): never forced in, the card once
//   'asked'   the card shown once and turned down, the first play never done: not asked again
//   'done'    the first play left any way (finished, skipped, exited) or the lot visited at all: the card at most once a
//             session, after a car pick or on a return (CONTINUE into the title)
// A session that has been in the lot is not asked again either. The card lives on the menu screen it came up on (the
// worlds after a pick, the title on a return), so a run, or any other screen, takes it away.
// 12-03 (ruling 66, the new-player review's M10: "Eight taps and two menus deep before the first metre of road"): a NEW
// career goes from its pick (and the first play, when that is due) straight into its first race, DRYDOCK RUN, with no
// world or course menu on the way; the card, when it is due, waits for the first menu the player lands on after it.
// 12-03 (ruling 69, Evrtek: "on a new game you get immediately dropped into the first race after picking a car. The game should
// start with a selection to either 'go drifting' or 'go practice'. The drifting drops into level 1. The go practice lands in the
// proving grounds"): a NEW career's pick lands on that choice (choose(), below), every new game, whatever this device has done.
// THE DEAL (its two lines, the proving grounds' first card until now) heads it, so every new game sees it once whichever way it
// goes. GO DRIFTING: DRYDOCK RUN's tip screen and lights (firstRace), and the card counts as asked (the player saw practice and
// went racing). GO PRACTICE: the proving grounds as the worlds' card opens them (the first play's lessons while pgFirst is not
// 'done'), without the deal card it has just seen; their READY's Let's race is the first race, their Exit and SKIP come back
// here (where the player came from), Back to garage the garage. Back here: the title
import * as ART from './art.js?v=1.3.2-garage1';
import * as G from './garage.js?v=1.3.2-garage1';
import { COURSES } from './courses/index.js?v=1.3.2-garage1';
import { BODIES } from './carbodies.js?v=1.3.2-garage1';
import { bodyOf } from './data/cars.js?v=1.3.2-garage1';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
// the automated tests pick cars through the menus by the dozen and expect the worlds after: under ?test this is off
// unless the URL asks for it (&onboard, tools/test/proving.mjs onboard)
export const ON = !Q.has('test') || Q.has('onboard');
let asked = false; // the card shown, or the lot visited, this session
let due = false; // the card held back by a new career's first race, for the next menu landed on

// at boot, once: what this device is (the caller saves the settings when this says it changed them)
export function boot(settings, anySave) {
  if (!ON || settings.pgFirst) return false;
  settings.pgFirst = anySave ? 'invite' : 'new';
  return true;
}
// this visit to the lot is the first play (proving.js: the objective, the lessons' finish, SKIP)
export const firstPlay = (g) => ON && g.settings.pgFirst !== 'done';
// the lot left any way: done, and nothing more asked this session
export function done(g) {
  asked = true;
  if (!ON || g.settings.pgFirst === 'done') return;
  g.settings.pgFirst = 'done'; g.saveSettings();
}
// PICK YOUR RIDE, the car picked: a new player straight into the first play, and its way out straight into the first race
// (12-03, ruling 66); any other new career straight into the first race; a career that has raced (a pick after its last car
// went) to the worlds, and the card if it is due
export function afterPick(ui) {
  const g = ui.g, p = g.progress, fresh = isFresh(p);
  if (ON && fresh) { choose(ui); return; } // 12-03 (ruling 69): GO DRIFTING or GO PRACTICE
  if (ON && g.settings.pgFirst === 'new') {
    asked = true;
    g.openProvingGrounds({ first: true, back: fresh ? 'race' : 'worlds' }).then((ok) => { if (!ok) { if (fresh) firstRace(g); else ui.worlds(); } });
    return;
  }
  if (ON && fresh) { firstRace(g); due = true; return; } // (after: the title it passes through is no landing)
  ui.worlds(); offer(ui, 'worlds');
}
// a new career: no race run, no best anywhere
const isFresh = (p) => !p.runs && !Object.keys(p.best || {}).length;
// a new career's first race: the first course, its tip screen, the lights (js/proving/proving.js exit('race') too)
export function firstRace(g) { g.toTitle(); g.choose(COURSES[0].id); g.ui.launch('first', 'run'); }

// ---- 12-03 (ruling 69): the new game's choice ----------------------------------------------------------------------------
// THE DEAL's two pictures (the proving grounds' first card had them; js/proving/proving.js takes them from here)
const SV = (body, vb = '0 0 40 40') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
export const DEAL_ZONE = SV('<path d="M4 34 Q20 6 36 30" fill="none" stroke="#36f2ff" stroke-width="9" opacity="0.3"/><path d="M4 34 Q20 6 36 30" fill="none" stroke="#ff3fa4" stroke-width="2.4"/><g transform="translate(19 17) rotate(-12)"><rect x="-6" y="-3.3" width="12" height="6.6" rx="2.2" fill="#8a5cff" stroke="#fff" stroke-width="1"/></g>');
export const DEAL_WIN = SV('<path d="M10 9 L12.6 15.2 L19.2 15.6 L14.1 19.8 L15.8 26.3 L10 22.7 L4.2 26.3 L5.9 19.8 L0.8 15.6 L7.4 15.2 Z" fill="#ffd25a" stroke="#7a4a00" stroke-width="1.2"/><path d="M19.5 19 h4 M22 16.5 l2.5 2.5 l-2.5 2.5" stroke="#e9e0ff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 27 L27 15 L31 20 L34 13 L37 20 L39.5 15 L39.5 27 Z" fill="#ff3fa4" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>');
export const DEAL_LINES = ['Drift in the glow. Points earn stars.', 'Stars open worlds. Beat all seven foes to win.'];
// GO PRACTICE's picture: cones, the car's arc of tyre smoke round them, the lot's line
const PRACTICE = `<svg class="ngart" viewBox="0 0 120 64" aria-hidden="true"><path d="M6 56h108" stroke="#36f2ff" stroke-width="2" opacity="0.45" stroke-dasharray="6 5"/>
  <path d="M22 50 C22 14 98 14 98 50" fill="none" stroke="#e9e0ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 7" opacity="0.55"/>
  <g fill="#ff9a3c"><path d="M38 52 L43 34 L48 52 Z"/><rect x="35" y="51" width="16" height="3" rx="1"/><path d="M72 52 L77 34 L82 52 Z"/><rect x="69" y="51" width="16" height="3" rx="1"/></g>
  <g fill="#fff" opacity="0.85"><rect x="41" y="44" width="4" height="2.4"/><rect x="75" y="44" width="4" height="2.4"/></g>
  <g transform="translate(92 22) rotate(32)"><rect x="-10" y="-5" width="20" height="10" rx="3.4" fill="#ff3fa4" stroke="#fff" stroke-width="1.4"/><rect x="-3" y="-3.6" width="7" height="7.2" rx="1.6" fill="#2a0a20" opacity="0.6"/></g></svg>`;
// GO DRIFTING's: the car just picked, from the side in its paint, sliding through the glow
const GLOW = `<svg class="ngglow" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 Q60 2 120 30" fill="none" stroke="#36f2ff" stroke-width="16" opacity="0.28"/><path d="M0 34 Q60 2 120 30" fill="none" stroke="#ff3fa4" stroke-width="3"/></svg>`;
const NG_CSS = `
.newgo { margin: auto; width: min(44rem, 94vw); padding: 1.1rem 1.3rem 1rem; text-align: center; gap: 0.2rem; }
.newgo .phead { display: grid; place-items: center; }
.newgo .phead .lt { height: 2.2rem; margin: 0 auto; }
.newgo .ngdeal { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem 1.6rem; margin: 0.45rem auto 0.95rem; }
.newgo .ngdeal .pgl { display: flex; align-items: center; gap: 0.6rem; font-weight: 800; line-height: 1.25; color: #e9e0ff; text-align: left; max-width: 19rem; }
.newgo .ngdeal .pgl svg { width: 2.3rem; height: 2.3rem; flex: none; }
.newgo .ngpick { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; }
.newgo .ngbtn { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 0.45rem; min-height: 12.5rem;
  padding: 0.7rem 0.6rem 0.85rem; border-radius: 1rem; cursor: pointer; color: #fff; font: inherit; overflow: hidden;
  background: linear-gradient(180deg, rgba(30,12,60,0.92), rgba(12,6,28,0.96)); border: 2px solid var(--ng); box-shadow: 0 0 22px var(--ngg), inset 0 0 30px rgba(0,0,0,0.45);
  transition: transform 0.12s ease, box-shadow 0.12s ease; }
.newgo .ngbtn.drift { --ng: #ff3fa4; --ngg: rgba(255,63,164,0.4); --ngh: rgba(255,63,164,0.7); }
.newgo .ngbtn.practice { --ng: #36f2ff; --ngg: rgba(54,242,255,0.35); --ngh: rgba(54,242,255,0.65); }
.newgo .ngbtn:hover, .newgo .ngbtn:focus-visible { transform: translateY(-2px) scale(1.02); box-shadow: 0 0 34px var(--ngh), inset 0 0 30px rgba(0,0,0,0.45); outline: none; }
.newgo .ngbtn:active { transform: scale(0.98); }
.newgo .ngpic { position: relative; flex: 1; width: 100%; display: flex; align-items: center; justify-content: center; min-height: 6rem; }
.newgo .ngpic .ngglow { position: absolute; left: 4%; bottom: 8%; width: 92%; height: 62%; }
.newgo .ngpic .carside { position: relative; width: 74%; max-width: 15rem; height: auto; transform: rotate(-3deg); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.55)); }
.newgo .ngpic .ngart { width: 78%; max-width: 15rem; height: auto; }
.newgo .ngname { height: 2rem; margin: 0 auto; }
.newgo .ngtag { font: 900 0.7rem var(--font); letter-spacing: 0.2em; padding: 0.22rem 0.6rem; border-radius: 0.5rem; color: var(--ng); background: rgba(0,0,0,0.4); border: 1px solid var(--ngg); }
.newgo .pfoot { margin-top: 0.85rem; display: flex; justify-content: center; }
.short .newgo { padding: 0.55rem 0.9rem 0.6rem; }
.short .newgo .phead .lt { height: 1.5rem; }
.short .newgo .ngdeal { margin: 0.25rem auto 0.5rem; gap: 0.3rem 1.2rem; } .short .newgo .ngdeal .pgl { font-size: 0.8rem; max-width: 17rem; } .short .newgo .ngdeal .pgl svg { width: 1.7rem; height: 1.7rem; }
.short .newgo .ngpick { gap: 0.7rem; } .short .newgo .ngbtn { min-height: 0; gap: 0.3rem; padding: 0.4rem 0.5rem 0.55rem; } .short .newgo .ngpic { min-height: 4.4rem; }
.short .newgo .ngpic .carside, .short .newgo .ngpic .ngart { max-width: 10rem; } .short .newgo .ngname { height: 1.4rem; } .short .newgo .pfoot { margin-top: 0.5rem; }
@media (prefers-reduced-motion: reduce) { .newgo .ngbtn { transition: none; } }`;
// the screen itself (ui.name 'newgo', over the title's painting)
export function choose(ui) {
  const g = ui.g, p = g.progress, id = p.car;
  if (!document.getElementById('newgo-style')) { const st = document.createElement('style'); st.id = 'newgo-style'; st.textContent = NG_CSS; document.head.appendChild(st); }
  ui.clear(); ui.name = 'newgo'; ui.el.classList.add('dim'); g.backdrop(true);
  const car = ART.carSide(BODIES[bodyOf(id)], G.looksOf(p, id).paint, 'carside', 'ng' + id);
  ui.el.innerHTML = `<div class="newgo panel fp"><div class="phead">${ART.title('THE DEAL')}</div>
    <div class="ngdeal"><div class="pgl">${DEAL_ZONE}<span>${DEAL_LINES[0]}</span></div><div class="pgl">${DEAL_WIN}<span>${DEAL_LINES[1]}</span></div></div>
    <div class="ngpick">
      <button class="ngbtn drift" data-act="godrift" aria-label="Go drifting"><span class="ngpic">${GLOW}${car}</span>${ART.title('GO DRIFTING', 'ngname', 'gold')}<span class="ngtag">${COURSES[0].name.toUpperCase()}</span></button>
      <button class="ngbtn practice" data-act="gopractice" aria-label="Go practice"><span class="ngpic">${PRACTICE}</span>${ART.title('GO PRACTICE', 'ngname', 'cyan')}<span class="ngtag">PROVING GROUNDS</span></button>
    </div>
    <div class="pfoot"><button class="btn back" data-act="title" data-back>Back</button></div></div>`;
}
// GO DRIFTING: the first race; practice turned down, so no card about it (an existing player's device keeps its own rule)
export function goDrift(ui) {
  const g = ui.g, s = g.settings.pgFirst; asked = true; due = false;
  if (ON && (s === 'new' || s === 'invite')) { g.settings.pgFirst = 'asked'; g.saveSettings(); }
  firstRace(g);
}
// GO PRACTICE: the lot (its first play when it is due), the deal card skipped (just seen); its ways out (proving.js exit 'newgo')
export function goPractice(ui) {
  const g = ui.g; asked = true; due = false;
  g.openProvingGrounds({ back: 'newgo', deal: false }).then((ok) => { if (!ok && g.state === 'title' && !g.pg) choose(ui); });
}
// a menu landed on (ui.js title and worlds): the card a first race held back, if it is still due
export function landed(ui, where) { if (due && !ui.g.pg && ui.g.state === 'title') { due = false; offer(ui, where); } }
// CONTINUE: a save loaded into the title
export function returned(ui) { offer(ui, 'title'); }

const CSS = `
.pginv { position: absolute; right: calc(0.9rem + var(--sr, 0px)); top: calc(0.9rem + var(--st, 0px)); z-index: 6; display: flex; align-items: center; gap: 0.7rem;
  padding: 0.55rem 0.7rem 0.55rem 0.6rem; border-radius: 0.9rem; background: rgba(12,6,28,0.92); border: 1px solid rgba(54,242,255,0.55);
  box-shadow: 0 0 18px rgba(54,242,255,0.28), 0 6px 18px rgba(0,0,0,0.5); animation: pginv-in 0.45s cubic-bezier(.2,1.4,.4,1) both; }
.pginv.worlds { top: auto; bottom: calc(1.1rem + var(--sb, 0px)); } /* (the worlds: in the free corner beside Back) */
.pginv svg.pgi-ic { width: 2.1rem; height: 2.1rem; flex: none; }
.pginv .pgit { font-size: 1.05rem; }
.pginv .pgi-b { display: flex; gap: 0.4rem; }
.pginv.away { animation: pginv-out 0.25s ease-in both; }
@keyframes pginv-in { from { opacity: 0; transform: translateY(-1rem) scale(0.92); } to { opacity: 1; transform: none; } }
@keyframes pginv-out { to { opacity: 0; transform: translateY(-0.8rem) scale(0.95); } }
@media (prefers-reduced-motion: reduce) { .pginv, .pginv.away { animation: none; } }`;
// the worlds card's mark (a car's arc of tyre smoke round a cone), small
const ICON = `<svg class="pgi-ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 30 A14 14 0 1 1 30 31" fill="none" stroke="#36f2ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 4"/><path d="M20 13 L24.5 26 H15.5 Z" fill="#ff9a3c"/><rect x="14" y="25.5" width="12" height="2.6" rx="1" fill="#ff9a3c"/><rect x="25" y="27" width="9" height="5" rx="1.6" fill="#ff3fa4" transform="rotate(-28 29.5 29.5)"/></svg>`;

// the card: PROVING GROUNDS? with Let's go and Not now, on the screen the player is on
function offer(ui, where) {
  const g = ui.g, s = g.settings.pgFirst;
  if (!ON || asked || !(s === 'done' || s === 'invite' || s === 'new') || g.state !== 'title' || g.pg || ui.name !== where) return;
  asked = true;
  if (s !== 'done') { g.settings.pgFirst = 'asked'; g.saveSettings(); } // (an existing save gets it once)
  if (!document.getElementById('pginv-style')) { const st = document.createElement('style'); st.id = 'pginv-style'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'pginv ' + where; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Proving grounds?');
  el.innerHTML = `${ICON}${ART.title('PROVING GROUNDS?', 'pgit', 'cyan')}<span class="pgi-b"><button class="btn small primary" data-act="pginv" data-where="${where}">Let's go</button><button class="btn small" data-act="pginvx">Not now</button></span>`;
  ui.el.appendChild(el);
}
// its buttons (ui.js act): Let's go opens the lot (its way out back to where the card was); Not now puts it away
export function accept(ui, where) {
  const el = ui.el.querySelector('.pginv'); if (el) el.remove();
  ui.g.openProvingGrounds({ back: where === 'worlds' ? 'worlds' : 'title' });
}
export function dismiss(ui) {
  const el = ui.el.querySelector('.pginv'); if (!el) return;
  el.classList.add('away'); setTimeout(() => el.remove(), 260);
}
// for the tests: what this session has done
export const state = () => ({ on: ON, asked, due });
