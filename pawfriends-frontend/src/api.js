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

  const response = await fetch(API_URL + '/api' + path, { ...options, headers, body });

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

// Date helpers for showing dates
export function niceDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function niceDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
