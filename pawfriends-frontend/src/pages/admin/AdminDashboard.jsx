import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../../api'
import { usePageTitle } from '../../components/PageTitle'
import StatusBadge from '../../components/StatusBadge'

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [requests, setRequests] = useState([]);
  const [messages, setMessages] = useState([]);
  usePageTitle('Admin dashboard');

  useEffect(() => {
    api('/stats').then(setStats).catch(() => {});
    api('/admin/requests?status=PENDING').then(setRequests).catch(() => {});
    api('/admin/messages').then(setMessages).catch(() => {});
  }, []);

  const unread = messages.filter(m => !m.seen).length;
  const per = stats.perCategory || {};
  const max = Math.max(1, ...Object.values(per));

  return (
    <>
      <h1 className="h3 mb-3">Admin dashboard</h1>
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><NavLink to="/admin/pets" className="pf-kpi d-block text-decoration-none"><h3>{stats.available ?? '-'}</h3><span>Pets available</span></NavLink></div>
        <div className="col-6 col-lg-3"><NavLink to="/admin/requests" className="pf-kpi d-block text-decoration-none"><h3>{stats.pendingRequests ?? '-'}</h3><span>Pending requests</span></NavLink></div>
        <div className="col-6 col-lg-3"><NavLink to="/admin/listings" className="pf-kpi d-block text-decoration-none"><h3>{stats.review ?? '-'}</h3><span>Listings to review</span></NavLink></div>
        <div className="col-6 col-lg-3"><NavLink to="/admin/messages" className="pf-kpi d-block text-decoration-none"><h3>{unread}</h3><span>Unread messages</span></NavLink></div>
        <div className="col-6 col-lg-3"><div className="pf-kpi"><h3>{stats.adopted ?? '-'}</h3><span>Adopted so far</span></div></div>
        <div className="col-6 col-lg-3"><div className="pf-kpi"><h3>{stats.pets ?? '-'}</h3><span>Total pets</span></div></div>
        <div className="col-6 col-lg-3"><div className="pf-kpi"><h3>{stats.approvedRequests ?? '-'}</h3><span>Approved requests</span></div></div>
        <div className="col-6 col-lg-3"><div className="pf-kpi"><h3>{stats.stories ?? '-'}</h3><span>Stories</span></div></div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="pf-box">
            <div className="d-flex justify-content-between"><h2 className="h5">Pending requests</h2><NavLink to="/admin/requests" className="small">All</NavLink></div>
            {requests.length === 0 ? <p className="text-muted small mb-0">Nothing pending.</p> :
              requests.slice(0, 5).map(r =>
                <NavLink key={r.id} to={'/admin/requests/' + r.id} className="d-flex align-items-center gap-2 py-2 border-bottom text-decoration-none text-body">
                  <img src={thumbUrl(r.pet.imageUrl)} className="pf-thumb" style={{ width: 40, height: 40 }} width="40" height="40" loading="lazy" alt="" />
                  <div className="flex-grow-1 small"><b>{r.user.name}</b> wants <b>{r.pet.name}</b><span className="text-muted d-block">{niceDate(r.requestDate)}</span></div>
                  <StatusBadge status={r.status} />
                </NavLink>)}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="pf-box">
            <h2 className="h5">Pets by type</h2>
            {Object.entries(per).map(([name, n]) =>
              <div key={name} className="mb-2 small">
                <div className="d-flex justify-content-between"><span>{name}</span><b>{n}</b></div>
                <div className="progress" style={{ height: 8 }}><div className="progress-bar" style={{ width: (n / max * 100) + '%' }}></div></div>
              </div>)}
          </div>
          <div className="d-grid gap-2 mt-3">
            <NavLink to="/admin/pets/new" className="btn btn-primary">+ Add a pet</NavLink>
          </div>
        </div>
      </div>
    </>
  )
}
