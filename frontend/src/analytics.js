// First-party, cookieless page tracking for www.ondeksolutions.org.
// Sends small beacons to /api/t (backend/routes/traffic.py). No cookies, no
// third parties, nothing stored in the browser except the owner's opt-out flag.
// Never records anything typed into a form or the chat: only page views, time
// on page, scroll depth, time each part of a page was on screen, and which
// links and buttons were clicked (by their own on-page label).
//   ?notrack  -> stop counting this browser (saved in localStorage)
//   ?track    -> count it again
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ENDPOINT = '/api/t';
const MAX_MS = 30 * 60 * 1000;

// Parts of a page whose on-screen time is measured. A part counts as "seen"
// while at least half of it (or half the screen, for tall parts) is visible.
const AREA_SELECTOR = [
  'main header', 'main section', 'main aside', 'main [data-track-section]',
  'main .service-card', 'main .package-card', 'main .snapshot-card', 'main .flexible-terms',
].join(',');

let current = null; // { id, visibleSince, ms, scroll, events: Set }
let firstView = true;
let listenersAdded = false;
let areas = new Map(); // element -> { label, ms, since, visible }
let observer = null;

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

const clean = (s, n = 60) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// ---------- Sections on screen ----------

function areaLabel(el) {
  if (el.dataset && el.dataset.trackSection) return clean(el.dataset.trackSection);
  if (el.matches('main header, .hero')) return 'Top of page';
  const aria = el.getAttribute('aria-label');
  if (aria) return clean(aria);
  const by = el.getAttribute('aria-labelledby');
  const byEl = by && document.getElementById(by);
  const eyebrow = el.querySelector(':scope > .container > .section-header .eyebrow, :scope > .section-header .eyebrow');
  if (eyebrow) return clean(eyebrow.textContent);
  if (byEl) return clean(byEl.textContent);
  const h = el.querySelector('h1, h2, h3');
  if (h) return clean(h.textContent);
  return el.id ? clean(el.id) : '';
}

function areaOf(el) {
  let node = el;
  while (node && node !== document.body) {
    if (areas.has(node)) return areas.get(node).label;
    node = node.parentElement;
  }
  if (el.closest('.chatbot-container, .chatbot-toggle')) return 'Chat';
  if (el.closest('footer')) return 'Footer';
  if (el.closest('header')) return 'Site header';
  return '';
}

function onIntersect(entries) {
  const now = Date.now();
  const vh = window.innerHeight || 800;
  entries.forEach((en) => {
    const a = areas.get(en.target);
    if (!a) return;
    const need = 0.5 * Math.min(en.boundingClientRect.height, vh);
    a.visible = en.isIntersecting && en.intersectionRect.height >= need;
    const counting = a.visible && document.visibilityState !== 'hidden';
    if (counting && !a.since) a.since = now;
    else if (!counting && a.since) { a.ms += now - a.since; a.since = null; }
  });
}

function scanAreas() {
  if (!observer) return;
  const used = new Set(Array.from(areas.values(), (a) => a.label));
  document.querySelectorAll(AREA_SELECTOR).forEach((el) => {
    if (areas.has(el)) return;
    let label = areaLabel(el);
    if (!label) return;
    let n = 2;
    const base = label;
    while (used.has(label)) label = `${base} (${n++})`;
    used.add(label);
    areas.set(el, { label, ms: 0, since: null, visible: false });
    observer.observe(el);
  });
}

function startAreas() {
  if (observer) observer.disconnect();
  areas = new Map();
  observer = null;
  if (!('IntersectionObserver' in window)) return;
  const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);
  observer = new IntersectionObserver(onIntersect, { threshold: thresholds });
  scanAreas();
  setTimeout(scanAreas, 700);
  setTimeout(scanAreas, 2500);
}

function pauseAreas(hidden) {
  const now = Date.now();
  areas.forEach((a) => {
    if (hidden && a.since) { a.ms += now - a.since; a.since = null; }
    if (!hidden && a.visible && !a.since) a.since = now;
  });
}

function areaTimes() {
  const now = Date.now();
  const out = {};
  let count = 0;
  areas.forEach((a) => {
    const ms = Math.min(a.ms + (a.since ? now - a.since : 0), MAX_MS);
    if (ms >= 500 && count < 40) { out[a.label] = ms; count += 1; }
  });
  return out;
}

// ---------- Scroll depth ----------

function measureScroll() {
  if (!current) return;
  const doc = document.documentElement;
  const total = Math.max(doc.scrollHeight, document.body.scrollHeight, 1);
  const seen = (window.scrollY || doc.scrollTop || 0) + (window.innerHeight || 0);
  current.scroll = Math.max(current.scroll, Math.min(100, Math.round((100 * seen) / total)));
}

let scrollQueued = false;
function onScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  window.requestAnimationFrame(() => { scrollQueued = false; measureScroll(); });
}

// ---------- Clicks ----------

function clickTarget(a) {
  const href = a.getAttribute('href') || '';
  if (href.startsWith('mailto:')) return 'email';
  if (href.startsWith('tel:')) return 'phone';
  try {
    const u = new URL(a.href, window.location.href);
    if (u.hostname === window.location.hostname) return u.pathname + (u.hash || '');
    if (u.hostname === 'start.ondeksolutions.org') return 'Workflow Snapshot';
    if (/calendar\.google\.com|calendar\.app\.google|calendly\.com/.test(u.hostname)) return 'Booking page';
    return u.hostname.replace(/^www\./, '');
  } catch (e) {
    return '';
  }
}

function onClick(e) {
  const el = e.target && e.target.closest ? e.target.closest('a[href], button, [role="button"], [data-track]') : null;
  if (!el) return;
  const isLink = el.matches('a[href]');
  if (isLink && el.href.indexOf('start.ondeksolutions.org') !== -1) trackEvent('snapshot_link');
  const label = clean(el.getAttribute('data-track') || el.getAttribute('aria-label') || el.textContent || el.getAttribute('title'))
    || (isLink ? clickTarget(el) : '');
  if (!label) return;
  trackEvent('click', { lb: label, sc: areaOf(el), tg: isLink ? clickTarget(el) : '' });
}

// ---------- Page views and leaving ----------

function engagedMs() {
  if (!current) return 0;
  let ms = current.ms;
  if (current.visibleSince) ms += Date.now() - current.visibleSince;
  return Math.min(ms, MAX_MS);
}

function flush() {
  if (!current) return;
  measureScroll();
  const ms = engagedMs();
  if (ms > 0) send({ t: 'leave', id: current.id, ms, sd: current.scroll, sec: areaTimes() });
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
      pauseAreas(true);
      flush();
    } else {
      if (!current.visibleSince) current.visibleSince = Date.now();
      pauseAreas(false);
    }
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', onClick, true);
  // Contact form: count that someone started filling it in (never what they typed)
  document.addEventListener('focusin', (e) => {
    if (e.target && e.target.closest && e.target.closest('form.contact-form')) trackOnce('contact_start');
  });
}

export function trackPageview(path) {
  if (optedOut()) return;
  addListeners();
  flush(); // time, scroll and sections for the previous page of this visit
  current = {
    id: rid(), visibleSince: document.visibilityState === 'hidden' ? null : Date.now(),
    ms: 0, scroll: 0, events: new Set(),
  };
  startAreas();
  setTimeout(measureScroll, 700);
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

export function trackEvent(name, extra) {
  if (optedOut()) return;
  send({ t: 'ev', n: name, p: window.location.pathname, id: current ? current.id : null, ...(extra || {}) });
}

// Once per page view (for "started" style events)
export function trackOnce(name) {
  if (!current || current.events.has(name)) return;
  current.events.add(name);
  trackEvent(name);
}

// Mount once inside the Router.
export function PageTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);
  return null;
}
