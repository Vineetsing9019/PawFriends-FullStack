import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, niceDateTime } from '../api'
import PageTitle from '../components/PageTitle'
import { ListSkeleton } from '../components/core/CardSkeleton'
import { usePaged } from '../components/core/usePaged'
import Pager from '../components/Pager'
import ConfirmModal from '../components/ConfirmModal'
import { useToast } from '../toast'
import Empty, { LoadError } from '../components/Empty'
import '../components/flow/flow.css'

// Tell the bell in the top bar that everything is read now
function tellBell() { window.dispatchEvent(new Event('pf-notif-read')); }

function isToday(value) {
  const d = new Date(value), now = new Date();
  return d.toDateString() === now.toDateString();
}

export default function Notifications() {
  const paged = usePaged('/notifications', { size: 12, sort: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) });
  const list = paged.items;
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const toast = useToast();

  // Opening the page marks everything read on the server (the bell clears); NEW stays shown until "Mark all read"
  const told = useRef(false);
  useEffect(() => {
    if (told.current || paged.loading || paged.error) return;
    told.current = true;
    if (list.some(n => !n.seen)) api('/notifications/seen', { method: 'PUT' }).then(tellBell).catch(() => {});
  }, [paged.loading, paged.error]);

  async function markAll() {
    setBusy(true);
    try {
      await api('/notifications/seen', { method: 'PUT' });
      paged.update(n => ({ ...n, seen: true }));
      tellBell();
    } catch { /* stays as it is */ }
    finally { setBusy(false); }
  }

  async function clearAll() {
    setBusy(true);
    try {
      await api('/notifications', { method: 'DELETE' });
      paged.remove(() => true);
      paged.reload();
      tellBell();
      toast.show('Notifications cleared');
    } catch (e) { if (!e.expired) toast.show(e.message || 'Could not clear. Please try again.', 'danger'); }
    finally { setBusy(false); setAsk(false); }
  }

  const unseen = list.filter(n => !n.seen).length;
  const groups = [
    { title: 'Today', items: list.filter(n => isToday(n.createdAt)) },
    { title: 'Earlier', items: list.filter(n => !isToday(n.createdAt)) },
  ].filter(g => g.items.length);

  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle title="Notifications" text={paged.loading ? 'Loading…' : unseen ? unseen + ' new' : 'You are all caught up.'}>
        <div className="d-flex gap-2">
          {unseen > 0 && <button type="button" className="btn btn-outline-primary" onClick={markAll} disabled={busy}>{busy ? 'Marking...' : 'Mark all read'}</button>}
          {list.length > 0 && <button type="button" className="btn btn-outline-secondary" onClick={() => setAsk(true)} disabled={busy}>Clear all</button>}
        </div>
        <ConfirmModal show={ask} title="Clear all notifications?" text="They will be removed for good." confirmText={busy ? 'Clearing...' : 'Clear all'} busy={busy} danger onConfirm={clearAll} onCancel={() => !busy && setAsk(false)} />
      </PageTitle>
      {paged.loading ? <ListSkeleton count={5} thumb={false} text="Loading notifications" />
        : paged.error && list.length === 0 ? <LoadError what="your notifications" error={paged.error} onRetry={paged.reload} />
        : list.length === 0 ? <Empty icon="🔔" title="Nothing yet" text="We will tell you here when the shelter answers your requests." linkTo="/pets" linkText="Browse pets" /> :
        groups.map(g =>
          <section key={g.title} className="mb-4">
            <h2 className="pf-label">{g.title}</h2>
            <div className="pf-box p-0 overflow-hidden">
              {g.items.map(n => {
                const body = <>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {!n.seen && <span className="badge text-bg-primary me-2">NEW</span>}
                    <span className={n.seen ? '' : 'fw-semibold'}>{n.message}</span>
                    <small className="text-muted d-block">{niceDateTime(n.createdAt)}</small>
                  </div>
                  {n.link && <span className="text-muted" aria-hidden="true">›</span>}
                </>;
                const cls = 'pf-row ' + (n.seen ? '' : 'is-new');
                return n.link
                  ? <NavLink key={n.id} to={n.link} className={cls}>{body}</NavLink>
                  : <div key={n.id} className={cls}>{body}</div>;
              })}
            </div>
          </section>)}
      <Pager list={paged} />
    </div>
  )
}
