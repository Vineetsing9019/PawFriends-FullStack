// Talks to the Spring Boot API. Every call goes through here.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

// "/" on your PC, "/PawFriends-FullStack/" on GitHub Pages
export const BASE = import.meta.env.BASE_URL;

// When the site was opened: main.jsx pings the server at this moment so it starts waking up at once
export const OPENED_AT = Date.now();
export function wakeServer() {
  fetch(API_URL + '/api/ping').catch(() => { /* asleep or offline: the normal calls wait and retry */ });
}

// The pet photo: a sample name ("bella.jpg"), an uploaded file ("/uploads/x.jpg") or a full link
export function imageUrl(image) {
  if (!image) return BASE + 'images/no-photo.svg';
  if (image.startsWith('http')) return image;
  if (image.startsWith('/uploads')) return API_URL + image;
  return BASE + 'images/' + image.replace(/^\/?images\//, '');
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
export async function api(path, options = {}) {
  if (!options.method && isPublicRead(path)) return readFast(path, options);
  return callApi(path, options);
}

// Public pages (pet lists, a pet's details, types, stats, stories) must not wait a minute while the free
// server wakes up. Every answer is saved in the browser; when the server is slow, the saved copy is shown
// at once (or, on a first visit, the copy that was saved when the site was built: snapshot.json), and the
// fresh answer replaces the saved one for the next page. Logins, forms and admin pages always wait for the server.
const PUBLIC_READ = /^\/(pets(\/\d+|\/adopted)?|categories|stats|stories)$/;
function isPublicRead(path) { return PUBLIC_READ.test(path); }

let snapshot = null;
function loadSnapshot() {
  if (!snapshot) snapshot = fetch(BASE + 'snapshot.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  return snapshot;
}

async function savedCopy(path) {
  try {
    const saved = localStorage.getItem('pf-cache:' + path);
    if (saved) return JSON.parse(saved);
  } catch { /* nothing saved */ }
  const snap = await loadSnapshot();
  return snap[path];
}

function readFast(path, options) {
  const fresh = callApi(path, options).then(data => {
    try { localStorage.setItem('pf-cache:' + path, JSON.stringify(data)); } catch { /* storage full */ }
    return data;
  });
  const slow = new Promise(res => setTimeout(res, 2500)).then(() => savedCopy(path));
  return new Promise((resolve, reject) => {
    let done = false;
    fresh.then(d => { if (!done) { done = true; resolve(d); } })
      .catch(e => savedCopy(path).then(c => { if (!done) { done = true; c !== undefined ? resolve(c) : reject(e); } }));
    slow.then(c => { if (!done && c !== undefined) { done = true; resolve(c); } });
  });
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

  const response = await fetchWithWakeUp(API_URL + '/api' + path, { ...options, headers, body });

  if (response.status === 401 && token) {
    // the token is old or wrong: log out and go to the login page
    localStorage.clear();
    window.location.href = BASE + 'login?expired=1';
    throw new Error('Please login again');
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
