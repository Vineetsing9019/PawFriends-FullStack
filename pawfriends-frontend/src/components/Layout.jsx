import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { api } from '../api'
import { useToast } from '../toast'

// Navbar + page + footer. Every page shows inside <Outlet />.
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const [unseen, setUnseen] = useState(0);
  const [waking, setWaking] = useState(false);
  const toast = useToast();

  // "waking up" bar while the free online server starts (see api.js)
  useEffect(() => {
    const onWake = e => setWaking(e.detail);
    window.addEventListener('pf-waking', onWake);
    return () => window.removeEventListener('pf-waking', onWake);
  }, []);

  // a message passed by a redirect, e.g. "That page is for admins only."
  useEffect(() => {
    if (location.state?.notice) toast.show(location.state.notice, 'warning');
  }, [location.state]);

  // close the phone menu and scroll up when the page changes
  useEffect(() => {
    document.getElementById('menu')?.classList.remove('show');
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // bell icon count, refreshed on every page change
  useEffect(() => {
    if (!user) { setUnseen(0); return; }
    api('/notifications/count').then(d => setUnseen(d.count)).catch(() => {});
  }, [user, location.pathname]);

  function doLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <nav className="navbar navbar-expand-lg navbar-dark pf-navbar sticky-top">
        <div className="container">
          <NavLink className="navbar-brand fw-bold" to="/">🐾 Paw Friends</NavLink>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Open menu">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="menu">
            <ul className="navbar-nav me-auto">
              <li className="nav-item"><NavLink className="nav-link" to="/" end>Home</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/pets">Adopt a Pet</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/adopted">Adopted</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/stories">Stories</NavLink></li>
              {user && !isAdmin && <>
                <li className="nav-item"><NavLink className="nav-link" to="/my-requests">My Requests</NavLink></li>
                <li className="nav-item"><NavLink className="nav-link" to="/favorites">Favourites</NavLink></li>
              </>}
              {isAdmin &&
                <li className="nav-item"><NavLink className="nav-link" to="/admin">Admin</NavLink></li>
              }
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown">More</a>
                <ul className="dropdown-menu">
                  <li><NavLink className="dropdown-item" to="/how-it-works">How adoption works</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/care-tips">Pet care tips</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/rehome">Rehome a pet</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/faq">FAQ</NavLink></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><NavLink className="dropdown-item" to="/about">About us</NavLink></li>
                  <li><NavLink className="dropdown-item" to="/contact">Contact</NavLink></li>
                </ul>
              </li>
            </ul>
            <div className="d-flex align-items-center gap-2">
              {user ? <>
                <NavLink to="/notifications" className="btn btn-outline-light btn-sm position-relative" title="Notifications">
                  🔔
                  {unseen > 0 && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark">{unseen}</span>}
                </NavLink>
                <div className="dropdown">
                  <button className="btn btn-light btn-sm dropdown-toggle" data-bs-toggle="dropdown">
                    {user.name} {isAdmin && <span className="badge text-bg-dark ms-1">Admin</span>}
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end">
                    <li><NavLink className="dropdown-item" to="/dashboard">My dashboard</NavLink></li>
                    <li><NavLink className="dropdown-item" to="/profile">My profile</NavLink></li>
                    {!isAdmin && <li><NavLink className="dropdown-item" to="/my-pets">Pets I listed</NavLink></li>}
                    <li><hr className="dropdown-divider" /></li>
                    <li><button className="dropdown-item" onClick={doLogout}>Logout</button></li>
                  </ul>
                </div>
              </> : <>
                <NavLink className="btn btn-outline-light btn-sm" to="/login">Login</NavLink>
                <NavLink className="btn btn-warning btn-sm fw-semibold" to="/register">Register</NavLink>
              </>}
            </div>
          </div>
        </div>
      </nav>

      {waking &&
        <div className="alert alert-warning text-center rounded-0 mb-0 py-2 small" role="status">
          ⏳ Waking up the free server... the first visit can take about a minute. Please wait, the page will fill in by itself.
        </div>}

      <main className="flex-grow-1">
        <Outlet />
      </main>

      <footer className="pf-footer py-4 mt-5">
        <div className="container">
          <div className="row g-3">
            <div className="col-md-4">
              <h5 className="text-white">🐾 Paw Friends</h5>
              <p className="mb-0">Free animal adoption. Every pet deserves a loving home.</p>
            </div>
            <div className="col-6 col-md-4">
              <h6 className="text-white">Pages</h6>
              <NavLink to="/pets" className="d-block">Adopt a pet</NavLink>
              <NavLink to="/adopted" className="d-block">Adopted pets</NavLink>
              <NavLink to="/stories" className="d-block">Happy stories</NavLink>
              <NavLink to="/rehome" className="d-block">Rehome a pet</NavLink>
            </div>
            <div className="col-6 col-md-4">
              <h6 className="text-white">Help</h6>
              <NavLink to="/how-it-works" className="d-block">How it works</NavLink>
              <NavLink to="/faq" className="d-block">FAQ</NavLink>
              <NavLink to="/contact" className="d-block">Contact us</NavLink>
              <NavLink to="/privacy" className="d-block">Privacy policy</NavLink>
            </div>
          </div>
          <hr className="border-secondary" />
          <p className="text-center small mb-0">&copy; 2026 Paw Friends · Adopt · Love · Care</p>
        </div>
      </footer>
    </div>
  )
}
