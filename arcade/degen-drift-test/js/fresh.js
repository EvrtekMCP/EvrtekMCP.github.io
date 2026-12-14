// DEGEN DRIFT 1.3.0 (12-06, Evrtek: "different people loading the game are getting different versions or sort of mashes of
// the current version and like previous versions"): every time the game opens, and every time it comes back to the front
// (a home-screen app woken from sleep), it asks the server which version is current, past every cache. An old copy reloads
// itself onto the new one. version.json is written by tools/stage.mjs; a later clean break can name a new address in it
// ("url") and every copy still open moves there. One reload per version per visit, so a slow cache can never loop it.
import { VERSION } from './config.js?v=1.3.2-garage1';
const check = () => {
  if (typeof location === 'undefined' || location.protocol === 'file:') return;
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j || !j.version || (j.version === VERSION && !j.url)) return;
    const to = new URL(j.url || location.href, location.href);
    if (j.version === VERSION && to.pathname === location.pathname) return;
    try { const k = 'dd.fresh'; if (sessionStorage.getItem(k) === j.version) return; sessionStorage.setItem(k, j.version); } catch (e) { /* no session storage: one try is all a page gets anyway */ }
    if (!j.url) to.search = location.search;
    to.searchParams.set('v', j.version); to.hash = location.hash;
    location.replace(to.href);
  }).catch(() => { /* offline: play what is here */ });
};
check();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
