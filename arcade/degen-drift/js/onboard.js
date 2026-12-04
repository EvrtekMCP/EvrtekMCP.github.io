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
import * as ART from './art.js?v=1.2.8';
import { COURSES } from './courses/index.js?v=1.2.8';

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
  const g = ui.g, p = g.progress, fresh = !p.runs && !Object.keys(p.best || {}).length;
  if (ON && g.settings.pgFirst === 'new') {
    asked = true;
    g.openProvingGrounds({ first: true, back: fresh ? 'race' : 'worlds' }).then((ok) => { if (!ok) { if (fresh) firstRace(g); else ui.worlds(); } });
    return;
  }
  if (ON && fresh) { firstRace(g); due = true; return; } // (after: the title it passes through is no landing)
  ui.worlds(); offer(ui, 'worlds');
}
// a new career's first race: the first course, its tip screen, the lights (js/proving/proving.js exit('race') too)
export function firstRace(g) { g.toTitle(); g.choose(COURSES[0].id); g.ui.launch('first', 'run'); }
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
export const state = () => ({ on: ON, asked });
