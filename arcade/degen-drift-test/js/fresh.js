
import { VERSION } from './config.js?v=1.4.2-smooth1';
const check = () => {
if (typeof location === 'undefined' || location.protocol === 'file:') return;
fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
if (!j || !j.version || (j.version === VERSION && !j.url)) return;
const to = new URL(j.url || location.href, location.href);
if (j.version === VERSION && to.pathname === location.pathname) return;
try { const k = 'dd.fresh'; if (sessionStorage.getItem(k) === j.version) return; sessionStorage.setItem(k, j.version); } catch (e) { }
if (!j.url) to.search = location.search;
to.searchParams.set('v', j.version); to.hash = location.hash;
location.replace(to.href);
}).catch(() => { });
};
check();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });

