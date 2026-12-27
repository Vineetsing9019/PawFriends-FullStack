// Talks to the Spring Boot API. Every call goes through here.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

// "/" on your PC, "/PawFriends-FullStack/" on GitHub Pages
export const BASE = import.meta.env.BASE_URL;

// When the site was opened: main.jsx pings the server at this moment so it starts waking up at once
export const OPENED_AT = Date.now();
export function wakeServer() {
  fetch(API_URL + '/api/ping').then(r => r.text()).catch(() => { /* asleep or offline: the normal calls wait and retry */ });
}

// The pet photo: a sample name ("bella.jpg"), an uploaded file ("/uploads/x.jpg") or a full link.
// Anything else (for example "javascript:...") gets the paw placeholder, so the browser never asks for a junk address.
export function imageUrl(image) {
  if (!image) return BASE + 'images/no-photo.svg';
  if (/^https?:\/\//i.test(image)) return image;
  if (image.startsWith('/uploads/')) return API_URL + image;
  if (/^(\/?images\/)?[\w.-]+\.(jpe?g|png|webp|svg)$/i.test(image)) return BASE + 'images/' + image.replace(/^\/?images\//, '');
  return BASE + 'images/no-photo.svg';
}

// A sample photo ("bella.jpg" or "/images/bella.jpg") also comes as small WebP copies:
// { 300: '.../bella-300.webp', 600: '.../bella-600.webp' }. Uploaded photos and links: null.
export function sampleWebp(image) {
  const m = /^(?:\/?images\/)?([a-z0-9_-]+)\.jpe?g$/i.exec(image || '');
  if (!m) return null;
  return { 300: BASE + 'images/' + m[1] + '-300.webp', 600: BASE + 'images/' + m[1] + '-600.webp' };
}

// Small square-ish thumbnail for lists (the 300 px WebP for sample photos)
export function thumbUrl(image) {
  return sampleWebp(image)?.[300] || imageUrl(image);
}

// api('/pets')                         -> GET
// api('/requests', { method: 'POST', body: {...} })
// Adds the login token, sends JSON, and throws an Error with the server's message when it fails.
//
// Two extra options for the public reads (pet lists, one pet, types, stats, stories):
//   api('/pets/5', { fresh: true })      always asks the server and never gives a saved copy.
//                                        Use it wherever the answer is edited or decided on (edit forms, the adopt form).
//   api('/pets', { onLive: (data, error) => ... })
//                                        when a saved copy was given first, onLive runs once the server's answer
//                                        arrives: with the new data, or with error when the server says "no" (e.g. 404).
export async function api(path, options = {}) {
  const { fresh, onLive, ...rest } = options;
  // a list asked page by page ("/pets?page=0&size=12") always goes to the server: usePaged.js keeps its own copies
  if (!rest.method && !fresh && !path.includes('?') && isPublicRead(path)) return readFast(path, rest, onLive);
  return callApi(path, rest);
}

// Public pages (pet lists, a pet's details, types, stats, stories) must not wait a minute while the free
// server wakes up. Every answer is saved in the browser; when the server is slow or cannot be reached, the
// saved copy is shown (or, on a first visit, the copy that was saved when the site was built: snapshot.json)
// and the server's answer replaces it when it arrives (onLive). A real "no" from the server (404: the pet was
// withdrawn) is never covered up by a saved copy. Logins, forms and admin pages always wait for the server.
const PUBLIC_READ = /^\/(pets(\/\d+|\/adopted|\/cities)?|categories|stats|stories)$/;
function isPublicRead(path) { return PUBLIC_READ.test(path.split('?')[0]); }

const CACHE = 'pf-cache:';
const PET_COPIES = 30;              // how many single-pet copies to keep in the browser
const memory = new Map();           // the server's answers since the site was opened: path -> data

let snapshot = null;
function loadSnapshot() {
  if (!snapshot) snapshot = fetch(BASE + 'snapshot.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  return snapshot;
}

function storedCopy(path) {
  try {
    const saved = localStorage.getItem(CACHE + path);
    if (saved) return JSON.parse(saved);
  } catch { /* nothing saved */ }
  return undefined;
}

// What we already have for a public read, without waiting: this visit's answer, else the copy saved in the
// browser. Pages start with it (no spinner, and Back returns to the same place in a list) and then call api().
export function cached(path) {
  return memory.has(path) ? memory.get(path) : storedCopy(path);
}

async function savedCopy(path) {
  const copy = cached(path);
  if (copy !== undefined) return copy;
  const snap = await loadSnapshot();
  return snap[path];
}

// For the paged lists (components/core/usePaged.js): the whole saved list without asking the server
// (this visit's answer, the browser's copy, or the copy made when the site was built), and a way to save an answer.
export function savedList(path) { return savedCopy(path); }
export function rememberList(path, data) { remember(path, data); }

function forget(path) {
  memory.delete(path);
  try { localStorage.removeItem(CACHE + path); } catch { /* no storage */ }
}

// Single pets are saved one key each ('pf-cache:/pets/12'): keep only the newest 30
function trimPetCopies(justSaved) {
  const isPet = /^pf-cache:\/pets\/\d+$/;
  let order = [];
  try { order = JSON.parse(localStorage.getItem('pf-cache-order')) || []; } catch { /* first time */ }
  if (!Array.isArray(order)) order = [];
  order = order.filter(k => k !== justSaved);
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (isPet.test(k) && k !== justSaved) keys.push(k); }
  // oldest first: copies from before this list existed, then the list's own order, then the one just saved
  const all = [...keys.filter(k => !order.includes(k)), ...order.filter(k => keys.includes(k))];
  if (justSaved) all.push(justSaved);
  while (all.length > PET_COPIES) localStorage.removeItem(all.shift());
  localStorage.setItem('pf-cache-order', JSON.stringify(all));
}

function remember(path, data) {
  memory.set(path, data);
  const key = CACHE + path;
  const text = JSON.stringify(data);
  try {
    localStorage.setItem(key, text);
  } catch {
    // storage full: drop the single-pet copies and try once more
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (/^pf-cache:\/pets\/\d+$/.test(k)) localStorage.removeItem(k); }
      localStorage.setItem(key, text);
    } catch { /* still full, or storage is off: the page works without the saved copy */ }
  }
  if (/^\/pets\/\d+$/.test(path)) { try { trimPetCopies(key); } catch { /* storage is off */ } }
}

// Could not reach the server (no answer at all) or it is still waking up (502/503/504), or it asks us to slow down:
// only then may a saved copy stand in for the answer.
export function notReached(err) { return !err.status || [408, 429, 502, 503, 504].includes(err.status); }
function same(a, b) { try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; } }

function readFast(path, options, onLive) {
  return new Promise((resolve, reject) => {
    let given = false;      // the page already has an answer (live or saved)
    let shown;              // the saved copy the page is showing, if that is what it got
    const give = copy => { if (!given && copy !== undefined) { given = true; shown = copy; resolve(copy); } };

    callApi(path, options).then(data => {
      remember(path, data);
      if (!given) { given = true; resolve(data); }
      else if (onLive && !same(shown, data)) onLive(data, null);
    }).catch(err => {
      if (notReached(err)) {
        if (!given) savedCopy(path).then(copy => { give(copy); if (!given) { given = true; reject(err); } });
        return;
      }
      // the server answered "no"
      const gone = err.status >= 400 && err.status < 500;
      if (gone) forget(path);   // withdrawn, hidden or deleted: the saved copy is wrong now
      if (!given) { given = true; reject(err); }
      else if (gone && onLive) onLive(null, err);
    });

    // slow server: after 2.5 s show the saved copy and keep waiting for the real answer
    setTimeout(() => { if (!given) savedCopy(path).then(give); }, 2500);
  });
}

// The login ended (the token is old). Only the token and the user are dropped: saved pets, drafts and
// everything else in the browser stay. auth.jsx hears this and the app carries on as a guest; a page that
// needs a login then sends the visitor to /login and back (components/Protected.jsx).
function sessionEnded() {
  try { localStorage.removeItem('token'); localStorage.removeItem('user'); } catch { /* no storage */ }
  window.dispatchEvent(new CustomEvent('pf-session-ended'));
}

async function callApi(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { ...(options.headers || {}) };
  let body = options.body;

  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const response = (await earlyAnswer(API_URL + '/api' + path, options)) || await fetchWithWakeUp(API_URL + '/api' + path, { ...options, headers, body });

  if (response.status === 401 && token && !path.startsWith('/auth/')) {
    // the token is old or wrong. If another tab already logged in again, just use the new token.
    if (localStorage.getItem('token') !== token) return callApi(path, options);
    sessionEnded();
    // a public page works without a login: ask again as a guest
    if (!options.method && isPublicRead(path)) return callApi(path, options);
    const err = new Error('Your session ended. Please log in again.');
    err.status = 401;
    err.expired = true;
    throw err;
  }

  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!response.ok) {
    const err = new Error((data && data.message) || 'Something went wrong (' + response.status + ')');
    err.data = data;
    err.status = response.status;
    throw err;
  }
  return data;
}

// index.html asks for the first screen's public data (pets, types, numbers) before this file has even
// downloaded. The first call for the same address uses that answer; a failed or "waking up" one is ignored.
async function earlyAnswer(url, options) {
  const early = !options.method && typeof window !== 'undefined' && window.__pfEarly?.[url];
  if (!early) return null;
  delete window.__pfEarly[url];
  const r = await early;
  return r && r.ok ? r : null;
}

// The free online server sleeps when nobody uses it and needs about a minute to wake up.
// While it wakes, fetch fails (or the host answers 502/503/504): wait and try again for up to 3 minutes,
// and tell the Layout to show a "waking up" bar. On your PC the first try works, so nothing changes.
async function fetchWithWakeUp(url, options) {
  const canRetry = !options.method || options.method === 'GET';
  const start = Date.now();
  let waking = false;
  try {
    while (true) {
      try {
        const r = await fetch(url, options);
        if (canRetry && [502, 503, 504].includes(r.status) && Date.now() - start < 180000) throw new Error('waking');
        return r;
      } catch (e) {
        if (!canRetry || Date.now() - start > 180000) throw new Error('Cannot reach the server. Please check your internet and try again.');
        if (!waking) { waking = true; window.dispatchEvent(new CustomEvent('pf-waking', { detail: true })); }
        await new Promise(res => setTimeout(res, 4000));
      }
    }
  } finally {
    if (waking) window.dispatchEvent(new CustomEvent('pf-waking', { detail: false }));
  }
}

// Date helpers for showing dates
export function niceDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function niceDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
