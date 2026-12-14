// Talks to the Spring Boot API. Every call goes through here.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

// "/" on your PC, "/PawFriends-FullStack/" on GitHub Pages
export const BASE = import.meta.env.BASE_URL;

// The pet photo: a sample name ("bella.jpg"), an uploaded file ("/uploads/x.jpg") or a full link
export function imageUrl(image) {
  if (!image) return BASE + 'images/no-photo.svg';
  if (image.startsWith('http')) return image;
  if (image.startsWith('/uploads')) return API_URL + image;
  return BASE + 'images/' + image;
}

// api('/pets')                         -> GET
// api('/requests', { method: 'POST', body: {...} })
// Adds the login token, sends JSON, and throws an Error with the server's message when it fails.
export async function api(path, options = {}) {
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
