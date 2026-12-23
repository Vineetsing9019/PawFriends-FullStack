import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, niceDateTime } from '../api'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import ConfirmModal from '../components/ConfirmModal'
import { useToast } from '../toast'
import Empty from '../components/Empty'
import '../components/flow/flow.css'

// Tell the bell in the top bar that everything is read now
function tellBell() { window.dispatchEvent(new Event('pf-notif-read')); }

function isToday(value) {
  const d = new Date(value), now = new Date();
  return d.toDateString() === now.toDateString();
}

export default function Notifications() {
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const toast = useToast();

  // Opening the page marks everything read on the server (the bell clears); NEW stays shown until "Mark all read"
  useEffect(() => {
    api('/notifications')
      .then(l => {
        setList(l);
        if (l.some(n => !n.seen)) api('/notifications/seen', { method: 'PUT' }).then(tellBell).catch(() => {});
      })
      .catch(() => setList([]));
  }, []);

  async function markAll() {
    setBusy(true);
    try {
      await api('/notifications/seen', { method: 'PUT' });
      setList(l => l.map(n => ({ ...n, seen: true })));
      tellBell();
    } catch { /* stays as it is */ }
    finally { setBusy(false); }
  }

  async function clearAll() {
    setBusy(true);
    try {
      await api('/notifications', { method: 'DELETE' });
      setList([]);
      tellBell();
      toast.show('Notifications cleared');
    } catch (e) { if (!e.expired) toast.show(e.message || 'Could not clear. Please try again.', 'danger'); }
    finally { setBusy(false); setAsk(false); }
  }

  if (!list) return <Loading />;
  const unseen = list.filter(n => !n.seen).length;
  const groups = [
    { title: 'Today', items: list.filter(n => isToday(n.createdAt)) },
    { title: 'Earlier', items: list.filter(n => !isToday(n.createdAt)) },
  ].filter(g => g.items.length);

  return (
    <div className="container pf-flow pf-toast-room">
      <PageTitle title="Notifications" text={unseen ? unseen + ' new' : 'You are all caught up.'}>
        <div className="d-flex gap-2">
          {unseen > 0 && <button className="btn btn-outline-primary btn-sm" onClick={markAll} disabled={busy}>{busy ? 'Marking...' : 'Mark all read'}</button>}
          {list.length > 0 && <button className="btn btn-outline-secondary btn-sm" onClick={() => setAsk(true)} disabled={busy}>Clear all</button>}
        </div>
        <ConfirmModal show={ask} title="Clear all notifications?" text="They will be removed for good." confirmText={busy ? 'Clearing...' : 'Clear all'} busy={busy} danger onConfirm={clearAll} onCancel={() => !busy && setAsk(false)} />
      </PageTitle>
      {list.length === 0 ? <Empty icon="🔔" title="Nothing yet" text="We will tell you here when the shelter answers your requests." /> :
        groups.map(g =>
          <section key={g.title} className="mb-4">
            <h6 className="text-muted text-uppercase small mb-2">{g.title}</h6>
            <div className="pf-box p-0 overflow-hidden">
              {g.items.map((n, i) => {
                const body = <>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    {!n.seen && <span className="badge text-bg-primary me-2">NEW</span>}
                    <span className={n.seen ? '' : 'fw-semibold'}>{n.message}</span>
                    <small className="text-muted d-block">{niceDateTime(n.createdAt)}</small>
                  </div>
                  {n.link && <span className="text-muted" aria-hidden="true">›</span>}
                </>;
                const cls = 'd-flex align-items-center gap-2 p-3 text-body text-decoration-none ' + (i < g.items.length - 1 ? 'border-bottom ' : '') + (n.seen ? '' : 'bg-light');
                return n.link
                  ? <NavLink key={n.id} to={n.link} className={cls}>{body}</NavLink>
                  : <div key={n.id} className={cls}>{body}</div>;
              })}
            </div>
          </section>)}
    </div>
  )
}
