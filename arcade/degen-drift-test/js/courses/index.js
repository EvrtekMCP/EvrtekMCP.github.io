
import { EMBER_BAY } from './ember-bay.js?v=1.4.2-smooth1';
import { DRYDOCK, SALT_PIER, BLACKTIDE } from './harbour.js?v=1.4.2-smooth1';
import { RED_MESA, DUST_DEVIL, SCORPION, SNAKEBITE } from './canyon.js?v=1.4.2-smooth1';
import { PINE_HOLLOW, CEDAR, WIDOWMAKER, SAWBLADE } from './mountain.js?v=1.4.2-smooth1';
import { AFTERGLOW, CHROME, MIDNIGHT, FEEDBACK } from './neon.js?v=1.4.2-smooth1';
import { FROSTLINE, SKYLINE, KNIVES, CLOUDBREAK } from './summit.js?v=1.4.2-smooth1';
import { CINDER, OBSIDIAN, FURNACE, RIM } from './caldera.js?v=1.4.2-smooth1';
import { AURORA, THUNDERHEAD, GRAVITY, LAST_EXIT } from './starway.js?v=1.4.2-smooth1';
export const REGIONS = [
{ id: 'harbour', name: 'Harbour', blurb: 'Dockside loops, after the forklifts go home.' },
{ id: 'canyon', name: 'Canyon', blurb: 'Cutbacks in red rock. Nobody can hear you out here.' },
{ id: 'mountain', name: 'Mountain Pass', blurb: 'Pine switchbacks where the locals come to show off.' },
{ id: 'neon', name: 'Neon City', blurb: 'Downtown after dark, borrowed for the night.' },
{ id: 'summit', name: 'Summit', blurb: 'The nastiest touge there is, at the top of the world.' },
{ id: 'caldera', name: 'Caldera', blurb: 'An island that is still on fire. The road is the cool part.' },
{ id: 'starway', name: 'Starway', blurb: 'A highway over a thunderstorm. Nobody built it. Nobody will say who races it.' },
];
export const COURSES = [DRYDOCK, SALT_PIER, EMBER_BAY, BLACKTIDE, RED_MESA, DUST_DEVIL, SCORPION, SNAKEBITE, PINE_HOLLOW, CEDAR, WIDOWMAKER, SAWBLADE, AFTERGLOW, CHROME, MIDNIGHT, FEEDBACK, FROSTLINE, SKYLINE, KNIVES, CLOUDBREAK,
CINDER, OBSIDIAN, FURNACE, RIM, AURORA, THUNDERHEAD, GRAVITY, LAST_EXIT];
export const DIFF_MAX = 120, STAR_MAX = COURSES.length * 3;
COURSES.forEach((c, i) => { c.number = i + 1; });
export const courseById = (id) => COURSES.find((c) => c.id === id) || COURSES[0];

