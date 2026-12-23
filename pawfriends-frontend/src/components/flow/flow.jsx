import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { api } from '../../api'
import * as rules from '../../rules'
import './flow.css'

// Small shared pieces for the adoption flow pages

// "Sun, 28 Dec 2026, 11:00 am" from "2026-12-28T11:00"
export function niceVisit(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return value;
  return d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// A free "Add to Google Calendar" link for a 1-hour visit (no Google login needed to build it)
export function calendarLink({ title, visitDate, place, details }) {
  const d = new Date(visitDate);
  if (isNaN(d)) return null;
  const pad = n => String(n).padStart(2, '0');
  const fmt = x => x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00';
  const end = new Date(d.getTime() + 60 * 60 * 1000);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: fmt(d) + '/' + fmt(end), details: details || '', location: place || '' });
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}

// Friendly card with one button: "not found", "already adopted", "you already asked" ...
export function NotFoundCard({ title = 'Not found', text, linkTo = '/pets', linkText = 'See all pets', icon = '🐾' }) {
  return (
    <div className="container pf-flow">
      <div className="pf-box text-center mx-auto mt-5" style={{ maxWidth: 460 }}>
        <div style={{ fontSize: 48 }}>{icon}</div>
        <h1 className="h4 mt-2">{title}</h1>
        {text && <p className="text-muted">{text}</p>}
        <NavLink to={linkTo} className="btn btn-primary">{linkText}</NavLink>
      </div>
    </div>
  )
}

// Request statuses that still count as "open"
export const OPEN_STATUSES = ['PENDING', 'VISIT'];

// Sets the browser tab title on pages that have no <PageTitle>
export function useTabTitle(title) {
  useEffect(() => { if (title) document.title = title + ' | Paw Friends'; }, [title]);
}

// Always asks the server, never the saved copy in the browser.
// Edit forms and "can I adopt this pet?" checks must not work on an old copy.
// (api.js skips its cache for { fresh: true }; the extra "?_=" also keeps the call out of the cache on its own.)
export function freshApi(path) {
  return api(path + (path.includes('?') ? '&' : '?') + '_=' + Date.now(), { fresh: true });
}

// "Anjali Sharma" -> "Anjali"
export function firstName(name) {
  return (name || '').trim().split(/\s+/)[0] || '';
}

// "+91 98765 43210", "098765-43210" -> "9876543210"
export function cleanPhone(value) {
  const fromRules = Reflect.get(rules, 'cleanPhone');           // rules.js has it from round 2 on
  if (typeof fromRules === 'function') return fromRules(value);
  let d = String(value || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
}

// Drafts: what the user typed is kept in this browser tab (sessionStorage), so a refresh or an
// expired login does not lose it. It is removed once the form is sent.
export function loadDraft(key) {
  try { return JSON.parse(sessionStorage.getItem('pf-draft:' + key) || 'null'); } catch { return null; }
}
export function saveDraft(key, values) {
  try { sessionStorage.setItem('pf-draft:' + key, JSON.stringify(values)); } catch { /* storage full or blocked */ }
}
export function clearDraft(key) {
  try { sessionStorage.removeItem('pf-draft:' + key); } catch { /* nothing to remove */ }
}

// "Today", "Tomorrow" or "" for any other day
export function dayLabel(value) {
  const d = new Date(value);
  if (isNaN(d)) return '';
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(new Date())) / 86400000);
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : '';
}

export function isFuture(value) {
  const d = new Date(value);
  return !isNaN(d) && d.getTime() > Date.now();
}

// A photo on the whole screen. Tap anywhere or press Escape to close.
export function Lightbox({ src, alt, onClose }) {
  useEffect(() => {
    const key = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = before; };
  }, [onClose]);
  return (
    <div className="pf-lightbox" role="dialog" aria-modal="true" aria-label={'Photo of ' + alt} onClick={onClose}>
      <img src={src} alt={alt} />
      <button type="button" className="pf-lightbox-close" aria-label="Close photo" autoFocus onClick={onClose}>×</button>
    </div>
  )
}

// the attributes of a mobile-number box (numeric keyboard, no length cut); rules.js has them from round 2 on
export const PHONE_INPUT = Reflect.get(rules, 'PHONE_INPUT') || { type: 'tel', inputMode: 'numeric', autoComplete: 'tel' };
