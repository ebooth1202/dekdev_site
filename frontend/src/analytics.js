// First-party, cookieless page tracking for www.ondeksolutions.org.
// Sends small beacons to /api/t (backend/routes/traffic.py). No cookies, no
// third parties, nothing stored in the browser except the owner's opt-out flag.
//   ?notrack  -> stop counting this browser (saved in localStorage)
//   ?track    -> count it again
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ENDPOINT = '/api/t';
const MAX_MS = 30 * 60 * 1000;

let current = null; // { id, visibleSince, ms }
let firstView = true;
let listenersAdded = false;

function optedOut() {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has('notrack')) localStorage.setItem('ods_notrack', '1');
    if (q.has('track')) localStorage.removeItem('ods_notrack');
    return localStorage.getItem('ods_notrack') === '1' || navigator.webdriver === true;
  } catch (e) {
    return false;
  }
}

function rid() {
  const a = new Uint8Array(12);
  (window.crypto || window.msCrypto).getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

function send(data) {
  try {
    const body = JSON.stringify({ h: window.location.hostname, ...data });
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    fetch(ENDPOINT, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch (e) {
    /* tracking must never break the page */
  }
}

function engagedMs() {
  if (!current) return 0;
  let ms = current.ms;
  if (current.visibleSince) ms += Date.now() - current.visibleSince;
  return Math.min(ms, MAX_MS);
}

function flush() {
  if (!current) return;
  const ms = engagedMs();
  if (ms > 0) send({ t: 'leave', id: current.id, ms });
}

function addListeners() {
  if (listenersAdded) return;
  listenersAdded = true;
  document.addEventListener('visibilitychange', () => {
    if (!current) return;
    if (document.visibilityState === 'hidden') {
      if (current.visibleSince) {
        current.ms += Date.now() - current.visibleSince;
        current.visibleSince = null;
      }
      flush();
    } else if (!current.visibleSince) {
      current.visibleSince = Date.now();
    }
  });
  window.addEventListener('pagehide', flush);
  // Clicks through to the Workflow Snapshot
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a && a.href.indexOf('start.ondeksolutions.org') !== -1) trackEvent('snapshot_link');
  }, true);
}

export function trackPageview(path) {
  if (optedOut()) return;
  addListeners();
  flush(); // time spent on the previous page of this visit
  current = { id: rid(), visibleSince: document.visibilityState === 'hidden' ? null : Date.now(), ms: 0 };
  const data = {
    t: 'pv', id: current.id, p: path,
    z: (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 60),
    l: (navigator.language || '').slice(0, 20),
    w: window.screen ? window.screen.width : null,
  };
  if (firstView) {
    const q = new URLSearchParams(window.location.search);
    data.f = 1;
    data.r = document.referrer || '';
    data.u = { s: q.get('utm_source') || q.get('ref') || '', m: q.get('utm_medium') || '', c: q.get('utm_campaign') || '' };
    firstView = false;
  }
  send(data);
}

export function trackEvent(name) {
  if (optedOut()) return;
  send({ t: 'ev', n: name, p: window.location.pathname, id: current ? current.id : null });
}

// Mount once inside the Router.
export function PageTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);
  return null;
}
