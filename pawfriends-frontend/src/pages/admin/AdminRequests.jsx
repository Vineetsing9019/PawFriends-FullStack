import { useEffect, useState } from 'react'
import { usePageTitle } from '../../components/PageTitle'
import { NavLink, useSearchParams } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../../api'
import StatusBadge from '../../components/StatusBadge'
import { ListSkeleton } from '../../components/core/CardSkeleton'
import { usePaged, useDebounced, hasWords } from '../../components/core/usePaged'
import Empty, { LoadError } from '../../components/Empty'
import Pager from '../../components/Pager'
import { niceVisit, dayLabel, isFuture } from '../../components/flow/flow'

const TABS = ['PENDING', 'VISIT', 'APPROVED', 'REJECTED', 'CANCELLED', 'ALL'];
const tabName = s => (s === 'VISIT' ? 'Visit booked' : s[0] + s.slice(1).toLowerCase());
const time = v => new Date(v || 0).getTime();

// The server filters by tab, searches, sorts and sends 20 requests at a time; the numbers on the tabs come
// from /admin/requests/counts. An older server sends every request: then all of that is done here.
export default function AdminRequests() {
  usePageTitle('Admin · Requests');
  const [params, setParams] = useSearchParams();
  const status = TABS.includes(params.get('status')) ? params.get('status') : 'PENDING';
  const [text, setText] = useState('');
  const [oldestFirst, setOldestFirst] = useState(true);   // Pending: the person who waited longest is on top
  const [counts, setCounts] = useState(null);
  const q = useDebounced(text.trim());
  const t = text.trim().toLowerCase();
  const found = r => !t || (r.pet?.name || '').toLowerCase().includes(t) || (r.user?.name || '').toLowerCase().includes(t);

  const list = usePaged('/admin/requests', {
    size: 20,
    query: {
      status: status === 'ALL' ? '' : status,
      q,
      // Visit booked: the next visit first. Pending: waiting longest first (or newest). The rest: newest first (the server's own order).
      sort: status === 'VISIT' ? 'visit' : status === 'PENDING' && oldestFirst ? 'oldest' : '',
    },
    filter: r => found(r) && (status === 'ALL' || r.status === status),
    verify: r => (status === 'ALL' || r.status === status) && hasWords(r, q),
    sort: status === 'VISIT'
      // the next visit first; visits whose time has passed (waiting for approve / reject) go to the end
      ? (a, b) => (isFuture(b.visitDate) - isFuture(a.visitDate)) || (time(a.visitDate) - time(b.visitDate))
      : status === 'PENDING' ? (a, b) => (oldestFirst ? 1 : -1) * (time(a.requestDate) - time(b.requestDate))
      : (a, b) => time(b.decisionDate || b.requestDate) - time(a.decisionDate || a.requestDate),
  });
  const rows = list.items;

  useEffect(() => { api('/admin/requests/counts').then(c => setCounts(c && typeof c === 'object' && !Array.isArray(c) ? c : null)).catch(() => setCounts(null)); }, []);
  // the number on a tab: from the whole list when it is here (it follows the search), else from the server's counts
  function count(s) {
    if (list.whole && list.all) return list.all.filter(r => found(r) && (s === 'ALL' || r.status === s)).length;
    if (!counts) return null;
    return s === 'ALL' ? Object.values(counts).reduce((sum, n) => sum + (Number(n) || 0), 0) : Number(counts[s]) || 0;
  }

  return (
    <div className="pf-flow pf-toast-room">
      <h1 className="h3 mb-3">Adoption requests</h1>
      <label htmlFor="ar-search" className="visually-hidden">Search pet or person</label>
      <input id="ar-search" type="search" className="form-control mb-3" placeholder="Search a pet or a person's name" value={text} onChange={e => setText(e.target.value)} />
      <ul className="nav nav-pills pf-pills mb-3 flex-nowrap overflow-auto text-nowrap">
        {TABS.map(s =>
          <li key={s} className="nav-item"><button className={'nav-link ' + (status === s ? 'active' : '')} aria-current={status === s ? 'true' : undefined}
            onClick={() => setParams({ status: s }, { replace: true, preventScrollReset: true })}>{tabName(s)}{count(s) === null ? '' : ' (' + count(s) + ')'}</button></li>)}
      </ul>
      {status === 'PENDING' && list.total > 1 &&
        <div className="d-flex align-items-center gap-2 mb-2 small">
          <label htmlFor="ar-sort" className="text-muted mb-0">Show</label>
          <select id="ar-sort" className="form-select form-select-sm w-auto" value={oldestFirst ? 'old' : 'new'} onChange={e => setOldestFirst(e.target.value === 'old')}>
            <option value="old">Waiting longest first</option>
            <option value="new">Newest first</option>
          </select>
        </div>}
      {list.loading ? <ListSkeleton count={5} text="Loading requests" />
        : list.error && rows.length === 0 ? <LoadError what="the requests" error={list.error} onRetry={list.reload} />
        : rows.length === 0 ? <Empty icon="📋" title={t ? 'No request matches “' + text.trim() + '”' : status === 'ALL' ? 'No requests yet' : 'No ' + tabName(status).toLowerCase() + ' requests'}
          onAction={t ? () => setText('') : undefined} actionText="Clear the search" quiet /> : <>
        <div className={'pf-box p-0 overflow-hidden pf-list' + (list.busy ? ' is-busy' : '')}>
          {rows.map(r => {
            const day = r.status === 'VISIT' && r.visitDate ? dayLabel(r.visitDate) : '';
            const late = r.status === 'VISIT' && r.visitDate && !isFuture(r.visitDate);
            return (
              <NavLink key={r.id} to={'/admin/requests/' + r.id}
                className="pf-row">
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
        </div>
        <Pager list={list} table />
      </>}
    </div>
  )
}
