import { NavLink, useSearchParams } from 'react-router-dom'
import { niceDate } from '../api'
import StatusBadge from '../components/StatusBadge'
import PageTitle from '../components/PageTitle'
import { ListSkeleton } from '../components/core/CardSkeleton'
import { usePaged } from '../components/core/usePaged'
import Empty, { LoadError } from '../components/Empty'
import Pager from '../components/Pager'
import PetPhoto from '../components/PetPhoto'
import { niceVisit, isFuture } from '../components/flow/flow'

// Filter chips. ?status= can be a chip name or a request status (the dashboard links to ?status=PENDING).
// "All" and "Adopted" are one status on the server, so it sends them 12 at a time. "Active" and "Closed" are
// two statuses each: for those the whole list is read and filtered here (one person's requests are few).
const CHIPS = [
  { key: 'ALL', label: 'All', has: () => true },
  { key: 'ACTIVE', label: 'Active', has: s => s === 'PENDING' || s === 'VISIT' },
  { key: 'ADOPTED', label: 'Adopted', has: s => s === 'APPROVED', status: 'APPROVED' },
  { key: 'CLOSED', label: 'Closed', has: s => s === 'REJECTED' || s === 'CANCELLED' },
];
const newestFirst = (a, b) => new Date(b.requestDate) - new Date(a.requestDate);
const ALIAS = { PENDING: 'ACTIVE', VISIT: 'ACTIVE', APPROVED: 'ADOPTED', REJECTED: 'CLOSED', CANCELLED: 'CLOSED' };

export default function MyRequests() {
  const [params, setParams] = useSearchParams();
  const asked = (params.get('status') || 'ALL').toUpperCase();
  const chip = CHIPS.find(c => c.key === (ALIAS[asked] || asked)) || CHIPS[0];
  const list = usePaged('/requests/my', {
    size: 12,
    local: chip.key === 'ACTIVE' || chip.key === 'CLOSED',
    query: { status: chip.status },
    filter: r => chip.has(r.status),
    verify: r => chip.has(r.status),
    sort: newestFirst,
  });
  const shown = list.items;
  const none = !list.loading && !list.error && shown.length === 0;

  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle title="My adoption requests" text="Follow what the shelter decided." />
      {none && chip.key === 'ALL' ? <Empty icon="📋" title="You have not requested any pet yet" text="Find a pet you like and send a request. It is free." linkTo="/pets" linkText="Find a pet" /> : <>
        <div className="pf-chips mb-3" role="tablist" aria-label="Show">
          {CHIPS.map(c => {
            const on = c.key === chip.key;
            // how many: known only when the server sent the whole list
            const n = list.whole && list.all ? ' (' + list.all.filter(r => c.has(r.status)).length + ')' : '';
            return <button key={c.key} type="button" role="tab" aria-selected={on} className={'pf-chip' + (on ? ' active' : '')}
              onClick={() => setParams(c.key === 'ALL' ? {} : { status: c.key }, { replace: true, preventScrollReset: true })}>{c.label}{n}</button>;
          })}
        </div>
        {list.loading ? <ListSkeleton count={4} text="Loading your requests" />
          : list.error && shown.length === 0 ? <LoadError what="your requests" error={list.error} onRetry={list.reload} />
          : shown.length === 0 ? <Empty icon="📋" title={'No ' + chip.label.toLowerCase() + ' requests'} onAction={() => setParams({}, { replace: true, preventScrollReset: true })} actionText="Show all requests" quiet /> : <>
          <div className={'pf-box p-0 overflow-hidden pf-list' + (list.busy ? ' is-busy' : '')}>
            {shown.map(r =>
              <NavLink key={r.id} to={'/my-requests/' + r.id}
                className="pf-row">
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
          </div>
          <Pager list={list} />
        </>}
      </>}
    </div>
  )
}
