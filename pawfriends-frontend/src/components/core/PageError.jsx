import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate, useRouteError } from 'react-router-dom'
import { isChunkError } from './chunkReload'

// Shown in place of a page that crashed or could not be downloaded (the route's errorElement).
// The menu stays, so the visitor can still go somewhere else. standalone = the whole layout failed.
export default function PageError({ standalone = false }) {
  const error = useRouteError();
  const location = useLocation();
  const navigate = useNavigate();
  const notLoaded = isChunkError(error);                 // the page's file did not download
  const [offline, setOffline] = useState(navigator.onLine === false);
  const [stillOff, setStillOff] = useState(false);

  // open the same page again without reloading the site (the router clears the error on a new visit)
  function openAgain() {
    navigate(location.pathname + location.search + location.hash, { replace: true, state: location.state, preventScrollReset: true });
  }

  useEffect(() => {
    console.error(error);
    document.title = (notLoaded ? 'Page did not load' : 'Something went wrong') + ' · Animal Haven';
  }, [error, notLoaded]);

  // the internet came back: try the page again by ourselves
  useEffect(() => {
    const on = () => { setOffline(false); if (notLoaded) openAgain(); };
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  });

  function again() {
    if (navigator.onLine === false) { setStillOff(true); return; }   // a reload now would only show the browser's "No internet" page
    window.location.reload();
  }

  return (
    <div className={'container d-flex justify-content-center ' + (standalone ? 'py-5' : 'mt-5')}>
      <div className="pf-form-box w-100 text-center" role="alert">
        <div style={{ fontSize: 52 }} aria-hidden="true">🐾</div>
        <h1 className="h3 mb-2">{offline ? 'You seem to be offline' : notLoaded ? 'This page did not load' : 'Something went wrong'}</h1>
        <p className="text-muted">
          {offline || notLoaded
            ? 'Please check your internet and try again. Pages you already opened still work.'
            : 'This page could not be shown. Please try again.'}
        </p>
        {stillOff && offline && <p className="small text-danger">Still no internet. Turn on mobile data or Wi-Fi, then tap Reload.</p>}
        <div className="d-grid gap-2">
          <button type="button" className="btn btn-primary" onClick={again}>Reload</button>
          <NavLink className="btn btn-outline-secondary" to="/">Home</NavLink>
        </div>
      </div>
    </div>
  )
}
