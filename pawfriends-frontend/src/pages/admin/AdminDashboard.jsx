import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../../api'
import { usePageTitle } from '../../components/PageTitle'
import { freshApi, niceVisit, dayLabel, isFuture } from '../../components/flow/flow'

const time = v => new Date(v || 0).getTime();

// The work that is waiting comes first: pending requests, listings to review, upcoming visits.
// The other numbers are smaller, below.
export default function AdminDashboard() {
  const [stats, setStats] = useState(null);       // null = still loading: "-" is shown, never a wrong 0
  const [pending, setPending] = useState(null);
  const [visits, setVisits] = useState(null);
  const [messages, setMessages] = useState(null);
  usePageTitle('Admin dashboard');

  useEffect(() => {
    freshApi('/stats').then(setStats).catch(() => setStats({}));
    api('/admin/requests?status=PENDING').then(l => setPending([...(l || [])].sort((a, b) => time(a.requestDate) - time(b.requestDate)))).catch(() => setPending([]));
    api('/admin/requests?status=VISIT').then(l => setVisits((l || []).filter(r => isFuture(r.visitDate)).sort((a, b) => time(a.visitDate) - time(b.visitDate)))).catch(() => setVisits([]));
    api('/admin/messages').then(setMessages).catch(() => setMessages([]));
  }, []);

  const st = stats || {};
  // "-" only while loading; a number the server left out (it sends the admin numbers to admins only) counts as 0
  const show = v => (v ?? (stats ? 0 : '-'));
  const unread = messages ? messages.filter(m => !m.seen).length : null;
  const upcoming = st.upcomingVisits ?? (visits ? visits.length : null);
  const per = st.perCategory || {};
  const max = Math.max(1, ...Object.values(per));
  const todo = [
    [st.pendingRequests, 'Pending requests', '/admin/requests?status=PENDING'],
    [st.review, 'Listings to review', '/admin/listings'],
    [upcoming, 'Upcoming visits', '/admin/requests?status=VISIT'],
  ];
  const other = [
    [unread, 'Unread messages', '/admin/messages'],
    [st.available, 'Pets available', '/admin/pets'],
    [st.adopted, 'Adopted so far'],
    [st.pets, 'Total pets'],
    [st.approvedRequests, 'Approved requests', '/admin/requests?status=APPROVED'],
    [st.stories, 'Stories', '/admin/stories'],
  ];

  return (
    <div className="pf-flow pf-toast-room">
      <h1 className="h3 mb-3">Admin dashboard</h1>
      <div className="row g-2 g-md-3 mb-3">
        {todo.map(([n, label, to]) =>
          <div key={label} className="col-4">
            <NavLink to={to} className={'pf-kpi d-block text-decoration-none h-100 ' + (n > 0 ? 'pf-kpi-todo' : '')}><h3>{show(n)}</h3><span>{label}</span></NavLink>
          </div>)}
      </div>

      <div className="row g-3 g-md-4 mb-3">
        <div className="col-lg-6">
          <div className="pf-box h-100">
            <div className="d-flex justify-content-between"><h2 className="h5">Next visits</h2><NavLink to="/admin/requests?status=VISIT" className="small">All</NavLink></div>
            {!visits ? <p className="text-muted small mb-0">Loading...</p>
              : visits.length === 0 ? <p className="text-muted small mb-0">No visit is booked.</p>
              : visits.slice(0, 4).map(r => {
                const day = dayLabel(r.visitDate);
                return (
                  <NavLink key={r.id} to={'/admin/requests/' + r.id} className="d-flex align-items-center gap-2 py-2 border-bottom text-decoration-none text-body">
                    <img src={thumbUrl(r.pet.imageUrl)} className="pf-thumb flex-shrink-0" style={{ width: 40, height: 40 }} width="40" height="40" loading="lazy" alt="" />
                    <div className="flex-grow-1 small" style={{ minWidth: 0 }}>
                      {day && <span className={'pf-day me-1 ' + (day === 'Today' ? 'today' : '')}>{day}</span>}<b>{niceVisit(r.visitDate)}</b>
                      <span className="text-muted d-block">{r.user.name} meets {r.pet.name}{r.visitPlace ? ' · ' + r.visitPlace : ''}</span>
                    </div>
                  </NavLink>);
              })}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="pf-box h-100">
            <div className="d-flex justify-content-between"><h2 className="h5">Pending requests</h2><NavLink to="/admin/requests?status=PENDING" className="small">All</NavLink></div>
            {!pending ? <p className="text-muted small mb-0">Loading...</p>
              : pending.length === 0 ? <p className="text-muted small mb-0">Nothing pending.</p>
              : pending.slice(0, 4).map(r =>
                <NavLink key={r.id} to={'/admin/requests/' + r.id} className="d-flex align-items-center gap-2 py-2 border-bottom text-decoration-none text-body">
                  <img src={thumbUrl(r.pet.imageUrl)} className="pf-thumb flex-shrink-0" style={{ width: 40, height: 40 }} width="40" height="40" loading="lazy" alt="" />
                  <div className="flex-grow-1 small" style={{ minWidth: 0 }}><b>{r.user.name}</b> wants <b>{r.pet.name}</b><span className="text-muted d-block">Waiting since {niceDate(r.requestDate)}</span></div>
                  <span className="text-muted" aria-hidden="true">›</span>
                </NavLink>)}
          </div>
        </div>
      </div>

      <div className="row g-2 mb-4">
        {other.map(([n, label, to]) =>
          <div key={label} className="col-4 col-lg-2">
            {to
              ? <NavLink to={to} className="pf-kpi pf-kpi-sm d-block text-decoration-none h-100"><h3>{show(n)}</h3><span>{label}</span></NavLink>
              : <div className="pf-kpi pf-kpi-sm h-100"><h3>{show(n)}</h3><span>{label}</span></div>}
          </div>)}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="pf-box">
            <h2 className="h5">Pets by type</h2>
            {Object.entries(per).map(([name, n]) =>
              <div key={name} className="mb-2 small">
                <div className="d-flex justify-content-between"><span>{name}</span><b>{n}</b></div>
                <div className="progress" style={{ height: 8 }}><div className="progress-bar" style={{ width: (n / max * 100) + '%' }}></div></div>
              </div>)}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="d-grid gap-2">
            <NavLink to="/admin/pets/new" className="btn btn-primary">+ Add a pet</NavLink>
          </div>
        </div>
      </div>
    </div>
  )
}
