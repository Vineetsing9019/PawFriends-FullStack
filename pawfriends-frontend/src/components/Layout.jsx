import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { api, BASE, OPENED_AT } from '../api'
import { useToast } from '../toast'
import Icon from './Icon'

// Navbar + page + footer. Every page shows inside <Outlet />.
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const [unseen, setUnseen] = useState(0);
  const [waking, setWaking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const toast = useToast();

  // "waking up" bar while the free online server starts (see api.js), with the real time it has taken so far
  useEffect(() => {
    const onWake = e => setWaking(e.detail);
    window.addEventListener('pf-waking', onWake);
    return () => window.removeEventListener('pf-waking', onWake);
  }, []);
  useEffect(() => {
    if (!waking) return;
    const tick = () => setSeconds(Math.round((Date.now() - OPENED_AT) / 1000));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [waking]);

  // a message passed by a redirect, e.g. "That page is for admins only.": show it once, then take it out of
  // the browser's history so a refresh or Back does not show it again (the rest of the state, like "from", stays)
  useEffect(() => {
    const notice = location.state?.notice;
    if (!notice) return;
    toast.show(notice, 'warning');
    const { notice: shown, ...rest } = location.state;
    navigate(location.pathname + location.search + location.hash, { replace: true, state: rest, preventScrollReset: true });
  }, [location.state]);

  // the login ended while browsing (old token): say so; public pages go on working as a guest
  useEffect(() => {
    const ended = () => toast.show('Your session ended. Please log in again.', 'warning');
    window.addEventListener('pf-session-ended', ended);
    return () => window.removeEventListener('pf-session-ended', ended);
  }, []);

  // The phone menu and the two small menus ("More" and the person's name) are plain React state:
  // open = 'menu' (the phone menu), and inside it or on a wide screen drop = 'more' | 'user'.
  // They close when the page changes, on a tap outside the top bar and on Escape.
  // (Scrolling is done by <ScrollRestoration /> below: top on a new page, the old place on Back.)
  const [menuOpen, setMenuOpen] = useState(false);
  const [drop, setDrop] = useState(null);
  const closeMenu = () => { setMenuOpen(false); setDrop(null); };
  useEffect(() => { closeMenu(); }, [location.pathname, location.search]);
  useEffect(() => {
    const onTap = e => { if (!e.target.closest?.('.pf-navbar')) closeMenu(); else if (!e.target.closest?.('.dropdown')) setDrop(null); };
    const onKey = e => { if (e.key === 'Escape') closeMenu(); };
    document.addEventListener('pointerdown', onTap);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onTap); document.removeEventListener('keydown', onKey); };
  }, []);
  const toggleDrop = name => e => { e.preventDefault(); setDrop(d => (d === name ? null : name)); };

  // a new page fades in (180 ms, see .pf-enter in the CSS). Not on the first page: that one must paint at once.
  const main = useRef(null);
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) { firstPage.current = false; return; }
    const el = main.current;
    if (!el) return;
    el.classList.remove('pf-enter');
    void el.offsetWidth;            // start the animation again
    el.classList.add('pf-enter');
  }, [location.pathname]);

  // bell count: at login, every 60 s while the tab is in front, when the tab comes back, and on a page change
  // only if the last answer is older than 30 s (20 pages in a minute = 2 calls, not 20); 0 once the list is read
  const bellAt = useRef(0);
  function refreshBell(force) {
    if (!user || document.visibilityState !== 'visible') return;
    if (!force && Date.now() - bellAt.current < 30000) return;
    bellAt.current = Date.now();
    api('/notifications/count').then(d => setUnseen(d.count)).catch(() => {});
  }
  useEffect(() => {
    if (!user) { setUnseen(0); return; }
    refreshBell(true);
    const timer = setInterval(() => refreshBell(), 60000);
    const onShow = () => refreshBell();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [user?.email]);
  useEffect(() => { refreshBell(); }, [location.pathname]);
  useEffect(() => {
    const onRead = () => setUnseen(0);
    window.addEventListener('pf-notif-read', onRead);
    return () => window.removeEventListener('pf-notif-read', onRead);
  }, []);

  // leave the page first, then log out: a page that needs a login would otherwise send the visitor to /login
  // with "come back here", and the next person to log in would land on this person's page
  async function doLogout() {
    await navigate('/', { flushSync: true });
    logout();
    toast.show('You are logged out');
  }

  // "Admin" in the top bar: every admin page that has no link of its own there (so only one link is lit)
  const inAdmin = /^\/admin(?!\/(pets|requests))/.test(location.pathname);

  const paw = <img src={BASE + 'paw.svg'} alt="" width="26" height="26" className="pf-logo" />;

  // phones: the main places are one tap away in a bottom bar, like an app (not on the pet / adopt pages, which have their own bottom button)
  const tabs = /^\/(pets\/\d+|adopt\/)/.test(location.pathname) ? null
    : isAdmin ? [['/', 'home', 'Home'], ['/admin/pets', 'search', 'Pets'], ['/admin/requests', 'requests', 'Requests'], ['/admin', 'admin', 'Admin']]
    : user ? [['/', 'home', 'Home'], ['/pets', 'search', 'Adopt'], ['/favorites', 'heart', 'Saved'], ['/my-requests', 'requests', 'Requests'], ['/dashboard', 'person', 'Me']]
    : [['/', 'home', 'Home'], ['/pets', 'search', 'Adopt'], ['/stories', 'stories', 'Stories'], ['/login', 'login', 'Log in']];

  return (
    <div className={'d-flex flex-column min-vh-100' + (tabs ? ' pf-has-tabs' : '')}>
      <a href="#main" className="visually-hidden-focusable pf-skip">Skip to content</a>
      <nav className="navbar navbar-expand-lg navbar-dark pf-navbar sticky-top">
        <div className="container">
          <NavLink className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">{paw} Animal Haven</NavLink>

          {/* bell + menu button: always in the top bar, on phones too */}
          <div className="d-flex align-items-center gap-1 ms-auto order-lg-last">
            {user &&
              <NavLink to="/notifications" className="pf-bell position-relative" aria-label={unseen > 0 ? unseen + ' new notifications' : 'Notifications'} title="Notifications">
                <Icon name="bell" />
                {unseen > 0 && <span className="pf-bell-badge badge rounded-pill bg-warning text-dark">{unseen > 99 ? '99+' : unseen}</span>}
              </NavLink>}
            <button className={'navbar-toggler' + (menuOpen ? '' : ' collapsed')} type="button" aria-controls="menu" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => { setMenuOpen(o => !o); setDrop(null); }}>
              <span className="navbar-toggler-icon"></span>
            </button>
          </div>

          <div className={'collapse navbar-collapse' + (menuOpen ? ' show' : '')} id="menu"
            onClick={e => { if (e.target.closest('a:not(.dropdown-toggle), .dropdown-item')) closeMenu(); }}>
            {!user &&
              <div className="d-flex gap-2 pt-2 pb-1 d-lg-none">
                <NavLink className="btn btn-light flex-fill fw-semibold" to="/login">Log in</NavLink>
                <NavLink className="btn btn-outline-light flex-fill" to="/register">Register</NavLink>
              </div>}
            <ul className="navbar-nav me-auto">
              <li className="nav-item"><NavLink className="nav-link" to="/" end>Home</NavLink></li>
              {isAdmin ? <>
                {/* Admins manage the shelter, they don't browse to adopt: show the admin menu, not the adopter one */}
                <li className="nav-item"><NavLink className="nav-link" to="/admin/pets">Pets</NavLink></li>
                <li className="nav-item"><NavLink className="nav-link" to="/admin/requests">Requests</NavLink></li>
                <li className="nav-item"><NavLink className={() => 'nav-link' + (inAdmin ? ' active' : '')} to="/admin" end>Admin</NavLink></li>
              </> : <>
                <li className="nav-item"><NavLink className="nav-link" to="/pets">Adopt a Pet</NavLink></li>
                <li className="nav-item"><NavLink className="nav-link" to="/adopted">Adopted</NavLink></li>
                <li className="nav-item"><NavLink className="nav-link" to="/stories">Stories</NavLink></li>
                {/* Surrendering a pet is a primary journey, not a footer afterthought: give it its own tab. */}
                <li className="nav-item"><NavLink className="nav-link fw-semibold" to="/rehome">Give a Pet</NavLink></li>
                {user && <>
                  <li className="nav-item"><NavLink className="nav-link" to="/my-requests">My Requests</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link" to="/favorites">Favourites</NavLink></li>
                </>}
              </>}
              <li className="nav-item dropdown">
                <a className={'nav-link dropdown-toggle' + (drop === 'more' ? ' show' : '')} href="#" role="button" aria-expanded={drop === 'more'} onClick={toggleDrop('more')}>More</a>
                <ul className={'dropdown-menu' + (drop === 'more' ? ' show' : '')} data-bs-popper="static">
                  <li><NavLink className="dropdown-item" to="/how-it-works">How adoption works</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/care-tips">Pet care tips</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/faq">FAQ</NavLink></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><NavLink className="dropdown-item" to="/about">About us</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/contact">Contact</NavLink></li>
                </ul>
              </li>
            </ul>
            <div className="d-flex align-items-center gap-2 pb-2 pb-lg-0">
              {user ?
                <div className="dropdown">
                  <button type="button" className={'btn btn-light btn-sm dropdown-toggle d-flex align-items-center gap-1' + (drop === 'user' ? ' show' : '')} aria-expanded={drop === 'user'} onClick={toggleDrop('user')}>
                    <Icon name="person" /> {user.name} {isAdmin && <span className="badge text-bg-dark ms-1">Admin</span>}
                  </button>
                  <ul className={'dropdown-menu dropdown-menu-lg-end' + (drop === 'user' ? ' show' : '')} data-bs-popper="static">
                    <li><NavLink className="dropdown-item" to={isAdmin ? '/admin' : '/dashboard'} end>{isAdmin ? 'Admin dashboard' : 'My dashboard'}</NavLink></li>
                    <li><NavLink className="dropdown-item" to="/profile">My profile</NavLink></li>
                    {!isAdmin && <li><NavLink className="dropdown-item" to="/my-pets">Pets I listed</NavLink></li>}
                    <li><hr className="dropdown-divider" /></li>
                    <li><button className="dropdown-item d-flex align-items-center gap-2" onClick={doLogout}><Icon name="logout" /> Log out</button></li>
                  </ul>
                </div>
                : <div className="d-none d-lg-flex gap-2">
                  <NavLink className="btn btn-outline-light btn-sm" to="/login">Log in</NavLink>
                  <NavLink className="btn btn-light btn-sm fw-semibold" to="/register">Register</NavLink>
                </div>}
            </div>
          </div>
        </div>
      </nav>

      {waking &&
        <div className="alert alert-warning text-center rounded-0 mb-0 py-2 small d-flex justify-content-center align-items-center gap-2" role="status">
          <Icon name="hourglass" /> {seconds < 25 ? 'Getting the latest pets…' : 'Taking longer than usual: the server was asleep and can need 2 to 3 minutes.'} ({seconds}s)
        </div>}

      <main id="main" ref={main} className="flex-grow-1 pf-main">
        <Outlet />
      </main>
      <ScrollRestoration />

      <footer className="pf-footer py-4 mt-5">
        <div className="container">
          <div className="row g-3">
            <div className="col-md-4">
              <p className="h5 text-white d-flex align-items-center gap-2">{paw} Animal Haven</p>
              <p className="mb-0">Free animal adoption. Every pet deserves a loving home.</p>
            </div>
            <nav className="col-6 col-md-4" aria-label="Pages">
              <p className="h6 text-white">Pages</p>
              <NavLink to="/pets" className="d-block">Adopt a pet</NavLink>
              <NavLink to="/adopted" className="d-block">Adopted pets</NavLink>
              <NavLink to="/stories" className="d-block">Happy stories</NavLink>
              <NavLink to="/rehome" className="d-block">Give a pet</NavLink>
            </nav>
            <nav className="col-6 col-md-4" aria-label="Help">
              <p className="h6 text-white">Help</p>
              <NavLink to="/how-it-works" className="d-block">How it works</NavLink>
              <NavLink to="/faq" className="d-block">FAQ</NavLink>
              <NavLink to="/contact" className="d-block">Contact us</NavLink>
              <NavLink to="/privacy" className="d-block">Privacy policy</NavLink>
            </nav>
          </div>
          <hr className="border-secondary" />
          <p className="text-center small mb-0">&copy; {new Date().getFullYear()} Animal Haven · Adopt · Love · Care</p>
        </div>
      </footer>

      {tabs &&
        <nav className="pf-tabs d-md-none" aria-label="Main">
          {tabs.map(([to, icon, label]) =>
            <NavLink key={to} to={to} end={to === '/' || to === '/admin'} className="pf-tab"><Icon name={icon} /><span>{label}</span></NavLink>)}
        </nav>}
    </div>
  )
}
