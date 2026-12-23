import { useEffect, useState } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { api, niceDate } from '../api'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'
import PetPhoto from '../components/PetPhoto'
import { niceVisit, isFuture } from '../components/flow/flow'

// Filter chips. ?status= can be a chip name or a request status (the dashboard links to ?status=PENDING).
const CHIPS = [
  { key: 'ALL', label: 'All', has: () => true },
  { key: 'ACTIVE', label: 'Active', has: s => s === 'PENDING' || s === 'VISIT' },
  { key: 'ADOPTED', label: 'Adopted', has: s => s === 'APPROVED' },
  { key: 'CLOSED', label: 'Closed', has: s => s === 'REJECTED' || s === 'CANCELLED' },
];
const ALIAS = { PENDING: 'ACTIVE', VISIT: 'ACTIVE', APPROVED: 'ADOPTED', REJECTED: 'CLOSED', CANCELLED: 'CLOSED' };

export default function MyRequests() {
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(null);
  useEffect(() => {
    api('/requests/my').then(l => setList([...l].sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate)))).catch(() => setList([]));
  }, []);

  const asked = (params.get('status') || 'ALL').toUpperCase();
  const chip = CHIPS.find(c => c.key === (ALIAS[asked] || asked)) || CHIPS[0];

  if (!list) return <Loading />;
  const shown = list.filter(r => chip.has(r.status));

  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle title="My adoption requests" text="Follow what the shelter decided." />
      {list.length === 0 ? <Empty title="You have not requested any pet yet" linkTo="/pets" linkText="Find a pet" /> : <>
        <div className="d-flex gap-2 mb-3 overflow-auto pb-1" role="tablist">
          {CHIPS.map(c => {
            const n = list.filter(r => c.has(r.status)).length;
            const on = c.key === chip.key;
            return <button key={c.key} role="tab" aria-selected={on}
              className={'btn btn-sm rounded-pill text-nowrap ' + (on ? 'btn-primary' : 'btn-outline-secondary')}
              onClick={() => setParams(c.key === 'ALL' ? {} : { status: c.key }, { replace: true, preventScrollReset: true })}>{c.label} ({n})</button>;
          })}
        </div>
        {shown.length === 0 ? <Empty title={'No ' + chip.label.toLowerCase() + ' requests'} /> :
          <div className="pf-box p-0 overflow-hidden">
            {shown.map((r, i) =>
              <NavLink key={r.id} to={'/my-requests/' + r.id}
                className={'d-flex align-items-center gap-3 p-3 text-decoration-none text-body ' + (i < shown.length - 1 ? 'border-bottom' : '')}>
                <div className="flex-shrink-0" style={{ width: 56 }}><PetPhoto image={r.pet.imageUrl} alt="" className="rounded" height={56} /></div>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <b className="text-truncate">{r.pet.name}</b>
                    <StatusBadge status={r.status} />
                  </div>
                  <small className="text-muted d-block">Requested {niceDate(r.requestDate)}</small>
                  {r.visitDate && (r.status === 'VISIT' || (r.status === 'APPROVED' && isFuture(r.visitDate))) && <small className="d-block">📅 Visit {niceVisit(r.visitDate)}</small>}
                  {r.status === 'REJECTED' && r.adminNote &&
                    <small className="text-muted d-block text-truncate">“{r.adminNote}”</small>}
                </div>
                <span className="text-muted" aria-hidden="true">›</span>
              </NavLink>)}
          </div>}
      </>}
    </div>
  )
}
