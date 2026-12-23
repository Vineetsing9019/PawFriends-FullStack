import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'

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

// Friendly "not found" card with one button
export function NotFoundCard({ title = 'Not found', text, linkTo = '/pets', linkText = 'See all pets' }) {
  return (
    <div className="container">
      <div className="pf-box text-center mx-auto mt-5" style={{ maxWidth: 460 }}>
        <div style={{ fontSize: 48 }}>🐾</div>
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
