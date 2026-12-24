'use strict';
// ---------------------------------------------------------------------------
// THE ORDER OF PLAY. Contract section 7. Ten worlds, three levels each.
//
// A level named here that no script has registered is left out of the game: the
// map has no stop for it and the next one follows on. So a level is added by
// writing its file and its script tag, and nothing here has to change.
// ---------------------------------------------------------------------------

var Campaign = [];

function registerCampaign(list) { Campaign = list; }

// The levels of world w that this build really has.
function campaignLevels(w) {
  var all = Campaign[w] ? Campaign[w].levels : [], out = [];
  for (var i = 0; i < all.length; i++) if (levelDoc(all[i])) out.push(all[i]);
  return out;
}
// Every level in the order of play: { id, w (world), n (which of the world's), last }.
var CampaignRoute = null;
function campaignRoute() {
  if (CampaignRoute) return CampaignRoute;
  CampaignRoute = [];
  for (var w = 0; w < Campaign.length; w++) {
    var L = campaignLevels(w);
    for (var i = 0; i < L.length; i++) CampaignRoute.push({ id: L[i], w: w, n: i, last: i === L.length - 1 });
  }
  return CampaignRoute;
}
function campaignIndex(id) {
  var R = campaignRoute();
  if (id && id === campaignOwn()) return 0;
  for (var i = 0; i < R.length; i++) if (R[i].id === id) return i;
  return -1;
}
// THE OWNER'S OWN CUT of the first level (js/flow.js, FLOW_OPENER) stands beside the new one: the same stop on the map, a button of
// its own there, and either of the two opens the way to the next. '' when there is only one.
function campaignOwn() {
  var R = campaignRoute(), own = typeof FLOW_OPENER === 'undefined' ? '' : FLOW_OPENER;
  return own && R.length && R[0].id !== own && levelDoc(own) ? own : '';
}
// What save `d` knows of stop i (rank, time): of the new cut, or of the old one when only that has been finished.
function campaignRec(i, d) {
  var L = d && d.levels, r = L && L[campaignRoute()[i].id], o = L && i === 0 && campaignOwn() ? L[campaignOwn()] : null;
  return o && o.done && !(r && r.done) ? o : r;
}
function campaignDone(i) { var r = campaignRec(i, Save.d); return !!(r && r.done); }
// One after the other: a level opens when the one before it has been finished,
// so a world opens when the world before it has.
function campaignOpen(i) {
  if (i <= 0 || (typeof Flow !== 'undefined' && Flow.unlock)) return true;
  return campaignDone(i) || campaignDone(i - 1);
}
// The first level not finished yet, or -1 when he has done the lot.
function campaignFrontier() {
  var R = campaignRoute();
  for (var i = 0; i < R.length; i++) if (!campaignDone(i)) return i;
  return -1;
}
// How many lost letters a level holds: counted off the level itself.
function campaignLetters(id) {
  var doc = levelDoc(id), n = 0, a;
  if (!doc) return 0;
  a = doc.items || []; for (var i = 0; i < a.length; i++) if (a[i].kind === 'letter') n++;
  return Math.min(3, n);
}

registerCampaign([
  { id: 'w01', name: 'NEIGHBOURHOOD',      levels: ['w01-1', 'w01-2', 'w01-3'] },
  { id: 'w02', name: 'HIGH STREET',        levels: ['w02-1', 'w02-2', 'w02-3'] },
  { id: 'w03', name: 'NIGHT MAIL TRAIN',   levels: ['w03-1', 'w03-2', 'w03-3'] },
  { id: 'w04', name: 'SORTING WORKS',      levels: ['w04-1', 'w04-2', 'w04-3'] },
  { id: 'w05', name: 'HARBOUR',            levels: ['w05-1', 'w05-2', 'w05-3'] },
  { id: 'w06', name: 'SNOW PASS',          levels: ['w06-1', 'w06-2', 'w06-3'] },
  { id: 'w07', name: 'STORM MOOR',         levels: ['w07-1', 'w07-2', 'w07-3'] },
  { id: 'w08', name: 'DEAD LETTER OFFICE', levels: ['w08-1', 'w08-2', 'w08-3'] },
  { id: 'w09', name: 'AIR MAIL',           levels: ['w09-1', 'w09-2', 'w09-3'] },
  { id: 'w10', name: 'RETURN TO SENDER',   levels: ['w10-1', 'w10-2', 'w10-3'] }
]);
