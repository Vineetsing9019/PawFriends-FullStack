import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { freshApi } from '../../components/flow/flow'

// Admin menu: a column on the left on bigger screens, a row of pills that scrolls sideways on phones.
// "Listings to review" and "Adoption requests" show how much work is waiting.
export default function AdminLayout() {
  const { pathname } = useLocation();
  const [stats, setStats] = useState({});
  const [atEnd, setAtEnd] = useState(false);
  const nav = useRef(null);

  // the counts are read again on every admin page change, so they drop right after an approve / reject
  useEffect(() => { freshApi('/stats').then(s => setStats(s || {})).catch(() => {}); }, [pathname]);

  // phones: bring the current page's pill into view, and hide the fade once the row is scrolled to its end
  function checkEnd() {
    const el = nav.current;
    if (el) setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
  }
  useEffect(() => {
    const el = nav.current;
    const active = el?.querySelector('.active');
    if (el && active && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, active.offsetLeft - 24);
    checkEnd();
  }, [pathname]);

  const links = [
    ['/admin', 'Dashboard', true],
    ['/admin/pets', 'Pets'],
    ['/admin/listings', 'Listings to review', false, stats.review],
    ['/admin/requests', 'Adoption requests', false, stats.pendingRequests],
    ['/admin/users', 'Users'],
    ['/admin/categories', 'Categories'],
    ['/admin/messages', 'Messages'],
    ['/admin/stories', 'Stories'],
  ];
  return (
    <div className="container mt-3 mt-md-4">
      <div className="row g-3 g-md-4">
        <div className="col-md-3">
          <div className={'pf-box p-2 pf-side pf-admin-menu' + (atEnd ? ' at-end' : '')}>
            <nav className="nav flex-column pf-admin-nav" aria-label="Admin pages" ref={nav} onScroll={checkEnd}>
              {links.map(([to, label, end, count]) =>
                <NavLink key={to} to={to} end={end} className="nav-link">
                  <span>{label}</span>
                  {count > 0 && <span className="pf-nav-count" aria-label={count + ' waiting'}>{count}</span>}
                </NavLink>)}
            </nav>
          </div>
        </div>
        <div className="col-md-9" style={{ minWidth: 0 }}><Outlet /></div>
      </div>
    </div>
  )
}
