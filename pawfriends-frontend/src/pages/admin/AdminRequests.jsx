import { useEffect, useState } from 'react'
import { usePageTitle } from '../../components/PageTitle'
import { NavLink, useSearchParams } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../../api'
import { useToast } from '../../toast'
import StatusBadge from '../../components/StatusBadge'
import Loading from '../../components/Loading'
import Empty from '../../components/Empty'
import { niceVisit, dayLabel, isFuture } from '../../components/flow/flow'

const TABS = ['PENDING', 'VISIT', 'APPROVED', 'REJECTED', 'CANCELLED', 'ALL'];
const tabName = s => (s === 'VISIT' ? 'Visit booked' : s[0] + s.slice(1).toLowerCase());
const time = v => new Date(v || 0).getTime();

// All adoption requests are loaded once; the tabs, the counts and the search work on that list.
export default function AdminRequests() {
  usePageTitle('Admin · Requests');
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = TABS.includes(params.get('status')) ? params.get('status') : 'PENDING';
  const [all, setAll] = useState(null);
  const [text, setText] = useState('');
  const [oldestFirst, setOldestFirst] = useState(true);   // Pending: the person who waited longest is on top

  useEffect(() => { api('/admin/requests').then(l => setAll(l || [])).catch(e => { if (!e.expired) toast.show(e.message, 'danger'); setAll([]); }); }, []);

  if (!all) return <Loading />;

  const t = text.trim().toLowerCase();
  const found = !t ? all : all.filter(r => (r.pet?.name || '').toLowerCase().includes(t) || (r.user?.name || '').toLowerCase().includes(t));
  const count = s => (s === 'ALL' ? found.length : found.filter(r => r.status === s).length);
  let list = status === 'ALL' ? [...found] : found.filter(r => r.status === status);
  if (status === 'VISIT') {
    // the next visit first; visits whose time has passed (waiting for approve / reject) go to the end
    list.sort((a, b) => (isFuture(b.visitDate) - isFuture(a.visitDate)) || (time(a.visitDate) - time(b.visitDate)));
  } else if (status === 'PENDING') {
    list.sort((a, b) => (oldestFirst ? 1 : -1) * (time(a.requestDate) - time(b.requestDate)));
  } else {
    list.sort((a, b) => time(b.decisionDate || b.requestDate) - time(a.decisionDate || a.requestDate));
  }

  return (
    <div className="pf-flow pf-toast-room">
      <h1 className="h3 mb-3">Adoption requests</h1>
      <label htmlFor="ar-search" className="visually-hidden">Search pet or person</label>
      <input id="ar-search" type="search" className="form-control mb-3" placeholder="Search a pet or a person's name" value={text} onChange={e => setText(e.target.value)} />
      <ul className="nav nav-pills pf-pills mb-3 flex-nowrap overflow-auto text-nowrap">
        {TABS.map(s =>
          <li key={s} className="nav-item"><button className={'nav-link ' + (status === s ? 'active' : '')} aria-current={status === s ? 'true' : undefined}
            onClick={() => setParams({ status: s }, { replace: true, preventScrollReset: true })}>{tabName(s)} ({count(s)})</button></li>)}
      </ul>
      {status === 'PENDING' && list.length > 1 &&
        <div className="d-flex align-items-center gap-2 mb-2 small">
          <label htmlFor="ar-sort" className="text-muted mb-0">Show</label>
          <select id="ar-sort" className="form-select form-select-sm w-auto" value={oldestFirst ? 'old' : 'new'} onChange={e => setOldestFirst(e.target.value === 'old')}>
            <option value="old">Waiting longest first</option>
            <option value="new">Newest first</option>
          </select>
        </div>}
      {list.length === 0 ? <Empty title={t ? 'No request matches “' + text.trim() + '”' : 'No requests here'} /> :
        <div className="pf-box p-0 overflow-hidden">
          {list.map((r, i) => {
            const day = r.status === 'VISIT' && r.visitDate ? dayLabel(r.visitDate) : '';
            const late = r.status === 'VISIT' && r.visitDate && !isFuture(r.visitDate);
            return (
              <NavLink key={r.id} to={'/admin/requests/' + r.id}
                className={'d-flex align-items-center gap-3 p-3 text-decoration-none text-body ' + (i < list.length - 1 ? 'border-bottom' : '')}>
                <img src={thumbUrl(r.pet.imageUrl)} className="pf-thumb flex-shrink-0" style={{ width: 44, height: 44 }} width="44" height="44" loading="lazy" alt="" />
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <span><b>{r.pet.name}</b> <span className="text-muted">for</span> {r.user.name}</span>
                    {status === 'ALL' && <StatusBadge status={r.status} />}
                  </div>
                  {r.status === 'VISIT' && r.visitDate
                    ? <small className="d-block">
                      {day && <span className={'pf-day me-1 ' + (day === 'Today' ? 'today' : '')}>{day}</span>}
                      {late && <span className="pf-day today me-1">Visit time passed</span>}
                      {niceVisit(r.visitDate)}{r.visitPlace ? ' · ' + r.visitPlace : ''}
                    </small>
                    : <small className="text-muted d-block">{[r.user.city, 'Sent ' + niceDate(r.requestDate)].filter(Boolean).join(' · ')}</small>}
                </div>
                <span className="text-muted" aria-hidden="true">›</span>
              </NavLink>);
          })}
        </div>}
    </div>
  )
}
